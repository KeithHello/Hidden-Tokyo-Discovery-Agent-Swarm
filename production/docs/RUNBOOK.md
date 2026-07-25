# Production Runbook

## Local verification

```powershell
cd production
npm.cmd install
npm.cmd test
npm.cmd run build
npm.cmd run dev
```

Open `http://127.0.0.1:4173`. If that port is busy, set `PORT` to another local port. The same Worker-compatible API is available locally and in the packaged build.

## Environment

Copy `.env.example` to the deployment environment and set secrets only on the server. The minimum configuration for the full Partner pipeline is:

- `DAYTONA_API_KEY` and `DAYTONA_API_URL`
- `DASHSCOPE_API_KEY`
- `GMI_API_KEY` and `GMI_MODEL`
- `AIAND_API_KEY` and `AIAND_MODEL`

Nosana is optional and must be explicitly enabled with `USE_NOSANA=true`. Never commit a real `.env` file, API key, bearer token, or sandbox credential.

## Pre-demo checklist

1. Run `npm.cmd test` and `npm.cmd run build`.
2. Run `npm.cmd run partner:smoke` and confirm the expected provider states.
3. Open `/api/health` and `/api/partner-health` from the deployed URL.
4. Submit one discovery run for 吉祥寺 / 90 minutes / quiet.
5. Confirm the result includes source URLs, fetch status, verification status, route stops, and a Partner Trace.
6. If any provider is not configured, keep the explicit fallback label in the recording rather than describing it as a live provider result.

## Operational behavior

- The UI starts a run with `POST /api/discover` and polls `GET /api/runs/:id`.
- Source fetch timeout is bounded; an unavailable source becomes `error` or falls back to a cached/local candidate.
- Daytona, Qwen, GMI, ai&, and Nosana failures are isolated into the run trace.
- The core route remains usable in local fallback mode when external credentials or optional services are unavailable.
- The API returns sanitized status objects and never returns environment variables.
