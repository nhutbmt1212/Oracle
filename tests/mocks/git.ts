import { vi } from 'vitest';

export const mockGit = {
  checkIsRepo: vi.fn().mockResolvedValue(true),
  diff: vi.fn().mockResolvedValue(''),
  add: vi.fn().mockResolvedValue(''),
  commit: vi.fn().mockResolvedValue(''),
  checkout: vi.fn().mockResolvedValue(''),
  stash: vi.fn().mockResolvedValue(''),
  stashList: vi.fn().mockResolvedValue({ all: [] }),
};

export const mockSimpleGit = vi.fn(() => mockGit);
