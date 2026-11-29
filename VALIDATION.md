# Package validation

- 5 canonical roles, 5 VS Code profiles, 5 OpenCode profiles.
- 15 Agent Skills validated for YAML, names and descriptions.
- JSON examples parsed; role/issue/prompt YAML parsed.
- Offline installer tested: dry run, new install, repeat install, conflict refusal and skip-conflicts preservation.
- No external dependencies installed, no live GitHub/MCP calls made by installer.
- Not tested inside a real VS Code/OpenCode session; actual discovery, tool availability and auth must be verified on user's client.
- No autonomous orchestration or production actions included.
