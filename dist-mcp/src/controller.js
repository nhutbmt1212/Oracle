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
                { id: '1.1', file: 'src/db.ts', desc: 'Initialize Database client' }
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
}
exports.TaskController = TaskController;
//# sourceMappingURL=controller.js.map