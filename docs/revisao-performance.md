# Performance, PWA, indexação e manutenção — 22/12/2026

Base de comparação: `3bf6ed956e96657355d08165fd62c3cf6a6c96a5`. O catálogo mantém o blob `52c400d442032828b39bde37d7443b9084bed655` (795 visíveis; IDs ocultos e consolidados preservados). Nenhuma informação comercial foi acrescentada ou inventada. A auditoria examinou a árvore de 542 entradas, os arquivos de aplicação, cache, mapa, busca, metadados, fluxos e automações existentes.

## Inventário medido (bytes não comprimidos)

| Recurso | Antes | Depois |
|---|---:|---:|
| Arquivos obrigatórios na instalação offline | 514 | 11 |
| Bytes obrigatórios na instalação | 5.483.186 | 786.187 |
| CSS crítico (fontes antes embutidas, Leaflet antes conjunto) | 117.675 | 48.628 |
| JS inicial mobile, incluindo Leaflet antes da revisão | 242.225 | 92.295 |
| Conjunto estático necessário para início mobile, incluindo fontes e catálogo | 1.008.888 | 826.816 |
| Páginas do catálogo com HTML indexável | 0 | 42 |
| URLs em sitemap | 3 | 45 |

O mapa local completo (incluindo Leaflet, controlador, CSS, limite municipal, vias, paisagem e distritos) demanda 1.247.505 bytes não comprimidos, apenas quando aberto ou explicitamente preparado offline. As 493 capas públicas somam 3.317.749 bytes e não bloqueiam o núcleo. Os valores são tamanhos de arquivos, não bytes de rede observados nem tempos de carregamento. A hospedagem pode comprimir respostas.

## Arquitetura

- `index.html` + `app.css`: shell, busca e navegação já existentes; fontes WOFF originais separadas com fallback e troca não bloqueante. A busca inicia com preload de dados e scripts deferidos. As imagens continuam lazy.
- `catalogo.js`: evidências, precisão e horários; `busca.js`: índice textual, ranking, intenção, sugestões, distância. Cache limitado de parsing e edit distance em três linhas; reutilização de resultados para a mesma consulta e estado no minuto atual. Debounce de 220 ms; submissão imediata. DOM de lista só substituído quando o HTML muda.
- `interface.js`: funções puras de interface, agrupamento e filtros; `app.js`: coordenação de navegação, filtros e fichas; `storage.js`: preferências locais e URL segura.
- `mapa.js`, `mapa.css` e Leaflet: carregamento demanda. Desktop inicial adia a inicialização até ociosidade; mobile lista não baixa mapa. Uma falha não substitui a lista. Agrupamentos são recriados quando a referência dos resultados, zoom, posição ou modo muda; rótulos cartográficos são coalescidos por frame.
- `pwa.js`: instalação assistida, atualização consentida e download offline. `sw.js` usa `release.js` (lista determinística de hashes Git de recursos atuais). O núcleo é instalado integralmente antes da ativação, com verificação de bytes e fallback offline; um arquivo secundário não bloqueia a instalação. Recursos opcionais são baixados sob demanda, com lotes de quatro e retomada. A ativação remove caches de versões anteriores. Links externos não são armazenados. O usuário escolhe quando atualizar; após fechar todas as abas a nova versão também ativa normalmente.
- `guia/`: 15 categorias, 14 bairros com ao menos oito registros e 12 fichas individuais com endereço confirmado em fonte pública, indicação presencial ou site confirmado e sem revisão de unidade/funcionamento. Fonte e data de endereço aparecem na ficha; não se declara operação atual, avaliação ou estoque. Bairros continuam sendo referências. IDs permanentes nas fichas; listagens encaminham às fichas interativas antigas quando não existe página individual. A lista e a busca originais continuam acessíveis.
- `scripts/gerar_publicacao.py`: páginas estáticas, sitemap e manifesto versionado. `scripts/validar_publicacao.py`: links, canonicals, sitemap e hashes. Páginas de registros que deixam de cumprir critérios são removidas na próxima geração.
- `404.html` e `offline.html`: caminhos de recuperação, noindex. Robôs: o arquivo existente já aponta para o sitemap; regras de robots só são efetivas na raiz do host, fora do controle do projeto GitHub Pages em subpasta.

