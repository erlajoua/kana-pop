import React from 'react';

export const Lesson = ({ title, detail, disabled, isDrill, onPlay, onSkip }) => <>
  <button className="primary wide start" disabled={disabled} onClick={onPlay}>{isDrill ? 'Consolider' : title}<small>{detail}</small></button>
  {isDrill && onSkip && <button className="link skip-drill" onClick={onSkip}>Passer directement à du nouveau</button>}
</>;
