#!/bin/bash
# The panel's own login only compares passwords, so make the two old accounts' passwords unusable too.
clear; docker exec news_backend-web-1 python manage.py shell -c "
from django.contrib.auth import get_user_model as g
U=g()
if U.objects.filter(email='admin@helloprobash.com',is_active=True).exists():
    for u in U.objects.filter(email__in=['admin@example.com','admin@helloomanbangla.com']): u.set_unusable_password(); u.save()
for u in U.objects.order_by('pk'): print(u.email,'ACTIVE' if u.is_active else 'closed','password works' if u.has_usable_password() else 'no password can open it')" 2>&1 | grep -v 'objects imported'
