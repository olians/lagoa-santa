# Procedimento de manutenção — LAGO!

Versão 1.2 • 28/12/2026. Responsável pelo atendimento: administração do guia.
Canal público: lagoasanta360@gmail.com.

## Recebimento
- O formulário público apenas prepara uma mensagem local. Ele não envia automaticamente, não cria chamado num servidor e não exige cadastro.
- Acompanhar o e-mail do projeto; verificar se o pedido refere-se a uma ficha ou dado do guia. Confirmar somente o mínimo necessário, preferindo contato pelo canal comercial publicamente indicado. Não exigir justificativa para a opção de remoção pelo responsável; não solicitar CPF, RG, endereço privado ou foto de documento por padrão.
- Não copiar mensagens de atendimento, documentos, dados de identificação ou contatos privados para commits, issues, arquivos públicos ou planilhas públicas. Registre a ação e data somente em controle privado, limitado ao necessário. Responder ao remetente, respeitando os prazos legais aplicáveis.

## Correção, atualização ou cadastro
- Confirmar as informações necessárias nas fontes apropriadas ou por declaração do responsável. Registrar data e fonte comercial quando publicáveis. Se a informação for de atendimento em domicílio, preferir região atendida, sem endereço residencial.
- Em caso de dúvida sobre o número de telefone/WhatsApp ou funcionamento, evitar publicar contato pessoal não destinado ao atendimento. Evitar atribuir uma imagem ou perfil de outra empresa.
- Atualizar apenas os campos pertinentes em `empresas.min.json`; conferir busca, seleção, mapa, links, duplicidade e cache do SW.
- O indicador Perfil digital, quando exibido, significa exclusivamente presença digital identificada por logomarca e Instagram cadastrados; não é prova de autorização, titularidade ou funcionamento. Não marcar como validado pelo proprietário sem confirmação. Manter o significado no texto de ficha, rótulo acessível, menu e termos.

## Remoção e proteção de dados
- Se o pedido de retirada da ficha for confirmado e aplicável, substituir o objeto por somente `{"id":"…","oculto":true}`. Se o pedido disser respeito a um contato, endereço, imagem ou outro dado específico, remover ou corrigir apenas o campo pertinente. Não redirecionar uma ficha opt-out a outra que revele os dados contestados. Remova também eventuais redirecionamentos de IDs consolidados que apontem para a ficha retirada, mantendo marcadores mínimos. O validador aceita essa transição e emite aviso para revisão, mas não autoriza a republicação automática.
- Procurar duplicados e referências aos dados retirados no JSON público, imagens em `capas/`, documentos, texto de revisão e exportações. Apagar arquivos sem uso atual e retirar do service worker. Para imagens reutilizadas, verificar os demais usos antes de excluir.
- Triar a caixa de atendimento em dias úteis; registrar internamente o recebimento, o estado, a data de resposta e a medida, priorizando pedidos de exposição indevida. Não prometer prazo único para todos os pedidos: observar o prazo legal aplicável.
- Guardar em controle privado somente os dados mínimos necessários para respeitar a retirada e impedir reimportação automática. Não republicar contatos ou mensagens privados.
- Regerar a versão de cache e confirmar o estado no GitHub Pages, inclusive acesso direto à ficha e ao arquivo de dados. Clientes offline e caches externos podem continuar com versões anteriores até atualizar.
- Em pedidos relativos a dados pessoais, analisar também o histórico público do repositório e indexação externa. Uma exclusão apenas da branch atual não elimina versões históricas. Quando cabível, avaliar procedimento de remoção de conteúdo sensível do GitHub e eventual reescrita controlada do histórico, com autorização do responsável e verificação do impacto. Não prometer o apagamento de cópias baixadas por terceiros.
- Responder ao solicitante com as medidas efetivamente concluídas e eventual limitação. Se necessário, encaminhar para avaliação jurídica.

## Imagens
- Revisar origem, licenças, autorizações, limites de uso e créditos de cada foto/logomarca. Fonte pública não é autorização automática.
- Logomarcas podem permanecer para identificação após revisão visual e registro do hash em scripts/logomarcas_revisadas.json; a classificação não comprova autorização. Fotografias, composições fotográficas ou imagens ambíguas sem autorização documentada permanecem fora. Não publicar documentos ou mensagens particulares como prova. Para adicionar qualquer capa, revisar a finalidade, os direitos e os bytes em PR.
- Priorizar material licenciado ou encaminhado pelo titular com permissão de uso, evitando retratos pessoais e fotos de terceiros sem direito esclarecido.
- Se houver contestação ou dúvida sobre a titularidade/identidade da marca, retirar a imagem ou substituí-la por ícone neutro enquanto a situação é verificada. Fotografias sem autorização documentada não devem ser publicadas. Sem imagem não há selo azul. Registrar evidências e permissões em local privado.

## Publicação e manutenção
- Verificar que os objetos ocultos do payload só possuem `id`, `oculto` e eventualmente `mesclado_em`.
- Cada nova versão do site deve executar o gerador de publicação e os testes de integridade. O manifesto release.js identifica a nova versão pelos hashes; não é necessário editar sw.js para toda alteração de dados. Os dados completos antes de 22/12/2026 ainda podem existir no histórico Git; a minimização atual não representa eliminação retroativa.
- Conferir no futuro as condições de identificação formal do controlador, os prazos de atendimento, as bases legais documentadas e as autorizações de imagens com assessoria jurídica. O texto publicado não é parecer jurídico.
