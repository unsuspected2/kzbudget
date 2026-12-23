# Requisitos do produto — Kwanza

## Produto
PWA local, mobile-first, em português, para finanças pessoais e atividade paralela em Angola. Visual calmo, limpo, sem excesso de verde, sem 3D nem animações chamativas. Tema escuro slate inicial e tema claro opcional. Navegação: Início, Carteiras, Empréstimos, Recibos, Definições.

## Regras e funcionalidades
- Carteiras predefinidas BAI, BFA, Multicaixa Express (AOA), PayPal (USD) e RedotPay (USD/USDC); criar movimentos de rendimento, despesa e transferência interna, tag Pessoal/Trabalho e totais separados por moeda.
- Transferências entre carteiras e movimento entre carteira/reserva não contam como receita nem despesa.
- Reserva/poupanças por objetivo e carteira; depósitos/levantamentos alteram disponibilidade e reserva separadamente. Apresentar “Disponível para gastar” e “Poupanças protegidas”.
- Início apresenta resumo de saldos, top categorias de despesa, limites e acesso a adição rápida para Fast Food, Combustível e carregamento móvel de 1 250 Kz. Carregamentos têm destinatário (número próprio/outra pessoa) e nome/nota opcional. Limites semanais/mensais e resumo de saídas.
- Registo de empréstimos concedidos, dívidas a receber não classificadas como empréstimo e empréstimos contraídos; valor original, saldo, pessoa, datas opcionais, carteira, notas, reembolsos parciais/totais, estado. Reembolsos atualizam carteira sem afetar receitas/despesas.
- Recibos e prints de movimentos: upload múltiplo de imagem/PDF; OCR local básico para imagens e PDF; revisão/edit de campos sugeridos; aprovação cria movimento opcionalmente ligado a dívida/empréstimo; anexos locais.
- Lembretes via Notifications API quando suportada, verificação de dias desde o último upload.
- PIN local, JSON de backup/restauro, CSV e importação/exportação totalmente no cliente.
- PWA instalável, service worker de cache offline, workflow de publicação GitHub Pages e README.

## Privacidade e limitações explícitas
Sem conta, backend ou sincronização entre dispositivos. O PIN é controlo de acesso visual, não encriptação dos dados locais; exportações/backups devem ser guardados com cuidado. Notificações dependem das permissões do browser e não são garantidas quando a aplicação não estiver aberta. OCR funciona localmente e pode exigir correção manual; não é aconselhamento contabilístico.
