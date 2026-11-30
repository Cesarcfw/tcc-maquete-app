#pragma once
#include <esp_system.h>
#include <lwip/sockets.h>
#include <mbedtls/md.h>

#if __has_include("discovery_key.h")
#include "discovery_key.h"
#else
#define SAMAHI_DISCOVERY_KEY ""
#endif

namespace NotebookDiscovery {
constexpr uint16_t NOTEBOOK_PORT = 4212, ESP_PORT = 4213;
constexpr uint32_t INTERVAL = 3000, LEASE = 12000;
IPAddress local, mask, notebook, candidate, queried;
String nonce;
uint32_t sentAt = 0, confirmedAt = 0;
int udpSocket = -1;
bool enabled() { return sizeof(SAMAHI_DISCOVERY_KEY) == 65; }

void reset() {
  if (udpSocket >= 0) { close(udpSocket); udpSocket = -1; }
  local = IPAddress(); mask = IPAddress(); notebook = IPAddress();
  candidate = IPAddress(); queried = IPAddress(); nonce = "";
}

IPAddress destination() {
  return millis() - confirmedAt < LEASE ? notebook : IPAddress();
}

bool validSignature(const String& message, const String& body) {
  if (message.length() != body.length() + 65 || !message.startsWith(body + " ")) return false;
  uint8_t mac[32];
  if (mbedtls_md_hmac(mbedtls_md_info_from_type(MBEDTLS_MD_SHA256),
      (const unsigned char*)SAMAHI_DISCOVERY_KEY, sizeof(SAMAHI_DISCOVERY_KEY) - 1,
      (const unsigned char*)body.c_str(), body.length(), mac) != 0) return false;
  const char* hex = "0123456789abcdef";
  unsigned diff = 0;
  for (size_t i = 0; i < sizeof(mac); i++) {
    diff |= message[body.length() + 1 + 2*i] ^ hex[mac[i] >> 4];
    diff |= message[body.length() + 2 + 2*i] ^ hex[mac[i] & 15];
  }
  return diff == 0;
}

void receive(const String& message, IPAddress source) {
  if (source == local || ((uint32_t)source & (uint32_t)mask) != ((uint32_t)local & (uint32_t)mask)) return;
  if (destination() != IPAddress() && source != notebook) return;
  if (message.startsWith("SAMAHI-ANNOUNCE-v1 ")) {
    // Um anúncio repetido apenas provoca a verificação. O desafio decide o destino.
    if (validSignature(message, "SAMAHI-ANNOUNCE-v1 " + source.toString())) candidate = source;
    return;
  }
  if (nonce.isEmpty() || millis() - sentAt >= INTERVAL ||
      (queried != IPAddress() && queried != source) ||
      !validSignature(message, "SAMAHI-NOTEBOOK-v1 " + nonce + " " + source.toString())) return;
  if (destination() != source)
    Serial.printf("Notebook encontrado: %s:3002\n", source.toString().c_str());
  notebook = source;
  confirmedAt = millis();
}

sockaddr_in endpoint(uint32_t ip, uint16_t port) {
  sockaddr_in address = {};
  address.sin_family = AF_INET;
  address.sin_addr.s_addr = ip;
  address.sin_port = htons(port);
  return address;
}

int openSocket() {
  int fd = socket(AF_INET, SOCK_DGRAM, IPPROTO_UDP);
  if (fd < 0) return -1;
  const int on = 1;
  // Socket wildcard para receber anúncios broadcast; o remetente precisa estar na sub-rede selecionada.
  const auto address = endpoint(INADDR_ANY, ESP_PORT);
  if (setsockopt(fd, SOL_SOCKET, SO_BROADCAST, &on, sizeof(on)) == 0 &&
      bind(fd, (const sockaddr*)&address, sizeof(address)) == 0) return fd;
  close(fd);
  return -1;
}

void tick(IPAddress ip, IPAddress subnetMask) {
  if (!enabled()) return;
  if (ip != local || subnetMask != mask) {
    reset(); local = ip; mask = subnetMask;
  }
  if (local == IPAddress() || mask == IPAddress()) return;
  if (udpSocket >= 0) {
    char buffer[151];
    sockaddr_in source = {};
    socklen_t length = sizeof(source);
    int bytes = recvfrom(udpSocket, buffer, sizeof(buffer) - 1, MSG_DONTWAIT,
        (sockaddr*)&source, &length);
    if (bytes > 0 && bytes < (int)sizeof(buffer) - 1 && ntohs(source.sin_port) == NOTEBOOK_PORT) {
      buffer[bytes] = '\0';
      receive(String(buffer), IPAddress(source.sin_addr.s_addr));
    }
  }
  uint32_t now = millis();
  if (!nonce.isEmpty() && now - sentAt < INTERVAL) return;
  char challenge[33];
  snprintf(challenge, sizeof(challenge), "%08lx%08lx%08lx%08lx",
      (unsigned long)esp_random(), (unsigned long)esp_random(),
      (unsigned long)esp_random(), (unsigned long)esp_random());
  nonce = challenge;
  sentAt = now;
  if (udpSocket < 0) udpSocket = openSocket();
  if (udpSocket < 0) return;
  queried = destination() != IPAddress() ? notebook : candidate;
  candidate = IPAddress();
  const auto target = endpoint(queried != IPAddress() ? (uint32_t)queried :
      ((uint32_t)local | ~(uint32_t)mask), NOTEBOOK_PORT);
  const String request = "SAMAHI-FIND-v1 " + nonce;
  sendto(udpSocket, request.c_str(), request.length(), 0,
      (const sockaddr*)&target, sizeof(target));
}
}
