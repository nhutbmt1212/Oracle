import { vi } from 'vitest';

export const mockFs = {
  existsSync: vi.fn().mockReturnValue(false),
  mkdirSync: vi.fn(),
  writeFileSync: vi.fn(),
  readFileSync: vi.fn().mockReturnValue(''),
  rmSync: vi.fn(),
};
