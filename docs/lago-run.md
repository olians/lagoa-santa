# LAGO! Run 2.0

Abra **Jogar na orla**, escolha Alfredo ou Capi e pressione **Começar**. Toque na pista ou no botão Pular. Com foco na pista, use Espaço ou seta para cima. Escape pausa. Ampliar usa a API de tela cheia nos navegadores compatíveis e pausa a corrida durante a troca. A pontuação soma um ponto por 12 unidades de percurso e 25 por moeda. O recorde continua em `lago-run:record:v1`.

## Física e arte

- Simulação a 120 Hz, acumulador limitado a 150 ms por quadro. Preparação de 4 passos, impulso de 267 px/s, gravidade de 650 px/s² e altura de 54,84 px. Um toque nos últimos 24 px da descida pode antecipar o próximo salto.
- Sprites originais de 104 × 76 com contato em y=73. Escala uniforme de 0,98 para Alfredo e 0,69 para Capi. Duas caixas internas acompanham o tronco e a cabeça. A cauda é tolerante. A linha da pista está em 132 de 144 px.
- As doze células de 80 × 80 têm recortes alfa individuais. Elementos decorativos ficam na margem, sem colisão. A poça é atravessável. Moedas aéreas sinalizam a trajetória sobre obstáculos. A velocidade depende da largura útil e a geração respeita uma distância mínima após rotação.
- Ciclo de 52 s de jogo ativo. Dia, entardecer, noite e amanhecer têm referências nos segundos 0, 13, 26 e 39. O céu é interpolado no Canvas. Os WebP de referência continuam no pacote e o pôr do sol ilustra a prévia. Movimento reduzido desliga o parallax decorativo, as partículas e as rotações.
- Sem bibliotecas em produção. O motor e nove imagens de jogo são solicitados na abertura. O service worker guarda recursos verificados sob demanda. Abra o jogo online com o worker ativo antes de usar offline. Para recriar as artes, use `python scripts/otimizar_lago_run.py /caminho/para/os/pngs`. Após alterações, rode `python scripts/gerar_publicacao.py`.

## Verificação

Use `?lagoDebug=1` na URL antes de abrir o jogo para ver caixas de colisão, âncora, FPS, velocidade, altura e fase.

- `node --test tests/lago-run.test.js` cobre entradas, pausa, recorde, trajetória a 30/60/120 Hz, contato, iluminação e quatro corridas determinísticas de dois minutos.
- `node tests/run-browser.cjs` usa Playwright com o HTML do minijogo, um núcleo de teste reduzido e o worker real. Valida toque, pausa, redimensionamento em cinco larguras e reabertura offline. Defina CHROME_PATH para indicar o navegador local.
- `npm run test:ui` e `npm run test:offline` verificam integração com o portal. Antes do merge, confira também as capturas e jogue em aparelhos reais.

## Circuito infinito

A distância percorre Orla da Lagoa Central → Lapinha → Sumidouro → Orla. São 2.700 unidades por trecho, com mistura gradual nas últimas 320 unidades. A cada 8.100 unidades, apenas o índice da rota volta ao início. Tempo, luz, velocidade, recorde, moedas, obstáculos, salto e reprodução de áudio pertencem à mesma partida.

A Lapinha começa pela entrada e passa ao interior com teto e piso de pedra em planos separados. O Sumidouro começa pelo mirante e passa à paisagem com céu, morros, água, vegetação e terra. As texturas mudam sob a mesma linha de apoio y=132. A iluminação continua no relógio do jogo. Os obstáculos e moedas originais ficam à frente dos dois fundos durante a transição.

Os dez WebP de 1024 × 256 são versões reduzidas dos dois pacotes enviados. Foram convertidos com ImageMagick em qualidade 82. O gerador de publicação inclui os arquivos automaticamente. O carregamento complementar começa com o painel do jogo, sem bloquear a Orla. Em caso de falha, a Orla permanece jogável e reabrir o painel tenta carregar novamente. Uma vez baixadas, as imagens podem ser reutilizadas pelo service worker.

Os testes percorrem duas voltas com ambos os animais. O teste de navegador verifica a chegada a cada trecho e os três pontos de mistura com os arquivos reais.

## Som da corrida

**Launch Ready 1.0 — 28/12/2026:** o responsável informou que as músicas e os efeitos foram gerados por IA no plano gratuito do Suno. O projeto permanece gratuito e não monetizado; créditos ao Suno em `creditos.txt`. A descrição histórica dos efeitos abaixo identifica os nomes dos arquivos fornecidos, não constitui comprovação independente de autoria/licença. Guardar os links/IDs originais das gerações e confirmar o escopo de uso pessoal e não comercial nos termos aplicáveis. Antes de qualquer monetização, substituir os arquivos por material com autorização comercial ou obter autorização específica. Uma assinatura posterior não concede licença comercial retroativa por padrão. [Termos do Suno](https://suno.com/terms) · [Direitos do plano gratuito](https://help.suno.com/en/articles/9601601).

O botão **Começar** inicia a trilha. O mesmo elemento de áudio percorre Pixel Quest e Pixel Quest (1) em sequência e volta à primeira após cerca de 4 min 13 s. A posição é preservada entre tentativas enquanto a página permanece aberta. Música e efeitos têm controles independentes com preferências locais. Pausar, ocultar ou fechar o painel interrompe a reprodução.

Os dois MP3 mono a 64 kb/s são carregados individualmente pelo navegador, fora do cache obrigatório da PWA, para permitir requisições parciais. A música offline depende do cache do navegador. O banco de efeitos é opcional, armazenado pelo service worker e decodificado ao abrir o jogo. Em conexão lenta, comandos anteriores à decodificação podem ficar sem efeito sonoro. Falhas de áudio não impedem a partida.

Os quatro trechos vieram dos arquivos fornecidos de Brand Name Audio. O impulso usa o trecho em 5,365 s de Retro Video Game Sounds and Melodies e o impacto usa 51,616 s. A moeda usa 0,507 s de 8-Bit Retro Video Game Sound Effects 2 e o fim de partida usa 4,396 s. Os sons de derrota usam o relógio do Web Audio com intervalo de 190 ms. O teste de navegador verifica as chamadas de reprodução e a transição entre faixas.
