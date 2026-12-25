"""Keeps the admin panel and the backend on the server the same as branch `server` of the private repository.

Runs every minute as root (hp-code.timer -> /usr/local/bin/hp-code-sync -> this file). When the branch has a new commit it
changes only the files that commit changed, checks the result, and puts everything back by itself if something is wrong.
The outcome goes to branch `server-status` (status.json) and to /var/log/hp-code.log.

  sync.py              one normal run
  sync.py --snapshot   first time only: copies the server's code to the branch, without passwords and keys
  sync.py --selfcheck  used before a new version of this file replaces the old one

Works with Python 3.6 and later, no packages.
"""
import fcntl, gzip, json, os, re, shutil, subprocess, sys, time

REPO = 'git@github.com:musaemonn/helloprobash-drafts.git'
BRANCH, STATUS = 'server', 'server-status'
PARTS = {'backend': '/var/www/news_backend', 'panel': '/root/news-dashboard'}
WEB, DB, PANEL_IMAGE = 'news_backend-web-1', 'news_backend-db-1', 'news-dashboard-web'
BACKEND_URL, PANEL_URL = 'http://127.0.0.1:8000', 'http://127.0.0.1:3001'
BACKEND_PAGES = ['/api/posts?limit=1', '/api/categories', '/api/users', '/api/drafts', '/api/epapers', '/api/settings']
PANEL_PAGES = ['/login', '/posts', '/quick', '/epapers', '/api/categories']
HOME = '/var/lib/hp-code'
GIT, PENDING, LOG = HOME + '/repo', HOME + '/pending.json', '/var/log/hp-code.log'
ME = '/usr/local/lib/hp-code/sync.py'
SSH = ('ssh -i /root/.ssh/hp_drafts -o IdentitiesOnly=yes -o BatchMode=yes -o ConnectTimeout=15 '
       '-o UserKnownHostsFile=/root/.ssh/hp_known_hosts')

# Never copied to GitHub and never changed from GitHub
PRIVATE = re.compile(r'(^|/)(\.env[^/]*|\.secret_key|\.claude_fire|\.desk|\.light|\.pylibs|\.git|\.ssh|\.vercel|node_modules|\.next'
                     r'|__pycache__|venv|\.venv|media|static|staticfiles|backup[^/]*|\.DS_Store|id_[a-z0-9]+'
                     r'|[^/]+\.(sqlite3?|sql|gz|zip|tar|log|csv|pem|key|p12|pyc|bak|dump))(/|$)', re.I)
EXAMPLE = re.compile(r'(^|/)\.env\.(example|sample)$')
# A change here needs a new backend image, which this script does not make
IMAGE_FILES = re.compile(r'^backend/(Dockerfile[^/]*|requirements[^/]*\.txt|docker-compose[^/]*|\.dockerignore|entrypoint[^/]*)$')
KEYS = re.compile(r'-----BEGIN [A-Z ]*PRIVATE KEY|sk-ant-[a-z0-9]+-[\w-]{20}|\bsk-[A-Za-z0-9_-]{24}|\bgh[pousr]_\w{30}|github_pat_\w{20}|\bAKIA[A-Z0-9]{16}'
                  r'|\bAIza[\w-]{30}|\bxox[abprs]-[\w-]{10}|\beyJ[\w-]{15,}\.eyJ|\bEAA[A-Za-z0-9]{40}|://[^/\s:@\'"{}$]+:[^/\s@\'"{}$]+@')
WORD = r'[A-Za-z_]*(?:pass|passwd|password|pwd)[A-Za-z_]*'
SECRETISH = r'[A-Za-z_]*(?:secret|token|api_?key|access_?key|private_?key)[A-Za-z_]*'
ASSIGNED = [
    re.compile(r'(?i)\b' + WORD + r'[\'"]?\s*[:=]\s*[\'"](?!(?:password|text|current-password|new-password)[\'"])[!-&(-~]{4,}[\'"]'),
    re.compile(r'(?i)\b' + SECRETISH + r'[\'"]?\s*[:=]\s*[\'"][!-&(-~]{16,}[\'"]'),
    re.compile(r'(?i)(?:get|getenv|config|env)\(\s*[\'"]\w*(?:pass|pwd|secret|token|key)\w*[\'"]\s*,\s*[\'"][!-&(-~]{4,}[\'"]'),
    re.compile(r'(?im)^\s*-?\s*(?:ENV |ARG |export )?\w*(?:PASSWORD|SECRET|TOKEN|API_KEY|PASSWD)\w*\s*[:=]\s*(?![\'"]?\$\{\w+\}[\'"]?\s*$)[!-&\'*-~]{4,}\s*$'),
    re.compile(r'(?i)(?:set_password\(\s*|create_superuser\([^)\n]*)[\'"][!-&(-~]{4,}[\'"]'),
]


