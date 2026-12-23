# Etapa 2 — qualidade do catálogo, busca e evidências

Auditoria de referência: **23/12/2026**, Lagoa Santa/MG. Base: PR #1, commit remoto
`995b6d0d39777ce7217ec70e17635519ec5f60df` (segurança e privacidade), ainda não integrado à main.
A proposta técnica é empilhada sobre essa branch. Não há publicação automática nem reescrita da interface.

## Escopo e limite da entrega

- **1.922 registros** avaliados estruturalmente: 795 públicos e 1.127 ocultos minimizados
  (somente identificador, indicador de ocultação e eventual redirecionamento).
  Os 24 redirecionamentos existentes foram preservados; nenhuma nova fusão ou remoção.
- 15 fichas públicas pesquisadas e revisadas numa proposta local; não equivale à verificação
  independente de todos os campos ou todos os estabelecimentos.
- A proposta do catálogo tem 31 fichas com evidências e 122 campos documentados
  (106 estados brutos confirmados, 15 pendentes e 1 aproximado), ante 16 fichas/79 campos
  (70 confirmados, 8 pendentes e 1 aproximado).
- **Bloqueio de publicação:** o controle de segurança rejeitou o envio do arquivo completo
  `empresas.min.json` por risco de republicar contatos potencialmente não públicos.
  O PR conserva o blob de catálogo da etapa 1 byte a byte. As métricas da proposta local
  abaixo são separadas das mudanças efetivamente entregues. Nenhuma alteração comercial da
  proposta, inclusive telefone, foi publicada; não contornei o bloqueio. Autorizar/revisar
  a publicação por um fluxo adequado é uma pendência.
- As pesquisas não foram sondagens em massa, ligações ou verificação de funcionamento ao vivo;
  URLs, redes sociais, imagem e localização exigem revisão individual quando não documentadas.

## Cobertura dos campos (efetiva na data de referência)

Estados por campo após aplicação da política temporal. Dados legados são pendentes.
Os valores são contagens de fichas, não notas de qualidade.

| Campo | Confirmado no catálogo do PR | Aproximado | Pendente | Desatualizado | Não informado | Confirmado na proposta não publicada |
|---|---:|---:|---:|---:|---:|---:|
| nome | 0 | 0 | 795 | 0 | 0 | 0 |
| categoria | 2 | 0 | 793 | 0 | 0 | 2 |
| subcategoria | 2 | 0 | 793 | 0 | 0 | 2 |
| endereco | 13 | 0 | 444 | 0 | 338 | 18 |
| numero | 13 | 0 | 434 | 0 | 348 | 18 |
| bairro | 5 | 0 | 513 | 0 | 277 | 13 |
| cep | 5 | 0 | 424 | 0 | 366 | 8 |
| coordenadas | 0 | 439 | 1 | 0 | 355 | 0 |
| telefone | 6 | 0 | 676 | 0 | 113 | 10 |
| whatsapp | 3 | 0 | 98 | 0 | 694 | 3 |
| email | 2 | 0 | 1 | 0 | 792 | 2 |
| website | 8 | 0 | 277 | 0 | 510 | 12 |
| facebook | 0 | 0 | 697 | 0 | 98 | 0 |
| instagram | 0 | 0 | 508 | 0 | 287 | 0 |
| horario_semana | 4 | 0 | 2 | 0 | 789 | 6 |
| delivery | 3 | 0 | 2 | 0 | 790 | 8 |
| domicilio | 1 | 0 | 0 | 0 | 794 | 1 |
| presencial | 0 | 0 | 453 | 0 | 342 | 0 |
| espaco_infantil | 0 | 0 | 0 | 0 | 795 | 0 |
| capa | 0 | 0 | 502 | 0 | 293 | 0 |
| capa_fonte | 0 | 0 | 68 | 0 | 727 | 0 |
| servicos | 0 | 0 | 5 | 0 | 790 | 0 |
| produtos | 0 | 0 | 4 | 0 | 791 | 0 |


