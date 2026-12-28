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

## Cenários e pontos turísticos (2.0.1)

A orla agora usa uma linha de margem distante contínua em y=82. A água cobre a faixa até o calçamento (y=120); a grama da frente é recortada apenas da parte central do WebP original, sem as penínsulas embutidas. Postes, bancos, placas, palmeiras e arbustos ficam sobre a mesma faixa de chão, em y=118,6. A ponte não é gerada na orla. As moedas aéreas e o salto continuam intencionais.

Para incluir outro ponto turístico, adicione uma textura WebP original de **1024 × 256** em `lago-run/assets/` e uma entrada na lista `SCENES` de `lago-run.js`. Use o tipo `panorama` para uma paisagem terrestre (arte sem chão de jogo e sem céu opaco: o motor fornece o céu; a parte inferior precisa ser opaca e chegar até a margem da pista). A imagem deve ter bordas horizontais compatíveis com repetição. Exemplo de configuração futura, após criar a imagem correspondente:

```js
{id:'lapinha',name:'Gruta da Lapinha',type:'panorama',panorama:'scene-lapinha',length:5400}
```

O motor carrega os recursos na abertura do minijogo, alterna os cenários pela distância e mistura os últimos 320 px de cada trecho com o seguinte. O ciclo de iluminação, o piso, os obstáculos, as moedas, a pontuação e o personagem continuam independentes. Com apenas a orla cadastrada, não há transição nem buffer adicional. Para uma nova paisagem lacustre com margens diferentes, adapte também a geometria da textura no compositor; as coordenadas atuais de recorte são específicas da arte da lagoa.

Use fotos de referência do ponto turístico para criar a arte no mesmo estilo de Alfredo e Capi. Nenhum ponto turístico novo foi representado sem essas referências. Rode `python scripts/gerar_publicacao.py` para incluir os recursos novos no manifesto e os testes unitários e de navegador citados acima. O teste de navegador também exercita a transição com um segundo cenário sintético, sem publicar essa imagem como atração.

## Som da corrida

O botão **Começar** inicia a trilha. O mesmo elemento de áudio percorre Pixel Quest e Pixel Quest (1) em sequência e volta à primeira após cerca de 4 min 13 s. A posição é preservada entre tentativas enquanto a página permanece aberta. Música e efeitos têm controles independentes com preferências locais. Pausar, ocultar ou fechar o painel interrompe a reprodução.

Os dois MP3 mono a 64 kb/s são carregados individualmente pelo navegador, fora do cache obrigatório da PWA, para permitir requisições parciais. A música offline depende do cache do navegador. O banco de efeitos é opcional, armazenado pelo service worker e decodificado ao abrir o jogo. Em conexão lenta, comandos anteriores à decodificação podem ficar sem efeito sonoro. Falhas de áudio não impedem a partida.

Os quatro trechos vieram dos arquivos fornecidos de Brand Name Audio. O impulso usa o trecho em 5,365 s de Retro Video Game Sounds and Melodies e o impacto usa 51,616 s. A moeda usa 0,507 s de 8-Bit Retro Video Game Sound Effects 2 e o fim de partida usa 4,396 s. Os sons de derrota usam o relógio do Web Audio com intervalo de 190 ms. O teste de navegador verifica as chamadas de reprodução e a transição entre faixas.
