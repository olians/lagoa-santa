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
