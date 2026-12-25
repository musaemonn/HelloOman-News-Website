"""Used by install.sh: python3 edit.py <backend folder>. Changes api/views.py and core/settings.py, or stops without touching them."""
import sys
from pathlib import Path

root = Path(sys.argv[1])
views, settings = root / 'api/views.py', root / 'core/settings.py'
v, s = views.read_text(), settings.read_text()

OLD = """            posts = Post.objects.all().order_by('-created_at')
            if not is_staff_user(request.user):
                posts = posts.filter(status='published')
"""
NEW = OLD + """            elif not (category or search) and status_filter in (None, '', 'published'):  # the panel's lists: last 30 days, older news by search
                posts = posts.filter(created_at__gte=timezone.now() - timezone.timedelta(days=30))
"""
if v.count(OLD) != 1 or 'last 30 days, older news by search' in v or 'LightLists' in s:
    sys.exit('the code is not as expected')
views.write_text(v.replace(OLD, NEW))
settings.write_text(s.rstrip('\n') + "\n\n# Small photos in the admin panel's lists\nMIDDLEWARE = [*MIDDLEWARE, 'api.light.LightLists']\n")
