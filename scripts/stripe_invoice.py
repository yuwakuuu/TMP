"""Bills a client for a quote: makes a Stripe invoice and has Stripe email it to them.

    python scripts/stripe_invoice.py EMAIL "WHAT IT'S FOR" AMOUNT [--name NAME] [--days 14] [--no-email]
    python scripts/stripe_invoice.py owner@joestacos.com "Website, 6 pages (quote Q-104)" 1250 --name "Joe's Tacos"

The client pays from the link in the email with a card, Apple Pay or Google Pay, and Stripe sends them
reminders if it goes overdue (as set in the Dashboard). A deposit works the same way: invoice the deposit.
It uses the secret key in .env. With a test key Stripe emails nothing, so open the printed pay link instead.
"""
import argparse
import re
import sys
from datetime import datetime
from decimal import Decimal, InvalidOperation

sys.dont_write_bytecode = True  # keeps a __pycache__ folder out of the repo
from stripe_api import LIVE, MODE, stripe  # noqa: E402

args = argparse.ArgumentParser(description='Create a Stripe invoice for a quote and email it to the client.')
args.add_argument('email', help="the client's email address (Stripe sends the invoice there)")
args.add_argument('description', help='what the invoice is for, as it should read on the invoice')
args.add_argument('amount', help='the amount in US dollars, like 1250 or 1,250.00')
args.add_argument('--name', help="the client's name or business, saved with a new client")
args.add_argument('--days', type=int, default=14, help='days the client has to pay (default 14)')
args.add_argument('--no-email', action='store_true',
                  help="make the invoice and print its pay link without emailing it (you can send it from the Dashboard)")
a = args.parse_args()

email, description = a.email.strip(), a.description.strip()
if not re.fullmatch(r'[^@\s]+@[^@\s]+\.[^@\s]+', email):
    args.error(f"{email!r} doesn't look like an email address")
if not description:
    args.error('say what the invoice is for')
try:
    cents = Decimal(a.amount.replace('$', '').replace(',', '')) * 100
except InvalidOperation:
    cents = Decimal('NaN')
if not cents.is_finite() or cents != cents.to_integral_value() or cents < 50:
    args.error(f'{a.amount!r} needs to be an amount of at least 0.50 with up to two decimals, like 1250 or 1250.00')
if a.days < 1:
    args.error('--days needs to be 1 or more')
print(f'Stripe {MODE} mode')

# Reuse the client's Customer (subscribers already have one), so all their invoices show together.
customer = None
for address in dict.fromkeys([email, email.lower()]):  # Stripe matches emails case-sensitively
    found = stripe('GET', 'customers', {'email': address, 'limit': 1})['data']
    if found:
        customer = found[0]
        break
if not customer:
    customer = stripe('POST', 'customers', {'email': email, 'name': a.name})
elif a.name and not customer.get('name'):
    customer = stripe('POST', f'customers/{customer["id"]}', {'name': a.name})

invoice = stripe('POST', 'invoices', {
    'customer': customer['id'], 'currency': 'usd', 'collection_method': 'send_invoice', 'days_until_due': a.days,
    'auto_advance': not a.no_email,  # on: Stripe chases it with reminders; off: Stripe emails nothing about it
})
stripe('POST', 'invoiceitems', {'customer': customer['id'], 'invoice': invoice['id'], 'currency': 'usd',
                                'amount': int(cents), 'description': description})
invoice = stripe('POST', f'invoices/{invoice["id"]}/{"finalize" if a.no_email else "send"}')

due = datetime.fromtimestamp(invoice['due_date'])
print(f'Invoice {invoice["number"]} for ${invoice["amount_due"] / 100:,.2f} to {customer["email"]}, '
      f'due {due:%B} {due.day}, {due.year}: ' + ('made but not emailed.' if a.no_email else 'sent.'))
print(f'Pay link: {invoice["hosted_invoice_url"]}')
if not LIVE:
    print("Test mode: Stripe doesn't email test invoices. Open the pay link and use card 4242 4242 4242 4242.")
