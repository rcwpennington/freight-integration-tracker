import React, { useState } from 'react';
import { LightPill, TypeTag, SetChips, PhaseTrack, QuickNote, Owner } from './bits.jsx';
import { ago, lastNote } from '../lib/model.js';

// One column per phase. Drag a card to another column to change its phase.
export default function Board({ phases, items, dispatch, onOpen, owner, onOwner }) {
  const [over, setOver] = useState(null);
  const [dragId, setDragId] = useState(null);

  return (
    <div className="board">
      {phases.map((p) => {
        const inPhase = items.filter((it) => it.phase === p.id);
        const reds = inPhase.filter((it) => it.light === 'red').length;
        return (
          <section
            key={p.id}
            className={`column ${over === p.id ? 'drop' : ''}`}
            onDragOver={(e) => {
              e.preventDefault();
              setOver(p.id);
            }}
            onDragLeave={() => setOver((o) => (o === p.id ? null : o))}
            onDrop={(e) => {
              e.preventDefault();
              const id = e.dataTransfer.getData('text/plain') || dragId;
              if (id) dispatch({ type: 'move', id, phase: p.id });
              setOver(null);
              setDragId(null);
            }}
          >
            <header className="column-head">
              <span className="column-name">{p.name}</span>
              <span className="count">{inPhase.length}</span>
              {reds > 0 && <span className="red-count" title={`${reds} to escalate`}>● {reds}</span>}
            </header>
            <div className="cards">
              {inPhase.map((it) => (
                <Card
                  key={it.id}
                  item={it}
                  phases={phases}
                  owner={owner}
                  onOwner={onOwner}
                  dispatch={dispatch}
                  onOpen={onOpen}
                  dragging={dragId === it.id}
                  onDragStart={(e) => {
                    e.dataTransfer.setData('text/plain', it.id);
                    e.dataTransfer.effectAllowed = 'move';
                    setDragId(it.id);
                  }}
                  onDragEnd={() => {
                    setDragId(null);
                    setOver(null);
                  }}
                />
              ))}
              {inPhase.length === 0 && <div className="empty-col">Nothing here</div>}
            </div>
          </section>
        );
      })}
    </div>
  );
}

function Card({ item, phases, owner, onOwner, dispatch, onOpen, dragging, onDragStart, onDragEnd }) {
  const last = lastNote(item);
  return (
    <article
      className={`card light-edge-${item.light} ${dragging ? 'dragging' : ''}`}
      draggable
      onDragStart={onDragStart}
      onDragEnd={onDragEnd}
      onClick={() => onOpen(item.id)}
      tabIndex={0}
      onKeyDown={(e) => e.key === 'Enter' && e.target === e.currentTarget && onOpen(item.id)}
    >
      <div className="card-top">
        <LightPill value={item.light} />
        <TypeTag type={item.type} />
        <span className="spacer" />
        <QuickNote item={item} onSave={(text) => dispatch({ type: 'note', id: item.id, text })} />
      </div>
      <div className="card-name">{item.name}</div>
      {item.atlasRef && <div className="ref">{item.atlasRef}</div>}
      <PhaseTrack phases={phases} current={item.phase} />
      <SetChips sets={item.sets} onCycle={(setId, status) => dispatch({ type: 'setStatus', id: item.id, setId, status })} />
      {item.nextStep && <div className="card-next">{item.nextStep}</div>}
      {item.waitingOn !== 'Nobody' && <div className="waiting">Waiting on {item.waitingOn}</div>}
      <div className="card-foot">
        <Owner name={item.owner} onFilter={onOwner} active={owner === (item.owner || 'Unassigned')} />
        <span className="spacer" />
        {last && <span className="faint" title={last.text}>Note {ago(last.at)}</span>}
      </div>
    </article>
  );
}
