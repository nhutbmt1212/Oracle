import { describe, it, expect, vi, beforeEach } from 'vitest';
import pkg from '../package.json';

// ─── package.json validation ───────────────────────────────────────────────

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

// ─── vscode mock ──────────────────────────────────────────────────────────

const mockWriteText = vi.fn().mockResolvedValue(undefined);
const mockShowInfo  = vi.fn();
const mockShowError = vi.fn();
const mockRegisterCommand = vi.fn((_id: string, handler: () => void) => ({ dispose: vi.fn() }));
const mockRegisterWebview = vi.fn(() => ({ dispose: vi.fn() }));
const mockExecCommand     = vi.fn();

vi.mock('vscode', () => ({
  window: {
    showInformationMessage: mockShowInfo,
    showErrorMessage: mockShowError,
    showWarningMessage: vi.fn(),
    registerWebviewViewProvider: mockRegisterWebview,
  },
  commands: {
    registerCommand: mockRegisterCommand,
    executeCommand:  mockExecCommand,
  },
  workspace: {
    workspaceFolders: [{ uri: { fsPath: 'D:/GuildeCode' } }],
    onDidChangeWorkspaceFolders: vi.fn(() => ({ dispose: vi.fn() })),
  },
  env: {
    clipboard: { writeText: mockWriteText },
  },
  Uri: { file: vi.fn() },
}));

vi.mock('../src/sidebarProvider', () => ({
  SidebarProvider: vi.fn().mockImplementation(() => ({})),
}));
vi.mock('../src/extension', () => ({
  OracleExtension: vi.fn().mockImplementation(() => ({})),
}));

// ─── copyToChat unit tests ────────────────────────────────────────────────

describe('copyToChat()', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockWriteText.mockResolvedValue(undefined);
  });

  it('should write the exact text to clipboard', async () => {
    const { copyToChat } = await import('../src/activate');
    await copyToChat('@oracle Check status');
    expect(mockWriteText).toHaveBeenCalledOnce();
    expect(mockWriteText).toHaveBeenCalledWith('@oracle Check status');
  });

  it('should show an information message after copying', async () => {
    const { copyToChat } = await import('../src/activate');
    await copyToChat('@oracle Brainstorm Plan');
    expect(mockShowInfo).toHaveBeenCalledOnce();
    // Message should mention what was copied
    expect(mockShowInfo.mock.calls[0][0]).toContain('@oracle Brainstorm Plan');
  });

  it('should show error message when clipboard.writeText rejects', async () => {
    mockWriteText.mockRejectedValueOnce(new Error('Clipboard unavailable'));
    const { copyToChat } = await import('../src/activate');
    await copyToChat('@oracle Check status');
    expect(mockShowError).toHaveBeenCalledOnce();
    expect(mockShowError.mock.calls[0][0]).toContain('Clipboard unavailable');
  });

  it('should NOT throw even if clipboard fails', async () => {
    mockWriteText.mockRejectedValueOnce(new Error('Permission denied'));
    const { copyToChat } = await import('../src/activate');
    await expect(copyToChat('@oracle Init project')).resolves.not.toThrow();
  });
});

// ─── command handler integration tests ────────────────────────────────────

describe('activate() — command handlers call clipboard.writeText', () => {
  // Capture registered handlers by command ID
  const handlers = new Map<string, () => any>();

  beforeEach(async () => {
    vi.clearAllMocks();
    mockWriteText.mockResolvedValue(undefined);
    handlers.clear();

    // Capture each handler as registerCommand is called
    mockRegisterCommand.mockImplementation((id: string, handler: () => void) => {
      handlers.set(id, handler);
      return { dispose: vi.fn() };
    });

    // Re-import fresh activate (vitest caches modules — use resetModules in vitest.config if needed)
    vi.resetModules();
    const { activate } = await import('../src/activate');
    await activate({ subscriptions: [], extensionPath: 'D:/GuildeCode', extensionUri: {} } as any);
  });

  const cases: [string, string][] = [
    ['oracle.initProject',    '@oracle Init project'],
    ['oracle.checkStatus',    '@oracle Check status'],
    ['oracle.revertTask',     '@oracle Revert task: '],
    ['oracle.modifyPlan',     '@oracle Add quick task: '],
    ['oracle.advanceTask',    '@oracle Advance task: '],
    ['oracle.brainstormPlan', '@oracle Brainstorm Plan'],
    ['oracle.autoPilot',      '@oracle start Auto-Pilot'],
  ];

  for (const [cmdId, expectedText] of cases) {
    it(`${cmdId} → clipboard.writeText("${expectedText}")`, async () => {
      const handler = handlers.get(cmdId);
      expect(handler, `handler for ${cmdId} not registered`).toBeDefined();
      await handler!();
      expect(mockWriteText).toHaveBeenCalledWith(expectedText);
    });
  }

  it('should register all 9 oracle commands', () => {
    const registeredIds = mockRegisterCommand.mock.calls.map((c: any) => c[0]);
    expect(registeredIds).toContain('oracle.initProject');
    expect(registeredIds).toContain('oracle.checkStatus');
    expect(registeredIds).toContain('oracle.revertTask');
    expect(registeredIds).toContain('oracle.modifyPlan');
    expect(registeredIds).toContain('oracle.advanceTask');
    expect(registeredIds).toContain('oracle.brainstormPlan');
    expect(registeredIds).toContain('oracle.autoPilot');
    expect(registeredIds).toContain('oracle.installSkill');
    expect(registeredIds).toContain('oracle.uninstallSkill');
  });

  it('should register SidebarProvider as first action', () => {
    expect(mockRegisterWebview).toHaveBeenCalledWith(
      'oracle.sidebarView',
      expect.any(Object)
    );
  });
});
