# LAGO! Launch Ready 1.0 — candidato, 28/12/2026

Base: main 88fc9fe. Não autoriza merge automático nem substitui parecer jurídico.

## Mudanças
- Revisão visual de todos os 526 arquivos originais: 439 logomarcas ou identidades gráficas identificadas (449 fichas) mantidas para identificação; 82 fotografias/composições fotográficas e 5 imagens ambíguas sem autorização documentada suspensas (87 fichas). Ícones existentes de categoria funcionam como representação neutra. Não alteramos IDs, contatos, endereços, coordenadas, status ou evidências. O indicador Perfil digital não é exibido sem imagem. A classificação não constitui confirmação de licença. O arquivo scripts/logomarcas_revisadas.json registra os hashes dos bytes revisados.
- Termos, créditos, interface e procedimento de manutenção explicam a decisão. O histórico Git anterior não foi reescrito; cópias antigas e caches externos podem permanecer. A atualização do worker não preserva capas retiradas.
- Links HTTP e encurtadores conhecidos recebem aviso explícito; URL permanece intacta até verificação manual. Não há consulta remota automática nem tentativa de adivinhar HTTPS.
- Fichas de baixa confiabilidade recebem aviso de dados a confirmar. Relatório agregado e fila privada já existentes incorporam baixa confiança, HTTP e URLs encurtadas.
- Licença do código preservada; direitos reservados sobre marca, identidade e assets próprios desta edição, respeitando licenças de terceiros e permissões anteriores. Sem alegação de registro de marca.
- Áudio mantido por declaração do responsável (Suno gratuito). Uso pessoal, gratuito e não monetizado; não incluir anúncios, patrocínios ou outro uso comercial sem substituir as faixas/efeitos, ou comprovar autorização adequada. Confirmar escopo de publicação em portal público com o provedor e guardar IDs/links das gerações em arquivo privado; créditos não equivalem a licença de uso comercial.
- Suíte de navegador dedicada ao jogo adicionada ao fluxo de PR, além da interface, acessibilidade, performance e offline existentes.

## Checklist operacional antes de aprovação
- [ ] Confirmar escopo de uso público do áudio com Suno, inclusive os arquivos de efeitos (descrição histórica distingue os nomes dos arquivos fornecidos).
- [ ] Conferir em Android físico e iOS: partida, áudio, pausa, rotação, tela cheia quando suportada, mapa, favoritos, zoom e TalkBack/VoiceOver.
- [ ] Revisar manualmente os contatos de baixa confiança e links HTTP/encurtados, começando pelos serviços de saúde e comércio essencial. Não declarar contatos verificados sem evidência. Não reintroduzir fotografias sem documentação de autorização; revisar identidade, finalidade e direitos das novas logomarcas em PR.
- [ ] Confirmar canal de atendimento e identificação jurídica do controlador. Guardar teste de legítimo interesse e registro de atendimento em ambiente privado; avaliar pedidos em histórico Git e cache.
- [ ] Conferir marca no INPI e registrar domínio próprio quando oportuno. Antes de monetizar, revisar termos do GitHub Pages e licenças de áudio.
- [ ] Confirmar indexação no Search Console quando houver propriedade verificada.
- [ ] GitHub Actions aprovadas, revisão do diff e aprovação expressa do responsável.

## Operação
`python scripts/relatorio_catalogo.py --private-queue /caminho/privado/novo.json` cria uma fila fora do repositório (sem contatos). Use fontes oficiais atuais e registre data, origem e escopo de cada alteração. Não publique documentos de licença, mensagens privadas ou dados pessoais desnecessários. Não há confirmação automática de funcionamento.

Regenerar com `python scripts/gerar_publicacao.py` após qualquer alteração da edição publicada. Testar com `npm test`, `python -m unittest discover -s tests -p 'test_*.py'`, `npm run test:ui`, `npm run test:accessibility`, `npm run test:offline` e `node tests/run-browser.cjs`.
