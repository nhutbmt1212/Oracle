import * as vscode from 'vscode';
import * as path from 'path';
import * as fs from 'fs';
import * as yaml from 'yaml';
import * as os from 'os';

export class SidebarProvider implements vscode.WebviewViewProvider {
  constructor(private readonly _extensionUri: vscode.Uri) {}

  public resolveWebviewView(
    webviewView: vscode.WebviewView,
    context: vscode.WebviewViewResolveContext,
    _token: vscode.CancellationToken,
  ) {
    webviewView.webview.options = {
      enableScripts: true,
      localResourceRoots: [this._extensionUri],
    };

    webviewView.webview.html = this._getHtmlForWebview(webviewView.webview);

    webviewView.webview.onDidReceiveMessage((data) => {
      switch (data.type) {
        case 'command': {
          vscode.commands.executeCommand(data.value);
          break;
        }
        case 'refresh': {
          webviewView.webview.html = this._getHtmlForWebview(webviewView.webview);
          break;
        }
      }
    });

    // Optionally auto-refresh when visible
    webviewView.onDidChangeVisibility(() => {
      if (webviewView.visible) {
        webviewView.webview.html = this._getHtmlForWebview(webviewView.webview);
      }
    });
  }

  private _getHtmlForWebview(webview: vscode.Webview): string {
    const workspaceFolders = vscode.workspace.workspaceFolders;
    let manifestData = null;

    // Check if skills are installed
    const geminiDir = path.join(os.homedir(), '.gemini');
    const oracleSkillDir = path.join(geminiDir, 'config', 'skills', 'oracle');
    const isSkillInstalled = fs.existsSync(oracleSkillDir);

    if (workspaceFolders) {
      const manifestPath = path.join(workspaceFolders[0].uri.fsPath, '.engine', 'manifest.yaml');
      if (fs.existsSync(manifestPath)) {
        try {
          manifestData = yaml.parse(fs.readFileSync(manifestPath, 'utf8'));
        } catch (e) {
          console.error(e);
        }
      }
    }

    const isInitialized = manifestData !== null;
    const projectName = manifestData?.meta?.name || 'Uninitialized';
    const currentTask = manifestData?.meta?.currentTaskId || 'None';
    const tasks = manifestData?.tasks || [];

    const tasksHtml = tasks.map((t: any) => `
      <div class="task ${t.status === 'DONE' ? 'done' : (t.id === currentTask ? 'active' : 'pending')}">
        <div class="task-header">
          <span class="task-id">[${t.id}]</span>
          <span class="task-status">${t.status || 'PENDING'}</span>
        </div>
        <div class="task-desc">${t.desc}</div>
        <div class="task-file"><code>${t.file}</code></div>
      </div>
    `).join('');

    return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Project Oracle</title>
  <style>
    :root {
      --oracle-green: #00FF9D;
      --oracle-dark: #0A0A0A;
      --oracle-panel: #1A1A1A;
      --oracle-text: #E0E0E0;
    }
    body {
      background-color: var(--vscode-editor-background);
      color: var(--vscode-editor-foreground);
      font-family: var(--vscode-font-family);
      padding: 15px;
    }
    h1 {
      color: var(--oracle-green);
      font-size: 1.2rem;
      text-transform: uppercase;
      letter-spacing: 2px;
      margin-bottom: 5px;
    }
    .status-panel {
      background: var(--oracle-panel);
      border: 1px solid #333;
      padding: 10px;
      border-radius: 6px;
      margin-bottom: 20px;
    }
    .btn {
      background: transparent;
      color: var(--oracle-green);
      border: 1px solid var(--oracle-green);
      padding: 8px 12px;
      width: 100%;
      cursor: pointer;
      margin-bottom: 10px;
      border-radius: 4px;
      text-transform: uppercase;
      font-weight: bold;
      transition: all 0.2s;
    }
    .btn:hover {
      background: var(--oracle-green);
      color: var(--oracle-dark);
    }
    .task {
      background: var(--oracle-panel);
      padding: 10px;
      margin-bottom: 10px;
      border-left: 3px solid #444;
    }
    .task.active { border-left-color: var(--oracle-green); }
    .task.done { border-left-color: #555; opacity: 0.6; }
    .task-id { font-weight: bold; color: var(--oracle-green); }
    .task-file code { color: #FFA500; font-size: 0.85em; }
  </style>
</head>
<body>
  <h1>Project Oracle</h1>
  
  <div class="status-panel">
    <div><strong>Project:</strong> ${projectName}</div>
    <div><strong>Active Task:</strong> <span style="color:var(--oracle-green)">${currentTask}</span></div>
  </div>

  <div style="margin-bottom: 20px;">
    ${!isSkillInstalled ? `
      <button class="btn" style="background:var(--vscode-button-hoverBackground)" onclick="sendCommand('oracle.installSkill')">🚀 Install Oracle Skills</button>
    ` : `
      <button class="btn" style="background:#e06c75; color: white" onclick="sendCommand('oracle.uninstallSkill')">🗑️ Uninstall Skills</button>
    `}
  </div>

  ${!isInitialized ? `
    <button class="btn" onclick="sendCommand('oracle.initProject')">Init Project</button>
  ` : ''}
  
  ${isInitialized ? `
    <button class="btn" onclick="sendCommand('oracle.checkStatus')">Check Status</button>
    <button class="btn" onclick="sendCommand('oracle.brainstormPlan')">Brainstorm Plan</button>
    <button class="btn" onclick="sendCommand('oracle.modifyPlan')">Add Quick Task</button>
    <button class="btn" onclick="sendCommand('oracle.revertTask')">Revert Task</button>
    <button class="btn" onclick="sendCommand('oracle.advanceTask')">Advance Task</button>
    <button class="btn" onclick="sendCommand('oracle.autoPilot')">Auto-Pilot</button>
    <button class="btn" onclick="sendCommand('workbench.action.webview.reloadWebviewAction')">Refresh UI</button>
  ` : ''}

  <h2 style="font-size: 1rem; margin-top: 20px;">Task Pipeline</h2>
  <div class="task-list">
    ${tasksHtml || '<p style="opacity: 0.5;">No tasks found.</p>'}
  </div>

  <script>
    const vscode = acquireVsCodeApi();
    function sendCommand(cmd) {
      vscode.postMessage({ type: 'command', value: cmd });
      setTimeout(() => {
        vscode.postMessage({ type: 'refresh' });
      }, 1000);
    }
  </script>
</body>
</html>`;
  }
}
