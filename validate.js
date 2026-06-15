const tools = require('./dist-mcp/oracle-mcp/tools.js').ORACLE_TOOLS;
const Ajv = require('ajv');
const ajv = new Ajv();
tools.forEach(t => {
  try {
    ajv.compile(t.inputSchema);
    console.log(t.name, 'OK');
  } catch (e) {
    console.error(t.name, 'FAIL', e.message);
  }
});
