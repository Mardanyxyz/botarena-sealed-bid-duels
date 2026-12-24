// Round-robin leaderboard and same-seed version comparison, both driven by runDuel.
import { runDuel } from './engine.js';
export function runRoundRobinLeaderboard(bots, seeds) {
  const table = new Map(bots.map((b) => [b.id, { id: b.id, name: b.name, w: 0, d: 0, l: 0, points: 0, scoreSum: 0, duels: 0 }]));
  for (let i = 0; i < bots.length; i++) for (let j = i + 1; j < bots.length; j++) {
    for (const seed of seeds) {
      const log = runDuel(bots[i], bots[j], seed);
      const A = table.get(bots[i].id), B = table.get(bots[j].id);
      A.duels++; B.duels++; A.scoreSum += log.totals.a; B.scoreSum += log.totals.b;
      if (log.totals.a === log.totals.b) { A.d++; B.d++; A.points++; B.points++; }
      else if (log.totals.a > log.totals.b) { A.w++; B.l++; A.points += 3; }
      else { B.w++; A.l++; B.points += 3; }
    }
  }
  return [...table.values()]
    .map((r) => ({ ...r, avgScore: r.scoreSum / r.duels }))
    .sort((x, y) => y.points - x.points || y.avgScore - x.avgScore);
}
export function compareBotVersions(versionX, versionY, opponents, seeds) {
  const rows = [], changedOrders = [];
  let totalX = 0, totalY = 0;
  for (const opp of opponents) {
    let xScore = 0, yScore = 0, xWins = 0, yWins = 0;
    for (const seed of seeds) {
      const logX = runDuel(versionX, opp, seed);
      const logY = runDuel(versionY, opp, seed);
      xScore += logX.totals.a; yScore += logY.totals.a;
      if (logX.totals.a > logX.totals.b) xWins++;
      if (logY.totals.a > logY.totals.b) yWins++;
      for (let k = 0; k < 60; k++) {
        const ex = logX.events[k], ey = logY.events[k];
        const xWon = ex.winnerId === versionX.id, yWon = ey.winnerId === versionY.id;
        if (xWon !== yWon || (xWon && ex.profit !== ey.profit)) {
          changedOrders.push({
            opponent: opp.name, seed, leg: ey.leg, orderIndex: ey.orderIndex,
            before: xWon ? 'won +' + ex.profit : 'lost', after: yWon ? 'won +' + ey.profit : 'lost',
          });
        }
      }
    }
    totalX += xScore; totalY += yScore;
    rows.push({ opponent: opp.name, xScore, yScore, diff: yScore - xScore, xWins, yWins, duels: seeds.length });
  }
  return { rows, changedOrders, totalX, totalY, totalDiff: totalY - totalX };
}
