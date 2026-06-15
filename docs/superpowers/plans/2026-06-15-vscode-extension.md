# Project Oracle — VS Code Extension (Option B) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.
> **CRITICAL RULE:** For every task, code must be tested and modified until tests reach 100% PASS. Do not proceed until tests pass.

**Goal:** Wrap the existing Project Oracle engine into a fully functional VS Code extension — with a proper `activate()` entry point, command palette integration, and a `.vsix` installable package.

**Architecture:** The existing engine classes (`TaskController`, `Watcher`, `AnalystAI`, `RulesManager`, `ErrorFixer`, `Planner`) stay intact. A new thin VS Code adapter layer (`src/activate.ts`) bridges the VS Code API to `OracleExtension.handleCommand()`. Commands are registered in `package.json` under `contributes.commands`. The build chain extends `tsc` → `vsce package` to produce a `.vsix`.

**Tech Stack:** TypeScript, VS Code Extension API (`vscode`), `@vscode/vsce` (packaging), `@types/vscode`, existing `simple-git` + `yaml` engine.

---

## File Map

| File | Action | Responsibility |
|---|---|---|
| `package.json` | MODIFY | Add `engines.vscode`, `activationEvents`, `contributes.commands` |
| `tsconfig.json` | MODIFY | Add `"lib": ["ES2022"]` → keep + include VS Code types |
| `src/activate.ts` | CREATE | VS Code `activate()` / `deactivate()` entry point |
| `src/extension.ts` | MODIFY | Wire `Planner` into `handleCommand()` for `/modify-plan` and `/revert-task` |
| `tests/activate.test.ts` | CREATE | Unit test for command registration |
| `.vscodeignore` | CREATE | Exclude test/src folders from `.vsix` |

---

## Task 1: Update `package.json` for VS Code Extension

**Files:**
- Modify: `package.json`

- [ ] **Step 1: Write the failing test**

Create `tests/activate.test.ts`:

```typescript
import { describe, it, expect } from 'vitest';
import * as pkg from '../package.json';

describe('package.json VS Code Extension Fields', () => {
  it('should declare a vscode engine version', () => {
    expect((pkg as any).engines?.vscode).toBeDefined();
    expect((pkg as any).engines?.vscode).toContain('^');
  });

  it('should have at least one activation event', () => {
    expect((pkg as any).activationEvents).toBeDefined();
    expect(Array.isArray((pkg as any).activationEvents)).toBe(true);
    expect((pkg as any).activationEvents.length).toBeGreaterThan(0);
  });

  it('should declare contributes.commands with oracle commands', () => {
    const commands: any[] = (pkg as any).contributes?.commands ?? [];
    const ids = commands.map((c: any) => c.command);
    expect(ids).toContain('oracle.initProject');
    expect(ids).toContain('oracle.checkStatus');
    expect(ids).toContain('oracle.revertTask');
    expect(ids).toContain('oracle.modifyPlan');
  });

  it('should set main to the compiled activate entry point', () => {
    expect((pkg as any).main).toBe('./dist/activate.js');
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run tests/activate.test.ts`
Expected: FAIL — missing vscode engine, missing commands, wrong main.

- [ ] **Step 3: Update `package.json`**

Replace the full content of `package.json` with:

```json
{
  "name": "project-oracle",
  "displayName": "Project Oracle",
  "description": "AI-guided project management engine for VS Code",
  "version": "1.0.0",
  "publisher": "guildecode",
  "engines": {
    "vscode": "^1.85.0"
  },
  "activationEvents": [
    "onCommand:oracle.initProject",
    "onCommand:oracle.checkStatus",
    "onCommand:oracle.revertTask",
    "onCommand:oracle.modifyPlan"
  ],
  "main": "./dist/activate.js",
  "contributes": {
    "commands": [
      {
        "command": "oracle.initProject",
        "title": "Oracle: Init Project"
      },
      {
        "command": "oracle.checkStatus",
        "title": "Oracle: Check Status"
      },
      {
        "command": "oracle.revertTask",
        "title": "Oracle: Revert Task"
      },
      {
        "command": "oracle.modifyPlan",
        "title": "Oracle: Modify Plan"
      }
    ]
  },
  "scripts": {
    "build": "tsc",
    "test": "vitest run",
    "package": "vsce package"
  },
  "dependencies": {
    "simple-git": "^3.24.0",
    "yaml": "^2.4.1"
  },
  "devDependencies": {
    "@types/node": "^20.11.0",
    "@types/vscode": "^1.85.0",
    "@vscode/vsce": "^2.24.0",
    "typescript": "^5.3.3",
    "vitest": "^1.2.0"
  }
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run tests/activate.test.ts`
Expected: PASS (4 tests).

