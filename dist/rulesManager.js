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
    updateActiveTaskRules(taskId, taskContent, contextContent = '', specContent = '', archContent = '') {
        if (!fs.existsSync(this.rulesDir)) {
            fs.mkdirSync(this.rulesDir, { recursive: true });
        }
        const rules = `# Oracle Task: ${taskId}

[RULES]
1. SCOPE: ONLY modify allowed files. Do NOT leak scope.
2. CLEAN: SOLID, clear names, no magic nums, no console.logs.
3. MATCH: 100% adherence to Instruction.
4. PRE-CHECK: Verify syntax & types before check_status.

# Instruction
${taskContent}
${specContent ? `\n# SPEC\n${specContent}` : ''}
${archContent ? `\n# ARCH\n${archContent}` : ''}
${contextContent ? `\n# HIST\n${contextContent}` : ''}
`;
        fs.writeFileSync(path.join(this.rulesDir, 'rules.md'), rules, 'utf8');
    }
}
exports.RulesManager = RulesManager;
//# sourceMappingURL=rulesManager.js.map