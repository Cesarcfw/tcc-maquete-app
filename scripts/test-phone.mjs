import { networkInterfaces } from "node:os";
import { createServer } from "node:net";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";
import { createInterface } from "node:readline/promises";
import { connectionSummary } from "./connection-summary.mjs";
import {
  discoveryPort,
  notebookDiscoveryKey,
  startNotebookDiscovery,
} from "./notebook-discovery.mjs";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const apkOnly = process.argv.includes("--apk");
const packagedWeb = apkOnly && process.argv.includes("--web");
const webRoot = resolve(root, "dist");
const privateIP = (ip) =>
  /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(ip);
const addresses = Object.entries(networkInterfaces()).flatMap(
  ([name, values]) =>
    (values || [])
      .filter((v) => v.family === "IPv4" && !v.internal && privateIP(v.address))
      .map((v) => ({ name, ip: v.address, netmask: v.netmask })),
);
addresses.sort(
  (a, b) =>
    Number(/wi-?fi|wireless|wlan/i.test(b.name)) -
    Number(/wi-?fi|wireless|wlan/i.test(a.name)),
);
const hostArg = process.argv.indexOf("--host");
let selected =
  hostArg >= 0
    ? addresses.find((v) => v.ip === process.argv[hostArg + 1])
    : null;
if (hostArg >= 0 && !selected)
  throw new Error(
    "O IP informado precisa pertencer a uma interface privada deste computador.",
  );
if (!selected) {
  if (!addresses.length)
    throw new Error(
      "Conecte o computador ao Wi-Fi ou hotspot antes de iniciar.",
    );
  if (addresses.length === 1) selected = addresses[0];
  else {
    console.log("Escolha a rede que o telefone tambem esta usando:");
    addresses.forEach((v, i) => console.log(`${i + 1}. ${v.name}: ${v.ip}`));
    const input = createInterface({
      input: process.stdin,
      output: process.stdout,
    });
    const value = await input.question("Numero da rede [1]: ");
    input.close();
    selected = addresses[Number(value.trim() || "1") - 1];
    if (!selected)
      throw new Error(
        "Rede invalida. Execute novamente e escolha uma opcao da lista.",
      );
  }
}
let host = selected.ip;
let backendURL = `http://${host}:3002`;
const directory = resolve(root, "entregas/teste-app");
mkdirSync(directory, { recursive: true });
function writeNetwork() {
  writeFileSync(
    resolve(directory, "rede.json"),
    JSON.stringify(
      {
        host,
        interfaceName: selected.name,
        backendURL,
        backendPort: 3002,
        expoPort: 8082,
        node: process.execPath,
      },
      null,
      2,
    ),
  );
}
writeNetwork();
console.log(`\nRede: ${selected.name} (${host})`);
console.log(`Servidor do app: ${backendURL}`);
console.log(`Teste no navegador do telefone: ${backendURL}/health`);
console.log(
  "Ensaio local HTTP: use rede confiavel e dados de demonstracao. Nao encaminhe portas do roteador.",
);
if (process.argv.includes("--prepare")) process.exit(0);

async function freePort(port, address) {
  await new Promise((ok, fail) => {
    const socket = createServer();
    socket.once("error", () =>
      fail(
        new Error(
          `A porta ${port} ja esta em uso ou indisponivel. A instancia existente nao sera encerrada.`,
        ),
      ),
    );
    socket.listen(port, address, () => socket.close(ok));
  });
}
await freePort(3002, host);
if (!apkOnly) await freePort(8082, "0.0.0.0");
if (packagedWeb && !existsSync(resolve(webRoot, "index.html")))
  throw new Error(
    "Interface web ausente no pacote. Confira a extração do ZIP.",
  );
if (!existsSync(resolve(root, "backend/data/samahi.sqlite")))
  throw new Error(
    "Configure o administrador primeiro com Configurar-Administrador.cmd.",
  );
