# IndiArt automated smoke tests

This suite checks the deployed public storefront and read-only public API. It does not register users, log in, upload artwork, modify products, update orders, or place orders.

## Run locally

From the backend directory:

```bash
npm test
```

Run only the deployed smoke checks:

```bash
npm run test:smoke
```

The tests use Node's built-in test runner and `fetch`; no additional test dependency is required (Node.js 18+).

## Optional URL overrides

```bash
INDIART_WEB_URL=https://indiart-digital.vercel.app \
INDIART_API_URL=https://indiart-backend-hdnh.onrender.com/api \
npm run test:smoke
```

PowerShell:

```powershell
$env:INDIART_WEB_URL="https://indiart-digital.vercel.app"
$env:INDIART_API_URL="https://indiart-backend-hdnh.onrender.com/api"
npm run test:smoke
```

## Coverage

- Frontend SPA shell: home, services, portfolio, pricing, contact, login, register, cart, checkout, orders, admin route.
- Backend health endpoint.
- Public product list response shape.
- Category filtering.
- Product detail retrieval for an existing product.
- SPA fallback for an unknown frontend route.

## Important limitations

- These are production smoke checks, not full browser interaction tests.
- Product detail/category tests skip when the catalog is empty.
- Protected customer/admin workflows are intentionally not executed against production.
- The tests do not prove checkout concurrency, authorization, upload validation, payment correctness, or database transaction behavior. Those require an isolated test database and mocked/test credentials.
