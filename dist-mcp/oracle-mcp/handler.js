"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.OracleMcpHandler = void 0;
const extension_1 = require("../src/extension");
class OracleMcpHandler {
    fallbackDir;
    // Cache OracleExtension instances per workspace — avoids reconstruction overhead on each MCP call
    static instanceCache = new Map();
    constructor(fallbackDir) {
        this.fallbackDir = fallbackDir;
    }
    getOrCreateOracle(workspaceDir) {
        if (!OracleMcpHandler.instanceCache.has(workspaceDir)) {
            OracleMcpHandler.instanceCache.set(workspaceDir, new extension_1.OracleExtension(workspaceDir));
        }
        return OracleMcpHandler.instanceCache.get(workspaceDir);
    }
    async callTool(toolName, args) {
        // workspaceDir passed by AI per-call takes priority; fallback to server CWD
        const workspaceDir = args.workspaceDir || this.fallbackDir;
        const oracle = this.getOrCreateOracle(workspaceDir);
        try {
            switch (toolName) {
                case 'init_project': {
                    const text = await oracle.handleCommand('/init-project', args.projectName, args.techStack || 'NodeJS');
                    return { content: [{ type: 'text', text }] };
                }
                case 'check_status': {
                    const text = await oracle.handleCommand('/check-status', args.verifyCommand || '');
                    return { content: [{ type: 'text', text }] };
                }
                case 'revert_task': {
                    const text = await oracle.handleCommand('/revert-task', args.taskId);
                    return { content: [{ type: 'text', text }] };
                }
                case 'modify_plan': {
                    const text = await oracle.handleCommand('/modify-plan', JSON.stringify(args.tasks));
                    return { content: [{ type: 'text', text }] };
                }
                case 'update_blueprint': {
                    const text = await oracle.handleCommand('/update-blueprint', args.specContent, args.archContent);
                    return { content: [{ type: 'text', text }] };
                }
                case 'advance_task': {
                    const text = await oracle.handleCommand('/advance-task', args.summary);
                    return { content: [{ type: 'text', text }] };
                }
                case 'get_current_task': {
                    const text = await oracle.handleCommand('/get-current-task');
                    return { content: [{ type: 'text', text }] };
                }
                case 'import_project': {
                    const text = await oracle.handleCommand('/import-project');
                    return { content: [{ type: 'text', text }] };
                }
                default:
                    return {
                        content: [{ type: 'text', text: `Unknown tool: ${toolName}` }],
                        isError: true
                    };
            }
        }
        catch (err) {
            return {
                content: [{ type: 'text', text: `Tool error: ${err.message}` }],
                isError: true
            };
        }
    }
}
exports.OracleMcpHandler = OracleMcpHandler;
//# sourceMappingURL=handler.js.map