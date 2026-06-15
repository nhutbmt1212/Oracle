import { describe, it, expect, vi } from 'vitest';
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

// ─── VS Code activate() command registration ───────────────────────────────

vi.mock('vscode', () => ({
  window: {
    showInformationMessage: vi.fn(),
    showErrorMessage: vi.fn(),
    showInputBox: vi.fn().mockResolvedValue('My App'),
    registerWebviewViewProvider: vi.fn()
  },
  commands: {
    registerCommand: vi.fn((_id: string, _handler: () => void) => ({ dispose: vi.fn() })),
    executeCommand: vi.fn()
  },
  workspace: {
    workspaceFolders: [{ uri: { fsPath: 'D:/GuildeCode' } }]
  },
  env: {
    clipboard: {
      writeText: vi.fn()
    }
  }
}));

describe('activate() command registration', () => {
  it('should register all 9 oracle commands on activate', async () => {
    const vscode = await import('vscode');
    const { activate } = await import('../src/activate');

    const mockContext = { subscriptions: [] as any[] };
    await activate(mockContext as any);

    expect(vscode.commands.registerCommand).toHaveBeenCalledWith('oracle.initProject', expect.any(Function));
    expect(vscode.commands.registerCommand).toHaveBeenCalledWith('oracle.checkStatus', expect.any(Function));
    expect(vscode.commands.registerCommand).toHaveBeenCalledWith('oracle.revertTask', expect.any(Function));
    expect(vscode.commands.registerCommand).toHaveBeenCalledWith('oracle.modifyPlan', expect.any(Function));
    expect(vscode.commands.registerCommand).toHaveBeenCalledWith('oracle.advanceTask', expect.any(Function));
    expect(vscode.commands.registerCommand).toHaveBeenCalledWith('oracle.brainstormPlan', expect.any(Function));
    expect(vscode.commands.registerCommand).toHaveBeenCalledWith('oracle.autoPilot', expect.any(Function));
    expect(vscode.commands.registerCommand).toHaveBeenCalledWith('oracle.installSkill', expect.any(Function));
    expect(vscode.commands.registerCommand).toHaveBeenCalledWith('oracle.uninstallSkill', expect.any(Function));
  });
});
