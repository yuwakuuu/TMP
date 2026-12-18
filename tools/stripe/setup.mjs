// Creates (or updates) everything the Pay section needs in Stripe, then writes the public links
// into CONFIG.STRIPE in index.html and new/index.html. Safe to run again: it reuses what exists.
//   node --env-file=.env tools/stripe/setup.mjs          (test keys in .env)
//   node --env-file=.env tools/stripe/setup.mjs --live   (after swapping in live keys)
import { readFileSync, writeFileSync } from 'node:fs';
import { stripe, CATALOG, EXTRA, SITE, LIVE, taxStatus, upsertProduct } from './lib.mjs';

const PAGES = ['index.html', 'new/index.html'];
const tax = await taxStatus();
console.log(`Mode: ${LIVE ? 'LIVE' : 'test'}. Tax settings ${tax.active ? 'active' : 'PENDING'}; registrations: ${tax.registrations.join(', ') || 'none'}.`);

async function upsertPrice(tmpKey, item, product) {
  const lookup_key = `tmp_${tmpKey}`;
  const want = item.custom
    ? { custom_unit_amount: { enabled: true, minimum: 100, maximum: 1000000 } }
    : { unit_amount: item.amount, ...(item.interval && { recurring: { interval: item.interval } }) };
  const [cur] = (await stripe.prices.list({ lookup_keys: [lookup_key], active: true, limit: 1 })).data;
  const same = cur && cur.product === product.id && cur.tax_behavior === 'exclusive' &&
    (item.custom ? !!cur.custom_unit_amount : cur.unit_amount === item.amount && cur.recurring?.interval === item.interval);
  if (same) return cur;
  const price = await stripe.prices.create({
    product: product.id, currency: 'usd', tax_behavior: 'exclusive', lookup_key, transfer_lookup_key: true, ...want,
  });
  if (cur) await stripe.prices.update(cur.id, { active: false });
  return price;
}

async function upsertLink(tmpKey, item, price) {
  const recurring = !!item.interval;
  const fields = {
    automatic_tax: { enabled: tax.active },
    billing_address_collection: 'required', // a full US address is what Stripe Tax needs to place the customer
    tax_id_collection: { enabled: true },
    phone_number_collection: { enabled: true },
    allow_promotion_codes: !item.custom, // Stripe doesn't allow codes on a pay-what-you-want price
    after_completion: {
      type: 'hosted_confirmation',
      hosted_confirmation: { custom_message: recurring
        ? 'Thanks for subscribing! A receipt is on its way, and the TMP team will reach out within one business day. Manage your plan any time at tmpbizz.com/#pay.'
        : 'Thanks for your payment! A receipt and invoice are on their way, and the TMP team will reach out within one business day.' },
    },
    custom_fields: item.custom
      ? [{ key: 'reference', type: 'text', optional: true, label: { type: 'custom', custom: 'Quote or invoice number' } }]
      : [],
    ...(!recurring && { invoice_creation: { enabled: true, invoice_data: { description: item.desc, footer: `The Marketing Partner · ${SITE}` } } }),
    metadata: { tmp_key: tmpKey, price: price.id },
  };
  let old = null;
  for await (const l of stripe.paymentLinks.list({ active: true, limit: 100 })) {
    if (l.metadata?.tmp_key === tmpKey) { old = l; break; }
  }
  // A link's price can't change, so a new price gets a new link and the old one is switched off.
  if (old && old.metadata.price === price.id) return stripe.paymentLinks.update(old.id, fields);
  const link = await stripe.paymentLinks.create({
    line_items: [{ price: price.id, quantity: 1, ...(item.adjustable && { adjustable_quantity: { enabled: true, minimum: 1, maximum: 20 } }) }],
    // create-only settings: one-time payers get a Customer (so they show in the portal), subscriptions a description
    ...(recurring ? { subscription_data: { description: item.desc } } : { customer_creation: 'always' }),
    ...fields,
  });
  if (old) await stripe.paymentLinks.update(old.id, { active: false });
  return link;
}

async function upsertPortal() {
  const fields = {
    business_profile: { headline: 'The Marketing Partner: manage your plan, card and invoices.' },
    default_return_url: `${SITE}/#pay`,
    features: {
      customer_update: { enabled: true, allowed_updates: ['email', 'name', 'address', 'phone', 'tax_id'] },
      invoice_history: { enabled: true },
      payment_method_update: { enabled: true },
      subscription_cancel: { enabled: true, mode: 'at_period_end', cancellation_reason: { enabled: true, options: ['too_expensive', 'unused', 'switched_service', 'other'] } },
    },
    login_page: { enabled: true },
  };
  const [cur] = (await stripe.billingPortal.configurations.list({ is_default: true, limit: 1 })).data;
  return cur ? stripe.billingPortal.configurations.update(cur.id, fields) : stripe.billingPortal.configurations.create(fields);
}

const links = {};
for (const [key, item] of Object.entries(CATALOG)) {
  const product = await upsertProduct(key, item);
  const price = await upsertPrice(key, item, product);
  const link = await upsertLink(key, item, price);
  links[key] = link.url;
  console.log(`${key.padEnd(10)} ${product.id}  ${price.id}  ${link.url}`);
}
for (const [key, item] of Object.entries(EXTRA)) {
  const product = await upsertProduct(key, item);
  console.log(`${key.padEnd(10)} ${product.id}  (invoices only)`);
}
const portal = await upsertPortal();
links.portal = portal.login_page.url;
console.log(`portal     ${portal.id}  ${links.portal}`);

// Write the links into CONFIG.STRIPE in both pages (only inside the STRIPE: { ... } block).
for (const page of PAGES) {
  const html = readFileSync(page, 'utf8');
  const out = html.replace(/STRIPE: \{[\s\S]*?\n  \},/, (block) => {
    for (const [key, url] of Object.entries(links)) {
      block = block.replace(new RegExp(`(\\n\\s+${key}: ')[^']*(')`), `$1${url}$2`);
    }
    return block;
  });
  if (out === html) console.log(`${page}: links already up to date`);
  else { writeFileSync(page, out); console.log(`${page}: links written`); }
}

if (!tax.active || !tax.registrations.length) {
  console.log(`
TAX IS NOT BEING COLLECTED YET. ${tax.active ? 'There are no active registrations' : 'Tax settings are pending (no head office address)'}.
  1. Dashboard > Tax > Settings: add your head office address.
  2. Dashboard > Tax > Locations: add each state where you're registered to collect (ask your tax advisor).
  3. Run this script again; it turns on automatic tax for every link.`);
}
