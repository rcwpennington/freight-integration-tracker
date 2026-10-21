// Sample integrations, dated relative to today so the board always shows a mix of
// on-track, at-risk and escalated work. `lateBy` and `quietDays` are business days,
// matching how health() counts. Every company, person and email is fictional.
import { SET_IDS, addBusinessDays, addDays, documentTemplate, milestoneTemplate, phaseIndex, today } from './model.js';

let n = 0;
export const uid = (prefix) => `${prefix}-${Date.now().toString(36)}${(n++).toString(36)}${Math.random().toString(36).slice(2, 6)}`;

function build({
  partner, kind, connection, owner, priority = 'Normal', startedDaysAgo, phase, sets, setStatus,
  quietDays = 0, lateBy = 0, docs = {}, contacts, notes = [],
}) {
  const t = today();
  const kickoff = addDays(t, -startedDaysAgo);
  const milestones = milestoneTemplate(kickoff, uid);
  const current = phaseIndex(phase);
  // Everything in earlier phases is done; in the current phase, only items that were due
  // more than `lateBy` days ago and before the last activity are done.
  for (const m of milestones) {
    const p = phaseIndex(m.phase);
    if (p < current || phase === 'live') {
      m.done = true;
      m.doneAt = m.due < t ? m.due : addDays(t, -1);
    } else if (p === current && m.due < addDays(t, -lateBy - 3) && lateBy === 0) {
      m.done = true;
      m.doneAt = m.due;
    }
  }
  // Shift the current phase's open milestones so the first open one is `lateBy` days late.
  if (lateBy > 0) {
    const open = milestones.filter((m) => !m.done && phaseIndex(m.phase) === current);
    if (open.length) {
      const shift = (Date.parse(addBusinessDays(t, -lateBy)) - Date.parse(open[0].due)) / 86400000;
      for (const m of milestones.filter((x) => !x.done && phaseIndex(x.phase) >= current)) m.due = addDays(m.due, shift);
    }
  }
  const lastActivity = addBusinessDays(t, -quietDays);
  return {
    id: uid('p'),
    partner, kind, connection, owner, priority,
    kickoff,
    targetGoLive: milestones.find((m) => m.name === 'First production load processed').due,
    phase,
    sets: sets.map((id) => ({ id, status: setStatus[id] ?? setStatus.default ?? 'Not started' })),
    milestones,
    documents: documentTemplate(kind).map((name) => ({ id: uid('d'), name, status: docs[name] ?? docs.default ?? 'Approved', link: '' })),
    contacts: contacts.map((c) => ({ id: uid('c'), escalate: false, ...c })),
    activity: notes.map(([daysAgo, author, text, source = 'manual']) => ({
      id: uid('a'), at: `${addBusinessDays(t, -daysAgo)}T10:00`, author, text, source,
    })).sort((a, b) => b.at.localeCompare(a.at)),
    lastActivity,
    lastEscalated: null,
  };
}

