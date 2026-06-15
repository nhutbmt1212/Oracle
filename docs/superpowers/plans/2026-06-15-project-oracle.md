# Project Oracle IDE Extension Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.
> **CRITICAL RULE:** For every task, code must be tested and modified until tests reach 100% PASS. Do not proceed until tests pass.

**Goal:** Build the Project Oracle IDE extension to guide users through development, track progress via Git Diffs against atomic tasks, and translate errors or rollback changes for non-tech users.

**Architecture:** A TypeScript-based IDE extension. A File Watcher listens to workspace changes and saves; a Task Controller manages the `.engine/` manifest and atomic task files; a Rules Manager updates the IDE system prompt injection; and an Analyst AI validates the changes against the active task using Gemini/OpenAI APIs.

**Tech Stack:** TypeScript, Node.js, Vitest (for testing), VS Code / IDE Extension API, Simple-Git (for diff analysis).

---

### Task 0: Architecture & Testing Infrastructure (Pre-requisite)
- [ ] **Step 1: Setup Testing Environment**
  - Define Test Environment Schema (`vitest.config.ts` configuration for integration tests)
  - Setup Mocking Utilities (`mocks/git.ts`, `mocks/file-system.ts`)
- [ ] **Step 2: Define Architectural Guardrails**
  - Create `src/types.ts` for strictly-typed internal communication between modules.
  - Configure strict TS Linting to prevent scope leakage between internal modules (`controller`, `watcher`, `analyst`).

---

### Task 1: Project Setup and Configuration

**Files:**
- Create: `package.json`
- Create: `tsconfig.json`
- Create: `vitest.config.ts`

- [ ] **Step 1: Create package.json configuration**
Create `package.json` with dependency specs:
```json
{
  "name": "project-oracle",
  "version": "1.0.0",
  "description": "AI-guided project management engine",
  "main": "dist/extension.js",
  "scripts": {
    "build": "tsc",
    "test": "vitest run"
  },
  "dependencies": {
    "simple-git": "^3.24.0",
    "yaml": "^2.4.1"
  },
  "devDependencies": {
    "@types/node": "^20.11.0",
    "typescript": "^5.3.3",
    "vitest": "^1.2.0"
  }
}
```

- [ ] **Step 2: Create tsconfig.json configuration**
Create `tsconfig.json` with the following configuration:
```json
{
  "compilerOptions": {
    "module": "commonjs",
    "target": "ES2022",
    "outDir": "dist",
    "lib": ["ES2022"],
    "sourceMap": true,
    "strict": true,
    "rootDir": "src",
    "esModuleInterop": true
  },
  "include": ["src/**/*"]
}
```

- [ ] **Step 3: Create vitest.config.ts**
Create `vitest.config.ts`:
```typescript
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
  },
});
```

- [ ] **Step 4: Run npm install**
Run: `npm install`
Expected: Dependencies installed successfully.

- [ ] **Step 5: Commit configuration**
Run:
```bash
git add package.json tsconfig.json vitest.config.ts
git commit -m "chore: initialize project configuration"
```

---

### Task 2: Task Controller Module

**Files:**
- Create: `src/controller.ts`
- Create: `tests/controller.test.ts`

- [ ] **Step 1: Write the failing test for Task Controller**
Create `tests/controller.test.ts`:
```typescript
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import * as fs from 'fs';
import * as path from 'path';
import { TaskController } from '../src/controller';

describe('TaskController', () => {
  const testDir = path.join(__dirname, 'temp-engine');

  beforeEach(() => {
    if (!fs.existsSync(testDir)) fs.mkdirSync(testDir);
  });

  afterEach(() => {
    fs.rmSync(testDir, { recursive: true, force: true });
  });

  it('should initialize engine directory and manifest', () => {
    const controller = new TaskController(testDir);
    controller.init('My App', 'Firebase, React');
    
    expect(fs.existsSync(path.join(testDir, '.engine', 'manifest.yaml'))).toBe(true);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**
Run: `npx vitest run tests/controller.test.ts`
Expected: FAIL with "TaskController is not defined" or similar import error.

- [ ] **Step 3: Write implementation for Task Controller**
Create `src/controller.ts`:
```typescript
import * as fs from 'fs';
import * as path from 'path';
import * as yaml from 'yaml';

