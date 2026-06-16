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

  it('should increment retry count for a task', () => {
    const controller = new TaskController(testDir);
    controller.init('My App', 'React');
    
    // Default is 0, incrementing should return 1
    const count1 = controller.incrementRetry();
    expect(count1).toBe(1);
    
    // Check manifest actually saved it
    let manifest = controller.getManifest();
    expect(manifest.tasks[0].retryCount).toBe(1);

    const count2 = controller.incrementRetry();
    expect(count2).toBe(2);
  });

  it('should remove .engine from .gitignore if present during init', () => {
    const gitignorePath = path.join(testDir, '.gitignore');
    fs.writeFileSync(gitignorePath, 'node_modules\n.engine\ndist\n', 'utf8');
    
    const controller = new TaskController(testDir);
    controller.init('My App', 'React');
    
    const ignoreContent = fs.readFileSync(gitignorePath, 'utf8');
    expect(ignoreContent).not.toContain('.engine');
    expect(ignoreContent).toContain('node_modules');
    expect(ignoreContent).toContain('dist');
  });

  it('getManifest should throw when manifest has git merge conflict markers', () => {
    const engineDir = path.join(testDir, '.engine');
    fs.mkdirSync(engineDir, { recursive: true });
    fs.writeFileSync(path.join(engineDir, 'manifest.yaml'),
      `<<<<<<< HEAD\nmeta:\n  name: App\n=======\nmeta:\n  name: Other\n>>>>>>> branch\n`,
      'utf8'
    );
    const controller = new TaskController(testDir);
    expect(() => controller.getManifest()).toThrow('MANIFEST CONFLICT');
  });
});
