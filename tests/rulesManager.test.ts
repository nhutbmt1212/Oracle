import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import * as fs from 'fs';
import * as path from 'path';
import { RulesManager, ACTIVE_TASK_BEGIN, ACTIVE_TASK_END, REQUIRED_SECTIONS } from '../src/rulesManager';

describe('RulesManager', () => {
  const testDir = path.join(__dirname, 'temp-rules');
  const rulesPath = path.join(testDir, '.gemini', 'rules.md');

  beforeEach(() => {
    if (!fs.existsSync(testDir)) fs.mkdirSync(testDir, { recursive: true });
  });

  afterEach(() => {
    fs.rmSync(testDir, { recursive: true, force: true });
  });

  // ── buildGenerationPrompt ────────────────────────────────────────────────

  describe('buildGenerationPrompt()', () => {
    it('should contain all 9 required section headers', () => {
      const manager = new RulesManager(testDir);
      const prompt = manager.buildGenerationPrompt({
        projectName: 'TestApp',
        techStack: 'TypeScript',
        isDraft: false,
      });
      for (const section of REQUIRED_SECTIONS.filter(s => s !== ACTIVE_TASK_BEGIN)) {
        expect(prompt).toContain(section);
      }
    });

    it('should contain ACTIVE_TASK_BEGIN and ACTIVE_TASK_END delimiters', () => {
      const manager = new RulesManager(testDir);
      const prompt = manager.buildGenerationPrompt({
        projectName: 'TestApp',
        techStack: 'TypeScript',
        isDraft: false,
      });
      expect(prompt).toContain(ACTIVE_TASK_BEGIN);
      expect(prompt).toContain(ACTIVE_TASK_END);
    });

    it('should include project name and tech stack', () => {
      const manager = new RulesManager(testDir);
      const prompt = manager.buildGenerationPrompt({
        projectName: 'MyProject',
        techStack: 'NextJS',
        isDraft: false,
      });
      expect(prompt).toContain('MyProject');
      expect(prompt).toContain('NextJS');
    });

    it('should include DRAFT warning when isDraft=true', () => {
      const manager = new RulesManager(testDir);
      const prompt = manager.buildGenerationPrompt({
        projectName: 'DraftApp',
        techStack: 'Python',
        isDraft: true,
      });
      expect(prompt).toContain('DRAFT');
      expect(prompt).toContain('update_blueprint');
    });

    it('should NOT include DRAFT warning when isDraft=false', () => {
      const manager = new RulesManager(testDir);
      const prompt = manager.buildGenerationPrompt({
        projectName: 'FullApp',
        techStack: 'Python',
        isDraft: false,
      });
      expect(prompt).not.toContain('DRAFT');
    });

    it('should include taskId in ACTIVE TASK section when provided', () => {
      const manager = new RulesManager(testDir);
      const prompt = manager.buildGenerationPrompt({
        projectName: 'App',
        techStack: 'NodeJS',
        isDraft: true,
        taskId: '1.1',
      });
      expect(prompt).toContain('1.1');
    });

    it('should include ORACLE TOOL PROTOCOL static rules', () => {
      const manager = new RulesManager(testDir);
      const prompt = manager.buildGenerationPrompt({
        projectName: 'App',
        techStack: 'NodeJS',
        isDraft: false,
      });
      expect(prompt).toContain('check_status');
      expect(prompt).toContain('advance_task');
      expect(prompt).toContain('modify_plan');
      expect(prompt).toContain('revert_task');
    });
  });

  // ── updateActiveTaskSection ──────────────────────────────────────────────

  describe('updateActiveTaskSection()', () => {
    it('should create a fallback rules.md if file does not exist', () => {
      const manager = new RulesManager(testDir);
      manager.updateActiveTaskSection('1.1', 'Implement src/db.ts');
      expect(fs.existsSync(rulesPath)).toBe(true);
      const content = fs.readFileSync(rulesPath, 'utf8');
      expect(content).toContain('1.1');
      expect(content).toContain('Implement src/db.ts');
    });

    it('fallback file should contain warning to run update_blueprint', () => {
      const manager = new RulesManager(testDir);
      manager.updateActiveTaskSection('1.1', 'Task content');
      const content = fs.readFileSync(rulesPath, 'utf8');
      expect(content).toContain('update_blueprint');
    });

    it('should update content between delimiters, preserving content above', () => {
      const manager = new RulesManager(testDir);
      fs.mkdirSync(path.dirname(rulesPath), { recursive: true });

      const initial = [
        '# MyApp — Gemini Rules',
        '## 1. PROJECT IDENTITY',
        'This is a test project.',
        '## 4. ORACLE TOOL PROTOCOL',
        'Some static rules here.',
        '---',
        ACTIVE_TASK_BEGIN,
        '# ACTIVE TASK',
        '**Task:** old-task',
        'Old content',
        ACTIVE_TASK_END,
      ].join('\n');

      fs.writeFileSync(rulesPath, initial, 'utf8');

      manager.updateActiveTaskSection('2.1', 'New task content');

      const updated = fs.readFileSync(rulesPath, 'utf8');
      // New task content should be present
      expect(updated).toContain('2.1');
      expect(updated).toContain('New task content');
      // Old task content should be gone
      expect(updated).not.toContain('old-task');
      expect(updated).not.toContain('Old content');
      // Content above delimiters must be preserved
      expect(updated).toContain('## 1. PROJECT IDENTITY');
      expect(updated).toContain('This is a test project.');
      expect(updated).toContain('## 4. ORACLE TOOL PROTOCOL');
    });

    it('should append active task block if delimiters are missing', () => {
      const manager = new RulesManager(testDir);
      fs.mkdirSync(path.dirname(rulesPath), { recursive: true });
      fs.writeFileSync(rulesPath, '# Rules\nSome content without delimiters.', 'utf8');

      manager.updateActiveTaskSection('3.1', 'Appended task');

      const content = fs.readFileSync(rulesPath, 'utf8');
      expect(content).toContain('3.1');
      expect(content).toContain('Appended task');
      expect(content).toContain(ACTIVE_TASK_BEGIN);
      expect(content).toContain('Some content without delimiters.');
    });

    it('should include contextContent when provided', () => {
      const manager = new RulesManager(testDir);
      manager.updateActiveTaskSection('1.1', 'Task content', 'Previous task summary here');
      const content = fs.readFileSync(rulesPath, 'utf8');
      expect(content).toContain('Previous task summary here');
    });

    it('should create .gemini dir if it does not exist', () => {
      const manager = new RulesManager(testDir);
      expect(fs.existsSync(path.join(testDir, '.gemini'))).toBe(false);
      manager.updateActiveTaskSection('1.1', 'content');
      expect(fs.existsSync(path.join(testDir, '.gemini'))).toBe(true);
    });
  });

  // ── validateRules ────────────────────────────────────────────────────────

  describe('validateRules()', () => {
    it('should return invalid if rules.md does not exist', () => {
      const manager = new RulesManager(testDir);
      const result = manager.validateRules();
      expect(result.valid).toBe(false);
      expect(result.missingSections).toContain('rules.md does not exist');
    });

    it('should return invalid with list of missing sections', () => {
      const manager = new RulesManager(testDir);
      fs.mkdirSync(path.join(testDir, '.gemini'), { recursive: true });
      fs.writeFileSync(rulesPath, '# Rules\n## 1. PROJECT IDENTITY\nSome content.', 'utf8');

      const result = manager.validateRules();
      expect(result.valid).toBe(false);
      expect(result.missingSections).toContain('## 2. CODE QUALITY');
      expect(result.missingSections).toContain('## 4. ORACLE TOOL PROTOCOL');
      expect(result.missingSections).not.toContain('## 1. PROJECT IDENTITY');
    });

    it('should return valid when all required sections are present', () => {
      const manager = new RulesManager(testDir);
      fs.mkdirSync(path.join(testDir, '.gemini'), { recursive: true });

      const fullContent = REQUIRED_SECTIONS.join('\n') + '\n# ACTIVE TASK\n';
      fs.writeFileSync(rulesPath, fullContent, 'utf8');

      const result = manager.validateRules();
      expect(result.valid).toBe(true);
      expect(result.missingSections).toHaveLength(0);
    });

    it('should detect missing ACTIVE_TASK_BEGIN delimiter', () => {
      const manager = new RulesManager(testDir);
      fs.mkdirSync(path.join(testDir, '.gemini'), { recursive: true });

      // All sections except the delimiter
      const contentWithoutDelimiter = REQUIRED_SECTIONS
        .filter(s => s !== ACTIVE_TASK_BEGIN)
        .join('\n');
      fs.writeFileSync(rulesPath, contentWithoutDelimiter, 'utf8');

      const result = manager.validateRules();
      expect(result.valid).toBe(false);
      expect(result.missingSections).toContain(ACTIVE_TASK_BEGIN);
    });
  });
});
