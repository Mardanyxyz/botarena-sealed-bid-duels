// BotArena duel engine: 30 sealed-bid delivery orders, played twice with seats swapped.
export const ORDERS_PER_DUEL = 30;
export const START_CAPACITY = 24;
export const COST_PER_UNIT = 3;
export function seedToInt(seed) { let h = 2166136261; const s = String(seed); for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
export function makeRng(seed) { let a = seedToInt(seed); return function nextRandom() { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
export function makeOrders(seed) {
  const rng = makeRng('orders:' + seed);
  const orders = [];
  for (let i = 0; i < ORDERS_PER_DUEL; i++) {
    const size = 1 + Math.floor(rng() * 5);
    const ceiling = 8 + Math.floor(rng() * 21);
    orders.push({ index: i + 1, size, ceiling, cost: COST_PER_UNIT * size });
  }
  return orders;
}
export function validateBid(bid, order, capacityLeft) {
  if (bid === null || bid === undefined) return { valid: false, reason: 'pass' };
  if (!Number.isInteger(bid)) return { valid: false, reason: 'not a whole number' };
  if (capacityLeft < order.size) return { valid: false, reason: 'not enough capacity' };
  if (bid <= order.cost) return { valid: false, reason: 'bid not above cost ' + order.cost };
  if (bid > order.ceiling) return { valid: false, reason: 'bid above ceiling ' + order.ceiling };
  return { valid: true, reason: 'valid' };
}
export function explainOrder(event) {
  const [a, b] = event.bids;
  if (!a.valid && !b.valid) return 'No valid bid — order goes to nobody.';
  if (a.valid && !b.valid) return event.names[0] + ' wins: only valid bid (' + b.reason + ').';
  if (!a.valid && b.valid) return event.names[1] + ' wins: only valid bid (' + a.reason + ').';
  if (a.bid === b.bid) return 'Equal bids ' + a.bid + ' — fixed seat priority: seat 1 (' + event.names[0] + ') wins.';
  const w = a.bid < b.bid ? 0 : 1;
  return event.names[w] + ' wins: lowest valid bid ' + event.bids[w].bid + ' beats ' + event.bids[1 - w].bid + '.';
}
function playLeg(orders, seatBots, leg, seed) {
  const capacity = [START_CAPACITY, START_CAPACITY];
  const score = [0, 0];
  const events = [];
  for (const order of orders) {
    const bids = seatBots.map((bot, seat) => {
      const visibleState = {
        seed: String(seed), leg, orderIndex: order.index, ordersLeft: ORDERS_PER_DUEL - order.index + 1,
        size: order.size, ceiling: order.ceiling, cost: order.cost,
        myCapacity: capacity[seat], myScore: score[seat], seat,
      };
      let bid = null;
      try { bid = bot.bid(visibleState); } catch { bid = null; }
      const verdict = validateBid(bid, order, capacity[seat]);
      return { botId: bot.id, name: bot.name, bid: bid === undefined ? null : bid, valid: verdict.valid, reason: verdict.reason };
    });
    let winnerSeat = -1;
    if (bids[0].valid && bids[1].valid) winnerSeat = bids[0].bid <= bids[1].bid ? 0 : 1;
    else if (bids[0].valid) winnerSeat = 0;
    else if (bids[1].valid) winnerSeat = 1;
    let profit = 0;
    if (winnerSeat >= 0) {
      profit = bids[winnerSeat].bid - order.cost;
      capacity[winnerSeat] -= order.size;
      score[winnerSeat] += profit;
    }
    const event = {
      leg, orderIndex: order.index, size: order.size, ceiling: order.ceiling, cost: order.cost,
      names: seatBots.map((b) => b.name), botIds: seatBots.map((b) => b.id), bids,
      winnerSeat, winnerId: winnerSeat >= 0 ? seatBots[winnerSeat].id : null,
      winnerName: winnerSeat >= 0 ? seatBots[winnerSeat].name : 'Nobody', profit,
      capacityAfter: [...capacity], scoreAfter: [...score],
    };
    event.why = explainOrder(event);
    events.push(event);
  }
  return { events, score, capacity };
}
export function runDuel(botA, botB, seed) {
  const orders = makeOrders(seed);
  const leg1 = playLeg(orders, [botA, botB], 1, seed);
  const leg2 = playLeg(orders, [botB, botA], 2, seed);
  const totalA = leg1.score[0] + leg2.score[1];
  const totalB = leg1.score[1] + leg2.score[0];
  const log = {
    game: 'BotArena', version: 2, seed: String(seed),
    botA: { id: botA.id, name: botA.name }, botB: { id: botB.id, name: botB.name },
    seatPriority: 'seat 1 wins equal bids; leg 2 swaps seats',
    orders, events: [...leg1.events, ...leg2.events],
    legScores: [{ a: leg1.score[0], b: leg1.score[1] }, { a: leg2.score[1], b: leg2.score[0] }],
    totals: { a: totalA, b: totalB },
    winner: totalA === totalB ? 'draw' : totalA > totalB ? botA.name : botB.name,
  };
  log.hash = duelLogHash(log);
  return log;
}
export function duelLogHash(log) {
  const canonical = JSON.stringify([log.seed, log.botA.id, log.botB.id, log.orders,
    log.events.map((e) => [e.leg, e.orderIndex, e.bids.map((x) => x.bid), e.winnerId, e.profit, e.capacityAfter, e.scoreAfter]),
    log.totals]);
  let h1 = 2166136261, h2 = 42424242;
  for (let i = 0; i < canonical.length; i++) {
    h1 = Math.imul(h1 ^ canonical.charCodeAt(i), 16777619);
    h2 = Math.imul(h2 ^ canonical.charCodeAt(i), 1597334677);
  }
  return ((h1 >>> 0).toString(16).padStart(8, '0') + (h2 >>> 0).toString(16).padStart(8, '0')).slice(0, 12);
}
export function verifyDuelLog(log, botById) {
  const rerun = runDuel(botById(log.botA.id), botById(log.botB.id), log.seed);
  return { ok: rerun.hash === log.hash, expected: log.hash, recomputed: rerun.hash, rerun };
}
