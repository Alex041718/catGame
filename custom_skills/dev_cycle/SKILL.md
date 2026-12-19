# Dev Cycle Skill

This skill guides the agent through a systematic development cycle to ensure the project meets all user requirements and maintains high quality.

## Process

### 1. Gap Analysis
- Review the current state of the project (codebase, `roadmap.md`, and user requirements).
- Identify missing features, bugs, or areas for optimization.
- Specifically look for:
    - Visual Polish (lighting, shadows, shaders, pixel-art consistency).
    - Gameplay Mechanics (Loot, Quests, progression).
    - Technical Infrastructure (Persistence, Configuration, Performance).
    - Audio/Visual integration.

### 2. Roadmap Synchronization
- Based on the Gap Analysis, update `roadmap.md`.
- Ensure the roadmap is prioritized and clearly organized into logical themes.

### 3. The "Code-Verify" Loop
For every task in the roadmap:
1. **Plan**: Briefly describe the approach and changes needed.
2. **Execute (Code)**: Implement the changes using appropriate tools.
3. **Verify**: 
    - Run the code (if possible via `shell_command` or `run_python`).
    - Check logs for errors.
    - Verify behavior (e.g., "Does the cat move correctly?", "Is the loot item appearing?").
    - If visual/audio is involved, describe the expected result or use `view_images` if applicable.
4. **Refine**: If verification fails or the result is suboptimal, apply fixes and repeat from step 2.
5. **Completion**: Only mark a task as complete in `roadmap.md` once it is fully functional and verified.

**Strict Rule**: Never move to a new task until the current one is verified to be perfect. If a bug is found during verification, stay on that task until it is fixed.