## Problemas e prioridades da fila

A fila em cada motivo pode sobrepor outras linhas; nenhum sinal é prova de fraude, duplicidade,
encerramento ou dado incorreto. A classificação de gravidade reflete risco para o usuário:
alta = visitas/contatos/identidade prejudicados; média = utilidade e precisão reduzidas;
baixa = especificidade/organização. A possibilidade de verificação consta da fila por motivo.

| Sinal | Fichas atingidas | Gravidade |
|---|---:|---|
| capa_compartilhada | 18 | media |
| cep_generico | 241 | baixa |
| classificacao_suspeita | 2 | alta |
| coordenada_conflitante | 159 | alta |
| funcionamento_pendente | 12 | alta |
| ponto_aproximado | 439 | media |
| repetido_coordenadas | 2 | media |
| repetido_endereco | 100 | media |
| repetido_instagram | 18 | alta |
| repetido_nome | 4 | media |
| repetido_telefone | 14 | alta |
| sem_endereco | 338 | alta |
| sem_evidencias | 779 | alta |
| sem_fonte_capa | 434 | media |
| sem_horario_estruturado | 789 | media |
| sem_numero | 10 | media |
| sem_ponto | 356 | media |
| sem_telefone | 113 | media |
| telefone_nao_confirmado | 676 | alta |
| unidade_pendente | 17 | alta |
| website_sem_evidencia | 277 | media |

Grupos candidatos: capa_compartilhada: 9, coordenada_conflitante_pares_ate_20m: 106, repetido_coordenadas: 1, repetido_endereco: 36, repetido_instagram: 9, repetido_nome: 2, repetido_telefone: 7.


- Telefones: validação sintática brasileira, sem comprovar titularidade; 676 contatos
  pendentes e 113 ausentes. Não se infere WhatsApp de um telefone.
- Endereço: 338 ausentes, 10 com logradouro sem número, 241 CEPs genéricos.
- Mapa: 439 pontos aproximados; 356 sem coordenada válida. 106 pares até 20 m com
  endereços distintos (159 fichas; edifícios/unidades compartilhadas são possíveis).
- Imagens: 493 arquivos de capa, 502 referências; 9 grupos com conteúdo idêntico
  (18 fichas), 434 sem fonte de capa; identidade e licença ainda exigem revisão visual.
- Sites: 277 presentes sem evidência vigente; não equivale a 277 URLs fora do ar.
  Não foram realizados 285 testes HTTP nem se concluiu indisponibilidade.
- Redes sociais: 9 grupos de Instagram repetido; identidade/unidade a conferir.
- As duas classificações suspeitas são candidatas à pesquisa, não foram alteradas
  sem prova. 12 fichas marcadas para revisão de funcionamento e 17 de unidade.
- A auditoria não acessa o conteúdo histórico dos registros ocultos; verifica
  minimização, unicidade e integridade dos IDs/redirecionamentos.

## Pesquisa comercial: 15 fichas revisadas, proposta não publicada

Consultas públicas da data de referência. A fonte consultada não certifica funcionamento
atual. Não reproduzimos os telefones/endereço completo nem dados de fichas ocultas no relatório.

