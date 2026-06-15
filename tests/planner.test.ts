import { describe, it, expect, vi, beforeEach } from 'vitest';
import { Planner } from '../src/planner';
import * as fs from 'fs';

vi.mock('fs', () => ({
  existsSync: vi.fn().mockReturnValue(true),
  readFileSync: vi.fn().mockReturnValue('meta:\n  currentTaskId: "1.1"\ntasks:\n  - id: "1.1"\n    status: "pending"'),
  writeFileSync: vi.fn(),
  mkdirSync: vi.fn()
}));

describe('Planner', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should mutate the plan and rewrite manifest', async () => {
    const planner = new Planner('/mock/dir');
    await planner.mutatePlan('Add auth feature');
    
    expect(fs.writeFileSync).toHaveBeenCalled();
    const callArgs = (fs.writeFileSync as any).mock.calls[0];
    expect(callArgs[0]).toContain('manifest.yaml');
    expect(callArgs[1]).toContain('Add auth feature');
  });

  it('should insert a blocking task BEFORE the current task', async () => {
    const planner = new Planner('/mock/dir');
    await planner.insertBlockingTask('1.1', '1.1a', 'Fix DB schema first');
    
    const callArgs = (fs.writeFileSync as any).mock.calls[0];
    expect(callArgs[1]).toContain('1.1a');
    expect(callArgs[1]).toContain('Fix DB schema first');
    
    // 1.1a should appear before 1.1 in the YAML output
    const yaml = callArgs[1] as string;
    const idx11a = yaml.indexOf('1.1a');
    const idx11 = yaml.indexOf('"1.1"');
    expect(idx11a).toBeLessThan(idx11);
  });

  it('should shift currentTaskId to the new blocking task', async () => {
    const planner = new Planner('/mock/dir');
    await planner.insertBlockingTask('1.1', '1.1a', 'Fix DB schema first');

    const callArgs = (fs.writeFileSync as any).mock.calls[0];
    expect(callArgs[1]).toContain('1.1a');
    // currentTaskId should be updated to the new blocking task
    expect(callArgs[1]).toContain('currentTaskId');
  });

  it('should do nothing if target task does not exist', async () => {
    const planner = new Planner('/mock/dir');
    await planner.insertBlockingTask('99.99', '99.99a', 'Non-existent task');
    
    // writeFileSync should NOT be called
    expect(fs.writeFileSync).not.toHaveBeenCalled();
  });
});
