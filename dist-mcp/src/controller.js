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
exports.TaskController = void 0;
const fs = __importStar(require("fs"));
const path = __importStar(require("path"));
const yaml = __importStar(require("yaml"));
class TaskController {
    workspaceDir;
    enginePath;
    constructor(workspaceDir) {
        this.workspaceDir = workspaceDir;
        this.enginePath = path.join(workspaceDir, '.engine');
    }
    init(appName, techStack) {
        if (!fs.existsSync(this.enginePath)) {
            fs.mkdirSync(this.enginePath, { recursive: true });
        }
        const manifest = {
            meta: {
                name: appName,
                techStack: techStack,
                currentTaskId: '1.1'
            },
            tasks: [
                { id: '1.1', file: 'src/db.ts', desc: 'Initialize Database client', status: 'PENDING' }
            ]
        };
        fs.writeFileSync(path.join(this.enginePath, 'manifest.yaml'), yaml.stringify(manifest), 'utf8');
        const taskDir = path.join(this.enginePath, 'tasks');
        if (!fs.existsSync(taskDir)) {
            fs.mkdirSync(taskDir);
        }
        fs.writeFileSync(path.join(taskDir, 'task-1.1.md'), '# Task 1.1: Initialize Database\n\nWrite db client initialization.', 'utf8');
    }
    getManifest() {
        const content = fs.readFileSync(path.join(this.enginePath, 'manifest.yaml'), 'utf8');
        return yaml.parse(content);
    }
    getActiveTaskContent(taskId) {
        return fs.readFileSync(path.join(this.enginePath, 'tasks', `task-${taskId}.md`), 'utf8');
    }
    advanceTask(summary) {
        const manifest = this.getManifest();
        const currentId = manifest.meta.currentTaskId;
        // Mark current as DONE
        const currentTask = manifest.tasks.find(t => t.id === currentId);
        if (currentTask)
            currentTask.status = 'DONE';
        // Append context
        const contextPath = path.join(this.enginePath, 'context.md');
        const timestamp = new Date().toISOString();
        const contextEntry = `\n## Task ${currentId} Completed (${timestamp})\n${summary}\n`;
        if (fs.existsSync(contextPath)) {
            fs.appendFileSync(contextPath, contextEntry, 'utf8');
        }
        else {
            fs.writeFileSync(contextPath, `# Project Context\n${contextEntry}`, 'utf8');
        }
        // Git commit (we use child_process for real usage)
        const { execSync } = require('child_process');
        try {
            execSync('git add .', { cwd: this.workspaceDir });
            execSync(`git commit -m "oracle: complete task ${currentId}"`, { cwd: this.workspaceDir });
        }
        catch (e) {
            // Ignored for tests or if git is not initialized
        }
        // Find next task
        const nextTask = manifest.tasks.find(t => t.status === 'PENDING' || !t.status);
        // Render STATUS.md
        let statusMd = `# Project Status: ${manifest.meta.name}\n\n`;
        statusMd += `**Tech Stack**: ${manifest.meta.techStack}\n`;
        statusMd += `**Current Task**: ${nextTask ? nextTask.id : 'DONE'}\n\n`;
        statusMd += `## Tasks\n`;
        for (const t of manifest.tasks) {
            const mark = t.status === 'DONE' ? '[x]' : (t.id === (nextTask?.id) ? '[/]' : '[ ]');
            statusMd += `- ${mark} **Task ${t.id}**: ${t.desc} (\`${t.file}\`)\n`;
        }
        fs.writeFileSync(path.join(this.workspaceDir, 'STATUS.md'), statusMd, 'utf8');
        if (nextTask) {
            manifest.meta.currentTaskId = nextTask.id;
            nextTask.status = 'PENDING';
            fs.writeFileSync(path.join(this.enginePath, 'manifest.yaml'), yaml.stringify(manifest), 'utf8');
            // Update rules (mocked for controller alone, typically rulesManager handles this)
            return nextTask.id;
        }
        // No more tasks
        manifest.meta.currentTaskId = 'DONE';
        fs.writeFileSync(path.join(this.enginePath, 'manifest.yaml'), yaml.stringify(manifest), 'utf8');
        return null;
    }
}
exports.TaskController = TaskController;
//# sourceMappingURL=controller.js.map