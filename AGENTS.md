# Shedflare Anki – Agent Guidance

This repository is the standalone Shedflare Anki application. It must install, build, test, and deploy without another Shedflare checkout.

- Shared Shedflare dependencies must use released semver versions. Never commit `workspace:`, `file:`, `link:`, or sibling paths.
- Packed shared-package artifacts may be used only in disposable verification checkouts before an npm release exists.
- Use `vp` and the package scripts for Vite, formatting, linting, tests, and Alchemy commands.
- Use non-production stages for deployment proofs and destroy them after smoke testing.
- Do not change production resources or deploy to `prod` unless explicitly requested.
- Keep authentication owner-only. Do not add accounts, registration, tenants, or multi-user behavior.
- Do not add `as any`; validate external inputs at their boundaries.