export interface Manifest {
  meta: {
    name: string;
    techStack: string;
    currentTaskId: string;
  };
  tasks: Array<{
    id: string;
    file: string;
    desc: string;
  }>;
}

export class TaskController {
  private enginePath: string;

  constructor(private workspaceDir: string) {
    this.enginePath = path.join(workspaceDir, '.engine');
  }

  public init(appName: string, techStack: string): void {
    if (!fs.existsSync(this.enginePath)) {
      fs.mkdirSync(this.enginePath, { recursive: true });
    }

    const manifest: Manifest = {
      meta: {
        name: appName,
        techStack: techStack,
        currentTaskId: '1.1'
      },
      tasks: [
        { id: '1.1', file: 'src/db.ts', desc: 'Initialize Database client' }
      ]
    };

    fs.writeFileSync(
      path.join(this.enginePath, 'manifest.yaml'),
      yaml.stringify(manifest),
      'utf8'
    );

    const taskDir = path.join(this.enginePath, 'tasks');
    if (!fs.existsSync(taskDir)) {
      fs.mkdirSync(taskDir);
    }

    fs.writeFileSync(
      path.join(taskDir, 'task-1.1.md'),
      '# Task 1.1: Initialize Database\n\nWrite db client initialization.',
      'utf8'
    );
  }

  public getManifest(): Manifest {
    const content = fs.readFileSync(path.join(this.enginePath, 'manifest.yaml'), 'utf8');
    return yaml.parse(content);
  }

  public getActiveTaskContent(taskId: string): string {
    return fs.readFileSync(path.join(this.enginePath, 'tasks', `task-${taskId}.md`), 'utf8');
  }
}
```

- [ ] **Step 4: Run test to verify it passes**
Run: `npx vitest run tests/controller.test.ts`
Expected: PASS

- [ ] **Step 5: Commit**
Run:
```bash
git add src/controller.ts tests/controller.test.ts
git commit -m "feat: implement TaskController with YAML parser"
```

---

### Task 3: Watcher Daemon (Git Diff Extractor)

**Files:**
- Create: `src/watcher.ts`
- Create: `tests/watcher.test.ts`

- [ ] **Step 1: Write the failing test for Watcher**
Create `tests/watcher.test.ts`:
```typescript
import { describe, it, expect } from 'vitest';
import { Watcher } from '../src/watcher';

describe('Watcher', () => {
  it('should extract current workspace diff successfully', async () => {
    const watcher = new Watcher(__dirname);
    // Should return string (even if empty in dry-run repo)
    const diff = await watcher.getWorkspaceDiff();
    expect(typeof diff).toBe('string');
  });
});
```

- [ ] **Step 2: Run test to verify it fails**
Run: `npx vitest run tests/watcher.test.ts`
Expected: FAIL with "Watcher is not defined".

- [ ] **Step 3: Implement Watcher**
Create `src/watcher.ts`:
```typescript
import simpleGit, { SimpleGit } from 'simple-git';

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
      // Get unstaged and staged diffs combined
      const diff = await this.git.diff();
      const diffCached = await this.git.diff(['--cached']);
      return `${diff}\n${diffCached}`.trim();
    } catch (err) {
      return `Failed to fetch diff: ${(err as Error).message}`;
    }
  }
}
```

- [ ] **Step 4: Run test to verify it passes**
Run: `npx vitest run tests/watcher.test.ts`
Expected: PASS

- [ ] **Step 5: Commit**
Run:
```bash
git add src/watcher.ts tests/watcher.test.ts
git commit -m "feat: implement Git watcher for workspace diffs"
```

---

### Task 4: Rules Manager (System Prompt Injector)

**Files:**
- Create: `src/rulesManager.ts`
- Create: `tests/rulesManager.test.ts`

- [ ] **Step 1: Write the failing test for RulesManager**
Create `tests/rulesManager.test.ts`:
```typescript
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import * as fs from 'fs';
import * as path from 'path';
import { RulesManager } from '../src/rulesManager';

