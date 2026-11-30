#pragma once
#include <Preferences.h>
#include <WebServer.h>
#include <esp_system.h>
#include "network_config.h"
#include "notebook_discovery.h"

// Portal de rede separado dos controles; nenhuma rota HTTP comanda os GPIOs.
namespace SamahiNetwork {
WebServer portal(80);
Preferences prefs;
String ssid, password, token;
String apPassword, portalPassword, previousApPassword;
IPAddress notebookSta, notebookAp(192,168,4,2);
bool viaAp = true, apReady = false, applyPending = false;
bool automatic = false, applySta = false;
const IPAddress AP_MASK(255,255,255,0);
uint32_t applyAt = 0, retryAt = 0;
wl_status_t previousStatus = WL_NO_SHIELD;

bool sameSubnet(IPAddress a, IPAddress b, IPAddress mask) {
  return ((uint32_t)a & (uint32_t)mask) == ((uint32_t)b & (uint32_t)mask);
}
bool privateIp(IPAddress ip) {
  return ip[0] == 10 || (ip[0] == 192 && ip[1] == 168) ||
      (ip[0] == 172 && ip[1] >= 16 && ip[1] <= 31);
}
bool usableIp(IPAddress ip) {
  return privateIp(ip) && ip[3] != 0 && ip[3] != 255;
}
bool validNewPassword(const String& value) {
  if (value.length() < 12 || value.length() > 63) return false;
  for (size_t i = 0; i < value.length(); i++)
    if (value[i] < 32 || value[i] > 126) return false;
  return true;
}
String makeToken() {
  return String(esp_random(), HEX) + String(esp_random(), HEX) + String(esp_random(), HEX);
}
String escapeHtml(String s) {
  s.replace("&", "&amp;"); s.replace("<", "&lt;"); s.replace(">", "&gt;");
  s.replace("\"", "&quot;"); s.replace("'", "&#39;"); return s;
}
bool authenticated(bool post = false) {
  portal.sendHeader("Cache-Control", "no-store");
  portal.sendHeader("X-Content-Type-Options", "nosniff");
  if (!portal.authenticate("admin", portalPassword.c_str())) {
    portal.requestAuthentication(); return false;
  }
  if (post && (!portal.hasArg("token") || portal.arg("token") != token)) {
    portal.send(403, "text/plain; charset=utf-8", "Reabra a pagina antes de salvar."); return false;
  }
  return true;
}
bool saveConfig() {
  // Um unico valor NVS evita credenciais novas com IPs antigos em queda de energia.
  String packed = ssid + "\n" + password + "\n" + notebookSta.toString() + "\n" +
      notebookAp.toString() + "\n" + (viaAp ? "ap" : "wifi") + "\n" +
      (automatic ? "auto" : "manual") + "\n" + apPassword + "\n" + portalPassword;
  if (!prefs.begin("samahi-net", false)) return false;
  bool ok = prefs.putString("config", packed) > 0;
  prefs.end(); return ok;
}
void loadConfig() {
  ssid = WIFI_NOME; password = WIFI_SENHA; notebookSta = IP_PC;
  apPassword = AP_SENHA; portalPassword = AP_SENHA;
  automatic = NotebookDiscovery::enabled();
  if (!prefs.begin("samahi-net", true)) return;
  String packed = prefs.getString("config", ""); prefs.end();
  int p[4], start = 0;
  for (int i=0; i<4; i++) { p[i] = packed.indexOf('\n', start); if (p[i]<0) return; start=p[i]+1; }
  IPAddress sta, ap;
  int endMode = packed.indexOf('\n', p[3]+1);
  String mode = endMode < 0 ? packed.substring(p[3]+1) : packed.substring(p[3]+1,endMode);
  if (!sta.fromString(packed.substring(p[1]+1,p[2])) || !usableIp(sta) ||
      !ap.fromString(packed.substring(p[2]+1,p[3])) || !usableIp(ap) ||
      (mode!="ap" && mode!="wifi")) return;
  ssid=packed.substring(0,p[0]); password=packed.substring(p[0]+1,p[1]);
  notebookSta=sta; notebookAp=ap; viaAp=mode=="ap";
  if (endMode < 0) return;
  int endDiscovery = packed.indexOf('\n', endMode+1);
  int endApPass = endDiscovery < 0 ? -1 : packed.indexOf('\n', endDiscovery+1);
  if (endApPass < 0) return;
  String discoveryMode = packed.substring(endMode+1,endDiscovery);
  String savedApPass = packed.substring(endDiscovery+1,endApPass);
  String savedPortalPass = packed.substring(endApPass+1);
  if (discoveryMode == "manual" || discoveryMode == "auto")
    automatic = discoveryMode == "auto" && NotebookDiscovery::enabled();
  if (validNewPassword(savedApPass)) apPassword = savedApPass;
  if (validNewPassword(savedPortalPass)) portalPassword = savedPortalPass;
}
bool linkReady() { return viaAp ? apReady : WiFi.status() == WL_CONNECTED; }
IPAddress destination() {
  return automatic ? NotebookDiscovery::destination() : (viaAp ? notebookAp : notebookSta);
}
bool ready() { return linkReady() && destination() != IPAddress(); }
bool accepts(IPAddress ip) { return ready() && ip == destination(); }
void discover() {
  if (!automatic) return;
  if (!linkReady()) { NotebookDiscovery::reset(); return; }
  NotebookDiscovery::tick(viaAp ? WiFi.softAPIP() : WiFi.localIP(),
      viaAp ? AP_MASK : WiFi.subnetMask());
}
void printStatus() {
  Serial.printf("Rede propria: %s | configuracao: http://%s/ | usuario admin\n", AP_NOME, WiFi.softAPIP().toString().c_str());
  Serial.printf("Wi-Fi externo: %s | IP ESP: %s\n", WiFi.status()==WL_CONNECTED ? "conectado" : "desconectado", WiFi.localIP().toString().c_str());
  Serial.printf("Node-RED: %s | modo: %s | caminho: %s\n", ready() ? destination().toString().c_str() : "aguardando notebook", automatic ? "automatico" : "manual", viaAp ? "rede do ESP" : "Wi-Fi externo");
}
void begin() {
  loadConfig();
  token = makeToken();
  WiFi.persistent(false);
  WiFi.mode(WIFI_AP_STA);
  WiFi.setAutoReconnect(true);
  apReady = validNewPassword(apPassword) &&
      WiFi.softAPConfig(IPAddress(192,168,4,1), IPAddress(192,168,4,1), AP_MASK) &&
      WiFi.softAP(AP_NOME, apPassword.c_str());
  if (!apReady) Serial.println("Falha ao criar AP: conferir network_config.h (senha de 12 a 63 caracteres).");
  portal.on("/", HTTP_GET, []() {
    if (!authenticated()) return;
    String page = F("<!doctype html><html lang='pt-BR'><meta charset='utf-8'><meta name='viewport' content='width=device-width,initial-scale=1'><title>Rede SAMAHI</title><style>body{font:16px system-ui;max-width:620px;margin:32px auto;padding:16px;background:#f4f7fa;color:#172b3a}input,select,button{font:inherit;padding:10px;box-sizing:border-box;width:100%;margin:6px 0 16px}button{background:#145f72;color:white;border:0;border-radius:6px}label{display:block}small{display:block}</style><h1>Rede SAMAHI</h1><p>A rede propria continua ativa. Telefone e notebook devem usar a mesma rede para acessar o app.</p><form method='post' action='/salvar'><input type='hidden' name='token' value='");
    page += token + "'><label>Nome do Wi-Fi externo<input name='ssid' maxlength='32' value='" + escapeHtml(ssid) + "'></label>";
    page += F("<label>Senha do Wi-Fi<input type='password' name='password' maxlength='63' autocomplete='new-password'></label><small>Deixe a senha vazia para manter a atual. Para uma rede aberta, marque abaixo.</small><label><input style='width:auto' type='checkbox' name='open' value='1'> Wi-Fi externo sem senha</label><p>Deixe o nome vazio para desligar apenas a conexao externa.</p><label>Rede usada pelo notebook<select name='path'>");
    page += String("<option value='ap'") + (viaAp?" selected":"") + ">Rede propria do ESP</option><option value='wifi'" + (!viaAp?String(" selected"):String("")) + ">Wi-Fi externo</option></select></label>";
    page += String("<label>Localizar notebook<select name='mode'><option value='manual'") + (!automatic?" selected":"") + ">IP manual</option><option value='auto'" + (automatic?" selected":"") + (NotebookDiscovery::enabled()?"":" disabled") + ">Automaticamente</option></select></label>";
    page += "<label>IP manual na rede do ESP<input name='apPc' value='" + notebookAp.toString() + "'></label>";
    page += "<label>IP manual no Wi-Fi externo<input name='staPc' value='" + notebookSta.toString() + "'></label>";
    page += F("<h2>Senhas da rede propria e do portal</h2><p>Preencha apenas as senhas que deseja trocar (12 a 63 caracteres). A senha do portal usa o usuario admin.</p><label>Nova senha do Wi-Fi do ESP<input type='password' name='apPass' maxlength='63' autocomplete='new-password'></label><label>Nova senha do portal<input type='password' name='portalPass' maxlength='63' autocomplete='new-password'></label><button>Salvar configuracao</button></form><h2>Estado</h2><p>");
    page += "Wi-Fi externo: " + String(WiFi.status()==WL_CONNECTED?"conectado":"desconectado") + "<br>IP ESP externo: " + WiFi.localIP().toString() + "<br>IP ESP proprio: " + WiFi.softAPIP().toString();
    page += "<br>Notebook: " + (ready() ? destination().toString() + ":3002" : String("aguardando"));
    page += F("</p><p>A configuracao fica salva ao desligar. Senhas nao sao exibidas nesta pagina.</p></html>");
    portal.send(200, "text/html; charset=utf-8", page);
  });
  portal.on("/salvar", HTTP_POST, []() {
    if (!authenticated(true)) return;
    if (applyPending) { portal.send(409,"text/plain","Aguarde a aplicacao da configuracao anterior."); return; }
    String nextSsid=portal.arg("ssid"), nextPassword=portal.arg("password"), path=portal.arg("path");
    String mode=portal.arg("mode"), nextApPass=portal.arg("apPass"), nextPortalPass=portal.arg("portalPass");
    IPAddress sta=notebookSta, ap=notebookAp;
    bool open=portal.arg("open")=="1";
    if (nextSsid.length()>32 || nextSsid.indexOf('\n')>=0 || nextSsid.indexOf('\r')>=0 ||
        nextPassword.indexOf('\n')>=0 || nextPassword.indexOf('\r')>=0 ||
        nextPassword.length()>63 || (nextPassword.length()>0 && nextPassword.length()<8) ||
        (path!="ap" && path!="wifi") || (path=="wifi" && nextSsid.isEmpty()) ||
        (mode!="manual" && (mode!="auto" || !NotebookDiscovery::enabled())) ||
        (!nextApPass.isEmpty() && !validNewPassword(nextApPass)) ||
        (!nextPortalPass.isEmpty() && !validNewPassword(nextPortalPass)) ||
        (mode=="manual" && path=="wifi" && (!sta.fromString(portal.arg("staPc")) || !usableIp(sta))) ||
        (mode=="manual" && path=="ap" && (!ap.fromString(portal.arg("apPc")) || !usableIp(ap) ||
          ap==WiFi.softAPIP() || !sameSubnet(ap, WiFi.softAPIP(), AP_MASK)))) {
      portal.send(400,"text/plain; charset=utf-8","Confira a rede, o modo, as senhas e o IP da rota manual selecionada."); return;
    }
    if (!open && nextPassword.isEmpty() && nextSsid!=ssid && !nextSsid.isEmpty()) {
      portal.send(400,"text/plain; charset=utf-8","Informe a senha da nova rede ou marque rede aberta."); return;
    }
    String oldSsid=ssid, oldPassword=password, oldApPass=apPassword, oldPortalPass=portalPassword;
    IPAddress oldSta=notebookSta, oldAp=notebookAp;
    bool oldPath=viaAp, oldAutomatic=automatic;
    ssid=nextSsid; if (open) password=""; else if (!nextPassword.isEmpty()) password=nextPassword;
    notebookSta=sta; notebookAp=ap; viaAp=path=="ap"; automatic=mode=="auto";
    if (!nextApPass.isEmpty()) apPassword=nextApPass;
    if (!nextPortalPass.isEmpty()) portalPassword=nextPortalPass;
    if (!saveConfig()) {
      ssid=oldSsid; password=oldPassword; notebookSta=oldSta; notebookAp=oldAp; viaAp=oldPath;
      automatic=oldAutomatic; apPassword=oldApPass; portalPassword=oldPortalPass;
      portal.send(500,"text/plain; charset=utf-8","Nao foi possivel persistir. Configuracao anterior mantida."); return;
    }
    applySta = ssid!=oldSsid || password!=oldPassword;
    previousApPassword = oldApPass!=apPassword ? oldApPass : String();
    applyPending=applySta || !previousApPassword.isEmpty(); applyAt=millis();
    if (oldAutomatic!=automatic || oldPath!=viaAp || applyPending) NotebookDiscovery::reset();
    token = makeToken();
    portal.send(200,"text/html; charset=utf-8","<meta charset='utf-8'><p>Configuracao salva. Se mudou a senha do Wi-Fi do ESP, reconecte os aparelhos com a nova senha. Se mudou a senha do portal, entre novamente como admin.</p><a href='/'>Voltar</a>");
  });
  portal.onNotFound([](){ if (authenticated()) portal.send(404,"text/plain","Rota inexistente"); });
  portal.begin();
  if (!ssid.isEmpty()) WiFi.begin(ssid.c_str(),password.c_str());
  printStatus();
}
void tick() {
  portal.handleClient();
  uint32_t now=millis();
  if (applyPending && now-applyAt>=750) {
    applyPending=false;
    if (!previousApPassword.isEmpty()) {
      const IPAddress ip = WiFi.softAPIP();
      WiFi.softAPdisconnect(true);
      apReady = WiFi.softAPConfig(ip,ip,AP_MASK) && WiFi.softAP(AP_NOME,apPassword.c_str());
      if (!apReady) {
        apPassword = previousApPassword;
        apReady = WiFi.softAPConfig(ip,ip,AP_MASK) && WiFi.softAP(AP_NOME,apPassword.c_str());
        if (!saveConfig()) Serial.println("Falha ao repor a senha anterior no armazenamento.");
        Serial.println("Falha ao trocar a senha do AP. Senha anterior restaurada em memoria.");
      }
      previousApPassword = "";
    }
    if (applySta) {
      applySta=false;
      WiFi.disconnect(false, false);
      if (!ssid.isEmpty()) WiFi.begin(ssid.c_str(), password.c_str());
    }
    retryAt=now; printStatus();
  }
  if (WiFi.status()!=previousStatus) {
    previousStatus=WiFi.status();
    // AP e STA compartilham radio. Evitar a mesma sub-rede nas duas interfaces.
    if (previousStatus==WL_CONNECTED && sameSubnet(WiFi.softAPIP(), WiFi.localIP(), WiFi.subnetMask())) {
      IPAddress replacement=WiFi.localIP()[0]==10 ? IPAddress(192,168,50,1) : IPAddress(10,42,0,1);
      if (WiFi.softAPConfig(replacement,replacement,AP_MASK)) {
        notebookAp=IPAddress(replacement[0],replacement[1],replacement[2],2);
        saveConfig();
        Serial.println("Sub-rede AP alterada. Reconecte notebook e telefone; confira o IP manual se for usado.");
      }
    }
    printStatus();
  }
  if (!applyPending && !ssid.isEmpty() && WiFi.status()!=WL_CONNECTED && now-retryAt>=20000) {
    retryAt=now; WiFi.reconnect();
  }
}
}
