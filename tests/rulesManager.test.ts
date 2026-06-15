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
