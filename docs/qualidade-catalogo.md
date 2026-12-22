# Qualidade do catálogo — 22/12/2026

## Resultado

Varredura estrutural de todos os 1.922 registros (796 fichas inicialmente públicas e 1.126 ocultas). Pesquisa dirigida em fontes institucionais e diretórios públicos; a consulta não constitui verificação presencial ou garantia de funcionamento.

| Métrica | Antes | Depois |
|---|---:|---:|
| IDs preservados | 1.922 | 1.922 |
| Fichas públicas | 796 | 795 |
| Fichas ocultas minimizadas | 1.126 | 1.127 |
| Redirecionamentos | 23 | 24 |
| Endereço informado | 456 | 457 |
| Número | 446 | 447 |
| Bairro | 517 | 518 |
| CEP (inclui genéricos) | 428 | 429 |
| Pontos mapeados | 441 | 439 |
| Telefone comercial cadastrado | 683 | 682 |
| WhatsApp cadastrado | 101 | 101 |
| E-mail cadastrado | 2 | 3 |
| Horário textual | 3 | 6 |
| Horário estruturado | 0 | 6 |
| Horário estruturado confirmado em fonte | 0 | 4 |
| Delivery indicado | 2 | 4 |
| Atendimento domiciliar indicado | 1 | 1 |
| Fichas com evidências por campo | 0 | 16 |
| Evidências por campo | 0 | 79 |
| Erros estruturais segundo novo validador | 1 | 0 |

A redução de pontos é intencional: a Medika tinha duas fichas com pontos divergentes e o endereço institucional foi mantido sem coordenadas. A redução de contatos decorre da consolidação, não de perda de IDs. 70 evidências confirmadas na fonte consultada, 8 pendentes e 1 aproximada; isso não confirma cada estabelecimento integralmente. Nenhum dos registros anteriormente ocultos foi alterado.

## Principais correções

- Medika: consolidação, classificação como produtos médico-hospitalares (não farmácia), CEP, telefone institucional e e-mail atualizados. Mantidos ID canônico e redirecionamento do anterior; o ponto geográfico conflitante foi retirado. Fonte: https://medika.com.br/.
- UNIASSELVI: corrigida de mercado para ensino e cursos; endereço, sala, CEP, telefone e URL do polo institucional. Fonte: https://portal.uniasselvi.com.br/institucional/locais/lagoa-santa-mg.
- Central Farma e Farmelhor: horários por dia e contatos com evidência da rede; delivery confirmado na Farmelhor. Fontes: https://www.centralfarma.far.br/ e https://unidades.franquiafarmelhor.com.br/farmelhor-vila-joana-darc-lagoa-santa-mg-73448.
- Drogaria Araújo: cadastro CNES indica atendimento permanente; endereço com complemento e CEP documentados. Raia e Pacheco: horário seg–sáb documentado no CNES, mas marcado como pendente por divergências; domingo não informado na fonte administrativa. Pacheco ganhou endereço comercial, sala e CEP, sem ponto inventado. As URLs específicas constam em evidencias no JSON.
- Radicchi: atendimento em domicílio, contato e horários publicados pela empresa; nenhum endereço privado adicionado.
- Shell e Boca do Rancho: referências de unidade via localizador da Shell; coordenada da primeira aproximada, não medida por GPS.
- Supermercados BH: duas unidades mantidas separadas; endereços corroborados pela relação oficial. Horários de feriados não foram interpretados como rotina.
- Hamburgueria Bom Sabor: delivery explicitado na página de pedidos da própria empresa. Maracujá: endereço documentado pela página turística municipal; delivery pendente por referência de festival.
- Villa Gás e Cósmica Pastelaria: classificação ajustada de acordo com a atividade indicada, ainda pendente de confirmação operacional.
- Super Nosso, Loreto, Paranaíba e FOX: conflitos registrados sem adivinhar número, localização ou estado de funcionamento.
- Normalização lexical de vias e bairros com aliases antigos para filtros compartilhados; revisão de capitalização restrita a casos inequívocos. Telefones e CEPs já estavam em formato consistente; não foram transformados em WhatsApp.
- Substituição do selo azul por texto neutro “Perfil digital”; removida a prioridade na ordem de resultados e a ação deduzida “Tentar no WhatsApp”. Mantido o fragmento de termos #selo para compatibilidade.

