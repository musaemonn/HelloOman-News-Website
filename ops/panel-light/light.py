"""Small photos in the admin panel's lists.

Posts and drafts keep their photo as base64 text, so a list of 10 posts was over 1 MB. For signed-in requests
to the lists below, each photo is swapped for a tiny copy just before the answer is sent. Nothing is saved.
A single post (/api/posts/<id>), the website and the e-paper still get the full photo.
"""
import base64, hashlib, io, sys

try:
    from PIL import Image, ImageOps
except ImportError:  # put next to the code by install.sh when the container has no Pillow
    sys.path.append('/app/.pylibs')
    from PIL import Image, ImageOps

LISTS = {'/api/posts', '/api/dashboard/stats', '/api/drafts'}
SIDE, BIG, KEEP = 168, 8000, {}


def small(photo):
    key = hashlib.sha1(photo.encode()).digest()
    done = KEEP.get(key)
    if done is None:
        try:
            im = Image.open(io.BytesIO(base64.b64decode(photo.split(',', 1)[1])))
            im.draft('RGB', (SIDE * 2, SIDE * 2))
            im = ImageOps.exif_transpose(im).convert('RGB')
            im.thumbnail((SIDE, SIDE))
            out = io.BytesIO()
            im.save(out, 'JPEG', quality=70)
            done = 'data:image/jpeg;base64,' + base64.b64encode(out.getvalue()).decode()
        except Exception:
            done = photo  # an odd photo is shown as it is
        if done != photo:
            if len(KEEP) > 600:
                KEEP.clear()
            KEEP[key] = done
    return done


def shrink(x):
    if isinstance(x, list):
        for y in x:
            shrink(y)
    elif isinstance(x, dict):
        if 'state' in x and 'post' in x and not x['post']:
            return  # a draft he can still edit: the form saves this photo again, so it must stay full
        for k, v in x.items():
            if isinstance(v, str):
                if k in ('image', 'reporter_photo') and len(v) > BIG and v.startswith('data:image/'):
                    x[k] = small(v)
            else:
                shrink(v)


class LightLists:
    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        return self.get_response(request)

    def process_template_response(self, request, response):
        if (request.method == 'GET' and request.path.rstrip('/') in LISTS and request.headers.get('Authorization')
                and request.GET.get('status') != 'published'  # the panel's e-paper page draws with these photos
                and response.status_code == 200 and isinstance(getattr(response, 'data', None), dict)):
            shrink(response.data)
        return response
