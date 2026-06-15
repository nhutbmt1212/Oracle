# Project Oracle - Architecture & Testing Strategy

## Project Structure
```text
project-oracle/
├── .engine/            # Oracle management directory
│   ├── manifest.yaml   # Project definition
│   └── tasks/          # Atomic task markdown files
├── .gemini/            # System rules/prompt injection
├── src/
│   ├── controller.ts   # Task management logic
│   ├── watcher.ts      # Git-based monitoring
│   ├── rulesManager.ts # Prompt injection
│   ├── analyst.ts      # AI validation logic
│   ├── fixer.ts        # Error translation
│   └── extension.ts    # Chat UI integration
├── tests/              # Unit & Integration tests
├── docs/superpowers/   # Plans & Specs
└── package.json
```

## Testing Strategy
1. **Unit Testing (Vitest)**: Used for core modules (`controller`, `watcher`, `analyst`).
   - Mocking Git commands for `Watcher`.
   - Mocking File System for `Controller` tests.
   - Mocking LLM API responses for `AnalystAI`.
2. **Integration Testing**: Verify the flow of `TaskController` -> `RulesManager` -> `extension.ts` using temporary workspace directories.
3. **Validation Strategy**: Use snapshot testing for the `manifest.yaml` generation.

## Development Workflow
1. **TDD Flow**: Each task starts with writing a failing test.
2. **Commit Frequency**: Commits after every pass.
3. **Safety Gate**: Before any commit, the `AnalystAI` validation must pass for the current atomic task.
