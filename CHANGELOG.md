# Histórico de versões


## Não lançado

### APK integrado 1.0.1

- O formulário de login acompanha a abertura do teclado e rola até o campo em edição. Tocar no endereço do servidor seleciona o texto para facilitar a troca.
- A barra lateral do SAMAHI tem rolagem própria em janelas baixas. A barra inferior atende janelas estreitas.

### Descoberta do notebook e senhas do ESP

- O iniciador anuncia na rede o IP assinado do notebook. O ESP consulta diretamente o endereço anunciado e só o usa após a resposta autenticada.
- O ESP32 localiza o iniciador SAMAHI na rede selecionada com resposta assinada, volta a buscar após perder contato e oferece configuração manual no portal.
- O iniciador reapresenta a URL ao detectar outro IPv4 na interface usada pelo APK. O portal mantém senhas independentes para o ponto de acesso do ESP, o login `admin` e o Wi-Fi externo.

### Interface web no pacote portátil

- O iniciador do ZIP serve o site e a API no mesmo endereço local. O navegador e o APK integrado podem usar o mesmo backend, banco e fluxo Node-RED, sem outro terminal ou internet.
- A exportação web é incluída no manifesto de integridade. O ensaio portátil verifica a página, o JavaScript exportado e a exigência de autenticação da API.

### APK integrado 1.0.0

- Primeira candidata à entrega do protótipo do TCC. Android com versionCode 7, pacote e perfil integrado já usados na versão anterior.
- Procedimento de instalação e aceite registrados no guia do APK. A distribuição e a release são etapas separadas.

### Documentação da versão integrada

- Guias de instalação, arquitetura, contratos, operação, segurança, testes e evidências atualizados para o código 0.7.0 na main.
- Registro do modo físico e do relato de funcionamento do Wi-Fi e do pacote portátil. Cenários sem evidência detalhada e o estado da compilação Android são identificados separadamente.
- ADR da ponte física e rede local acrescentado. Registros históricos e pacote de apoio v0.6.0 preservados.

### Pacote portátil para notebook

- Gerador de entrega privada Windows x64 com Node portátil oficial, dependências reinstaladas por lockfile, fluxo físico, estados e snapshots SQLite consistentes.
- Verificador de integridade, iniciador para APK e acesso de firewall por arquivos .cmd. Execução sem download de dependências no notebook.
- Ensaio isolado da restauração e carregamento dos módulos/fluxos, com contas/quartos preservados. César confirmou o funcionamento do pacote no notebook, com registro detalhado por cenário a complementar.
- Credenciais, bancos e ZIP da entrega não são publicados no repositório.

### Rede AP+STA e operação no notebook

- Firmware versionado com AP protegido permanente, configuração do Wi-Fi e caminho/IP do notebook via portal autenticado e persistência NVS. Preserva pinagem, UDP/ACK, sensores, alarme local e OTA.
- Inicializador `Iniciar-SAMAHI-Notebook.cmd` usa o APK instalado sem abrir Expo, mostra a URL do backend e permite reapresentá-la com Enter. Backend também informa o endereço de escuta ao iniciar.
- Firewall opcional inclui UDP4210 restrito à interface/sub-rede do ensaio. Guia documenta redes separadas, mudança de IP e testes físicos pendentes.
- César confirmou o funcionamento do Wi-Fi do ESP após a etapa inicial de compilação. O registro de rede distingue o relato, os testes automatizados e as evidências que faltam.

### APK integrado 0.7.0

- Preparação Android versionCode 6, mesmo pacote e assinatura do SAMAHI integrado, com integração física da bancada.
- Perfil preview fixa a variante integrated e não carrega arquivos .env locais; endereço do backend configurado no aparelho.
- Build interna não representa release final nem aceite de instalação/controle físico no telefone.

### Preparação da integração com ESP físico