class Problem(Exception):
    pass


def run(*cmd, **k):
    """(exit code, output) of a command."""
    p = subprocess.Popen(cmd, stdin=subprocess.DEVNULL, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, cwd=k.get('cwd'))
    try:
        out = p.communicate(timeout=k.get('timeout', 120))[0]
    except subprocess.TimeoutExpired:
        p.kill()
        out = p.communicate()[0] + b'\n(took too long)'
        return 124, out.decode('utf-8', 'replace')
    return p.returncode, out.decode('utf-8', 'replace')


def git(*a, **k):
    raw = k.get('raw')
    p = subprocess.Popen(('git', '-c', 'core.quotepath=off', '-c', 'core.autocrlf=false', '-C', GIT) + a, stdin=subprocess.DEVNULL,
                         stdout=subprocess.PIPE, stderr=subprocess.PIPE, env=dict(os.environ, GIT_SSH_COMMAND=SSH, GIT_TERMINAL_PROMPT='0'))
    try:
        out, err = p.communicate(timeout=k.get('timeout', 300))
    except subprocess.TimeoutExpired:
        p.kill()
        p.communicate()
        raise Problem('git ' + a[0] + ' took too long')
    if p.returncode:
        raise Problem('git ' + a[0] + ': ' + err.decode('utf-8', 'replace')[-300:])
    return out if raw else out.decode('utf-8', 'replace').strip()


def say(text):
    line = '[%s] %s' % (time.strftime('%F %T'), text)
    print(line, flush=True)
    with open(LOG, 'a') as f:
        f.write(line + '\n')


def read(name):
    try:
        with open(os.path.join(HOME, name)) as f:
            return f.read().strip()
    except OSError:
        return ''


def keep(name, text):
    p = os.path.join(HOME, name)
    with open(p + '.new', 'w') as f:
        f.write(text)
        f.flush()
        os.fsync(f.fileno())
    os.replace(p + '.new', p)


def setup_repo():
    if not os.path.isdir(GIT + '/.git'):
        os.makedirs(GIT, exist_ok=True)
        git('init', '-q')
        git('remote', 'add', 'origin', REPO)
    os.makedirs(GIT + '/.git/info', exist_ok=True)
    with open(GIT + '/.git/info/attributes', 'w') as f:
        f.write('* -text -filter -ident\n')  # files stay exactly as they are


def remote_head(branch):
    out = git('ls-remote', 'origin', 'refs/heads/' + branch, timeout=40)
    return out[:40] if re.match(r'[0-9a-f]{40}\s', out) else ''


# ---------------------------------------------------------------- passwords and keys

def secret_values():
    """The real passwords and keys on this server, only used to look for them."""
    found, name_ok = set(), re.compile(r'(?i)pass|secret|token|key|pwd|dsn|database_url')
    lines = []
    for c in (WEB, DB, PANEL_IMAGE + '-1'):
        code, out = run('docker', 'inspect', '-f', '{{range .Config.Env}}{{println .}}{{end}}', c)
        if not code:
            lines += out.splitlines()
    for root in PARTS.values():
        for name in os.listdir(root):
            p = os.path.join(root, name)
            if not os.path.isfile(p):
                continue
            if name in ('.secret_key', '.claude_fire'):
                with open(p, errors='replace') as f:
                    found.add(f.read().strip())
            elif name.startswith('.env') and not EXAMPLE.search(name):
                with open(p, errors='replace') as f:
                    lines += f.read().splitlines()
    for line in lines:
        k, _, v = line.partition('=')
        if name_ok.search(k) and k.strip() != 'GPG_KEY':  # GPG_KEY: public, from the Python image
            found.add(v.strip().strip('\'"'))
    return {v for v in found if len(v) >= 5}


