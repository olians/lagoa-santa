# LAGO! 1.0 — Etapa 2: refinamento e validação

> Documento histórico da implementação. A identidade LAGO! foi publicada posteriormente pela PR #3; as referências a branches e versão anterior descrevem o momento da execução.

Data da execução: 23/12/2026 (America/Sao_Paulo). Branch de desenvolvimento: `feat/lago-1.0`.
Ponto de partida: `8a32ee9fd26e438806a12c8bc973578aacfb320f`.
Versão pública de referência (main): `319e6d7b7374a52de330d73e24e66cf4f1e049e1`.

**Esta entrega não publica nem mescla a branch principal.** A autorização de publicação continua sendo uma decisão do responsável pelo projeto.

## Auditoria de identidade e fluxos

Material consultado: documentação de primeira implementação, código, fontes e recursos locais, e os dez mockups em LAGO-VISUAL-KIT-V1.zip, incluindo os tokens e o Design System V1.0 do Neon. O PDF separado do manual não foi anexado; as referências ao manual presentes no design system e o logotipo aprovado do kit foram utilizados. Nenhum mockup raster foi utilizado como interface e não houve invenção de fichas comerciais.

| Mockup | Implementação refinada |
|---|---|
| Desktop — home clara | Busca e título em uma faixa de largura total, caixa de exploração e prévia cartográfica real em colunas. |
| Desktop — resultados | Lista e mapa compartilhando o contexto, título explícito, cartões com ações e indicação de evidência preservada. |
| Desktop — ficha | Diálogo já existente, com contato e rota em destaque, dados e fontes acessíveis. Preserva o retorno de foco e a pesquisa. |
| Desktop — categorias e bairros | Categorias de consulta rápida e seis bairros com maiores quantidades de registros no catálogo. “Ver todos” abre o filtro existente. |
| Desktop — home escura | Logo original em base branca, superfícies marinho e grafite, navegação e texto de ação acessíveis. |
| Mobile — home | Busca acima da dobra, atalhos de necessidade, categorias e bairros. A lista inicial não inicia Leaflet nem baixa cartografia completa. |
| Mobile — resultados | Cabeçalho, busca, filtros, título, ordenação, contagem e ações rápidas; estado sem correspondência preservado. |
| Mobile — mapa | Corrigida a altura herdada da versão antiga que deixava espaço branco. Mapa ocupa a maior parte da tela, com lista de retorno, legenda e controles adequados ao toque. |
| Mobile — ficha | Diálogo inferior com logotipo registrado quando disponível, contato e rota, ações secundárias, fontes e dados, sem avaliações inventadas. |
| Mobile — favoritos | Título dedicado, explicação de armazenamento local, estado vazio e remoção; nomes acessíveis e contagem disponível ao leitor de tela. |

A prévia do mapa em desktop é um SVG de baixa complexidade gerado por `scripts/gerar_previa_mapa.py` a partir dos dados cartográficos locais existentes, com atribuição visível e duas versões de cor. A interface de Leaflet permanece sob demanda até que haja uma busca, abertura explícita ou outro fluxo que requeira o mapa. A prévia não contém marcadores fictícios ou fotografias de estabelecimentos. A versão real usa o mesmo conjunto de ruas e coordenadas com uma paleta de vetores menos saturada e marcadores laranja de alto contraste.

## Alterações e correções

