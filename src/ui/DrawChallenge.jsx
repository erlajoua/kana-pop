import React, { useEffect, useRef, useState } from 'react';
import { recognizeKana } from '../core/recognizer.js';

const INK = '#16213a';
const GRADE_DELAY = 350;

export function DrawChallenge({ kana, answered, allowEither, onGrade, onListen }) {
  const canvasRef = useRef(null);
  const drawing = useRef(false);
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);
  const revealed = answered || result?.status === 'recognized';

  useEffect(() => {
    const canvas = canvasRef.current;
    const ratio = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    canvas.width = rect.width * ratio;
    canvas.height = rect.height * ratio;
    const ctx = canvas.getContext('2d');
    ctx.scale(ratio, ratio);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 11;
    ctx.strokeStyle = INK;
  }, []);

  const point = event => {
    const rect = canvasRef.current.getBoundingClientRect();
    return [event.clientX - rect.left, event.clientY - rect.top];
  };
  function begin(event) {
    if (revealed) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    const ctx = canvasRef.current.getContext('2d');
    ctx.beginPath();
    ctx.moveTo(...point(event));
    drawing.current = true;
  }
  function move(event) {
    if (!drawing.current || revealed) return;
    const ctx = canvasRef.current.getContext('2d');
    ctx.lineTo(...point(event));
    ctx.stroke();
  }
  const stop = () => { drawing.current = false; };
  function clear() {
    const canvas = canvasRef.current;
    canvas.getContext('2d').clearRect(0, 0, canvas.width, canvas.height);
    setResult(null);
  }
  async function check() {
    if (busy || revealed) return;
    setBusy(true);
    const other = kana.script === 'hiragana' ? 'katakana' : 'hiragana';
    const found = await recognizeKana(canvasRef.current, [
      { char: kana.char, script: kana.script }, { char: kana.pair, script: other }
    ]);
    setResult(found);
    setBusy(false);
    if (found.status === 'recognized') setTimeout(() => onGrade(allowEither || found.script === kana.script), GRADE_DELAY);
  }

  return <div className="draw">
    <p className="ask">Dessine <button className="inline-sound" onClick={onListen}>{kana.romaji}</button> en {allowEither ? 'hiragana ou katakana' : kana.script}</p>
    <div className="board">
      <canvas ref={canvasRef} onPointerDown={begin} onPointerMove={move} onPointerUp={stop} onPointerCancel={stop} />
      {revealed && <div className="board-answer" lang="ja"><b className={`of-${kana.script}`}>{kana.char}</b><b className={`of-${kana.script === 'hiragana' ? 'katakana' : 'hiragana'}`}>{kana.pair}</b></div>}
    </div>
    <p className="draw-status" role="status">
      {result?.status === 'empty' && 'Dessine le kana avant de vérifier.'}
      {result?.status === 'uncertain' && 'Tracé non reconnu. Efface et recommence.'}
      {result?.status === 'recognized' && `Reconnu : ${result.char} en ${result.script}`}
    </p>
    <div className="draw-actions">{!revealed && <>
      <button className="plain" onClick={() => onGrade(false)}>Je ne sais plus</button>
      <button className="plain" onClick={clear}>Effacer</button>
      <button className="primary" onClick={check} disabled={busy}>Vérifier</button>
    </>}</div>
  </div>;
}
