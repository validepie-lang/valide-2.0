/**
 * O que o Lide sabe explicar sobre o Valide (opção A da issue 082: sem IA
 * externa, tudo aqui, testado). Cada assunto sai de uma regra que já vale nas
 * telas e na Ajuda (components/help/help-content.tsx): ao mudar a tela, mudar
 * o assunto junto. O teste confere que todo link leva a uma tela que existe.
 */

export interface KnowledgeEntry {
  id: string
  /** como o assunto aparece quando o Lide oferece mais de um */
  title: string
  /** palavras que a pessoa usa para falar disso (a pergunta já conta sozinha) */
  keywords: string
  /** a conclusão, que vai no balão */
  text: string
  /** passos (lista numerada) ou pontos (lista com marcadores) */
  steps?: string[]
  points?: string[]
  link: { href: string; label: string }
  /** próximas perguntas; só as que o Lide sabe responder */
  next: string[]
}

export const KNOWLEDGE: KnowledgeEntry[] = [
  {
    id: "importar",
    title: "Trazer os produtos da farmácia",
    keywords:
      "importar importo importei importação planilha excel csv arquivo exportar catálogo trazer subir carregar produtos sistema antigo",
    text: "Dá para trazer tudo de uma vez, de uma planilha. Nada muda no sistema que a farmácia já usa.",
    steps: [
      "No sistema atual da farmácia, procure “Exportar”, “Relatório de produtos” ou “Salvar como planilha”, e salve em Excel ou CSV",
      "Em Estoque, Importar produtos, envie o arquivo",
      "O Valide mostra as colunas que achou e o campo de cada uma. Confira e revise as linhas",
      "Confirme a importação. Os produtos entram como Sem validade, até alguém informar o lote",
    ],
    link: { href: "/estoque/importar", label: "Abrir Importar produtos" },
    next: ["Por que tudo aparece como Sem validade?", "Como cadastro um produto só?"],
  },
  {
    id: "sem-validade",
    title: "Preencher a data dos lotes pendentes",
    keywords:
      "sem validade pendente pendentes informar lote data fila depois importar tudo cinza desconhecida cadastrar validade",
    text: "A importação traz o catálogo, não a validade. Cada produto entra como Sem validade até alguém informar o lote e a data.",
    steps: [
      "Abra Validades pendentes: os produtos vêm do que tem mais dinheiro parado para o que tem menos",
      "Informe o número do lote e a validade, que estão impressos na caixa",
      "Com o teclado, Enter salva e passa ao próximo produto",
    ],
    link: { href: "/estoque/validades-pendentes", label: "Abrir Validades pendentes" },
    next: ["O que quer dizer cada situação?", "Quanto tenho em risco?"],
  },
  {
    id: "cadastrar",
    title: "Cadastrar um produto",
    keywords: "cadastrar novo adicionar criar produto manual sozinho único sem planilha incluir",
    text: "Dá para cadastrar um produto só, sem planilha, com o lote e a validade no mesmo formulário.",
    steps: [
      "Em Estoque, toque em Adicionar produto",
      "Preencha o nome, o custo e a quantidade",
      "Informe o lote e a validade, que estão impressos na caixa",
      "Salve. O produto já aparece no estoque com a situação certa",
    ],
    link: { href: "/estoque/novo", label: "Adicionar produto" },
    next: ["Chegou mercadoria. Como registro?", "Como trago os produtos da farmácia?"],
  },
  {
    id: "situacoes",
    title: "O que quer dizer cada situação",
    keywords: "situação situações diferença diferente entre significa significam quer dizer vencido vencida a vencer no prazo cor cores status chip etiqueta legenda",
    text: "Toda validade cai em uma de quatro situações, sempre com o mesmo chip e a mesma cor:",
    points: [
      "Vencido: a validade já passou. O próprio dia do vencimento já conta como Vencido",
      "A vencer: vence dentro da janela de aviso, que são 30 dias ou o que estiver em Configurações, Empresa",
      "No prazo: vence depois da janela de aviso",
      "Sem validade: nenhum lote informado. O Valide nunca conta esses como No prazo, porque não sabe a data",
    ],
    link: { href: "/estoque", label: "Abrir o estoque" },
    next: ["O produto tem lotes diferentes. Qual vale?", "Quanto tenho em risco?"],
  },
  {
    id: "varios-lotes",
    title: "Produto com vários lotes",
    keywords: "lotes diferentes vários varios dois lote primeiro vence qual vale situação do produto",
    text: "O produto mostra a situação do lote que vence primeiro.",
    points: [
      "Se um lote venceu e os outros estão no prazo, o produto aparece como Vencido, porque há algo para resolver nele",
      "Os lotes, um por um, ficam na página do produto",
      "Na saída, o Valide já sugere o lote que vence primeiro",
    ],
    link: { href: "/estoque", label: "Abrir o estoque" },
    next: ["Como registro uma saída?", "O que quer dizer cada situação?"],
  },
  {
    id: "valor-em-risco",
    title: "O que é o valor em risco",
    keywords: "valor em risco dinheiro risco parado custo painel início calcula cálculo significa",
    text: "É a soma do custo dos produtos Vencidos e A vencer: o dinheiro que a farmácia pode perder se nada for feito.",
    points: [
      "Conta a preço de custo, não de venda",
      "Sem validade fica de fora, porque não dá para saber se está em risco. O valor parado desses aparece à parte no Início",
    ],
    link: { href: "/", label: "Abrir o Início" },
    next: ["Quanto tenho em risco?", "O que vence esta semana?"],
  },
  {
    id: "entrada",
    title: "Registrar entrada de mercadoria",
    keywords:
      "entrada entrar chegou chegada receber recebi mercadoria caixa leitor código barras bipar bipagem scanner lote repor reposição compra fornecedor nota",
    text: "Chegou mercadoria? Registre a entrada: seu nome, a data e a hora entram no histórico sozinhos.",
    steps: [
      "Em Registrar entrada, bipe o código de barras da caixa com o leitor do caixa, ou escreva o nome",
      "Se o lote já está no estoque, escolha o lote e informe só a quantidade",
      "Se é outro lote, escolha Lote novo e informe número, validade e quantidade, que vêm impressos na caixa",
      "Bipando o código 2D da caixa de remédio, o lote e a validade já vêm preenchidos",
    ],
    link: { href: "/estoque/entrada", label: "Registrar entrada" },
    next: ["Como registro uma saída?", "Registrei errado. Dá para apagar?"],
  },
  {
    id: "saida",
    title: "Registrar saída",
    keywords: "saída saidas sair baixa baixar dou dar venda avaria quebrou roubo furto consumo interno motivo retirar dar baixa",
    text: "Na página do produto, toque em Registrar saída. O Valide já sugere o lote que vence primeiro.",
    steps: [
      "Abra o produto e toque em Registrar saída",
      "Confira o lote: se a caixa que saiu é de outro lote, troque",
      "Informe a quantidade e o motivo: venda, avaria, roubo, vencimento ou consumo interno",
      "Confirme. O motivo é obrigatório, porque é ele que mostra onde a farmácia perde dinheiro",
    ],
    link: { href: "/estoque/saida", label: "Registrar saída" },
    next: ["Registrei errado. Dá para apagar?", "Como tiro os vencidos da prateleira?"],
  },
  {
    id: "retirar-vencidos",
    title: "Tirar os vencidos da prateleira",
    keywords: "vencidos vencido prateleira descarte descartar descarto jogar fora retirar retiro tirar tiro tirei gôndola imprimir lista separar",
    text: "Em Retirar vencidos, todos os lotes que já venceram aparecem marcados, do que venceu há mais tempo ao mais recente.",
    steps: [
      "Abra Retirar vencidos (no Início, é o botão “Retirar os N” da coluna Vencidos)",
      "Toque em Imprimir lista e percorra as gôndolas separando as caixas, lote por lote",
      "Desmarque o lote que não está mais na loja e ajuste a quantidade se achou menos caixas",
      "Toque em Registrar descarte e depois em Confirmar descarte. Cada lote sai como saída por vencimento",
    ],
    link: { href: "/estoque/retirar-vencidos", label: "Abrir Retirar vencidos" },
    next: ["Quem pode registrar o descarte?", "Quanto perdi com vencimento?"],
  },
  {
    id: "vender-na-rede",
    title: "Vender um lote para outra farmácia",
    keywords:
      "rede vender vendo venda vendendo anunciar anúncio anuncio vitrine outra farmácia lote vai vencer pôr à venda colocar encalhado",
    text: "Vender pela rede é pôr o lote que vai vencer na vitrine das outras farmácias. O preço já vem sugerido: quanto mais perto do vencimento, maior o desconto sobre o custo.",
    steps: [
      "Em Rede, Meus anúncios, escolha um lote (no Início, é o botão Pôr à venda)",
      "Confira a quantidade e o preço e toque em Pôr à venda. O lote aparece na vitrine das outras farmácias; o seu estoque não",
      "Quando chegar um pedido, aceite ou recuse e combine a entrega e o pagamento pelo WhatsApp",
      "Depois de entregar, marque como entregue: o lote sai do estoque como venda",
    ],
    link: { href: "/rede/anuncios", label: "Abrir Meus anúncios" },
    next: ["Que preço você sugere para vender?", "Como compro de outra farmácia?"],
  },
  {
    id: "comprar-na-rede",
    title: "Comprar de outra farmácia",
    keywords: "comprar compro compra comprando carrinho oferta ofertas vitrine rede pedido pedir enviar outra farmácia barato",
    text: "A aba Comprar mostra o que as outras farmácias da rede puseram à venda.",
    steps: [
      "Abra Rede, Comprar, e escolha as ofertas",
      "Ponha no carrinho o que quiser, de uma ou de várias farmácias",
      "Envie o pedido: cada farmácia recebe o seu",
      "Combine a entrega e o pagamento com ela pelo WhatsApp. O andamento fica em Minhas compras",
    ],
    link: { href: "/rede", label: "Abrir a Rede" },
    next: ["Como vendo um lote na rede?", "Chegou um pedido. E agora?"],
  },
  {
    id: "pedido-recebido",
    title: "Pedidos que chegaram na rede",
    keywords: "pedido pedidos recebido recebidos chegou aceitar aceito recusar recusa entregue entrega marcar entregue comprador",
    text: "Quando outra farmácia pede um lote seu, o pedido aparece em Pedidos recebidos.",
    steps: [
      "Abra Rede, Pedidos recebidos",
      "Aceite ou recuse o pedido",
      "Combine a entrega e o pagamento pelo WhatsApp",
      "Depois de entregar, toque em Marcar como entregue: o lote sai do estoque como venda",
    ],
    link: { href: "/rede/pedidos", label: "Abrir Pedidos recebidos" },
    next: ["Como vendo um lote na rede?", "Como compro de outra farmácia?"],
  },
  {
    id: "corrigir",
    title: "Corrigir um registro errado",
    keywords: "errado erro errei apagar excluir desfazer corrigir correção histórico movimentação enganei engano trocar lançamento",
    text: "O histórico não se apaga, para mostrar sempre quem fez o quê. Para corrigir, registre outra movimentação.",
    points: [
      "Saiu a mais? Registre uma entrada para devolver o que saiu",
      "Entrou a mais? Registre uma saída para o que entrou",
      "Tudo aparece em Movimentações, com quem fez e quando",
    ],
    link: { href: "/estoque/movimentacoes", label: "Abrir Movimentações" },
    next: ["Chegou mercadoria. Como registro?", "Como registro uma saída?"],
  },
  {
    id: "movimentacoes",
    title: "Ver o histórico de entradas e saídas",
    keywords: "histórico movimentações movimentação quem fez extrato registro entrou saiu auditoria rastro",
    text: "Em Movimentações fica tudo o que entrou e saiu, de todos os produtos, com quem fez e quando.",
    points: [
      "O histórico não se apaga",
      "Cada produto também tem o seu histórico, na própria página",
    ],
    link: { href: "/estoque/movimentacoes", label: "Abrir Movimentações" },
    next: ["Registrei errado. Dá para apagar?", "Como registro uma saída?"],
  },
  {
    id: "senha",
    title: "Esqueci a senha",
    keywords: "senha esqueci esqueceu login entrar acessar trocar mudar alterar recuperar redefinir não consigo entrar",
    text: "Quem administra a conta da farmácia define uma senha nova para você.",
    steps: [
      "Peça a quem administra. Em Configurações, Usuários, Editar, essa pessoa define a senha nova",
      "Entre com a senha nova",
      "Em Meu perfil, troque por uma que só você saiba",
    ],
    link: { href: "/configuracoes", label: "Abrir Meu perfil" },
    next: ["O que cada cargo pode fazer?", "Alguém saiu da farmácia. Como tiro o acesso?"],
  },
  {
    id: "cargos",
    title: "O que cada cargo pode fazer",
    keywords: "cargo cargos balconista farmacêutico farmaceutico administrador admin permissão permissões acesso pode quem pode perfil papel",
    text: "São três cargos. Quem não pode fazer algo simplesmente não vê a opção.",
    points: [
      "Balconista: cadastra produto, informa validade e registra saída",
      "Farmacêutico: faz o mesmo e também descarta por vencimento ou avaria",
      "Administrador: faz tudo, inclusive importar, pastas, pessoas e dados da empresa",
    ],
    link: { href: "/configuracoes/usuarios", label: "Abrir Usuários" },
    next: ["Esqueci a senha. E agora?", "Alguém saiu da farmácia. Como tiro o acesso?"],
  },
  {
    id: "bloquear-acesso",
    title: "Tirar o acesso de quem saiu",
    keywords: "bloquear bloqueio acesso saiu demitido desligado empregado colaborador usuário remover tirar liberar",
    text: "Quem administra bloqueia o acesso da pessoa. Ela não entra mais, e o que registrou continua no histórico com o nome dela.",
    steps: [
      "Abra Configurações, Usuários",
      "Toque em Editar na pessoa",
      "Toque em Bloquear acesso. Dá para liberar de novo depois",
    ],
    link: { href: "/configuracoes/usuarios", label: "Abrir Usuários" },
    next: ["O que cada cargo pode fazer?", "Esqueci a senha. E agora?"],
  },
  {
    id: "janela-de-aviso",
    title: "Mudar a janela de aviso",
    keywords: "janela aviso avisar antecedência dias trinta 30 a vencer mudar configurar prazo alterar quando avisa",
    text: "A janela de aviso define quando um lote passa de No prazo para A vencer. O padrão é 30 dias.",
    steps: [
      "Abra Configurações, Empresa",
      "Mude o número de dias da janela de aviso",
      "Salve. O Início, o estoque e o calendário passam a usar o novo prazo",
    ],
    link: { href: "/configuracoes/empresa", label: "Abrir Empresa" },
    next: ["O que quer dizer cada situação?", "Quanto tenho em risco?"],
  },
  {
    id: "perdas",
    title: "Ver quanto a farmácia perdeu",
    keywords: "perdas perda perdi perdemos prejuízo prejuizo gasto jogado fora motivo avaria roubo vencimento relatório de perdas mês",
    text: "A tela Perdas mostra o que saiu do estoque sem virar venda: vencimento, avaria e roubo, a preço de custo.",
    points: [
      "Dá para ver por motivo e ao longo do tempo",
      "A planilha para o Excel sai da própria tela",
    ],
    link: { href: "/perdas", label: "Abrir Perdas" },
    next: ["Quanto tenho em risco?", "Como tiro os vencidos da prateleira?"],
  },
  {
    id: "avisos",
    title: "Avisos e o sino",
    keywords: "avisos aviso sino notificação notificações alerta alertas whatsapp email receber desligar ligar",
    text: "Os avisos chegam no sino, no alto de qualquer tela. A tela Avisos guarda o que mudou na farmácia e o que precisa de reposição.",
    points: [
      "Em Configurações, Avisos no sino, dá para desligar o que não ajuda no seu dia",
      "Cada escolha vale assim que você toca",
    ],
    link: { href: "/avisos", label: "Abrir Avisos" },
    next: ["Quanto tenho em risco?", "O que vence esta semana?"],
  },
  {
    id: "calendario",
    title: "Ver o que vence em cada dia",
    keywords: "calendário calendario mês dia agenda quando vence cada dia semana vencimentos ver data",
    text: "O calendário mostra quando cada lote vence, mês a mês. Escolha um dia para ver os lotes dele.",
    points: ["Fica em Estoque, na aba Calendário", "Cada lote leva ao produto"],
    link: { href: "/estoque/calendario", label: "Abrir o calendário" },
    next: ["O que vence esta semana?", "Gere um relatório de vencimentos"],
  },
  {
    id: "pastas",
    title: "Organizar em pastas",
    keywords: "pastas pasta classificar classificação organizar categoria categorias grupo agrupar",
    text: "As pastas classificam os produtos (por exemplo, por categoria). Quem administra a farmácia cria e organiza.",
    points: [
      "Gerenciar as pastas é do Administrador",
      "O Início mostra onde há mais risco, pasta por pasta",
    ],
    link: { href: "/estoque/pastas", label: "Abrir Pastas" },
    next: ["O que cada cargo pode fazer?", "Quanto tenho em risco?"],
  },
  {
    id: "o-que-faco",
    title: "O que o Lide faz",
    keywords:
      "ajuda ajudar socorro funciona funcionamento sistema aplicativo app você faz sabe consegue responder serve funciona assistente lide quem é o que pergunto posso perguntar comandos",
    text: "Eu respondo com os dados da sua farmácia e explico como usar o Valide.",
    points: [
      "Dados do estoque: o que vence, quanto está em risco, que lotes pesam mais, o resumo da farmácia",
      "Preço: quanto cobrar de um lote que vai vencer, na rede",
      "Relatório: a planilha de vencimentos, para o Excel",
      "Como fazer: importar, registrar entrada e saída, retirar vencidos, vender na rede, senha, cargos",
      "Não respondo dose, indicação nem efeito de remédio: isso é da bula e do farmacêutico",
    ],
    link: { href: "/ajuda", label: "Abrir a Ajuda" },
    next: ["O que vence esta semana?", "Como vendo na rede?", "Como registro uma entrada?"],
  },
]

export const KNOWLEDGE_BY_ID = new Map(KNOWLEDGE.map((k) => [k.id, k]))
