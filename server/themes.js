/**
 * Theme taxonomy used to cluster reviews into recurring topics.
 *
 * Keywords are matched against text that has been lowercased and stripped of
 * diacritics (see `normalize` in analyze.js), so entries here are written
 * without accents. Both English and Portuguese terms are listed because a
 * single place often collects reviews in several languages.
 *
 * `weight` nudges how heavily a theme counts towards the severity ranking:
 * issues that make a customer never come back (hygiene, rudeness, being
 * charged wrongly) outrank softer complaints like parking.
 */
export const THEMES = [
  {
    id: 'staff-attitude',
    label: 'Staff attitude & rudeness',
    weight: 1.3,
    keywords: [
      'rude', 'rudeness', 'impolite', 'unfriendly', 'arrogant', 'attitude',
      'disrespect', 'disrespectful', 'ignored us', 'ignored me', 'unhelpful',
      'condescending', 'yelled', 'shouted', 'argued', 'hostile', 'dismissive',
      'bad attitude', 'no manners',
      'grosseria', 'grosseiro', 'grosseira', 'mal educado', 'mal educada',
      'maleducado', 'antipatico', 'antipatica', 'arrogante', 'desrespeito',
      'desrespeitoso', 'ignorada', 'ignorado', 'nos ignorou', 'me ignorou',
      'destratou', 'destratada', 'atendente rude', 'falta de educacao',
    ],
  },
  {
    id: 'service-quality',
    label: 'Service & attentiveness',
    weight: 1.1,
    keywords: [
      'bad service', 'poor service', 'terrible service', 'awful service',
      'worst service', 'horrible service', 'no service', 'service was slow',
      'never came back', 'nobody came', 'no one came', 'had to ask twice',
      'had to ask three times', 'forgot about us', 'forgot our', 'understaffed',
      'short staffed', 'untrained', 'unprofessional', 'poor customer service',
      'mau atendimento', 'pessimo atendimento', 'atendimento horrivel',
      'atendimento ruim', 'atendimento demorado', 'ninguem veio',
      'nao fomos atendidos', 'esqueceram', 'despreparado', 'despreparada',
      'sem preparo', 'falta de atendimento', 'nao atenderam',
    ],
  },
  {
    id: 'wait-time',
    label: 'Waiting time & delays',
    weight: 1.15,
    keywords: [
      'wait', 'waited', 'waiting', 'long wait', 'slow', 'slowly', 'took forever',
      'took ages', 'an hour', 'two hours', '45 minutes', '30 minutes',
      '40 minutes', 'delay', 'delayed', 'queue', 'line was', 'never arrived',
      'still waiting',
      'espera', 'esperei', 'esperamos', 'esperando', 'demora', 'demorou',
      'demorado', 'demorada', 'lento', 'lenta', 'lentidao', 'uma hora',
      'duas horas', 'meia hora', 'fila', 'atraso', 'atrasado', 'atrasada',
      'nunca chegou',
    ],
  },
  {
    id: 'product-quality',
    label: 'Product / food quality',
    weight: 1.25,
    keywords: [
      'cold food', 'was cold', 'undercooked', 'overcooked', 'burnt', 'burned',
      'stale', 'bland', 'tasteless', 'raw', 'spoiled', 'rotten', 'off taste',
      'inedible', 'dry', 'soggy', 'low quality', 'poor quality', 'bad quality',
      'cheap quality', 'broke after', 'stopped working', 'defective', 'faulty',
      'not fresh', 'disgusting', 'awful taste',
      'comida fria', 'estava fria', 'estava frio', 'cru', 'crua', 'mal passado',
      'passado demais', 'queimado', 'queimada', 'sem sabor', 'sem gosto',
      'ressecado', 'ressecada', 'estragado', 'estragada', 'azedo', 'requentado',
      'intragavel', 'baixa qualidade', 'ma qualidade', 'pessima qualidade',
      'qualidade ruim', 'quebrou', 'com defeito', 'nojento', 'nojenta',
    ],
  },
  {
    id: 'cleanliness',
    label: 'Cleanliness & hygiene',
    weight: 1.45,
    keywords: [
      'dirty', 'filthy', 'unhygienic', 'hygiene', 'unclean', 'smelled',
      'smelly', 'bad smell', 'stink', 'stank', 'mold', 'mould', 'cockroach',
      'roach', 'insect', 'fly in', 'flies', 'hair in', 'hair in my food',
      'bathroom was', 'toilet was', 'sticky table', 'greasy table', 'grimy',
      'sujo', 'suja', 'sujeira', 'imundo', 'imunda', 'higiene', 'falta de higiene',
      'antihigienico', 'mal cheiro', 'mau cheiro', 'cheiro ruim', 'fedendo',
      'mofo', 'barata', 'baratas', 'inseto', 'mosca', 'cabelo na comida',
      'banheiro sujo', 'mesa suja', 'engordurado', 'engordurada',
    ],
  },
  {
    id: 'price-value',
    label: 'Price & value for money',
    weight: 1.0,
    keywords: [
      'expensive', 'overpriced', 'too pricey', 'rip off', 'ripoff',
      'not worth', 'not worth it', 'waste of money', 'poor value', 'costly',
      'price went up', 'hidden fee', 'hidden fees', 'extra charge',
      'caro', 'caro demais', 'muito caro', 'preco alto', 'precos altos',
      'nao vale', 'nao vale o preco', 'dinheiro jogado fora', 'custo beneficio',
      'taxa escondida', 'cobranca extra', 'roubo',
    ],
  },
  {
    id: 'billing',
    label: 'Billing, refunds & charges',
    weight: 1.4,
    keywords: [
      'charged twice', 'double charged', 'overcharged', 'wrong charge',
      'wrong bill', 'billing', 'refund', 'no refund', 'refused to refund',
      'money back', 'chargeback', 'they kept my money', 'never refunded',
      'invoice', 'receipt was wrong',
      'cobrado duas vezes', 'cobranca indevida', 'cobraram a mais',
      'conta errada', 'estorno', 'sem estorno', 'nao estornaram',
      'reembolso', 'nao devolveram', 'devolucao do dinheiro', 'nota fiscal',
    ],
  },
  {
    id: 'order-accuracy',
    label: 'Wrong or missing items',
    weight: 1.2,
    keywords: [
      'wrong order', 'wrong item', 'missing item', 'missing items',
      'item missing', 'forgot the', 'forgot my', 'not what i ordered',
      'incomplete order', 'came without', 'left out',
      'pedido errado', 'item errado', 'faltando', 'faltou', 'veio faltando',
      'pedido incompleto', 'nao era o que pedi', 'trocaram o pedido',
      'esqueceram de colocar',
    ],
  },
  {
    id: 'delivery',
    label: 'Delivery & logistics',
    weight: 1.15,
    keywords: [
      'delivery', 'delivered', 'courier', 'driver', 'shipping', 'shipment',
      'package', 'parcel', 'never delivered', 'late delivery', 'lost package',
      'tracking',
      'entrega', 'entregue', 'entregador', 'motoboy', 'frete', 'encomenda',
      'nao entregaram', 'entrega atrasada', 'pacote perdido', 'rastreio',
    ],
  },
  {
    id: 'booking',
    label: 'Bookings & reservations',
    weight: 1.15,
    keywords: [
      'reservation', 'reserved', 'booking', 'booked', 'appointment',
      'cancelled my', 'canceled my', 'no reservation', 'overbooked',
      'lost my booking', 'rescheduled',
      'reserva', 'reservei', 'reservado', 'agendamento', 'agendado',
      'cancelaram', 'cancelou minha', 'perderam a reserva', 'remarcaram',
      'horario marcado',
    ],
  },
  {
    id: 'communication',
    label: 'Communication & follow-up',
    weight: 1.05,
    keywords: [
      'no reply', 'no response', 'never replied', 'never responded',
      'unanswered', 'nobody answers', 'no one answers', 'phone rings',
      'cannot reach', 'cant reach', 'no contact', 'ignored my email',
      'ignored my message', 'no explanation', 'no apology',
      'sem resposta', 'nao responderam', 'nunca responderam', 'ninguem atende',
      'nao atendem o telefone', 'impossivel contato', 'sem retorno',
      'sem explicacao', 'nem pediram desculpa',
    ],
  },
  {
    id: 'facilities',
    label: 'Facilities & ambience',
    weight: 0.95,
    keywords: [
      'broken chair', 'broken table', 'air conditioning', 'no ac', 'too hot',
      'too cold inside', 'cramped', 'uncomfortable', 'run down', 'rundown',
      'needs renovation', 'poor lighting', 'dark inside', 'wobbly',
      'no toilet paper', 'out of order',
      'cadeira quebrada', 'mesa quebrada', 'ar condicionado', 'sem ar',
      'muito quente', 'apertado', 'desconfortavel', 'mal conservado',
      'precisa de reforma', 'mal iluminado', 'sem papel higienico',
      'fora de servico', 'estrutura ruim',
    ],
  },
  {
    id: 'noise-crowding',
    label: 'Noise & crowding',
    weight: 0.85,
    keywords: [
      'too loud', 'very loud', 'noisy', 'noise', 'music too loud', 'crowded',
      'packed', 'no space', 'no tables available',
      'barulho', 'barulhento', 'muito alto', 'som muito alto', 'lotado',
      'lotada', 'cheio demais', 'sem espaco', 'sem mesa',
    ],
  },
  {
    id: 'access-parking',
    label: 'Access, parking & location',
    weight: 0.8,
    keywords: [
      'no parking', 'parking was', 'hard to find', 'hard to park',
      'not accessible', 'no wheelchair', 'no elevator', 'stairs only',
      'closed when', 'wrong opening hours', 'opening hours',
      'sem estacionamento', 'estacionamento', 'dificil de achar',
      'dificil estacionar', 'sem acessibilidade', 'sem rampa', 'sem elevador',
      'so escada', 'estava fechado', 'horario errado', 'horario de funcionamento',
    ],
  },
];

