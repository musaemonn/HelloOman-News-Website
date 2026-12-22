#!/bin/bash
# Read-only: does the server run the same backend and panel code as GitHub? Prints no secrets.
clear; rm -rf /tmp/cb /tmp/cd
git clone -q https://github.com/Mehedi259/News-Website-Backend-Django /tmp/cb; git clone -q https://github.com/Mehedi259/News-Website-Dashboard /tmp/cd
X="-x .git -x node_modules -x .next -x __pycache__ -x static -x media -x .DS_Store -x venv"
echo "== backend differences"; diff -rq $X /var/www/news_backend /tmp/cb | head -12
echo "== panel differences"; diff -rq $X /root/news-dashboard /tmp/cd | head -12
k(){ grep -m1 '^SECRET_KEY' $1/core/settings.py | sha1sum | cut -c1-8; }
echo "secret line same as public GitHub: $([ $(k /var/www/news_backend) = $(k /tmp/cb) ] && echo YES || echo no)"
docker exec news_backend-web-1 printenv | grep -cE '^(DEBUG|SECRET)' 
docker exec news_backend-web-1 python manage.py showmigrations api 2>/dev/null | tail -6
docker exec news_backend-web-1 python manage.py shell -c "
from api.models import *; from django.db.models import Count
print([(u.pk,u.role,u.is_active) for u in User.objects.all()]); print(list(Post.objects.values_list('status').annotate(Count('id')))); print(list(Category.objects.values_list('id','slug')))
print('image kinds', [(k, Post.objects.filter(image__startswith=k).count()) for k in ('data:','/','http')])" 2>&1 | grep -v imported
free -m | sed -n 2p; df -h / | tail -1; cat /root/news-dashboard/docker-compose.yml | grep -i url
