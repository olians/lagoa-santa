# LAGO! — O portal da cidade

Guia independente de comércio, serviços e turismo de Lagoa Santa, MG, anteriormente Lagoa Santa 360.

**LAGO! 1.0** integra a versão publicada na main (PR #3). Consulte a [auditoria histórica do kit](docs/lago-1.0.md) e a [Etapa 3A — estabilidade e privacidade](docs/etapa-3a-estabilidade.md). Alterações posteriores são submetidas a PR e testes antes de publicação.

A edição web reúne 795 fichas visíveis da base original de 21/12/2026, com revisões posteriores. Confirme endereço, horário e disponibilidade com cada estabelecimento. O guia não exige conta e não usa analytics. As preferências ficam no navegador. A localização é opcional.

## Como testar

Execute `python -m http.server 8675` na raiz e abra http://localhost:8675/. A primeira visita precisa de conexão para preparar o núcleo offline. Em **Instalar ou preparar uso offline**, baixe o mapa e os recursos complementares separadamente. O mapa também é armazenado conforme usado; recursos externos ainda precisam de conexão. Ao abrir uma ficha com ponto cadastrado, o mapa focaliza sua localização, inclusive no celular. A precisão exibida depende da evidência do catálogo. Rotas e contatos externos podem exigir internet.

## Publicação

O site está preparado para GitHub Pages no caminho /lagoa-santa/ com a pasta raiz da branch main. O banco de manutenção completo deve ser mantido em armazenamento privado, separado deste repositório público.

Consulte [créditos e licenças](creditos.txt). Para atualizar o app instalado, aceite a nova versão ou adie pelo aviso; consulte a versão ativa no painel offline.

O indicador **Perfil digital**, quando disponível, informa apenas que logomarca cadastrada e perfil de Instagram foram cadastrados; não é certificação nem influencia a ordenação. A distância tem prioridade na busca por proximidade.

Na edição publicada, fichas ocultas mantêm apenas ID e, quando existente, redirecionamento; os dados cadastrais foram retirados do JSON ativo. Os dados históricos podem permanecer em commits anteriores, que não devem ser utilizados como banco de manutenção público. A indicação de funcionamento pendente evita interpretar ausência de redes sociais como fechamento. Consulte [revisão do catálogo](revisao-catalogo.md).

[Andamento da pesquisa de Instagram das 200 fichas](retomada-instagram.md)

[Revisão histórica das 78 fichas com Instagram sem foto](revisao-fotos.md). Na edição Launch Ready, logomarcas identificadas visualmente foram mantidas apenas para identificação; fotografias sem autorização documentada e imagens ambíguas foram retiradas e substituídas por ícones ilustrativos. A revisão visual não comprova autorização de uso. Os cartões oferecem ações rápidas de contato, rota e salvamento; WhatsApp só aparece como confirmado quando há evidência.

## Transparência e solicitações

- [Termos de uso](https://olians.github.io/lagoa-santa/termos.html)
- [Política de privacidade](https://olians.github.io/lagoa-santa/privacidade.html)
- [Solicitar correção, remoção, cadastro, imagem ou atendimento LGPD](https://olians.github.io/lagoa-santa/solicitacao.html) — preparo local de mensagem para lagoasanta360@gmail.com, sem submissão automática.
- [Procedimento de manutenção e direitos](manutencao-privacidade.md). O guia é independente da Prefeitura e da PPP municipal homônima.

Revisão de qualidade em 22/12/2026: 795 empresas visíveis; 1.127 registros ocultos minimizados, preservando todos os IDs e 24 consolidações. Consulte [relatório e contrato de dados](docs/qualidade-catalogo.md).

Validação: `python scripts/validar_catalogo.py` e `node --test tests/catalogo.test.js`. O histórico anterior não foi reescrito.

## Manutenção e publicação

Antes de publicar uma alteração em dados, interface, imagens ou arquivos de cache, execute `python scripts/gerar_publicacao.py`. Isso sincroniza as páginas estáticas em `guia/`, o sitemap e o manifesto de integridade `release.js`. Remova páginas de fichas que deixaram de atender aos critérios executando o mesmo gerador. Confirme com `python scripts/gerar_publicacao.py --check`, `python scripts/validar_publicacao.py`, os testes de catálogo e a suíte de navegador. Não edite arquivos gerados à mão.

[Runbook de atualização, rollback e revisão periódica](docs/etapa-3a-estabilidade.md).

[Arquitetura, performance, SEO e PWA](docs/revisao-performance.md). A hospedagem continua no GitHub Pages, sem backend, rastreamento ou serviços pagos.
