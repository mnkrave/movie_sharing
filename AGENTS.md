# Repository Security, Anti-Bloat & Pull Request Policy

This repository enforces a strict **Pull Request + Autonomous Quad-Agent Review (`agents.py`)** workflow:

1. **No Direct Pushes to `main`:** All code changes must be made on a feature/fix branch (`feat/*`, `fix/*`, `sec/*`, `chore/*`) and submitted via a GitHub Pull Request.
2. **Mandatory Quad-Agent Audit (`agents.py`):** Whenever the user asks to commit, push, create a Merge/Pull Request, or review changes, activate the `pr-security-review` skill (`.agents/skills/pr-security-review/SKILL.md`) and run `.agents/workflows/agents.py` via `run_workflow`:
   - **Pre-Flight Gate (0 LLM Tokens):** Computes a clean `git merge-base origin/main HEAD` diff (excluding lockfiles/binaries), runs deterministic checks (`tsc --noEmit`, `eslint --quiet`, `npm test`, `py_compile`, static pattern guards), builds a compact `lib/` symbol index, and dynamically routes only relevant agents.
   - **Agent 1 (`efficiency-reviewer.md`):** Eliminates AI code bloat, enforces DRY reuse against the `lib/` symbol index and `components/`, and triggers refactoring when `bloat_score > 3`.
   - **Agent 2 (`security-reviewer.md`):** Audits NextAuth session enforcement, Prisma IDOR/ownership, visibility scoping (`PRIVATE`/`FRIENDS`/`PUBLIC`), edge cache-leakage, schedule/signed-token auth, AI/public endpoint abuse, XSS/injection, and secret exposure.
   - **Agent 3 (`ui-ux-reviewer.md`):** Audits Desktop usability (`md+`), Mobile ergonomics & top-bar/bottom-nav discipline (`< md`), Warm-Paper Light / Deep-Cinema Dark token parity, and Anti-AI-Design craft.
   - **Agent 4 (`logic-reviewer.md`):** Audits functional correctness, one-hop caller/contract impact, async/state edge cases, Prisma & `.local-db.json` storage parity, and cache/state freshness.
3. **Automated GitHub & Vercel Quality Gates:** Every Pull Request must include all four agent reports in its description and pass all 5 required branch protection checks (`CodeQL SAST Analysis`, `Secret Scanning (Gitleaks)`, `Dependency Vulnerability Review`, `TypeScript & Security Audit`, and `Vercel`).
