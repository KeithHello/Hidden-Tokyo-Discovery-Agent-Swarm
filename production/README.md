# Hidden Tokyo Production

## Status

This is the isolated production implementation of Hidden Tokyo. It is intentionally separate from the existing prototypes.

The current implementation provides:

- a production Web experience for setting a Tokyo exploration route;
- a Worker-compatible API with run states and Partner Trace;
- public-source collection with explicit live/cached/degraded status;
- server-side adapters for Daytona, Qwen Cloud, GMI Cloud, ai&, and Nosana;
- a deterministic local fallback so the product remains inspectable before Partner credentials are configured;
- build, local preview, Sites packaging, and contract tests.

Partner adapters only report `connected` after a real provider call succeeds. Missing credentials are surfaced as `not_configured`; they are never represented as successful Partner usage.

## Immutable References

The following existing prototypes are read-only references:

- `../prototype-web/`
- `../prototype-mobile/`
- `../prototype.html`

Future production work must not modify these prototypes or import their source files as runtime dependencies.

## Production Boundary

All future production implementation will live under this directory:

```text
production/
  src/                    # Web application
  worker/                 # API, orchestrator, scouts, provider adapters
  tests/                  # Worker and contract tests
  scripts/                # Local server and Sites packaging
  public/                 # Static assets
  docs/                   # Integration evidence and runbook
```

The implementation sequence, Partner responsibilities, acceptance criteria, and demo requirements are defined in:

- `../HACKATHON_PARTNER_DEVELOPMENT_PLAN.md`

## Immutable References

The following existing prototypes remain read-only references:

- `../prototype-web/`
- `../prototype-mobile/`
- `../prototype.html`

Production does not import their source files at runtime.
