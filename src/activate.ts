import * as vscode from 'vscode';
import * as path from 'path';
import { OracleExtension } from './extension';
import { Watcher } from './watcher';
import { Planner } from './planner';
import { SidebarProvider } from './sidebarProvider';
import { exec } from 'child_process';

let oracle: OracleExtension | undefined;

export async function activate(context: vscode.ExtensionContext): Promise<void> {
  const workspaceDir = vscode.workspace.workspaceFolders?.[0]?.uri.fsPath;
  if (!workspaceDir) {
    vscode.window.showErrorMessage('Oracle: No workspace folder found. Please open a project folder.');
    return;
  }

  oracle = new OracleExtension(workspaceDir);
  const watcher = new Watcher(workspaceDir);
  const planner = new Planner(workspaceDir);

  const copyToChat = async (text: string) => {
    await vscode.env.clipboard.writeText(text);
    vscode.window.showInformationMessage(`Copied: "${text}". Please paste (Ctrl+V) into the AI Chat!`);
    // Attempt to focus standard chat views if they exist
    try { vscode.commands.executeCommand('workbench.panel.chat.view.focus'); } catch (e) {}
  };

  // oracle.initProject
  const initCmd = vscode.commands.registerCommand('oracle.initProject', () => {
    copyToChat('@oracle Init project');
  });

  // oracle.checkStatus
  const checkCmd = vscode.commands.registerCommand('oracle.checkStatus', () => {
    copyToChat('@oracle Check status');
  });

  // oracle.revertTask
  const revertCmd = vscode.commands.registerCommand('oracle.revertTask', () => {
    copyToChat('@oracle Revert task: ');
  });

  // oracle.modifyPlan
  const modifyCmd = vscode.commands.registerCommand('oracle.modifyPlan', () => {
    copyToChat('@oracle Add quick task: ');
  });

  // oracle.advanceTask
  const advanceCmd = vscode.commands.registerCommand('oracle.advanceTask', () => {
    copyToChat('@oracle Advance task: ');
  });

  // oracle.brainstormPlan
  const brainstormCmd = vscode.commands.registerCommand('oracle.brainstormPlan', () => {
    copyToChat('@oracle Brainstorm Plan');
  });

  // oracle.autoPilot
  const autoPilotCmd = vscode.commands.registerCommand('oracle.autoPilot', () => {
    copyToChat('@oracle start Auto-Pilot');
  });

  // oracle.installSkill
  const installCmd = vscode.commands.registerCommand('oracle.installSkill', () => {
    const scriptPath = path.join(context.extensionPath, 'scripts', 'install-skill.js');
    vscode.window.showInformationMessage('Installing Oracle & Superpowers skills...');
    exec(`node "${scriptPath}"`, (error, stdout, stderr) => {
      if (error) {
        vscode.window.showErrorMessage(`Failed to install skills: ${stderr || error.message}`);
      } else {
        vscode.window.showInformationMessage('Successfully installed skills! Please click "Refresh UI" to update the buttons.');
      }
    });
  });

  // oracle.uninstallSkill
  const uninstallCmd = vscode.commands.registerCommand('oracle.uninstallSkill', () => {
    const scriptPath = path.join(context.extensionPath, 'scripts', 'uninstall-skill.js');
    vscode.window.showInformationMessage('Uninstalling skills...');
    exec(`node "${scriptPath}"`, (error, stdout, stderr) => {
      if (error) {
        vscode.window.showErrorMessage(`Failed to uninstall skills: ${stderr || error.message}`);
      } else {
        vscode.window.showInformationMessage('Successfully uninstalled skills! Please click "Refresh UI" to update the buttons.');
      }
    });
  });

  context.subscriptions.push(initCmd, checkCmd, revertCmd, modifyCmd, advanceCmd, brainstormCmd, autoPilotCmd, installCmd, uninstallCmd);

  // Register Webview UI
  const sidebarProvider = new SidebarProvider(context.extensionUri);
  context.subscriptions.push(
    vscode.window.registerWebviewViewProvider(
      'oracle.sidebarView',
      sidebarProvider
    )
  );
}

export function deactivate(): void {
  oracle = undefined;
}
