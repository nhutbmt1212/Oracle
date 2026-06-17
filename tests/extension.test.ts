import { describe, it, expect, vi } from 'vitest';
import { OracleExtension } from '../src/extension';
import * as fs from 'fs';

vi.mock('../src/controller', () => ({
  TaskController: vi.fn().mockImplementation(() => ({
    init: vi.fn(),
    getManifest: vi.fn().mockReturnValue({ meta: { currentTaskId: '1.1' }, tasks: [] }),
    getActiveTaskContent: vi.fn().mockReturnValue('Modify src/db.ts'),
    advanceTask: vi.fn().mockReturnValue('1.2'),
    getWorkspaceDir: vi.fn().mockReturnValue('/mock')
  }))
}));
vi.mock('../src/watcher', () => ({
  Watcher: vi.fn().mockImplementation(() => ({
    getWorkspaceDiff: vi.fn().mockResolvedValue('diff --git a/src/db.ts b/src/db.ts\n+const x=1;'),
    rollback: vi.fn().mockResolvedValue(undefined),
    createSnapshot: vi.fn().mockResolvedValue(undefined)  // GAP-07: mock added
  }))
}));
vi.mock('../src/rulesManager', () => ({
  RulesManager: vi.fn().mockImplementation(() => ({
    buildGenerationPrompt: vi.fn().mockReturnValue('\n---\n⚡ RULES GENERATION REQUIRED\n'),
    updateActiveTaskSection: vi.fn(),
    validateRules: vi.fn().mockReturnValue({ valid: true, missingSections: [] }),
  }))
}));
vi.mock('../src/analyst', () => ({
  AnalystAI: vi.fn().mockImplementation(() => ({
    validateDiffReal: vi.fn().mockResolvedValue({ valid: true })
  }))
}));
vi.mock('../src/planner', () => ({
  Planner: vi.fn().mockImplementation(() => ({
    mutatePlan: vi.fn().mockResolvedValue(undefined)
  }))
}));


