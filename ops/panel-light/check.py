"""Used by install.sh inside the backend: asks for the lists like the panel does and checks the answers. Changes nothing."""
from api.models import Post, User
from rest_framework.test import APIClient

c = APIClient()
c.force_authenticate(User.objects.filter(role='admin', is_active=True).first())


def get(path, **h):
    r = c.get(path, HTTP_HOST='127.0.0.1', **h)
    assert r.status_code == 200, (path, r.status_code)
    return r


signed = {'HTTP_AUTHORIZATION': 'Bearer x'}
top = max(len(p['image'] or '') for p in get('/api/posts?search=%E0%A6%93&page=1&limit=10', **signed).json()['data'])
assert top < 20000, f'list photos are still big: {top}'
get('/api/posts?page=1&limit=10', **signed), get('/api/dashboard/stats', **signed), get('/api/drafts', **signed)
p = Post.objects.filter(status='published', image__startswith='data:').order_by('-pk').first()
assert get(f'/api/posts/{p.pk}', **signed).json()['data']['image'] == p.image, 'one post lost its photo'
full = [x for x in get('/api/posts?status=published&page=1&limit=24', **signed).json()['data'] if x['id'] == p.pk]
assert not full or full[0]['image'] == p.image, 'the e-paper lost its photo'
print('LIGHT-OK list bytes:', len(get('/api/posts?search=%E0%A6%93&page=1&limit=10', **signed).content))
