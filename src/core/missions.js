import { MISSIONS, MISSION_REWARD, MISSION_SLOTS } from '../conf.js';
import { canMix } from './phraseCards.js';
import { inScript, isLit, isSeen } from './progress.js';
import { kana } from '../data/kana.js';
import { words } from '../data/words.js';

const specOf = type => MISSIONS.find(m => m.type === type);
const EVERY = 6;

const isPossible = (store, type) => {
  if (type === 'learned') return kana.some(k => inScript(store, k) && !isSeen(store, k.id));
  if (type === 'lit') return words.some(w => inScript(store, w) && !isLit(store, w.id));
  if (type === 'particle') return canMix(store);
  return true;
};

export function fillMissions(store) {
  const missions = [...store.missions];
  let serial = store.missionSerial || 0;
  const busy = new Set([...missions.map(m => m.type), ...(store.lastMission ? [store.lastMission] : [])]);
  for (let tries = 0; missions.length < MISSION_SLOTS && tries < MISSIONS.length * 2; tries++) {
    const spec = MISSIONS[serial % MISSIONS.length];
    serial += 1;
    if (busy.has(spec.type) || !isPossible(store, spec.type)) continue;
    const goal = spec.goals[Math.min(spec.goals.length - 1, Math.floor(store.missionsDone / EVERY))];
    missions.push({ id: `${spec.type}-${serial}`, type: spec.type, goal, n: 0 });
    busy.add(spec.type);
  }
  return { ...store, missions, missionSerial: serial };
}

export const missionLabel = mission => specOf(mission.type).label(mission.goal);

export function progressMissions(store, events) {
  const done = [];
  const missions = store.missions.map(m => {
    const amount = events[m.type] || 0;
    const n = Math.min(m.goal, specOf(m.type).best ? Math.max(m.n, amount) : m.n + amount);
    const next = { ...m, n };
    if (n >= m.goal) done.push(next);
    return next;
  }).filter(m => m.n < m.goal);
  if (!done.length) return { store: { ...store, missions }, done };
  return {
    store: fillMissions({
      ...store, missions, lastMission: done.at(-1).type,
      missionsDone: store.missionsDone + done.length,
      points: store.points + done.length * MISSION_REWARD
    }),
    done
  };
}
