<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

# Going live
- This website: push to `main`, nothing else. The server builds it within minutes and goes back by itself if it is unhealthy. Check https://helloprobash.com/deploy.json for your commit.
- Admin panel, backend, e-paper maker or anything else on the server: no Hetzner, no Chrome, no commands for the owner to paste. Add the private repository `musaemonn/helloprobash-drafts`, read its `SERVER.md` and put a job there; he allows it with one button in his phone app.
