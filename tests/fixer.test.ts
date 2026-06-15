import { describe, it, expect } from 'vitest';
import { ErrorFixer } from '../src/fixer';

describe('ErrorFixer', () => {
  it('should translate stack traces into non-tech friendly Vietnamese text', async () => {
    const fixer = new ErrorFixer();
    const result = await fixer.translateAndFix('TypeError: Cannot read property "id" of null');
    
    expect(result).toContain('Lỗi');
  });

  it('should extract file paths and line numbers from Node.js stack trace', async () => {
    const fixer = new ErrorFixer();
    const trace = `TypeError: Cannot read properties of undefined (reading 'length')
    at Watcher.getWorkspaceDiff (D:\\GuildeCode\\src\\watcher.ts:20:25)
    at Object.<anonymous> (D:\\GuildeCode\\tests\\watcher.test.ts:15:10)`;

    const result = await fixer.translateAndFix(trace);
    expect(result).toContain('watcher.ts:20');
  });

  it('should handle traces with multiple error files', async () => {
    const fixer = new ErrorFixer();
    const trace = `Error: Something failed
    at Controller.init (D:\\project\\src\\controller.ts:45:5)
    at OracleExtension.activate (D:\\project\\src\\extension.ts:12:3)`;

    const result = await fixer.translateAndFix(trace);
    expect(result).toContain('controller.ts:45');
    expect(result).toContain('extension.ts:12');
  });

  it('should return a user-friendly message when no stack trace files are found', async () => {
    const fixer = new ErrorFixer();
    const result = await fixer.translateAndFix('Unknown error occurred');
    expect(result).toContain('Lỗi');
  });
});
