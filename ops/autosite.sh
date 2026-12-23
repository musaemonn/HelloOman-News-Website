#!/bin/bash
# Installs hp-site-sync and its timer.
set -uo pipefail; clear
SHA=7cde49ba94024e7fb84fd4af1b7f26ac1c8761f5
curl -fsSo /tmp/hss https://raw.githubusercontent.com/musaemonn/HelloOman-News-Website/$SHA/ops/hp-site-sync.sh && bash -n /tmp/hss && install -m 755 /tmp/hss /usr/local/bin/hp-site-sync || { echo "FAILED download"; exit 1; }
cat > /etc/systemd/system/hp-site.service <<'U'
[Unit]
Description=Update helloprobash.com from GitHub
After=docker.service network-online.target
[Service]
Type=oneshot
ExecStart=/usr/local/bin/hp-site-sync
TimeoutStartSec=20min
U
cat > /etc/systemd/system/hp-site.timer <<'U'
[Unit]
Description=Check GitHub for a new helloprobash.com every minute
[Timer]
OnBootSec=2min
OnUnitInactiveSec=1min
[Install]
WantedBy=timers.target
U
systemctl daemon-reload && systemctl enable --now hp-site.timer && systemctl start --no-block hp-site.service
echo "timer: $(systemctl is-active hp-site.timer)"; for i in $(seq 60); do sleep 4; grep -qE "running|FAILED" /var/log/hp-site.log 2>/dev/null && break; done
tail -5 /var/log/hp-site.log; curl -s http://127.0.0.1:3000/deploy.json; df -h / | tail -1; echo END
