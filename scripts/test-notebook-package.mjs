// Ensaio da entrega em portas e dados temporarios: nao comanda o ESP real.
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { createServer } from "node:net";
import { createSocket } from "node:dgram";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { mkdtempSync, cpSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { resolve, join } from "node:path";
import { pathToFileURL } from "node:url";

const pack = resolve(process.argv[2]);
const appRoot = join(pack, "tcc-maquete-app");
const { notebookDiscoveryKey, startNotebookDiscovery } = await import(
  pathToFileURL(join(appRoot, "scripts/notebook-discovery.mjs")).href
);
const discoveryKey = notebookDiscoveryKey(appRoot);
if (discoveryKey) {
  const client = createSocket("udp4");
  client.bind(4213, "127.0.0.1");
  await once(client, "listening");
  const first = once(client, "message", {
    signal: AbortSignal.timeout(2000),
  });
  const responder = startNotebookDiscovery({
    host: "127.0.0.1",
    netmask: "255.255.255.255",
    key: discoveryKey,
    port: 0,
  });
  try {
    function signed(body) {
      return `${body} ${createHmac("sha256", discoveryKey).update(body).digest("hex")}`;
    }
    const [beacon, origin] = await first;
    assert.equal(beacon.toString(), signed("SAMAHI-ANNOUNCE-v1 127.0.0.1"));
    assert.equal(origin.port, responder.address().port);
    const nonce = "0123456789abcdef0123456789abcdef";
    const received = once(client, "message", {
      signal: AbortSignal.timeout(2000),
    });
    client.send(
      `SAMAHI-FIND-v1 ${nonce}`,
      responder.address().port,
      "127.0.0.1",
    );
    const [payload] = await received;
    assert.equal(
      payload.toString(),
      signed(`SAMAHI-NOTEBOOK-v1 ${nonce} 127.0.0.1`),
    );
    console.log(
      "APROVADO: iniciador anuncia o IP com HMAC e responde ao desafio direto do ESP.",
    );
  } finally {
    client.close();
    responder.close();
  }
}
const scratch = mkdtempSync(join(tmpdir(), "samahi-package-check-"));
const tcp = async () => {
  const s = createServer();
  s.listen(0, "127.0.0.1");
  await once(s, "listening");
  const port = s.address().port;
  await new Promise((ok) => s.close(ok));
  return port;
};
const socket = createSocket("udp4");
socket.bind(0, "127.0.0.1");
await once(socket, "listening");
const udpPort = socket.address().port;
socket.close();
const nrPort = await tcp(),
  backendPort = await tcp();
const nrData = join(scratch, "node-red");
cpSync(join(pack, "samahi-node-red/data"), nrData, { recursive: true });
const flows = JSON.parse(readFileSync(join(nrData, "flows.json"), "utf8"));
for (const node of flows) {
  if (node.type === "inject") node.d = true;
  if (node.type === "udp in") {
    node.port = String(udpPort);
    node.iface = "127.0.0.1";
  }
  if (node.type === "udp out") {
    node.addr = "127.0.0.1";
    node.iface = "127.0.0.1";
    node.port = "9";
    node.outport = String(udpPort);
  }
}
writeFileSync(join(nrData, "flows.json"), JSON.stringify(flows));
writeFileSync(
  join(scratch, "settings.cjs"),
  `module.exports={...require(${JSON.stringify(join(pack, "samahi-node-red/settings.js"))}),uiPort:${nrPort}};`,
);
let logs = "",
  child,
  server,
  core;
try {
  child = spawn(
    process.execPath,
    [
      join(pack, "samahi-node-red/node_modules/node-red/red.js"),
      "--userDir",
      nrData,
      "--settings",
      join(scratch, "settings.cjs"),
    ],
    { windowsHide: true, stdio: ["ignore", "pipe", "pipe"] },
  );
  child.stdout.on("data", (b) => {
    logs += b;
  });
  child.stderr.on("data", (b) => {
    logs += b;
  });
  let started = false;
  for (let n = 0; n < 80; n++) {
    if (child.exitCode !== null)
      throw new Error("Node-RED encerrou durante ensaio isolado: " + logs);
    if (logs.includes("Started flows")) {
      started = true;
      break;
    }
    await new Promise((ok) => setTimeout(ok, 250));
  }
  assert.ok(started, "Fluxos nao iniciaram: " + logs);
  assert.doesNotMatch(
    logs,
    /missing node types|unknown node|Error loading|Failed to register/i,
  );
  const nrResponse = await fetch(
    `http://127.0.0.1:${nrPort}/api/v1/rooms/quarto-01/telemetry`,
  );
  assert.equal(
    nrResponse.status,
    503,
    "Sem ESP no ensaio, ponte fisica deve ficar indisponivel, sem fallback simulado.",
  );
  const dataDir = join(scratch, "backend");
  cpSync(join(pack, "tcc-maquete-app/backend/data"), dataDir, {
    recursive: true,
  });
  const { createApp } = await import(
    pathToFileURL(join(pack, "tcc-maquete-app/backend/server.mjs")).href
  );
  const backendURL = `http://127.0.0.1:${backendPort}`;
  core = await createApp({
    dataDir,
    baseURL: backendURL,
    origins: [backendURL],
    nodeRedURL: `http://127.0.0.1:${nrPort}`,
    webRoot: join(pack, "tcc-maquete-app/dist"),
  });
  server = core.app.listen(backendPort, "127.0.0.1");
  await once(server, "listening");
  const response = await fetch(`${backendURL}/health`);
  assert.equal(response.status, 200);
  assert.equal((await response.json()).service, "samahi-backend");
  const page = await fetch(`${backendURL}/`);
  assert.equal(page.status, 200);
  assert.match(page.headers.get("content-type"), /text\/html/);
  const script = (await page.text()).match(/<script[^>]*\bsrc="([^"]+\.js)"/i);
  assert.ok(script, "HTML precisa referenciar o JavaScript exportado.");
  const bundleURL = new URL(script[1], backendURL);
  assert.equal(bundleURL.origin, backendURL);
  const bundle = await fetch(bundleURL);
  assert.equal(bundle.status, 200);
  assert.match(bundle.headers.get("content-type"), /javascript/);
  assert.ok((await bundle.arrayBuffer()).byteLength > 0);
  assert.equal((await fetch(`${backendURL}/api/rooms`)).status, 401);
  assert.equal(
    (await fetch(`${backendURL}/backend/data/samahi.sqlite`)).status,
    404,
  );
  assert.ok(
    core.db.prepare("SELECT count(*) AS n FROM user").get().n > 0,
    "Snapshot precisa preservar contas.",
  );
  assert.ok(
    core.db.prepare("SELECT count(*) AS n FROM rooms").get().n > 0,
    "Snapshot precisa preservar quartos.",
  );
  console.log(
    "APROVADO: Node-RED completo, API fisica 503 sem ESP, contas/quartos restaurados e web local com JavaScript na mesma origem da API protegida.",
  );
  console.log(
    "Todos os dados e portas desse ensaio foram isolados. Nenhum comando foi enviado ao hardware.",
  );
} finally {
  if (server)
    await new Promise((ok) => {
      server.close(ok);
      server.closeAllConnections();
    });
  core?.db.close();
  if (child && child.exitCode === null) {
    const stopped = once(child, "exit");
    child.kill();
    await stopped;
  }
}
