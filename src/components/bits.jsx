import { useEffect, useRef } from 'react';
import { SETS, SET_STATUSES } from '../lib/model.js';

// Small shared pieces.

export function HealthPill({ h }) {
  return (
    <span className={`pill pill--${h.level}`} title={h.reasons.join('\n') || h.label}>
      <span className="pill__dot" aria-hidden="true" />
      {h.label}
    </span>
  );
}

// One chip per transaction set, shaded by how far along it is.
export function SetChips({ sets }) {
  return (
    <ul className="sets" aria-label="Transaction sets">
      {sets.map((s) => (
        <li
          key={s.id}
          className={`set set--${SET_STATUSES.indexOf(s.status)}`}
          title={`${s.id} ${SETS[s.id]?.name ?? ''}: ${s.status}`}
        >
          {s.id}
        </li>
      ))}
    </ul>
  );
}

export function Dialog({ title, onClose, children, wide }) {
  // Take keyboard focus when opening, so Escape closes this dialog and not what's behind it.
  const ref = useRef(null);
  useEffect(() => {
    if (!ref.current?.contains(document.activeElement)) ref.current?.focus();
  }, []);
  return (
    <div className="scrim" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div ref={ref} tabIndex={-1} className={`dialog${wide ? ' dialog--wide' : ''}`} role="dialog" aria-modal="true" aria-label={title}
        onKeyDown={(e) => {
          if (e.key === 'Escape') {
            e.stopPropagation();
            onClose();
          }
        }}>
        <header className="dialog__head">
          <h2>{title}</h2>
          <button className="icon-btn" onClick={onClose} aria-label="Close">✕</button>
        </header>
        {children}
      </div>
    </div>
  );
}
