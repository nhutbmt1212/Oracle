import * as vscode from 'vscode';
import * as path from 'path';
import { OracleExtension } from './extension';
import { SidebarProvider } from './sidebarProvider';
import { exec } from 'child_process';

let oracle: OracleExtension | undefined;

/** Copy text to clipboard and notify user. Exported for unit testing. */
export async function copyToChat(text: string): Promise<void> {
  try {
    await vscode.env.clipboard.writeText(text);
    vscode.window.showInformationMessage(`Copied: "${text}". Please paste (Ctrl+V) into the AI Chat!`);
    try { vscode.commands.executeCommand('workbench.panel.chat.view.focus'); } catch (_) {}
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    vscode.window.showErrorMessage(`Oracle: Failed to copy to clipboard — ${message}`);
  }
}

export async function activate(context: vscode.ExtensionContext): Promise<void> {

  // ── STEP 1: Register SidebarProvider FIRST (unconditional) ───────────────
  // Must happen before any workspace check so the panel always renders.
  const sidebarProvider = new SidebarProvider(context.extensionUri);
  context.subscriptions.push(
    vscode.window.registerWebviewViewProvider('oracle.sidebarView', sidebarProvider)
  );

  // ── STEP 2: Register skill commands (no workspace needed) ─────────────────
  const installCmd = vscode.commands.registerCommand('oracle.installSkill', () => {
    const scriptPath = path.join(context.extensionPath, 'scripts', 'install-skill.js');
    vscode.window.showInformationMessage('Installing Oracle & Superpowers skills...');
    exec(`node "${scriptPath}"`, (error, _stdout, stderr) => {
      if (error) {
        vscode.window.showErrorMessage(`Failed to install skills: ${stderr || error.message}`);
      } else {
        vscode.window.showInformationMessage('Successfully installed skills! Please click "Refresh UI" to update the buttons.');
      }
    });
  });

  const uninstallCmd = vscode.commands.registerCommand('oracle.uninstallSkill', () => {
    const scriptPath = path.join(context.extensionPath, 'scripts', 'uninstall-skill.js');
    vscode.window.showInformationMessage('Uninstalling skills...');
    exec(`node "${scriptPath}"`, (error, _stdout, stderr) => {
      if (error) {
        vscode.window.showErrorMessage(`Failed to uninstall skills: ${stderr || error.message}`);
      } else {
        vscode.window.showInformationMessage('Successfully uninstalled skills! Please click "Refresh UI" to update the buttons.');
      }
    });
  });

  context.subscriptions.push(installCmd, uninstallCmd);

  // ── STEP 3: Register oracle chat commands (copy-to-clipboard, no workspace needed) ──
  const initCmd       = vscode.commands.registerCommand('oracle.initProject',    () => { copyToChat('@oracle Init project'); });
  const checkCmd      = vscode.commands.registerCommand('oracle.checkStatus',    () => { copyToChat('@oracle Check status'); });
  const revertCmd     = vscode.commands.registerCommand('oracle.revertTask',     () => { copyToChat('@oracle Revert task: '); });
  const modifyCmd     = vscode.commands.registerCommand('oracle.modifyPlan',     () => { copyToChat('@oracle Add quick task: '); });
  const advanceCmd    = vscode.commands.registerCommand('oracle.advanceTask',    () => { copyToChat('@oracle Advance task: '); });
  const brainstormCmd = vscode.commands.registerCommand('oracle.brainstormPlan', () => { copyToChat('@oracle Brainstorm Plan'); });
  const autoPilotCmd  = vscode.commands.registerCommand('oracle.autoPilot',      () => { copyToChat('@oracle start Auto-Pilot'); });

  context.subscriptions.push(initCmd, checkCmd, revertCmd, modifyCmd, advanceCmd, brainstormCmd, autoPilotCmd);

  // ── STEP 4: Initialize OracleExtension if workspace available ────────────
  const workspaceDir = vscode.workspace.workspaceFolders?.[0]?.uri.fsPath;
  if (workspaceDir) {
    oracle = new OracleExtension(workspaceDir);
  }

  // Re-init when user opens a folder later
  context.subscriptions.push(
    vscode.workspace.onDidChangeWorkspaceFolders(() => {
      const newDir = vscode.workspace.workspaceFolders?.[0]?.uri.fsPath;
      if (newDir && !oracle) {
        oracle = new OracleExtension(newDir);
      }
    })
  );
}

export function deactivate(): void {
  oracle = undefined;
}
