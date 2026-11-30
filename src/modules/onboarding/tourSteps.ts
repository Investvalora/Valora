export const tourSteps = [
  {
    id: 'welcome',
    path: '/inicio',
    target: 'home-intro',
    title: 'Vamos conhecer o Valora?',
    body: 'Você está na sua tela inicial! Vamos explorar o Valora juntos e descobrir onde acompanhar seus investimentos, organizar carteiras e criar alertas. Durante o passeio, você pode experimentar os recursos ou tocar em Próximo para seguir.',
  },
  {
    id: 'selected-wallet',
    path: '/inicio',
    target: 'home-selected-wallet',
    title: 'Confira qual carteira está selecionada',
    body: 'O nome abaixo da data indica a carteira do resumo. Ao trocar, os valores que você vê na tela inicial também mudam. Uma carteira sem lançamentos pode aparecer zerada; seus registros continuam na carteira em que foram feitos.',
  },
  {
    id: 'balance',
    path: '/inicio',
    target: 'home-balance',
    title: 'Entenda o resumo da sua carteira',
    body: 'Patrimônio é o valor atual dos investimentos da carteira selecionada. Logo abaixo, Valor investido mostra o que você aplicou nela.',
  },
  {
    id: 'information-help',
    path: '/inicio',
    target: 'help-balance',
    title: 'Tire suas dúvidas pelo botão de informação',
    body: 'Viu um “i” dentro de um círculo? Esses botões aparecem em várias telas e continuam disponíveis a qualquer momento. Toque neles para entender o que é o elemento que você está vendo na tela.',
  },
  {
    id: 'profit',
    path: '/inicio',
    target: 'home-profit',
    title: 'Veja de onde vem seu lucro',
    body: 'Lucro atual reúne o ganho de capital e os proventos recebidos. Veja como a valorização e os pagamentos participam do resultado.',
  },
  {
    id: 'nav-wallets',
    path: '/inicio',
    target: 'nav-wallets',
    title: 'Acesse suas carteiras',
    body: 'No computador, clique em Carteiras na barra lateral. No celular, arraste da direita ou toque nesta área para abrir o painel de carteiras.',
  },
  {
    id: 'wallets',
    path: '/carteiras',
    target: 'wallet-create',
    title: 'Organize seus investimentos em carteiras',
    body: 'Crie e gerencie suas carteiras: escolha nome e cor, edite e selecione qual acompanhar. A seleção define os valores mostrados no Início. Criar outra carteira não transfere seus lançamentos.',
  },
  {
    id: 'navigate-assets',
    path: '/carteiras',
    target: 'nav-assets',
    title: 'Abra seus ativos pelo menu',
    body: 'Este é o acesso a Ativos. Toque nele para consultar seus investimentos ou explorar o catálogo. Você também pode continuar com Próximo.',
  },
  {
    id: 'assets',
    path: '/ativos/posicoes',
    target: 'asset-tabs',
    title: 'Encontre tudo sobre seus ativos',
    body: 'Posições reúnem seus ativos; Composição mostra a distribuição e Lançamentos, suas operações. Em Explorar, consulte o catálogo de ativos mesmo sem investir.',
  },
  {
    id: 'types',
    path: '/ativos/explorar',
    target: 'asset-explore',
    title: 'Stocks, FIIs, BDRs… o que são?',
    body: 'O tipo ajuda a entender o que você está consultando. Escolha uma categoria abaixo para conhecer seu significado.',
  },
  {
    id: 'search',
    path: '/ativos/explorar',
    target: 'catalog-search',
    title: 'Busque pelo nome ou pelo código',
    body: 'O código, chamado ticker, identifica o ativo no mercado e evita confusões entre nomes parecidos. Exemplo: Petrobras → PETR4. Digite o nome ou o código e selecione um resultado, ou avance para ver um exemplo.',
  },
  {
    id: 'detail',
    path: '',
    target: 'asset-quote',
    title: 'Conheça o ativo que você escolheu',
    body: 'O valor maior é a cotação do último fechamento disponível: o preço no fim daquela sessão de negociação. A porcentagem abaixo compara esse fechamento ao anterior. Um valor negativo indica queda; positivo, alta. Esses dados podem diferir do preço negociado agora.',
  },
  {
    id: 'detail-favorite',
    path: '',
    target: 'asset-favorite',
    title: 'Guarde o ativo nos favoritos',
    body: 'Use Favoritar para encontrar este ativo mais facilmente na sua lista. Favoritar não registra uma compra nem adiciona o ativo à sua carteira.',
  },
  {
    id: 'detail-transaction',
    path: '',
    target: 'asset-transaction',
    title: 'Registre uma compra ou venda',
    body: 'Com o botão de Lançamento do ativo, você registra uma compra ou venda diretamente daqui. Você também pode criar um alerta de preço pelo botão ao lado.',
  },
  {
    id: 'chart',
    path: '',
    target: 'price-history',
    title: 'Veja como o preço mudou',
    body: 'Toque nos períodos para explorar o preço no mercado. Esse histórico é diferente da rentabilidade dos seus investimentos.',
  },
  {
    id: 'navigate-performance',
    path: '',
    target: 'nav-performance',
    title: 'Abra Desempenho pelo menu',
    body: 'Toque em Desempenho para acompanhar a rentabilidade e os proventos da carteira selecionada. Você também pode continuar com Próximo.',
  },
  {
    id: 'returns',
    path: '/desempenho/rentabilidade',
    target: 'performance-content',
    title: 'Acompanhe a rentabilidade',
    body: 'Compare a evolução percentual da carteira e as referências de mercado. Os gráficos dependem dos seus lançamentos e do histórico disponível.',
  },
  {
    id: 'income',
    path: '/desempenho/proventos',
    target: 'performance-content',
    title: 'Entenda os seus proventos',
    body: 'Acompanhe dividendos e rendimentos da carteira. Um pagamento anunciado pelo ativo não significa que você já o recebeu.',
  },
  {
    id: 'compare',
    path: '/analise/comparar',
    target: 'asset-comparison',
    title: 'Compare antes de tirar conclusões',
    body: 'Escolha de dois a quatro ativos e veja os indicadores lado a lado. Considere o tipo, o setor e a data dos dados ao comparar.',
  },
  {
    id: 'nav-alerts',
    path: '/inicio',
    target: 'nav-alerts',
    title: 'Acesse alertas pelo sininho',
    body: 'O sininho abre Alertas e notificações, onde você acompanha os avisos do Valora. Toque nele ou avance para continuar.',
  },
  {
    id: 'alert',
    path: '/alertas',
    target: 'alerts-create',
    title: 'Escolha quando quer ser avisado',
    body: 'Crie um aviso de preço: Abaixo de para uma queda ou Acima de para uma alta. Acompanhe ativos mesmo fora da carteira.',
  },
  {
    id: 'notifications',
    path: '/alertas',
    target: 'alerts-overview',
    title: 'Seu próximo passo é explorar',
    body: 'Para receber os avisos neste dispositivo, ative as notificações. Tudo pronto para usar o Valora! Se precisar, reveja este guia entrando na aba Conta → Apresentação.',
  },
] as const

