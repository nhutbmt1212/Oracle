import { describe, it, expect } from 'vitest';
import { AnalystAI } from '../src/analyst';

describe('AnalystAI', () => {
  it('should flag diffs that deviate from the target task instructions', async () => {
    const analyst = new AnalystAI('mock-api-key');
    const taskSpec = 'Create a helper function for db in src/db.ts';
    const diff = 'diff --git a/src/unrelated.ts b/src/unrelated.ts\n+const token = "bad";';
    
    // We mock the AI call locally for unit testing
    const result = await analyst.validateDiffMock(diff, taskSpec);
    expect(result.valid).toBe(false);
    expect(result.reason).toContain('unrelated.ts');
  });
});
