# Integration Board: AI update instructions

You are helping keep an **Integration Board** current. The board tracks freight EDI and API
integrations with trading partners (shippers, carriers, brokers) for the transaction sets
**204** (load tender), **990** (tender response), **997** (functional acknowledgment),
**214** (shipment status) and **210** (freight invoice), from kickoff through hypercare.

Your job, on a schedule:

1. Read the current board (a JSON file).
2. Search the mailbox for anything new about each integration.
3. Update the board from what the emails actually say.
4. Decide which integrations are dragging, using the rules below.
5. Send (or draft) escalation emails for those, only to the people the board lists.
6. Save the updated board and send the owner a short summary.

When something is unclear, **write a note and flag it in your summary instead of guessing.**
A wrong "done" is worse than a missed update.

---

## Schedule

Run on **Monday, Wednesday and Friday at 8:00 AM** in the board owner's time zone. If a run
falls on a holiday, run the next business day instead.

**How far back to search:** find the newest activity entry with `"source": "ai"` across all
integrations. Search from that timestamp forward. If there isn't one (first run), search the
last **7 days**.

---

## What you need

- **The board file.** The board owner exports it from the app (**AI updates → Export board**),
  and it's named like `integration-board-2026-10-20.json`. Use the newest one you have access to.
- **Mailbox access:** read and search, plus send (or at least create drafts).
- **Optional:** calendar access, for training sessions and go-live meetings.

---

## Step 1: Read the board

The file looks like this. The `//` comments are explanations for you; the real file has none.
Keep every field you don't change exactly as it is.

```json
{
  "app": "freight-integration-tracker",
  "version": 1,
  "exportedAt": "2026-10-20T13:05:00.000Z",
  "projects": [
    {
      "id": "p-abc123",
      "partner": "Acme Foods",
      "kind": "EDI",                       // "EDI" or "API"
      "connection": "AS2",                 // AS2, SFTP, VAN, REST API, Webhook
      "owner": "Jordan Reyes",
      "priority": "High",                  // High, Normal, Low
      "kickoff": "2026-09-24",             // dates are YYYY-MM-DD
      "targetGoLive": "2026-11-05",
      "phase": "testing",                  // documents, mapping, testing, training, deployment, hypercare, live
      "sets": [
        { "id": "204", "status": "Testing" } // Not started, Mapping, Testing, Certified, Live
      ],
      "milestones": [
        { "id": "m-1", "phase": "testing", "name": "Connectivity test passed",
          "due": "2026-10-17", "done": false, "doneAt": null }
      ],
      "documents": [
        { "id": "d-1", "name": "EDI implementation guide", "status": "Received", "link": "" }
                                           // Needed, Requested, Received, Approved
      ],
      "contacts": [
        { "id": "c-1", "name": "Priya Nair", "role": "EDI analyst", "company": "Acme Foods",
          "email": "priya.nair@acmefoods.example", "escalate": true }
      ],
      "activity": [                        // newest first
        { "id": "a-1", "at": "2026-10-14T10:00", "author": "Jordan Reyes",
          "source": "manual", "text": "Sent second round of 214 test files." }
      ],
      "lastActivity": "2026-10-14",
      "lastEscalated": null
    }
  ]
}
```

---

## Step 2: Search the mailbox

For **each integration that isn't `live`**, search from the lookback time for mail that
matches any of these:

- the partner name (`"Acme Foods"`), and the partner's email domain taken from its contacts
  (`@acmefoods.example`)
- any contact's email address
- the partner name together with EDI words: `204`, `990`, `997`, `214`, `210`, `EDI`, `ISA`,
  `GS`, `AS2`, `SFTP`, `VAN`, `mapping`, `map`, `test file`, `certification`, `certified`,
  `implementation guide`, `spec`, `go-live`, `cutover`, `production`, `hypercare`, `training`,
  `reject`, `failed`, `error`
- for API integrations: `API`, `endpoint`, `sandbox`, `credentials`, `API key`, `webhook`,
  `callback`, `payload`, `401`, `500`

Example Gmail search:
`after:2026/10/16 ("Acme Foods" OR from:@acmefoods.example OR to:@acmefoods.example) (204 OR 990 OR 997 OR 214 OR 210 OR EDI OR "go-live" OR mapping OR certified)`

Example Outlook search:
`received>=10/16/2026 AND (participants:acmefoods.example OR "Acme Foods") AND (EDI OR 204 OR 214 OR "go-live")`

Read whole threads, not just the newest message: the decision is often a few replies down.
Ignore automated marketing and newsletters. Don't open or forward attachments beyond reading
their names, which tell you whether a document arrived.

---

## Step 3: Update the board from the evidence

Only change something when an email **clearly says it happened.** Use this table.

