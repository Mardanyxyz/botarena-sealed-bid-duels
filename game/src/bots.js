// Bot interface: a bot is { id, name, blurb, bid(visibleState) -> integer bid | null to pass }.
// visibleState = { seed, leg, orderIndex, ordersLeft, size, ceiling, cost, myCapacity, myScore, seat }
import { makeRng } from './engine.js';
export const BOT_INTERFACE = 'bid({seed,leg,orderIndex,ordersLeft,size,ceiling,cost,myCapacity,myScore,seat}) -> integer | null';
function clampBid(state, wanted) {
  if (state.myCapacity < state.size) return null;
  const bid = Math.min(state.ceiling, Math.max(state.cost + 1, Math.round(wanted)));
  return bid > state.cost && bid <= state.ceiling ? bid : null;
}
export const sprintBot = { id: 'sprint', name: 'Sprint', blurb: 'Bids cost+1: wins volume, thin profit.', bid: (s) => clampBid(s, s.cost + 1) };
export const margeBot = { id: 'marge', name: 'Marge', blurb: 'Bids near the ceiling: few wins, fat margin.', bid: (s) => clampBid(s, s.cost + Math.max(2, (s.ceiling - s.cost) * 0.72)) };
export const taktikV1Bot = { id: 'taktik-v1', name: 'Taktik v1', blurb: 'Flat cost+3 on every order it can carry.', bid: (s) => clampBid(s, s.cost + 3) };
export const taktikBot = {
  id: 'taktik', name: 'Taktik v2', blurb: 'Adapts: guards scarce capacity, attacks late.',
  bid(s) {
    if (s.myCapacity < s.size) return null;
    const capacityPerOrder = s.myCapacity / Math.max(1, s.ordersLeft);
    const headroom = s.ceiling - s.cost;
    if (headroom <= 0) return null;
    if (capacityPerOrder < 0.55 && headroom < 5) return null;
    const urgency = s.ordersLeft <= 6 && s.myCapacity >= s.size * 2 ? 1 : capacityPerOrder > 1.1 ? 2 : 4;
    return clampBid(s, s.cost + Math.min(headroom, urgency));
  },
};
export const zufallBot = {
  id: 'zufall-fix', name: 'Zufall-fix', blurb: 'Seeded pseudo-random bid: same seed, same bids.',
  bid(s) {
    if (s.myCapacity < s.size || s.ceiling <= s.cost) return null;
    const rng = makeRng('zufall:' + s.seed + ':' + s.leg + ':' + s.orderIndex + ':' + s.seat);
    return s.cost + 1 + Math.floor(rng() * (s.ceiling - s.cost));
  },
};
export const sparsamBot = {
  id: 'sparsam', name: 'Sparsam', blurb: 'Only bids when the prize is worth the capacity.',
  bid(s) { return s.ceiling - s.cost >= 6 ? clampBid(s, s.cost + 3) : null; },
};
export const konterBot = {
  id: 'konter', name: 'Konter', blurb: 'Patient early, ruthless when orders run out.',
  bid(s) { return clampBid(s, s.cost + (s.ordersLeft <= 8 ? 1 : 3)); },
};
export const referenceBots = [sprintBot, margeBot, taktikBot, zufallBot, sparsamBot, konterBot];
export const allBots = [...referenceBots, taktikV1Bot];
export function botById(id) { return allBots.find((b) => b.id === id) || sprintBot; }