## Operação

1. Edite a base e/ou código. Mantenha informações privadas fora do repositório.
2. Execute `python scripts/gerar_publicacao.py`. Inclua todos os arquivos gerados e as exclusões de páginas antigas no commit.
3. Execute `python scripts/gerar_publicacao.py --check`, `python scripts/validar_publicacao.py`, `python scripts/validar_catalogo.py`, `python -m unittest discover -s tests -p 'test_*.py'`, `node --test tests/*.test.js`.
4. O push dispara qualidade, interface responsiva, laboratório de performance e Pages. A CI não edita a branch. A geração deve ser feita antes do commit e validada no checkout completo.
5. Em caso de remoção de ficha, rode novamente o gerador e valide a ausência nos arquivos públicos. Uma cópia offline antiga em um aparelho desconectado só pode ser atualizada quando voltar a conectar; não prometer apagamento remoto de caches ou do histórico git.
6. Para medir localmente: execute `npm ci --ignore-scripts` para instalar a versão fixada no lockfile, configure `CHROME_PATH` ou Chromium e execute `node tests/ui-smoke.cjs` ou `node tests/performance.cjs`. `BASELINE_DIR` aponta para checkout separado da revisão de referência.

## Escopo da medição

O workflow Performance e offline compara três navegações frias em Chrome 390 × 844, CPU simulada 4×, 150 ms de latência, 1,6 Mbps download, 0,75 Mbps upload. O servidor local usa gzip para textos e bloqueia terceiros no laboratório. Registra LCP e soma de deslocamentos de layout sem entrada recente como aproximação conservadora de CLS durante a janela medida; registra prontidão e tempo de uma consulta explícita, transferências e quantidade de recursos. Isso **não** é medição de INP de campo. Alvos: LCP ≤ 2,5 s, INP ≤ 200 ms, CLS ≤ 0,1; dependem de dispositivos e rede. Search Console, CrUX e indexação efetiva não podem ser certificados por geração de sitemap. O teste offline usa service workers reais, provoca falha cartográfica, retoma download e pesquisa offline após recarregar. Resultados de CI devem ser consultados em Actions; não se alega aprovação antes da execução.

Pendências: medição de campo sem rastreamento no próprio site (Search Console/CrUX onde houver cobertura), testes Safari/iOS e leitores de tela reais, simulação de quota esgotada e atualização de PWA instalada em múltiplas abas, verificação de links externos e confirmação de endereços/contatos adicionais. Separação adicional de filtros, fichas e compartilhamento pode ser gradual após estabilizar os testes; não foi feita uma reescrita total da aplicação.

## Medição de primeira rodada no GitHub Actions

