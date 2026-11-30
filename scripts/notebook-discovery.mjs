import { createHmac } from "node:crypto";
import { createSocket } from "node:dgram";
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

export const discoveryPort = 4212;
const validKey = /^[a-f0-9]{64}$/;

export function notebookDiscoveryKey(root) {
  const file = resolve(root, "backend/data/notebook-discovery-key");
  const header = resolve(
    root,
    "integration/esp32/samahi_esp32/discovery_key.h",
  );
  const key = existsSync(file)
    ? readFileSync(file, "utf8").trim()
    : existsSync(header)
      ? readFileSync(header, "utf8").match(
          /SAMAHI_DISCOVERY_KEY\s+"([a-f0-9]{64})"/,
        )?.[1]
      : undefined;
  return validKey.test(key ?? "") ? key : undefined;
}

function ipv4(address) {
  return address
    .split(".")
    .reduce((result, octet) => (result << 8) | Number(octet), 0);
}

export function startNotebookDiscovery({
  host,
  netmask,
  key,
  port = discoveryPort,
}) {
  const socket = createSocket("udp4");
  const mask = ipv4(netmask);
  const subnet = ipv4(host) & mask;
  const broadcast = subnet | ~mask;
  const announcementTarget = [24, 16, 8, 0]
    .map((shift) => (broadcast >>> shift) & 255)
    .join(".");
  const signed = (message) =>
    `${message} ${createHmac("sha256", key).update(message).digest("hex")}`;
  const announcement = signed(`SAMAHI-ANNOUNCE-v1 ${host}`);
  let announcementTimer;
  socket.once("listening", () => {
    try {
      socket.setBroadcast(true);
    } catch (error) {
      console.warn(`Aviso do notebook indisponivel: ${error.message}`);
      return;
    }
    let announcedFailure = false;
    const announce = () =>
      socket.send(announcement, 4213, announcementTarget, (error) => {
        if (error && !announcedFailure)
          console.warn(
            `Falha no envio do anuncio SAMAHI: ${error.code ?? error.message}`,
          );
        announcedFailure = Boolean(error);
      });
    announce();
    announcementTimer = setInterval(announce, 3000);
  });
  socket.once("close", () => clearInterval(announcementTimer));
  socket.on("message", (message, remote) => {
    if (
      remote.port !== 4213 ||
      message.length !== 47 ||
      (ipv4(remote.address) & mask) !== subnet
    )
      return;
    const request = /^SAMAHI-FIND-v1 ([a-f0-9]{32})$/.exec(
      message.toString("ascii"),
    );
    if (!request) return;
    const offer = `SAMAHI-NOTEBOOK-v1 ${request[1]} ${host}`;
    socket.send(signed(offer), remote.port, remote.address, () => {});
  });
  // Receber broadcast exige escutar em todas as interfaces. A resposta anuncia a interface escolhida.
  socket.bind(port, "0.0.0.0");
  return socket;
}
