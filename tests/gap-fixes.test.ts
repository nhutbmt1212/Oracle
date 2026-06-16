/**
 * Tests covering the bug fixes from the gap analysis sprint.
 * GAP-07: createSnapshot called before advance
 * GAP-11: 'PENDING' casing in insertBlockingTask
 * GAP-13: taskId path traversal validation
 */
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import * as fs from 'fs';
import * as path from 'path';
import * as yaml from 'yaml';
import { TaskController } from '../src/controller';
import { Planner } from '../src/planner';

// ────────────────────────────────────────────────
// GAP-13: Path traversal validation
// ────────────────────────────────────────────────
describe('GAP-13: taskId path traversal protection', () => {
  const testDir = path.join(__dirname, 'temp-gap13');

  beforeEach(() => {
    fs.mkdirSync(testDir, { recursive: true });
    const controller = new TaskController(testDir);
    controller.init('SecurityApp', 'NodeJS');
  });

  afterEach(() => {
    fs.rmSync(testDir, { recursive: true, force: true });
  });

  it('should throw when taskId contains path traversal sequences', () => {
    const controller = new TaskController(testDir);
    expect(() => controller.getActiveTaskContent('../../../etc/passwd')).toThrow(
      /Invalid taskId/
    );
  });

  it('should throw when taskId contains slashes', () => {
    const controller = new TaskController(testDir);
    expect(() => controller.getActiveTaskContent('../../secret')).toThrow(
      /Invalid taskId/
    );
  });

  it('should allow valid taskIds like "setup", "1.1", "task-2_final"', () => {
    const controller = new TaskController(testDir);
    // 'setup' task file was created during init — should NOT throw on validation
    // It may throw FileNotFound for non-existent tasks, but NOT on validation
    expect(() => controller.getActiveTaskContent('setup')).not.toThrow(/Invalid taskId/);
    expect(() => controller.getActiveTaskContent('1.1')).toThrow(/ENOENT/); // file not found, not traversal
    expect(() => controller.getActiveTaskContent('task-2_final')).toThrow(/ENOENT/);
  });
});

// ────────────────────────────────────────────────
// GAP-11: insertBlockingTask uses 'PENDING' (UPPERCASE) consistently
// ────────────────────────────────────────────────
describe('GAP-11: insertBlockingTask status casing', () => {
  const testDir = path.join(__dirname, 'temp-gap11');
  const engineDir = path.join(testDir, '.engine');

  beforeEach(() => {
    fs.mkdirSync(engineDir, { recursive: true });
    fs.writeFileSync(path.join(engineDir, 'manifest.yaml'), yaml.stringify({
      meta: { name: 'TestApp', techStack: 'NodeJS', currentTaskId: '1.2' },
      tasks: [
        { id: '1.1', file: 'src/a.ts', desc: 'Done task', status: 'DONE' },
        { id: '1.2', file: 'src/b.ts', desc: 'Current task', status: 'PENDING' },
      ]
    }));
  });

  afterEach(() => {
    fs.rmSync(testDir, { recursive: true, force: true });
  });

  it('should insert blocking task with UPPERCASE PENDING status', async () => {
    const planner = new Planner(testDir);
    await planner.insertBlockingTask('1.2', 'hotfix-1', 'Critical hotfix needed');

    const manifestRaw = fs.readFileSync(path.join(engineDir, 'manifest.yaml'), 'utf8');
    const manifest = yaml.parse(manifestRaw);

    const hotfixTask = manifest.tasks.find((t: any) => t.id === 'hotfix-1');
    expect(hotfixTask).toBeDefined();
    // Must be 'PENDING' not 'pending' to be recognized by getReadyTasks()
    expect(hotfixTask.status).toBe('PENDING');
  });

  it('getReadyTasks should recognize the blocking task as ready after fix', async () => {
    const planner = new Planner(testDir);
    await planner.insertBlockingTask('1.2', 'hotfix-1', 'Critical hotfix needed');

    const controller = new TaskController(testDir);
    const manifest = controller.getManifest();
    const readyTasks = controller.getReadyTasks(manifest);

    const hotfixInReady = readyTasks.find((t: any) => t.id === 'hotfix-1');
    expect(hotfixInReady).toBeDefined();
  });
});

// ────────────────────────────────────────────────
// GAP-07: Verify advance-task creates snapshot (tested at controller level)
// Note: full snapshot test requires git integration — this tests the controller state
// ────────────────────────────────────────────────
describe('GAP-07: advanceTask marks task DONE and moves to next', () => {
  const testDir = path.join(__dirname, 'temp-gap07');

  beforeEach(() => {
    fs.mkdirSync(testDir, { recursive: true });
    const controller = new TaskController(testDir);
    controller.init('SnapApp', 'NodeJS');

    // Inject a second task manually
    const engineDir = path.join(testDir, '.engine');
    const manifestRaw = fs.readFileSync(path.join(engineDir, 'manifest.yaml'), 'utf8');
    const manifest = yaml.parse(manifestRaw);
    manifest.tasks.push({ id: '1.2', file: 'src/b.ts', desc: 'Second task', status: 'PENDING' });
    fs.writeFileSync(path.join(engineDir, 'manifest.yaml'), yaml.stringify(manifest));
    fs.writeFileSync(path.join(engineDir, 'tasks', 'task-1.2.md'), '# Task 1.2\nDo the second thing.');
  });

  afterEach(() => {
    fs.rmSync(testDir, { recursive: true, force: true });
  });

  it('should mark current task DONE and return next task id', () => {
    const controller = new TaskController(testDir);
    const nextId = controller.advanceTask('Completed setup task');

    expect(nextId).toBe('1.2');

    const manifest = controller.getManifest();
    const setupTask = manifest.tasks.find((t: any) => t.id === 'setup');
    expect(setupTask?.status).toBe('DONE');
    expect(manifest.meta.currentTaskId).toBe('1.2');
  });

  it('should return null when all tasks are done', () => {
    const controller = new TaskController(testDir);
    controller.advanceTask('Completed setup');
    const result = controller.advanceTask('Completed 1.2');
    expect(result).toBeNull();
  });

  it('should append summary to context.md', () => {
    const controller = new TaskController(testDir);
    controller.advanceTask('Setup the database connection');
    const contextPath = path.join(testDir, '.engine', 'context.md');
    expect(fs.existsSync(contextPath)).toBe(true);
    const content = fs.readFileSync(contextPath, 'utf8');
    expect(content).toContain('Setup the database connection');
  });
});
