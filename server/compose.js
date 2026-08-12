/**
 * Review composer.
 *
 * Takes the pain points the analyser found (plus whatever the writer adds about
 * their own visit) and assembles a review draft. Pure string assembly - no
 * model call - so it is deterministic and testable.
 *
 * The draft is only ever returned to the caller; nothing here posts anywhere.
 */

const OPENINGS = {
  en: {
    low: [
      'I had a genuinely bad experience at {place} and I would rather other people know before they go.',
      'Unfortunately my visit to {place} did not go well at all.',
      'I wanted to like {place}, but the visit ended up being a disappointment.',
    ],
    mid: [
      'My experience at {place} was a mixed one - some things worked, others clearly did not.',
      '{place} has potential, but a few things got in the way during my visit.',
      'I left {place} with mixed feelings.',
    ],
    high: [
      'Overall I had a good experience at {place}, with a couple of things worth flagging.',
      '{place} got most of it right for me, though there is room to improve.',
      'I enjoyed my visit to {place}, but a few details could be better.',
    ],
  },
  pt: {
    low: [
      'Tive uma experiência realmente ruim no {place} e prefiro que outras pessoas saibam antes de ir.',
      'Infelizmente minha visita ao {place} não foi nada boa.',
      'Queria ter gostado do {place}, mas a visita acabou sendo uma decepção.',
    ],
    mid: [
      'Minha experiência no {place} foi mista: algumas coisas funcionaram, outras claramente não.',
      'O {place} tem potencial, mas alguns pontos atrapalharam a visita.',
      'Saí do {place} com sentimentos divididos.',
    ],
    high: [
      'No geral tive uma boa experiência no {place}, com alguns pontos que vale comentar.',
      'O {place} acertou na maior parte, mas ainda dá para melhorar.',
      'Gostei da visita ao {place}, mas alguns detalhes poderiam ser melhores.',
    ],
  },
};

/**
 * Sentence templates per pain point, in two phrasings so regenerating gives a
 * different draft instead of the same text.
 */
const POINT_TEMPLATES = {
  'staff-attitude': {
    en: [
      'The way the staff spoke to us was the worst part - dismissive when we asked a simple question.',
      'I did not feel welcome: the person who served us was short with us and made no effort to help.',
    ],
    pt: [
      'A forma como a equipe falou com a gente foi o pior: responderam de mau humor a uma pergunta simples.',
      'Não me senti bem recebido: quem nos atendeu foi seco e não fez esforço nenhum para ajudar.',
    ],
  },
  'service-quality': {
    en: [
      'Service was the weakest point - we had to chase someone down more than once to be attended to.',
      'Nobody seemed to be looking after our table, and simple requests had to be repeated.',
    ],
    pt: [
      'O atendimento foi o ponto mais fraco: precisamos procurar alguém mais de uma vez para sermos atendidos.',
      'Ninguém parecia estar cuidando da nossa mesa, e pedidos simples tiveram que ser repetidos.',
    ],
  },
  'wait-time': {
    en: [
      'The wait was far longer than it should have been, with no update on how long it would take.',
      'We spent a long stretch just waiting, and nobody explained the delay.',
    ],
    pt: [
      'A espera foi muito maior do que deveria, sem ninguém avisar quanto tempo ainda ia demorar.',
      'Passamos um bom tempo apenas esperando, e ninguém explicou a demora.',
    ],
  },
  'product-quality': {
    en: [
      'What we got was below standard - it clearly was not prepared or checked with care.',
      'The quality did not hold up: what arrived was not in the state it should have been.',
    ],
    pt: [
      'O que recebemos estava abaixo do esperado, sem nenhum cuidado no preparo ou na conferência.',
      'A qualidade não se sustentou: o que chegou não estava no estado que deveria.',
    ],
  },
  cleanliness: {
    en: [
      'Cleanliness was a real problem - the areas customers actually use were not in an acceptable state.',
      'Basic hygiene was missing in the parts of the place customers see and touch.',
    ],
    pt: [
      'A limpeza foi um problema real: as áreas usadas pelos clientes não estavam em estado aceitável.',
      'Faltou higiene básica justamente nas partes que o cliente vê e usa.',
    ],
  },
  'price-value': {
    en: [
      'For what was charged, the value simply is not there.',
      'The price would be fine if the experience matched it - it did not.',
    ],
    pt: [
      'Pelo que foi cobrado, o custo benefício simplesmente não fecha.',
      'O preço seria justo se a experiência acompanhasse, mas não acompanhou.',
    ],
  },
  billing: {
    en: [
      'There was a problem with the charge and sorting it out took far more effort than it should have.',
      'The billing was not handled correctly, and getting it corrected was a struggle.',
    ],
    pt: [
      'Houve problema na cobrança e resolver isso deu muito mais trabalho do que deveria.',
      'A cobrança não foi feita corretamente e conseguir o acerto foi uma novela.',
    ],
  },
  'order-accuracy': {
    en: [
      'Part of what we ordered simply did not turn up, and we only noticed once it was too late to fix.',
      'What arrived was not what we asked for, and items were missing.',
    ],
    pt: [
      'Parte do que pedimos simplesmente não veio, e só percebemos quando já era tarde para resolver.',
      'O que chegou não era o que pedimos, e ainda faltaram itens.',
    ],
  },
  delivery: {
    en: [
      'The delivery side let the whole thing down - timings were not respected and there was no useful update.',
      'Getting the order delivered was the part that went wrong, with no clear communication about it.',
    ],
    pt: [
      'A entrega derrubou toda a experiência: prazos não foram respeitados e não houve nenhuma atualização útil.',
      'A parte que deu errado foi a entrega, sem nenhuma comunicação clara sobre o atraso.',
    ],
  },
  booking: {
    en: [
      'The booking was not honoured the way it was confirmed, which threw the whole plan off.',
      'What I had reserved was not respected on arrival, and no alternative was offered.',
    ],
    pt: [
      'A reserva não foi respeitada como havia sido confirmada, o que atrapalhou todo o plano.',
      'O que eu tinha reservado não valeu na hora da chegada, e nenhuma alternativa foi oferecida.',
    ],
  },
  communication: {
    en: [
      'Trying to get an answer afterwards was the most frustrating part - messages went unanswered.',
      'There was no follow-up at all: no reply, no explanation, no apology.',
    ],
    pt: [
      'Tentar uma resposta depois foi o mais frustrante: as mensagens ficaram sem retorno.',
      'Não houve nenhum retorno: sem resposta, sem explicação e sem um pedido de desculpas.',
    ],
  },
  facilities: {
    en: [
      'The space itself needs attention - things that should simply work were broken or missing.',
      'The facilities were not properly maintained, which made the visit uncomfortable.',
    ],
    pt: [
      'O espaço precisa de atenção: coisas que deveriam simplesmente funcionar estavam quebradas ou faltando.',
      'A estrutura não estava bem conservada, o que deixou a visita desconfortável.',
    ],
  },
  'noise-crowding': {
    en: [
      'It was so loud and crowded that having a normal conversation was not realistic.',
      'The noise level and the crowding made it hard to actually enjoy being there.',
    ],
    pt: [
      'Estava tão barulhento e cheio que manter uma conversa normal era impossível.',
      'O barulho e a lotação tornaram difícil aproveitar o lugar.',
    ],
  },
  'access-parking': {
    en: [
      'Getting there and finding somewhere to park was harder than it needed to be.',
      'Access was a hassle - worth knowing before you plan the trip.',
    ],
    pt: [
      'Chegar até lá e encontrar onde estacionar foi mais difícil do que precisava ser.',
      'O acesso deu trabalho, vale saber antes de planejar a ida.',
    ],
  },
};

