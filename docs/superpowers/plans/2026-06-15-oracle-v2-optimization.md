# Oracle Engine V2: 10/10 Evolution & Token Optimization

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Upgrade Oracle Engine to 10/10 by adding DAG (Directed Acyclic Graph) for parallel task execution, Dynamic Scope Relaxation for flexibility, and aggressively minifying system prompts to save LLM tokens.

**Architecture:** 
1. **Token Minification:** We will compress `rulesManager.ts` output and `skill-template.md` to drastically reduce the context window cost.
2. **Dynamic Scope (Analyst):** Instead of a rigid failure, `analyst.ts` will allow specific utility overrides if the AI explicitly tags them.
3. **DAG (Controller):** `manifest.yaml` will support `dependsOn` arrays, enabling parallel subagent dispatches for independent tasks.

**Tech Stack:** TypeScript, LLM Prompt Engineering

---

### Phase 1: Token Audit & Minification

**Files:**
- Modify: `src/rulesManager.ts`
- Modify: `scripts/skill-template.md`

- [ ] **Step 1: Compress `rulesManager.ts`**
  - Minify the template string. Use abbreviations and remove verbose English. (e.g., `Dev Constraints` -> `[RULES] 1. No Scope Leak 2. Clean Code (SOLID) 3. Match Spec 100% 4. Pre-check syntax`).

- [ ] **Step 2: Compress `skill-template.md`**
  - Condense the Auto-Pilot instructions to save prompt tokens while maintaining strict flow.

### Phase 2: Dynamic Scope Relaxation

**Files:**
- Modify: `src/analyst.ts`

- [ ] **Step 1: Soft Warning implementation**
  - If drift is detected, return an alert that allows an override: `ALERT: Scope leak on [file]. Fix it OR if intentional, call modify_plan to add it to task scope.`

### Phase 3: DAG (Parallel Task Support)

**Files:**
- Modify: `src/controller.ts`

- [ ] **Step 1: Update Manifest Interface**
  - Add `dependsOn?: string[]` to the Task interface.

- [ ] **Step 2: Dynamic Task Resolution**
  - Instead of saving a single `currentTaskId`, compute `getReadyTasks()` which returns all pending tasks whose dependencies are met.
