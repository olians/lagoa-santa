# Busca como experiência principal — 22/12/2026

## Escopo e implementação

Segunda intervenção da auditoria UX, a partir do commit 3208c5b6447f1edbd810f5b97cd4693513b691cc. O arquivo de dados e seus 1.922 IDs (795 públicos, 1.127 ocultos) permanecem exatamente iguais. Nenhum cadastro foi inventado ou reativado. Mantivemos hospedagem estática, Leaflet, rotas externas, favoritos locais, temas, categorias, filtros, links antigos e solicitações de manutenção.

- **busca.js**: índice local construído uma vez, normalização sem acentos, grupo de sinônimos, abreviações, prefixos e distância de edição restrita (inclusive troca de letras). Consultas compostas separam necessidade principal, bairro e critérios como 24 h, horário habitual, entrega, domicílio, WhatsApp, proximidade e contexto infantil. O nome exato tem prioridade absoluta na relevância padrão, independentemente de capa, Instagram, dados incompletos, status a revisar ou localização ativa. Ordenações explícitas podem mudar a ordem dentro de grupos de compatibilidade.
- **Relevância e alternativas**: correspondência textual/conceitual, opções cujo atributo tem evidência, opções com atributo desconhecido, alternativas em outros bairros ou fora do horário habitual e referências de setores relacionados quando a categoria real não está disponível. Uma referência de material de construção não representa um encanador confirmado. A busca por produto não garante estoque, e a busca por horário habitual não confirma abertura em tempo real.
- **UI**: resultados priorizam nome, subcategoria, endereço/bairro, distância aproximada, horário habitual documentado ou aviso de ausência, e revisão cadastral. Ações independentes de ligação, WhatsApp com evidência válida, rota (indicada como aproximada quando aplicável), Instagram como alternativa sem contato direto e salvamento imediato. Ficha prioriza localização, horários e ações antes da descrição, canais secundários, fontes e manutenção. O número de WhatsApp legado não confirmado continua documentado na ficha, mas não gera botão de mensagem. Em telas pequenas, lista primeiro com acesso ao mapa; em desktop, mapa e lista preservados.
- **Sugestões e estados vazios**: correções/intenções sugeridas, nomes e bairros, opção de retirar filtros sem perder o termo pesquisado, atalhos para categorias se nenhuma correspondência e mensagens de localização indisponível sem bloquear a busca. Digitação tem debounce de 130 ms; não renderiza pinos enquanto a lista está sozinha. Posição permanece em memória, sem telemetria e sem solicitar permissão por mera digitação.
- **Ordenação**: relevância padrão, proximidade em linha reta para pontos disponíveis e A–Z. Grupos compatíveis precedem alternativas em qualquer ordenação. A distância não é tempo de viagem. Posição desconhecida não gera distância fictícia.
- **Confiança**: utiliza evidência por campo e data da primeira intervenção. Horários são habituais, feriados e exceções podem alterar o atendimento; os resultados não proclamam "aberto agora". O filtro estrito de disponibilidade ao vivo continua oculto. Delivery, domicílio e WhatsApp nos filtros exigem evidência. O validador passa a aceitar confirmação de um valor booleano explicitamente falso, sem tornar ausência falsidade. Atalho de rota é oferecido para número/endereço comercial conhecido ou ponto aproximado cadastrado. Não houve verificação de estoque, endereço no local ou ligação.
- **Compatibilidade**: parâmetros antigos de busca e favoritos/IDs preservados; o novo parâmetro ordem permite compartilhar A–Z ou proximidade (sem compartilhar posição). O cache do PWA inclui busca.js e foi versionado. Nenhum SDK ou serviço pago.

## Comparativo de consultas reais

Base idêntica antes/depois (795 fichas públicas). A lógica anterior foi executada, extraída do app.js do commit de referência, sem DOM/mapa. A nova foi executada no Node, 22/12/2026 às 15h, horário de Brasília. Quantidade de opções não representa estabelecimentos validados no mundo real.

| Busca | Antes | Depois | Compatíveis com critérios documentados/textuais | Observação |
|---|---:|---:|---:|---|
| Central Farma | 1 | 1 | 1 | Nome exato primeiro, mesmo com posição ativa |
| Drogaria Araújo | 1 | 1 | 1 | Nome exato primeiro |
| Farmácia 24 horas | 0 | 8 | 1 | Drogaria Araújo: 24 h habituais em fonte; demais separados |
| Restaurante aberto agora | 149 | 149 | 0 | Todas opções com horário atual não confirmado; nada anunciado como aberto |
| Encanador no bairro Lundcéia | 0 | 14 | 0 | Materiais de construção/ferramentas, apenas referência relacionada |
| Pizza que entrega | 0 | 33 | 0 | Entrega a confirmar |
| Veterinário perto de mim | 5 | 5 | 5 | Categoria; distância somente mediante localização |
| Loja de material de construção | 0 | 10 | 10 | Categoria correta |
| Lugar para almoçar com crianças | 0 | 149 | 0 | Prioriza almoço explícito; não confirma estrutura infantil |
| pizzria | 33 | 33 | 33 | Tolerância preservada |
| farmaçia | 8 | 8 | 8 | Tolerância preservada |
| marmitex | 2 | 2 | 2 | Sinônimo brasileiro |
| farmácias | 8 | 8 | 8 | Acento/plural |
| pizza Lundceia | 1 | 33 | 1 | Capricciosa primeiro; 32 opções alternativas fora do critério de bairro |
| zzzzzzzz | 0 | 0 | 0 | Mensagem útil e sugestões, sem correspondência inventada |

A suíte testa todos os 795 nomes públicos com posição ativa, inclusive registros sem campos opcionais. Também verifica grupos de confiança, proximidade, filtros, sugestão de correção, horário de 24h, exceções, informação desatualizada, ausência de inferência de WhatsApp, remoção e links de catálogo anteriores. O benchmark local do mecanismo isolado nas 15 consultas foi de 1–9 ms nesta execução; não é medida de velocidade de renderização, de rede ou de telefone real.

## Execução e pendências

- node --test tests/*.test.js (26 testes Node, 20 novos)
- python3 -m unittest discover -s tests -p 'test_*.py' (6 testes existentes)
- python3 scripts/validar_catalogo.py (varredura completa)
- node --check app.js; node --check busca.js; node --check sw.js
- GitHub Actions inclui a suíte de busca e validação de catálogo em PR/push.

A comparação foi testada no motor, não em testes de uso com moradores. O Chromium local não iniciou neste ambiente (executável ausente). A interface publicada requer smoke test no navegador após Pages processar o commit. Não afirmar conformidade integral com acessibilidade, compatibilidade em todos os aparelhos ou melhoria de Core Web Vitals sem medidas. A cobertura continua limitada: 3 WhatsApps com evidência válida na data da revisão e 4 horários estruturados confirmados. Os demais contatos legados permanecem visíveis como cadastrados/a confirmar, não como confirmados. Não expandimos a base, não adicionamos ratings ou IA externa.
