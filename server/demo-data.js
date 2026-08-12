/**
 * Offline sample data.
 *
 * Used when GOOGLE_MAPS_API_KEY is not configured, or when the caller asks for
 * the demo source explicitly. It exists so the whole app (search -> analysis ->
 * composer) can be run and tested without any credentials. The reviews are
 * invented, not scraped from Google.
 */

const demoPlaces = [
  {
    id: 'demo-cafe-aurora',
    name: 'Cafe Aurora',
    address: '128 Rua das Flores, Sao Paulo, SP',
    rating: 3.1,
    userRatingCount: 412,
    reviews: [
      { author: 'Marina L.', rating: 1, relativeTime: '2 weeks ago', text: 'Waited 45 minutes for a coffee and a toast. When it finally arrived the toast was cold and burnt. The waiter was rude when I asked about the delay and never apologised.' },
      { author: 'Tiago R.', rating: 1, relativeTime: '3 weeks ago', text: 'Atendimento pessimo. A garconete foi grosseira e ainda esquecemos de ser atendidos por quase meia hora. A comida veio fria e o preco e muito caro para o que entregam.' },
      { author: 'Helen K.', rating: 2, relativeTime: 'a month ago', text: 'The place looks nice but the bathroom was dirty and there was no toilet paper. Tables were sticky. Service was slow, we had to ask three times for water.' },
      { author: 'Bruno S.', rating: 1, relativeTime: 'a month ago', text: 'Fui cobrado duas vezes no cartao e ate hoje sem estorno. Ninguem atende o telefone e nao responderam meu email. Absurdo.' },
      { author: 'Priya M.', rating: 2, relativeTime: 'a month ago', text: 'Overpriced for what it is. My latte was lukewarm and the cake was stale. Not worth the price, honestly.' },
      { author: 'Carlos A.', rating: 1, relativeTime: '2 months ago', text: 'Encontrei um cabelo na comida. Falei com o gerente e ele foi arrogante, disse que nao era possivel. Falta de higiene total, nunca mais volto.' },
      { author: 'Sam D.', rating: 2, relativeTime: '2 months ago', text: 'Ordered a flat white and a sandwich, they forgot the sandwich completely. Wrong order twice in the same visit. Staff seemed understaffed and untrained.' },
      { author: 'Juliana P.', rating: 1, relativeTime: '2 months ago', text: 'Demora absurda. Esperei uma hora pelo pedido e quando chegou veio faltando metade. O atendimento e horrivel e o lugar estava sujo.' },
      { author: 'Nate W.', rating: 2, relativeTime: '3 months ago', text: 'Music was too loud and the place was packed, no space to sit. The wait was long and the barista had a bad attitude about it.' },
      { author: 'Fernanda C.', rating: 1, relativeTime: '3 months ago', text: 'Reservei uma mesa para seis pessoas e quando chegamos perderam a reserva. Sem explicacao, sem pedido de desculpa. Muito caro para esse nivel de servico.' },
      { author: 'Oliver T.', rating: 3, relativeTime: '3 months ago', text: 'Decent coffee, average everything else. Nothing memorable but nothing terrible either.' },
      { author: 'Ana B.', rating: 3, relativeTime: '4 months ago', text: 'O cafe e bom, mas o lugar e apertado e um pouco barulhento. Da para ir.' },
      { author: 'Greg H.', rating: 4, relativeTime: '4 months ago', text: 'Great atmosphere and the espresso is genuinely good. Staff were friendly on my visit and it was quick.' },
      { author: 'Larissa F.', rating: 5, relativeTime: '5 months ago', text: 'Ambiente aconchegante, atendimento otimo e o bolo de cenoura estava delicioso. Preco justo.' },
      { author: 'Mei C.', rating: 5, relativeTime: '5 months ago', text: 'Lovely spot. Fresh pastries, fast service, and the staff were welcoming. Worth every cent.' },
      { author: 'Rui G.', rating: 4, relativeTime: '6 months ago', text: 'Bom custo beneficio, comida saborosa e ambiente agradavel. So o estacionamento que e dificil.' },
      { author: 'Dana P.', rating: 5, relativeTime: '7 months ago', text: 'Best cappuccino in the neighbourhood. Clean, comfortable and the team is attentive.' },
      { author: 'Vitor N.', rating: 2, relativeTime: '7 months ago', text: 'Sem estacionamento por perto e o ar condicionado estava quebrado, muito quente la dentro. Esperamos bastante para pagar a conta.' },
    ],
  },
  {
    id: 'demo-vertex-electronics',
    name: 'Vertex Electronics Store',
    address: '90 Main Street, Manchester, UK',
    rating: 2.8,
    userRatingCount: 233,
    reviews: [
      { author: 'James O.', rating: 1, relativeTime: '1 week ago', text: 'Bought a laptop that stopped working after nine days. They refused to refund and kept sending me to the manufacturer. No response to my emails at all.' },
      { author: 'Aisha B.', rating: 1, relativeTime: '2 weeks ago', text: 'Delivery never arrived. Tracking said delivered but no package. Nobody answers the phone and the staff in store were dismissive and unhelpful.' },
      { author: 'Peter H.', rating: 2, relativeTime: '3 weeks ago', text: 'The item I received was defective and clearly poor quality. Took three weeks to get a refund and only after I complained publicly.' },
      { author: 'Sofia R.', rating: 1, relativeTime: 'a month ago', text: 'Overcharged on my card and the receipt was wrong. Staff attitude was terrible, the manager argued with me instead of fixing the billing.' },
      { author: 'Liam K.', rating: 2, relativeTime: 'a month ago', text: 'Waited 40 minutes at the counter with only two people ahead of me. Understaffed and very slow. Prices are higher than online too.' },
      { author: 'Nina V.', rating: 1, relativeTime: '2 months ago', text: 'Wrong item shipped, missing the charger, and the box was damaged. Customer service never replied. Waste of money.' },
      { author: 'Tom E.', rating: 2, relativeTime: '2 months ago', text: 'Store is run down, poor lighting, half the display units are out of order. The staff were polite but clearly untrained on the products.' },
      { author: 'Grace M.', rating: 1, relativeTime: '3 months ago', text: 'Booked a repair appointment, they cancelled it twice without telling me. No apology, no explanation. Never again.' },
      { author: 'Hugo D.', rating: 3, relativeTime: '3 months ago', text: 'Prices are okay and they had the cable I needed in stock. Nothing special.' },
      { author: 'Iris L.', rating: 4, relativeTime: '5 months ago', text: 'The guy who helped me was genuinely knowledgeable and the price was fair. Quick in and out.' },
      { author: 'Mark T.', rating: 5, relativeTime: '6 months ago', text: 'Great value and helpful staff. They price matched without any fuss and served me right away.' },
      { author: 'Elena F.', rating: 4, relativeTime: '8 months ago', text: 'Good selection, clean store and a fast checkout. Would come back.' },
    ],
  },
];

export function listDemoPlaces() {
  return demoPlaces.map(({ reviews, ...place }) => ({
    ...place,
    reviewCount: reviews.length,
  }));
}

export function searchDemoPlaces(query = '') {
  const q = query.trim().toLowerCase();
  const all = listDemoPlaces();
  if (!q) return all;
  return all.filter(
    (p) => p.name.toLowerCase().includes(q) || p.address.toLowerCase().includes(q),
  );
}

export function getDemoPlace(id) {
  const place = demoPlaces.find((p) => p.id === id);
  if (!place) return null;
  const { reviews, ...rest } = place;
  return {
    place: { ...rest, reviewCount: reviews.length },
    reviews: reviews.map((review, index) => ({
      id: `${place.id}-r${index + 1}`,
      ...review,
      publishedAt: null,
    })),
  };
}
