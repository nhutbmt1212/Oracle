# Clean Code & Quality Assurance Integration

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Inject "Clean Code", "Syntax Checking", and strict "Plan Adherence" guidelines into the AI's core memory so all generated code is high quality and bug-free.

**Architecture:** We will modify `rulesManager.ts` to expand the `.gemini/rules.md` file. By placing these strict directives here, *every* Subagent and *every* AI prompt natively inherits the mandate to write clean code, self-verify syntax, and double-check alignment with the task spec before handing the code over to the `check_status` gate.

**Tech Stack:** TypeScript

---

### Task 1: Enhance AI Core Rules (rulesManager.ts)

**Files:**
- Modify: `src/rulesManager.ts:20-22`

- [ ] **Step 1: Rewrite the Development Constraints block**

Update the template literal in `rulesManager.ts` to include robust quality rules:

```typescript
// src/rulesManager.ts (Lines 20-22)
    const rules = `# Active Project Oracle Task
    
**Current Task ID**: ${taskId}

## Development Constraints & Quality Control
1. **Scope Strictness**: You are ONLY allowed to work on the files and requirements specified in this specific task. Do not implement future features.
2. **Clean Code**: Write production-ready code. Use clear, descriptive variable names, follow SOLID principles, avoid magic numbers, and do not leave unused variables or messy console.logs.
3. **Plan Adherence**: Before concluding your work, double-check that your implementation perfectly satisfies EVERY requirement in the Task Instruction.
4. **Self-Verification**: You must actively prevent syntax errors. If working with TypeScript or compiled languages, ensure types are correct and no linting errors are introduced.

# Task ${taskId}:
`;
```

- [ ] **Step 2: Commit changes**
```bash
git add src/rulesManager.ts
git commit -m "feat: inject clean code and quality control constraints into rulesManager"
```
