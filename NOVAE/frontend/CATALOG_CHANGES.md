# Catalog update

- Replaced 60 duplicate entries with distinct, category-appropriate products. Catalog still contains 96 unique products.
- Corrected invalid collection tags and moved lipstick into Beauty.
- Replaced 8 additional products whose original photos were missing or unrelated, and corrected sweater, trousers and smartwatch imagery.
- Included product images locally in public/images/products; new product galleries show actual views from the same sample catalog item.
- Product cards and detail galleries use contain sizing so the complete product remains visible.
- Preserved site branding, page layout, navigation, cart and wishlist functionality.

## Run

From the frontend folder, install Node.js dependencies with `npm install`, then use `npm run dev`. To create the production files, run `npm run build`. The included dist folder is the production build; serve it with SPA fallback to index.html, rather than opening it as a file.

## Catalog data

This remains a sample storefront. New products and images are sourced from DummyJSON; see PRODUCT_IMAGE_SOURCES.json for per-product sources. Existing retained products use the original supplied Unsplash images, with selected corrections. New entries have no invented customer reviews. Sample prices, stock, brands, descriptions and licensing must be reviewed before commercial publication. Existing mock account/orders and checkout remain demonstration functionality.

## Verification

Validated unique product IDs/names/slugs, all category and collection references, and every local product image. Inspected a contact sheet of all 96 product photographs. TypeScript and the production build were checked. Interactive browser QA was unavailable in this environment.
