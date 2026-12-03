# EDI Integration Board

A simple board for keeping track of EDI work: **projects, workstreams and INCs**, placed by
**phase**, so anyone can see at a glance where each one is.

Built from feedback on the first version: no 19-step milestone plans and no "in dev / in
progress" statuses. The work is mostly done by partners and BitFreighter, so each item just
needs a phase, a light, who has the next move, and quick notes.

- **Board and list views.** On the board, each phase is a column and you drag cards between
  them. The list shows everything in one table, with the phase and light editable in the row.
- **Phases you can rename.** They start as Documents → BitFreighter mapping → Testing → Broker
  training → Deployment → Hypercare → Live. Every card shows a small phase track so you can see
  how far along it is. Change the phases in **Settings**.
- **On track / At risk / Escalate** light on every item, set by hand, with counts in the header.
- **Transaction sets with a status each**: 204, 990, 997, 214, 210 and **3PP** (third party
  portal: sending load image documents such as BOLs, PODs and invoice PDFs to the customer's
  portal). Each set is Not started (grey), Started (amber) or Finished (green). Click a chip on a
  card to move it along.
- **Owner** on every card and list row, with an owner filter (you're listed first).
- **Waiting on**: IEL, BitFreighter, Partner, Dev team or Nobody.
- **Quick notes.** The note button on every card and row opens a small box: type an update,
  press Ctrl+Enter, and you're done without opening the item.
- **Drill-in** with the phase stepper and light always at the top, and tabs:
  - **Overview**: add a note, the last 3 updates, set statuses, and the key fields.
  - **Transaction sets**: what's in scope and where each one stands. 3PP items also get the
    portal, connection (SFTP/API/portal upload), filename rule, document label mapping, and the
    testing status of each image document.
  - **Documents**: paperwork to gather, Needed → Requested → Received → Approved, with links.
  - **Contacts**: partner and vendor contacts, with escalation contacts marked.
  - **Activity**: every note and change.
- **Atlas links**: each item holds its Atlas ticket (WKS/PRJ/INC) and linked DEV tickets.

This is a demo of how the board should work. The plan is for it to live in Atlas, with Atlas's
styling and real ticket links.

Data stays in your browser (localStorage). Export and import JSON from Settings. The sample
partners, people and ticket numbers are made up. Don't put credentials in it: share those
with Bitwarden Send.

## Run it

```
npm install
npm run dev      # http://localhost:5173
npm run build    # static files in dist/
```

Made with AI assistance (Claude Code).
