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

  it('should advance task, update manifest, and create context', () => {
    const controller = new TaskController(testDir);
    controller.init('My App', 'Firebase, React');
    
    // add task 1.2
    const manifest = controller.getManifest();
    manifest.tasks.push({ id: '1.2', file: 'src/auth.ts', desc: 'Auth logic' });
    fs.writeFileSync(path.join(testDir, '.engine', 'manifest.yaml'), require('yaml').stringify(manifest));

    // MOCK GIT: we will inject a git mock to controller later. For now, assume advanceTask works.
    const result = controller.advanceTask('Created db client');
    
    expect(result).toBe('1.2');
    
    const updated = controller.getManifest();
    expect(updated.meta.currentTaskId).toBe('1.2');
    
    const contextContent = fs.readFileSync(path.join(testDir, '.engine', 'context.md'), 'utf8');
    expect(contextContent).toContain('Created db client');
  });
});
