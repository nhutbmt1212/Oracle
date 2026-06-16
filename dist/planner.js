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
exports.Planner = void 0;
const fs = __importStar(require("fs"));
const path = __importStar(require("path"));
const yaml = __importStar(require("yaml"));
// Mirrors the same check in controller.ts:getActiveTaskContent (GAP-13)
// Prevents path traversal when task IDs are used in file paths
const VALID_TASK_ID = /^[a-zA-Z0-9._-]+$/;
function validateTaskId(id) {
    if (!VALID_TASK_ID.test(id)) {
        throw new Error(`Invalid taskId "${id}": only alphanumeric, dot, underscore, and dash are allowed.`);
    }
}
class Planner {
    enginePath;
    constructor(workspaceDir) {
        this.enginePath = path.join(workspaceDir, '.engine');
    }
    async mutatePlan(tasks) {
        const manifestPath = path.join(this.enginePath, 'manifest.yaml');
        if (!fs.existsSync(manifestPath))
            return;
        const content = fs.readFileSync(manifestPath, 'utf8');
        const manifest = yaml.parse(content);
        const tasksDir = path.join(this.enginePath, 'tasks');
        if (!fs.existsSync(tasksDir))
            fs.mkdirSync(tasksDir);
        for (const task of tasks) {
            validateTaskId(task.id);
            manifest.tasks.push({
                id: task.id,
                file: task.file,
                ...(task.files?.length ? { files: task.files } : {}),
                desc: task.desc,
                status: 'PENDING'
            });
            const filesList = task.files?.length
                ? task.files.map(f => `- \`${f}\``).join('\n')
                : `- \`${task.file}\``;
            fs.writeFileSync(path.join(tasksDir, `task-${task.id}.md`), `# Task ${task.id}: ${task.desc}\n\n**Files:**\n${filesList}\n\n${task.instruction}`, 'utf8');
        }
        // Auto-advance placeholder 'setup' task when real tasks are first injected.
        // Keeps manifest in sync after the brainstorm → modify_plan flow.
        const currentTask = manifest.tasks.find((t) => t.id === manifest.meta.currentTaskId);
        if (manifest.meta.currentTaskId === 'setup' &&
            currentTask?.status === 'PENDING' &&
            tasks.length > 0) {
            currentTask.status = 'DONE';
            manifest.meta.currentTaskId = tasks[0].id;
        }
        fs.writeFileSync(manifestPath, yaml.stringify(manifest), 'utf8');
    }
    /**
     * Inserts a blocking task immediately before the target task in the DAG.
     * Shifts currentTaskId to the new blocking task so it runs first.
     *
     * @param targetTaskId - ID of the task to insert before
     * @param newTaskId - ID of the new blocking task
     * @param desc - Description of the new blocking task
     */
    async insertBlockingTask(targetTaskId, newTaskId, desc) {
        const manifestPath = path.join(this.enginePath, 'manifest.yaml');
        if (!fs.existsSync(manifestPath))
            return;
        const content = fs.readFileSync(manifestPath, 'utf8');
        const manifest = yaml.parse(content);
        const targetIndex = manifest.tasks.findIndex((t) => t.id === targetTaskId);
        if (targetIndex === -1) {
            // Target task not found — no-op
            return;
        }
        validateTaskId(newTaskId);
        // Insert the blocking task BEFORE the target task
        manifest.tasks.splice(targetIndex, 0, {
            id: newTaskId,
            file: 'auto-determined',
            desc: desc,
            status: 'PENDING' // GAP-11 fix: must match Manifest interface 'PENDING' | 'DONE'
        });
        // Shift current execution pointer to the new blocking task
        manifest.meta.currentTaskId = newTaskId;
        fs.writeFileSync(manifestPath, yaml.stringify(manifest), 'utf8');
    }
}
exports.Planner = Planner;
//# sourceMappingURL=planner.js.map