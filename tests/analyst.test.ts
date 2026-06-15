import { describe, it, expect } from 'vitest';
import { AnalystAI } from '../src/analyst';

describe('AnalystAI', () => {
  it('should flag diffs that deviate from the target task instructions', async () => {
    const analyst = new AnalystAI('mock-api-key');
    const taskSpec = 'Create a helper function for db in src/db.ts';
    const diff = 'diff --git a/src/unrelated.ts b/src/unrelated.ts\n+const token = "bad";';
    
    const result = await analyst.validateDiffMock(diff, taskSpec);
    expect(result.valid).toBe(false);
    expect(result.reason).toContain('unrelated.ts');
  });

  it('should allow modifications to files explicitly in the task spec', async () => {
    const analyst = new AnalystAI('mock-api-key');
    const taskSpec = 'Modify src/auth.ts to add login function';
    const diff = 'diff --git a/src/auth.ts b/src/auth.ts\n+function login() {}';

    const result = await analyst.validateDiffMock(diff, taskSpec);
    expect(result.valid).toBe(true);
  });

  it('should block untracked files that are NOT in task scope', async () => {
    const analyst = new AnalystAI('mock-api-key');
    const taskSpec = 'Modify src/auth.ts';
    const diff = 'diff --git a/src/auth.ts b/src/auth.ts\n+x=1\nUntracked files:\nsrc/hack.ts';

    const result = await analyst.validateDiffMock(diff, taskSpec);
    expect(result.valid).toBe(false);
    expect(result.reason).toContain('src/hack.ts');
  });

  it('should allow untracked files that match the task scope', async () => {
    const analyst = new AnalystAI('mock-api-key');
    const taskSpec = 'Create src/newModule.ts as part of refactor';
    const diff = 'Untracked files:\nsrc/newModule.ts';

    const result = await analyst.validateDiffMock(diff, taskSpec);
    expect(result.valid).toBe(true);
  });

  it('should summarize context keeping the last 3 tasks intact', async () => {
    const analyst = new AnalystAI('mock-api-key');
    const oldContext = `
# Project Context

## Task 1.1 Completed (date)
Did something
## Task 1.2 Completed (date)
Did something else
## Task 1.3 Completed (date)
Third thing
## Task 1.4 Completed (date)
Fourth thing
## Task 1.5 Completed (date)
Fifth thing
`;
    const newContext = await analyst.summarizeContext(oldContext);
    
    // Should contain a summary block
    expect(newContext).toContain('[SUMMARIZED OLD TASKS]');
    // Should NOT contain Task 1.1 or 1.2 full text (they are summarized)
    expect(newContext).not.toContain('## Task 1.1 Completed');
    expect(newContext).not.toContain('## Task 1.2 Completed');
    // Should contain the last 3 tasks (1.3, 1.4, 1.5)
    expect(newContext).toContain('## Task 1.3 Completed');
    expect(newContext).toContain('## Task 1.4 Completed');
    expect(newContext).toContain('## Task 1.5 Completed');
  });
});