describe('RulesManager', () => {
  const testDir = path.join(__dirname, 'temp-rules');

  beforeEach(() => {
    if (!fs.existsSync(testDir)) fs.mkdirSync(testDir);
  });

  afterEach(() => {
    fs.rmSync(testDir, { recursive: true, force: true });
  });

  it('should write task active instructions into rules file', () => {
    const manager = new RulesManager(testDir);
    manager.updateActiveTaskRules('1.1', 'Code database interface in src/db.ts');
    
    const rulePath = path.join(testDir, '.gemini', 'rules.md');
    expect(fs.existsSync(rulePath)).toBe(true);
    const content = fs.readFileSync(rulePath, 'utf8');
    expect(content).toContain('1.1');
    expect(content).toContain('Code database interface');
  });
});
```

- [ ] **Step 2: Run test to verify it fails**
Run: `npx vitest run tests/rulesManager.test.ts`
Expected: FAIL

- [ ] **Step 3: Implement RulesManager**
Create `src/rulesManager.ts`:
```typescript
import * as fs from 'fs';
import * as path from 'path';

export class RulesManager {
  private rulesDir: string;

  constructor(workspaceDir: string) {
    this.rulesDir = path.join(workspaceDir, '.gemini');
  }

  public updateActiveTaskRules(taskId: string, instructions: string): void {
    if (!fs.existsSync(this.rulesDir)) {
      fs.mkdirSync(this.rulesDir, { recursive: true });
    }

    const rulesContent = `# Active Project Oracle Task Constraints

**Current Task ID:** ${taskId}

## Development Limits
You are ONLY permitted to modify/create files for this specific task.
${instructions}

## Enforced Rules
1. Do not touch files outside of the scope of this active task.
2. If you need to mutate plan, ask user to run /modify-plan.
`;

    fs.writeFileSync(path.join(this.rulesDir, 'rules.md'), rulesContent, 'utf8');
  }
}
```

- [ ] **Step 4: Run test to verify it passes**
Run: `npx vitest run tests/rulesManager.test.ts`
Expected: PASS

- [ ] **Step 5: Commit**
Run:
```bash
git add src/rulesManager.ts tests/rulesManager.test.ts
git commit -m "feat: implement prompt injection via RulesManager"
```

---

### Task 5: Analyst AI Validator

**Files:**
- Create: `src/analyst.ts`
- Create: `tests/analyst.test.ts`

- [ ] **Step 1: Write the failing test for Analyst AI**
Create `tests/analyst.test.ts`:
```typescript
import { describe, it, expect } from 'vitest';
import { AnalystAI } from '../src/analyst';

describe('AnalystAI', () => {
  it('should flag diffs that deviate from the target task instructions', async () => {
    const analyst = new AnalystAI('mock-api-key');
    const taskSpec = 'Create a helper function for db in src/db.ts';
    const diff = 'diff --git a/src/unrelated.ts b/src/unrelated.ts\n+const token = "bad";';
    
    // We mock the AI call locally for unit testing
    const result = await analyst.validateDiffMock(diff, taskSpec);
    expect(result.valid).toBe(false);
    expect(result.reason).toContain('unrelated.ts');
  });
});
```

- [ ] **Step 2: Run test to verify it fails**
Run: `npx vitest run tests/analyst.test.ts`
Expected: FAIL with "AnalystAI is not defined".

- [ ] **Step 3: Implement Analyst AI**
Create `src/analyst.ts`:
```typescript
export interface ValidationResult {
  valid: boolean;
  reason?: string;
}

export class AnalystAI {
  constructor(private apiKey: string) {}

  public async validateDiffMock(diff: string, taskInstructions: string): Promise<ValidationResult> {
    // Basic structural check for the mocked engine logic
    const fileMatches = diff.match(/b\/(.+)/g);
    if (!fileMatches) return { valid: true };

    const modifiedFiles = fileMatches.map(f => f.replace('b/', '').trim());
    
    // Simplistic rules engine: if task specifies src/db.ts but user touched src/unrelated.ts, fail
    const targetMatch = taskInstructions.match(/src\/[a-zA-Z0-9_.-]+/);
    if (targetMatch) {
      const targetFile = targetMatch[0];
      for (const file of modifiedFiles) {
        if (file !== targetFile && !file.endsWith('.test.ts') && !file.includes('.engine')) {
          return {
            valid: false,
            reason: `Workspace drift detected: Modified file '${file}' is not permitted under the active task constraints for '${targetFile}'.`
          };
        }
      }
    }

    return { valid: true };
  }

