# Etapa 3A — estabilidade de publicação, privacidade e mapa

Base auditada: main em `b7f22280319ecaa1670452b202a9be95b73ec730` (identidade LAGO!, etapas anteriores mescladas).
Referência civil: 23/12/2026, America/Sao_Paulo. Não alterar a identidade, catálogo, IDs, favoritos, licenças ou arquitetura estática.

## Achados e correções

| Prioridade | Achado | Tratamento |
|---|---|---|
| Alta | Aviso de atualização dependia exclusivamente de `registration.waiting`; não ocultava sempre o aviso obsoleto. | Acompanhar installing/waiting/active, estado installed/redundant, controllerchange, foco, visibilidade e reconciliação em tarefa posterior; informar erro e permitir tentativa/adiamento. |
| Alta | Atualização de aba já controlada recarregava sem conservar busca/seleção. | Handoff de sessão descartável, vinculado à URL, válido por dois minutos; sem localização, sem dados de formulário e sem transmissão. Um reload por documento para mudança real de controlador. |
| Média | Migração de mapa completo podia esperar rede indefinidamente. | Limite de 90 s para download do núcleo e de 12 s para completar recursos cartográficos da versão nova; o núcleo íntegro independe do mapa opcional. |
| Alta | Ficha usava panInside apenas no desktop; ponto dentro da tela ou mapa ainda não carregado podia ficar imóvel; agrupamento representava centróide. | Centralizar ponto cadastrado e dar zoom mínimo 18; marcador próprio mesmo em sobreposição; no celular abrir superfície mapa atrás da ficha; fechar mantém mapa e botão Ver lista; não criar ponto para ficha sem coordenadas. |
| Média | CI testava versão v2 fixa, não a base atual da PR. | Referência histórica imutável + base exata da PR; push usa commit anterior, execução manual aceita SHA anterior. |
| Média | README e documentos visuais ainda descreviam branch de desenvolvimento. | Atualizar estado publicado e distinguir documentos históricos; esta etapa não mescla/publica. |

O aviso persistente foi observado anteriormente em produção; a causa exata naquela sessão não foi estabelecida. A correção trata as condições reproduzíveis por testes de ciclo de vida, e não pressupõe que o servidor estivesse errado.

## Superfície de privacidade e segurança

- Base sem alteração de bytes: 795 fichas públicas; 1.127 ocultas com metadados mínimos, 24 redirecionamentos. 439 pontos mapeados; 356 sem ponto. Sem geocodificação ou novas informações comerciais.
- Inspeção do snapshot corrente: a busca agregada de IDs ocultos em documentos, HTML, scripts e metadados textuais não encontrou correspondências fora de um teste de regressão legítimo de remoção. Nenhum valor oculto foi impresso. A validação de contratos continua obrigatória.
- Relatórios públicos históricos `revisao-catalogo.md`, `revisao-fotos.md` e `retomada-instagram.md` contêm, respectivamente, 419, 148 e 241 ocorrências de URLs (não são contagens de empresas nem certificação dos links). Exigem revisão editorial de necessidade/proporcionalidade antes de republicação; mantidos para não destruir fontes nem fabricar correspondências.
- Validação de superfície corrente adicionada ao CI com saída agregada: caminhos de manutenção/backup/credencial, artefatos e padrões de segredo comuns, ID oculto fora do contrato (exceção de testes). Não comprova ausência de dados pessoais, segredos ou exposição histórica.
- A CSP limita scripts e conexões ao próprio projeto; a camada OSM online continua opcional, sem cache de terceiros pelo worker. Links externos e formulários preservam os controles de isolamento existentes. Worker verifica origem e subcaminho dos clientes; o protocolo de consulta de versão não retorna dados comerciais nem preferências.
- O repositório foi confirmado público, com main como ramo padrão. O conector recorrente não fornece configuração Pages, proteção/rulesets, permissões de logs/artefatos e secret scanning completos. Não foram acessadas informações ocultadas no histórico nem alteradas configurações administrativas. Arquivos de manutenção devem ficar em armazenamento privado, não simplesmente em diretórios ignorados do repositório público.

## Runbook operacional

1. Preparar branch a partir da versão publicada; conferir evidência vigente e gerar release com `python3 scripts/gerar_publicacao.py`. A execução verifica data civil; para auditoria reproduzível use `--as-of AAAA-MM-DD`. Não corrigir datas artificialmente.
2. Executar `python3 scripts/gerar_publicacao.py --check`, `python3 scripts/validar_publicacao.py`, `python3 scripts/validar_seguranca.py`, `python3 scripts/validar_privacidade_publicacao.py`, validação do catálogo, testes Python/Node, UI/acessibilidade e performance/offline (CI). Verificar os três workflows no SHA do PR.
3. Após revisão e autorização do responsável, mesclar. Confirmar o deploy Pages correspondente. Em navegador normal e instalado, abrir painel offline e conferir a versão ativa; aceitar a atualização, fechar ficha, confirmar centro/seleção, voltar à lista e conferir pesquisa/favoritos. Testar duas abas e offline. Uma primeira migração de versão antiga que não conhece o handoff não consegue recuperar buscas transitórias da aba anterior; favoritos/tema locais permanecem.
4. Se publicação parcial/CDN oferecer conteúdo não correspondente ao release, o novo núcleo é recusado; o anterior permanece. Não estimular o visitante a limpar todos os dados do site. Aguardar a publicação completa e verificar novamente. Se o mapa opcional falhar, manter lista disponível e preparar mapa depois com conexão.
5. Rollback: abrir PR de reversão do commit problemático, preservar minimização/remoções e IDs, regenerar release a partir do estado seguro, confirmar todos os testes; nunca reativar uma base anterior que contenha campos retirados. Após deploy, confirmar nova versão ativa e ausência de caches antigos gerenciados pelo projeto. Não reescrever histórico automaticamente.
6. Revisão semanal somente leitura no workflow de catálogo: evidências expiradas, geração estática divergente e sinais estruturais exigem PR de revisão; nenhuma alteração comercial automática. O gerenciamento privado deve registrar fonte, data, finalidade e resolução, sem anexar dados pessoais à issue pública.

## Pendências não bloqueantes e responsabilidade

| Prioridade | Pendência | Dependência |
|---|---|---|
| Alta | Verificar Settings → Pages, deploy e proteção de main/rulesets; exigir checks e revisão, sem alterar por este PR. | Responsável com acesso administrativo. |
| Alta | Revisar exposição histórica, retenção/visibilidade de artefatos e logs, backups, secret scanning e direitos de titulares; avaliar remoção/rotação somente com decisão explícita. | Responsável/administrador; não recuperar conteúdo ocultado. |
| Média | Triar relatórios comerciais históricos e metadados de imagens; migrar manutenção privada e manter apenas fontes necessárias públicas. | Verificação humana; sinais heurísticos não são prova. |
| Média | Medir PWA instalado em Safari/iOS/Android físico, condições reais de CDN/rede lenta/quota e atualização da publicação após merge. | Dispositivos, deploy e observação em campo. |
| Média | Rever 356 fichas sem ponto e precisão das demais por fontes documentadas, sem estimar posição. | Etapa de dados, fora desta estabilização. |

Não houve fusão de empresas, nova pesquisa comercial, reescrita de histórico ou deploy executado por esta etapa.

## Observação de CI
A primeira execução de performance passou no laboratório, offline e atualização em duas abas, mas a prova monolítica leu o cache ainda vazio durante instalação. O teste foi endurecido para aguardar explicitamente o booleano avaliado, controlador ativado, ausência do cache anterior e contagem completa do núcleo; não reduz os critérios de aceitação.
