import { KNOWN_LEVEL, SCAN, STEADY_RUN } from '../conf.js';
import { unitsForScript, unitById } from '../data/kana.js';
import { kanaCard } from './cards.js';
import { soon } from './progress.js';
import { shuffle } from './random.js';

export const startScan = (script, rng = Math.random) => {
  const queue = unitsForScript(script).filter(u => u.group !== 'combo').map(u => u.id);
  return { queue, unitId: queue[0], order: shuffle(unitById.get(queue[0]).kana, rng), asked: [], failed: 0, results: [] };
};

export function scanCard(scan, rng = Math.random) {
  const unit = unitById.get(scan.unitId);
  const target = scan.order[scan.asked.length];
  const line = unitsForScript(unit.script).filter(u => u.group === unit.group).flatMap(u => u.kana);
  return kanaCard(scan.asked.length % 2 ? 'find' : 'read', target, line, rng);
}

export function answerScan(scan, ok, rng = Math.random) {
  const asked = [...scan.asked, { id: scan.order[scan.asked.length].id, ok }];
  const right = asked.filter(a => a.ok).length;
  const undecided = asked.length < SCAN.questions
    || (right > 0 && right < asked.length && asked.length < SCAN.questions + SCAN.tieBreak);
  if (undecided) return { ...scan, asked };

  const passed = right >= SCAN.questions;
  const failed = passed ? 0 : scan.failed + 1;
  const results = [...scan.results, { unitId: scan.unitId, passed, asked }];
  const script = unitById.get(scan.unitId).script;
  let queue = scan.queue.slice(1);
  let streak = failed;
  if (failed >= SCAN.maxFailedUnits) queue = queue.filter(id => unitById.get(id).script !== script);
  if (queue.length && unitById.get(queue[0]).script !== script) streak = 0;
  return {
    queue, results, failed: streak, asked: [],
    unitId: queue[0] || null,
    order: queue.length ? shuffle(unitById.get(queue[0]).kana, rng) : []
  };
}

export function applyScan(store, scan, now, rng = Math.random) {
  const skills = { ...store.skills };
  for (const { unitId, passed, asked } of scan.results) {
    const verdict = new Map(asked.map(a => [a.id, a.ok]));
    for (const k of unitById.get(unitId).kana) {
      const level = skills[k.id]?.s ?? -1;
      if (verdict.get(k.id) === false) {
        if (passed || level >= 0) skills[k.id] = { s: Math.min(1, Math.max(0, level < 0 ? 1 : level)), due: now, at: now, run: 0 };
      } else if (passed) {
        const known = verdict.get(k.id) ? KNOWN_LEVEL + 1 : KNOWN_LEVEL;
        skills[k.id] = { s: Math.max(level, known), due: soon(now, rng), at: now, run: STEADY_RUN };
      }
    }
  }
  return { ...store, skills, target: null };
}
