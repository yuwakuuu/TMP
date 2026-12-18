// Shared bits for the Stripe scripts in this folder: the client, the catalog and lookups.
// The secret key comes from .env (run with `node --env-file=.env ...`) and never goes in the site.
import Stripe from 'stripe';

const key = process.env.STRIPE_SECRET_KEY || '';
if (!/^(sk|rk)_(test|live)_/.test(key)) {
  console.error('STRIPE_SECRET_KEY is missing from .env (run with: node --env-file=.env ...).');
  process.exit(1);
}
export const LIVE = /^(sk|rk)_live_/.test(key);
if (LIVE && !process.argv.includes('--live')) {
  console.error('.env holds a LIVE key. Add --live to the command if you really mean to change live mode.');
  process.exit(1);
}
export const stripe = new Stripe(key, { appInfo: { name: 'tmpbizz-tools' } });

// One entry per Pay button on the site (data-pay="..."). Amounts are in cents and must match PRICES
// in index.html / new/index.html. Tax codes are from Stripe's list (https://docs.stripe.com/tax/tax-codes);
// confirm them with your tax advisor. Prices are tax-exclusive: any tax is added on top at checkout.
export const CATALOG = {
  website:   { name: 'Website', amount: 49999, tax_code: 'txcd_10701200', desc: 'Custom website design, made for phones and ready for Google.' }, // Website Design
  app:       { name: 'App', amount: 49999, tax_code: 'txcd_10203001', desc: 'A custom app for iPhone, Android or the web.' },                       // Downloadable Software - custom - business use
  game:      { name: 'Game', amount: 49999, tax_code: 'txcd_10203001', desc: 'A custom browser game or playable promo.' },                            // Downloadable Software - custom - business use
  system:    { name: 'System', amount: 29999, tax_code: 'txcd_10203001', desc: 'A custom business system: scheduling, an online store, invoicing and more.', adjustable: true },
  marketing: { name: 'Marketing', amount: 12999, interval: 'month', tax_code: 'txcd_20060055', desc: 'Ad campaigns on Google, Facebook and Instagram, run for you.' }, // Marketing Services
  tmpplus:   { name: 'TMP+ membership', amount: 7999, interval: 'month', tax_code: 'txcd_10701100', desc: 'Domain, upkeep and 24/7 maintenance for your website.' },      // Website Hosting
  deposit:   { name: 'Deposit or invoice payment', custom: true, tax_code: 'txcd_20060000', desc: 'A deposit, custom quote or invoice payment to The Marketing Partner.' }, // Professional Services
};
// Products only the invoice script uses (custom quotes billed with `invoice.mjs --type custom`).
export const EXTRA = {
  custom: { name: 'Custom project', tax_code: 'txcd_20060000', desc: 'Custom work for a quote from The Marketing Partner.' },
};

export const SITE = 'https://tmpbizz.com';

// Stripe Tax only calculates once Tax settings are "active" (head office address set) and only
// collects where there is an active registration. Returns what the scripts need to know.
export async function taxStatus() {
  const settings = await stripe.tax.settings.retrieve();
  const regs = (await stripe.tax.registrations.list({ status: 'active', limit: 100 })).data;
  return {
    active: settings.status === 'active',
    registrations: regs.map((r) => (r.country === 'US' ? `US-${r.country_options?.us?.state}` : r.country)),
  };
}

// Products are found by metadata.tmp_key, so running the setup again updates instead of duplicating.
export async function findProduct(tmpKey) {
  for await (const p of stripe.products.list({ active: true, limit: 100 })) {
    if (p.metadata?.tmp_key === tmpKey) return p;
  }
  return null;
}

export async function upsertProduct(tmpKey, item) {
  const fields = { name: item.name, description: item.desc, tax_code: item.tax_code, url: `${SITE}/#pay`, metadata: { tmp_key: tmpKey } };
  const found = await findProduct(tmpKey);
  return found ? stripe.products.update(found.id, fields) : stripe.products.create(fields);
}
