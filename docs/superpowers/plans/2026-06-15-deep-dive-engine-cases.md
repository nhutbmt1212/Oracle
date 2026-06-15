# Project Oracle Engine Deep Dive Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.
> **CRITICAL RULE:** For every task, code must be tested and modified until tests reach 100% PASS. Do not proceed until tests pass.

**Goal:** Evolve the foundational Project Oracle engine components by implementing real-world scenarios, handling edge cases, and building concrete integration logic (e.g., actual AI diff parsing, complex Git state handling, and plan dependency shifts).

**Architecture:** Extend the existing classes in `src/`. `Watcher` will handle untracked files. `AnalystAI` will parse diff strings to validate against specific task scope rules. `Planner` will introduce task dependency graph (DAG) shifts. `ErrorFixer` will parse standard Node stack traces.

**Tech Stack:** TypeScript, Node.js, Vitest, YAML, Simple-Git.

---

### Task 1: Watcher - Handling Untracked Files

**Files:**
- Modify: `tests/watcher.test.ts`
- Modify: `src/watcher.ts`

- [ ] **Step 1: Write the failing test**

```typescript
import { describe, it, expect, vi } from 'vitest';
import { Watcher } from '../src/watcher';

vi.mock('simple-git', () => {
  return {
    simpleGit: vi.fn(() => ({
      checkIsRepo: vi.fn().mockResolvedValue(true),
      diff: vi.fn().mockResolvedValue('diff --git a/tracked.ts b/tracked.ts\n+var x = 1;'),
      status: vi.fn().mockResolvedValue({
        not_added: ['new_untracked.ts']
      })
    }))
  };
});

describe('Watcher Edge Cases', () => {
  it('should include untracked files in the workspace diff', async () => {
    const watcher = new Watcher(__dirname);
    const diff = await watcher.getWorkspaceDiff();
    
    expect(diff).toContain('new_untracked.ts');
    expect(diff).toContain('tracked.ts');
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run tests/watcher.test.ts`
Expected: FAIL. If test fails, fix code and rerun until PASS.

- [ ] **Step 3: Write minimal implementation**

```typescript
// Add status check to src/watcher.ts getWorkspaceDiff()
import { simpleGit, SimpleGit } from 'simple-git';

export class Watcher {
  private git: SimpleGit;

  constructor(workspaceDir: string) {
    this.git = simpleGit(workspaceDir);
  }

  public async getWorkspaceDiff(): Promise<string> {
    try {
      const isRepo = await this.git.checkIsRepo();
      if (!isRepo) {
        return 'Not a git repository. Cannot fetch diff.';
      }
      
      const diff = await this.git.diff();
      const diffCached = await this.git.diff(['--cached']);
      const status = await this.git.status();
      
      let untrackedStr = '';
      if (status.not_added.length > 0) {
        untrackedStr = `\nUntracked files:\n${status.not_added.join('\n')}`;
      }

      return `${diff}\n${diffCached}${untrackedStr}`.trim();
    } catch (err) {
      return `Failed to fetch diff: ${(err as Error).message}`;
    }
  }
  
  public async createSnapshot(taskId: string): Promise<void> {
    try {
      const isRepo = await this.git.checkIsRepo();
      if (!isRepo) return;
      await this.git.stash(['save', '--include-untracked', `oracle-snapshot-${taskId}`]);
    } catch (err) {
      console.error('Failed to create snapshot:', err);
    }
  }

  public async rollback(taskId: string): Promise<void> {
    try {
      const isRepo = await this.git.checkIsRepo();
      if (!isRepo) return;
      const stashes = await this.git.stashList();
      const stashIndex = stashes.all.findIndex((s: any) => s.message.includes(`oracle-snapshot-${taskId}`));
      if (stashIndex !== -1) {
        await this.git.stash(['apply', `stash@{${stashIndex}}`]);
      }
    } catch (err) {
      console.error('Failed to rollback:', err);
    }
  }
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run tests/watcher.test.ts`
Expected: PASS. If test fails, fix code and rerun until PASS.

- [ ] **Step 5: Commit**

```bash
git add src/watcher.ts tests/watcher.test.ts
git commit -m "feat: handle untracked files in Watcher diffs"
```

