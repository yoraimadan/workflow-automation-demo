# Maintenance desk | Routing and human review

The goal is to route clear issues while keeping ambiguous requests visible. The queue takes a unique ID and a description. A replaceable classifier returns untrusted output. Only recognized teams with confidence in [0.85, 1] can receive automatic assignments.

## Delivery decision

| Acceptance criterion | Evidence |
| --- | --- |
| Replays create no extra assignment | Duplicate and concurrent drain test |
| Uncertain or invalid responses require a reviewer | Manual approval test |
| Adapter failures stop after three attempts | Failure budget and transient recovery tests |
| Measure misses against labeled fixtures | Label evaluation test and demo table |

**Result.** 5/5 tests passed. The keyword simulator matched 6/7 synthetic labels. Four requests were routed automatically and three went to review. M7, “Screen flicker”, was expected to go to IT. The simulator lacks a matching term, so a simulated reviewer assigns it to IT. The event history shows the transition. This is a regression fixture, not a measure of AI model accuracy.

**Scope and dependencies.** No model, account or API is required. The adapter is injected through the Classifier interface. Reviewers own ambiguous assignments. The demo retains events in memory only. For a real rollout, schedule durable storage and access control before a pilot, add adapter timeouts, then validate a larger independent sample with a service lead. Release decision: demonstration only.

## Reproduce locally

Use Node.js 24 (verified on 24.24.0) and npm from this directory. Installation downloads the locked packages. Tests and examples run locally.

```sh
npm ci --ignore-scripts
npm run check
npm test
npm run demo
```

Independent TypeScript demonstration with synthetic inputs. Developed with OpenAI Codex assistance. Automated checks completed. Human review pending.
