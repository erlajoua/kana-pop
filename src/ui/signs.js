import { SIGN_FONTS, SIGN_STYLES } from '../conf.js';
import { hash } from '../core/random.js';

export function signLook(word) {
  const h = hash(word.id);
  return { style: h % SIGN_STYLES, font: SIGN_FONTS[h % SIGN_FONTS.length] };
}
export const plural = (n, one, many = `${one}s`) => `${n} ${n > 1 ? many : one}`;