export function sampleProjects() {
  return [
    build({
      partner: 'Acme Foods', kind: 'EDI', connection: 'AS2', owner: 'Jordan Reyes', priority: 'High',
      startedDaysAgo: 26, phase: 'testing', sets: SET_IDS,
      setStatus: { 204: 'Testing', 990: 'Testing', 997: 'Certified', 214: 'Mapping', 210: 'Mapping' },
      lateBy: 4, quietDays: 6,
      contacts: [
        { name: 'Priya Nair', role: 'EDI analyst', company: 'Acme Foods', email: 'priya.nair@acmefoods.example', escalate: true },
        { name: 'Tom Becker', role: 'Transportation manager', company: 'Acme Foods', email: 'tom.becker@acmefoods.example', escalate: true },
        { name: 'Jordan Reyes', role: 'Integration lead (owner)', company: 'Our team', email: 'jordan.reyes@ourco.example', escalate: true },
      ],
      notes: [
        [6, 'Jordan Reyes', 'Sent second round of 214 test files. Waiting on Acme to confirm AT7 status codes map to their milestones.'],
        [9, 'AI assistant', 'From email “RE: 204 test results” (Priya Nair): 204 tests passed except stop-level reference numbers.', 'ai'],
        [14, 'Jordan Reyes', 'Connectivity over AS2 confirmed in test.'],
      ],
    }),
    build({
      partner: 'Blue Ridge Paper', kind: 'EDI', connection: 'SFTP', owner: 'Morgan Silva',
      startedDaysAgo: 14, phase: 'mapping', sets: ['204', '990', '997', '214'],
      setStatus: { default: 'Mapping', 997: 'Mapping' },
      lateBy: 1, quietDays: 2,
      docs: { 'Code list crosswalk (stops, statuses, accessorials)': 'Requested', 'Test plan': 'Needed', 'Partner sign-off (go-live approval)': 'Needed' },
      contacts: [
        { name: 'Dana Whitfield', role: 'IT integrations', company: 'Blue Ridge Paper', email: 'dwhitfield@blueridgepaper.example', escalate: true },
        { name: 'Morgan Silva', role: 'Integration analyst (owner)', company: 'Our team', email: 'morgan.silva@ourco.example', escalate: true },
      ],
      notes: [
        [2, 'Morgan Silva', 'Waiting on their stop-reason code list before finishing the 204 map.'],
        [7, 'Morgan Silva', 'Implementation guide v3.2 received and reviewed.'],
      ],
    }),
    build({
      partner: 'Northwind Retail', kind: 'API', connection: 'REST API', owner: 'Jordan Reyes',
      startedDaysAgo: 5, phase: 'documents', sets: ['204', '990', '214', '210'],
      setStatus: { default: 'Not started' },
      docs: { default: 'Needed', 'API documentation': 'Received', 'Sandbox credentials': 'Requested', 'Kickoff deck / scope': 'Approved' },
      contacts: [
        { name: 'Alex Moreno', role: 'Developer', company: 'Northwind Retail', email: 'alex.moreno@northwind.example', escalate: true },
        { name: 'Jordan Reyes', role: 'Integration lead (owner)', company: 'Our team', email: 'jordan.reyes@ourco.example', escalate: true },
      ],
      notes: [[1, 'Jordan Reyes', 'Kickoff done. Their API is JSON over REST with webhook callbacks for status.']],
    }),
    build({
      partner: 'Gulf Coast Chemical', kind: 'EDI', connection: 'VAN', owner: 'Morgan Silva', priority: 'High',
      startedDaysAgo: 38, phase: 'training', sets: SET_IDS,
      setStatus: { default: 'Certified' },
      quietDays: 9,
      contacts: [
        { name: 'Renee Castillo', role: 'Logistics systems', company: 'Gulf Coast Chemical', email: 'rcastillo@gulfcoastchem.example', escalate: true },
        { name: 'Sam Okafor', role: 'Ops supervisor', company: 'Our team', email: 'sam.okafor@ourco.example', escalate: true },
        { name: 'Morgan Silva', role: 'Integration analyst (owner)', company: 'Our team', email: 'morgan.silva@ourco.example', escalate: true },
      ],
      notes: [[9, 'Morgan Silva', 'All five sets certified. Scheduling ops and billing training.']],
    }),
    build({
      partner: 'Pinecrest Beverage', kind: 'EDI', connection: 'AS2', owner: 'Jordan Reyes',
      startedDaysAgo: 48, phase: 'hypercare', sets: ['204', '990', '997', '214'],
      setStatus: { default: 'Live' },
      quietDays: 1,
      contacts: [
        { name: 'Lena Fischer', role: 'EDI coordinator', company: 'Pinecrest Beverage', email: 'lfischer@pinecrest.example', escalate: true },
        { name: 'Jordan Reyes', role: 'Integration lead (owner)', company: 'Our team', email: 'jordan.reyes@ourco.example', escalate: true },
      ],
      notes: [
        [1, 'AI assistant', 'From email “Daily EDI error report” : 0 failed files, 2 late 214s (both resent).', 'ai'],
        [5, 'Jordan Reyes', 'Live! First production 204 accepted with a 990 in 40 seconds.'],
      ],
    }),
    build({
      partner: 'Sunshine Grocery', kind: 'EDI', connection: 'SFTP', owner: 'Morgan Silva',
      startedDaysAgo: 70, phase: 'live', sets: SET_IDS,
      setStatus: { default: 'Live' },
      quietDays: 3,
      contacts: [{ name: 'Morgan Silva', role: 'Integration analyst (owner)', company: 'Our team', email: 'morgan.silva@ourco.example', escalate: true }],
      notes: [[3, 'Morgan Silva', 'Hypercare exit signed off. Handed to production support.']],
    }),
  ];
}