- Ponte Node-RED para ESP32-bancada: DHT22/MQ-2, luz PWM e triagem, sem fallback simulado.
- Comandos físicos exigem ACK correlacionado; timeout preserva estado. Reconhecimento de gás restrito ao app não silencia o ESP.
- Agenda Dia/Noite de Brasília persistida no gateway e aplicada com ACK; depende de Node-RED ligado.
- Falha DHT aparece como indisponível; ADC e amarelo temporário do alerta permanecem separados da classificação de triagem.
- Instalador/vínculo com backup preservam contas, concessões e histórico da bancada. Aceite físico e móvel continuam separados dos testes locais.


### Edição de avaliação offline

- Perfil EAS `evaluation` com nome e pacote Android próprios, permitindo instalação junto ao app autenticado.
- Tela de acesso com conta local Orientador, sem senha nem cadastro, e mesmas telas de ambientes/controles em simulação independente.
- Agenda Dia/Noite também funciona no simulador local; comandos manuais pausam a agenda. Nenhum backend, Node-RED ou hardware é acionado nessa edição.
- Inicializador web separado e guia com limitações e roteiro de evidências. Autenticação da edição principal preservada.

### Indicador de quatro cores

- Removida a seleção laranja do app, backend e simulador; novos comandos usam vermelho, amarelo, verde, azul ou apagar. Leitura legada laranja é preservada sem conversão automática.
- Indicador identificado como protótipo simplificado; documentação não apresenta quatro cores como conjunto completo do Sistema Manchester.
- Na bancada ESP32/Node-RED, amarelo passa a usar (255,20,0), antes chamado laranja. A ponte física foi introduzida posteriormente e exige firmware compatível.
- Contratos OpenAPI, requisitos e testes de rejeição de laranja alinhados à mudança.

### Documentação

- Revisão técnica do código 0.6.0: arquitetura, mapa de módulos, requisitos/aceitação, configuração, dados, autenticação, segurança, operação, testes e distribuição.
- Dois contratos OpenAPI 3.1.1 (backend autenticado e Node-RED interno), seis ADRs, glossário e índice com separação entre guias atuais e registros históricos.
- README, contribuição, templates de PR/defeito, fontes e roteiros de evidências alinhados à integração atual; material fechado de Matheus preservado.
- Instruções corrigidas para backend real, agenda Dia/Noite, preferências e APK 0.6.0; limitações de validação física e coleta de incidentes explícitas.

### Manutenção

