---
name: pr-security-review
description: >-
  Autonomous Quad-Agent PR Review (Efficiency/Anti-Bloat + Security Auditor + Logic/Regression Reviewer + Desktop & Mobile UI/UX & Anti-AI-Design Reviewer) and Merge Request workflow for movie_sharing.
  Activate whenever the user wants to commit, push, open a Pull Request (Merge Request),
  review changes for code bloat/duplication, security vulnerabilities, logic/regression bugs, or Desktop/Mobile UI/UX quality, or merge code into main.
---

# Autonomous Quad-Agent PR, Anti-Bloat, Security, Logic & UI/UX Workflow (`agents.py`)

Follow this mandatory lifecycle before creating or merging any Pull Request (Merge Request) in `mnkrave/movie_sharing`.

## 1. Branch Enforcement
- **Never commit or push directly to `main`.**
- Always create a descriptive branch (`feat/<topic>`, `fix/<topic>`, `sec/<topic>`, or `chore/<topic>`) before committing changes.

## 2. Run the Quad-Agent Orchestrator (`agents.py`) via `run_workflow`
Before opening or updating a Pull Request, execute the multi-agent review & auto-refactor workflow:

```python
run_workflow(
    ScriptPath="/Users/lukasreinle/Coding/Movie_sharing/.agents/workflows/agents.py",
    Description="Run parallel Efficiency, Security, Logic & UI/UX Review loop",
    Args={"max_rounds": 2, "base_ref": "origin/main"}
)
```

Optional `Args`:
- `auto_refactor`: `True` (default) or `False` for a strictly read-only audit.
- `min_confidence`: `0.75` (default) minimum finding confidence required to trigger refactoring.
- `include_paths`: optional list of path prefixes to scope the review (e.g. `[".agents/"]`).
- `reviewer_type`: `"research"` (default, read-only sandbox) or `"self"`.

### What `agents.py` does automatically:
1. **Deterministic Pre-Flight & Scope Routing (0 LLM Tokens):**
   - Resolves `git merge-base <base_ref> HEAD` so newer `main` commits never appear as false deletions, excludes lockfiles/binaries, runs `npx prisma generate && npx tsc --noEmit`, `npx eslint --quiet`, `npm test` (Vitest), and `py_compile`, scans added diff lines for static security/UI anti-patterns, builds a compact `lib/` symbol index, and skips irrelevant agents automatically.
2. **Parallel Read-Only Quad-Agent Inspection:**
   - **Agent 1 ([efficiency-reviewer.md](../../agents/efficiency-reviewer.md), `flash`):** Checks against the `lib/` symbol index & `components/` for duplicate logic, missed helper reuse, and code bloat (`bloat_score` 1–10).
   - **Agent 2 ([security-reviewer.md](../../agents/security-reviewer.md), `pro`):** Audits NextAuth sessions, Prisma IDOR/ownership, visibility scoping (`PRIVATE`/`FRIENDS`/`PUBLIC`), edge cache-leakage, schedule/token auth, AI/public endpoint safety, XSS/injection, and secrets.
   - **Agent 3 ([ui-ux-reviewer.md](../../agents/ui-ux-reviewer.md), `flash`):** Audits Desktop (`md+`) usability, Mobile (`< md`) top-bar/bottom-nav discipline, safe-area & `44px` touch targets, Dual-Theme parity, and Anti-AI-Design craft (`design_debt_score` 1–10).
   - **Agent 4 ([logic-reviewer.md](../../agents/logic-reviewer.md), `pro`):** Audits functional correctness, one-hop caller/contract impact, async/state edge cases, Postgres vs. `.local-db.json` parity, and cache/state freshness.
3. **Grounded Confidence Filtering & Selective Closed-Loop Auto-Refactoring:**
   - Every finding requires exact `file`, `line_start`, verbatim `grounding_quote`, `severity`, and `confidence`. Only actionable findings (`confidence >= min_confidence` and above severity/score thresholds) trigger the Auto-Refactor Agent.
   - Enforces priority **`Security > Logic/Correctness > UI/UX > Efficiency`**, escalates the Auto-Refactor model to `pro` whenever Security or Logic fixes are included, verifies `tsc`/`eslint`/`py_compile` deterministically in Python afterward, and in Round 2+ re-runs only impacted agents with an Anti-Oscillation Ledger + Refactor Delta-Diff.
4. **Combined PR Report Generation:**
   - Outputs all 4 reports (**`## ⚡ Code Efficiency & Anti-Bloat Report`**, **`## 🛡️ Security Agent Audit Report`**, **`## 🧠 Logic, Correctness & Regression Report`**, **`## 🎨 Desktop & Mobile UI/UX & Anti-AI-Design Report`**), Pre-Flight/Verification metadata, Auto-Refactor history, and a Human-in-the-Loop warning for any `CRITICAL` finding.

## 3. GitHub Pull Request Lifecycle (`gh-authed.sh`)
Use `./.agents/skills/pr-security-review/scripts/gh-authed.sh` (which loads `GH_TOKEN` at runtime from the macOS Git credential keychain):

1. Verify build, lint, tests & types locally:
   ```bash
   npx prisma generate && npx tsc --noEmit && npx eslint --quiet && npm test
   ```
2. Push the feature branch to `origin`:
   ```bash
   git push -u origin <branch-name>
   ```
3. Open (or update) the Pull Request via `./.agents/skills/pr-security-review/scripts/gh-authed.sh pr create` and embed the complete output from `agents.py` (all 4 reports + orchestrator summary) in the PR description.
4. Wait for all 5 required GitHub & Vercel status checks (`CodeQL SAST Analysis`, `Secret Scanning (Gitleaks)`, `Dependency Vulnerability Review`, `TypeScript & Security Audit`, and `Vercel`) via `./.agents/skills/pr-security-review/scripts/gh-authed.sh pr checks` before merging.
