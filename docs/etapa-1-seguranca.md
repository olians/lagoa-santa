# Etapa 1 — segurança, privacidade, confiabilidade e publicação

Base da auditoria: `14805f178d79d0b7e9ec3cc07509fee212d3deb9`. O trabalho mantém os 1.922 IDs e a composição atual do catálogo (795 visíveis e 1.127 ocultos); não inventa horários, contatos nem coordenadas.

## Correções e critérios

- Validador de catálogo: permite retirada definitiva de uma ficha, com ID preservado em registro oculto mínimo, sem exigir que o estabelecimento seja redirecionado a outro. Impede reativação ou troca indevida de vínculos de registros ocultos. A interface respeita a retirada também em links antigos.
- Horários: calendário civil de Lagoa Santa, no fuso America/Sao_Paulo, incluindo datas móveis; feriados, pontos facultativos e calendário fora da janela conhecida recebem tratamento conservador. Exceções explícitas prevalecem. Não informa abertura quando não há evidência suficiente. Reavaliar anualmente feriados e pontos facultativos; decretos municipais podem alterar o expediente. O calendário recorrente cobre 2024–2030 e não substitui a confirmação com o estabelecimento.
- CSP nas 48 páginas: restringe scripts, conexões, imagens e workers a origens necessárias, proíbe execução de atributos de evento inline. JSON-LD continua como dados inertes; estilos inline continuam permitidos para Leaflet/interface. A política de referrer padrão continua no-referrer; apenas as imagens previamente escolhidas do OSM usam strict-origin-when-cross-origin, conforme política do provedor. O mapa local permanece padrão e fallback. A escolha do mapa online explica o envio da área visualizada.
- Verificação de URLs, armazenamento, caminhos de capas e SVGs; todos os 493 SVG de capa são invólucros de imagem JPEG, sem conteúdo ativo. Não há alegação de inexistência absoluta de vulnerabilidades. Leaflet é a versão 1.9.4 vendorizada: entradas textuais usadas na interface de mapa são escapadas; revisar dependência em manutenção futura.
- PWA: valida integridade antes de salvar recursos; preserva núcleo anterior se a instalação falhar; não considera downloads completos quando gravação em cache falha; serve conteúdo verificado online mesmo se o cache opcional falhar; migra somente recursos ainda presentes e com conteúdo idêntico na versão nova. Coordena recarga de abas do guia sem apagar favoritos ou preferências; não recarrega formulários externos ao guia. Feedback de interrupção e retomada.
- Dependências de CI: Playwright fixado em package-lock.json, atualização da versão anterior afetada por CVE-2025-59288. GitHub Actions fixadas por SHA, tokens com conteúdo somente leitura e checkout sem persistir credenciais.

## Privacidade e histórico

A versão atual minimiza os registros ocultos, mas a auditoria dos 32 commits alcançáveis da base encontrou registros antigos com os IDs hoje ocultos: 1.127 nomes, 947 telefones, 368 endereços e 1.043 referências ao Facebook. Essas contagens são evidência de dados históricos, não prova de violação, consentimento ou caráter pessoal. A busca por padrões usuais de tokens/chaves não identificou correspondências confirmadas; ela não é garantia de ausência de segredos. Não reproduzir dados individuais em issues, logs ou PRs. O histórico não será reescrito sem análise específica e autorização do proprietário; considerar forks, clones, caches e remotos. Referência: https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/removing-sensitive-data-from-a-repository.

O GitHub Pages atualmente publica a raiz do branch, incluindo arquivos internos não necessários à navegação. `python3 scripts/preparar_site.py /caminho/novo` prepara um artefato por lista de permissões com os arquivos de execução e SEO, excluindo documentação interna, testes, scripts e arquivos npm. A migração da origem de publicação para Actions ainda exige mudança de configuração, validação da publicação e plano de reversão. O repositório público e histórico continuam acessíveis independentemente disso. Cabeçalhos HTTP como frame-ancestors, Permissions-Policy e X-Content-Type-Options não podem ser configurados por meta HTML; deverão ser avaliados em hospedagem com controle de cabeçalhos.

## Validação e proteção da main

Executar:
```sh
python3 scripts/validar_catalogo.py
python3 scripts/gerar_publicacao.py --check
python3 scripts/validar_publicacao.py
python3 scripts/validar_seguranca.py
python3 -m unittest discover -s tests -p 'test_*.py'
npm ci --ignore-scripts
npm audit --audit-level=high
npm test
npx playwright install chromium
npm run test:ui
npm run test:offline
```

Os workflows `validate`, `browser` e `lab` devem passar antes do merge. No GitHub, em Settings → Rules → Rulesets (ou Branches), proteger main: exigir PR, esses três checks, impedir force push e exclusão; manter zero revisores obrigatórios para repositório individual, ou definir revisores se houver equipe. Não configurar bypass irrestrito. A alteração de configuração depende de autorização/permissões do proprietário; não publicar automaticamente.

## Fontes de manutenção

- Lei municipal 2.608: https://www.lagoasanta.mg.gov.br/index.php?Itemid=288&id=820&option=com_content&view=article
- Calendário federal 2026: https://www.gov.br/gestao/pt-br/assuntos/noticias/2025/dezembro/confira-o-calendario-oficial-de-feriados-nacionais-e-pontos-facultativos-em-2026/
- Constituição do Estado, art. 256: https://www.almg.gov.br/atividade-parlamentar/leis/constituicao-estadual/?aba=pesquisa&art=256&pesquisou=true
- Política de tiles: https://operations.osmfoundation.org/policies/tiles/