def has_secret(data, values):
    if any(v.encode() in data for v in values):
        return True
    if b'\0' in data[:8000]:
        return False
    text = data.decode('utf-8', 'replace')
    return bool(KEYS.search(text) or any(r.search(text) for r in ASSIGNED))


def private(path):
    return bool(PRIVATE.search(path)) and not EXAMPLE.search(path)


# ---------------------------------------------------------------- first copy

def list_files(root):
    code, out = run('git', '-c', 'safe.directory=*', '-c', 'core.quotepath=off', '-C', root, 'ls-files', '-co', '--exclude-standard')
    if code == 0 and os.path.isdir(root + '/.git') and out.strip():
        names = set(out.splitlines())
    else:
        names = set()
        for d, dirs, files in os.walk(root):
            rel = os.path.relpath(d, root)
            dirs[:] = [x for x in dirs if not private(x)]
            names |= {os.path.normpath(os.path.join(rel, x)) for x in files}
    return sorted(n for n in names if not private(n) and os.path.isfile(os.path.join(root, n)) and not os.path.islink(os.path.join(root, n)))


def snapshot():
    setup_repo()
    if remote_head(BRANCH):
        git('fetch', '-q', 'origin', '+refs/heads/%s:refs/remotes/origin/%s' % (BRANCH, BRANCH))
        head = git('rev-parse', 'origin/' + BRANCH)
        other = [f for f in tree(head) if live(f) and content(live(f)) != blob(head, f)]
        if other:
            raise Problem('the branch exists and differs from the server: ' + ', '.join(other[:8]))
        keep('done', head)
        return say('the code is on GitHub already, same as the server')
    values, held, count = secret_values(), [], 0
    for x in os.listdir(GIT):
        if x != '.git':
            shutil.rmtree(GIT + '/' + x) if os.path.isdir(GIT + '/' + x) else os.remove(GIT + '/' + x)
    for part, root in PARTS.items():
        n = 0
        for name in list_files(root):
            p = os.path.join(root, name)
            why = 'larger than 5 MB' if os.path.getsize(p) > 5e6 else 'has a password or key' if has_secret(content(p), values) else ''
            if why:
                held.append('%s/%s (%s)' % (part, name, why))
                continue
            t = os.path.join(GIT, part, name)
            os.makedirs(os.path.dirname(t), exist_ok=True)
            shutil.copyfile(p, t)
            shutil.copymode(p, t)
            n += 1
        say('%s: %d files' % (part, n))
        count += n
    if not all(os.path.isfile(GIT + x) for x in ('/backend/manage.py', '/backend/api/views.py', '/panel/package.json', '/panel/src/lib/epaper.ts')):
        raise Problem('main files are missing from the copy, nothing sent')
    os.makedirs(GIT + '/server', exist_ok=True)
    here = os.path.dirname(os.path.abspath(__file__))
    shutil.copyfile(os.path.abspath(__file__), GIT + '/server/sync.py')
    shutil.copyfile(here + '/CLAUDE.md', GIT + '/CLAUDE.md')
    with open(GIT + '/server/ONLY-ON-SERVER.txt', 'w') as f:
        f.write('Files that stay only on the server. They are not in this branch and an update must not add them.\n\n' + '\n'.join(held) + '\n')
    git('checkout', '-q', '--orphan', BRANCH)
    git('add', '-A', '-f')
    # last look at exactly what is about to be sent
    for f in git('ls-files').splitlines():
        if f.startswith(('backend/', 'panel/')) and (private(f.split('/', 1)[1]) or has_secret(content(GIT + '/' + f), values)):
            raise Problem('a private file was about to be sent (%s), nothing sent' % f)
    git('-c', 'user.name=Hello Probash server', '-c', 'user.email=info@helloprobash.com', 'commit', '-q', '-m', 'The code as it runs on the server')
    head = git('rev-parse', 'HEAD')
    git('push', '-q', 'origin', 'HEAD:refs/heads/' + BRANCH)
    keep('done', head)
    say('on GitHub now: %d files, %d kept only on the server' % (count, len(held)))
    for h in held:
        say('  only here: ' + h)


# ---------------------------------------------------------------- one update

def content(p):
    with open(p, 'rb') as f:
        return f.read()


def blob(rev, path):
    return git('show', '%s:%s' % (rev, path), raw=True)


