// BotArena screens: Arena live duel, Replay from seed, Leaderboard, Version comparison, Developer.
import { runDuel } from './engine.js';
import { referenceBots, taktikBot, taktikV1Bot, botById, BOT_INTERFACE } from './bots.js';
import { runRoundRobinLeaderboard, compareBotVersions } from './league.js';
import { exportDuelLogJson, importDuelLogJson, verifyReplayHash, downloadDuelLog } from './logio.js';

const params = new URLSearchParams(location.search);
const state = {
  tab: params.get('shot') || 'arena',
  botA: params.get('a') || 'marge', botB: params.get('b') || 'taktik', seed: params.get('seed') || '53',
  step: Number(params.get('step') ?? 15), playing: false, timer: null, imported: null,
};
let log = runDuel(botById(state.botA), botById(state.botB), state.seed);
const app = document.getElementById('app');
const strip = document.getElementById('seedstrip');
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

function rebuild() { log = runDuel(botById(state.botA), botById(state.botB), state.seed); state.step = Math.min(state.step, 59); }
function botCard(event, seat, cls) {
  const bid = event.bids[seat];
  const bot = botById(event.botIds[seat]);
  const won = event.winnerSeat === seat;
  const bidText = bid.bid === null ? 'PASS' : bid.bid;
  const sub = won ? '★ WINS ORDER · +' + event.profit + ' PROFIT' : bid.valid ? 'valid bid — beaten' : esc(bid.reason);
  return `<section class="bot ${cls} ${won ? 'winner' : ''}">
    <div class="seat">SEAT ${seat + 1}${seat === 0 ? ' · TIE PRIORITY' : ''}</div>
    <div class="bname">${esc(event.names[seat])}</div>
    <div class="blurb">${esc(bot.blurb)}</div>
    <div class="score">${event.scoreAfter[seat]} <small>POINTS THIS LEG</small></div>
    <div class="capbar"><div class="capfill" style="width:${(event.capacityAfter[seat] / 24) * 100}%"></div></div>
    <div class="captext">CAPACITY LEFT ${event.capacityAfter[seat]} / 24</div>
    <div class="bid"><div class="lbl">✉ SEALED BID REVEALED</div><div class="val">${bidText}</div><div class="sub">${sub}</div></div>
  </section>`;
}
function duelView(mode) {
  const event = log.events[state.step];
  const totals = `FINAL TOTAL ${log.botA.name} ${log.totals.a} · ${log.botB.name} ${log.totals.b} · WINNER ${log.winner.toUpperCase()}`;
  return `<div class="duel">
    ${botCard(event, 0, 'a')}
    <section class="ticket">
      <div class="leg">${mode === 'replay' ? '⟲ REPLAY' : '● LIVE DUEL'} · LEG ${event.leg} OF 2 ${event.leg === 2 ? '(SEATS SWAPPED)' : ''}</div>
      <div class="ord">ORDER ${event.orderIndex} / 30</div>
      <div class="blocks">${'■'.repeat(event.size)}${'□'.repeat(5 - event.size)}</div>
      <div class="nums"><span>SIZE<b>${event.size}</b></span><span>CEILING<b>${event.ceiling}</b></span><span>COST 3×${event.size}<b>${event.cost}</b></span></div>
      <div class="rule">LOWEST VALID BID WINS · TIE → SEAT 1</div>
    </section>
    ${botCard(event, 1, 'b')}
  </div>
  <div class="why">${esc(event.why)}</div>
  <div class="progress"><div style="width:${((state.step + 1) / 60) * 100}%"></div></div>
  <div class="controls">
    <select id="botA">${referenceBots.map((b) => `<option value="${b.id}" ${b.id === state.botA ? 'selected' : ''}>${b.name}</option>`).join('')}</select>
    <b>vs</b>
    <select id="botB">${referenceBots.map((b) => `<option value="${b.id}" ${b.id === state.botB ? 'selected' : ''}>${b.name}</option>`).join('')}</select>
    <label>Seed <input id="seed" value="${esc(state.seed)}"></label>
    <button id="back">◀ Step</button><button id="play">${state.playing ? '❚❚ Pause' : '▶ Play'}</button><button id="fwd">Step ▶</button>
    <span>${totals}</span>
  </div>`;
}
function leagueView() {
  const seeds = ['11', '42', '77'];
  const rows = runRoundRobinLeaderboard(referenceBots, seeds);
  return `<h1 class="big">🏆 LEADERBOARD — <b>every bot vs every bot</b></h1>
  <div class="sub">Round-robin: 6 bots · each pair on seeds ${seeds.join(', ')} · every duel = 30 orders × 2 legs with seats swapped · 3 pts win / 1 draw</div>
  <table><tr><th>#</th><th>BOT</th><th>W</th><th>D</th><th>L</th><th>LEAGUE POINTS</th><th>AVG SCORE / DUEL</th></tr>
  ${rows.map((r, i) => `<tr class="${i === 0 ? 'first' : ''}"><td>${i + 1}</td><td>${esc(r.name)}</td><td>${r.w}</td><td>${r.d}</td><td>${r.l}</td><td>${r.points}</td><td>${r.avgScore.toFixed(1)}</td></tr>`).join('')}
  </table>`;
}
function compareView() {
  const opponents = [botById('sprint'), botById('marge'), botById('konter')];
  const seeds = ['11', '42', '77', '101', '202'];
  const cmp = compareBotVersions(taktikV1Bot, taktikBot, opponents, seeds);
  const shown = cmp.changedOrders.slice(0, 4);
  return `<h1 class="big">VERSION COMPARISON — <b>same opponents, same seeds</b></h1>
  <div class="versus">
    <div class="vcard x"><div class="n">Taktik v1 (flat cost+3)</div><div class="t">${cmp.totalX}</div><div>total points · 15 duels</div></div>
    <div class="diff">v2 − v1<b>${cmp.totalDiff >= 0 ? '+' : ''}${cmp.totalDiff}</b><span>${cmp.changedOrders.length} orders changed</span></div>
    <div class="vcard y"><div class="n">Taktik v2 (adaptive)</div><div class="t">${cmp.totalY}</div><div>total points · 15 duels</div></div>
  </div>
  <table><tr><th>OPPONENT (seeds ${seeds.join(', ')})</th><th>v1 SCORE</th><th>v2 SCORE</th><th>DIFF</th><th>DUELS WON v1 → v2</th></tr>
  ${cmp.rows.map((r) => `<tr><td>${esc(r.opponent)}</td><td>${r.xScore}</td><td>${r.yScore}</td><td>${r.diff >= 0 ? '+' : ''}${r.diff}</td><td>${r.xWins} → ${r.yWins} of ${r.duels}</td></tr>`).join('')}
  </table>
  <div class="sub" style="margin-top:6px">Orders where the result changed (first ${shown.length} of ${cmp.changedOrders.length}):</div>
  <div class="chips">${shown.map((c) => `<span class="chip">seed ${c.seed} · vs ${esc(c.opponent)} · leg ${c.leg} order ${c.orderIndex}: ${c.before} → <b>${c.after}</b></span>`).join('')}</div>`;
}
function developerView() {
  const check = verifyReplayHash(log);
  return `<h1 class="big">DEVELOPER — <b>write a bot, export the log</b></h1>
  <div class="devgrid">
    <pre>// A bot is a plain JavaScript object:
export const myBot = {
  id: 'my-bot', name: 'MyBot',
  // ${BOT_INTERFACE}
  bid(state) {
    if (state.myCapacity &lt; state.size) return null; // pass
    return state.cost + 2; // sealed bid, must beat cost
  }
};
// Add it to referenceBots in src/bots.js — done.
// Same seed + same bots = identical duel log, always.</pre>
    <div>
      <div class="sub">Duel log JSON — seed ${esc(log.seed)} · hash ${log.hash} · <span class="verify">${check.ok ? '✓ HASH VERIFIED BY REPLAY' : '✗ HASH MISMATCH'}</span></div>
      <textarea id="logjson">${esc(exportDuelLogJson(log).slice(0, 900))}…</textarea>
      <div class="controls" style="justify-content:flex-start">
        <button id="export">⬇ Export full log JSON</button>
        <button id="import">⬆ Import + verify</button>
        <span id="importmsg"></span>
      </div>
    </div>
  </div>`;
}
const TABS = [['arena', '● Arena'], ['replay', '⟲ Replay'], ['league', '🏆 Leaderboard'], ['compare', '⇄ Versions'], ['developer', '{ } Developer']];
function render() {
  document.getElementById('tabs').innerHTML = TABS.map(([id, label]) =>
    `<button data-tab="${id}" class="${state.tab === id ? 'on' : ''}">${label}</button>`).join('');
  const view = state.tab === 'league' ? leagueView()
    : state.tab === 'compare' ? compareView()
    : state.tab === 'developer' ? developerView()
    : duelView(state.tab);
  app.innerHTML = `<div class="screen on">${view}</div>`;
  strip.textContent = `SEED ${log.seed} · HASH ${log.hash}`;
  document.querySelectorAll('[data-tab]').forEach((b) => b.onclick = () => { state.tab = b.dataset.tab; stopPlay(); render(); });
  const on = (id, fn) => { const el = document.getElementById(id); if (el) el.onclick = fn; };
  on('fwd', () => { state.step = Math.min(59, state.step + 1); render(); });
  on('back', () => { state.step = Math.max(0, state.step - 1); render(); });
  on('play', () => state.playing ? (stopPlay(), render()) : startPlay());
  on('export', () => downloadDuelLog(log));
  on('import', () => {
    try {
      const imported = importDuelLogJson(document.getElementById('logjson').value);
      const check = verifyReplayHash(imported);
      document.getElementById('importmsg').textContent = check.ok ? '✓ imported, hash verified' : '✗ hash mismatch';
      if (check.ok) { log = imported; state.step = 0; strip.textContent = `SEED ${log.seed} · HASH ${log.hash}`; }
    } catch (e) { document.getElementById('importmsg').textContent = '✗ ' + e.message; }
  });
  const selA = document.getElementById('botA'), selB = document.getElementById('botB'), seedEl = document.getElementById('seed');
  if (selA) selA.onchange = () => { state.botA = selA.value; state.step = 0; rebuild(); render(); };
  if (selB) selB.onchange = () => { state.botB = selB.value; state.step = 0; rebuild(); render(); };
  if (seedEl) seedEl.onchange = () => { state.seed = seedEl.value || '42'; state.step = 0; rebuild(); render(); };
}
function startPlay() {
  state.playing = true;
  state.timer = setInterval(() => {
    if (state.step >= 59) { stopPlay(); } else state.step++;
    render();
  }, 800);
  render();
}
function stopPlay() { state.playing = false; if (state.timer) clearInterval(state.timer); state.timer = null; }
if (state.tab === 'replay' && !params.get('step')) state.step = 45;
render();
