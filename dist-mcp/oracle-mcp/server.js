"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.processMessage = processMessage;
const tools_1 = require("./tools");
const handler_1 = require("./handler");
async function processMessage(request, workspaceDir) {
    const base = { jsonrpc: '2.0', id: request.id };
    switch (request.method) {
        case 'initialize':
            return {
                ...base,
                result: {
                    protocolVersion: '2024-11-05',
                    serverInfo: { name: 'OracleMCP', version: '1.0.0' },
                    capabilities: { tools: {} }
                }
            };
        case 'initialized':
            // Notification — no response needed but return empty ok
            return { ...base, result: {} };
        case 'tools/list':
            return {
                ...base,
                result: {
                    tools: tools_1.ORACLE_TOOLS.map(t => ({
                        name: t.name,
                        description: t.description,
                        inputSchema: t.inputSchema
                    }))
                }
            };
        case 'tools/call': {
            const handler = new handler_1.OracleMcpHandler(workspaceDir);
            const toolName = request.params.name;
            const toolArgs = request.params.arguments ?? {};
            const toolResult = await handler.callTool(toolName, toolArgs);
            return { ...base, result: toolResult };
        }
        default:
            return {
                ...base,
                error: { code: -32601, message: `Method not found: ${request.method}` }
            };
    }
}
// ─── stdio entry point ─────────────────────────────────────────────────────
async function main() {
    const workspaceDir = process.argv[2] || process.cwd();
    // Send initialized notification
    process.stdout.write(JSON.stringify({
        jsonrpc: '2.0',
        method: 'notifications/initialized',
        params: {}
    }) + '\n');
    let buffer = '';
    process.stdin.setEncoding('utf8');
    process.stdin.on('data', async (chunk) => {
        buffer += chunk;
        const lines = buffer.split('\n');
        buffer = lines.pop() ?? '';
        for (const line of lines) {
            if (!line.trim())
                continue;
            try {
                const request = JSON.parse(line);
                const response = await processMessage(request, workspaceDir);
                process.stdout.write(JSON.stringify(response) + '\n');
            }
            catch {
                process.stdout.write(JSON.stringify({
                    jsonrpc: '2.0',
                    id: null,
                    error: { code: -32700, message: 'Parse error' }
                }) + '\n');
            }
        }
    });
}
if (require.main === module) {
    main().catch(console.error);
}
//# sourceMappingURL=server.js.map