| Ficha(s) | Fonte pública | Evidências/pendências propostas |
|---|---|---|
| Drogaria Lagoa Santa | [CNES](https://cnes2.datasus.gov.br/Mod_Conjunto.asp?VCo_Unidade=3137604398483) | Correspondência por estabelecimento/logradouro; 6 campos (endereço, número, bairro, CEP, telefone e horário habitual); divergência de contato e bairro; coordenada não certificada. |
| Sorveteria e Picoleteria Lambe Lambe | Registro anterior comparado ao CNES acima | Coincidência de telefone entre atividades distintas, pendente; sem fusão ou dedução de titularidade. |
| AmorSaúde Lagoa Santa | [Unidades oficiais](https://www.amorsaude.com.br/unidades/) | Seis campos propostos como confirmados: endereço, número, bairro, telefone, website e horário habitual; CEP específico pendente. |
| Empório Real | [Contato oficial](https://www.emporiorealls.com.br/contato/) | Endereço, número, bairro, CEP e website; divergência de bairro. |
| Restaurante e Pizzaria do Clóvis, Na Garagem Spaghetto, Restaurante Central, Divino Sabor, Tropeiro & Cia (5) | [Turismo municipal – onde comer](https://turismo.lagoasanta.mg.gov.br/index.php/turismo/onde-comer/) | Entrega indicada e bairro de referência em cinco correspondências; disponibilidade não confirmada ao vivo; data da informação original pode ser anterior à consulta. |
| Capricciosa Pizzaria ls | [Turismo municipal](https://turismo.lagoasanta.mg.gov.br/index.php/turismo/onde-comer/) | Bairro e delivery pendentes; divergências de unidade; não substituir endereço. |
| Super Nosso Gourmet | [Lojas oficiais](https://www.supernosso.com/nossas-lojas) | Múltiplas unidades; vínculo à ficha/website pendente. |
| Supermercados Zeca e Supermercados Paranaíba (2) | Diretórios comerciais públicos, não fonte primária | Bairro/unidade divergentes ou insuficientemente identificados; não mudar endereço nem classificar como confirmados. |
| eSuites Spa Lagoa Santa | [Site oficial](https://hotelspalagoasanta.com.br/) | Endereço, número, telefone e website. |
| Lagoon Prime Hotel | [Site oficial](https://www.lagoonprimehotel.com.br/) | Endereço, número, CEP, telefone e website. |

[Hospital Dr. Lindouro Avelar/Santa Casa — referência da Prefeitura](https://www.lagoasanta.mg.gov.br/contatos/149-hospital-dr-lindouro-avelar-santa-casa):
fonte pública separada de resultados comerciais; não foi criada ficha, pois não há hospital compatível
no catálogo atual e não se pretende reintroduzir registro removido. A consulta de encanadores
não localizou prestador registrado suficientemente identificado; fontes de área de atendimento
não comprovam base local. Veterinários 24h ainda exigem horário individual.

## Busca e critérios de aceitação

A busca agora contém restrições semânticas para mercado, farmácia, hospital humano,
hospital veterinário, produtos hospitalares, clínicas, veterinária, pizza, restaurante,
prestadores hidráulicos/elétricos e outros conceitos. Mantém nome exato, sinônimos e
erros ortográficos, critérios de categoria, bairro, serviço, proximidade e ordenação;
'centro de estética' não é bairro; termos múltiplos não geram referências arbitrárias.
A categoria é cadastro, não certificação e não garante estoque. Horários habituais
e exceções são separados; feriados não comprovam abertura. Nenhum nome '24 horas'
é tratado como comprovação. Fallback de encanadores aparece como referência relacionada,
nunca prestador. Horário ou entrega desconhecidos permanecem alternativas.

### Comparação real e reproduzível

Data fixa: 23/12/2026 12h (Brasília). 30 consultas sobre o mesmo catálogo de 795 fichas;
referência semântica definida por categoria, nome/serviço e critério específico (não por
popularidade). Tier 0 = compatível segundo o motor; incompatível = diverge da rubrica
de categoria, bairro ou evidência. Fora do tipo inclui alternativas não explicitamente
relacionadas; top 10 conta correspondências de tipo, não negócios únicos.
Não é avaliação humana exaustiva, nem revocação/precisão de realidade de mercado.
Resultados combinados: 342→313 compatíveis declarados; 61→3 incompatíveis dentro de tier 0;
114→6 fora do tipo; 172→200 correspondências de tipo entre os dez primeiros.
Os 3 resíduos concentram-se em pizza/restaurante, onde um campo adicional de palavra-chave
não figura na rubrica restrita; exigem validação humana. Não foram ocultadas falhas residuais.

| Consulta | Resultados antes→depois | Tier 0 antes→depois | Incompatíveis antes→depois | Fora de tipo antes→depois |
|---|---:|---:|---:|---:|
| Mercado no Centro | 25 → 8 | 4 → 1 | 3 → 0 | 17 → 0 |
| Hospital | 1 → 0 | 1 → 0 | 1 → 0 | 1 → 0 |
| Pizza que entrega | 33 → 33 | 0 → 0 | 0 → 0 | 1 → 1 |
| Restaurante aberto agora | 149 → 115 | 0 → 0 | 0 → 0 | 37 → 1 |
| Encanador | 14 → 14 | 0 → 0 | 0 → 0 | 0 → 0 |
| Veterinário 24 horas | 5 → 5 | 0 → 0 | 0 → 0 | 0 → 0 |
| Mercado | 25 → 8 | 25 → 8 | 17 → 0 | 17 → 0 |
| mercadinho | 0 → 8 | 0 → 8 | 0 → 0 | 0 → 0 |
| supermercado | 9 → 8 | 9 → 8 | 1 → 0 | 1 → 0 |
| Farmácia | 8 → 8 | 8 → 8 | 0 → 0 | 0 → 0 |
| farmcia | 8 → 8 | 8 → 8 | 0 → 0 | 0 → 0 |
| remédio | 8 → 8 | 8 → 8 | 0 → 0 | 0 → 0 |
| Farmácia 24 horas | 8 → 8 | 1 → 1 | 0 → 0 | 0 → 0 |
| Pizza | 33 → 33 | 33 → 33 | 1 → 1 | 1 → 1 |
| pizzria | 33 → 33 | 33 → 33 | 1 → 1 | 1 → 1 |
| Restaurante | 149 → 115 | 149 → 115 | 37 → 1 | 37 → 1 |
| Dentista | 13 → 13 | 13 → 13 | 0 → 0 | 0 → 0 |
| veterinário | 5 → 5 | 5 → 5 | 0 → 0 | 0 → 0 |
| Clínica veterinária | 3 → 5 | 3 → 5 | 0 → 0 | 0 → 0 |
| Hospital veterinário | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 |
| Produtos hospitalares | 1 → 1 | 1 → 1 | 0 → 0 | 0 → 0 |
| Loja de material de construção | 10 → 10 | 10 → 10 | 0 → 0 | 0 → 0 |
| óculos | 2 → 9 | 2 → 9 | 0 → 0 | 0 → 0 |
| lavar roupa | 0 → 6 | 0 → 6 | 0 → 0 | 0 → 0 |
| contabilidade | 2 → 2 | 2 → 2 | 0 → 0 | 0 → 0 |
| açougue | 5 → 5 | 5 → 5 | 0 → 0 | 0 → 0 |
| comida japonesa | 1 → 5 | 1 → 5 | 0 → 0 | 0 → 0 |
| Posto de combustível | 3 → 3 | 3 → 3 | 0 → 0 | 0 → 0 |
| hotel | 17 → 17 | 17 → 17 | 0 → 0 | 0 → 0 |
| pizza Lundceia | 33 → 33 | 1 → 1 | 0 → 0 | 1 → 1 |


A proposta local de dados (não publicada) teria 314 compatíveis declarados, 3 incompatíveis
e 6 fora de tipo; para pizza com entrega, 1 opção documentada (Clóvis) em vez de nenhuma.
No PR, nenhuma pizzaria tem delivery confirmado: são alternativas; o teste sintético assegura
prioridade quando evidência válida existe. Restaurante aberto agora: nenhuma confirmação de
horário compatível no catálogo, não declarar que todos estão fechados. Encanador: 14 referências,
zero prestador confirmado. Veterinário 24h: 5 alternativas de horário desconhecido.

## Evidências, publicação e geolocalização

- JS e Python usam a mesma política testada por paridade: cinco estados, consulta válida,
  fonte HTTP(S) sem credenciais, validade de 90 dias para campos dinâmicos e 365 para os
  demais, data de revisão computada, nota opcional. Ausência não significa falso; a
  negativa explícita documentada é separada. Dados vencidos não ficam confirmados.
- Gerador remove telefones/sites vencidos e não gera página individual com endereço
  vencido. Páginas estáticas já publicadas só mudam após regeneração e implantação
  controlada; `--check` sinaliza necessidade de regenerar. As páginas existentes mantêm os avisos originais sobre confirmação; a ficha interativa
  mostra a data de consulta e de revisão. 12 fichas individuais, 42 páginas do guia,
  45 URLs no sitemap; arquitetura offline preservada.
- Localização exige pares numéricos válidos; filtro e rotas respeitam ponto disponível,
  precisão da evidência, distância em linha reta estimada. Ranking no agrupamento
  privilegia a ordem de resultados. Localização do visitante não é persistida nem
  transmitida automaticamente; rota externa continua sendo ação explícita.
- Nenhum novo identificador, fusão ou remoção; validação em relação ao baseline e
  testes de favoritos/redirecionamentos/opt-out mantidos. Consolidação manual exige
  evidências independentes; preservar ID antigo redirecionado apenas se legítimo,
  não redirecionar opt-out, nunca restaurar tombstone sem autorização.
- Regeneração nunca altera fatos comerciais. Fila privada contém somente IDs públicos,
  categoria, motivo, gravidade, impacto e instrução de verificação, fora do repo.
  Relatório agregado em CI não imprime contatos nem informações ocultas.

## Procedimento para manutenção

```sh
python3 scripts/relatorio_catalogo.py --as-of 2026-12-23
python3 scripts/relatorio_catalogo.py --private-queue /diretorio-privado/fila-nova.json
python3 scripts/validar_catalogo.py --baseline /diretorio-privado/catalogo-anterior.json
python3 scripts/gerar_publicacao.py
python3 scripts/gerar_publicacao.py --check
python3 scripts/validar_publicacao.py
python3 scripts/validar_seguranca.py
python3 -m unittest discover -s tests -p 'test_*.py'
npm test
node scripts/comparar_busca.cjs /checkout/etapa-1
npm run test:ui
BASELINE_DIR=/checkout/referencia-performance npm run test:offline
```

Revisar primeiro saúde/farmácias, comércio essencial, alimentação, prestadores,
turismo e demais categorias, gravidade alta dentro da categoria. Fazer checagem HTTP
responsável por lote de fontes oficiais, correspondência de unidade e licença de imagens,
georreferência independente, confirmação de horários excepcionais; assinalar data e
motivo mesmo quando não há confirmação. Sem scraping agressivo, serviços pagos ou
alterações automáticas de estabelecimentos.

## Estado e pendências

- Implementação técnica: testes de relevância, intenção, estados, datas inválidas,
  datas futuras/vencidas, feriados, coordenadas, duplicidades/opt-out/favoritos,
  gerador, política JS/Python, interface responsiva e offline.
- 15 propostas comerciais pendentes de autorização/fluxo seguro para publicação; as
  demais 780 fichas públicas ainda não foram pesquisadas individualmente nesta etapa.
  Nenhum contato novo ou ficha oculta foi incluído no PR.
- Não há garantia de endereço, imagem, perfil social, estoque, HTTP ou funcionamento
  em tempo real sem pesquisa individual. Não há geocodificação nova.
- Aprovar e integrar primeiro a etapa 1; depois direcionar o PR da etapa 2 para main,
  verificar CI novamente e integrar quando autorizado. Não exclua a branch 1 antes
  de redirecionar o PR 2. Nenhum deploy/merge foi realizado.
