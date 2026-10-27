"""A tiny Stripe API client for the scripts in this folder (Python 3.9+, standard library only).

The secret key comes from STRIPE_SECRET_KEY in the environment or in .env at the project root
(gitignored). It is only ever sent to api.stripe.com and is never printed.
"""
import json
import os
import re
import sys
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
API_VERSION = '2026-09-30.endive'  # pinned, so a later run behaves the same; change it on purpose


def _secret_key():
    key = os.environ.get('STRIPE_SECRET_KEY', '')
    env = ROOT / '.env'
    if not key and env.exists():
        for line in env.read_text(encoding='utf-8').splitlines():
            name, sep, value = line.strip().removeprefix('export ').partition('=')
            if sep and name.strip() == 'STRIPE_SECRET_KEY':
                key = value.split(' #')[0].strip().strip('"\'')
    if not re.match(r'(sk|rk)_(test|live)_', key):
        sys.exit('Put your Stripe secret key in .env as STRIPE_SECRET_KEY=sk_test_... (or sk_live_... to go live).')
    return key


_KEY = _secret_key()
LIVE = _KEY.startswith(('sk_live_', 'rk_live_'))
MODE = 'LIVE' if LIVE else 'test'


def _form(value, name=''):
    """Flattens params the way Stripe reads them: a[b]=1, a[0][c]=2, true/false; None is left out."""
    if isinstance(value, dict):
        for k, v in value.items():
            yield from _form(v, f'{name}[{k}]' if name else k)
    elif isinstance(value, list):
        for i, v in enumerate(value):
            yield from _form(v, f'{name}[{i}]')
    elif isinstance(value, bool):
        yield name, 'true' if value else 'false'
    elif value is not None:
        yield name, str(value)


def stripe(method, path, params=None):
    """Calls the Stripe API (e.g. stripe('POST', 'products', {...})) and returns the JSON reply.
    On an error it stops the script with Stripe's message."""
    query = urllib.parse.urlencode(list(_form(params or {})))
    url, data = f'https://api.stripe.com/v1/{path}', query.encode()
    if method == 'GET':
        url, data = f'{url}?{query}' if query else url, None
    request = urllib.request.Request(url, data=data, method=method, headers={
        'Authorization': f'Bearer {_KEY}', 'Stripe-Version': API_VERSION})
    try:
        with urllib.request.urlopen(request, timeout=60) as reply:
            return json.load(reply)
    except urllib.error.HTTPError as e:
        try:
            message = json.load(e)['error']['message']
        except (ValueError, KeyError):
            message = f'HTTP {e.code}'
        message = re.sub(r'\b(sk|rk)_(test|live)_\S+', '[key]', message)  # Stripe echoes part of a bad key
        sys.exit(f'Stripe refused {method} /v1/{path}: {message}')
    except urllib.error.URLError as e:
        sys.exit(f'Could not reach Stripe: {e.reason}')


def every(path, params=None):
    """Yields every object in a Stripe list (e.g. every('products')), a page at a time."""
    params = dict(params or {}, limit=100)
    while True:
        page = stripe('GET', path, params)
        yield from page['data']
        if not page['has_more']:
            return
        params['starting_after'] = page['data'][-1]['id']
