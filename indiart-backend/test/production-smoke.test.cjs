const test = require('node:test');
const assert = require('node:assert/strict');

const WEB_BASE_URL = (process.env.INDIART_WEB_URL || 'https://indiart-digital.vercel.app').replace(/\/$/, '');
const API_BASE_URL = (process.env.INDIART_API_URL || 'https://indiart-backend-hdnh.onrender.com/api').replace(/\/$/, '');

async function getJson(url) {
  const response = await fetch(url, {
    headers: { Accept: 'application/json' },
    signal: AbortSignal.timeout(45_000),
  });
  const body = await response.text();
  let json;

  try {
    json = body ? JSON.parse(body) : null;
  } catch {
    throw new Error(`Expected JSON from ${url}, received: ${body.slice(0, 250)}`);
  }

  return { response, json };
}

test('public frontend routes serve the React application shell', async (t) => {
  const routes = [
    '/',
    '/services',
    '/portfolio',
    '/pricing',
    '/contact',
    '/login',
    '/register',
    '/cart',
    '/checkout',
    '/my-orders',
    '/admin/dashboard',
  ];

  for (const route of routes) {
    await t.test(route, async () => {
      const response = await fetch(`${WEB_BASE_URL}${route}`, {
        redirect: 'follow',
        signal: AbortSignal.timeout(45_000),
      });

      assert.equal(response.status, 200, `${route} should return HTTP 200`);
      assert.match(
        response.headers.get('content-type') || '',
        /text\/html/i,
        `${route} should return the SPA HTML document`,
      );

      const html = await response.text();
      assert.match(html, /<div[^>]+id=["']root["']/i, 'HTML should contain the React root');
      assert.match(html, /<script[^>]+type=["']module["']/i, 'HTML should load the frontend module');
    });
  }
});

test('backend health endpoint reports that the API is running', async () => {
  const healthUrl = API_BASE_URL.replace(/\/api$/, '');
  const { response, json } = await getJson(`${healthUrl}/`);

  assert.equal(response.status, 200);
  assert.equal(json?.message, 'IndiArt API is running.');
});

test('public product endpoint returns an array of active products', async () => {
  const { response, json } = await getJson(`${API_BASE_URL}/products`);

  assert.equal(response.status, 200);
  assert.ok(Array.isArray(json?.products), 'response.products should be an array');

  for (const product of json.products) {
    assert.ok(product._id, 'each product should have a MongoDB id');
    assert.ok(product.name, 'each product should have a name');
    assert.ok(product.category, 'each product should have a category');
    assert.notEqual(product.isActive, false, 'inactive products should not be public');
    assert.ok(product.pricingMatrix, 'each product should expose its pricing matrix');
  }
});

test('category filter returns products from only the requested category', async (t) => {
  const allProducts = await getJson(`${API_BASE_URL}/products`);
  assert.equal(allProducts.response.status, 200);
  assert.ok(Array.isArray(allProducts.json?.products));

  const firstProduct = allProducts.json.products[0];
  if (!firstProduct) {
    t.skip('No products are currently seeded; category filtering cannot be exercised.');
    return;
  }

  const category = firstProduct.category;
  const url = `${API_BASE_URL}/products?category=${encodeURIComponent(category)}`;
  const { response, json } = await getJson(url);

  assert.equal(response.status, 200);
  assert.ok(Array.isArray(json?.products));
  assert.ok(
    json.products.every((product) => product.category === category),
    `every returned product should belong to category "${category}"`,
  );
});

test('a listed product can be retrieved by its id', async (t) => {
  const listing = await getJson(`${API_BASE_URL}/products`);
  assert.equal(listing.response.status, 200);
  assert.ok(Array.isArray(listing.json?.products));

  const product = listing.json.products[0];
  if (!product) {
    t.skip('No products are currently seeded; product detail cannot be exercised.');
    return;
  }

  const { response, json } = await getJson(`${API_BASE_URL}/products/${product._id}`);

  assert.equal(response.status, 200);
  assert.equal(String(json?.product?._id), String(product._id));
  assert.equal(json.product.name, product.name);
  assert.ok(json.product.pricingMatrix);
});

test('unknown frontend paths still reach the SPA 404 route', async () => {
  const response = await fetch(`${WEB_BASE_URL}/__smoke_test_unknown_route__`, {
    redirect: 'follow',
    signal: AbortSignal.timeout(45_000),
  });

  assert.equal(response.status, 200, 'Vercel should serve the SPA shell for client-side routing');
  const html = await response.text();
  assert.match(html, /id=["']root["']/i);
});