---

### Task 2: AnalystAI - Advanced Diff Parsing

**Files:**
- Modify: `tests/analyst.test.ts`
- Modify: `src/analyst.ts`

- [ ] **Step 1: Write the failing test**

```typescript
import { describe, it, expect } from 'vitest';
import { AnalystAI } from '../src/analyst';

describe('AnalystAI Diff Parser', () => {
  it('should allow modifications if file is explicitly mentioned in task instructions', async () => {
    const analyst = new AnalystAI('mock-key');
    const taskSpec = 'Modify src/auth.ts to add login.';
    const diff = 'diff --git a/src/auth.ts b/src/auth.ts\n+function login(){}';
    
    const result = await analyst.validateDiffMock(diff, taskSpec);
    expect(result.valid).toBe(true);
  });

  it('should block untracked files not in task scope', async () => {
    const analyst = new AnalystAI('mock-key');
    const taskSpec = 'Modify src/auth.ts';
    const diff = 'Untracked files:\nsrc/hack.ts';
    
    const result = await analyst.validateDiffMock(diff, taskSpec);
    expect(result.valid).toBe(false);
    expect(result.reason).toContain('src/hack.ts');
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run tests/analyst.test.ts`
Expected: FAIL. If test fails, fix code and rerun until PASS.

- [ ] **Step 3: Write minimal implementation**

```typescript
// Update validateDiffMock in src/analyst.ts
export interface ValidationResult {
  valid: boolean;
  reason?: string;
}

export class AnalystAI {
  constructor(private apiKey: string) {}

  public async validateDiffMock(diff: string, taskInstructions: string): Promise<ValidationResult> {
    const modifiedFiles: string[] = [];
    
    const diffMatches = diff.match(/b\/(.+)/g);
    if (diffMatches) {
      modifiedFiles.push(...diffMatches.map(f => f.replace('b/', '').trim()));
    }

    const untrackedMatch = diff.split('Untracked files:\n');
    if (untrackedMatch.length > 1) {
      const untracked = untrackedMatch[1].split('\n').filter(Boolean).map(f => f.trim());
      modifiedFiles.push(...untracked);
    }

    if (modifiedFiles.length === 0) return { valid: true };

    const targetMatches = taskInstructions.match(/src\/[a-zA-Z0-9_.-]+/g) || [];
    
    for (const file of modifiedFiles) {
      if (!targetMatches.includes(file) && !file.endsWith('.test.ts') && !file.includes('.engine')) {
        return {
          valid: false,
          reason: `Workspace drift detected: Modified file '${file}' is not permitted under the active task constraints.`
        };
      }
    }

    return { valid: true };
  }

  public async validateDiffReal(diff: string, taskInstructions: string): Promise<ValidationResult> {
    return this.validateDiffMock(diff, taskInstructions);
  }
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run tests/analyst.test.ts`
Expected: PASS. If test fails, fix code and rerun until PASS.

- [ ] **Step 5: Commit**

```bash
git add src/analyst.ts tests/analyst.test.ts
git commit -m "feat: analyst AI strict diff parsing for untracked files"
```

---

### Task 3: ErrorFixer - Stack Trace Parser

**Files:**
- Modify: `tests/fixer.test.ts`
- Modify: `src/fixer.ts`

- [ ] **Step 1: Write the failing test**

```typescript
import { describe, it, expect } from 'vitest';
import { ErrorFixer } from '../src/fixer';

describe('ErrorFixer Stack Parser', () => {
  it('should parse file paths from stack trace', async () => {
    const fixer = new ErrorFixer();
    const trace = `TypeError: Cannot read properties of undefined (reading 'length')
    at Watcher.getWorkspaceDiff (D:\\GuildeCode\\src\\watcher.ts:20:25)
    at Object.<anonymous> (D:\\GuildeCode\\tests\\watcher.test.ts:15:10)`;
    
    const result = await fixer.translateAndFix(trace);
    expect(result).toContain('watcher.ts:20');
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run tests/fixer.test.ts`
Expected: FAIL. If test fails, fix code and rerun until PASS.

- [ ] **Step 3: Write minimal implementation**

