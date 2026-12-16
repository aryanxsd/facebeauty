# Catalog data

Prices are entered by hand from store pages, or come from approved feeds. Never scraped.
Every row carries the date its price was checked.

- `catalog.seed.csv` — the launch catalog. Prices were checked on 13 Dec 2026 and must be rechecked
  before launch. Product URLs point to store home pages for now (TODO: exact product pages).
  Skin type / concern / fragrance tags are first guesses marked `TODO verify` in `notes`.
- `fixtures/` — test-only data. Never import into a real database.

## Columns

| column                                    | example                            | notes                                                                             |
| ----------------------------------------- | ---------------------------------- | --------------------------------------------------------------------------------- |
| store_name, store_domain                  | Apollo Pharmacy, apollopharmacy.in | store is matched by domain                                                        |
| brand, product_name                       | Cetaphil, Gentle Skin Cleanser     | product = brand + name + size                                                     |
| step                                      | cleanser                           | cleanser, moisturiser, sunscreen, serum, spot                                     |
| size_value, size_unit                     | 118, ml                            | ml or g                                                                           |
| skin_types                                | oily\|combination                  | `\|`-separated: oily, dry, combination, normal                                    |
| concerns                                  | acne_prone\|oil_control            | acne_prone, dark_spots, dullness, dark_circles, sensitivity, oil_control, dryness |
| unsuitable_for                            | sensitive                          | blank or `sensitive`                                                              |
| key_ingredients                           | Niacinamide 10%                    | `\|`-separated, only what the pack states                                         |
| fragrance_free, is_prescription, in_stock | true / false                       | is_prescription=true is never shown                                               |
| spf                                       | 50                                 | required for sunscreen, must be ≥ 30 to be used                                   |
| price_inr, mrp_inr                        | 349, 459                           | rupees; stored as paise                                                           |
| url, affiliate_url                        | https://…                          | https only; affiliate_url may be blank                                            |
| checked_at                                | 2026-12-13                         | date read as midnight India time, or full ISO                                     |
| checked_by                                | owner                              | who checked the price                                                             |
| image (optional)                          | /products/cetaphil-gsc-118.webp    | file in `apps/web/public/products/`; import fails if missing                      |
| image_credit                              | Own photo, 20 Dec 2026             | required with an image: who took it, or who allowed its use                       |

## Commands

```
pnpm catalog:import data/catalog.seed.csv   # validate + upsert (a bad file imports nothing)
pnpm catalog:stale                          # offers past STALE_OFFER_DAYS
pnpm db:seed                                # same as importing catalog.seed.csv
```

## Product photos

Only use photos you have the right to use:

1. **Your own photos** of the products (simplest: you'll handle the products to check tags anyway).
2. **Brand-supplied images** with written permission (ask the brand's PR or marketing contact).
3. **Affiliate-programme images**, only as that programme's terms allow (for example, images returned
   by an official product API once approved).

Don't copy images from Amazon, Flipkart or other store pages: that breaks their terms and the brand's
copyright. Save images as square WebP (about 400×400, under 40 KB) in `apps/web/public/products/`.
Without an image, the site shows a neutral tile with the brand's initial.

## Adding more stores for price comparison (no scraping)

`data/candidates/offers-to-verify.csv` lists where each product appears to be sold (found with a web
search, 16 Dec 2026). The prices in it were seen in search snapshots and are **not verified**: some
are old, some are multi-packs or out of stock. They are never shown on the site.

To turn them into real offers:

```
pnpm catalog:verify              # all candidates
pnpm catalog:verify niacinamide  # just one product
pnpm db:seed                     # then load the updated catalog
```

For each row the store page opens in your browser. Check it's the same product and size, then type
the price you see (Enter skips, x = not sold, q = save and quit). The row is written to
`catalog.seed.csv` with today's date. The site then lists every store for that product, cheapest
first, with a link to each.

To add a new candidate, add a row to the candidates file (the product must already be in the catalog).
