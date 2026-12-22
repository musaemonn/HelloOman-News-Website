#!/bin/bash
# Read-only
clear; B=/var/www/news_backend
diff /tmp/cb/api/views.py $B/api/views.py
diff /tmp/cb/docker-compose.yml $B/docker-compose.yml | sed -E "s/(PASS[A-Z]*=).*/\1***/"
ls $B; tail -4 $B/api/migrations/0007*.py $B/api/migrations/0006*.py; docker volume ls | grep news