def tree(rev):
    """{path: (mode, id)} of the panel and backend files in a commit."""
    out = {}
    for line in git('ls-tree', '-r', '-z', rev, '--', 'backend', 'panel').split('\0'):
        if line:
            meta, path = line.split('\t', 1)
            out[path] = (meta.split()[0], meta.split()[2])
    return out


def live(path):
    part, name = path.split('/', 1)
    return os.path.join(PARTS[part], name)


def web(url):
    return run('curl', '-s', '-m', '40', '-o', '/dev/null', '-w', '%{http_code}', url, timeout=60)[1].strip()[-3:]


def answers(base, pages):
    return {p: web(base + p) for p in pages}


def wait_same(base, pages, before, seconds):
    """Waits until every page answers like before the update. Returns what is still wrong."""
    end = time.time() + seconds
    while True:
        now = answers(base, pages)
        bad = {p: now[p] for p in pages if now[p] != (before[p] if before[p][:1] in '24' else '200')}
        if not bad or time.time() > end:
            return bad
        time.sleep(3)


def manage(*a, **k):
    return run('docker', 'exec', WEB, 'python', 'manage.py', *a, **k)


def last_migration(app):
    code, out = manage('showmigrations', app)
    done = re.findall(r'\[X\]\s+(\S+)', out)
    if code and 'No installed app' not in out:
        raise Problem('cannot read the database state')
    return done[-1] if done else 'zero'


def write(path, data, mode=None):
    new = not os.path.exists(path)
    if new:
        d, made = os.path.dirname(path), []
        while not os.path.isdir(d):
            made.append(d)
            d = os.path.dirname(d)
        owner = os.stat(d)
        for x in reversed(made):
            os.mkdir(x, 0o755)
            os.chown(x, owner.st_uid, owner.st_gid)
    with open(path, 'wb') as f:
        f.write(data)
    if new:
        os.chown(path, owner.st_uid, owner.st_gid)
        os.chmod(path, 0o755 if mode == '100755' else 0o644)


def compose(*a, **k):
    return run('docker', 'compose', *a, cwd=PARTS['panel'], timeout=k.get('timeout', 300))


def go_back(j):
    """Puts everything back as written in pending.json. Also used when the server went off in the middle of an update."""
    say('GOING BACK to ' + j['old'][:7])
    notes = []
    for app, name in j['migrations'].items():
        code, out = manage('migrate', app, name, timeout=600)
        if code:
            notes.append('the database could not go back by itself, copy: %s/db.sql.gz' % j['backup'])
            say(out[-600:])
    for f in j['files']:
        p, saved = live(f), os.path.join(j['backup'], f)
        if os.path.exists(saved):
            write(p, content(saved))
        elif os.path.exists(p):
            os.remove(p)
    if j['backend']:
        run('docker', 'restart', WEB)
        bad = wait_same(BACKEND_URL, BACKEND_PAGES, j['before'], 90)
        if bad:
            notes.append('backend after going back: %s' % bad)
    if j['panel'] and j.get('image'):
        run('docker', 'tag', j['image'], PANEL_IMAGE + ':latest')
        compose('up', '-d', '--no-build')
        bad = wait_same(PANEL_URL, PANEL_PAGES, j['before'], 90)
        if bad:
            notes.append('panel after going back: %s' % bad)
    os.remove(PENDING)
    return '; '.join(notes) or 'the old version runs again'