- O contraste das ações laranja utiliza texto marinho, inclusive no botão de aplicar filtros. O foco do campo de busca recebe contorno visível.
- Correções de nomes acessíveis no logotipo, favoritos, botão de filtros e salvar; filtros ativos passam a ter semântica de grupo.
- Mapa mobile com altura adequada a telas baixas; estados de erro, carregamento, conexão e indicação de cache mantidos.
- A seleção de bairro reutiliza controles e índice existentes. O filtro utiliza o nome e a quantidade originados do próprio catálogo.
- A preferência de tema já armazenada em `lsdark` (0/1) passa a ser respeitada também pelas páginas estáticas. Instalações sem escolha explícita seguem o tema do sistema. Sem armazenamento novo de posição ou dados pessoais.
- As fontes Inter e Space Grotesk foram convertidas de WOFF para WOFF2, conservando os mapas de caracteres. Os WOFF originais continuam no repositório; a versão compacta da logo mantém a arte aprovada, com 384 × 100 px para exibição de até 3x no cabeçalho. O WebP original de 600 × 156 px continua disponível.
- As fontes e os recursos do visual estão hospedados localmente. Retirado o aquecimento redundante das fontes DM antigas no PWA.
- A ativação do service worker mantém os recursos de mapa anteriormente preparados: copia apenas bytes íntegros e solicita a versão atual dos arquivos alterados. A falha de rede ou de quota não invalida o núcleo; mapas nunca preparados continuam sob demanda.
- `.gitattributes` fixa LF para arquivos de texto e protege binários. O gerador usa bytes UTF-8/LF e caminhos POSIX, evitando hashes divergentes em checkouts Windows/GitHub Pages. A validação estática permite somente o caminho conhecido do script local de preferências nas páginas do guia, sem relaxar a CSP.
- Metadados Open Graph complementados com dimensão e descrição da imagem. Canonicals e sitemap foram conferidos; os arquivos estáticos foram regenerados.
- Os três workflows executam na branch de desenvolvimento. Nenhum workflow de publicação foi adicionado.

## Preservação da base e privacidade

`empresas.min.json` permanece com o blob Git `52c400d442032828b39bde37d7443b9084bed655`, idêntico ao commit de partida. 795 registros públicos, 1.127 ocultos, 439 mapeados. Nenhum registro, identificador, categoria cadastral, fotografia comercial, dados de contato, e-mail de contato, Instagram, domínio, chave de favoritos ou URL canônica foi alterado. O conjunto cartográfico permanece intacto. As mudanças concentram-se na apresentação, acessibilidade, preparação offline e validação.

O portal continua sem login, anúncios e analytics próprios; geolocalização é opcional. Requisições externas de mapa continuam dependentes da escolha de camada, e links comerciais externos mantêm o comportamento existente. A política CSP permanece idêntica à da etapa anterior.

## Desempenho e metodologia

Fontes da marca antes: 176.144 bytes em WOFF. Depois: 128.508 bytes em WOFF2 (redução de 47.636 bytes, 27%). Logo original: 41.104 bytes; versão compacta: 22.662 bytes (redução de 18.442 bytes, 45%). Núcleo offline antes: 21 recursos, 1.199.247 bytes; depois: 23 recursos, 1.183.043 bytes (redução aproximada de 1,35%, mesmo com duas prévias cartográficas novas). 493 capas comerciais seguem fora do pré-cache inicial de núcleo.

Testes em navegador Chrome local, Playwright 1.66.1 e axe-core 4.14.1. O laboratório mobile simula download de 1,6 Mbps, upload de 750 kbps, latência de 150 ms, CPU limitada a 4×, cache frio, viewport de 390 × 844. Foram realizadas três observações por cenário. A referência histórica do laboratório é `3bf6ed956e96657355d08165fd62c3cf6a6c96a5`, usada também no teste monolítico legado. Não é a entrada desta rodada de identidade visual.

Lighthouse 13.9.1 em servidor local com gzip e prefixo `/lagoa-santa/`, tal como a URL em GitHub Pages (o catálogo público atual responde com gzip). Resultados são de laboratório, não de produção ou CrUX. O máximo de eventos de interação do Playwright é uma medida de amostra; não é INP de campo. Heap JS coletado via Chrome DevTools Protocol após uma consulta, não RAM total do navegador.

### Resultados executados em 23/12/2026

| Validação | Resultado local |
| --- | --- |
| Testes JavaScript | 55 aprovados |
| Testes Python | 19 aprovados |
| HTML / capas SVG / sitemap | 48 páginas / 493 capas / 45 URLs validadas |
| Integridade offline | 23 recursos de núcleo e 558 opcionais verificados |
| Chromium / Playwright | 10 viewports (320×700 a 1920×1080, incluindo 390×420) |
| axe-core WCAG 2.1 A/AA | 26 estados reais, zero violações detectadas |
| Teclado, busca, filtros, bairros, ficha, favoritos, tema, mapa | Exercitados em navegador; ausência de overflow horizontal e erros inesperados de JS/CSP nos cenários de interface |
| Offline | Busca e mapa, falha isolada e retomada; atualização de duas abas; migração da versão monolítica; atualização da versão publicada com mapa preparado, favorito e tema preservados em teste real |

