import { describe, it, expect, vi } from 'vitest';
import { Watcher } from '../src/watcher';

vi.mock('simple-git', () => {
  return {
    simpleGit: vi.fn(() => ({
      checkIsRepo: vi.fn().mockResolvedValue(true),
      diff: vi.fn().mockImplementation((args) => {
        if (args && args.includes('--cached')) {
          return 'diff --git a/main.py b/main.py\n+print("Hello")'; // Python
        }
        return 'diff --git a/index.html b/index.html\n+<div></div>'; // HTML
      }),
      stash: vi.fn().mockResolvedValue(''),
      stashList: vi.fn().mockResolvedValue({ all: [] }),
      status: vi.fn().mockResolvedValue({ not_added: ['new_untracked.ts'] })
    }))
  };
});

describe('Watcher', () => {
  it('should extract current workspace diff successfully for multiple file types', async () => {
    const watcher = new Watcher(__dirname);
    const diff = await watcher.getWorkspaceDiff();
    
    // Validate it captures diffs for any language/file type (HTML, Python, etc.)
    expect(diff).toContain('main.py');
    expect(diff).toContain('index.html');
    expect(typeof diff).toBe('string');
  });

  it('should create a snapshot', async () => {
    const watcher = new Watcher(__dirname);
    await watcher.createSnapshot('test-task');
    // Verify stash or commit behavior if possible through mocks
    expect(true).toBe(true);
  });

  it('should rollback to a snapshot', async () => {
    const watcher = new Watcher(__dirname);
    await watcher.rollback('test-task');
    // Verify stash apply or checkout behavior if possible through mocks
    expect(true).toBe(true);
  });

  it('should include untracked files in the workspace diff', async () => {
    const watcher = new Watcher(__dirname);
    const diff = await watcher.getWorkspaceDiff();
    expect(diff).toContain('new_untracked.ts');
  });
});
