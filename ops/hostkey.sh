#!/bin/bash
# GitHub's SSH host keys, taken from GitHub itself over HTTPS.
clear
curl -fsS https://api.github.com/meta | python3 -c "
import sys,json
k=[x for x in json.load(sys.stdin)['ssh_keys'] if x.startswith('ssh-ed25519 ')]
assert k; open('/root/.ssh/hp_known_hosts','w').write(''.join('github.com '+x+'\n' for x in k))" || exit 1
ssh-keygen -lf /root/.ssh/hp_known_hosts
/usr/local/bin/hp-drafts-sync; echo "sync exit $?"; ls /var/www/news_backend/.desk /var/www/news_backend/.desk/drafts
git -C /var/www/news_backend/.desk log --oneline | head -3; systemctl is-active hp-drafts.timer