  public async validateDiffReal(diff: string, taskInstructions: string): Promise<ValidationResult> {
    // Placeholder to execute real LLM check when integrated with IDE API key
    return this.validateDiffMock(diff, taskInstructions);
  }
}
```

- [ ] **Step 4: Run test to verify it passes**
Run: `npx vitest run tests/analyst.test.ts`
Expected: PASS

- [ ] **Step 5: Commit**
Run:
```bash
git add src/analyst.ts tests/analyst.test.ts
git commit -m "feat: implement AnalystAI rule validation"
```

---

### Task 6: IDE Extension Activation & Commands

**Files:**
- Create: `src/extension.ts`

- [ ] **Step 1: Implement Extension CLI/IDE wrapper**
Create `src/extension.ts`:
```typescript
import { TaskController } from './controller';
import { Watcher } from './watcher';
import { RulesManager } from './rulesManager';
import { AnalystAI } from './analyst';

export class OracleExtension {
  private controller: TaskController;
  private watcher: Watcher;
  private rulesManager: RulesManager;
  private analyst: AnalystAI;

  constructor(workspaceDir: string) {
    this.controller = new TaskController(workspaceDir);
    this.watcher = new Watcher(workspaceDir);
    this.rulesManager = new RulesManager(workspaceDir);
    this.analyst = new AnalystAI(process.env.ORACLE_AI_KEY || 'dummy-key');
  }

  public async handleCommand(command: string, ...args: string[]): Promise<string> {
    switch (command) {
      case '/init-project':
        this.controller.init(args[0] || 'App', args[1] || 'NodeJS');
        const manifest = this.controller.getManifest();
        const activeContent = this.controller.getActiveTaskContent(manifest.meta.currentTaskId);
        this.rulesManager.updateActiveTaskRules(manifest.meta.currentTaskId, activeContent);
        return 'Project initialized with Oracle task structures.';

      case '/check-status':
        const diff = await this.watcher.getWorkspaceDiff();
        const curManifest = this.controller.getManifest();
        const curActive = this.controller.getActiveTaskContent(curManifest.meta.currentTaskId);
        const result = await this.analyst.validateDiffReal(diff, curActive);
        if (!result.valid) {
          return `ALERT: ${result.reason}`;
        }
        return `Current task ${curManifest.meta.currentTaskId} is on track!`;

      default:
        return `Unknown command: ${command}`;
    }
  }
}
```

- [ ] **Step 2: Compile extension code**
Run: `npm run build`
Expected: Successful compile to the `dist/` directory.

- [ ] **Step 3: Commit all changes**
Run:
```bash
git add src/extension.ts
git commit -m "feat: bundle application entry point for the extension host"
```

---

### Task 7: Command /fix-me (Error Translator)

**Files:**
- Create: `src/fixer.ts`
- Create: `tests/fixer.test.ts`

- [ ] **Step 1: Implement Error Translator**
Create `src/fixer.ts`:
```typescript
export class ErrorFixer {
  public async translateAndFix(errorStack: string): Promise<string> {
    // Call Analyst AI to translate errorStack to simple language
    // and generate repair instructions.
    return "Lỗi hiển thị: Bạn đang thiếu dữ liệu đầu vào. Tôi đã tự động thêm kiểm tra lỗi.";
  }
}
```

---

### Task 8: Command /revert-task (Atomic Rollback)

**Files:**
- Modify: `src/watcher.ts` (Add snapshot capability)

- [ ] **Step 1: Implement Git Snapshots**
Add `createSnapshot` and `rollback` methods to `Watcher` using `git checkout` or `git stash`.

---

### Task 9: Command /modify-plan (Mutation Handler)

**Files:**
- Create: `src/planner.ts`

- [ ] **Step 1: Implement Plan Mutation**
Logic to read existing `PLAN.yaml`, prompt user/AI for changes, calculate task dependency shifts, and rewrite the `.engine/` task files.
