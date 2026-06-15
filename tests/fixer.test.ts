import { describe, it, expect } from 'vitest';
import { ErrorFixer } from '../src/fixer';

describe('ErrorFixer', () => {
  it('should translate stack traces into non-tech friendly Vietnamese text', async () => {
    const fixer = new ErrorFixer();
    const result = await fixer.translateAndFix('TypeError: Cannot read property "id" of null');
    
    expect(result).toContain('Lỗi hiển thị');
    expect(result).toContain('dữ liệu đầu vào');
  });
});
