# Lead-Free Generation

Public website for Prof. Duong Van Sinh's global childhood lead protection programme: "Keeping Lead Out of Children's Blood".

- Live site: https://leadfreegeneration.org (canonical) and https://leadfreegeneration.com (Cloudflare Pages)
- Deployment: every push to `main` auto-deploys via Cloudflare Pages (Git integration).
- Multi-page static site (English). Each page is a folder with `index.html` (trailing-slash canonical URLs); one shared stylesheet `assets/site.<hash>.css` and one shared script `assets/site.<hash>.js`; logo in `assets/logo.svg`.

## Updating the site

Edit the fragments in `~/workspace/lead-free-generation-build/fragments/`, then run `python3 ~/workspace/lead-free-generation-build/build.py` to regenerate the HTML, commit, and push to `main`. Cloudflare Pages rebuilds and publishes automatically. No build step on the server.

## Structure

- `/` home, `/about/`, `/what-we-do/` (+ 3 programme pages), `/evidence/`, `/where-we-work/`, `/transparency/`, `/safeguarding/`, `/get-involved/` (+ partner / funder / knowledge), `/contact/`, `/faq/`, `/updates/`, `/sources/`, `/privacy/`, `/terms/`, `/accessibility/`, `/sitemap/`, `/404.html`
- `sitemap.xml`, `robots.txt`, `_redirects` (301 non-slash → trailing slash), `_headers` (immutable assets cache; HTML `max-age=0, must-revalidate`)
- Content rules: no invented partners, funders, legal entities, figures or dates — placeholders say "none yet" / "to be confirmed". See the council handover spec in `~/workspace/research_notes/website-council-multipage-20261210/handover-spec.md`.
