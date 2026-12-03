// Sample items so the board isn't empty on first open. All partners, people and
// ticket numbers here are made up.
import { DEFAULT_PHASES, uid } from './model.js';

const hoursAgo = (h) => new Date(Date.now() - h * 3600000).toISOString();
const note = (h, text, by = 'Me') => ({ id: uid('a'), kind: 'note', at: hoursAgo(h), by, text });
const moved = (h, from, to) => ({ id: uid('a'), kind: 'phase', at: hoursAgo(h), by: 'Me', text: `Moved from ${from} to ${to}` });

const item = (o) => ({
  id: uid('i'),
  owner: 'Me',
  waitingOn: 'Nobody',
  light: 'green',
  scope: [],
  threePP: null,
  atlasRef: '',
  devRefs: '',
  goLive: '',
  nextStep: '',
  createdAt: hoursAgo(24 * 30),
  ...o,
});

export function seedState() {
  return {
    phases: DEFAULT_PHASES,
    me: 'Me',
    items: [
      item({
        name: 'Northwind Foods: 204/990/214/210',
        partner: 'Northwind Foods',
        type: 'workstream',
        phase: 'bf-mapping',
        waitingOn: 'BitFreighter',
        scope: ['204', '990', '997', '214', '210'],
        atlasRef: 'WKS-100101',
        nextStep: 'BitFreighter to finish the 214 status code crosswalk',
        activity: [note(26, 'Spec and test IDs sent to BitFreighter.'), moved(25, 'Intake & specs', 'BitFreighter mapping')],
      }),
      item({
        name: 'Ridgeway Audit: 210 + 3PP',
        partner: 'Ridgeway Audit',
        type: 'workstream',
        phase: 'doc-testing',
        light: 'yellow',
        waitingOn: 'Partner',
        scope: ['210', '3pp'],
        atlasRef: 'WKS-100102',
        devRefs: 'DEV-200310',
        nextStep: 'Partner to confirm they received the test BOL on their SFTP',
        threePP: {
          portal: 'Ridgeway document portal',
          connection: 'SFTP',
          filename: '{PO}_{DOCTYPE}.pdf (no send time)',
          labelMap: 'BOL → BL, POD → PD',
          docs: [
            { type: 'BOL', status: 'Sent' },
            { type: 'POD', status: 'Not sent' },
            { type: 'Customer invoice PDF', status: 'Confirmed by partner' },
          ],
        },
        activity: [
          note(72, '210 certified. Starting document testing.'),
          moved(71, 'EDI testing', 'Document testing'),
          note(20, 'Resent the BOL with the PO-number filename. Waiting on partner to confirm.'),
        ],
      }),
      item({
        name: 'Summit Beverage LTL tenders',
        partner: 'Summit Beverage',
        type: 'project',
        phase: 'hypercare',
        scope: ['204', '990', '214'],
        atlasRef: 'PRJ-1042',
        goLive: '2026-11-24',
        nextStep: 'Spot-check a few loads in BitFreighter each morning',
        activity: [moved(240, 'Broker training', 'Hypercare'), note(30, 'Checked 6 loads in BF, all clean.')],
      }),
      item({
        name: 'Unmapped customer ID on tender',
        partner: 'Summit Beverage',
        type: 'incident',
        phase: 'bf-mapping',
        light: 'red',
        waitingOn: 'IEL',
        scope: ['204'],
        atlasRef: 'INC-300455',
        nextStep: 'Find which customer the new BitFreighter ID belongs to and send the mapping',
        activity: [note(3, 'Tender failed: customer ID not mapped in BitFreighter.')],
      }),
      item({
        name: 'Harbor Retail: 3PP to customer portal',
        partner: 'Harbor Retail',
        type: 'workstream',
        phase: 'intake',
        waitingOn: 'Partner',
        scope: ['3pp'],
        atlasRef: 'WKS-100107',
        nextStep: 'Waiting on SFTP credentials (share them by Bitwarden Send)',
        threePP: { portal: '', connection: 'SFTP', filename: '', labelMap: '', docs: [{ type: 'BOL', status: 'Not sent' }, { type: 'POD', status: 'Not sent' }] },
        activity: [note(50, 'Kickoff done. Partner wants BOL and POD.')],
      }),
      item({
        name: 'Lakeshore Paper: full EDI',
        partner: 'Lakeshore Paper',
        type: 'project',
        phase: 'broker-training',
        scope: ['204', '990', '997', '214', '210'],
        atlasRef: 'PRJ-1038',
        goLive: '2026-12-08',
        nextStep: 'Training session with the brokers on Thursday',
        activity: [moved(96, 'EDI testing', 'Broker training')],
      }),
      item({
        name: 'Cobalt Freight Pay: 210',
        partner: 'Cobalt Freight Pay',
        type: 'workstream',
        phase: 'edi-testing',
        light: 'yellow',
        waitingOn: 'Dev team',
        scope: ['210'],
        atlasRef: 'WKS-100104',
        devRefs: 'DEV-200298',
        nextStep: 'Dev fix for the invoice number in the B3 segment',
        activity: [note(48, 'Partner says the invoice number is wrong. Dev ticket raised.')],
      }),
      item({
        name: 'Granite Supply: 204/214',
        partner: 'Granite Supply',
        type: 'workstream',
        phase: 'live',
        scope: ['204', '214'],
        atlasRef: 'WKS-100088',
        goLive: '2026-10-30',
        activity: [moved(700, 'Hypercare', 'Live')],
      }),
    ],
  };
}
