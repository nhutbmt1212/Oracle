import { describe, it, expect, vi, beforeEach } from 'vitest';
import { Planner } from '../src/planner';
import * as fs from 'fs';
import * as yaml from 'yaml';

vi.mock('fs', () => ({
  existsSync: vi.fn().mockReturnValue(true),
  readFileSync: vi.fn().mockReturnValue('meta:\n  currentTaskId: "1.1"\ntasks:\n  - id: "1.1"\n    file: "src/db.ts"\n    desc: "Init DB"'),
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
    
    // Should call writeFileSync to update the manifest
    expect(fs.writeFileSync).toHaveBeenCalled();
    const callArgs = (fs.writeFileSync as any).mock.calls[0];
    expect(callArgs[0]).toContain('manifest.yaml');
    expect(callArgs[1]).toContain('Add auth feature');
  });
});