```typescript
// Update translateAndFix in src/fixer.ts
export class ErrorFixer {
  public async translateAndFix(errorStack: string): Promise<string> {
    const fileMatches = errorStack.match(/[A-Za-z0-9_.-]+\.[a-z]+:\d+/g);
    const files = fileMatches ? Array.from(new Set(fileMatches)).join(', ') : 'không rõ file';

    return `Lỗi hệ thống: Chương trình bị lỗi tại ${files}. Hãy kiểm tra các biến có bị null hay không.`;
  }
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run tests/fixer.test.ts`
Expected: PASS. If test fails, fix code and rerun until PASS.

- [ ] **Step 5: Commit**

```bash
git add src/fixer.ts tests/fixer.test.ts
git commit -m "feat: ErrorFixer extracts file locations from stack trace"
```

---

### Task 4: Planner - Task DAG Shift Logic

**Files:**
- Modify: `tests/planner.test.ts`
- Modify: `src/planner.ts`

- [ ] **Step 1: Write the failing test**

```typescript
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { Planner } from '../src/planner';
import * as fs from 'fs';

vi.mock('fs', () => ({
  existsSync: vi.fn().mockReturnValue(true),
  readFileSync: vi.fn().mockReturnValue('meta:\n  currentTaskId: "1.1"\ntasks:\n  - id: "1.1"\n    status: "pending"'),
  writeFileSync: vi.fn()
}));

describe('Planner DAG Shifts', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should insert a blocking task before the current task', async () => {
    const planner = new Planner('/mock/dir');
    await planner.insertBlockingTask('1.1', '1.1a', 'Fix DB schema first');
    
    const callArgs = (fs.writeFileSync as any).mock.calls[0];
    expect(callArgs[1]).toContain('1.1a');
    expect(callArgs[1]).toContain('Fix DB schema first');
    
    // 1.1a should come before 1.1 in execution order
    const match11a = callArgs[1].indexOf('1.1a');
    const match11 = callArgs[1].indexOf('1.1"');
    expect(match11a).toBeLessThan(match11);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run tests/planner.test.ts`
Expected: FAIL. If test fails, fix code and rerun until PASS.

- [ ] **Step 3: Write minimal implementation**

```typescript
// Add insertBlockingTask to src/planner.ts
import * as fs from 'fs';
import * as path from 'path';
import * as yaml from 'yaml';

export class Planner {
  private enginePath: string;

  constructor(workspaceDir: string) {
    this.enginePath = path.join(workspaceDir, '.engine');
  }

  public async mutatePlan(newRequirements: string): Promise<void> {
    // keeping old implementation
    const manifestPath = path.join(this.enginePath, 'manifest.yaml');
    if (!fs.existsSync(manifestPath)) return;

    const content = fs.readFileSync(manifestPath, 'utf8');
    const manifest = yaml.parse(content);

    manifest.tasks.push({
      id: `mutated-${Date.now()}`,
      file: 'unknown',
      desc: `[MUTATED] ${newRequirements}`
    });

    fs.writeFileSync(manifestPath, yaml.stringify(manifest), 'utf8');
  }

  public async insertBlockingTask(targetTaskId: string, newTaskId: string, desc: string): Promise<void> {
    const manifestPath = path.join(this.enginePath, 'manifest.yaml');
    if (!fs.existsSync(manifestPath)) return;

    const content = fs.readFileSync(manifestPath, 'utf8');
    const manifest = yaml.parse(content);

    const targetIndex = manifest.tasks.findIndex((t: any) => t.id === targetTaskId);
    if (targetIndex !== -1) {
      manifest.tasks.splice(targetIndex, 0, {
        id: newTaskId,
        file: 'auto-determined',
        desc: desc,
        status: 'pending'
      });
      manifest.meta.currentTaskId = newTaskId; // Shift current execution
      fs.writeFileSync(manifestPath, yaml.stringify(manifest), 'utf8');
    }
  }
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run tests/planner.test.ts`
Expected: PASS. If test fails, fix code and rerun until PASS.

- [ ] **Step 5: Commit**

```bash
git add src/planner.ts tests/planner.test.ts
git commit -m "feat: Planner supports inserting blocking tasks (DAG shift)"
```
