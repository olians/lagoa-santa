# LAGO! 1.0 — auditoria e primeira implementação

> Documento histórico da implementação. A identidade LAGO! foi publicada posteriormente pela PR #3; as referências a branches e versão anterior descrevem o momento da execução.

## Direção aprovada
LAGO! — O portal da cidade. Guia comercial independente de Lagoa Santa, MG.
A identidade usa a palavra-marca aprovada com bússola no O, marinho #0F172A,
laranja #F97316, gelo #F8FAFC e branco. O texto sobre laranja é marinho;
links laranja escuros no modo claro, laranja claro no escuro.
Inter para leitura e Space Grotesk para títulos. Fontes locais (SIL OFL).
A família de componentes existente foi preservada para manter os fluxos testáveis.

## Auditoria do material do Neon
- 10 mockups de referência (desktop, mobile e dark): adaptados para a estrutura
  real de busca, catálogo, mapa, ficha e favoritos, não usados como páginas raster.
- Logo extraído do manual: preservado, reduzido para uso web em WebP sem perdas;
  versão branca de suporte no dark mode.
- Linhas de rota SVG: aplicadas discretamente na abertura da página.
- Estados ilustrados: sem resultados e sem favoritos, decorativos e sem texto embutido
  como fonte de instrução. Os textos e botões continuam HTML.
- Ícones: favicon, Apple Touch, 192/512 e maskable; identidade do PWA é atualizada
  sem alterar manifest id, start URL ou scope.
- Compartilhamento: imagem OG da marca, sem simular fotografias de locais.
- Não utilizados nesta fase: mockups raster, modelos com estabelecimentos fictícios,
  capas fictícias e demais templates de campanha; não são necessários ao carregamento.
- Categorias: ícones de linha consistentes, com rótulos. Marcadores de estabelecimento
  mantêm as categorias e símbolos existentes; agrupamentos adquirem o laranja da marca.

## Garantias desta branch
Não alterar o JSON de estabelecimentos, identificadores, caminhos, URLs canônicas,
chaves de localStorage, consentimento da geolocalização, contatos existentes,
regras de relevância, CSP e política de cache versionado. Nenhuma dependência externa
de runtime, nenhuma conta, analytics ou integração nova. Páginas HTML indexáveis
são regeneradas junto ao release de cache; o domínio permanece inalterado.

## Revisão antes da publicação
- Rodar os testes unitários Node e Python, validação de links e hashes, e integração
  Chromium em todos os breakpoints, incluindo tema escuro, mapa e atualização offline.
- Confirmar a hierarquia visual em celular real e desktop; verificar acessibilidade
  com leitor de tela, teclado, axe e contraste de componentes em todos os estados.
- Aprovação do nome e da transição de comunicação: verificar disponibilidade/registro
  da marca e domínio antes da alteração pública. E-mail e Instagram anteriores mantidos.
- Somente após revisão e autorização, mesclar na main e publicar.

## Etapa 2 — refinamento e validação

Consulte [o relatório de refinamento, validação e checklist para o lançamento](./lago-1.0-etapa-2.md). A versão permanece na branch de desenvolvimento e exige autorização antes do merge e da publicação.
