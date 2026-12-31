import React from 'react';
import { signLook } from './signs.js';

export function Sign({ word, delay = 0 }) {
  const { style, font } = signLook(word);
  return <span className={`sign lit tint-${style}`} lang="ja" style={{ fontFamily: `'${font}', 'M PLUS Rounded 1c', sans-serif`, animationDelay: `${delay}ms` }}>{word.char}</span>;
}
