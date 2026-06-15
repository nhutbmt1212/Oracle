export interface ValidationResult {
  valid: boolean;
  reason?: string;
}

export class AnalystAI {
  constructor(private apiKey: string) {}

  public async validateDiffMock(diff: string, taskInstructions: string): Promise<ValidationResult> {
    // Basic structural check for the mocked engine logic
    const fileMatches = diff.match(/b\/(.+)/g);
    if (!fileMatches) return { valid: true };

    const modifiedFiles = fileMatches.map(f => f.replace('b/', '').trim());
    
    // Simplistic rules engine: if task specifies src/db.ts but user touched src/unrelated.ts, fail
    const targetMatch = taskInstructions.match(/src\/[a-zA-Z0-9_.-]+/);
    if (targetMatch) {
      const targetFile = targetMatch[0];
      for (const file of modifiedFiles) {
        if (file !== targetFile && !file.endsWith('.test.ts') && !file.includes('.engine')) {
          return {
            valid: false,
            reason: `Workspace drift detected: Modified file '${file}' is not permitted under the active task constraints for '${targetFile}'.`
          };
        }
      }
    }

    return { valid: true };
  }

  public async validateDiffReal(diff: string, taskInstructions: string): Promise<ValidationResult> {
    // Placeholder to execute real LLM check when integrated with IDE API key
    return this.validateDiffMock(diff, taskInstructions);
  }
}
