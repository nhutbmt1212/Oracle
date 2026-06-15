# Auto-Pilot Verification Integration Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Integrate an optional fast syntax/type checker (like `tsc --noEmit` or `eslint`) directly into the `check_status` MCP tool so Auto-Pilot catches broken code before advancing tasks.

**Architecture:** We will extend the `/check-status` command to accept a `verifyCommand`. When provided, the Oracle engine will run it locally via `child_process.exec`. If the command fails, `check_status` will reject the code and return the error output, forcing the subagent to fix it.

**Tech Stack:** NodeJS (child_process), TypeScript

---

### Task 1: Update MCP Schema and Handler

**Files:**
- Modify: `oracle-mcp/tools.ts:22-38`
- Modify: `oracle-mcp/handler.ts:22-26`

- [ ] **Step 1: Add `verifyCommand` to `check_status` schema**

```typescript
// in oracle-mcp/tools.ts
  {
    name: 'check_status',
    description: 'Verify if the current project workspace diff strictly adheres to the active task scope. Optionally runs a verification command (like linting or tests).',
    inputSchema: {
      type: 'object',
      properties: {
        verifyCommand: { type: 'string', description: 'Optional terminal command to check syntax/tests (e.g. "npm run tsc -- --noEmit" or "npm run lint"). Keep it fast.' }
      }
    }
  },
```

- [ ] **Step 2: Update MCP Handler**

```typescript
// in oracle-mcp/handler.ts
        case 'check_status': {
          const text = await this.oracle.handleCommand('/check-status', args.verifyCommand || '');
          return { content: [{ type: 'text', text }] };
        }
```

### Task 2: Implement Execution Logic in Engine

**Files:**
- Modify: `src/extension.ts:40-50`

- [ ] **Step 1: Execute `verifyCommand` in extension**

```typescript
// in src/extension.ts under '/check-status'
      case '/check-status': {
        const verifyCommand = args[0];
        
        // 1. Run Verification Command if provided
        if (verifyCommand) {
          const { execSync } = require('child_process');
          try {
            execSync(verifyCommand, { cwd: this.controller['workspaceDir'], stdio: 'pipe' });
          } catch (error) {
            return `ALERT: Verification Command Failed!\n\nCommand: ${verifyCommand}\nError Output:\n${error.stdout?.toString()}\n${error.stderr?.toString()}`;
          }
        }

        // 2. Run Drift Check
        const diff = await this.watcher.getWorkspaceDiff();
        // ... (keep existing analyst code)
```

### Task 3: Update SKILL Template

**Files:**
- Modify: `scripts/skill-template.md`

- [ ] **Step 1: Instruct Auto-Pilot to use `verifyCommand`**

```markdown
If the user selects "Auto-Pilot":
You act as Project Manager. Loop:
1. Read manifest -> Identify task.
2. Delegate code generation to subagent.
3. Call `check_status` and provide a `verifyCommand` (e.g., `npm run lint` or `npx tsc --noEmit`) to catch syntax errors quickly without hanging.
4. If pass, call `advance_task`.
5. Repeat until done.
```
