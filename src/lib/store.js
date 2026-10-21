import { useCallback, useEffect, useState } from 'react';
import { documentTemplate, milestoneTemplate, today } from './model.js';
import { sampleProjects, uid } from './seed.js';

// Everything is kept in this browser (localStorage). Export/Import JSON moves it
// between browsers, teammates, or an AI assistant that updates it from email.
const KEY = 'freight-integration-tracker:v1';
export const FILE_APP = 'freight-integration-tracker';
export const FILE_VERSION = 1;

function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY));
    if (saved?.projects) return saved;
  } catch {
    // Unreadable or blocked storage: start from the samples.
  }
  return { projects: sampleProjects(), userName: 'Me', sample: true };
}

function nowStamp() {
  const d = new Date();
  return `${today()}T${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

export function blankProject({ partner, kind, connection, owner, kickoff, sets }) {
  const milestones = milestoneTemplate(kickoff, uid);
  return {
    id: uid('p'),
    partner, kind, connection, owner, priority: 'Normal',
    kickoff,
    targetGoLive: milestones.find((m) => m.name === 'First production load processed').due,
    phase: 'documents',
    sets: sets.map((id) => ({ id, status: 'Not started' })),
    milestones,
    documents: documentTemplate(kind).map((name) => ({ id: uid('d'), name, status: 'Needed', link: '' })),
    contacts: owner ? [{ id: uid('c'), name: owner, role: 'Owner', company: 'Our team', email: '', escalate: true }] : [],
    activity: [],
    lastActivity: today(),
    lastEscalated: null,
  };
}

/** Checks an imported file and returns its projects, or throws a readable error. */
export function parseImport(text) {
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error('That file isn’t valid JSON.');
  }
  const projects = Array.isArray(data) ? data : data?.projects;
  if (!Array.isArray(projects)) throw new Error('No "projects" list found in that file.');
  for (const p of projects) {
    for (const field of ['id', 'partner', 'phase', 'sets', 'milestones', 'documents', 'contacts', 'activity']) {
      if (p[field] === undefined) throw new Error(`Integration "${p.partner ?? p.id ?? '?'}" is missing "${field}".`);
    }
  }
  return projects;
}

export function useTracker() {
  const [state, setState] = useState(load);

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
    } catch {
      // Storage full or blocked; changes still work until the page is closed.
    }
  }, [state]);

  // Changes a project. `log` (optional) is added to its activity, and any change counts as activity.
  const update = useCallback((id, change, log) => {
    setState((s) => ({
      ...s,
      projects: s.projects.map((p) => {
        if (p.id !== id) return p;
        const next = typeof change === 'function' ? change(p) : { ...p, ...change };
        const entry = log && { id: uid('a'), at: nowStamp(), author: s.userName || 'Me', source: 'manual', text: log };
        return { ...next, lastActivity: today(), activity: entry ? [entry, ...next.activity] : next.activity };
      }),
    }));
  }, []);

  const add = useCallback((project) => {
    setState((s) => ({
      ...s,
      projects: [
        { ...project, activity: [{ id: uid('a'), at: nowStamp(), author: s.userName || 'Me', source: 'manual', text: 'Integration created.' }] },
        ...s.projects,
      ],
    }));
  }, []);

  const remove = useCallback((id) => setState((s) => ({ ...s, projects: s.projects.filter((p) => p.id !== id) })), []);
  const replaceAll = useCallback((projects) => setState((s) => ({ ...s, projects, sample: false })), []);
  const resetSamples = useCallback(() => setState((s) => ({ ...s, projects: sampleProjects(), sample: true })), []);
  const clearAll = useCallback(() => setState((s) => ({ ...s, projects: [], sample: false })), []);
  const setUserName = useCallback((userName) => setState((s) => ({ ...s, userName })), []);

  const exportJson = useCallback(
    () => JSON.stringify({ app: FILE_APP, version: FILE_VERSION, exportedAt: new Date().toISOString(), projects: state.projects }, null, 2),
    [state.projects]
  );

  return { ...state, update, add, remove, replaceAll, resetSamples, clearAll, setUserName, exportJson, uid };
}
