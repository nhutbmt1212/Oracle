"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.OracleMcpHandler = void 0;
const extension_1 = require("../src/extension");
class OracleMcpHandler {
    oracle;
    constructor(workspaceDir) {
        this.oracle = new extension_1.OracleExtension(workspaceDir);
    }
    async callTool(toolName, args) {
        try {
            switch (toolName) {
                case 'init_project': {
                    const text = await this.oracle.handleCommand('/init-project', args.projectName, args.techStack || 'NodeJS');
                    return { content: [{ type: 'text', text }] };
                }
                case 'check_status': {
                    const text = await this.oracle.handleCommand('/check-status', args.verifyCommand || '');
                    return { content: [{ type: 'text', text }] };
                }
                case 'revert_task': {
                    const text = await this.oracle.handleCommand('/revert-task', args.taskId);
                    return { content: [{ type: 'text', text }] };
                }
                case 'modify_plan': {
                    const text = await this.oracle.handleCommand('/modify-plan', JSON.stringify(args.tasks));
                    return { content: [{ type: 'text', text }] };
                }
                case 'update_blueprint': {
                    const text = await this.oracle.handleCommand('/update-blueprint', args.specContent, args.archContent);
                    return { content: [{ type: 'text', text }] };
                }
                case 'advance_task': {
                    const text = await this.oracle.handleCommand('/advance-task', args.summary);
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