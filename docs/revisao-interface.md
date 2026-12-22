# Revisão de experiência — 22/12/2026

Base: main @ 23bcae06dcc10f007c827f4f3566b59ee13226bb. Segue a auditoria de UX e as revisões de catálogo e busca. O catálogo e o motor de busca mantêm os mesmos bytes; não altera IDs, URLs, favoritos ou evidências.

| Fluxo | Antes | Depois |
|---|---|---|
| Início mobile | Mapa e painel disputavam a altura da tela | Busca e necessidades imediatas primeiro; categorias reordenadas |
| Navegação | Destinos/controles distribuídos no cabeçalho | Início, Explorar, Mapa e Salvos na barra inferior até 820px; no cabeçalho no desktop |
| Resultados | Painel parcial e botão de alternância pouco explícito | Lista em tela inteira no mobile, alternância Lista/Mapa, desktop em duas colunas por padrão |
| Mapa | Agrupamento por varredura, marcador abria ficha de imediato | Agrupamento espacial determinístico, seleção e prévia, indicação de aproximação, sincronização lista/marcador |
| Localização | Solicitação direta pelo navegador | Explicação antes da autorização; busca por bairro sem permissão e desativação explícita |
| Filtros | Categorias e subcategorias independentes, lista de bairros longa | Subcategorias por categoria, busca de bairros sem acentos, filtros usuais separados dos avançados, chips removíveis, cancelamento e limpeza sem apagar busca |
| Ficha | Recriava a lista e movia o mapa automaticamente | Seleção sem reconstruir a lista, restauração de rolagem e foco ao fechar |
| Acessibilidade | Controles ocultos no cabeçalho mobile e alvos menores | Navegação identificada, tema acessível, alvos de 44px nos controles prioritários, foco visível, diálogo nomeado, texto maior, redução de movimento e ajuste ao teclado |

O mapa continua usando Leaflet e as fontes cartográficas do projeto. Aglomerados são centros visuais de pontos, não coordenadas atribuídas a estabelecimentos. "Ponto aproximado" inclui dados sem confirmação de coordenadas. As contagens dos filtros são do cadastro (não são contagens de disponibilidade em tempo real). A localização, quando autorizada, permanece em memória e permite apenas estimativa de distância em linha reta.

## Validação

- Testes unitários de catálogo, busca, agrupamento, bairro/subcategoria, coordenadas e mudança de viewport em `tests/*.test.js`.
- Validação estrutural de catálogo e preservação do hash do arquivo de dados.
- `tests/ui-smoke.cjs`: Chromium, 320×700, 360×740, 390×844, 412×915, 768×1024, 1024×768, 1440×900, 390×420. Inclui navegação, consulta, contatos presentes, fechamento por Escape, foco, alternância mapa/lista, salvos, filtro, alternativa à localização, tema escuro e largura.
- Workflow **Interface responsiva** executa o teste de navegador automaticamente. O executável Chromium não estava disponível no ambiente local de edição; a execução visual deve ser conferida no resultado do workflow.
- Leitores de tela físicos, teclado virtual de aparelhos reais, Safari/iOS, contraste de todos os elementos em hardware real e atualização imediata de PWA já instalada ainda requerem verificação manual. Não se alega conformidade WCAG integral.
