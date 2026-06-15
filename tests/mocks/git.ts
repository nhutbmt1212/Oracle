import { vi } from 'vitest';

export const mockGit = {
  checkIsRepo: vi.fn().mockResolvedValue(true),
  diff: vi.fn().mockResolvedValue(''),
};

export const mockSimpleGit = vi.fn(() => mockGit);
