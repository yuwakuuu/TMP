"""Sets up the Stripe side of the Pay section and writes its links into both pages.

    python scripts/stripe_links.py

It uses the secret key in .env: a test key (sk_test_...) makes test links, a live key (sk_live_...)
live ones, so going live is this same command with the live key in .env. It is safe to run again:
it finds what it made before (tagged metadata.tmp_key) and updates it to match this file.

  - Marketing and TMP+ (PLANS below): a product, a monthly price and a Payment Link each.
  - The customer portal (update card, see invoices, cancel at the end of the month) and its login link.
  - Any other Payment Link tagged tmp_key, such as the old one-time links for project work, is switched
    off: custom projects are quoted and billed with scripts/stripe_invoice.py instead.
"""
import re
import sys

sys.dont_write_bytecode = True  # keeps a __pycache__ folder out of the repo
from stripe_api import MODE, ROOT, every, stripe  # noqa: E402

SITE = 'https://tmpbizz.com'
PAGES = [ROOT / 'index.html', ROOT / 'new' / 'index.html']

# Keep these in step with the Pay and Pricing cards and PRICES in the page script (cents, USD a month).
# Changing an amount makes a new price and link (a link's price can't change) and switches the old link off.
PLANS = {
    'marketing': {'name': 'Marketing', 'amount': 12999,
                  'description': 'Your Google Business Profile set up, plus local SEO and website SEO to help nearby customers find you on Google.'},
    'tmpplus': {'name': 'TMP+ membership', 'amount': 7999,
                'description': 'Your domain cost and upkeep covered, 24/7 maintenance and free updates, within reason.'},
}
# Every plan link gets these settings, so links made earlier by hand or by another tool end up the same.
LINK = {
    'after_completion': {'type': 'hosted_confirmation', 'hosted_confirmation': {'custom_message': (
        'Thanks for subscribing! The TMP team will be in touch soon to get you set up. To update your card '
        'or cancel, use "Manage my plan" in the Pay section at tmpbizz.com.')}},
    'billing_address_collection': 'auto',
    'phone_number_collection': {'enabled': False},
    'tax_id_collection': {'enabled': False},
    'allow_promotion_codes': False,
}
PORTAL = {
    'business_profile': {'headline': 'The Marketing Partner: manage your plan'},
    'default_return_url': f'{SITE}/#pay',
    'features': {
        'customer_update': {'enabled': True, 'allowed_updates': ['email', 'name', 'address']},
        'invoice_history': {'enabled': True},
        'payment_method_update': {'enabled': True},
        # cancelling stops the renewal; the plan runs to the end of the month already paid for
        'subscription_cancel': {'enabled': True, 'mode': 'at_period_end', 'cancellation_reason': {
            'enabled': True, 'options': ['too_expensive', 'unused', 'switched_service', 'other']}},
        'subscription_update': {'enabled': False},
    },
    'login_page': {'enabled': True},
}


def product(key, plan):
    fields = {'name': plan['name'], 'description': plan['description'], 'active': True}
    found = sorted((p for p in every('products') if p['metadata'].get('tmp_key') == key), key=lambda p: not p['active'])
    if found:
        return stripe('POST', f'products/{found[0]["id"]}', fields)
    return stripe('POST', 'products', dict(fields, metadata={'tmp_key': key}))


def monthly_price(key, plan, product_id):
    lookup = f'tmp_{key}'
    current = stripe('GET', 'prices', {'lookup_keys': [lookup], 'active': True})['data']
    for p in current:
        recurring = p.get('recurring') or {}
        if (p['product'], p['currency'], p['unit_amount'], recurring.get('interval'), recurring.get('interval_count')) == \
                (product_id, 'usd', plan['amount'], 'month', 1):
            return p
    price = stripe('POST', 'prices', {'product': product_id, 'currency': 'usd', 'unit_amount': plan['amount'],
                                      'recurring': {'interval': 'month'}, 'lookup_key': lookup, 'transfer_lookup_key': True})
    for p in current:  # existing subscriptions keep the old price; new ones can't pick it
        stripe('POST', f'prices/{p["id"]}', {'active': False})
    return price


def plan_link(key, price_id, links):
    """Keeps the plan's link if it sells this price (and switches off any extras), or makes a new one."""
    kept = None
    for link in links.pop(key, []):
        items = stripe('GET', f'payment_links/{link["id"]}/line_items')['data']
        if kept is None and [i['price']['id'] for i in items] == [price_id]:
            kept = stripe('POST', f'payment_links/{link["id"]}', dict(LINK, metadata={'tmp_key': key}))
        else:
            stripe('POST', f'payment_links/{link["id"]}', {'active': False})
    return kept or stripe('POST', 'payment_links', dict(LINK, metadata={'tmp_key': key},
                                                        line_items=[{'price': price_id, 'quantity': 1}]))


def portal():
    """Updates the portal settings the Dashboard shows (the default configuration), or makes them."""
    default = stripe('GET', 'billing_portal/configurations', {'is_default': True, 'limit': 1})['data']
    path = f'billing_portal/configurations/{default[0]["id"]}' if default else 'billing_portal/configurations'
    return stripe('POST', path, PORTAL)


def write_links(urls):
    """Puts the links between the quotes in CONFIG.STRIPE in both pages; touches nothing else."""
    pages = {}
    for page in PAGES:
        with open(page, encoding='utf-8', newline='') as f:
            html = f.read()
        block = re.search(r'\n  STRIPE: \{\n.*?\n  \},', html, re.S)
        if not block:
            sys.exit(f'{page.relative_to(ROOT)}: no STRIPE: {{ ... }} block in CONFIG, so nothing was written.')
        new = block.group()
        for key, url in urls.items():
            new, found = re.subn(rf"(\n    {key}: ')[^']*'", lambda m: f"{m.group(1)}{url}'", new)
            if found != 1:
                sys.exit(f"{page.relative_to(ROOT)}: no \"{key}: '...'\" line in STRIPE, so nothing was written.")
        pages[page] = html[:block.start()] + new + html[block.end():]
    for page, html in pages.items():  # only once both pages are ready
        with open(page, encoding='utf-8', newline='') as f:
            changed = f.read() != html
        if changed:
            with open(page, 'w', encoding='utf-8', newline='') as f:
                f.write(html)
        print(f'{page.relative_to(ROOT).as_posix()}: {"links written" if changed else "links already up to date"}')


print(f'Stripe {MODE} mode')
links = {}
for link in every('payment_links', {'active': True}):
    if link['metadata'].get('tmp_key'):
        links.setdefault(link['metadata']['tmp_key'], []).append(link)
urls = {}
for key, plan in PLANS.items():
    prod = product(key, plan)
    price = monthly_price(key, plan, prod['id'])
    urls[key] = plan_link(key, price['id'], links)['url']
    amount = f'${plan["amount"] / 100:.2f}'
    print(f'  {plan["name"]:16} {amount:>7} a month  {urls[key]}')
for key, rest in links.items():
    for link in rest:
        stripe('POST', f'payment_links/{link["id"]}', {'active': False})
        print(f'  switched off the {key} link, which is no longer sold online ({link["url"]})')
urls['portal'] = portal()['login_page']['url']
print(f'  {"Customer portal":16} {"":15}  {urls["portal"]}')
write_links(urls)
if MODE == 'test':
    print("Test links only take Stripe's test cards (4242 4242 4242 4242). To go live, put the live secret key"
          ' in .env and run this again.')