const PRAISE_TEMPLATES = {
  en: [
    'To be fair, {praise} deserves credit.',
    'On the positive side, {praise} genuinely stood out.',
  ],
  pt: [
    'Para ser justo, {praise} merece o crédito.',
    'Do lado positivo, {praise} realmente se destacou.',
  ],
};

const CLOSINGS = {
  en: {
    negative: [
      'I will not be going back, and I would think twice before recommending it.',
      'Based on this visit I cannot recommend it, which is a shame because the idea is good.',
    ],
    neutral: [
      'I might give it another chance if these things are sorted out.',
      'Fixable problems, but they need to be fixed before I would return.',
    ],
    positive: [
      'I would still go back, and with these details sorted it would be an easy recommendation.',
      'Worth a visit overall - just be aware of the points above.',
    ],
  },
  pt: {
    negative: [
      'Não pretendo voltar e pensaria duas vezes antes de recomendar.',
      'Com base nessa visita não dá para recomendar, o que é uma pena porque a proposta é boa.',
    ],
    neutral: [
      'Posso dar outra chance se esses pontos forem resolvidos.',
      'São problemas resolvíveis, mas precisam ser resolvidos antes de eu voltar.',
    ],
    positive: [
      'Ainda assim eu voltaria, e com esses detalhes ajustados a recomendação seria fácil.',
      'No geral vale a visita, só fique atento aos pontos acima.',
    ],
  },
};

/** The constructive tone opens the body paragraph with a softening lead-in. */
const CONSTRUCTIVE_PREFIX = {
  en: 'It is worth saying plainly, as feedback rather than a complaint: ',
  pt: 'Vale dizer de forma direta, como feedback e não como reclamação: ',
};

const LENGTH_LIMITS = { short: 2, medium: 4, detailed: 8 };

const DISCLOSURE = {
  en: 'This is a draft only. Publish it as your review only if it reflects your own first-hand experience - Google removes reviews that do not.',
  pt: 'Isto é apenas um rascunho. Publique como sua avaliação apenas se refletir a sua própria experiência - o Google remove avaliações que não refletem.',
};

