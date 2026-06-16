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
exports.OracleExtension = void 0;
const fs = __importStar(require("fs"));
const path = __importStar(require("path"));
const child_process_1 = require("child_process");
const controller_1 = require("./controller");
const watcher_1 = require("./watcher");
const rulesManager_1 = require("./rulesManager");
const analyst_1 = require("./analyst");
const planner_1 = require("./planner");
class OracleExtension {
    controller;
    watcher;
    rulesManager;
    analyst;
    planner;
    constructor(workspaceDir) {
        this.controller = new controller_1.TaskController(workspaceDir);
        this.watcher = new watcher_1.Watcher(workspaceDir);
        this.rulesManager = new rulesManager_1.RulesManager(workspaceDir);
        this.analyst = new analyst_1.AnalystAI(process.env.ORACLE_AI_KEY || 'dummy-key');
        this.planner = new planner_1.Planner(workspaceDir);
    }
    async handleCommand(command, ...args) {
        const safeRead = (p) => fs.existsSync(p) ? fs.readFileSync(p, 'utf8') : '';
        switch (command) {
            case '/init-project': {
                this.controller.init(args[0] || 'App', args[1] || 'NodeJS');
                const manifest = this.controller.getManifest();
                const genPrompt = this.rulesManager.buildGenerationPrompt({
                    projectName: manifest.meta.name,
                    techStack: manifest.meta.techStack,
                    isDraft: true,
                    taskId: manifest.meta.currentTaskId,
                });
                return `Project initialized with Oracle task structures.\n${genPrompt}`;
            }
            case '/check-status': {
                const verifyCommand = args[0];
                const rulesValidation = this.rulesManager.validateRules();
                const draftWarning = rulesValidation.isDraft
                    ? `⚠️ DRAFT RULES: .gemini/rules.md is in DRAFT mode — run \`update_blueprint\` with full SPEC/ARCH to generate project-specific rules.\n\n`
                    : '';
                const rulesWarning = !rulesValidation.valid
                    ? `${draftWarning}⚠️ WARNING: .gemini/rules.md is incomplete. Missing: ${rulesValidation.missingSections.join(', ')}. Run \`update_blueprint\` to regenerate.\n\n`
                    : draftWarning;
                if (verifyCommand) {
                    try {
                        // GAP-14: added timeout: 30s to prevent extension freeze on hanging commands
                        (0, child_process_1.execSync)(verifyCommand, { cwd: this.controller['workspaceDir'], stdio: 'pipe', timeout: 30000 });
                    }
                    catch (error) {
                        const retryCount = this.controller.incrementRetry();
                        if (retryCount >= 3) {
                            const cbManifest = this.controller.getManifest();
                            return `FATAL CIRCUIT BREAKER — Task '${cbManifest.meta.currentTaskId}' failed verification ${retryCount} times.\n\n**Suggested actions:**\n- Call \`revert_task\` with taskId '${cbManifest.meta.currentTaskId}' to restore last snapshot\n- Call \`modify_plan\` to break this task into smaller steps\n\nAuto-Pilot paused. Fix the issue before retrying.`;
                        }
                        return `ALERT: Verification Command Failed!\n\nCommand: ${verifyCommand}\nError Output:\n${error.stdout?.toString()}\n${error.stderr?.toString()}`;
                    }
                }
                const diff = await this.watcher.getWorkspaceDiff();
                const curManifest = this.controller.getManifest();
                if (curManifest.meta.currentTaskId === 'ALL_DONE') {
                    return `${rulesWarning}✅ Project complete! All tasks are done.`;
                }
                const curActive = this.controller.getActiveTaskContent(curManifest.meta.currentTaskId);
                const result = await this.analyst.validateDiffReal(diff, curActive);
                if (!result.valid) {
                    const retryCount = this.controller.incrementRetry();
                    if (retryCount >= 3) {
                        return `FATAL CIRCUIT BREAKER — Task '${curManifest.meta.currentTaskId}' failed validation ${retryCount} times.\n\n**Reason:** ${result.reason}\n\n**Suggested actions:**\n- Call \`revert_task\` with taskId '${curManifest.meta.currentTaskId}' to restore last snapshot\n- Call \`modify_plan\` to break this task into smaller steps\n\nAuto-Pilot paused.`;
                    }
                    return `ALERT: ${result.reason}`;
                }
                const totalTasks = curManifest.tasks.length;
                const doneTasks = curManifest.tasks.filter(t => t.status === 'DONE').length;
                const progressPct = totalTasks > 0 ? Math.round((doneTasks / totalTasks) * 100) : 0;
                const progressLine = `**Progress:** ${doneTasks}/${totalTasks} tasks complete (${progressPct}%)`;
                return `${rulesWarning}${progressLine}\nCurrent task **${curManifest.meta.currentTaskId}** is on track!`;
            }
            case '/revert-task': {
                const taskId = args[0];
                if (!taskId)
                    return 'ALERT: /revert-task requires a task ID argument.';
                await this.watcher.rollback(taskId);
                return `Reverted workspace to snapshot for task ${taskId}.`;
            }
            case '/modify-plan': {
                const tasksJson = args[0];
                if (!tasksJson)
                    return 'ALERT: /modify-plan requires a JSON string of tasks.';
                try {
                    const tasks = JSON.parse(tasksJson);
                    // Capture currentTaskId before mutation to detect auto-advance
                    const manifestBefore = this.controller.getManifest();
                    const prevTaskId = manifestBefore.meta.currentTaskId;
                    await this.planner.mutatePlan(tasks);
                    // Sync rules.md if setup auto-advanced to first real task
                    const manifestAfter = this.controller.getManifest();
                    const newTaskId = manifestAfter.meta.currentTaskId;
                    const autoAdvanced = newTaskId !== prevTaskId;
                    if (autoAdvanced) {
                        const activeContent = this.controller.getActiveTaskContent(newTaskId);
                        this.rulesManager.updateActiveTaskSection(newTaskId, activeContent);
                    }
                    const advanceNote = autoAdvanced
                        ? ` Auto-advanced from '${prevTaskId}' → task '${newTaskId}'.`
                        : '';
                    return `Plan updated successfully with ${tasks.length} new tasks.${advanceNote}`;
                }
                catch (e) {
                    return `ALERT: Failed to parse tasks JSON: ${e.message}`;
                }
            }
            case '/update-blueprint': {
                const spec = args[0] || '';
                const arch = args[1] || '';
                this.controller.updateBlueprint(spec, arch);
                // T5: Record spec/arch file references in context.md for subagent visibility
                const bpWorkspaceDir = this.controller['workspaceDir'];
                if (bpWorkspaceDir) {
                    const bpContextPath = path.join(bpWorkspaceDir, '.engine', 'context.md');
                    const specRef = `\n## Blueprint Updated (${new Date().toISOString()})\n- SPEC: .engine/SPEC.md\n- ARCHITECTURE: .engine/ARCHITECTURE.md\n`;
                    if (fs.existsSync(bpContextPath)) {
                        fs.appendFileSync(bpContextPath, specRef, 'utf8');
                    }
                    else {
                        fs.writeFileSync(bpContextPath, `# Project Context\n${specRef}`, 'utf8');
                    }
                }
                const blueprintManifest = this.controller.getManifest();
                const blueprintPrompt = this.rulesManager.buildGenerationPrompt({
                    projectName: blueprintManifest.meta.name,
                    techStack: blueprintManifest.meta.techStack,
                    isDraft: false,
                });
                return `Blueprint (SPEC and ARCHITECTURE) updated successfully.\n${blueprintPrompt}`;
            }
            case '/advance-task': {
                const summary = args[0] || 'No summary provided.';
                const manifestBefore = this.controller.getManifest();
                const oldTaskId = manifestBefore.meta.currentTaskId;
                // GAP-07: Create git stash snapshot BEFORE committing so revert_task can restore it
                await this.watcher.createSnapshot(oldTaskId);
                const nextId = this.controller.advanceTask(summary);
                const enginePath = path.join(this.controller['workspaceDir'] || process.cwd(), '.engine');
                let contextContent = safeRead(path.join(enginePath, 'context.md'));
                if (contextContent.split('\n').length > 50) {
                    contextContent = await this.analyst.summarizeContext(contextContent);
                    fs.writeFileSync(path.join(enginePath, 'context.md'), contextContent, 'utf8');
                }
                if (nextId) {
                    const activeContent = this.controller.getActiveTaskContent(nextId);
                    this.rulesManager.updateActiveTaskSection(nextId, activeContent, contextContent);
                    const preview = activeContent.length > 600
                        ? activeContent.substring(0, 600) + '\n...[truncated]'
                        : activeContent;
                    return `Advanced from task ${oldTaskId} to task ${nextId}. Snapshot created.\n\n**Next Task ${nextId}:**\n${preview}`;
                }
                else {
                    this.rulesManager.updateActiveTaskSection('DONE', 'All tasks completed. Congratulations!', contextContent);
                    return `Advanced task ${oldTaskId}. No more tasks! Project completed.`;
                }
            }
            case '/get-current-task': {
                const gcManifest = this.controller.getManifest();
                const currentId = gcManifest.meta.currentTaskId;
                if (currentId === 'ALL_DONE') {
                    return JSON.stringify({ status: 'ALL_DONE', message: 'All tasks completed.' }, null, 2);
                }
                let taskContent = '';
                try {
                    const raw = this.controller.getActiveTaskContent(currentId);
                    // Truncate to reduce token cost — full content is in .engine/tasks/task-<id>.md
                    taskContent = raw.length > 1000
                        ? raw.substring(0, 1000) + '\n...[truncated]'
                        : raw;
                }
                catch (e) {
                    taskContent = 'Task content not found.';
                }
                const currentTask = gcManifest.tasks.find(t => t.id === currentId);
                const gcTotal = gcManifest.tasks.length;
                const gcDone = gcManifest.tasks.filter(t => t.status === 'DONE').length;
                return JSON.stringify({
                    taskId: currentId,
                    desc: currentTask?.desc || '',
                    file: currentTask?.file || '',
                    retryCount: currentTask?.retryCount || 0,
                    content: taskContent,
                    progress: { done: gcDone, total: gcTotal, pct: gcTotal > 0 ? Math.round((gcDone / gcTotal) * 100) : 0 },
                    projectName: gcManifest.meta.name,
                    techStack: gcManifest.meta.techStack,
                }, null, 2);
            }
            case '/import-project': {
                const wsDir = this.controller['workspaceDir'];
                if (!wsDir)
                    return 'ALERT: Cannot determine workspace directory.';
                const codeExtensions = new Set([
                    '.ts', '.tsx', '.js', '.jsx', '.mjs', '.cjs',
                    '.py', '.java', '.go', '.rs', '.cs', '.rb', '.php',
                    '.swift', '.kt', '.cpp', '.c', '.h', '.r', '.ipynb',
                    '.vue', '.svelte', '.dart', '.scala', '.ex', '.elm', '.zig'
                ]);
                const ignoreSet = new Set([
                    'node_modules', '.git', '.engine', 'dist', 'build', 'out', 'target',
                    '__pycache__', '.next', 'vendor', '.venv', 'venv', 'coverage',
                    '.cache', '.idea', '.vscode', '.gradle', 'Pods'
                ]);
                const files = [];
                const scan = (dir, depth) => {
                    if (depth > 6)
                        return;
                    try {
                        for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
                            if (ignoreSet.has(entry.name) || entry.name.startsWith('.'))
                                continue;
                            const full = path.join(dir, entry.name);
                            if (entry.isDirectory()) {
                                scan(full, depth + 1);
                            }
                            else if (codeExtensions.has(path.extname(entry.name))) {
                                files.push(path.relative(wsDir, full));
                            }
                        }
                    }
                    catch { /* skip unreadable dirs */ }
                };
                scan(wsDir, 0);
                if (files.length === 0) {
                    return 'No code files found. Verify the workspace path or run init_project first.';
                }
                const grouped = new Map();
                for (const f of files) {
                    const parts = f.split(path.sep);
                    const group = parts.length > 1 ? parts[0] : '(root)';
                    if (!grouped.has(group))
                        grouped.set(group, []);
                    grouped.get(group).push(f);
                }
                const report = [...grouped.entries()].map(([dir, fList]) => {
                    const preview = fList.slice(0, 5).map(f => `  - ${f}`).join('\n');
                    const more = fList.length > 5 ? `\n  ... +${fList.length - 5} more` : '';
                    return `**${dir}/** (${fList.length} files)\n${preview}${more}`;
                }).join('\n\n');
                return `Found **${files.length} code files** across **${grouped.size} directories**.\n\n${report}\n\n**Next:** Review the structure above, then call \`modify_plan\` with oracle_tasks JSON to create tasks for the areas you want to tackle first.`;
            }
            default:
                return `Unknown command: ${command}`;
        }
    }
}
exports.OracleExtension = OracleExtension;
//# sourceMappingURL=extension.js.map