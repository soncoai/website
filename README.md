# sonco website

Static marketing landing page for sonco, styled with Tailwind CSS. Served from
a Cloudflare Worker at [sonco.ai](https://sonco.ai).

## Structure

```
index.html           The landing page (Tailwind utility classes)
404.html             Not-found page, served by the Worker for unmatched paths
thanks.html          Where a question sent through the contact form ends, with or without a script
privacy-policy.html  Privacy policy
terms-of-use.html    Terms of use, the same shape
brand/               The brand page, served at /brand/, and every file it offers
worker.mjs           The Worker script: POST /contact → email; / → the homepage with the visitor's place; everything else → assets
contact.mjs          The form's validation and the email it becomes, pure, covered by test/
place.mjs            Where the homepage headline says the visitor is, from their IP, pure, covered by test/
test/                `npm test` — node:test, no dependencies
js/lang.js           English/Spanish switching for every page (see Languages)
js/copy.js           The brand page's copy buttons
js/contact-form.js   The form's checks and in-page submit; without it the form posts normally
js/alpine.min.js     Vendored Alpine, for the header menu, the switcher and the page's toggles
src/input.css        Tailwind entry — @theme tokens, @font-face, custom @utility gradients
css/site.css         Built stylesheet (generated — do not edit by hand)
fonts/               Self-hosted Geist (latin variable subset, woff2)
images/              Screenshots, portal logos and marks
favicon.*, icon-*    Favicons and app icons, from the Sonco brand pack
site.webmanifest     App manifest
_headers             Response headers applied at deploy time
wrangler.jsonc       Worker config
dist/                Assembled upload directory (generated, gitignored)
```

## Cache-busting

`css/site.css` and the scripts in `js/` (Alpine apart) are referenced with a
`?v=N` query, one number shared by all of them. Bump it in every page that names
them whenever any of them changes, or a returning visitor keeps the old file.

## Languages

Every page reads in English or Spanish. English is the markup, so a page with no
script still reads whole; `js/lang.js` swaps in the Spanish, which sits beside
the English it replaces:

- `data-es="…"` on an element holds its content in Spanish, markup allowed.
- `data-es-alt` and `data-es-content` do the same for an image's alt text and
  the meta description.
- `data-lang="en"` / `data-lang="es"` mark whole blocks, for the legal texts,
  which are too long to carry in an attribute. The Spanish block ships `hidden`.

The language comes from `?lang=`, then the visitor's earlier choice (kept in
local storage under `sonco-lang`, which the privacy policy names), then the
browser's. **A new string needs its Spanish in the same edit**, or a Spanish
visitor reads that one line in English.

## Brand assets

The mark is the brick, inlined wherever it appears (every page's header and
footer, the 404 and the thanks page) so it inherits `currentColor`; "Sonco"
beside it is set in text, not drawn. Do not hand-edit its path: copy it from the
brand pack if the mark changes, and change every copy together.

The favicons and app icons are copied in from the brand pack. A new icon or
manifest file also has to be named in `npm run dist` — see Deploy.

`brand/` holds the logos and social images people download from
[sonco.ai/brand](https://sonco.ai/brand/). **Their addresses are permanent**:
they are pasted into email signatures and directories, so replace a file in
place rather than renaming it. `link-preview.png` is also the `og:image` of the
homepage. After changing any of them, rebuild the download:

```bash
cd brand && rm sonco-brand.zip && zip -X sonco-brand.zip *.svg *.png
```

## Develop

```bash
npm install
npm run dev      # rebuild css/site.css on change
npm run serve    # serve at http://localhost:8000
```

`npm run serve` is enough for markup and styling. `npm test` covers the form's
validation, the email it builds, and that every link between pages and files
leads to something that ships. To exercise what the Worker actually does —
the form, the 404 page, the `_headers` rules — build and run it:

```bash
npm run build && npm run dist
npx wrangler dev
```

`wrangler dev` does not deliver mail; it logs the message it would have sent.

## Deploy

Pushing to `main` deploys. Cloudflare watches the repo through Workers Builds
(Workers → the `sonco-website` Worker → Settings → Build), so there is no CI
file here and no API token anywhere: Cloudflare's GitHub App carries the auth.
The dashboard holds two commands, and they are the whole of what it knows:

```
Build command    npm run build && npm run dist
Deploy command   npx wrangler deploy
```

**The contact form needs one secret**, the mailbox requests go to. It is a secret
rather than a value in `wrangler.jsonc` because it is a personal address in a
public repo. Set it once per Worker:

```bash
npx wrangler secret put CONTACT_TO      # e.g. the Gmail address Email Routing forwards to
```

The address must be a **verified destination** in the zone's Email Routing
(Email → Email Routing → Destination addresses), because that is what the
`send_email` binding is allowed to deliver to. Mail goes out as
`hello@sonco.ai`, and the visitor's own address is the Reply-To, so replying
from the inbox just works. A missing secret answers every submission with a
500 and one line in the Worker's logs saying so.

`npm run dist` has to be in there. `dist/` is generated and gitignored, so a
build that only compiles the CSS leaves `wrangler deploy` pointing at a
directory that does not exist.

To deploy from a laptop instead — `wrangler login` does browser OAuth, so this
needs no token either:

```bash
npm run deploy   # build css, assemble dist/, wrangler deploy
```

`npm run dist` is an allow-list, not a copy of the tree: it names every file and
directory that ships. Anything else in the repo — `src/`, `node_modules/`, this
README — is not uploaded because it was never named.

The cost of that safety is that it does not update itself. **Anything new at the
top level has to be added to the script or it 404s on the live site**, which is
how the root icons and `site.webmanifest` nearly shipped missing.

## Hosting

The site is a Worker with static assets and a one-route script. Assets are
matched first, so a page or an image never invokes the script; `worker.mjs`
runs only for paths no asset answers, handles `POST /contact`, and hands
everything else back to the assets binding so the 404 page still applies.
That is the whole of what the script does — keep it that way, since anything
it takes on runs in front of the site.

## Measuring

There is no analytics script, and the privacy page says so. What the site
does keep is one log line per question sent, written by the Worker
(`{"event":"question", …}`), readable under the Worker's Logs tab. If page
analytics are ever wanted, Cloudflare Web Analytics is the fit — cookieless,
one `<script>` with a site token from the dashboard — and turning it on means
editing the "What we collect" section of `privacy-policy.html` in the same commit.

`sonco.ai` is attached as a custom domain in `wrangler.jsonc`, which manages its
DNS record on deploy. Two things are deliberately **not** in the config, because
they are zone settings rather than Worker settings:

- **`www.sonco.ai`** — add a Redirect Rule in the dashboard (Rules → Redirect
  Rules) sending `www.sonco.ai/*` to `https://sonco.ai/$1`, 301. Attaching www
  as a second custom domain would serve one page at two hostnames with no
  canonical to settle which is which.
- **`sonnco.com`** — the domain this site was on under GitHub Pages. Redirect it
  the same way if it should follow, or leave it.

### First-time setup

1. Make sure `sonco.ai` is a zone on the same Cloudflare account — a custom
   domain can only attach to a zone Cloudflare holds, so this comes before any
   deploy.
2. Workers → Create → Connect to Git → `soncoai/website`. Take the project name
   from `wrangler.jsonc` (`sonco-website`): the deploy command reads that file,
   so a different name in the dashboard leaves the build project and the Worker
   pointing at two different things.
3. Set the two commands above.
4. Turn GitHub Pages off under Settings → Pages, so the old build stops
   answering.
