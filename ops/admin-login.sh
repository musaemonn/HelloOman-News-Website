#!/bin/bash
# Hello Probash admin: new login name, then Musa types his own password (never shown or saved here).
clear; C=news_backend-web-1; mkdir -p -m700 /root/security-check
docker exec news_backend-db-1 sh -c 'pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" -t api_user' > /root/security-check/admin-users-before.sql 2>/dev/null; chmod 600 /root/security-check/admin-users-before.sql
docker exec $C python manage.py shell -c "
from django.contrib.auth import get_user_model as g
U=g(); new='admin@helloprobash.com'; old='rootadmin@helloomanbangla.com'
u=U.objects.filter(email=old).first()
if u and not U.objects.filter(email=new).exists():
    if getattr(u,'username',None)==old: u.username=new
    u.email=new; u.save()
print('login name is ready:', U.objects.filter(email=new,is_active=True,is_superuser=True).exists())" 2>&1 | tail -1
echo; echo "Musa bhai: type your NEW password, press Enter, then type it again."; echo "Nothing shows while you type. That is normal."; echo
docker exec -it $C python manage.py changepassword admin@helloprobash.com && echo && echo "*** PASSWORD SAVED - now log in at admin.helloprobash.com ***"