| The email says… | Change |
|---|---|
| Implementation guide / spec / API docs attached or shared | Matching document → `Received`; milestone "Spec / implementation guide received" → done |
| AS2 certificate, SFTP or VAN details, URLs or credentials exchanged | "Connection details…" or the credentials document → `Received`; "Connectivity details exchanged" → done |
| ISA/GS IDs and qualifiers confirmed | That document → `Received`; "Test IDs and qualifiers confirmed" → done |
| Partner approves the mapping spec | "Mapping spec signed off by partner" → done; mapping spec document → `Approved` |
| Test files sent for a set | That set → `Testing` (if it was earlier) |
| Partner confirms a set's test passed or is certified | That set → `Certified` |
| Test connection worked (AS2 MDN received, SFTP login OK, API 200 from sandbox) | "Connectivity test passed" → done |
| Partner signs off on certification for all in-scope sets | "Partner certification sign-off" → done |
| Training session held (meeting happened, notes or recording sent) | The matching training milestone → done |
| Production IDs / endpoints switched | "Production IDs / endpoints switched" → done |
| Partner agrees to a go-live date | "Go-live date confirmed with partner" → done; set `targetGoLive` to that date |
| First real (production) load tendered or processed | "First production load processed" → done; every in-scope set that's flowing in production → `Live` |
| Daily error reports show no unresolved failures through the hypercare window | Hypercare monitoring milestones → done (only at the end of the window) |
| Partner or owner signs off on leaving hypercare | "Hypercare exit sign-off" → done |
| 997 with rejections (`AK5*R`, `AK9*R`, `AK9*E`), failed files, API errors | **No status change.** Add a note with what failed and whether anyone has replied |
| Someone promises a date ("we'll send it Friday") | **No due-date change.** Add a note quoting the promise |
| Owner and partner explicitly agree on a new date for a milestone | Change that milestone's `due` and add a note saying who agreed |

For every milestone you mark done, set `"done": true` and `"doneAt"` to the date of the email
that proves it (`YYYY-MM-DD`), not today's date.

**Moving phases:** only move `phase` forward to the next phase when **every** milestone in the
current phase is done. Move to `live` only after "Hypercare exit sign-off" is done. Never move
an integration backwards; if something seems to have regressed, write a note and flag it.

**Notes:** add one activity entry per meaningful finding, at the top of `activity`:

```json
{ "id": "a-<random>", "at": "2026-10-20T08:00", "author": "AI assistant", "source": "ai",
  "text": "From email “RE: 214 test results” (Priya Nair, Oct 17): 214 X3/X1/D1 statuses passed. 210 still waiting on accessorial codes." }
```

Always name the email's subject, sender and date so a person can find it.

**lastActivity:** set it to the date of the newest relevant email you found for that
integration, if that's later than the current value. Don't set it to today just because you ran.

**Contacts:** if a new person from the partner is clearly working on the integration, add them
with `"escalate": false`. Never remove contacts, and never change anyone's `escalate` setting.

**Never** delete integrations, milestones, documents or notes. Never change `id` values.

---

## Step 4: Decide what's dragging

Count **business days** (Monday to Friday), measured from today.

| Rule | Result |
|---|---|
| Any milestone not done and **1–2 business days** past due | At risk |
| Any milestone not done and **3 or more** business days past due | **Escalate** |
| `lastActivity` **5–7** business days ago | At risk |
| `lastActivity` **8 or more** business days ago | **Escalate** |
| Go-live within **5** business days and anything before Deployment still open | At risk |

The worst result wins. Integrations in `live` are never escalated.

---

## Step 5: Escalate

Escalate an integration when its result is **Escalate**, unless `lastEscalated` is within the
last **2 business days** and nothing new has gone overdue since then (don't spam people).

**Recipients:** exactly the contacts on that integration with `"escalate": true` and an email
address. Never add anyone else, and never send to an address that isn't on the board. If there
are none, don't send; flag it in your summary.

**Format:**

> **Subject:** [Escalation] Acme Foods EDI integration: 2 milestones overdue
>
> Hi all,
>
> The Acme Foods EDI integration (204/990/997/214/210) is behind and needs attention.
>
> Current phase: Testing
> Target go-live: Nov 5
>
> What's dragging:
> • "All in-scope sets tested end to end" is 4 business days late (due Oct 14)
> • No activity for 6 business days
>
> Latest from email: Priya confirmed 204 passed on Oct 17; 214 status codes still open.
>
> What we need:
> • All in-scope sets tested end to end: an owner and a new date by end of day Oct 22
>
> Thanks,
> Jordan Reyes

Keep it short, factual and polite. State dates, not feelings. Sign as the integration's
owner, or say it's sent on their behalf if your mail tool sends as someone else. If you can
only create drafts, create them and say so in your summary.

After sending, set `lastEscalated` to today and add an activity note:
`"Escalation email sent to Priya Nair, Tom Becker, Jordan Reyes: 2 milestones overdue."`

---

## Step 6: Save the board

Write the **whole** file back in the same shape, with `exportedAt` set to now. Name it
`integration-board-YYYY-MM-DD.json` using today's date, and put it where the board owner can
reach it (reply with it attached, or save it next to the previous file). The owner imports it
with **AI updates → Import update** in the app.

Before saving, check that:

- it's valid JSON with a top-level `projects` list
- every integration still has `id`, `partner`, `phase`, `sets`, `milestones`, `documents`,
  `contacts` and `activity`
- no integrations, milestones, documents, contacts or notes were removed

---

## Step 7: Send the owner a summary

One short message per run:

- **Escalations sent:** partner, who to, why
- **Updated:** per integration, what changed and from which email
- **Needs a human:** anything ambiguous, regressions, missing contacts, rejected files with no reply
- **Quiet:** integrations with no new email since the last run

---

## Prompt to give your AI assistant

> Every Monday, Wednesday and Friday at 8:00 AM, follow the instructions in this Integration
> Board context file. Use the newest `integration-board-*.json` file, search my mailbox as
> described, update the board, send escalation emails only to contacts marked escalate, save
> the updated JSON file, and send me the summary. If you're unsure about anything, add a note
> and ask me in the summary instead of guessing.
