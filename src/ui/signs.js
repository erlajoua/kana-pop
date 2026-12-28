import { SIGN_FONTS, SIGN_STYLES } from '../conf.js';
import { hash } from '../core/random.js';

const MAX_ROWS = 6;

export const signFont = id => SIGN_FONTS[hash(id) % SIGN_FONTS.length];

export function signShape(word) {
  const h = hash(word.id);
  const length = [...word.char].length;
  const style = h % SIGN_STYLES;
  const base = { style, font: signFont(word.id) };
  if (length <= 2 && h % 3 === 0) return { ...base, shape: 'round', cols: 2, rows: 2 };
  if (length <= 3 && h % 3 === 1) return { ...base, shape: 'big', cols: length + 1, rows: 2 };
  if (length <= MAX_ROWS && h % 5 !== 0) return { ...base, shape: 'tall', cols: 1, rows: length };
  return { ...base, shape: 'wide', cols: Math.max(2, Math.ceil(length * 0.72)), rows: 1 };
}

export const formatPoints = n => new Intl.NumberFormat('fr-FR').format(n);
export const plural = (n, one, many = `${one}s`) => `${n} ${n > 1 ? many : one}`;
