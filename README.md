# The Marketing Partner (TMP)

Marketing site for The Marketing Partner. It is plain HTML, CSS and JavaScript with no build step.

- `index.html`: page content
- `styles.css`: design, including the liquid-chrome lettering (its SVG filters live at the top of `index.html`)
- `script.js`: loading screen (a tap starts the logo reveal video with its sound; at the end its logo glides onto the hero's 3D one), navigation, chrome-lettering sizing, scroll and Motion effects, showcase, card tilt, price count-up and contact form
- `js/ambient.js`: the chill background music, played live with Web Audio (no audio file), and the floating sound on/off button
- `js/fx.js`: the extra motion layer: cursor, hero light field (moves with the music), word-by-word headings, decoding eyebrows, screenshot wipes, tile spotlight, self-drawing icons, dark sections opening out, process comet, rolling links, liquid buttons
- `js/film.js`: the brand film player in the Film section (poster first, 720p or 1080p picked on play, the background music pauses while it plays, "Watch again" / "Start your project" at the end) and the hero's "Watch the film" link
- `js/game.js`: Bubble Pop, the mini-game in the Playground section
- `js/main3d.js`: starts the 3D scenes (falls back to CSS lettering without WebGL)
- `js/scenes.js`: the chrome TMP wordmark (metaballs) and the chrome infinity in Sammy's section
- `js/chrome-stage.js`: shared renderer, chrome material, lighting and drag/tap controls
- `assets/3d/tmp-wordmark.bin`: the baked 3D TMP mesh (rebuild with `node tools/bake-mesh.mjs`, from the stroke data in `tools/wordmark-balls.js`)
- `dist/`: the minified files the page actually loads (generated, see below)
- `assets/video/tmp-reveal.mp4`: the TMP logo reveal with its soundtrack (vertical, 720×1280)
- `assets/video/tmp-film-1080.mp4`, `tmp-film-720.mp4`: the brand film (2:04, H.264/AAC, fast start), with `tmp-film-poster.webp` (1600 wide) and `tmp-film-poster-800.webp` as its poster
- `assets/work/`: screenshots of example projects, in full and half size
- `404.html`, `robots.txt`, `sitemap.xml`, `site.webmanifest`: launch files
- Fonts: Shrikhand (chrome lettering) and Inter, both SIL Open Font License, loaded from Google Fonts

## Building

The page loads minified files from `dist/`. After editing `styles.css`, `script.js` or
anything in `js/`, rebuild and commit `dist/` too:

    npm install
    npm run build

This bundles three.js 0.169.0 and Motion 12.23.24 (both MIT) with only the parts the site uses.

## Things to update

- **Contact email:** set `contactEmail` in the `CONFIG` block at the top of the script in `index.html` and `new/index.html`. The contact form, the price builder and TOB open the visitor's email app with their message addressed to this inbox (with buttons to copy it if no app opens), so there's nothing to set up or activate. The old site, `old.html`, still sends its form to the `data-email` on its `<form id="contact-form">` through [FormSubmit](https://formsubmit.co); a new address there has to be activated once, from the "Activate Form" email FormSubmit sends after the first submission.
- **Example project links:** the `href` on each `.card-work` card and in the footer "Work" column. The address shown in the hero's laptop is in the `projects` list at the top of the showcase code in `script.js`.

## Taking payments (Stripe)

Payments run on Stripe, so the site needs no server and never sees card details. There are two kinds:

- **Monthly plan** (TMP+ $149.99 a month, Google Business Profile and SEO included): the Subscribe button in
  the Pay section (`#pay`) opens a Stripe Payment Link in a new tab. Subscribers update their card, see
  their invoices or cancel (the plan runs to the end of the month they've paid for) in Stripe's customer
  portal, behind "Manage my plan" and the footer's "Manage subscription". They sign in with the email they
  paid with.
- **Custom projects** (websites, apps, games, systems and anything else): there's no set price, so there's
  no link. Agree the quote, then bill it with a Stripe invoice (see below); the client pays from the link
  in the email Stripe sends them.

The two links are in `STRIPE`, in the `CONFIG` block at the top of the script in `index.html` and
`new/index.html`. A button whose link is empty emails the team instead. Both scripts below need Python 3
(nothing to install) and read the secret key from `.env` in the project root. Keep `.env` out of git
(list it in `.gitignore`) and never put the key in a page.

    STRIPE_SECRET_KEY=sk_test_...

### `python scripts/stripe_links.py`

Creates or updates the TMP+ product, its monthly price and Payment Link, and the customer portal with its
login link, then writes the two links into both pages. It's safe to run again: it finds what it made
before (tagged `tmp_key`), changes only what differs, and switches off any other TMP payment link, such as
the old Marketing plan's or the old one-time links for project work. If a plan's price changes, change it in
`PLANS` in the script, on the Pay and Pricing cards and in `PRICES` in the page script, then run it. A
Payment Link's price can't change, so it makes a new link and switches the old one off.

### `python scripts/stripe_invoice.py EMAIL "WHAT IT'S FOR" AMOUNT`

    python scripts/stripe_invoice.py owner@joestacos.com "Website, 6 pages (quote Q-104)" 1250 --name "Joe's Tacos"

Bills a quote in one go: it finds the client by email (or adds them), makes the invoice and has Stripe email
it, then prints the invoice number and its pay link. The client pays with a card, Apple Pay or Google Pay,
and Stripe can send them reminders if it goes overdue (an option in Stripe's invoice settings). A deposit
works the same way: invoice the deposit amount. `--days` sets how long they have to pay (14 days by
default). `--no-email` makes the invoice and prints its pay link without emailing it, so you can share the
link yourself or send the invoice from the Dashboard later.

### Testing and going live

The links in the pages now are test links (`https://buy.stripe.com/test_...`): pay with card
4242 4242 4242 4242, any future date and any CVC. In test mode Stripe emails nobody: open the pay link the
invoice script prints, and note that the portal's login page only emails addresses on your Stripe account.
To go live:

1. Finish activating the Stripe account (Stripe asks for business and bank details), so it can take real
   payments and email your customers.
2. Put the live secret key (`sk_live_...`) in `.env` and run `python scripts/stripe_links.py`. Test and live
   are separate, so this makes the live plans, links and portal and writes the live links into both pages.
3. Commit and push. From then on the invoice script bills clients for real.

Nothing on the site hears about payments, so turn on Stripe's emails for successful payments, for your
customers (receipts) and for the team. The Pay section says visitors can pay with a card, Apple Pay or
Google Pay, which Stripe offers by default; if you turn any of them off in Stripe, change that sentence too.

## Moving to your own domain

The canonical URL, share image, structured data, sitemap and robots file point at
`https://yuwakuuu.github.io/TMP/`, and `404.html` links to `/TMP/`. Search for
`yuwakuuu.github.io/TMP` and `/TMP/` and replace them when a custom domain is connected.

## Preview locally

    python3 -m http.server 8000

Then open http://localhost:8000.

## Publish

Works on any static host. For GitHub Pages: Settings → Pages → Deploy from branch → `main` / root.
