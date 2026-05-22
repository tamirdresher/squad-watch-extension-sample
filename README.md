# Squad Watch Extension Sample: Customer Success Ops

This repo demonstrates the external `squad watch` capability feature using a non-programming **Customer Success Squad**.

Instead of building code, this Squad runs a customer-success operating loop:

- check account health before spending agent time;
- route new customer tickets by tier, severity, and region;
- draft customer follow-ups after work is executed;
- produce a renewal-risk digest during housekeeping;
- skip an optional CRM sync when its integration is not configured;
- prove that external capabilities cannot replace built-in capabilities.

The point is simple: `squad watch` extensions are not just for CI, PRs, and code automation. They are a phase-based automation seam for any repeatable workflow.

## Real-world scenario

The sample models a Customer Success team that has a queue of customer signals:

| Signal | Example |
|---|---|
| Account health | Northwind Traders is red with a renewal in 40 days. |
| Support ticket intake | A strategic EMEA customer has a critical executive escalation. |
| Post-work follow-up | Customer-facing drafts are prepared after work is done. |
| Renewal risk | Accounts over a configured risk threshold are summarized. |
| CRM hygiene | A sync step is configured, but skipped unless the webhook exists. |

This is intentionally business-facing. A customer-success team may not want to build a full agent framework application just to add "one more step" around a watch loop. Sometimes a small script-like capability is the right amount of engineering.

## The Customer Success Squad

| Agent | Role | What they do |
|---|---|---|
| Avery | Account Health Lead | Checks account health before the watch round starts. |
| Priya | Support Triage Lead | Routes high-value tickets to the right owner. |
| Marco | Renewal Risk Lead | Watches renewal dates, risk scores, and executive escalation needs. |
| Nina | Customer Comms Lead | Drafts concise follow-ups after work is executed. |
| Dana | CRM Hygiene Lead | Keeps housekeeping outputs ready for downstream systems. |

## Feature being demonstrated

Squad `dev` supports external watch capabilities loaded from:

```text
.squad/capabilities/*.js
```

Each file default-exports a `WatchCapability` object with:

```js
export default {
  name: 'my-capability',
  description: 'What this does',
  configShape: 'boolean', // or 'object'
  requires: [],
  phase: 'post-execute',
  async preflight(context) {
    return { ok: true };
  },
  async execute(context) {
    return { success: true, summary: 'done' };
  },
};
```

## Covered extension options

| Option | Sample file |
|---|---|
| `pre-scan` phase | `.squad/capabilities/01-account-health-gate.js` |
| `post-triage` phase | `.squad/capabilities/02-ticket-intake-router.js` |
| `post-execute` phase | `.squad/capabilities/03-customer-follow-up-drafts.js` |
| `housekeeping` phase | `.squad/capabilities/04-renewal-risk-digest.js` and `05-optional-crm-sync.js` |
| `configShape: 'boolean'` | `01-account-health-gate.js`, `03-customer-follow-up-drafts.js` |
| `configShape: 'object'` | `02-ticket-intake-router.js`, `04-renewal-risk-digest.js`, `05-optional-crm-sync.js` |
| successful `preflight()` | account health, ticket intake, follow-up drafts, renewal digest |
| failed/skipped `preflight()` | optional CRM sync without `CUSTOMER_SUCCESS_CRM_WEBHOOK` |
| optional integration enabled path | optional CRM sync with `CUSTOMER_SUCCESS_CRM_WEBHOOK` set |
| sorted file loading | numbered capability filenames |
| built-in name conflict protection | `00-built-in-conflict-demo.js` tries and fails to replace `execute` |
| result summaries and structured `data` | all successful capabilities |

## Run the sample

```powershell
npm test
squad doctor
```

This runs:

```powershell
npm run validate
npm run demo
```

`validate` checks the capability contract:

- required fields exist;
- phases are valid;
- `.js` files load in sorted order;
- the intentional built-in `execute` conflict is skipped;
- config entries are present;
- the optional CRM integration is skipped when its env var is missing.

`demo` executes one local watch-like round and writes generated artifacts to:

```text
output/customer-follow-up-drafts.md
output/renewal-risk-digest.md
.squad/state/routed-customer-intake.json
```

## Enable the optional CRM demo

By default, `05-optional-crm-sync.js` is enabled in config but skipped by preflight because `CUSTOMER_SUCCESS_CRM_WEBHOOK` is not set.

To see it pass:

```powershell
$env:CUSTOMER_SUCCESS_CRM_WEBHOOK = 'https://example.invalid/webhook'
npm run demo
Remove-Item Env:\CUSTOMER_SUCCESS_CRM_WEBHOOK
```

That path is tested manually as part of the sample validation: the capability switches from a clean skip to a successful "would sync" result without changing source code.

## Validate with the real Squad CLI

This repo is also shaped as a real local Squad project. The sample includes `.squad/team.md`, agent charters, routing, decisions, casting metadata, and the Copilot discovery file so `squad doctor` passes.

To see the actual CLI load the extensions:

```powershell
squad watch --execute --timeout 1 --log-file .squad/state/real-squad-watch-attempt.log
```

The installed CLI should report:

```text
Loading 6 external capability file(s) from .squad/capabilities/
External capability "execute" conflicts with built-in - skipped
Loaded external capability: account-health-gate
Loaded external capability: ticket-intake-router
Loaded external capability: customer-follow-up-drafts
Loaded external capability: renewal-risk-digest
Loaded external capability: optional-crm-sync
```

`squad watch --execute` is a long-running watcher, so stop it after the first poll when using it as a smoke test.

## Real Squad usage shape

In a real Squad repo, put your capability files in `.squad/capabilities/`, enable them in `.squad/config.json`, and run:

```powershell
squad watch --execute
```

The real Squad loader runs the same shape:

1. scan `.squad/capabilities/*.js`;
2. validate required fields;
3. skip built-in name conflicts;
4. run `preflight()`;
5. execute enabled capabilities by phase.

This sample includes its own tiny validation harness so it can be tested without requiring a locally linked unpublished `dev` build of Squad.
