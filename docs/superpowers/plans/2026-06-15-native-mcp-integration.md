# Native MCP Integration & Cross-Session Catchup Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Remove the need for JSON payload files/PowerShell scripts by auto-configuring the MCP server natively, and optimize new session catchup tokens.

**Architecture:** We will update the `install-skill.js` to automatically inject the Oracle server definition into the user's `~/.gemini/config/mcp_config.json`. This turns our backend methods into Native AI Tools, completely eliminating the need to write JSON strings or execute PowerShell commands. We will also update the README to document how `.gemini/rules.md` already solves cross-session context limits natively without extra token overhead.

**Tech Stack:** NodeJS (fs module), Antigravity IDE MCP Config

---

### Task 1: Auto-Configure Native MCP Tools

**Files:**
- Modify: `scripts/install-skill.js:30-40`
- Modify: `scripts/uninstall-skill.js:15-25`

- [ ] **Step 1: Write test for MCP injection (Optional since it's a script, but we will test it by running it later)**
- [ ] **Step 2: Implement MCP injection in installer**

```javascript
// scripts/install-skill.js
const mcpConfigPath = path.join(geminiDir, 'config', 'mcp_config.json');
let mcpConfig = { mcpServers: {} };
if (fs.existsSync(mcpConfigPath)) {
  mcpConfig = JSON.parse(fs.readFileSync(mcpConfigPath, 'utf8'));
}
if (!mcpConfig.mcpServers) mcpConfig.mcpServers = {};

// We define the native Oracle MCP server
mcpConfig.mcpServers['oracle'] = {
  command: "node",
  args: [serverPath, process.cwd()]
};
fs.writeFileSync(mcpConfigPath, JSON.stringify(mcpConfig, null, 2), 'utf8');
```

- [ ] **Step 3: Implement MCP removal in uninstaller**

```javascript
// scripts/uninstall-skill.js
const mcpConfigPath = path.join(geminiDir, 'config', 'mcp_config.json');
if (fs.existsSync(mcpConfigPath)) {
  const mcpConfig = JSON.parse(fs.readFileSync(mcpConfigPath, 'utf8'));
  if (mcpConfig.mcpServers && mcpConfig.mcpServers['oracle']) {
    delete mcpConfig.mcpServers['oracle'];
    fs.writeFileSync(mcpConfigPath, JSON.stringify(mcpConfig, null, 2), 'utf8');
  }
}
```

- [ ] **Step 4: Commit**
```bash
git add scripts/install-skill.js scripts/uninstall-skill.js
git commit -m "feat: auto-inject MCP config for native AI tool support"
```

### Task 2: Remove PowerShell Hack from SKILL Template

**Files:**
- Modify: `scripts/skill-template.md:15-40`

- [ ] **Step 1: Simplify the SKILL template to use Native Tools**

```markdown
// Remove the entire PowerShell section and replace with:
CRITICAL EXECUTION RULES:
- You now have Native MCP Tools loaded in your palette (`init_project`, `modify_plan`, `advance_task`, `check_status`, `update_blueprint`, etc.).
- DO NOT write JSON files or run PowerShell terminal commands to call the Oracle engine.
- Call the native tools directly via your standard function calling capability!
```

- [ ] **Step 2: Commit**
```bash
git add scripts/skill-template.md
git commit -m "refactor: transition SKILL template to use Native MCP Tools"
```

### Task 3: Document Low-Token Cross-Session Context

**Files:**
- Modify: `README.md`
- Modify: `README_vi.md`

- [ ] **Step 1: Add documentation explaining Cross-Session Catchup**

Update the READMEs to clarify that the user does *not* need to feed historical JSON to the model in new sessions. The `.gemini/rules.md` file acts as the "Memory Anchor".

- [ ] **Step 2: Commit**
```bash
git add README.md README_vi.md
git commit -m "docs: document low-token cross-session context behavior via rules.md"
```
