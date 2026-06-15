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
