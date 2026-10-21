// The tracker's vocabulary and rules: phases, transaction sets, the milestone
// template every new integration starts from, and how "dragging" is decided.
// The AI context file (public/ai-context.md) describes these same rules, so keep
// the two in step when changing anything here.

export const PHASES = [
  { id: 'documents', name: 'Kickoff & documents', short: 'Documents' },
  { id: 'mapping', name: 'Mapping', short: 'Mapping' },
  { id: 'testing', name: 'Testing', short: 'Testing' },
  { id: 'training', name: 'Training', short: 'Training' },
  { id: 'deployment', name: 'Deployment', short: 'Deployment' },
  { id: 'hypercare', name: 'Hypercare', short: 'Hypercare' },
  { id: 'live', name: 'Live', short: 'Live' },
];
export const phaseIndex = (id) => PHASES.findIndex((p) => p.id === id);
export const phaseName = (id) => PHASES.find((p) => p.id === id)?.name ?? id;

export const SETS = {
  204: { name: 'Load tender', note: 'Shipper → broker/carrier' },
  990: { name: 'Tender response', note: 'Accept or decline the 204' },
  997: { name: 'Functional ack', note: 'Confirms each file was received' },
  214: { name: 'Shipment status', note: 'Pickup, in transit, delivered' },
  210: { name: 'Freight invoice', note: 'Billing for the load' },
};
// In the order a load moves through them. (Object.keys would sort these numerically.)
export const SET_IDS = ['204', '990', '997', '214', '210'];

// Each transaction set moves through these, left to right.
export const SET_STATUSES = ['Not started', 'Mapping', 'Testing', 'Certified', 'Live'];

export const CONNECTIONS = ['AS2', 'SFTP', 'VAN', 'REST API', 'Webhook'];
export const DOC_STATUSES = ['Needed', 'Requested', 'Received', 'Approved'];

// Default documents to gather. EDI and API integrations need slightly different paperwork.
export function documentTemplate(kind) {
  const common = ['Kickoff deck / scope', 'Contact & escalation list', 'Test plan', 'Partner sign-off (go-live approval)'];
  const specific =
    kind === 'API'
      ? ['API documentation', 'Sandbox credentials', 'Production credentials', 'Webhook / callback URLs']
      : ['EDI implementation guide', 'Connection details (AS2/SFTP/VAN)', 'ISA/GS IDs & qualifiers (test + prod)', 'Code list crosswalk (stops, statuses, accessorials)'];
  return [...specific, ...common];
}

// Milestones per phase. Day offsets are from the kickoff date and set the default due dates.
const MILESTONE_TEMPLATE = [
  ['documents', 'Kickoff call held', 0],
  ['documents', 'Spec / implementation guide received', 5],
  ['documents', 'Connectivity details exchanged', 7],
  ['documents', 'Test IDs and qualifiers confirmed', 9],
  ['mapping', 'Maps built for every in-scope set', 16],
  ['mapping', 'Code lists and references agreed', 18],
  ['mapping', 'Mapping spec signed off by partner', 21],
  ['testing', 'Connectivity test passed', 23],
  ['testing', 'All in-scope sets tested end to end', 30],
  ['testing', 'Partner certification sign-off', 33],
  ['training', 'Operations team trained', 36],
  ['training', 'Billing team trained', 37],
  ['training', 'Support runbook published', 38],
  ['deployment', 'Production IDs / endpoints switched', 40],
  ['deployment', 'Go-live date confirmed with partner', 40],
  ['deployment', 'First production load processed', 42],
  ['hypercare', 'Daily error monitoring (2 weeks)', 56],
  ['hypercare', '997 rejects and failed files reviewed', 56],
  ['hypercare', 'Hypercare exit sign-off', 57],
];

export function milestoneTemplate(kickoff, uid) {
  return MILESTONE_TEMPLATE.map(([phase, name, offset]) => ({
    id: uid('m'), phase, name, due: addDays(kickoff, offset), done: false, doneAt: null,
  }));
}

