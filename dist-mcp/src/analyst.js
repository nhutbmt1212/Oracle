"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AnalystAI = void 0;
class AnalystAI {
    _apiKey;
    /** Reserved for future LLM API integration. Currently uses mock diff validation. */
    constructor(_apiKey) {
        this._apiKey = _apiKey;
    }
    async validateDiffMock(diff, taskInstructions) {
        const modifiedFiles = [];
        // 1. Extract modified/changed files from standard git diff format
        const diffMatches = diff.match(/b\/(.+)/g);
        if (diffMatches) {
            modifiedFiles.push(...diffMatches.map(f => f.replace('b/', '').trim()));
        }
        // 2. Extract untracked files from "Untracked files:\n..." block
        const untrackedSection = diff.split('Untracked files:\n');
        if (untrackedSection.length > 1) {
            const untracked = untrackedSection[1]
                .split('\n')
                .map(f => f.trim())
                .filter(Boolean);
            modifiedFiles.push(...untracked);
        }
        if (modifiedFiles.length === 0)
            return { valid: true };
        // 3. Extract all allowed files/patterns from task instructions (e.g. "src/auth.ts")
        const targetMatches = taskInstructions.match(/src\/[a-zA-Z0-9_.-]+/g) || [];
        for (const file of modifiedFiles) {
            // Always allow test files and engine internals
            if (file.endsWith('.test.ts') || file.includes('.engine'))
                continue;
            // Check if file is explicitly allowed
            const isAllowed = targetMatches.some(target => {
                // Exact match or partial match (e.g., "src/auth.ts" in file path)
                return file === target || file.includes(target.replace('src/', ''));
            });
            if (!isAllowed) {
                return {
                    valid: false,
                    reason: `Workspace drift detected: Modified file '${file}' is not permitted under the active task constraints. Fix this, OR if intentional, call modify_plan to officially add this file to the task scope.`
                };
            }
        }
        return { valid: true };
    }
    async validateDiffReal(diff, taskInstructions) {
        // Placeholder to execute real LLM check when integrated with IDE API key
        return this.validateDiffMock(diff, taskInstructions);
    }
    async summarizeContext(contextContent) {
        const chunks = contextContent.split('\n## Task ');
        if (chunks.length <= 4) {
            // 1 header chunk + up to 3 task chunks -> no need to summarize
            return contextContent;
        }
        const header = chunks[0];
        const recentTasks = chunks.slice(-3);
        // In a real implementation, we would pass chunks.slice(1, -3) to an LLM to generate a summary.
        // For now, we just insert a placeholder summary.
        const summaryBlock = '\n[SUMMARIZED OLD TASKS]\nOlder tasks have been completed and archived to save context.\n';
        return header + summaryBlock + '\n## Task ' + recentTasks.join('\n## Task ');
    }
}
exports.AnalystAI = AnalystAI;
//# sourceMappingURL=analyst.js.map