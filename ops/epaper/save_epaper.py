"""Stores the e-paper page that hp-epaper made: python manage.py save_epaper 2026-12-23 "title" < page.jpg"""
import base64, datetime, sys
from django.core.management.base import BaseCommand, CommandError
from api.models import EPaper

class Command(BaseCommand):
    def add_arguments(self, parser):
        parser.add_argument('date')
        parser.add_argument('title')

    def handle(self, date, title, **_):
        day, raw = datetime.date.fromisoformat(date), sys.stdin.buffer.read(8_000_000)
        if raw[:3] != b'\xff\xd8\xff' or raw[-2:] != b'\xff\xd9' or len(raw) < 50_000:
            raise CommandError('not a full JPG page')
        if EPaper.objects.filter(date=day).exclude(image='').exists():
            raise CommandError('this day already has a page')
        p = EPaper.objects.create(date=day, title=title[:255], image='data:image/jpeg;base64,' + base64.b64encode(raw).decode())
        self.stdout.write(f'saved {p.pk}')
