import { describe, it, expect } from 'vitest';
import pkg from '../package.json';

describe('package.json VS Code Extension Fields', () => {
  it('should declare a vscode engine version', () => {
    expect((pkg as any).engines?.vscode).toBeDefined();
    expect((pkg as any).engines?.vscode).toContain('^');
  });

  it('should have at least one activation event', () => {
    expect((pkg as any).activationEvents).toBeDefined();
    expect(Array.isArray((pkg as any).activationEvents)).toBe(true);
    expect((pkg as any).activationEvents.length).toBeGreaterThan(0);
  });

  it('should declare contributes.commands with all oracle commands', () => {
    const commands: any[] = (pkg as any).contributes?.commands ?? [];
    const ids = commands.map((c: any) => c.command);
    expect(ids).toContain('oracle.initProject');
    expect(ids).toContain('oracle.checkStatus');
    expect(ids).toContain('oracle.revertTask');
    expect(ids).toContain('oracle.modifyPlan');
  });

  it('should set main to the compiled activate entry point', () => {
    expect((pkg as any).main).toBe('./dist/activate.js');
  });
});
