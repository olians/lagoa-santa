# LAGO! Run 1.0

Minijogo original integrado à página inicial, com arte de Alfredo e Capi fornecida por Will. Não usa bibliotecas, backend, áudio, login ou rastreamento.

- Abra **Jogar na orla**, escolha um personagem e pressione **Começar**.
- Toque na pista ou no botão Pular; pelo teclado, use Espaço ou seta para cima com foco na pista. Escape pausa.
- Moedas valem 25 pontos; a distância também soma pontos. O recorde fica no navegador (chave `lago-run:record:v1`).
- A velocidade sobe progressivamente; os obstáculos são gerados aleatoriamente. O cenário muda a cada 28 segundos de jogo ativo, com parallax e quatro condições de iluminação.
- A primeira visita mostra apenas um cartaz estático WebP. O motor e recursos são carregados somente ao abrir o jogo. Recursos baixados pelo service worker são verificados por hash e reutilizáveis offline. Se não estiverem disponíveis, o jogo oferece nova tentativa.
- A animação para quando o jogo é fechado, sai da área visível, a página muda ou perde visibilidade. A preferência de movimento reduzido desativa o parallax decorativo. O movimento essencial da pista continua após ação explícita do usuário.
- Os controles são botões nativos e a mudança de estado é anunciada por região de status. A pontuação é visual e o Canvas depende da visão para desviar de obstáculos.

## Arte
Os 15 PNG originais (19.805.277 bytes) foram convertidos em 15 WebP (465.524 bytes). As folhas de sprites foram recortadas pela grade original e normalizadas por caixa alfa, sem deformação; a base dos personagens foi alinhada. A largura das moedas em rotação é preservada. As camadas são repetidas alternando o espelhamento para evitar a descontinuidade entre bordas. As referências de iluminação são utilizadas no cartaz ou na produção do céu das fases, combinadas com matizes sobre as camadas.
Para reproduzir: `python scripts/otimizar_lago_run.py /caminho/para/os/pngs` (Pillow).

## Validação
`npm test` inclui simulação determinística do motor e verificação dos recursos. `npm run test:ui` inclui o fluxo real do jogo em Chrome nas larguras 390 e 1366 px, além do teste do portal. O pipeline existente também valida acessibilidade, privacidade, CSP, PWA e publicação. Não faça merge antes de verificar os checks do PR e testar a aparência.
