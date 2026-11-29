# Upstream skills and MCP catalog

Source URLs reviewed 2026-11-24. Install only the capabilities needed for a project's actual stack. Third-party packages are not bundled. Verify licenses, exact release/commit, install scripts, authentication, data policy and costs before enabling. Catalog availability can change. This guide does not guarantee free quotas.

| Resource | Type / owner | Recommended use | Upstream |
|---|---|---|---|
| Superpowers | Skills/workflow | PM planning, engineering tests, debugging, handoff | [obra/superpowers](https://github.com/obra/superpowers) |
| Karpathy-inspired guidelines | Behavioral instructions (community project, not official Karpathy product) | Simplicity, assumptions, minimal edits, verification | [multica-ai/andrej-karpathy-skills](https://github.com/multica-ai/andrej-karpathy-skills) (former forrestchang URL redirects) |
| Context Mode | Optional local context plugin/MCP | Reduce large tool output; review local storage/permissions | [mksglu/context-mode](https://github.com/mksglu/context-mode) |
| Handoff | Built-in original skill + template | Cross-session evidence, no private-chat dependency | `evidence-handoff`, `HANDOFF.md` |
| Web Design Guidelines | Skill | Frontend UX/accessibility review | [vercel-labs/agent-skills](https://github.com/vercel-labs/agent-skills) |
| React Best Practices | Skill | React/Next.js performance | [Vercel skills docs](https://vercel.com/docs/agent-resources/skills) |
| Frontend Design | Skill | Intentional UI visual design | [anthropics/skills](https://github.com/anthropics/skills) |
| Trail of Bits | Skill collection | Security role: individually review defensive source-audit guidance | [trailofbits/skills](https://github.com/trailofbits/skills) |
| Playwright MCP | Browser tool | Deputy and Frontend local browser QA | [microsoft/playwright-mcp](https://github.com/microsoft/playwright-mcp) |
| Webapp Testing | Skill | Browser test technique | [anthropics/skills](https://github.com/anthropics/skills) |
| Context7 | Documentation MCP | Current framework documentation | [upstash/context7](https://github.com/upstash/context7) |
| Firecrawl | Optional research MCP | Approved public-site SEO/content research; quota control | [firecrawl/firecrawl-mcp-server](https://github.com/firecrawl/firecrawl-mcp-server) |
| Supabase | Skills/MCP | Backend only when actual stack uses it; scope to isolated dev | [supabase/agent-skills](https://github.com/supabase/agent-skills), [MCP docs](https://supabase.com/docs/guides/ai-tools/mcp) |
| GitHub MCP | Repository MCP | Read-only evidence first; separate bounded publisher | [github/github-mcp-server](https://github.com/github/github-mcp-server) |
| SEO Audit | Skill | Frontend/PM public SEO | [coreyhaines31/marketingskills](https://github.com/coreyhaines31/marketingskills) |
| SEO Starter Guide | Primary reference | Search basics, crawl/index practices | [Google Search Central](https://developers.google.com/search/docs/fundamentals/seo-starter-guide) |
| Accessibility | Primary reference | WCAG 2.2 review | [W3C WCAG 2.2](https://www.w3.org/TR/WCAG22/) |
| Secure development | Primary reference | Defensive controls and software lifecycle | [OWASP ASVS](https://owasp.org/www-project-application-security-verification-standard/) |

## Selective skills installation (optional)
Run from the project root after reviewing the upstream code. The Vercel skills CLI supports listing and selecting packages; review the current [CLI documentation](https://github.com/vercel-labs/skills). `npx` can download and execute code: review the tool and pin an approved release for repeatable use. The commands below are interactive examples, not an automatic bootstrap. Never overwrite AGENTS.md with a third-party file.

```sh
npx skills add obra/superpowers --list
npx skills add vercel-labs/agent-skills --list
npx skills add anthropics/skills --list
npx skills add trailofbits/skills --list
npx skills add supabase/agent-skills --list
npx skills add coreyhaines31/marketingskills --list
```

After reviewing a selected skill and confirming its current name, install selectively, choosing only the client(s) you use. Examples:

```sh
npx skills add vercel-labs/agent-skills --skill web-design-guidelines --skill vercel-react-best-practices
npx skills add anthropics/skills --skill frontend-design --skill webapp-testing
npx skills add coreyhaines31/marketingskills --skill seo-audit
```

For Superpowers and Context Mode, follow their client-specific setup instructions and select only the approved workflow features. Do not combine full competing orchestration systems blindly. For Karpathy-inspired guidelines, read and selectively merge concepts into your existing instructions rather than replacing governance. For Trail of Bits, restrict to defensive review and authorized local scope; do not install offensive or unrelated tooling wholesale. For Supabase, select stack-relevant skills after checking current names. Use `npx skills list` and check the client skill picker in a new session. Record installed package/version/commit and license in `SKILL_LOCK.md` (template included). Review upgrades one at a time; do not auto-update all.

## Optional quality toolchain (not required by every project)
Use the existing formatter/linter and test framework (e.g. ESLint, Prettier, Vitest, Jest, pytest), TypeScript where appropriate, Playwright, axe-core, Lighthouse, dependency audit, GitHub Actions and branch protection where supported. Install only versions compatible with the actual stack; use project lockfiles, test and validate before adoption. For backend, prefer disposable database integration and tested backups. For public SEO, Search Console and Lighthouse are useful evidence but not guarantees of ranking. No tool output substitutes for independent judgment.
