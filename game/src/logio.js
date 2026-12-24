// Duel-log JSON export / import and replay verification for developers.
import { verifyDuelLog } from './engine.js';
import { botById } from './bots.js';
export function exportDuelLogJson(log) { return JSON.stringify(log, null, 2); }
export function importDuelLogJson(text) {
  const log = JSON.parse(text);
  if (log.game !== 'BotArena' || !Array.isArray(log.events) || log.events.length !== 60) {
    throw new Error('Not a BotArena duel log: expected 60 events (30 orders x 2 seat-swapped legs).');
  }
  return log;
}
export function verifyReplayHash(log) { return verifyDuelLog(log, botById); }
export function downloadDuelLog(log) {
  const blob = new Blob([exportDuelLogJson(log)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'botarena-seed-' + log.seed + '-' + log.hash + '.json';
  a.click();
  URL.revokeObjectURL(a.href);
}