def update(old, new):
    was, now = tree(old), tree(new)
    changed = sorted(f for f in set(was) | set(now) if was.get(f) != now.get(f))
    kept = {x.split(' (')[0] for rev in (old, new) for x in blob(rev, 'server/ONLY-ON-SERVER.txt').decode().splitlines()}
    for f in changed:
        name = f.split('/', 1)[1]
        if '..' in f.split('/') or private(name) or f in kept:
            raise Problem('%s is kept only on the server and cannot be changed from here' % f)
        if f in now and now[f][0] not in ('100644', '100755'):
            raise Problem('%s is a link, not a file' % f)
        if IMAGE_FILES.match(f):
            raise Problem('%s needs a new backend image, this script does not make one' % f)
        p = live(f)
        if os.path.realpath(p) != os.path.join(os.path.realpath(PARTS[f.split('/')[0]]), name):
            raise Problem('%s goes through a link on the server' % f)
        if (content(p) if os.path.isfile(p) else None) != (blob(old, f) if f in was else None):
            raise Problem('%s was changed on the server itself, not overwritten' % f)
    if not changed:
        return 'nothing to change in the panel or backend'
    say('%d files to change' % len(changed))
    st = os.statvfs('/')
    if st.f_bavail * st.f_frsize < 3e9:
        raise Problem('less than 3 GB of disk left')
    backend, panel = (any(f.startswith(x) for f in changed) for x in ('backend/', 'panel/'))
    before = dict(answers(BACKEND_URL, BACKEND_PAGES), **answers(PANEL_URL, PANEL_PAGES))
    stamp = time.strftime('%Y%m%d-%H%M%S')
    backup = HOME + '/backups/' + stamp
    os.makedirs(backup)
    for f in changed:
        if os.path.isfile(live(f)):
            os.makedirs(os.path.dirname(os.path.join(backup, f)), exist_ok=True)
            shutil.copy2(live(f), os.path.join(backup, f))
    apps = sorted({m.group(1) for m in (re.match(r'backend/(\w+)/migrations/\d\w+\.py$', f) for f in changed) if m})
    if apps:
        say('copying the database first')
        user = run('docker', 'exec', DB, 'printenv', 'POSTGRES_USER')[1].strip() or 'postgres'
        name = run('docker', 'exec', DB, 'printenv', 'POSTGRES_DB')[1].strip() or 'news_db'
        p = subprocess.Popen(['docker', 'exec', DB, 'pg_dump', '-U', user, name], stdout=subprocess.PIPE, stderr=subprocess.DEVNULL)
        with gzip.open(backup + '/db.sql.gz', 'wb', 4) as f:
            shutil.copyfileobj(p.stdout, f, 1 << 20)
        if p.wait() or os.path.getsize(backup + '/db.sql.gz') < 300:
            raise Problem('the database copy failed, nothing touched')
    j = {'old': old, 'new': new, 'backup': backup, 'files': changed, 'backend': backend, 'panel': panel, 'before': before,
         'migrations': {app: last_migration(app) for app in apps}, 'image': ''}
    if panel:
        j['image'] = '%s:code-%s' % (PANEL_IMAGE, stamp)
        if run('docker', 'tag', PANEL_IMAGE + ':latest', j['image'])[0]:
            raise Problem('cannot keep the old panel image, nothing touched')
    keep('pending.json', json.dumps(j))
    try:
        for f in changed:
            if f in now:
                write(live(f), blob(new, f), now[f][0])
            else:
                os.remove(live(f))
        if backend:
            code, out = manage('check')
            if code:
                raise Problem('backend check: ' + out[-900:])
            for app in apps:
                code, out = manage('migrate', app, timeout=900)
                if code:
                    raise Problem('database change: ' + out[-900:])
            run('docker', 'restart', WEB)
            bad = wait_same(BACKEND_URL, BACKEND_PAGES, before, 90)
            if bad:
                raise Problem('backend answers %s, before %s. %s' % (bad, {x: before[x] for x in bad}, run('docker', 'logs', '--tail', '15', WEB)[1][-900:]))
            say('backend is fine')
        if panel:
            say('building the panel')
            with open('/run/hp-site.lock', 'a') as lock:  # not at the same time as a website build
                end = time.time() + 900
                while True:
                    try:
                        fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
                        break
                    except OSError:
                        if time.time() > end:
                            raise Problem('the website build did not finish')
                        time.sleep(5)
                code, out = compose('build', timeout=1500)
            if code:
                raise Problem('panel build: ' + out[-1500:])
            code, out = compose('up', '-d')
            if code:
                raise Problem('panel start: ' + out[-600:])
            bad = wait_same(PANEL_URL, PANEL_PAGES, before, 90)
            if bad:
                raise Problem('panel answers %s, before %s' % (bad, {x: before[x] for x in bad}))
            say('panel is fine')
    except Exception as e:
        raise Problem('%s | %s' % (e, go_back(j)))
    keep('done', new)
    os.remove(PENDING)
    return '%d files changed' % len(changed)


