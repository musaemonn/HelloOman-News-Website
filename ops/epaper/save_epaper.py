"""Stores the e-paper page that hp-epaper made: python manage.py save_epaper 2026-12-23 "title" [pk of its own earlier page] < page.jpg"""
import base64, datetime, sys
from django.core.management.base import BaseCommand, CommandError
from django.utils import timezone
from api.models import EPaper

class Command(BaseCommand):
    def add_arguments(self, parser):
        parser.add_argument('date')
        parser.add_argument('title')
        parser.add_argument('pk', nargs='?', type=int, default=0)

    def handle(self, date, title, pk, **_):
        day, raw = datetime.date.fromisoformat(date), sys.stdin.buffer.read(8_000_000)
        if raw[:3] != b'\xff\xd8\xff' or raw[-2:] != b'\xff\xd9' or len(raw) < 50_000:
            raise CommandError('not a full JPG page')
        image = 'data:image/jpeg;base64,' + base64.b64encode(raw).decode()
        if pk:  # the new time makes browsers fetch the new picture
            if not EPaper.objects.filter(pk=pk, date=day).update(title=title[:255], image=image, created_at=timezone.now()):
                raise CommandError('the earlier page is gone')
        elif EPaper.objects.filter(date=day).exclude(image='').exists():
            raise CommandError('this day already has a page')
        else:
            pk = EPaper.objects.create(date=day, title=title[:255], image=image).pk
        self.stdout.write(f'saved {pk}')
