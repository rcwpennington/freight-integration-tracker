import React, { useEffect, useRef, useState } from 'react';
import { LIGHTS, LIGHT_IDS, TYPES, setInfo, sortSets, nextSetStatus, setStatusClass, ago, lastNote } from '../lib/model.js';

export function Light({ value, size = 10 }) {
  return <span className={`light light-${value}`} style={{ width: size, height: size }} title={LIGHTS[value]?.label} aria-label={LIGHTS[value]?.label} />;
}

// The light as a labelled pill (On track / At risk / Escalate).
export function LightPill({ value }) {
  return (
    <span className={`light-pill lp-${value}`}>
      <Light value={value} size={8} />
      {LIGHTS[value]?.label}
    </span>
  );
}

// Three clickable lights. withLabels shows the words next to them.
export function LightPicker({ value, onChange, withLabels = false }) {
  return (
    <span className={`light-picker ${withLabels ? 'labelled' : ''}`} role="radiogroup" aria-label="Status light">
      {LIGHT_IDS.map((l) => (
        <button
          key={l}
          type="button"
          role="radio"
          aria-checked={value === l}
          className={`light-btn ${value === l ? 'on' : ''} lb-${l}`}
          title={LIGHTS[l].label}
          onClick={(e) => {
            e.stopPropagation();
            onChange(l);
          }}
        >
          <Light value={l} size={12} />
          {withLabels && <span>{LIGHTS[l].label}</span>}
        </button>
      ))}
    </span>
  );
}

// Owner as initials in a circle, with the name beside it.
// With onFilter, clicking it filters the board to this owner (or clears that filter).
export function Owner({ name, showName = true, onFilter, active = false }) {
  const n = name || 'Unassigned';
  const initials = n === 'Unassigned' ? '?' : n.split(/\s+/).map((w) => w[0]).slice(0, 2).join('').toUpperCase();
  const inner = (
    <>
      <span className="avatar">{initials}</span>
      {showName && <span className="owner-name">{n}</span>}
    </>
  );
  if (!onFilter) return <span className="owner" title={`Owner: ${n}`}>{inner}</span>;
  return (
    <button
      type="button"
      className={`owner owner-btn ${active ? 'on' : ''}`}
      title={active ? 'Show all owners' : `Show only ${n}'s items`}
      onClick={(e) => {
        e.stopPropagation();
        onFilter(n);
      }}
      onMouseDown={(e) => e.stopPropagation()}
    >
      {inner}
    </button>
  );
}

export function TypeTag({ type }) {
  return <span className={`type-tag type-${type}`}>{TYPES[type]?.label ?? type}</span>;
}

// Where an item is across all phases: a row of small segments, the current one
// highlighted. Shown on every card.
export function PhaseTrack({ phases, current }) {
  const idx = phases.findIndex((p) => p.id === current);
  return (
    <div className="ptrack" aria-label={`Phase ${idx + 1} of ${phases.length}: ${phases[idx]?.name}`}>
      <div className="ptrack-bar">
        {phases.map((p, i) => (
          <span key={p.id} className={`ptrack-seg ${i < idx ? 'past' : ''} ${i === idx ? 'current' : ''}`} title={p.name} />
        ))}
      </div>
      <div className="ptrack-label">
        <span>{phases[idx]?.name}</span>
        <span className="faint">
          {idx + 1}/{phases.length}
        </span>
      </div>
    </div>
  );
}

const STATUS_MARK = { 'Not started': '', Started: '◐', Finished: '✓' };

// One chip per transaction set, coloured by status. With onCycle, clicking a
// chip moves it to the next status (Not started → Started → Finished).
export function SetChips({ sets, onCycle }) {
  if (!sets?.length) return null;
  return (
    <span className="chips">
      {sortSets(sets).map((s) => {
        const info = setInfo(s.id);
        const label = (
          <>
            {STATUS_MARK[s.status] && <span className="mark">{STATUS_MARK[s.status]}</span>}
            {info.label}
          </>
        );
        const title = `${info.label} ${info.title}: ${s.status}`;
        return onCycle ? (
          <button
            key={s.id}
            type="button"
            className={`chip ${setStatusClass(s.status)} ${s.id === '3pp' ? 'is-3pp' : ''}`}
            title={`${title}. Click for ${nextSetStatus(s.status)}.`}
            onClick={(e) => {
              e.stopPropagation();
              onCycle(s.id, nextSetStatus(s.status));
            }}
          >
            {label}
          </button>
        ) : (
          <span key={s.id} className={`chip ${setStatusClass(s.status)} ${s.id === '3pp' ? 'is-3pp' : ''}`} title={title}>
            {label}
          </span>
        );
      })}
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

// The note button on every card and row: type a note without opening the item.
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
