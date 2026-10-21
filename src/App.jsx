import { useMemo, useRef, useState } from 'react';
import { health, today } from './lib/model.js';
import { parseImport, useTracker } from './lib/store.js';
import { Board } from './components/Board.jsx';
import { ProjectPanel } from './components/ProjectPanel.jsx';
import { AiDialog, EscalationDialog, ListView, NewProjectDialog } from './components/Dialogs.jsx';

export default function App() {
  const t = useTracker();
  const [view, setView] = useState('board');
  const [query, setQuery] = useState('');
  const [onlyHot, setOnlyHot] = useState(false);
  const [openId, setOpenId] = useState(null);
  const [dialog, setDialog] = useState(null); // 'new' | 'ai' | 'escalate'
  const [importError, setImportError] = useState('');
  const fileRef = useRef(null);

  const counts = useMemo(() => {
    const c = { escalate: 0, risk: 0, ok: 0, done: 0 };
    for (const p of t.projects) c[health(p).level]++;
    return c;
  }, [t.projects]);

  const shown = t.projects.filter((p) => {
    const q = query.trim().toLowerCase();
    const matches = !q || [p.partner, p.owner, p.connection, p.kind, ...p.sets.map((s) => s.id)].join(' ').toLowerCase().includes(q);
    const hot = !onlyHot || ['escalate', 'risk'].includes(health(p).level);
    return matches && hot;
  });
  const open = t.projects.find((p) => p.id === openId);

  const download = () => {
    const blob = new Blob([t.exportJson()], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `integration-board-${today()}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const onFile = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const projects = parseImport(await file.text());
      t.replaceAll(projects);
      setImportError('');
      setDialog(null);
    } catch (err) {
      setImportError(err.message);
      setDialog('ai');
    }
  };

  return (
    <div className="app">
      <header className="top">
        <div className="top__brand">
          <span className="logo" aria-hidden="true">⇄</span>
          <div>
            <h1>Integration Board</h1>
            <p className="muted small">Freight EDI &amp; API onboarding · 204 · 990 · 997 · 214 · 210</p>
          </div>
        </div>
        <div className="top__actions">
          <button className="btn" onClick={() => { setImportError(''); setDialog('ai'); }}>
            <span aria-hidden="true">✦</span> AI updates
          </button>
          <button className="btn btn--primary" onClick={() => setDialog('new')}>+ New integration</button>
        </div>
      </header>

      <div className="toolbar">
        <div className="summary" role="group" aria-label="Health summary">
          <button className={`sum sum--escalate${onlyHot ? ' is-active' : ''}`} onClick={() => setOnlyHot((v) => !v)} aria-pressed={onlyHot}
            title="Show only integrations that need attention">
            <strong>{counts.escalate}</strong> escalate
          </button>
          <span className="sum sum--risk"><strong>{counts.risk}</strong> at risk</span>
          <span className="sum sum--ok"><strong>{counts.ok}</strong> on track</span>
          <span className="sum sum--done"><strong>{counts.done}</strong> live</span>
        </div>
        <div className="toolbar__right">
          <input className="search" type="search" placeholder="Search partner, owner, 214…" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Search" />
          <div className="seg seg--view" role="radiogroup" aria-label="View">
            {['board', 'list'].map((v) => (
              <button key={v} role="radio" aria-checked={view === v} className={`seg__btn${view === v ? ' is-current is-filled' : ''}`} onClick={() => setView(v)}>
                {v === 'board' ? 'Board' : 'List'}
              </button>
            ))}
          </div>
        </div>
      </div>

      {t.sample && (
        <div className="banner">
          <span>You’re looking at sample integrations (all fictional). Play with them, or start fresh.</span>
          <button className="btn btn--sm" onClick={() => window.confirm('Remove all sample integrations?') && t.clearAll()}>Start fresh</button>
        </div>
      )}

      <main className="main">
        {view === 'board' ? (
          <Board projects={shown} onOpen={setOpenId} onMove={(id, phase, log) => t.update(id, { phase }, log)} />
        ) : (
          <ListView projects={shown} onOpen={setOpenId} />
        )}
      </main>

      <footer className="foot">
        <span>Saved in this browser. Use AI updates → Export to back up or share.</span>
        <span>
          <button className="linklike" onClick={() => window.confirm('Replace everything with the sample integrations?') && t.resetSamples()}>Load samples</button>
          {' · '}Built with React. Made with AI assistance (Claude Code).
        </span>
      </footer>

      <input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={onFile} />

      {open && (
        <ProjectPanel
          project={open}
          uid={t.uid}
          onUpdate={t.update}
          onClose={() => setOpenId(null)}
          onEscalate={() => setDialog('escalate')}
          onDelete={() => { t.remove(open.id); setOpenId(null); }}
        />
      )}
      {dialog === 'new' && (
        <NewProjectDialog
          defaultOwner={t.userName === 'Me' ? '' : t.userName}
          onClose={() => setDialog(null)}
          onCreate={(p) => { t.add(p); setDialog(null); setOpenId(p.id); }}
        />
      )}
      {dialog === 'escalate' && open && (
        <EscalationDialog
          project={open}
          onClose={() => setDialog(null)}
          onSent={() => t.update(open.id, { lastEscalated: today() }, 'Escalation email drafted and opened in the email app.')}
        />
      )}
      {dialog === 'ai' && (
        <AiDialog
          importError={importError}
          onClose={() => setDialog(null)}
          onExport={download}
          onImport={() => fileRef.current?.click()}
        />
      )}
    </div>
  );
}
