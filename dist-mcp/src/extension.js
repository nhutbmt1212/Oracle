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
                const activeContent = this.controller.getActiveTaskContent(manifest.meta.currentTaskId);
                const enginePath = path.join(args[2] || this.controller['workspaceDir'] || process.cwd(), '.engine');
                const specContent = safeRead(path.join(enginePath, 'SPEC.md'));
                const archContent = safeRead(path.join(enginePath, 'ARCHITECTURE.md'));
                this.rulesManager.updateActiveTaskRules(manifest.meta.currentTaskId, activeContent, '', specContent, archContent);
                return 'Project initialized with Oracle task structures.';
            }
            case '/check-status': {
                const verifyCommand = args[0];
                if (verifyCommand) {
                    try {
                        // GAP-14: added timeout: 30s to prevent extension freeze on hanging commands
                        (0, child_process_1.execSync)(verifyCommand, { cwd: this.controller['workspaceDir'], stdio: 'pipe', timeout: 30000 });
                    }
                    catch (error) {
                        const retryCount = this.controller.incrementRetry();
                        if (retryCount >= 3) {
                            return `FATAL CIRCUIT BREAKER: Task failed verification ${retryCount} times. Auto-Pilot stopped to prevent infinite looping. Please review the task manually.`;
                        }
                        return `ALERT: Verification Command Failed!\n\nCommand: ${verifyCommand}\nError Output:\n${error.stdout?.toString()}\n${error.stderr?.toString()}`;
                    }
                }
                const diff = await this.watcher.getWorkspaceDiff();
                const curManifest = this.controller.getManifest();
                const curActive = this.controller.getActiveTaskContent(curManifest.meta.currentTaskId);
                const result = await this.analyst.validateDiffReal(diff, curActive);
                if (!result.valid) {
                    const retryCount = this.controller.incrementRetry();
                    if (retryCount >= 3) {
                        return `FATAL CIRCUIT BREAKER: Task failed validation ${retryCount} times. Auto-Pilot stopped to prevent infinite looping. Reason: ${result.reason}`;
                    }
                    return `ALERT: ${result.reason}`;
                }
                return `Current task ${curManifest.meta.currentTaskId} is on track!`;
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
                    await this.planner.mutatePlan(tasks);
                    return `Plan updated successfully with ${tasks.length} new tasks.`;
                }
                catch (e) {
                    return `ALERT: Failed to parse tasks JSON: ${e.message}`;
                }
            }
            case '/update-blueprint': {
                const spec = args[0] || '';
                const arch = args[1] || '';
                this.controller.updateBlueprint(spec, arch);
                return 'Blueprint (SPEC and ARCHITECTURE) updated successfully.';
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
                if (contextContent.split('\n').length > 100) {
                    contextContent = await this.analyst.summarizeContext(contextContent);
                    fs.writeFileSync(path.join(enginePath, 'context.md'), contextContent, 'utf8');
                }
                const specContent = safeRead(path.join(enginePath, 'SPEC.md'));
                const archContent = safeRead(path.join(enginePath, 'ARCHITECTURE.md'));
                if (nextId) {
                    const activeContent = this.controller.getActiveTaskContent(nextId);
                    this.rulesManager.updateActiveTaskRules(nextId, activeContent, contextContent, specContent, archContent);
                    return `Advanced from task ${oldTaskId} to task ${nextId}. Snapshot created.`;
                }
                else {
                    this.rulesManager.updateActiveTaskRules('DONE', 'All tasks completed. Congratulations!', contextContent, specContent, archContent);
                    return `Advanced task ${oldTaskId}. No more tasks! Project completed.`;
                }
            }
            default:
                return `Unknown command: ${command}`;
        }
    }
}
exports.OracleExtension = OracleExtension;
//# sourceMappingURL=extension.js.map