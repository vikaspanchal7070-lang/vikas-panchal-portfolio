# Vikas Panchal — Creative Portfolio

A responsive editorial-style portfolio starter built for Cloudflare Pages, with a Pages Function contact endpoint and Cloudflare D1 storage for enquiries.

## What's included

- Responsive off-white editorial design with bold typography and burnt-orange accents.
- Work category filters and project detail dialogs.
- About, services, toolkit and contact sections.
- Contact form API at `/api/contact` (Cloudflare Pages Function).
- D1 schema for storing enquiries.
- No paid frontend framework or runtime dependency.

## Before publishing

1. Replace the six visual direction tiles with Vikas's approved original portfolio images and case-study information. The current tiles are illustrative placeholders, not claims of completed client work.
2. Confirm the public contact email/social links and add them if desired.
3. Create a Cloudflare D1 database named `vikas-portfolio-contacts`.
4. Run `schema.sql` against that database.
5. Replace `database_id` in `wrangler.toml` with the ID returned by Cloudflare.
6. Connect this repository to Cloudflare Pages. Build command: leave blank. Build output directory: `.`.

## Local preview

Serve this folder with any static HTTP server. The contact form requires the Cloudflare Pages Functions runtime and D1 binding to store enquiries; it will not save messages in a plain static preview.

## Cloudflare setup notes

- Framework preset: None
- Production branch: `main`
- Build command: (empty)
- Build output directory: `.`
- D1 binding name: `CONTACTS`
- D1 table: `enquiries`

Keep the D1 binding name exactly `CONTACTS` in the Pages project's Functions settings.