function pick(list, variant) {
  if (!Array.isArray(list) || list.length === 0) return '';
  return list[Math.abs(variant) % list.length];
}

function openingBucket(rating) {
  if (rating <= 2) return 'low';
  if (rating === 3) return 'mid';
  return 'high';
}

function closingBucket(rating) {
  if (rating <= 2) return 'negative';
  if (rating === 3) return 'neutral';
  return 'positive';
}

function sentenceFor(point, language, variant) {
  const templates = POINT_TEMPLATES[point.id]?.[language];
  if (templates) return pick(templates, variant);
  const label = String(point.label ?? point.id ?? '').toLowerCase();
  return language === 'pt'
    ? `Também houve problema com ${label}.`
    : `There was also a problem with ${label}.`;
}

/** Trim and make sure a writer-supplied fragment ends as a sentence. */
function tidy(text) {
  const trimmed = String(text).trim();
  if (!trimmed) return '';
  return /[.!?]$/.test(trimmed) ? trimmed : `${trimmed}.`;
}

function lowercaseFirst(text) {
  return text ? text.charAt(0).toLowerCase() + text.slice(1) : text;
}

/**
 * Build a review draft.
 *
 * @param {object} input
 * @param {string} input.placeName
 * @param {number} input.rating           1-5, defaults to 1
 * @param {Array<{id:string,label?:string,note?:string}>} input.points  selected pain points
 * @param {string[]} [input.praise]       things worth crediting
 * @param {'direct'|'balanced'|'constructive'} [input.tone]
 * @param {'short'|'medium'|'detailed'} [input.length]
 * @param {'en'|'pt'} [input.language]
 * @param {string} [input.ownExperience]  the writer's own words about the visit
 * @param {boolean|null} [input.recommend]
 * @param {number} [input.variant]        bump to get different phrasing
 */
export function composeReview(input = {}) {
  const language = input.language === 'pt' ? 'pt' : 'en';
  const tone = ['direct', 'balanced', 'constructive'].includes(input.tone)
    ? input.tone
    : 'balanced';
  const lengthKey = LENGTH_LIMITS[input.length] ? input.length : 'medium';
  const rating = Math.min(5, Math.max(1, Math.round(Number(input.rating) || 1)));
  const variant = Number.isFinite(Number(input.variant)) ? Number(input.variant) : 0;
  const placeName =
    (input.placeName ?? '').trim() || (language === 'pt' ? 'este lugar' : 'this place');

  const points = (Array.isArray(input.points) ? input.points : [])
    .filter((p) => p && (p.id || p.label))
    .slice(0, LENGTH_LIMITS[lengthKey]);

  const praise = (Array.isArray(input.praise) ? input.praise : [])
    .map((p) => String(p).trim())
    .filter(Boolean);

  const paragraphs = [];

  // 1. Opening, anchored on the rating the writer chose.
  paragraphs.push(pick(OPENINGS[language][openingBucket(rating)], variant).replace('{place}', placeName));

  // 2. The writer's own account comes before the generated points, so the draft
  //    is led by what actually happened to them.
  const ownExperience = tidy(input.ownExperience ?? '');
  if (ownExperience) paragraphs.push(ownExperience);

  // 3. One sentence per selected pain point, plus the writer's note if given.
  const body = points.map((point, index) => {
    const sentence = sentenceFor(point, language, variant + index);
    const note = tidy(point.note ?? '');
    return note ? `${sentence} ${note}` : sentence;
  });

  if (body.length > 0) {
    const useConstructivePrefix = tone === 'constructive' && rating <= 3;
    const text = body.join(' ');
    paragraphs.push(
      useConstructivePrefix ? CONSTRUCTIVE_PREFIX[language] + lowercaseFirst(text) : text,
    );
  }

  // 4. Balance, when the writer flagged something worth crediting.
  if (praise.length > 0 && (tone !== 'direct' || rating >= 3)) {
    const list = praise.join(language === 'pt' ? ' e ' : ' and ');
    paragraphs.push(pick(PRAISE_TEMPLATES[language], variant).replace('{praise}', list));
  }

  // 5. Closing / recommendation. A short draft with several issues already
  //    makes the point, so the closing line is dropped there.
  const closing =
    input.recommend === true
      ? pick(CLOSINGS[language].positive, variant)
      : input.recommend === false
        ? pick(CLOSINGS[language].negative, variant)
        : pick(CLOSINGS[language][closingBucket(rating)], variant);
  if (lengthKey !== 'short' || points.length <= 1) paragraphs.push(closing);

  const draft = paragraphs.filter(Boolean).join('\n\n');

  return {
    draft,
    rating,
    language,
    tone,
    length: lengthKey,
    variant,
    wordCount: draft.split(/\s+/).filter(Boolean).length,
    charCount: draft.length,
    covered: points.map((p) => p.label ?? p.id),
    disclosure: DISCLOSURE[language],
  };
}
