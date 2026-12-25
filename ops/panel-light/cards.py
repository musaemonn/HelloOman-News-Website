"""Run by install.sh inside the backend. Puts a light card (logo, title, category) in place of the photo on old news.
All or nothing. The old photos go to .light/old-photos.jsonl first; CARDS=restore puts them back from there."""
import base64, io, json, os, sys
from datetime import datetime, timezone

sys.path.append('/app/.pylibs')
from PIL import Image, ImageDraw, ImageFont, features
from django.db import transaction
from api.models import Post

DIR = '.light/'
BEFORE = datetime(2026, 11, 1, tzinfo=timezone.utc)
MARK = 'data:image/webp;base64,'
W, H, PAD = 800, 450, 46


def font(size):
    return ImageFont.truetype(DIR + 'HindSiliguri-Bold.ttf', size, layout_engine=ImageFont.Layout.RAQM)


def lines(text, f, width):
    out, line = [], ''
    for word in text.split():
        if line and f.getlength(line + ' ' + word) > width:
            out.append(line)
            line = word
        else:
            line = (line + ' ' + word).strip()
    return out + [line]


def card(title, category, logo):
    im = Image.new('RGB', (W, H), 'white')
    d = ImageDraw.Draw(im)
    im.paste(logo, (PAD, 34), logo)
    for size in (48, 44, 40, 36, 32, 28):
        f = font(size)
        rows, step = lines(title, f, W - 2 * PAD), int(size * 1.4)
        if len(rows) * step <= 225:
            break
    for i, row in enumerate(rows[:225 // step]):
        d.text((PAD, 122 + i * step), row, font=f, fill='#111111')
    f = font(24)
    d.rectangle((PAD, H - 78, PAD + f.getlength(category) + 36, H - 36), fill='#E30613')
    d.text((PAD + 18, H - 57), category, font=f, fill='white', anchor='lm')
    d.rectangle((0, H - 14, W, H), fill='#E30613')
    out = io.BytesIO()
    im.save(out, 'WEBP', quality=60, method=6)
    return MARK + base64.b64encode(out.getvalue()).decode()


def make():
    assert features.check('raqm'), 'this photo library cannot write Bengali'
    logo = Image.open(DIR + 'logo.png').convert('RGBA')
    logo.thumbnail((250, 64))
    posts = Post.objects.filter(status='published', created_at__lt=BEFORE, image__startswith='data:image/').exclude(image__startswith=MARK)
    before = after = n = 0
    with transaction.atomic(), open(DIR + 'old-photos.jsonl', 'w') as keep:
        for p in posts.select_related('category').defer('content').iterator(chunk_size=20):
            new = card(p.title, p.category.name if p.category else 'সংবাদ', logo)
            keep.write(json.dumps({'id': p.pk, 'image': p.image}) + '\n')
            Post.objects.filter(pk=p.pk).update(image=new)
            before, after, n = before + len(p.image), after + len(new), n + 1
        keep.flush()
        os.fsync(keep.fileno())
    print(f'CARDS-OK {n} old photos changed, {before / 1e6:.1f} MB to {after / 1e6:.1f} MB')


def restore():
    n = 0
    with transaction.atomic(), open(DIR + 'old-photos.jsonl') as f:
        for row in map(json.loads, f):
            n += Post.objects.filter(pk=row['id']).update(image=row['image'])
    print(f'CARDS-OK {n} old photos are back')


restore() if os.environ.get('CARDS') == 'restore' else make()
