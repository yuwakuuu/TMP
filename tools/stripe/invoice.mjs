// Bills a client for a custom quote with a Stripe invoice they can pay online (card, Apple Pay, bank).
// Stripe emails the invoice when you add --send; either way the pay link is printed for you to share.
//   node --env-file=.env tools/stripe/invoice.mjs --email owner@shop.com --name "Joe's Tacos" \
//     --item "Website redesign, 8 pages" --amount 1499.99 [--type website] [--qty 1] [--days 14] \
//     [--line1 "123 Main St" --city Mesa --state AZ --zip 85201] [--send]
// --type picks the product (and its tax code): website, app, game, system, marketing, tmpplus or custom (default).
import { parseArgs } from 'node:util';
import { stripe, CATALOG, EXTRA, taxStatus, findProduct, upsertProduct } from './lib.mjs';

const { values: a } = parseArgs({
  options: {
    email: { type: 'string' }, name: { type: 'string' }, item: { type: 'string' }, amount: { type: 'string' },
    type: { type: 'string', default: 'custom' }, qty: { type: 'string', default: '1' }, days: { type: 'string', default: '14' },
    line1: { type: 'string' }, city: { type: 'string' }, state: { type: 'string' }, zip: { type: 'string' },
    send: { type: 'boolean', default: false }, live: { type: 'boolean', default: false },
  },
});
const cents = Math.round(Number(a.amount) * 100);
const item = CATALOG[a.type] || EXTRA[a.type];
if (!a.email || !a.item || !(cents >= 50) || !item || a.type === 'deposit') {
  console.error('Need --email, --item and --amount (at least 0.50), and --type one of: website, app, game, system, marketing, tmpplus, custom.');
  process.exit(1);
}

const tax = await taxStatus();
const address = a.line1 && { line1: a.line1, city: a.city, state: a.state, postal_code: a.zip, country: 'US' };

// Reuse the client's Customer by email so all their invoices sit together (and in the portal).
let [customer] = (await stripe.customers.list({ email: a.email, limit: 1 })).data;
const fields = { email: a.email, ...(a.name && { name: a.name }), ...(address && { address }) };
customer = customer ? await stripe.customers.update(customer.id, fields) : await stripe.customers.create(fields);
if (tax.active && !customer.address?.postal_code) {
  console.error('Tax is on, so Stripe needs the client\'s address: add --line1 --city --state --zip.');
  process.exit(1);
}

const product = (await findProduct(a.type)) || (await upsertProduct(a.type, item));
const invoice = await stripe.invoices.create({
  customer: customer.id,
  collection_method: 'send_invoice',
  days_until_due: Number(a.days),
  automatic_tax: { enabled: tax.active },
  pending_invoice_items_behavior: 'exclude',
  footer: 'The Marketing Partner · https://tmpbizz.com · Questions? info@tmpbizz.com',
  metadata: { tmp_type: a.type },
});
await stripe.invoiceItems.create({
  customer: customer.id,
  invoice: invoice.id,
  description: a.item,
  quantity: Number(a.qty),
  price_data: { currency: 'usd', product: product.id, unit_amount: cents, tax_behavior: 'exclusive' },
});
let done = await stripe.invoices.finalizeInvoice(invoice.id);
if (a.send) done = await stripe.invoices.sendInvoice(done.id);

const usd = (n) => `$${(n / 100).toFixed(2)}`;
console.log(`${done.number}  ${customer.email}  subtotal ${usd(done.subtotal)}  tax ${usd(done.total - done.total_excluding_tax)}  total ${usd(done.total)}  due in ${a.days} days`);
console.log(`Pay link: ${done.hosted_invoice_url}`);
console.log(`PDF:      ${done.invoice_pdf}`);
console.log(a.send ? 'Stripe emailed the invoice to the client.' : 'Not emailed (add --send), so share the pay link yourself.');
if (!tax.active || !tax.registrations.length) console.log('Note: no tax was added. Stripe Tax isn\'t set up yet (see the setup script output).');
