import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import * as fs from 'fs';
import * as path from 'path';
import * as yaml from 'yaml';
import { Planner } from '../src/planner';

describe('Planner', () => {
  const testDir = path.join(__dirname, 'temp-planner');
  const engineDir = path.join(testDir, '.engine');
  
  beforeEach(() => {
    if (!fs.existsSync(testDir)) fs.mkdirSync(testDir, { recursive: true });
    if (!fs.existsSync(engineDir)) fs.mkdirSync(engineDir, { recursive: true });

    // Mock manifest
    fs.writeFileSync(path.join(engineDir, 'manifest.yaml'), `
meta:
  name: TestApp
  currentTaskId: 1.1
tasks:
  - id: 1.1
    file: src/main.ts
    desc: init
    status: DONE
`, 'utf8');
  });

  afterEach(() => {
    fs.rmSync(testDir, { recursive: true, force: true });
    vi.restoreAllMocks();
  });

  it('should create task files from task objects', async () => {
    const planner = new Planner(testDir);
    await planner.mutatePlan([
      {
        id: 'auto-123',
        file: 'src/auth.ts',
        desc: 'Add auth feature',
        instruction: 'Implement auth with unit tests.'
      }
    ]);

    // Verify manifest
    const manifestContent = fs.readFileSync(path.join(engineDir, 'manifest.yaml'), 'utf8');
    expect(manifestContent).toContain('Add auth feature');

    // Verify task files
    const tasksDir = path.join(engineDir, 'tasks');
    expect(fs.existsSync(tasksDir)).toBe(true);

    const files = fs.readdirSync(tasksDir);
    expect(files.length).toBeGreaterThan(0);
    expect(files[0]).toMatch(/task-auto-.*\.md/);

    const taskContent = fs.readFileSync(path.join(tasksDir, files[0]), 'utf8');
    expect(taskContent).toContain('Implement auth with unit tests');
  });

  it('should auto-advance setup task to DONE when real tasks are injected', async () => {
    fs.writeFileSync(path.join(engineDir, 'manifest.yaml'), `
meta:
  name: TestApp
  techStack: TypeScript
  currentTaskId: setup
tasks:
  - id: setup
    file: project-root
    desc: Initial project setup
    status: PENDING
`, 'utf8');

    const planner = new Planner(testDir);
    await planner.mutatePlan([
      { id: '1.1', file: 'src/auth.ts', desc: 'Add auth', instruction: 'Implement auth.' },
      { id: '1.2', file: 'src/db.ts',   desc: 'Add DB',   instruction: 'Implement DB.' },
    ]);

    const content = fs.readFileSync(path.join(engineDir, 'manifest.yaml'), 'utf8');
    const manifest = yaml.parse(content);

    const setupTask = manifest.tasks.find((t: any) => t.id === 'setup');
    expect(setupTask?.status).toBe('DONE');
    expect(manifest.meta.currentTaskId).toBe('1.1');
  });

  it('mutatePlan: should throw for task IDs containing path traversal characters', async () => {
    const planner = new Planner(testDir);
    await expect(
      planner.mutatePlan([{ id: '../../evil', file: 'src/evil.ts', desc: 'Evil', instruction: 'Do evil.' }])
    ).rejects.toThrow('Invalid taskId');
  });

  it('insertBlockingTask: should throw for new task IDs containing path traversal characters', async () => {
    fs.writeFileSync(path.join(engineDir, 'manifest.yaml'), `
meta:
  name: TestApp
  techStack: TypeScript
  currentTaskId: "task-1"
tasks:
  - id: "task-1"
    file: src/main.ts
    desc: init
    status: PENDING
`, 'utf8');

    const planner = new Planner(testDir);
    await expect(
      planner.insertBlockingTask('task-1', '../escape', 'Escape')
    ).rejects.toThrow('Invalid taskId');
  });

  it('should NOT auto-advance when currentTaskId is not setup', async () => {
    fs.writeFileSync(path.join(engineDir, 'manifest.yaml'), `
meta:
  name: TestApp
  techStack: TypeScript
  currentTaskId: "1.1"
tasks:
  - id: "1.1"
    file: src/auth.ts
    desc: Add auth
    status: PENDING
`, 'utf8');

    const planner = new Planner(testDir);
    await planner.mutatePlan([
      { id: '2.1', file: 'src/cache.ts', desc: 'Add cache', instruction: 'Implement cache.' },
    ]);

    const content = fs.readFileSync(path.join(engineDir, 'manifest.yaml'), 'utf8');
    const manifest = yaml.parse(content);

    expect(manifest.meta.currentTaskId).toBe('1.1');
    const task11 = manifest.tasks.find((t: any) => t.id === '1.1');
    expect(task11?.status).toBe('PENDING');
  });

  it('should include files[] in manifest and task header when provided', async () => {
    const planner = new Planner(testDir);
    await planner.mutatePlan([{
      id: 'auth',
      file: 'src/auth.ts',
      files: ['src/auth.ts', 'src/middleware.ts', 'tests/auth.test.ts'],
      desc: 'Auth module',
      instruction: 'Implement auth.'
    }]);

    const manifest = yaml.parse(fs.readFileSync(path.join(engineDir, 'manifest.yaml'), 'utf8'));
    const authTask = manifest.tasks.find((t: any) => t.id === 'auth');
    expect(authTask?.files).toContain('src/middleware.ts');

    const taskContent = fs.readFileSync(path.join(engineDir, 'tasks', 'task-auth.md'), 'utf8');
    expect(taskContent).toContain('**Files:**');
    expect(taskContent).toContain('src/middleware.ts');
  });

  it('mutatePlan: backward compat — single file task still writes Files header', async () => {
    const planner = new Planner(testDir);
    await planner.mutatePlan([{
      id: 'simple',
      file: 'src/simple.ts',
      desc: 'Simple task',
      instruction: 'Do something.'
    }]);
    const taskContent = fs.readFileSync(path.join(engineDir, 'tasks', 'task-simple.md'), 'utf8');
    expect(taskContent).toContain('**Files:**');
    expect(taskContent).toContain('src/simple.ts');
  });
});
