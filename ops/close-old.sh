#!/bin/bash
# Switch off the two old Hello Probash admin accounts (not deleted, posts keep their author).
clear; C=news_backend-web-1
docker exec $C python manage.py shell -c "
from django.contrib.auth import get_user_model as g, authenticate
U=g(); k='admin@helloprobash.com'
if U.objects.filter(email=k,is_active=True,is_superuser=True).exists():
    U.objects.filter(email__in=['admin@example.com','admin@helloomanbangla.com']).update(is_active=False)
for u in U.objects.order_by('pk'): print(u.email,'ACTIVE' if u.is_active else 'closed')" 2>&1 | grep -v 'objects imported'
echo "== does login respect closed accounts?"; docker exec $C grep -rnE 'authenticate\(|check_password|is_active|TokenObtain' api core --include=*.py | grep -v migrations | cut -c1-150 | head -10
echo "== e-paper today"; docker exec $C python manage.py shell -c "
from django.apps import apps
for m in apps.get_app_config('api').get_models():
    if 'paper' in m.__name__.lower(): print(m.__name__,m.objects.count(),[f.name for f in m._meta.fields]); print([str(o)[:60] for o in m.objects.order_by('-pk')[:3]])" 2>&1 | grep -v 'objects imported'