## Contrato dos novos campos

A raiz continua sendo uma lista; os campos antigos são preservados quando válidos, atendendo à interface vigente. Ausência de campo não é sinônimo de serviço inexistente. Campos legados com valor, sem evidência individual, são pendentes; coordenadas existentes sem evidência são aproximadas; ausências são não informadas. A consulta de uma fonte é diferente da confirmação presencial.

- evidencias: objeto indexado pelo nome do campo. Cada item tem estado (confirmado, aproximado, pendente, desatualizado, nao_informado), fonte (URL pública), consultado_em (AAAA-MM-DD) e nota opcional. Coordenadas agrupadas na chave coordenadas. Não replicar uma única evidência para campos que a fonte não sustenta.
- O helper catalogo.js distingue os estados em tela; considera evidências de contatos, horários, website e modalidades potencialmente desatualizadas após 90 dias; demais após 365 dias. São janelas conservadoras de revisão, não garantias.
- horario_semana: fuso America/Sao_Paulo; dias é vetor de segunda a domingo. Cada dia é null (desconhecido), [] (fechado explicitamente) ou lista de intervalos ordenados [HH:MM,HH:MM], fim exclusivo. 24h = [00:00,24:00]. Dividir intervalos que cruzam meia-noite entre os dias. excecoes é objeto indexado por data com o mesmo formato; feriados: nao_confirmados ou horario_habitual (somente quando documentado).
- habitualAt retorna verdadeiro, falso ou null (sem confirmação), nunca “aberto agora” em tempo real; para rotina é necessário que o chamador confirme que não é feriado. A interface continua com o filtro ao vivo desabilitado.
- alertas_catalogo identifica telefone/perfil social compartilhado, não duplicidade comprovada. nota_revisao_catalogo registra conflito de unidade.
- Mantidas as chaves legadas delivery, domicilio e presencial. Só adicionar modalidade afirmativa mediante evidência suficiente.

## Validação reexecutável

Na raiz do repositório:

    python3 scripts/validar_catalogo.py
    python3 -m unittest discover -s tests -p 'test_*.py'
    node --test tests/catalogo.test.js
    node --check app.js
    node --check sw.js

O validador offline verifica IDs, minimização, redirecionamentos e ciclos, taxonomia, formatos, URLs (sintaxe, não disponibilidade remota), assets, coordenadas e limite municipal, horários, fontes e metadados. Use --baseline com a versão anterior para impedir remoção de IDs ou alteração de fichas previamente ocultas. Use --json para obter IDs públicos agrupados e investigar avisos. O teste local foi executado com o manifesto de arquivos da árvore Git porque o snapshot textual não contém todos os assets; a execução no checkout completo valida arquivos reais.

## Pendências e limites

- 338 fichas sem endereço, 356 sem ponto geográfico, 113 sem telefone, 789 sem estrutura de horários. 241 fichas ainda têm CEP genérico. Não preencher com dados adivinhados.
- 7 grupos de telefone e 9 de Instagram compartilhados; 2 grupos de nome repetido, 36 de endereço normalizado repetido (inclui centros comerciais), 1 de coordenadas coincidentes. Não indicam necessariamente erro. 17 fichas pendentes de confirmação de unidade e 12 de funcionamento. Nenhum ponto restante fora do polígono municipal usado.
- A pesquisa externa foi dirigida, não uma certificação individual de todas as 795 fichas. URLs foram verificadas sintaticamente em toda a base e consultadas nas fichas selecionadas; não houve sondagem de disponibilidade HTTP de cada link (bloqueios e redirecionamentos podem causar falsos positivos).
- Não houve contato com comerciantes, verificação por GPS, teste individual de WhatsApp ou confirmação de feriados. Priorizar farmácias, mercados, postos e alimentação nas próximas rodadas de pesquisa. Não utilizar histórico de fichas ocultas como base pública.
- O workflow Qualidade do catálogo executa checagens em pushes e PRs; a proteção de branch precisa ser configurada pelo mantenedor para torná-lo obrigatório antes de merge. A publicação Pages é independente do resultado até que o pipeline seja condicionado à aprovação.
