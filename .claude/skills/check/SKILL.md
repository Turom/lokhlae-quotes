---
name: check
description: Runs the same checks as GitHub on this computer (contract, backend, frontend) and fixes what fails. Use before saying that a change is done, or when Turom asks to check the project before a push.
---

# Check the project

1. From the root, run `./scripts/check.sh`. It needs Docker running. For a change that only touches the style of the frontend, `./scripts/check.sh --quick` is enough while working, but finish with the full one.
2. If it fails, find the cause and fix the code. Never make a check pass by weakening it: no deleted test, no disabled lint rule, no `--no-verify`.
   - "The Angular services were out of date": the script has already regenerated them. Only review the diff.
   - `ContractTests`: the API changed. Run `./gradlew generateApi` in `backend/`, then adapt the pages that use it.
3. Run it again until it passes.
4. Report what failed, what you changed, and the files that are not committed yet. Do not commit or push: Turom does it.
