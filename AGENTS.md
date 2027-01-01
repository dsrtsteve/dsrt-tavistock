<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## Verification

- `npm run typecheck` checks TypeScript; `npm run lint` runs ESLint.
- `npm run build` verifies the production Next.js build.
- OS route maps use a server-side tile proxy at `/api/tiles/[z]/[x]/[y]` with the server-side `OS_API_KEY` environment variable (not `NEXT_PUBLIC_`). This keeps the key private and uses Vercel CDN caching. The component uses Outdoor EPSG:3857 tiles at OpenData zoom levels 7–16, not premium Leisure mapping.

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
