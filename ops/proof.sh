#!/bin/bash
# Read-only: what did the strange programs in booking-sylhet-website do? The site is stopped; its files are only read.
X=booking-sylhet-website; O=/root/security-check; clear
echo "== status: $(docker inspect -f '{{.State.Status}}, created {{.Created}}' $X)"
echo "== programs seen before it was stopped (dead ones left out)"; grep -v defunct $O/$X-evidence.txt | sed -n 1,14p | cut -c1-150
echo "== files added after the site was built (newest state)"; grep -E '^A ' $O/$X-evidence.txt | grep -vE '\.next/cache|\.npm' | head -16 | cut -c1-130
U=$(docker inspect -f '{{.GraphDriver.Data.UpperDir}}' $X 2>/dev/null); T=/tmp/bs-look; rm -rf $T; mkdir -m700 $T
if [ -d "$U" ]; then S=$U; else docker export $X | tar -x -C $T --no-same-owner 2>/dev/null; S=$T; fi
echo "== program files (ELF) outside normal places + mining words"
docker diff $X | awk '$1!="D"{print $2}' | while read -r f; do p="$S$f"; [ -f "$p" ] && [ "$(head -c4 "$p" | tail -c3)" = ELF ] && echo "$f $(stat -c '%s bytes %y' "$p" | cut -c1-34) sha256 $(sha256sum "$p" | cut -c1-16) words: $(grep -aoiE 'xmrig|randomx|stratum\+tcp|monero|cryptonight|donate-level|kinsing|nicehash' "$p" | tr A-Z a-z | sort | uniq -c | sort -rn | head -4 | awk '{print $2"x"$1}' | tr '\n' ' ')"; done | head -8
echo "== small scripts/configs with those words"; docker diff $X | awk '$1!="D"{print $2}' | grep -vE '\.next/|node_modules' | while read -r f; do p="$S$f"; [ -f "$p" ] && [ $(stat -c %s "$p") -lt 200000 ] && grep -lIiE 'xmrig|randomx|stratum|"pool|wget .*\|.*sh|curl .*\|.*sh|\.onion' "$p"; done | sed "s#$S##" | head -6
echo "== site log: suspicious lines"; grep -iE 'wget|curl|chmod|busybox|xmrig|/bin/sh|NEXT_REDIRECT|child_process|base64|Command failed' $O/$X-log.txt | cut -c1-150 | sort | uniq -c | sort -rn | head -12