export type TourStepId = (typeof tourSteps)[number]['id']

export function tourPath(step: (typeof tourSteps)[number], ticker: string) {
  return (
    step.path ||
    `/ativos/explorar/${encodeURIComponent(ticker)}?q=${encodeURIComponent(ticker)}`
  )
}

export const assetLessons = [
  {
    name: 'Stocks US',
    text: 'São ações de empresas negociadas no mercado dos Estados Unidos. No catálogo, a cotação costuma aparecer em dólar (USD). O câmbio também influencia seu valor em reais.',
  },
  {
    name: 'Ações BR',
    text: 'Representam uma participação em uma empresa negociada na bolsa brasileira. O preço varia, e a empresa pode distribuir parte de seus resultados como proventos.',
  },
  {
    name: 'FIIs',
    text: 'São fundos de investimento imobiliário. Você compra cotas de um fundo que investe no setor imobiliário. O preço da cota e os rendimentos podem variar.',
  },
  {
    name: 'BDRs',
    text: 'São certificados negociados no Brasil que representam valores mobiliários do exterior. A cotação em reais não elimina a exposição ao mercado estrangeiro e ao câmbio.',
  },
  {
    name: 'REITs',
    text: 'São empresas de investimento imobiliário do mercado dos Estados Unidos. Têm regras próprias e podem distribuir rendimentos aos investidores.',
  },
  {
    name: 'ETFs',
    text: 'São fundos negociados em bolsa que buscam acompanhar um índice. Uma cota pode representar exposição a uma cesta de ativos. No catálogo há ETFs brasileiros e dos Estados Unidos.',
  },
  {
    name: 'Cryptos',
    text: 'São criptoativos, como o Bitcoin. Seus preços podem variar bastante. Confira sempre qual moeda é usada na cotação exibida.',
  },
  {
    name: 'Renda fixa',
    text: 'Você empresta dinheiro ao governo, a um banco ou a uma empresa em troca de juros: um valor a mais pelo empréstimo. As regras para calcular esse rendimento e os prazos são combinados ao investir. Também existem riscos.',
  },
] as const