def update_me(new):
    """A new version of this file, only if it can still reach GitHub and Docker."""
    data = blob(new, 'server/sync.py')
    if data == content(ME):
        return ''
    t = ME[:-3] + '-new.py'
    with open(t, 'wb') as f:
        f.write(data)
    code, out = run('python3', t, '--selfcheck')
    if code or 'SELF-OK' not in out:
        os.remove(t)
        raise Problem('the new sync.py does not work, the old one stays: ' + out[-600:])
    shutil.copyfile(ME, ME[:-3] + '-before.py')
    os.replace(t, ME)
    return ', sync.py updated'


def tidy():
    root = HOME + '/backups'
    for x in sorted(os.listdir(root))[:-10] if os.path.isdir(root) else []:
        shutil.rmtree(os.path.join(root, x))
    tags = run('docker', 'images', PANEL_IMAGE, '--format', '{{.Tag}}')[1].split()
    for t in sorted(x for x in tags if x.startswith('code-'))[:-5]:
        run('docker', 'rmi', PANEL_IMAGE + ':' + t)


def report(state, version, note):
    """status.json on its own branch, always one commit. Real passwords are taken out of the text first."""
    for v in secret_values():
        note = note.replace(v, '***')
    note = KEYS.sub('***', note)
    text = json.dumps({'state': state, 'version': version, 'running': read('done'), 'time': time.strftime('%Y-%m-%dT%H:%M:%SZ', time.gmtime()),
                       'note': note}, ensure_ascii=False, indent=1) + '\n'
    keep('status.json', text)
    try:
        send_report()
    except Problem as e:
        say('the report was not sent, will try again: %s' % e)


def send_report():
    index = dict(os.environ, GIT_INDEX_FILE=HOME + '/status.index')
    b = git('hash-object', '-w', HOME + '/status.json')
    if os.path.exists(index['GIT_INDEX_FILE']):
        os.remove(index['GIT_INDEX_FILE'])
    p = subprocess.Popen(['git', '-C', GIT, 'mktree'], stdin=subprocess.PIPE, stdout=subprocess.PIPE)
    t = p.communicate(('100644 blob %s\tstatus.json\n' % b).encode())[0].decode().strip()
    c = git('-c', 'user.name=Hello Probash server', '-c', 'user.email=info@helloprobash.com', 'commit-tree', t, '-m', 'Status')
    git('push', '-q', '-f', 'origin', '%s:refs/heads/%s' % (c, STATUS), timeout=60)
    keep('status.sent', content(HOME + '/status.json').decode())


def one_run():
    if os.path.exists(PENDING):  # the server went off in the middle of an update
        j = json.loads(read('pending.json'))
        keep('failed', j['new'])
        report('failed', j['new'], 'stopped in the middle | ' + go_back(j))
    if read('status.json') != read('status.sent'):
        try:
            send_report()
        except Problem:
            pass
    try:
        new = remote_head(BRANCH)
    except Problem:
        return  # no network now, next minute again
    old = read('done')
    if not new or not old or new in (old, read('failed')):
        return
    say('new version ' + new[:7])
    try:
        git('fetch', '-q', 'origin', '+refs/heads/%s:refs/remotes/origin/%s' % (BRANCH, BRANCH))
    except Problem as e:
        return say('download failed, will try again: %s' % e)
    try:
        note = update(old, new)
        keep('done', new)
        try:
            note += update_me(new)
        except Problem as e:
            note += '. ' + str(e)
        keep('failed', '')
        say('running %s: %s' % (new[:7], note))
        report('running', new, note)
        tidy()
    except Problem as e:
        keep('failed', new)
        say('FAILED %s: %s' % (new[:7], e))
        report('failed', new, str(e))


def main():
    os.umask(0o022)
    os.makedirs(HOME, exist_ok=True)
    os.chmod(HOME, 0o700)
    if '--selfcheck' in sys.argv:
        if not remote_head(BRANCH) or run('docker', 'inspect', WEB)[0] or not all(map(os.path.isdir, PARTS.values())):
            sys.exit('selfcheck failed')
        tree(read('done'))
        return print('SELF-OK')
    if '--snapshot' in sys.argv:
        try:
            snapshot()
            return report('running', read('done'), 'first copy')
        except Problem as e:
            say('FAILED: %s' % e)
            sys.exit(1)
    setup_repo()
    one_run()


if __name__ == '__main__':
    main()
