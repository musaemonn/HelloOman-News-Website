"""Run by swap-photos.sh inside the backend. Puts the ready-made cards from cards.zip in place of the photos on old news.
All or nothing. The old photos go to old-photos.jsonl first; CARDS=restore puts them back from there. Needs no photo library."""
import base64, hashlib, json, os, zipfile
from datetime import datetime, timezone
from django.db import transaction
from api.models import Post

DIR = '.light/'
BEFORE = datetime(2026, 11, 1, tzinfo=timezone.utc)
MARK = 'data:image/webp;base64,'


def make():
    before = after = n = done = 0
    other = []
    with zipfile.ZipFile(DIR + 'cards.zip') as z, transaction.atomic(), open(DIR + 'old-photos.jsonl', 'w') as keep:
        for pk, digest in json.loads(z.read('index.json')).items():
            p = Post.objects.select_related('category').filter(pk=pk, created_at__lt=BEFORE).first()
            if not p:
                continue  # deleted since the cards were drawn
            new = MARK + base64.b64encode(z.read(pk + '.webp')).decode()
            if p.image == new:
                done += 1
                continue
            if hashlib.sha1(f'{p.title}|{p.category.name}'.encode()).hexdigest() != digest:
                other.append(p.pk)  # the title was edited, so this card would be wrong
                continue
            keep.write(json.dumps({'id': p.pk, 'image': p.image}) + '\n')
            assert Post.objects.filter(pk=p.pk).update(image=new) == 1
            before, after, n = before + len(p.image or ''), after + len(new), n + 1
        keep.flush()
        os.fsync(keep.fileno())
    print(f'CARDS-OK {n} photos changed ({before / 1e6:.1f} MB to {after / 1e6:.1f} MB), {done} were done already, left alone: {other or "none"}')


def restore():
    n = 0
    with transaction.atomic(), open(DIR + 'old-photos.jsonl') as f:
        for row in map(json.loads, f):
            n += Post.objects.filter(pk=row['id']).update(image=row['image'])
    print(f'CARDS-OK {n} old photos are back')


restore() if os.environ.get('CARDS') == 'restore' else make()
