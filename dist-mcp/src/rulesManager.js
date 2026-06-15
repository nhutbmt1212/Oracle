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
exports.RulesManager = void 0;
const fs = __importStar(require("fs"));
const path = __importStar(require("path"));
class RulesManager {
    rulesDir;
    constructor(workspaceDir) {
        this.rulesDir = path.join(workspaceDir, '.gemini');
    }
    updateActiveTaskRules(taskId, instructions) {
        if (!fs.existsSync(this.rulesDir)) {
            fs.mkdirSync(this.rulesDir, { recursive: true });
        }
        const rulesContent = `# Active Project Oracle Task Constraints

**Current Task ID:** ${taskId}

## Development Limits
You are ONLY permitted to modify/create files for this specific task.
${instructions}

## Enforced Rules
1. Do not touch files outside of the scope of this active task.
2. If you need to mutate plan, ask user to run /modify-plan.
`;
        fs.writeFileSync(path.join(this.rulesDir, 'rules.md'), rulesContent, 'utf8');
    }
}
exports.RulesManager = RulesManager;
//# sourceMappingURL=rulesManager.js.map