- [ ] **Step 5: Install new devDependencies**

Run: `npm install`
Expected: `@types/vscode` and `@vscode/vsce` added to `node_modules`.

- [ ] **Step 6: Commit**

```bash
git add package.json tests/activate.test.ts
git commit -m "feat: configure package.json as a VS Code extension"
```

---

## Task 2: Update `tsconfig.json` for VS Code types

**Files:**
- Modify: `tsconfig.json`

- [ ] **Step 1: Write the failing test**

Run: `npx tsc --noEmit 2>&1`
Expected: Errors like `Cannot find module 'vscode'` (because `@types/vscode` is not in lib yet).

*(If no errors yet because vscode types aren't imported anywhere — this becomes a build verification step after Task 3. Skip to Step 3.)*

- [ ] **Step 2: Update `tsconfig.json`**

Replace content of `tsconfig.json` with:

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
    "esModuleInterop": true,
    "skipLibCheck": true
  },
  "include": ["src/**/*"]
}
```

> `skipLibCheck: true` prevents type errors from `@types/vscode` internal definitions conflicting with Node types.

- [ ] **Step 3: Verify build works**

Run: `npx tsc --noEmit 2>&1`
Expected: No errors.

- [ ] **Step 4: Commit**

```bash
git add tsconfig.json
git commit -m "chore: add skipLibCheck for vscode type compat"
```

---

## Task 3: Create `src/activate.ts` — VS Code Entry Point

**Files:**
- Create: `src/activate.ts`
- Create: `tests/activate.test.ts` (extend existing)

- [ ] **Step 1: Write the failing test**

Extend `tests/activate.test.ts` with a new describe block (add to the bottom of the file):

```typescript
import { describe, it, expect, vi } from 'vitest';

// Mock the vscode module for unit testing (no VS Code host needed)
vi.mock('vscode', () => ({
  window: {
    showInformationMessage: vi.fn(),
    showErrorMessage: vi.fn(),
    showInputBox: vi.fn().mockResolvedValue('My App')
  },
  commands: {
    registerCommand: vi.fn((id: string, handler: () => void) => ({ dispose: vi.fn() }))
  },
  workspace: {
    workspaceFolders: [{ uri: { fsPath: 'D:/GuildeCode' } }]
  },
  ExtensionContext: vi.fn()
}));

