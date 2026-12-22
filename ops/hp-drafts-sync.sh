#!/bin/bash
# Every minute: copy drafts to the private repository and use the finished news from it.
exec 9>/run/hp-drafts.lock; flock -n 9 || exit 0
R=/var/www/news_backend/.desk; U=git@github.com:musaemonn/helloprobash-drafts.git
export GIT_SSH_COMMAND="ssh -i /root/.ssh/hp_drafts -o IdentitiesOnly=yes -o BatchMode=yes -o ConnectTimeout=15 -o UserKnownHostsFile=/root/.ssh/hp_known_hosts"
[ -d $R/.git ] || { rm -rf $R; git clone -q --depth 1 $U $R || exit 0; }
cd $R && git fetch -q origin main && git reset -q --hard origin/main && git clean -qfd || exit 0
docker exec news_backend-web-1 python manage.py desk_sync /app/.desk || exit 1
git add -A; git diff --cached --quiet && exit 0
git -c user.name="Hello Probash server" -c user.email=info@helloprobash.com commit -qm "Sync" && git push -q origin HEAD:main || true
