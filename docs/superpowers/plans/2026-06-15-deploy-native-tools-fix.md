# Fix Native Tools Integration (No More JSON Files)

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Apply the previously written Native MCP tools patch so the AI stops generating JSON files and PowerShell scripts entirely.

**Architecture:** We will execute the updated `install-skill.js` script to overwrite the outdated `SKILL.md` in the user's IDE configuration and inject the `oracle` server natively into `mcp_config.json`. 

**Tech Stack:** NodeJS, Antigravity IDE MCP Config

---

### Task 1: Deploy Native Tools and Clean Skill

**Files:**
- Execute: `npm run install-skill` in `d:\GuildeCode`

- [ ] **Step 1: Run the installer to deploy the fix**

```bash
cd d:\GuildeCode
npm run install-skill
```

- [ ] **Step 2: Verify `SKILL.md` was updated**
Use `view_file` on `C:\Users\nhutb\.gemini\config\skills\oracle\SKILL.md` and confirm the PowerShell instructions are gone.

- [ ] **Step 3: Verify `mcp_config.json` was updated**
Use `view_file` on `C:\Users\nhutb\.gemini\config\mcp_config.json` and confirm the `oracle` server is registered.