- CI também abrange PRs cuja base é fix/** ou docs/**, incluindo revisão de documentação em branches empilhadas.
- Verificador local `npm run docs:check` integrado à CI: links Markdown para arquivos, referências internas OpenAPI e identificadores de operação únicos.


## Documentação para Matheus — estágio 0.6.0

- Pacote de 27 páginas para apoiar a atualização da monografia, em PDF, Word e Markdown, com 14 imagens originais/complementares catalogadas.
- Arquitetura, acesso, banco, contrato, luz manual/Dia e Noite, gás, Manchester, histórico, preferências, marca, rede, build e limites de validação consolidados.
- Capturas web atuais em banco descartável, referências oficiais verificadas e roteiro de prints/vídeos; sem apresentar ensaio virtual como hardware físico ou aceite do APK.
- Entrega versionada em docs/material-matheus-v0.6.0/. Nenhuma mudança de comportamento do aplicativo.

## 0.6.0 — APK interno Android gerado

- Base na main após integração das mudanças até o PR #17: interface de produto, histórico de falhas, modos Dia/Noite, identidade e preferências persistentes.
- Versão 0.6.0 / Android versionCode 5; pacote e assinatura existentes. Perfil preview produz APK instalável com acesso HTTP local.
- Registro, download e roteiro de validação em docs/apk-v0.6.0.md. Compilação e instalação são verificações separadas; não é publicação em loja ou release final.
- EAS FINISHED, APK baixado e estrutura/hash/manifesto conferidos. Versão 0.6.0, código 5 e HTTP local confirmados no arquivo; instalação e operação no telefone ainda pendentes.

## Em revisão — preferências locais

- Endereço válido em Configurar conexão salvo automaticamente e restaurado ao reabrir, inclusive sem login ou servidor disponível.
- Tema claro/escuro e opção Reduzir animações preservados no aparelho/navegador; preferência de acessibilidade do sistema continua respeitada.
- Leitura inicial antes da interação; validação de endereço, gravações ordenadas e aviso de falha. Senha/token não entram nas preferências.
- AsyncStorage 2.2.0 compatível com Expo; documentação e evidências em docs/preferencias-locais.md. APK anterior exige nova build para receber a mudança.

## Em revisão — identidade visual SAMAHI

- Símbolo e nome separados; assinaturas para fundos claros/escuros e versão completa para documentos.
- Componente Brand sem placa branca ou descrição minúscula, compartilhado pelo login e pelos cabeçalhos web/mobile.
- Ícone 1024 px, camadas Android adaptativa/monocromática e favicon configurados em app.json; originais preservados.
- Padrão, arquivos, origem das artes e evidências em docs/identidade-visual/README.md. Ícone instalado exige novo APK; nenhuma build nativa gerada nesta mudança.

## Em revisão — modos Dia e Noite

- Automático por LDR substituído por programação diária de horários e intensidades no fuso de Brasília.
- Comando autorizado e confirmado pelo serviço; controle manual pausa os horários até reativação. LDR não altera a luz.
- Node-RED executa a regra sem o app aberto e preserva a configuração em backend/data/node-red-lighting.json. Backup inclui o arquivo quando disponível.
- Roteiro, limitações e fontes em docs/modos-dia-noite.md. Requer reiniciar backend/Node-RED e atualizar o cliente; nenhum APK recompilado nesta entrega.

## Em revisão — histórico de falhas e alertas

- Gás detectado e leitura de gás indisponível passam a aparecer em Falhas / alertas, inclusive registros antigos com estado armazenado.
- Backend persiste perda de comunicação, leitura antiga e recuperação por quarto, sem repetir o mesmo estado a cada consulta ou reinício.
- Amostras antigas não geram nova detecção de gás nem substituem a última leitura válida. Documentação e limites em docs/historico-alertas.md.

## Em revisão — interface do produto

- Entrada exclusivamente por conta; removido o acesso à demonstração.
- Textos operacionais sem rótulos de simulação no painel, catálogo, sensores, gás, histórico e administração. Conexão e confirmação referem-se ao serviço.
- Node-RED e contrato de origem/ACK virtuais preservados. Decisão e evidências em docs/interface-produto.md.
- Mudança no código para revisão; o APK 0.5.0 anterior ainda não contém esta interface.

## 0.5.0 — APK interno gerado para revisão

- Aplicativo atual com login real, permissões, SQLite no backend, painel Stitch e integração local autenticada com o ESP virtual do Node-RED.
- Android versionCode 4, mesmo pacote/assinatura do projeto. Perfil preview produz APK instalável com HTTP local para ensaios; não é publicação em loja ou release final.
- Túnel HTTPS não incluído. O endereço do backend permanece editável em Configurar conexão. Banco, credenciais e arquivos .env locais ficam fora do envio EAS.
- Build EAS concluída FINISHED, APK baixado e estrutura básica/hash conferidos. Link e instalação em docs/apk-v0.5.0.md. Instalação e execução do APK no aparelho continuam pendentes; o teste anterior no Expo Go não substitui essa validação.

## Em desenvolvimento — autenticação e persistência locais

- Iniciador de teste integrado no telefone: seleciona rede, reutiliza Node-RED, abre backend em 3002 e Expo Go em 8082 com endereço do servidor e IP do QR configurados. Instâncias existentes preservadas; regras de firewall específicas e removíveis para a sub-rede local.
- Cliente nativo usa Bearer sem cookies; botão Testar servidor na entrada. Nova suíte de integração reproduz requisições nativas e verifica login, controles, sensores, gás, histórico e logout com banco descartável. Roteiro e limites em docs/teste-app-integrado.md.
- Entrada centralizada horizontal e verticalmente como a demonstração, com rolagem em telas menores. Campos web recebem esquema de cor e estilos de preenchimento automático compatíveis com o tema, incluindo foco; implementação nativa separada sem CSS.
- Administração integrada ao layout Stitch: usuários com busca e cadastro em diálogo, permissões por ambiente com salvamento explícito, cartões de conexões, cadastro/edição de quartos e segurança da conta. Temas compartilhados com a entrada; versões mobile empilham os cartões sem sobreposição.
- Componentes Panel/Note compartilhados entre painel, entrada e administração; removida a página administrativa que duplicava os controles de operação. Configuração do servidor fica recolhida na entrada; o celular prioriza o formulário.
- Correção da regressão visual: painel Stitch restaurado com login real, quartos persistidos e telemetria/comandos autenticados; formulários administrativos acessíveis pelo menu. Entrada reutiliza logo e planta do projeto.
- Backend Express/Better Auth com SQLite local: contas, sessões, quartos, dispositivos, concessões e auditoria persistentes.
- Entrada por email/senha, cadastro pelo administrador, troca/redefinição de senha, desativação/reativação e revogação de sessões.
- Autorizações por quarto/grupo verificadas no servidor e campos da telemetria filtrados; administrador não ignora concessões de operação.
- Comandos mediados pelo backend com confirmação e deduplicação; Node-RED continua sendo simulador, sem hardware real.
- Nova entrada autenticada no app; demonstração antiga disponível isolada de chamadas de rede. Sessão do cliente somente em memória.
- Inicialização do administrador por terminal com senha oculta; backup consistente e roteiro de transferência para notebook.
- Documentação/evidências em docs/autenticacao-persistencia-local.md. Teste Android/LAN/HTTPS, novo APK e revisão da equipe pendentes.

## 0.4.1 — APK de teste com integração Node-RED

- Preparação de APK interno Android com redesign SAMAHI e cliente HTTP Node-RED; versão Android 3.
- HTTP sem TLS permitido apenas no perfil EAS preview para ensaio na rede local; demais perfis o desativam.
- Build começa em demonstração interna, sem embutir IP do computador; endereço editável em Conexões.
- Arquivos .env locais excluídos do envio ao EAS. Equipamento real, teste físico Android e acesso LAN do Node-RED permanecem pendentes.
- Compilação EAS concluída FINISHED; APK disponível e integridade/estrutura básica verificadas. Link, hash e roteiro em docs/apk-v0.4.1.md, PR #9.

## Em desenvolvimento — integração Node-RED local

- Fluxo funcional com ESP virtual, sensores a cada 2 segundos, API HTTP v1 e controles de entradas para testes.
- App web envia luz, intensidade, modo automático, Manchester virtual e reconhecimento de gás pela API; valida confirmação e consulta telemetria periodicamente.
- Teste de conexão por HTTP para endpoints configurados; demo interna anterior preservada quando não há endpoint real.
- Timeout, offline, leitura antiga e mensagens inválidas não geram aplicação otimista. Sem hardware, autenticação real ou publicação em produção.
- Documentação, fluxo exportável, configuração de exemplo, testes e evidências em docs/integracao-node-red-local.md.

## 0.4.0 — SAMAHI, redesign Stitch em revisão

- Nova identidade SAMAHI, temas clínicos claro/escuro, navegação adaptada, planta esquemática e painel baseado nas telas fornecidas por César.
- Seleção, busca e cadastro local de quartos/leitos; rejeição de leito/dispositivo duplicado e validação do endereço. Novos ambientes exigem concessão explícita para outros usuários.
- Estado, cenários e até 30 eventos independentes por ambiente, com cancelamento ao trocar de ambiente/perfil.
- Busca/filtros funcionais no histórico; administração de conexões e permissões adaptada.
- Evidências acadêmicas removidas do produto e mantidas em docs. Valores de gás/latência/firmware/estatísticas inventados no export não incorporados.
- Preservados Manchester manual, confirmação simulada dos comandos, gás independente, reconhecimento e animação da faixa com movimentos reduzidos.
- Quatro PNGs inválidos e inconsistências de nomes/cabeçalhos do material original registradas em docs/redesign-stitch-samahi.md.
- Controle de intensidade web com teclado e valor acessível correto; controle nativo preservado. Iluminação aparece primeiro no painel do celular.
- Código candidato; sem release final, publicação de produção ou novo APK nesta etapa.

## Documentação — arquitetura da base v0.3.0

- Documentação de Arquitetura de Software reconstruída a partir da main 47398c1: contexto, módulos, dados, fluxos, permissões, gás/Manchester, distribuição, decisões, limites e proposta de integração claramente separada.
- Manual de estudo e manutenção com mapa de alterações, exemplos, roteiro de testes, explicação ao orientador e marcações de prints/vídeos/GIFs.
- Corrigida a numeração histórica em CONTRIBUTING: v0.2/v0.3 são entregas de protótipo; Node-RED/ESP32 continuam futuros. Sem alteração no código do app ou na versão 0.3.0.

## 0.3.0 — protótipo interativo em revisão

- Web v0.3.0 publicada em https://tcc-maquete-app.vercel.app, projeto Vercel vinculado ao GitHub; configuração de build/exportação em dist e exclusão de artefatos locais. Acesso HTTP sem login e fluxo de luz/gás conferidos. Configuração proposta na branch feat/publicacao-vercel.
- APK Android v0.3.0 (1) gerado com sucesso no EAS preview, projeto vinculado à conta cesarcfw e exclusões de artefatos/documentação no envio; instalação e teste nativo ainda pendentes.
- Ao voltar ao aplicativo, faixa de gás desliza para a direita em 380 ms e fundo escurecido desaparece junto; movimentos reduzidos fecham imediatamente.
- Alerta ambiental sobreposto de uma borda à outra da tela, com faixas pretas/amarelas em cima e embaixo em loop contínuo e velocidade constante; reconhecimento independente e triagem do paciente explícita.
- Sensor de gás incluído: sem detecção, detectado e indisponível; laboratório e grupo Sensores.
- Borda pulsante Manchester anotada para a etapa visual após validar funções.

- React Native Paper, temas claro/escuro e movimentos reduzidos.
- Perfis fictícios, criação local e concessões por ambiente/grupo.
- Administração de conexão simulada e cancelamento de comandos ao trocar sessão.
- Oito testes de domínio e registro de validação/evidências em docs/registro-v0.3.0.md.
- Sem autenticação real, persistência ou integração ESP32 nesta etapa.

## Planejamento — protótipo Figma de contas e permissões

- 35 telas editáveis mobile/web e 217 ligações de navegação no Figma.
- Propostas de conta por convite, gestão de conexões e acesso por pessoa, ambiente e grupo de funções.
- Registro de referências, critérios de autorização, evidências e limitações em docs/prototipo-figma-contas-permissoes.md.
- Documentação de planejamento: não altera a versão ou o código executável do aplicativo.

## 0.2.0 — prévia visual em revisão

- Identidade escura inspirada nas referências escolhidas por César, implementada com componentes próprios.
- Celular: navegação inferior fixa, cartões em uma coluna e atalhos de intensidade maiores.
- Tablet: navegação inferior e cartões em duas colunas quando houver espaço.
- Computador: navegação lateral fixa e painel em duas colunas.
- Áreas seguras com react-native-safe-area-context; mesma simulação e regras da versão anterior.
- Documentação da origem visual, registro de validação e capturas separadas por tamanho de tela.

## 0.1.0-preview.3 — ajuste Manchester

- Indicador com as cinco cores e respectivos nomes das prioridades do Protocolo de Manchester.
- Laranja e amarelo adicionados; seleção manual e desligado como comando separado de apagar o LED.
- Referência GBCR e roteiro de evidências documentados em docs/manchester.md.

## 0.1.0 — candidato em revisão

- Painel de sensores simulados.
- Luz: ligar/desligar, slider 0 a 100% e atalhos de intensidade.
- Indicador externo azul, verde, vermelho e desligado.
- Cenários normal, sem comunicação, dado antigo e comando sem confirmação.
- Registro da atividade da sessão e roteiro de capturas.
- Documentação, testes de domínio e validação automática por PR.

Validação Android e integração real não realizadas nesta entrega.

## Manutenção do repositório

- Exportações de referência do Stitch e cópias em PDF e DOCX da entrega 0.6.0 arquivadas na tag v0.6.0.
- Regras de exclusão do Git, do EAS e do Vercel ampliadas para evitar o envio de configurações privadas da bancada e do pacote portátil.

