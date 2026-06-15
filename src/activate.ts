import * as vscode from 'vscode';
import { OracleExtension } from './extension';
import { Watcher } from './watcher';
import { Planner } from './planner';
import { SidebarProvider } from './sidebarProvider';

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

  // oracle.initProject → /init-project
  const initCmd = vscode.commands.registerCommand('oracle.initProject', async () => {
    const appName = (await vscode.window.showInputBox({ prompt: 'Project name?' })) ?? 'App';
    const tech = (await vscode.window.showInputBox({ prompt: 'Tech stack? (e.g. NodeJS, Python)' })) ?? 'NodeJS';
    const result = await oracle!.handleCommand('/init-project', appName, tech);
    vscode.window.showInformationMessage(`Oracle: ${result}`);
  });

  // oracle.checkStatus → /check-status
  const checkCmd = vscode.commands.registerCommand('oracle.checkStatus', async () => {
    const result = await oracle!.handleCommand('/check-status');
    if (result.startsWith('ALERT')) {
      vscode.window.showErrorMessage(result);
    } else {
      vscode.window.showInformationMessage(`Oracle: ${result}`);
    }
  });

  // oracle.revertTask → /revert-task
  const revertCmd = vscode.commands.registerCommand('oracle.revertTask', async () => {
    const taskId = await vscode.window.showInputBox({ prompt: 'Task ID to revert?' });
    if (!taskId) return;
    await watcher.rollback(taskId);
    vscode.window.showInformationMessage(`Oracle: Reverted to snapshot for task ${taskId}`);
  });

  // oracle.modifyPlan → /modify-plan
  const modifyCmd = vscode.commands.registerCommand('oracle.modifyPlan', async () => {
    const input = await vscode.window.showInputBox({ prompt: 'Enter JSON array of tasks' });
    if (input) {
      try {
        const tasks = JSON.parse(input);
        await planner.mutatePlan(tasks);
        vscode.window.showInformationMessage('Oracle: Plan updated successfully!');
      } catch (e) {
        vscode.window.showErrorMessage('Oracle: Invalid JSON provided.');
      }
    }
  });

  context.subscriptions.push(initCmd, checkCmd, revertCmd, modifyCmd);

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
