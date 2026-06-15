"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.OracleExtension = void 0;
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
        switch (command) {
            case '/init-project': {
                this.controller.init(args[0] || 'App', args[1] || 'NodeJS');
                const manifest = this.controller.getManifest();
                const activeContent = this.controller.getActiveTaskContent(manifest.meta.currentTaskId);
                this.rulesManager.updateActiveTaskRules(manifest.meta.currentTaskId, activeContent);
                return 'Project initialized with Oracle task structures.';
            }
            case '/check-status': {
                const diff = await this.watcher.getWorkspaceDiff();
                const curManifest = this.controller.getManifest();
                const curActive = this.controller.getActiveTaskContent(curManifest.meta.currentTaskId);
                const result = await this.analyst.validateDiffReal(diff, curActive);
                if (!result.valid) {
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
                const requirement = args[0];
                if (!requirement)
                    return 'ALERT: /modify-plan requires a requirement description.';
                await this.planner.mutatePlan(requirement);
                return `Plan updated with new requirement: "${requirement}".`;
            }
            case '/advance-task': {
                const summary = args[0] || 'No summary provided.';
                const manifestBefore = this.controller.getManifest();
                const oldTaskId = manifestBefore.meta.currentTaskId;
                const nextId = this.controller.advanceTask(summary);
                const fs = require('fs');
                const path = require('path');
                let contextContent = '';
                const contextPath = path.join(this.controller['enginePath'], 'context.md');
                if (fs.existsSync(contextPath))
                    contextContent = fs.readFileSync(contextPath, 'utf8');
                if (nextId) {
                    const activeContent = this.controller.getActiveTaskContent(nextId);
                    this.rulesManager.updateActiveTaskRules(nextId, activeContent, contextContent);
                    return `Advanced from task ${oldTaskId} to task ${nextId}. Snapshot created.`;
                }
                else {
                    this.rulesManager.updateActiveTaskRules('DONE', 'All tasks completed. Congratulations!', contextContent);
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