// ---------- Dates (all plain YYYY-MM-DD strings, local time) ----------
export function today() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
const toDate = (s) => new Date(`${s}T12:00:00`);
export function addDays(s, n) {
  const d = toDate(s);
  d.setDate(d.getDate() + n);
  return d.toISOString().slice(0, 10);
}
/** Moves a date by n weekdays (negative goes back), skipping Saturdays and Sundays. */
export function addBusinessDays(s, n) {
  const d = toDate(s);
  const step = n < 0 ? -1 : 1;
  for (let left = Math.abs(n); left > 0; ) {
    d.setDate(d.getDate() + step);
    if (d.getDay() !== 0 && d.getDay() !== 6) left--;
  }
  return d.toISOString().slice(0, 10);
}
/** Weekdays from a to b (positive when b is later). Weekends don't count toward "late". */
export function businessDaysBetween(a, b) {
  if (!a || !b) return 0;
  const sign = a <= b ? 1 : -1;
  let [from, to] = sign > 0 ? [toDate(a), toDate(b)] : [toDate(b), toDate(a)];
  let n = 0;
  while (from < to) {
    from.setDate(from.getDate() + 1);
    const day = from.getDay();
    if (day !== 0 && day !== 6) n++;
  }
  return n * sign;
}
export function formatDate(s) {
  if (!s) return '—';
  return toDate(s).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

// ---------- Health: is this integration dragging? ----------
// These thresholds are the escalation policy. The AI context file repeats them.
export const RULES = {
  atRiskOverdue: 1, // any milestone 1+ business day late → At risk
  escalateOverdue: 3, // any milestone 3+ business days late → Escalate
  staleAtRisk: 5, // no activity for 5 business days → At risk
  staleEscalate: 8, // no activity for 8 business days → Escalate
  goLiveWindow: 5, // go-live within 5 business days with earlier phases unfinished → At risk
};

export function health(project, on = today()) {
  if (project.phase === 'live') return { level: 'done', label: 'Live', reasons: [] };
  const reasons = [];
  let level = 'ok';
  const bump = (l) => {
    if (l === 'escalate' || (l === 'risk' && level === 'ok')) level = l;
  };

  const overdue = project.milestones
    .filter((m) => !m.done && m.due && m.due < on)
    .map((m) => ({ ...m, late: businessDaysBetween(m.due, on) }))
    .filter((m) => m.late >= RULES.atRiskOverdue)
    .sort((a, b) => b.late - a.late);
  for (const m of overdue) {
    reasons.push(`“${m.name}” is ${m.late} business day${m.late === 1 ? '' : 's'} late (due ${formatDate(m.due)})`);
    bump(m.late >= RULES.escalateOverdue ? 'escalate' : 'risk');
  }

  const quiet = businessDaysBetween(project.lastActivity, on);
  if (quiet >= RULES.staleAtRisk) {
    reasons.push(`No activity for ${quiet} business days`);
    bump(quiet >= RULES.staleEscalate ? 'escalate' : 'risk');
  }

  const toGoLive = businessDaysBetween(on, project.targetGoLive);
  const unfinishedBeforeDeploy = project.milestones.some((m) => !m.done && phaseIndex(m.phase) < phaseIndex('deployment'));
  if (project.targetGoLive && toGoLive >= 0 && toGoLive <= RULES.goLiveWindow && unfinishedBeforeDeploy) {
    reasons.push(`Go-live is in ${toGoLive} business days with earlier phases unfinished`);
    bump('risk');
  }

  const label = { ok: 'On track', risk: 'At risk', escalate: 'Escalate' }[level];
  return { level, label, reasons, overdue };
}

export function progress(project) {
  const total = project.milestones.length;
  const done = project.milestones.filter((m) => m.done).length;
  return { done, total, pct: total ? Math.round((done / total) * 100) : 0 };
}

// ---------- Escalation email ----------
export function escalationEmail(project, on = today()) {
  const h = health(project, on);
  const to = project.contacts.filter((c) => c.escalate && c.email);
  const subject = `[Escalation] ${project.partner} ${project.kind} integration: ${h.overdue.length ? `${h.overdue.length} milestone${h.overdue.length === 1 ? '' : 's'} overdue` : 'stalled'}`;
  const lines = [
    `Hi all,`,
    ``,
    `The ${project.partner} ${project.kind} integration (${project.sets.map((s) => s.id).join('/')}) is behind and needs attention.`,
    ``,
    `Current phase: ${phaseName(project.phase)}`,
    `Target go-live: ${project.targetGoLive ? formatDate(project.targetGoLive) : 'not set'}`,
    ``,
    `What's dragging:`,
    ...h.reasons.map((r) => `  • ${r}`),
    ``,
    `What we need:`,
    ...h.overdue.slice(0, 5).map((m) => `  • ${m.name}: an owner and a new date by end of day ${formatDate(addDays(on, 2))}`),
    ...(h.overdue.length ? [] : ['  • A quick status update and the next step, by reply']),
    ``,
    `Thanks,`,
    project.owner || '',
  ];
  return { to, subject, body: lines.join('\n') };
}