[Execução 51181691136](https://github.com/olians/lagoa-santa/actions/runs/51181691136), commit `c7958fc`. Três amostras por versão, medianas:

| Medida de laboratório | Antes | Primeira versão otimizada |
|---|---:|---:|
| Prontidão da busca | 2.255 ms | 1.711 ms |
| LCP | 1.228 ms | 1.688 ms |
| Deslocamentos sem input (janela observada) | 0,0267 | 0,0014 |
| Transferência de recursos (gzip e cabeçalhos; não inclui todo o documento) | 250.387 B | 203.346 B |
| Tempo de consulta explícita (inclui 100 ms de observação) | 210 ms | 212 ms |
| Leaflet requisitado na entrada mobile | Sim | Não |

A primeira rodada mostrou melhoria de prontidão e estabilidade, redução de tráfego e LCP ainda dentro da meta, porém maior que o baseline. O tempo de consulta não apresentou melhoria material nesta amostra. A versão seguinte antecipa o carregamento do peso bold da fonte para tentar reduzir a espera; a mesma CI mede o resultado.

Resultados desta primeira rodada: catálogo e publicação aprovados (31 testes Node, 9 Python, 48 páginas, 45 URLs, hashes de 11 essenciais/554 opcionais); interface aprovada nos oito viewports; offline real aprovado, incluindo ausência de pré-cache de capas, falha de vias, retomada, recarga, pesquisa e mapa offline. GitHub Pages publicou com sucesso.

## Segunda rodada e transição de cache

[Execução 51182140547](https://github.com/olians/lagoa-santa/actions/runs/51182140547), commit `00489e0`: mediana da prontidão 2.244 → 1.790 ms; LCP 1.224 → 1.680 ms; deslocamentos iniciais 0,0267 → 0,0014; recursos transferidos 250.387 → 203.414 B; consulta explícita 197 → 204 ms (inclui janela fixa de 100 ms). Todas as amostras otimizadas ficaram abaixo de 2,5 s de LCP. O preload da fonte não eliminou o aumento de LCP em relação à referência, mas as métricas de prontidão, tráfego e estabilidade melhoraram. O INP de campo permanece não medido. Testes de catálogo, interface, offline e publicação aprovados novamente.

A inspeção em um navegador com o service worker anterior encontrou a página inicial antiga ainda em cache (o novo catálogo HTML já estava publicado). Para a primeira transição, o novo worker ativa automaticamente **somente** quando identifica cache legado, depois de validar todo o núcleo. Atualizações seguintes continuam consentidas. Na ativação, cópias opcionais de versões anteriores só são reaproveitadas se estiverem na lista pública atual e tiverem o mesmo hash, evitando tanto redownload quanto reaproveitamento de fichas/imagens retiradas. O controlador novo e seu CSS são preparados para usuários com mapa legado; falhas desse aquecimento não bloqueiam o núcleo. A migração foi acrescentada ao teste Chrome com checkout real da versão anterior, mudança do servidor para a nova versão, remoção do cache legado e recarga/pesquisa/mapa offline. Um aparelho que permaneça desligado ou desconectado não pode receber a atualização.

## Terceira rodada — teste de migração

[Execução 51182699024](https://github.com/olians/lagoa-santa/actions/runs/51182699024), commit `354e1e4`: prontidão 2.116 → 1.771 ms; LCP 1.168 → 1.604 ms; deslocamentos iniciais 0,0267 → 0,0014; recursos transferidos 250.387 → 203.414 B; consulta explícita 180 → 175 ms (inclui janela fixa de 100 ms). Instalação limpa e uso offline passaram; a primeira verificação de migração expirou ao esperar a nova interface imediatamente após a exclusão dos caches. A exclusão por si só não prova que a nova versão já assumiu o controle da aba. O teste passa a aguardar a troca efetiva de controlador e o estado ativado antes de recarregar, e também verifica a conservação de um favorito real. O resultado completo da migração estará no workflow da revisão subsequente; não se presume aprovação.

[Execução 51245242614](https://github.com/olians/lagoa-santa/actions/runs/51245242614), commit `0b58571`: qualidade do catálogo e interface passaram, instalação limpa e uso offline passaram. A recarga imediata do documento legado ainda não mostrou a nova interface, mesmo depois da troca de controlador. No site real, o painel de atualização foi exibido e, após escolher atualizar e recarregar, a interface e o painel offline novos ficaram visíveis, com o histórico de pesquisas preservado. O próximo teste distingue cache íntegro, recarga imediata, nova navegação no mesmo cliente e navegação offline pela raiz; ele registra se a primeira recarga serviu o HTML novo, sem esconder eventual comportamento transitório.

[Execução 51245583629](https://github.com/olians/lagoa-santa/actions/runs/51245583629), commit `9aac0da`: cache novo contém o HTML íntegro e a troca de controlador foi observada. O documento recarregado não apresentou o controle offline; uma navegação subsequente no mesmo cliente excedeu o tempo limite de carregamento. O cenário de recuperação passa a examinar o corpo da resposta e fechar/reabrir a aba dentro do mesmo perfil, preservando os favoritos e demais dados locais. A necessidade eventual de fechar a aba é uma limitação da migração legada, não uma exigência de instalação limpa.

O cache legado usa o prefixo `ls360-<escopo>-` e seu evento de ativação exclui todos os demais caches com esse prefixo. A rodada seguinte isola o núcleo em `ls360-v2-<escopo>-`, preservando a identificação e remoção controlada dos caches antigos. Assim, a ativação tardia de um worker legado não consegue excluir o novo núcleo. A migração também espera que o worker antigo esteja plenamente ativado antes de simular a troca da publicação. O namespace v1 otimizado continua sendo reconhecido para reaproveitamento de recursos opcionais verificados; apenas o cache monolítico dispara a migração automática.