const children = new Set();
let stopping = false;
let consoleInput;
let discoverySocket;
let backendChild;
let networkMonitor;
function stopDiscovery() {
  const socket = discoverySocket;
  discoverySocket = undefined;
  socket?.close();
}
function stop(code = 0) {
  if (stopping) return;
  stopping = true;
  consoleInput?.close();
  clearInterval(networkMonitor);
  stopDiscovery();
  for (const child of children) child.kill("SIGTERM");
  process.exitCode = code;
}
function start(args, cwd, env = {}) {
  const child = spawn(process.execPath, args, {
    cwd,
    env: { ...process.env, ...env },
    stdio: "inherit",
    windowsHide: true,
  });
  children.add(child);
  child.on("error", (error) => {
    console.error(error.message);
    stop(1);
  });
  child.on("exit", (code) => {
    const expectedToRun = children.delete(child);
    if (!stopping && expectedToRun) {
      console.error(
        `Um servico do teste encerrou (${code}). Encerrando somente os processos deste iniciador.`,
      );
      stop(code || 1);
    }
  });
  return child;
}
process.on("SIGINT", () => stop());
process.on("SIGTERM", () => stop());
async function waitFor(url, service, tries = 20) {
  for (let attempt = 0; attempt < tries && !stopping; attempt++) {
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(1200) });
      const data = await response.json();
      if (response.ok && data.service === service) return;
    } catch {
      /* Aguarda a inicializacao local. */
    }
    await new Promise((done) => setTimeout(done, 500));
  }
  throw new Error(
    `O servico nao respondeu em ${url}. Confira a mensagem acima.`,
  );
}
async function startBackend() {
  backendChild = start(["server.mjs"], resolve(root, "backend"), {
    SAMAHI_HOST: host,
    SAMAHI_PORT: "3002",
    SAMAHI_PUBLIC_URL: backendURL,
    SAMAHI_DATA_DIR: resolve(root, "backend/data"),
    SAMAHI_NODE_RED_URL: "http://127.0.0.1:1880",
    ...(packagedWeb ? { SAMAHI_WEB_ROOT: webRoot } : {}),
    SAMAHI_ORIGINS: [
      ...(packagedWeb ? [backendURL] : []),
      "http://localhost:8081",
      "http://localhost:8082",
      "http://127.0.0.1:8081",
      "http://127.0.0.1:8082",
      `http://${host}:8081`,
      `http://${host}:8082`,
      `exp://${host}:8082`,
    ].join(","),
  });
  await waitFor(`${backendURL}/health`, "samahi-backend");
  const discoveryKey = notebookDiscoveryKey(root);
  if (!discoveryKey) return;
  const socket = startNotebookDiscovery({
    host,
    netmask: selected.netmask,
    key: discoveryKey,
  });
  discoverySocket = socket;
  socket.once("listening", () =>
    console.log(
      `Descoberta do notebook disponivel: anuncios a cada 3 s e respostas na UDP ${discoveryPort}.`,
    ),
  );
  socket.on("error", () => {
    if (socket !== discoverySocket) return;
    console.error(
      `Descoberta indisponivel na porta UDP ${discoveryPort}. Confira a porta ou use o IP manual no portal.`,
    );
    stopDiscovery();
  });
}
function showConnection() {
  console.log(connectionSummary(host, 3002));
  if (packagedWeb) console.log(`ABRA NO NAVEGADOR: ${backendURL}/`);
  if (!notebookDiscoveryKey(root))
    console.log(
      "Chave de descoberta ausente; use o IP manual no portal do ESP.",
    );
  console.log(`IP deste notebook para modo manual no portal do ESP: ${host}`);
  console.log(`Teste no telefone: ${backendURL}/health`);
  console.log(
    "Pressione Enter para mostrar o endereco novamente. Ctrl+C encerra os servicos deste iniciador.",
  );
}
let refreshing = false;
async function watchNetwork() {
  if (refreshing || stopping) return;
  // A mesma interface pode receber outro IPv4 ao reconectar por DHCP.
  const interfaces = networkInterfaces()[selected.name] ?? [];
  const current = interfaces.find(
    (v) => v.address === host && v.netmask === selected.netmask,
  );
  if (current) return;
  const next = interfaces.find(
    (v) => v.family === "IPv4" && !v.internal && privateIP(v.address),
  );
  if (!next) return;
  refreshing = true;
  try {
    stopDiscovery();
    const previous = backendChild;
    children.delete(previous);
    const stopped = once(previous, "exit");
    previous.kill();
    await stopped;
    if (stopping) return;
    host = next.address;
    selected = { ...selected, ip: host, netmask: next.netmask };
    backendURL = `http://${host}:3002`;
    writeNetwork();
    await startBackend();
    console.log("Endereco da rede mudou. A descoberta do ESP foi atualizada.");
    showConnection();
  } catch (error) {
    console.error(
      `Falha ao atualizar o endereco do notebook: ${error.message}`,
    );
    stop(1);
  } finally {
    refreshing = false;
  }
}
try {
  let nodeRedRunning = false;
  try {
    const r = await fetch(
      "http://127.0.0.1:1880/api/v1/rooms/quarto-01/telemetry",
      { signal: AbortSignal.timeout(2000) },
    );
    if (r.ok) {
      const data = await r.json();
      nodeRedRunning =
        ["node-red-simulator", "esp32-physical"].includes(data.source) &&
        data.roomId === "quarto-01";
    } else if (r.status === 503) {
      console.log(
        "Node-RED ativo, aguardando telemetria. Confira o ESP e a rede antes de validar controles.",
      );
      nodeRedRunning = true;
    }
  } catch {
    /* Inicia a instalacao existente se a porta estiver livre. */
  }
  if (!nodeRedRunning) {
    await freePort(1880, "127.0.0.1");
    const nr = resolve(root, "../samahi-node-red");
    const bin = resolve(nr, "node_modules/node-red/red.js");
    if (!existsSync(bin) || !existsSync(resolve(nr, "settings.js")))
      throw new Error(
        "Inicie o Node-RED configurado com o fluxo SAMAHI antes de executar este arquivo.",
      );
    start([bin, "--userDir", "./data", "--settings", "./settings.js"], nr);
  } else
    console.log(
      "Node-RED existente reutilizado; ele permanecera ligado ao encerrar este teste.",
    );
  await startBackend();
  console.log(
    "\nBackend pronto. No telefone, entre com a sua conta real; nao escolha Explorar demonstracao.",
  );
  console.log(`Se necessario, Configurar conexao: ${backendURL}`);
  console.log(
    "Se /health nao abrir no telefone, execute Liberar-Acesso-App.cmd como administrador.",
  );
  console.log(
    "O editor do Node-RED permanece somente no computador. Ctrl+C encerra os servicos abertos por este iniciador.\n",
  );
  if (apkOnly) {
    showConnection();
    networkMonitor = setInterval(watchNetwork, 3000);
    if (process.stdin.isTTY) {
      consoleInput = createInterface({
        input: process.stdin,
        output: process.stdout,
      });
      consoleInput.on("line", showConnection);
      consoleInput.on("SIGINT", () => {
        consoleInput.close();
        stop();
      });
    }
  } else
    start(
      [
        resolve(root, "node_modules/expo/bin/cli"),
        "start",
        "--clear",
        "--go",
        "--lan",
        "--port",
        "8082",
      ],
      root,
      {
        REACT_NATIVE_PACKAGER_HOSTNAME: host,
        EXPO_PUBLIC_BACKEND_URL: backendURL,
        APP_VARIANT: "integrated",
      },
    );
} catch (error) {
  console.error(error.message);
  stop(1);
}