Lighthouse:

| Métrica | Mobile | Desktop |
| --- | ---: | ---: |
| Performance | 94 | 100 |
| Acessibilidade | 100 | 100 |
| Boas práticas | 100 | 100 |
| SEO | 100 | 100 |
| LCP | 3,08 s | 0,50 s |
| CLS | 0,0056 | 0,0018 |
| TBT | 69 ms | 0 ms |
| FCP | 1,18 s | 0,31 s |

O alvo de performance >95 não foi atingido em mobile nesta medição; LCP mobile ainda merece melhoria. Sem alegação de INP de campo, instalação pelo diálogo nativo ou auditoria WCAG manual completa. A interface foi avaliada em 26 capturas reais. A CI de validação será executada no push da branch.

Comparação de laboratório mobile (medianas, referência histórica versus candidato; as fontes e identidade mudaram entre versões):

| Indicador | Histórico | Candidato |
| --- | ---: | ---: |
| Interface pronta | 2.416 ms | 2.387 ms |
| LCP | 1.412 ms | 2.380 ms |
| CLS | 0,0557 | 0,0008 |
| Dados transferidos por subrecursos | 250.387 B | 322.436 B |
| Busca | 202 ms | 201 ms |
| Maior evento de interação amostrado | 56 ms | 72 ms |
| Heap JavaScript após busca | 7.819.280 B | 6.055.408 B |

O ganho de estabilidade e heap não elimina o aumento do LCP e de bytes transferidos do novo visual. O mapa interativo deixou de ser solicitado na abertura mobile; o carregamento de dados extras depende de uso. O manifesto de release regenerado tem identificador 5cfd96de5fb9173ce02c. O catálogo permanece byte a byte idêntico.

## Checklist de lançamento

- [x] Identidade preservada, logo original, tipografia e cores locais.
- [x] Catálogo e IDs preservados integralmente por hash.
- [x] Sem anúncios, login ou novos serviços externos.
- [x] Sitemap, canonical, Open Graph, dados estruturados e política CSP conservados.
- [x] Núcleo offline regenerado com hashes verificados, imagens sob demanda.
- [x] Branch exclusiva de desenvolvimento e CI de validação configurada.
- [ ] Realizar revisão em aparelho físico Android/iOS e leitor de tela (TalkBack, VoiceOver ou NVDA). Axe não substitui revisão manual completa WCAG.
- [ ] Testar instalação pelo diálogo nativo em aparelho real, incluindo iOS.
- [ ] Aprovação final do responsável sobre identidade e comunicação, inclusive nome/marca.
- [ ] Revisar proteção de main, configuração atual GitHub Pages e política de cabeçalhos na hospedagem.
- [ ] Planejar monitoramento independente, sem analytics próprios, de SEO e métricas reais de uso/performance após eventual lançamento.
- [ ] Fazer merge e publicar somente com autorização expressa.

O catálogo ainda possui registros sem horários e dados a confirmar. Essa etapa não faz verificação comercial individual nem altera sua evidência. Consulte os relatórios estruturais agregados da auditoria anterior.

## Como reproduzir

```sh
npm ci --ignore-scripts --no-fund
npx playwright install chromium
node --test tests/*.test.js
python3 -m unittest discover -s tests
python3 scripts/gerar_previa_mapa.py
python3 scripts/gerar_publicacao.py
python3 scripts/gerar_publicacao.py --check
python3 scripts/validar_publicacao.py
python3 scripts/validar_seguranca.py
python3 scripts/validar_catalogo.py
npm run test:ui
npm run test:accessibility
npm run test:offline
```

O navegador local pode ser indicado por `CHROME_PATH`, e o Python por `PYTHON_PATH`. Para salvar capturas de Chromium, indique `SCREENSHOT_DIR` com caminho fora da árvore publicada. Para testar atualizações reais, `BASELINE_DIR` aponta para o checkout da versão monolítica histórica e `PREVIOUS_DIR` para o checkout da main anteriormente publicada, como no workflow de performance. Os testes não abrem links comerciais ou tiles externos.
