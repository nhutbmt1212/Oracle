const fs = require('fs');
const path = require('path');
const os = require('os');

console.log('Uninstalling Project Oracle Skill from Antigravity IDE...');

const skillDir = path.join(os.homedir(), '.gemini', 'config', 'skills', 'oracle');

if (fs.existsSync(skillDir)) {
  try {
    fs.rmSync(skillDir, { recursive: true, force: true });
    console.log('✅ Success! Project Oracle skill has been completely removed.');
    console.log('The @oracle command will no longer be available in Antigravity IDE.');
  } catch (e) {
    console.error('❌ Error: Failed to remove the skill directory.', e);
    process.exit(1);
  }
} else {
  console.log('ℹ️ Project Oracle skill is not currently installed. Nothing to remove.');
}

const mcpConfigPath = path.join(os.homedir(), '.gemini', 'config', 'mcp_config.json');
if (fs.existsSync(mcpConfigPath)) {
  try {
    const mcpConfig = JSON.parse(fs.readFileSync(mcpConfigPath, 'utf8'));
    if (mcpConfig.mcpServers && mcpConfig.mcpServers['oracle']) {
      delete mcpConfig.mcpServers['oracle'];
      fs.writeFileSync(mcpConfigPath, JSON.stringify(mcpConfig, null, 2), 'utf8');
      console.log('✅ Success! Oracle MCP Server removed from Antigravity IDE config.');
    }
  } catch (e) {
    console.error('❌ Error: Failed to update mcp_config.json.', e);
  }
}
