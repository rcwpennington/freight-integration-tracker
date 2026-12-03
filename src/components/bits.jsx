import React, { useEffect, useRef, useState } from 'react';
import { LIGHTS, LIGHT_IDS, TYPES, SCOPE, scopeLabel, ago, lastNote } from '../lib/model.js';

export function Light({ value, size = 10 }) {
  return <span className={`light light-${value}`} style={{ width: size, height: size }} title={LIGHTS[value]?.label} aria-label={LIGHTS[value]?.label} />;
}

// Three clickable lights. Used in the detail panel and the list.
export function LightPicker({ value, onChange }) {
  return (
    <span className="light-picker" role="radiogroup" aria-label="Status light">
      {LIGHT_IDS.map((l) => (
        <button
          key={l}
          type="button"
          role="radio"
          aria-checked={value === l}
          className={`light-btn ${value === l ? 'on' : ''}`}
          title={LIGHTS[l].label}
          onClick={(e) => {
            e.stopPropagation();
            onChange(l);
          }}
        >
          <Light value={l} size={12} />
        </button>
      ))}
    </span>
  );
}

export function TypeTag({ type }) {
  return <span className={`type-tag type-${type}`}>{TYPES[type]?.label ?? type}</span>;
}

export function ScopeChips({ scope }) {
  if (!scope?.length) return null;
  const ordered = SCOPE.map((s) => s.id).filter((id) => scope.includes(id));
  return (
    <span className="chips">
      {ordered.map((id) => (
        <span key={id} className={`chip ${id === '3pp' ? 'chip-3pp' : ''}`} title={SCOPE.find((s) => s.id === id)?.title}>
          {scopeLabel(id)}
        </span>
      ))}
    </span>
  );
}

export function NoteIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
      <path d="M4 3.5h9l3 3V16a.5.5 0 0 1-.5.5h-11.5a.5.5 0 0 1-.5-.5V4a.5.5 0 0 1 .5-.5Z" />
      <path d="M7 8.5h6M7 11.5h6M7 14.5h3.5" />
    </svg>
  );
}

// The note button on every card and row. Opens a small box to type a note
// without opening the item.
export function QuickNote({ item, onSave }) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState('');
  const wrap = useRef(null);
  const last = lastNote(item);

  useEffect(() => {
    if (!open) return;
    const close = (e) => {
      if (wrap.current && !wrap.current.contains(e.target)) setOpen(false);
    };
    const esc = (e) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', esc);
    return () => {
      document.removeEventListener('mousedown', close);
      document.removeEventListener('keydown', esc);
    };
  }, [open]);

  const save = () => {
    if (!text.trim()) return;
    onSave(text.trim());
    setText('');
    setOpen(false);
  };

  return (
    <span className="qn" ref={wrap} onClick={(e) => e.stopPropagation()} onMouseDown={(e) => e.stopPropagation()}>
      <button type="button" className={`icon-btn ${open ? 'active' : ''}`} title="Add a quick note" aria-label={`Add a note to ${item.name}`} onClick={() => setOpen((o) => !o)}>
        <NoteIcon />
      </button>
      {open && (
        <div className="qn-pop" role="dialog" aria-label="Quick note">
          <div className="qn-title">{item.name}</div>
          {last && (
            <div className="qn-last">
              <span className="faint">Last note, {ago(last.at)}:</span> {last.text}
            </div>
          )}
          <textarea
            autoFocus
            rows={3}
            placeholder="Type an update…  (Ctrl+Enter to save)"
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) save();
            }}
          />
          <div className="qn-actions">
            <button type="button" className="btn ghost" onClick={() => setOpen(false)}>
              Cancel
            </button>
            <button type="button" className="btn primary" onClick={save} disabled={!text.trim()}>
              Save note
            </button>
          </div>
        </div>
      )}
    </span>
  );
}