/** Themes worth surfacing when looking at what people praise (4-5 star reviews). */
export const POSITIVE_THEMES = [
  {
    id: 'good-staff',
    label: 'Friendly, attentive staff',
    keywords: [
      'friendly', 'welcoming', 'attentive', 'helpful', 'polite', 'kind',
      'great staff', 'lovely staff', 'excellent service', 'great service',
      'atencioso', 'atenciosa', 'simpatico', 'simpatica', 'educado', 'educada',
      'prestativo', 'prestativa', 'otimo atendimento', 'atendimento excelente',
      'atendimento otimo', 'equipe otima',
    ],
  },
  {
    id: 'good-product',
    label: 'Quality of the product / food',
    keywords: [
      'delicious', 'tasty', 'fresh', 'excellent quality', 'great quality',
      'best in town', 'amazing food', 'well made', 'perfectly cooked',
      'delicioso', 'deliciosa', 'saboroso', 'saborosa', 'fresquinho',
      'otima qualidade', 'excelente qualidade', 'comida otima', 'bem feito',
      'no ponto', 'maravilhoso', 'maravilhosa',
    ],
  },
  {
    id: 'good-value',
    label: 'Fair price / good value',
    keywords: [
      'good value', 'great value', 'fair price', 'reasonable price', 'cheap',
      'affordable', 'worth every', 'bom preco', 'preco justo', 'bom custo',
      'custo beneficio otimo', 'barato', 'vale a pena', 'acessivel',
    ],
  },
  {
    id: 'good-speed',
    label: 'Fast service',
    keywords: [
      'quick', 'fast', 'no wait', 'served quickly', 'prompt', 'right away',
      'rapido', 'rapida', 'agil', 'sem espera', 'atendimento rapido',
      'na hora', 'pontual',
    ],
  },
  {
    id: 'good-ambience',
    label: 'Atmosphere & environment',
    keywords: [
      'cozy', 'cosy', 'great atmosphere', 'nice ambience', 'nice ambiance',
      'clean', 'comfortable', 'beautiful place', 'great vibe',
      'aconchegante', 'ambiente agradavel', 'ambiente otimo', 'limpo', 'limpa',
      'confortavel', 'lugar lindo', 'clima otimo',
    ],
  },
];
