# Pacote portátil do notebook

Entrega privada para Windows 10 de 64 bits. O iniciador serve a interface web e a API no mesmo endereço e inicia o Node-RED para comunicar com o ESP. O APK integrado já instalado no telefone usa a mesma API.

## Conteúdo e uso

O ZIP leva Node.js **24.22.3 win-x64**, interface web integrada exportada pelo Expo, backend e Node-RED **5.0.8** com dependências, módulos locais, fluxo físico, estado de iluminação e snapshots dos bancos. O gerador prepara as dependências a partir dos lockfiles.

O Node portátil veio do [site oficial](https://nodejs.org/download/release/v24.22.3/), com SHA256 do ZIP conferido no `SHASUMS256.txt` oficial: `e612af99f626ab415ea225af6bce5c971feb448cb5cae250bb1c3fa50c5f7d9f`. A matriz do [Node 24](https://github.com/nodejs/node/blob/v24.22.3/BUILDING.md) lista Windows x64 a partir do Windows 10; não substitui o ensaio no notebook específico. O [Node-RED recomenda Node 24.x](https://nodered.org/docs/faq/node-versions).

1. Extrair toda a pasta **SAMAHI-Notebook** para um caminho curto e gravável, por exemplo `C:\SAMAHI`. Não executar dentro do ZIP nem separar suas subpastas.
2. Abrir **01-VERIFICAR-PACOTE.cmd**. Confere hashes dos arquivos fixos, dependências, fluxo físico e integridade dos dois bancos. Dados mutáveis não são comparados por hash após uso.
3. Conectar notebook e telefone à mesma rede e abrir **02-INICIAR-SAMAHI.cmd**. O iniciador anuncia o IP na rede escolhida para o ESP pareado e mostra **ABRA NO NAVEGADOR**, **COLOQUE NO APP** e o IP para o modo manual. Enter repete os endereços. Ctrl+C encerra os serviços iniciados ali.
4. Se necessário, executar **03-LIBERAR-ACESSO-TELEFONE.cmd** como administrador, após escolher a rede. O firewall permanece ativo; editor Node-RED local em 127.0.0.1:1880.
5. No notebook, abrir o endereço exibido em **ABRA NO NAVEGADOR**. No telefone, informar a URL exibida em **COLOQUE NO APP** no APK integrado. Entrar com as contas existentes. No portal do firmware pareado, escolher **Automaticamente** e conferir o IP descoberto. [Guia de rede e senhas](rede-esp-notebook.md).

O pacote inclui a interface e as dependências para operação na rede do ESP mesmo sem internet. A página e a API usam a porta 3002. O editor Node-RED fica disponível localmente na 1880. A rede própria requer o firmware AP+STA já gravado. Use o APK integrado para controlar a maquete.

## Persistência e privacidade

O empacotador usa `VACUUM INTO` para cada SQLite, incluindo registros no WAL, e `PRAGMA integrity_check` no resultado. Copia o mesmo auth-secret do backend e verifica que fluxos, segredo e JSONs de estado não mudaram durante a captura. Os processos originais não são encerrados nem seus dados substituídos. Cada banco é consistente por si; a captura não é uma transação distribuída entre backend e coletor.

O ZIP inclui contas, hashes de senha, concessões, quartos, históricos e auth-secret, além da chave pareada quando configurada. Se a configuração AP estiver disponível, `PRIVADO/REDE-DO-ESP.txt` registra os dados iniciais gravados no firmware. Senhas alteradas no portal ficam somente no ESP. Guarde o ZIP em canal privado.

As cópias do PC e notebook são independentes, sem sincronização automática. Para uma transferência nova, usar outra pasta com serviços parados no destino, preservando backup do conjunto anterior; não sobrepor WAL/SHM em uso. Guardar o ZIP original como ponto de restauração e continuar trabalhando apenas na pasta extraída.

## Verificação realizada

- Node portátil executado diretamente, sem depender do Node global; manifesto/dependências e dois snapshots íntegros.
- Oito testes backend/transporte/banner executados com os módulos e Node do pacote: autenticação/permissões, histórico, cliente nativo, cadeia física com ACK sintético e saída de URL aprovados. Não enviam comandos ao ESP real.
- Ensaio adicional de restauração em dados/portas temporários: todos os tipos do fluxo completo carregaram; API física devolveu 503 sem ESP, sem fallback simulado; backend iniciou sobre cópia do snapshot preservando contas/quartos e respondeu health 200. Saídas UDP do ensaio foram limitadas ao loopback e injects desativados.
- Lint, tipagem, 31 testes do app e exportação web aprovados na fonte. A etapa não altera telas ou protocolo do dispositivo.
- Após o ensaio isolado, César confirmou que o pacote do notebook funcionou. O [registro de validação](rede-esp-notebook-validacao.md) distingue esse relato dos testes reproduzíveis e dos cenários sem evidência detalhada.

## Manutenção do empacotador

Gerador: [package-notebook.mjs](../scripts/package-notebook.mjs). Modelos do pacote: `scripts/notebook-package`. Ensaio isolado: [test-notebook-package.mjs](../scripts/test-notebook-package.mjs).

```powershell
node scripts/package-notebook.mjs --out C:\EntregaPrivada\SAMAHI-Notebook --runtime C:\Cache\node-v24.22.3-win-x64 --node-zip C:\Cache\node-v24.22.3-win-x64.zip --node-shasums C:\Cache\SHASUMS256.txt
C:\EntregaPrivada\SAMAHI-Notebook\runtime\node.exe C:\EntregaPrivada\SAMAHI-Notebook\scripts\check-package.mjs
C:\EntregaPrivada\SAMAHI-Notebook\runtime\node.exe scripts/test-notebook-package.mjs C:\EntregaPrivada\SAMAHI-Notebook
```

A pasta de saída deve ser nova. Fornecer o runtime extraído do mesmo ZIP oficial cujo manifesto foi verificado. Na máquina de origem, instalar as dependências do app com `npm ci` antes de executar o gerador. O Expo exporta a interface integrada para `tcc-maquete-app/dist` dentro do pacote. O navegador usa o endereço da página como configuração inicial da API. O manifesto inclui os arquivos exportados. Conferir antes de compactar a entrega privada.

**TIRE PRINT DESTA PARTE** — verificador no destino, endereços do console e painel da maquete no navegador, sem senhas. **MOSTRE FUNCIONANDO EM VÍDEO OU GIF** — inicialização no notebook, comandos do navegador e APK com o estado confirmado pelo ESP, reinício e reconexão. Registrar versão, origem física e limitações observadas.
