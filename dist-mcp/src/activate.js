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
exports.copyToChat = copyToChat;
exports.activate = activate;
exports.deactivate = deactivate;
const vscode = __importStar(require("vscode"));
const path = __importStar(require("path"));
const extension_1 = require("./extension");
const sidebarProvider_1 = require("./sidebarProvider");
const child_process_1 = require("child_process");
let oracle;
/** Copy text to clipboard and notify user. Exported for unit testing. */
async function copyToChat(text) {
    try {
        await vscode.env.clipboard.writeText(text);
        vscode.window.showInformationMessage(`Copied: "${text}". Please paste (Ctrl+V) into the AI Chat!`);
        try {
            vscode.commands.executeCommand('workbench.panel.chat.view.focus');
        }
        catch (_) { }
    }
    catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        vscode.window.showErrorMessage(`Oracle: Failed to copy to clipboard — ${message}`);
    }
}
async function activate(context) {
    // ── STEP 1: Register SidebarProvider FIRST (unconditional) ───────────────
    // Must happen before any workspace check so the panel always renders.
    const sidebarProvider = new sidebarProvider_1.SidebarProvider(context.extensionUri);
    context.subscriptions.push(vscode.window.registerWebviewViewProvider('oracle.sidebarView', sidebarProvider));
    // ── STEP 2: Register skill commands (no workspace needed) ─────────────────
    const installCmd = vscode.commands.registerCommand('oracle.installSkill', () => {
        const scriptPath = path.join(context.extensionPath, 'scripts', 'install-skill.js');
        vscode.window.showInformationMessage('Installing Oracle & Superpowers skills...');
        (0, child_process_1.exec)(`node "${scriptPath}"`, (error, _stdout, stderr) => {
            if (error) {
                vscode.window.showErrorMessage(`Failed to install skills: ${stderr || error.message}`);
            }
            else {
                vscode.window.showInformationMessage('Successfully installed skills! Please click "Refresh UI" to update the buttons.');
            }
        });
    });
    const uninstallCmd = vscode.commands.registerCommand('oracle.uninstallSkill', () => {
        const scriptPath = path.join(context.extensionPath, 'scripts', 'uninstall-skill.js');
        vscode.window.showInformationMessage('Uninstalling skills...');
        (0, child_process_1.exec)(`node "${scriptPath}"`, (error, _stdout, stderr) => {
            if (error) {
                vscode.window.showErrorMessage(`Failed to uninstall skills: ${stderr || error.message}`);
            }
            else {
                vscode.window.showInformationMessage('Successfully uninstalled skills! Please click "Refresh UI" to update the buttons.');
            }
        });
    });
    context.subscriptions.push(installCmd, uninstallCmd);
    // ── STEP 3: Register oracle chat commands (copy-to-clipboard, no workspace needed) ──
    const initCmd = vscode.commands.registerCommand('oracle.initProject', () => { copyToChat('@oracle Init project'); });
    const checkCmd = vscode.commands.registerCommand('oracle.checkStatus', () => { copyToChat('@oracle Check status'); });
    const revertCmd = vscode.commands.registerCommand('oracle.revertTask', () => { copyToChat('@oracle Revert task: '); });
    const modifyCmd = vscode.commands.registerCommand('oracle.modifyPlan', () => { copyToChat('@oracle Add quick task: '); });
    const advanceCmd = vscode.commands.registerCommand('oracle.advanceTask', () => { copyToChat('@oracle Advance task: '); });
    const brainstormCmd = vscode.commands.registerCommand('oracle.brainstormPlan', () => { copyToChat('@oracle Brainstorm Plan'); });
    const autoPilotCmd = vscode.commands.registerCommand('oracle.autoPilot', () => { copyToChat('@oracle start Auto-Pilot'); });
    context.subscriptions.push(initCmd, checkCmd, revertCmd, modifyCmd, advanceCmd, brainstormCmd, autoPilotCmd);
    // ── STEP 4: Initialize OracleExtension if workspace available ────────────
    const workspaceDir = vscode.workspace.workspaceFolders?.[0]?.uri.fsPath;
    if (workspaceDir) {
        oracle = new extension_1.OracleExtension(workspaceDir);
    }
    // Re-init when user opens a folder later
    context.subscriptions.push(vscode.workspace.onDidChangeWorkspaceFolders(() => {
        const newDir = vscode.workspace.workspaceFolders?.[0]?.uri.fsPath;
        if (newDir && !oracle) {
            oracle = new extension_1.OracleExtension(newDir);
        }
    }));
}
function deactivate() {
    oracle = undefined;
}
//# sourceMappingURL=activate.js.map