describe('OracleExtension handleCommand', () => {
  it('should handle /init-project command', async () => {
    const ext = new OracleExtension('/mock');
    const result = await ext.handleCommand('/init-project', 'MyApp', 'NodeJS');
    expect(result).toContain('initialized');
  });

  it('should handle /check-status command', async () => {
    const ext = new OracleExtension('/mock');
    const result = await ext.handleCommand('/check-status');
    expect(result).toContain('1.1');
  });

  it('should handle /revert-task command', async () => {
    const ext = new OracleExtension('/mock');
    const result = await ext.handleCommand('/revert-task', '1.1');
    expect(result).toContain('1.1');
    expect(result).toContain('Reverted');
  });

  it('should handle /modify-plan command', async () => {
    const ext = new OracleExtension('/mock');
    const tasks = [{ id: '1.2', file: 'auth.ts', desc: 'Add auth', instruction: 'do auth' }];
    const result = await ext.handleCommand('/modify-plan', JSON.stringify(tasks));
    expect(result).toContain('updated');
    expect(result).toContain('1');
  });

  it('should return unknown command message for unknown inputs', async () => {
    const ext = new OracleExtension('/mock');
    const result = await ext.handleCommand('/unknown-cmd');
    expect(result).toContain('Unknown command');
  });

  it('should return ALERT when /revert-task has no task ID', async () => {
    const ext = new OracleExtension('/mock');
    const result = await ext.handleCommand('/revert-task');
    expect(result).toContain('ALERT');
  });

  it('should return ALERT when /modify-plan has no requirement', async () => {
    const ext = new OracleExtension('/mock');
    const result = await ext.handleCommand('/modify-plan');
    expect(result).toContain('ALERT');
  });

  it('should trigger circuit breaker if check-status fails repeatedly', async () => {
    const { AnalystAI } = await import('../src/analyst');
    const { TaskController } = await import('../src/controller');
    vi.mocked(AnalystAI).mockImplementationOnce(() => ({
      validateDiffReal: vi.fn().mockResolvedValue({ valid: false, reason: 'Error syntax' })
    }) as any);
    vi.mocked(TaskController).mockImplementationOnce(() => ({
      init: vi.fn(),
      getManifest: vi.fn().mockReturnValue({ meta: { currentTaskId: '1.1' }, tasks: [] }),
      getActiveTaskContent: vi.fn().mockReturnValue('Modify src/db.ts'),
      incrementRetry: vi.fn().mockReturnValue(4) // Simulating 4th failure
    }) as any);

    const ext = new OracleExtension('/mock');
    const result = await ext.handleCommand('/check-status');
    expect(result).toContain('FATAL CIRCUIT BREAKER');
  });

  it('should summarize context during advance-task if too large', async () => {
    const { AnalystAI } = await import('../src/analyst');
    const { TaskController } = await import('../src/controller');
    

    const mockSummarize = vi.fn().mockResolvedValue('summarized context');
    vi.mocked(AnalystAI).mockImplementationOnce(() => ({
      summarizeContext: mockSummarize
    }) as any);
    
    const mockAdvance = vi.fn().mockReturnValue('1.2');
    const path = require('path');
    const testDir = path.join(__dirname, 'temp-ext');
    const engineDir = path.join(testDir, '.engine');
    if (!fs.existsSync(engineDir)) {
      fs.mkdirSync(engineDir, { recursive: true });
    }
    
    // Simulate a very large context
    const largeContext = Array(150).fill('line').join('\n');
    fs.writeFileSync(path.join(engineDir, 'context.md'), largeContext, 'utf8');
    
    vi.mocked(TaskController).mockImplementationOnce(() => ({
      getWorkspaceDir: vi.fn().mockReturnValue(testDir),
      getManifest: vi.fn().mockReturnValue({ meta: { currentTaskId: '1.1' }, tasks: [] }),
      advanceTask: mockAdvance,
      getActiveTaskContent: vi.fn().mockReturnValue('')
    }) as any);

    const ext = new OracleExtension(testDir);
    
    await ext.handleCommand('/advance-task', 'did some work');
    
    expect(mockSummarize).toHaveBeenCalledWith(largeContext);
    const updatedContext = fs.readFileSync(path.join(engineDir, 'context.md'), 'utf8');
    expect(updatedContext).toBe('summarized context');
    
    fs.rmSync(testDir, { recursive: true, force: true });
  });

  it('should sync rules.md and report auto-advance when modify-plan transitions from setup', async () => {
    const { TaskController } = await import('../src/controller');
    const { RulesManager } = await import('../src/rulesManager');
    const { Planner } = await import('../src/planner');

    const mockUpdateActiveTaskSection = vi.fn();

    vi.mocked(RulesManager).mockImplementationOnce(() => ({
      buildGenerationPrompt: vi.fn().mockReturnValue(''),
      updateActiveTaskSection: mockUpdateActiveTaskSection,
      validateRules: vi.fn().mockReturnValue({ valid: true, missingSections: [] }),
    }) as any);

    vi.mocked(TaskController).mockImplementationOnce(() => ({
      init: vi.fn(),
      // First call (before mutatePlan): setup is current
      // Second call (after mutatePlan): auto-advanced to 1.1
      getManifest: vi.fn()
        .mockReturnValueOnce({ meta: { currentTaskId: 'setup' }, tasks: [] })
        .mockReturnValueOnce({ meta: { currentTaskId: '1.1' }, tasks: [] }),
      getActiveTaskContent: vi.fn().mockReturnValue('Implement src/auth.ts'),
      advanceTask: vi.fn().mockReturnValue(null),
      incrementRetry: vi.fn().mockReturnValue(0),
    }) as any);

    vi.mocked(Planner).mockImplementationOnce(() => ({
      mutatePlan: vi.fn().mockResolvedValue(undefined),
      insertBlockingTask: vi.fn().mockResolvedValue(undefined),
    }) as any);

    const ext = new OracleExtension('/mock');
    const tasks = [{ id: '1.1', file: 'src/auth.ts', desc: 'Auth', instruction: 'Do auth.' }];
    const result = await ext.handleCommand('/modify-plan', JSON.stringify(tasks));

    expect(result).toContain('Auto-advanced');
    expect(mockUpdateActiveTaskSection).toHaveBeenCalledWith('1.1', 'Implement src/auth.ts');
  });

  it('/get-current-task should truncate task content longer than 1000 chars', async () => {
    const { TaskController } = await import('../src/controller');

    const longContent = 'A'.repeat(2000);
    vi.mocked(TaskController).mockImplementationOnce(() => ({
      getManifest: vi.fn().mockReturnValue({
        meta: { currentTaskId: '1.1', name: 'TestApp', techStack: 'TypeScript' },
        tasks: [{ id: '1.1', desc: 'Auth', file: 'src/auth.ts', status: 'PENDING' }]
      }),
      getActiveTaskContent: vi.fn().mockReturnValue(longContent),
    }) as any);

    const ext = new OracleExtension('/mock');
    const result = await ext.handleCommand('/get-current-task');
    const parsed = JSON.parse(result);

    expect(parsed.content.length).toBeLessThanOrEqual(1050);
    expect(parsed.content).toContain('[truncated]');
    expect(parsed.taskId).toBe('1.1');
  });

  it('/import-project should scan workspace and return grouped file report', async () => {
    const { TaskController } = await import('../src/controller');
    const os = await import('os');
    const pathMod = await import('path');

    const tmpDir = fs.mkdtempSync(pathMod.join(os.tmpdir(), 'oracle-import-'));
    fs.writeFileSync(pathMod.join(tmpDir, 'index.ts'), 'export const x = 1;');
    fs.mkdirSync(pathMod.join(tmpDir, 'src'), { recursive: true });
    fs.writeFileSync(pathMod.join(tmpDir, 'src', 'app.py'), 'x = 1');

    vi.mocked(TaskController).mockImplementationOnce(() => ({
      getWorkspaceDir: vi.fn().mockReturnValue(tmpDir),
    }) as any);

    const ext = new OracleExtension('/mock');
    const result = await ext.handleCommand('/import-project');

    fs.rmSync(tmpDir, { recursive: true, force: true });

    expect(result).toContain('code files');
    expect(result).toContain('Next:');
    expect(result).toContain('modify_plan');
  });
});
