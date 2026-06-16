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

    // Auto-refresh when visible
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
    const tasks: any[] = manifestData?.tasks || [];

    // Progress stats
    const totalTasks = tasks.length;
    const doneTasks = tasks.filter((t: any) => t.status === 'DONE').length;
    const progressPct = totalTasks > 0 ? Math.round((doneTasks / totalTasks) * 100) : 0;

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

    // Onboarding — shown when no project initialized
    const onboardingHtml = !isInitialized ? `
      <div class="onboarding">
        <div class="onboarding-icon">🔮</div>
        <h2 class="onboarding-title">Welcome to Project Oracle</h2>
        <p class="onboarding-desc">AI-guided task management that keeps your coding agent focused and on-track.</p>
        <div class="steps">
          <div class="step"><span class="step-num">1</span><div><strong>Install Skills</strong><p>Install Oracle skills so your AI understands Oracle commands.</p></div></div>
          <div class="step"><span class="step-num">2</span><div><strong>Init Project</strong><p>Initialize Oracle's tracking engine in your workspace.</p></div></div>
          <div class="step"><span class="step-num">3</span><div><strong>Brainstorm Plan</strong><p>Let Oracle create a step-by-step implementation plan.</p></div></div>
          <div class="step"><span class="step-num">4</span><div><strong>Execute &amp; Advance</strong><p>Run tasks and advance. Or use Auto-Pilot.</p></div></div>
        </div>
      </div>
    ` : '';

    // Progress bar — shown when initialized
    const progressHtml = isInitialized && totalTasks > 0 ? `
      <div class="progress-section">
        <div class="progress-label">
          <span>Progress</span>
          <span>${doneTasks}/${totalTasks} tasks (${progressPct}%)</span>
        </div>
        <div class="progress-bar-bg">
          <div class="progress-bar-fill" style="width: ${progressPct}%"></div>
        </div>
      </div>
    ` : '';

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
    }
    body {
      background-color: var(--vscode-editor-background);
      color: var(--vscode-editor-foreground);
      font-family: var(--vscode-font-family);
      padding: 15px;
    }
    h1 { color: var(--oracle-green); font-size: 1.2rem; text-transform: uppercase; letter-spacing: 2px; margin-bottom: 5px; }
    .status-panel { background: var(--oracle-panel); border: 1px solid #333; padding: 10px; border-radius: 6px; margin-bottom: 12px; }
    .btn { position: relative; background: transparent; color: var(--oracle-green); border: 1px solid var(--oracle-green); padding: 8px 12px; width: 100%; cursor: pointer; margin-bottom: 10px; border-radius: 4px; text-transform: uppercase; font-weight: bold; transition: all 0.2s; }
    .btn:hover { background: var(--oracle-green); color: var(--oracle-dark); }
    .btn[data-tooltip]::after { content: attr(data-tooltip); position: absolute; bottom: calc(100% + 6px); left: 0; right: 0; background: #1e1e1e; color: #ccc; border: 1px solid #555; border-radius: 4px; padding: 6px 9px; font-size: 0.72rem; text-transform: none; font-weight: normal; letter-spacing: 0; line-height: 1.5; z-index: 999; opacity: 0; pointer-events: none; transition: opacity 0.15s; white-space: normal; }
    .btn[data-tooltip]:hover::after { opacity: 1; }
    .task { background: var(--oracle-panel); padding: 10px; margin-bottom: 10px; border-left: 3px solid #444; }
    .task.active { border-left-color: var(--oracle-green); }
    .task.done { border-left-color: #555; opacity: 0.6; }
    .task-header { display: flex; justify-content: space-between; }
    .task-id { font-weight: bold; color: var(--oracle-green); }
    .task-file code { color: #FFA500; font-size: 0.85em; }
    .onboarding { text-align: center; padding: 10px 0 20px; }
    .onboarding-icon { font-size: 2.5rem; margin-bottom: 8px; }
    .onboarding-title { color: var(--oracle-green); font-size: 1rem; margin: 0 0 6px; }
    .onboarding-desc { opacity: 0.7; font-size: 0.85rem; margin-bottom: 16px; }
    .steps { text-align: left; }
    .step { display: flex; gap: 10px; align-items: flex-start; margin-bottom: 12px; padding: 8px; background: var(--oracle-panel); border-radius: 4px; border-left: 3px solid #444; }
    .step-num { background: var(--oracle-green); color: var(--oracle-dark); font-weight: bold; border-radius: 50%; width: 22px; height: 22px; display: flex; align-items: center; justify-content: center; flex-shrink: 0; font-size: 0.8rem; }
    .step strong { display: block; font-size: 0.85rem; margin-bottom: 2px; }
    .step p { margin: 0; font-size: 0.78rem; opacity: 0.7; }
    .progress-section { margin-bottom: 14px; }
    .progress-label { display: flex; justify-content: space-between; font-size: 0.8rem; opacity: 0.8; margin-bottom: 4px; }
    .progress-bar-bg { background: #2a2a2a; border-radius: 4px; height: 6px; overflow: hidden; }
    .progress-bar-fill { background: var(--oracle-green); height: 100%; border-radius: 4px; transition: width 0.3s ease; }
  </style>
</head>
<body>
  <h1>Project Oracle</h1>

  <div style="margin-bottom: 20px;">
    ${!isSkillInstalled ? `
      <button class="btn" data-tooltip="Cài Oracle &amp; Superpowers skills để AI agent hiểu lệnh @oracle" style="background:var(--vscode-button-hoverBackground)" onclick="sendCommand('oracle.installSkill')">🚀 Install Oracle Skills</button>
    ` : `
      <button class="btn" data-tooltip="Gỡ Oracle skills khỏi cấu hình AI agent" style="background:#e06c75; color: white" onclick="sendCommand('oracle.uninstallSkill')">🗑️ Uninstall Skills</button>
    `}
  </div>

  ${onboardingHtml}

  ${!isInitialized ? `
    <button class="btn" data-tooltip="Khởi tạo Oracle engine và tạo manifest.yaml cho dự án hiện tại" onclick="sendCommand('oracle.initProject')">Init Project</button>
  ` : ''}

  ${isInitialized ? `
    <div class="status-panel">
      <div><strong>Project:</strong> ${projectName}</div>
      <div><strong>Active Task:</strong> <span style="color:var(--oracle-green)">${currentTask}</span></div>
    </div>
    ${progressHtml}
    <button class="btn" data-tooltip="Kiểm tra tiến độ task hiện tại — AI sẽ xác nhận code có đúng hướng không" onclick="sendCommand('oracle.checkStatus')">Check Status</button>
    <button class="btn" data-tooltip="Phỏng vấn để tạo kế hoạch task chi tiết từ yêu cầu dự án" onclick="sendCommand('oracle.brainstormPlan')">Brainstorm Plan</button>
    <button class="btn" data-tooltip="Chèn task mới khẩn vào trước task đang chạy" onclick="sendCommand('oracle.modifyPlan')">Add Quick Task</button>
    <button class="btn" data-tooltip="Khôi phục workspace về git snapshot trước khi bắt đầu task" onclick="sendCommand('oracle.revertTask')">Revert Task</button>
    <button class="btn" data-tooltip="Đánh dấu task hiện tại DONE và chuyển sang task tiếp theo" onclick="sendCommand('oracle.advanceTask')">Advance Task</button>
    <button class="btn" data-tooltip="Tự động thực thi các task liên tiếp — AI tự chạy không cần can thiệp" onclick="sendCommand('oracle.autoPilot')">Auto-Pilot</button>
    <button class="btn" data-tooltip="Tải lại sidebar để hiển thị trạng thái manifest mới nhất" onclick="sendCommand('workbench.action.webview.reloadWebviewAction')">Refresh UI</button>

    <h2 style="font-size: 1rem; margin-top: 20px;">Task Pipeline</h2>
    <div class="task-list">
      ${tasksHtml || '<p style="opacity: 0.5;">No tasks found.</p>'}
    </div>
  ` : ''}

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
