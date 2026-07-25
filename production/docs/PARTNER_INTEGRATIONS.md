# Partner Integration Evidence

This document is the judge-facing map from each partner to the production code, endpoint, and demo evidence.

## Integration matrix

| Partner | Role | Code-level evidence | Runtime status in this workspace | Demo evidence |
|---|---|---|---|---|
| Daytona | Runtime Scout sandbox for public-source collection | `worker/providers/daytona.mjs`, called by `worker/orchestrator.mjs` | Adapter implemented; requires `DAYTONA_API_KEY` and `DAYTONA_API_URL` | `partnerTrace` records sandbox creation/execution; without credentials the UI explicitly shows `not_configured` |
| Qwen Cloud | Runtime extraction and Japanese recommendation JSON | `worker/providers/qwen.mjs` | Adapter implemented; requires `DASHSCOPE_API_KEY` | Trace records model step and parsed extraction; without credentials the local source-backed fallback remains usable |
| GMI Cloud | Runtime field-level verification | `worker/providers/gmi.mjs` | Adapter implemented; requires `GMI_API_KEY` and `GMI_MODEL` | Candidate cards expose `verified`/`uncertain` evidence; no provider is marked connected before a real API call |
| ai& | Runtime route planning and Japanese reason generation | `worker/providers/aiand.mjs` | Adapter implemented; requires `AIAND_API_KEY` and `AIAND_MODEL` | Route result records the planner step and latency; local fallback is labeled when credentials are absent |
| Nosana | Optional P1 image/deployment path | `worker/providers/nosana.mjs` | Adapter implemented and opt-in via `USE_NOSANA=true`; not on the blocking route | Trace records `skipped`, `submitted`, or `error`; the main discovery flow does not depend on queue availability |
| Qoder | Build-time development and repository evidence | `package.json`, `vite.config.mjs`, `README.md` | Used as the development/build partner in the submission narrative; not a runtime API | `npm run build`, tests, and this repository provide the verifiable build evidence |

## Endpoints

| Endpoint | Purpose |
|---|---|
| `GET /api/health` | Deployment and API liveness |
| `GET /api/partner-health` | Sanitized provider state; never returns secrets |
| `POST /api/discover` | Starts a discovery run and returns a run ID |
| `GET /api/runs/:id` | Polls source, extraction, verification, route, and trace state |

## Truthful status rules

- A provider is `connected` only after its adapter has completed a real API call.
- Missing credentials are reported as `not_configured`; they are not replaced with a fake success.
- Public source fetches are labeled `live`, `cached`, or `error`.
- If the Partner keys are absent, the product still demonstrates the real user journey with live public sources and deterministic local fallback. The UI calls this `live_sources_local_fallback`.
- No browser code contains a Partner secret. All provider calls are server-side under `worker/providers/`.

## Verification commands

```powershell
cd production
npm.cmd test
npm.cmd run build
npm.cmd run partner:smoke
```

`partner:smoke` prints only configuration state. It does not expose environment values or pretend that an unconfigured adapter is connected.