describe('activate() command registration', () => {
  it('should register all 4 oracle commands on activate', async () => {
    const vscode = await import('vscode');
    const { activate } = await import('../src/activate');

    const mockContext = {
      subscriptions: [] as any[]
    };

    await activate(mockContext as any);

    expect(vscode.commands.registerCommand).toHaveBeenCalledWith('oracle.initProject', expect.any(Function));
    expect(vscode.commands.registerCommand).toHaveBeenCalledWith('oracle.checkStatus', expect.any(Function));
    expect(vscode.commands.registerCommand).toHaveBeenCalledWith('oracle.revertTask', expect.any(Function));
    expect(vscode.commands.registerCommand).toHaveBeenCalledWith('oracle.modifyPlan', expect.any(Function));
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run tests/activate.test.ts`
Expected: FAIL — `../src/activate` module not found.

- [ ] **Step 3: Create `src/activate.ts`**

Create file `src/activate.ts`:

```typescript
import * as vscode from 'vscode';
import { OracleExtension } from './extension';
import { Watcher } from './watcher';
import { Planner } from './planner';

let oracle: OracleExtension | undefined;

export async function activate(context: vscode.ExtensionContext): Promise<void> {
  const workspaceDir = vscode.workspace.workspaceFolders?.[0]?.uri.fsPath;
  if (!workspaceDir) {
    vscode.window.showErrorMessage('Oracle: No workspace folder found. Please open a project folder.');
    return;
  }

  oracle = new OracleExtension(workspaceDir);
  const watcher = new Watcher(workspaceDir);
  const planner = new Planner(workspaceDir);

  // /init-project
  const initCmd = vscode.commands.registerCommand('oracle.initProject', async () => {
    const appName = await vscode.window.showInputBox({ prompt: 'Project name?' }) ?? 'App';
    const tech = await vscode.window.showInputBox({ prompt: 'Tech stack? (e.g. NodeJS, Python)' }) ?? 'NodeJS';
    const result = await oracle!.handleCommand('/init-project', appName, tech);
    vscode.window.showInformationMessage(`Oracle: ${result}`);
  });

  // /check-status
  const checkCmd = vscode.commands.registerCommand('oracle.checkStatus', async () => {
    const result = await oracle!.handleCommand('/check-status');
    if (result.startsWith('ALERT')) {
      vscode.window.showErrorMessage(result);
    } else {
      vscode.window.showInformationMessage(`Oracle: ${result}`);
    }
  });

  // /revert-task
  const revertCmd = vscode.commands.registerCommand('oracle.revertTask', async () => {
    const taskId = await vscode.window.showInputBox({ prompt: 'Task ID to revert?' });
    if (!taskId) return;
    await watcher.rollback(taskId);
    vscode.window.showInformationMessage(`Oracle: Reverted to snapshot for task ${taskId}`);
  });

  // /modify-plan
  const modifyCmd = vscode.commands.registerCommand('oracle.modifyPlan', async () => {
    const req = await vscode.window.showInputBox({ prompt: 'New requirement or blocking task description?' });
    if (!req) return;
    await planner.mutatePlan(req);
    vscode.window.showInformationMessage(`Oracle: Plan updated with new requirement.`);
  });

  context.subscriptions.push(initCmd, checkCmd, revertCmd, modifyCmd);
}

export function deactivate(): void {
  oracle = undefined;
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run tests/activate.test.ts`
Expected: ALL tests PASS (package.json tests + activate tests).

- [ ] **Step 5: Verify TypeScript compiles**

Run: `npx tsc --noEmit 2>&1`
Expected: No errors.

- [ ] **Step 6: Commit**

```bash
git add src/activate.ts tests/activate.test.ts
git commit -m "feat: VS Code activate() entry point with 4 oracle commands"
```

---

## Task 4: Wire `/revert-task` and `/modify-plan` into `OracleExtension.handleCommand()`

**Files:**
- Modify: `src/extension.ts`
- Modify: `tests/extension.test.ts` (create if not exists)

- [ ] **Step 1: Write the failing test**

Create `tests/extension.test.ts`:

```typescript
import { describe, it, expect, vi } from 'vitest';
import { OracleExtension } from '../src/extension';

// Mock all engine modules
vi.mock('../src/controller', () => ({
  TaskController: vi.fn().mockImplementation(() => ({
    init: vi.fn(),
    getManifest: vi.fn().mockReturnValue({ meta: { currentTaskId: '1.1' }, tasks: [] }),
    getActiveTaskContent: vi.fn().mockReturnValue('Modify src/db.ts')
  }))
}));
vi.mock('../src/watcher', () => ({
  Watcher: vi.fn().mockImplementation(() => ({
    getWorkspaceDiff: vi.fn().mockResolvedValue('diff --git a/src/db.ts b/src/db.ts\n+const x=1;'),
    rollback: vi.fn().mockResolvedValue(undefined)
  }))
}));
vi.mock('../src/rulesManager', () => ({
  RulesManager: vi.fn().mockImplementation(() => ({
    updateActiveTaskRules: vi.fn()
  }))
}));
vi.mock('../src/analyst', () => ({
  AnalystAI: vi.fn().mockImplementation(() => ({
    validateDiffReal: vi.fn().mockResolvedValue({ valid: true })
  }))
}));
vi.mock('../src/planner', () => ({
  Planner: vi.fn().mockImplementation(() => ({
    mutatePlan: vi.fn().mockResolvedValue(undefined)
  }))
}));

describe('OracleExtension handleCommand', () => {
  it('should handle /revert-task command', async () => {
    const ext = new OracleExtension('/mock');
    const result = await ext.handleCommand('/revert-task', '1.1');
    expect(result).toContain('1.1');
  });

  it('should handle /modify-plan command', async () => {
    const ext = new OracleExtension('/mock');
    const result = await ext.handleCommand('/modify-plan', 'Add auth');
    expect(result).toContain('updated');
  });

  it('should return unknown command message for unknown inputs', async () => {
    const ext = new OracleExtension('/mock');
    const result = await ext.handleCommand('/unknown-cmd');
    expect(result).toContain('Unknown command');
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run tests/extension.test.ts`
Expected: FAIL — `/revert-task` and `/modify-plan` cases not handled.

- [ ] **Step 3: Modify `src/extension.ts`**

Replace `src/extension.ts` with:

```typescript
import { TaskController } from './controller';
import { Watcher } from './watcher';
import { RulesManager } from './rulesManager';
import { AnalystAI } from './analyst';
import { Planner } from './planner';

export class OracleExtension {
  private controller: TaskController;
  private watcher: Watcher;
  private rulesManager: RulesManager;
  private analyst: AnalystAI;
  private planner: Planner;

  constructor(workspaceDir: string) {
    this.controller = new TaskController(workspaceDir);
    this.watcher = new Watcher(workspaceDir);
    this.rulesManager = new RulesManager(workspaceDir);
    this.analyst = new AnalystAI(process.env.ORACLE_AI_KEY || 'dummy-key');
    this.planner = new Planner(workspaceDir);
  }

  public async handleCommand(command: string, ...args: string[]): Promise<string> {
    switch (command) {
      case '/init-project': {
        this.controller.init(args[0] || 'App', args[1] || 'NodeJS');
        const manifest = this.controller.getManifest();
        const activeContent = this.controller.getActiveTaskContent(manifest.meta.currentTaskId);
        this.rulesManager.updateActiveTaskRules(manifest.meta.currentTaskId, activeContent);
        return 'Project initialized with Oracle task structures.';
      }

      case '/check-status': {
        const diff = await this.watcher.getWorkspaceDiff();
        const curManifest = this.controller.getManifest();
        const curActive = this.controller.getActiveTaskContent(curManifest.meta.currentTaskId);
        const result = await this.analyst.validateDiffReal(diff, curActive);
        if (!result.valid) {
          return `ALERT: ${result.reason}`;
        }
        return `Current task ${curManifest.meta.currentTaskId} is on track!`;
      }

      case '/revert-task': {
        const taskId = args[0];
        if (!taskId) return 'ALERT: /revert-task requires a task ID argument.';
        await this.watcher.rollback(taskId);
        return `Reverted workspace to snapshot for task ${taskId}.`;
      }

      case '/modify-plan': {
        const requirement = args[0];
        if (!requirement) return 'ALERT: /modify-plan requires a requirement description.';
        await this.planner.mutatePlan(requirement);
        return `Plan updated with new requirement: "${requirement}".`;
      }

      default:
        return `Unknown command: ${command}`;
    }
  }
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run tests/extension.test.ts`
Expected: PASS (3 tests).

- [ ] **Step 5: Run full suite to confirm no regressions**

Run: `npx vitest run`
Expected: ALL tests pass.

- [ ] **Step 6: Commit**

```bash
git add src/extension.ts tests/extension.test.ts
git commit -m "feat: extension handles /revert-task and /modify-plan commands"
```

---

## Task 5: Create `.vscodeignore` and Build `.vsix` Package

**Files:**
- Create: `.vscodeignore`

- [ ] **Step 1: Create `.vscodeignore`**

Create `.vscodeignore`:

```
.vscode/**
src/**
tests/**
node_modules/**
*.test.ts
*.map
tsconfig.json
vitest.config.ts
docs/**
.gitignore
```

- [ ] **Step 2: Build TypeScript**

Run: `npx tsc 2>&1`
Expected: `dist/` folder contains `activate.js`, `extension.js`, all engine `.js` files. No errors.

- [ ] **Step 3: Package the extension**

Run: `npx vsce package 2>&1`
Expected: `project-oracle-1.0.0.vsix` created in project root.

If error `"Missing publisher"` appears, update `package.json` publisher field or run with `--no-dependencies` flag:
```bash
npx vsce package --no-dependencies 2>&1
```

- [ ] **Step 4: Verify the .vsix is installable**

Run: `code --install-extension project-oracle-1.0.0.vsix 2>&1`
Expected: `Extension 'project-oracle' was successfully installed.`

*(If VS Code is not in PATH, skip this step and install manually via Extensions > Install from VSIX)*

- [ ] **Step 5: Commit**

```bash
git add .vscodeignore project-oracle-1.0.0.vsix
git commit -m "build: package project-oracle as installable .vsix"
```

---

## Task 6: Smoke Test in VS Code

This is a manual verification task.

- [ ] **Step 1: Open VS Code in the workspace**

Run: `code d:\GuildeCode`

- [ ] **Step 2: Open Command Palette (`Ctrl+Shift+P`) and run:**

- Type `Oracle: Init Project` → Should prompt for app name and tech stack → Should show info message.
- Type `Oracle: Check Status` → Should show drift alert or "on track" message.
- Type `Oracle: Revert Task` → Should prompt for task ID.
- Type `Oracle: Modify Plan` → Should prompt for new requirement.

- [ ] **Step 3: Verify `.engine/manifest.yaml` was created** after `/init-project`

Check: `d:\GuildeCode\.engine\manifest.yaml` exists and has correct YAML content.

- [ ] **Step 4: Commit smoke test sign-off note**

```bash
git commit --allow-empty -m "chore: smoke test passed - all 4 oracle commands functional in VS Code"
```
