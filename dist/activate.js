"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.activate = activate;
exports.deactivate = deactivate;
const vscode = __importStar(require("vscode"));
const extension_1 = require("./extension");
const watcher_1 = require("./watcher");
const planner_1 = require("./planner");
const sidebarProvider_1 = require("./sidebarProvider");
let oracle;
async function activate(context) {
    const workspaceDir = vscode.workspace.workspaceFolders?.[0]?.uri.fsPath;
    if (!workspaceDir) {
        vscode.window.showErrorMessage('Oracle: No workspace folder found. Please open a project folder.');
        return;
    }
    oracle = new extension_1.OracleExtension(workspaceDir);
    const watcher = new watcher_1.Watcher(workspaceDir);
    const planner = new planner_1.Planner(workspaceDir);
    // oracle.initProject → /init-project
    const initCmd = vscode.commands.registerCommand('oracle.initProject', async () => {
        const appName = (await vscode.window.showInputBox({ prompt: 'Project name?' })) ?? 'App';
        const tech = (await vscode.window.showInputBox({ prompt: 'Tech stack? (e.g. NodeJS, Python)' })) ?? 'NodeJS';
        const result = await oracle.handleCommand('/init-project', appName, tech);
        vscode.window.showInformationMessage(`Oracle: ${result}`);
    });
    // oracle.checkStatus → /check-status
    const checkCmd = vscode.commands.registerCommand('oracle.checkStatus', async () => {
        const result = await oracle.handleCommand('/check-status');
        if (result.startsWith('ALERT')) {
            vscode.window.showErrorMessage(result);
        }
        else {
            vscode.window.showInformationMessage(`Oracle: ${result}`);
        }
    });
    // oracle.revertTask → /revert-task
    const revertCmd = vscode.commands.registerCommand('oracle.revertTask', async () => {
        const taskId = await vscode.window.showInputBox({ prompt: 'Task ID to revert?' });
        if (!taskId)
            return;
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
            }
            catch (e) {
                vscode.window.showErrorMessage('Oracle: Invalid JSON provided.');
            }
        }
    });
    context.subscriptions.push(initCmd, checkCmd, revertCmd, modifyCmd);
    // Register Webview UI
    const sidebarProvider = new sidebarProvider_1.SidebarProvider(context.extensionUri);
    context.subscriptions.push(vscode.window.registerWebviewViewProvider('oracle.sidebarView', sidebarProvider));
}
function deactivate() {
    oracle = undefined;
}
//# sourceMappingURL=activate.js.map