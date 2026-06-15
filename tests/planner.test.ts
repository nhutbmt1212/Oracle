import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import * as fs from 'fs';
import * as path from 'path';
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
});
