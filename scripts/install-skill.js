const fs = require('fs');
const path = require('path');
const os = require('os');

console.log('Installing Project Oracle Skill to Antigravity IDE...');

// 1. Locate the Antigravity skills directory
const geminiDir = path.join(os.homedir(), '.gemini');
if (!fs.existsSync(geminiDir)) {
  console.error('❌ Error: Antigravity IDE (.gemini folder) not found in your home directory.');
  console.error('Please ensure Antigravity IDE is installed and run at least once.');
  process.exit(1);
}

const skillDir = path.join(geminiDir, 'config', 'skills', 'oracle');
if (!fs.existsSync(skillDir)) {
  fs.mkdirSync(skillDir, { recursive: true });
}

// 2. Read the template
const templatePath = path.join(__dirname, 'skill-template.md');
if (!fs.existsSync(templatePath)) {
  console.error('❌ Error: skill-template.md not found in scripts directory.');
  process.exit(1);
}
let skillContent = fs.readFileSync(templatePath, 'utf8');

// 3. Inject the dynamic absolute path for this user's machine
// The compiled server will be at dist-mcp/oracle-mcp/server.js
const serverPath = path.join(__dirname, '..', 'dist-mcp', 'oracle-mcp', 'server.js');

// Replace the placeholder with the actual absolute path, making sure to escape backslashes for JSON payload
const escapedServerPath = serverPath.replace(/\\/g, '\\\\');
skillContent = skillContent.replace(/\{\{SERVER_PATH\}\}/g, serverPath);

// 4. Update mcp_config.json to register the MCP server natively
const mcpConfigPath = path.join(geminiDir, 'config', 'mcp_config.json');
let mcpConfig = { mcpServers: {} };

if (fs.existsSync(mcpConfigPath)) {
  try {
    mcpConfig = JSON.parse(fs.readFileSync(mcpConfigPath, 'utf8'));
  } catch (e) {
    console.warn('⚠️ Warning: mcp_config.json is corrupted or unreadable. A new one will be created.');
  }
}

if (!mcpConfig.mcpServers) {
  mcpConfig.mcpServers = {};
}

// We do NOT pass the workspace directory as an argument.
// The IDE will launch the server with the active workspace as the Current Working Directory (cwd).
mcpConfig.mcpServers['oracle'] = {
  command: "node",
  args: [serverPath],
  env: {}
};

fs.writeFileSync(mcpConfigPath, JSON.stringify(mcpConfig, null, 2), 'utf8');

// 5. Write the final SKILL.md
const targetPath = path.join(skillDir, 'SKILL.md');
fs.writeFileSync(targetPath, skillContent, 'utf8');

console.log(`✅ Success! Project Oracle skill installed and MCP Server configured.`);

// Helper to bundle skills
function bundleSkills(sourceDirName, label) {
  const sourceDir = path.join(__dirname, sourceDirName);
  if (fs.existsSync(sourceDir)) {
    console.log(`📦 Bundling ${label} skills...`);
    const skillsToInstall = fs.readdirSync(sourceDir);
    for (const skillName of skillsToInstall) {
      const sourceSkillDir = path.join(sourceDir, skillName);
      const destSkillDir = path.join(geminiDir, 'config', 'skills', skillName);
      
      if (fs.statSync(sourceSkillDir).isDirectory()) {
        if (!fs.existsSync(destSkillDir)) {
          fs.mkdirSync(destSkillDir, { recursive: true });
        }
        const sourceFile = path.join(sourceSkillDir, 'SKILL.md');
        const destFile = path.join(destSkillDir, 'SKILL.md');
        if (fs.existsSync(sourceFile)) {
          fs.copyFileSync(sourceFile, destFile);
          console.log(`   - Installed: ${skillName}`);
        }
      }
    }
  }
}

// 6. Bundle Superpowers & Ponytail Skills
bundleSkills('superpowers', 'Superpowers');
bundleSkills('ponytail', 'Ponytail');

console.log(`📂 Location: ${targetPath}`);
console.log(`🚀 You can now type '@oracle' in Antigravity IDE without needing PowerShell!`);
