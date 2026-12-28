import React from 'react';
import { signShape } from './signs.js';

export function Sign({ word, lit, ready, onClick, loose = false, delay = 0 }) {
  const { shape, style, font, cols, rows } = signShape(word);
  const position = loose ? {} : { gridColumn: `span ${cols}`, gridRow: `span ${rows}` };
  return <button
    className={`sign sign-${loose ? 'loose' : shape} tint-${style} ${lit ? 'lit' : ready ? 'ready' : ''}`}
    style={{ ...position, fontFamily: `'${font}', 'M PLUS Rounded 1c', sans-serif`, animationDelay: `${delay}ms` }}
    onClick={onClick}
    aria-label={lit ? `${word.char}, ${word.fr}` : `${word.char}, enseigne éteinte`}
  ><span lang="ja">{word.char}</span></button>;
}
