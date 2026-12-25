# Hello Probash: panel and backend code
This branch (`server`) is what runs on the server. It has nothing to do with the news drafts on `main`; never merge the two.

- `backend/` is /var/www/news_backend (Django, admin.helloprobash.com and the API). `panel/` is /root/news-dashboard (Next.js admin panel).
- **A push to this branch goes live within about a minute.** Work on another branch, test, then open a pull request into `server`.
- The server changes only the files a commit changed, runs `manage.py check`, migrates, restarts, builds the panel, and compares the pages with how they answered before. If something is wrong it puts everything back.
- Result: `status.json` on branch `server-status`. `state` is `running` or `failed`, `note` says why. A failed commit is not tried again; push a new one.
- `server/ONLY-ON-SERVER.txt` lists files left out because they hold a password or key. They cannot be changed from here. Never put a password or key in this repository.
- A file changed by hand on the server is not overwritten: the update stops and names it. So change code here, not on the server.
- `backend/requirements.txt`, `Dockerfile` and compose files are refused: they need a new backend image. A new Python package needs a new step in `server/sync.py` first.
- Migrations: only add. The database is copied before each one, but going back over a removed column loses what was in it.
- The e-paper is drawn with `panel/src/lib/epaper.ts` as it is on the server, so a change there changes the paper too.
- `server/sync.py` is the updater. It replaces itself after a self check, and the old one returns if the new one crashes three times.
- Log on the server: /var/log/hp-code.log. Copies of changed files: /var/lib/hp-code/backups (last 10).
