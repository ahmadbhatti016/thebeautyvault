import { getStore } from '@netlify/blobs'

const STORE_KEY = 'data'

const seedData = {
  settings: {
    whatsapp: '923128681028',
    currency: 'Rs.',
    announcement: 'Free delivery on orders over Rs. 5,000 ✦ Cash on Delivery available',
    heroTitle: 'Unlock your beauty.',
    heroSubtitle:
      'Premium cosmetics curated with love. Order directly on WhatsApp — quick, easy, and personal.',
  },
  categories: [
    { id: 'face', name: 'Face' },
    { id: 'eyes', name: 'Eyes' },
    { id: 'lips', name: 'Lips' },
    { id: 'skincare', name: 'Skin Care' },
    { id: 'tools', name: 'Beauty Tools' },
  ],
  products: [
    {
      id: 'p1',
      name: 'Velvet Matte Lipstick',
      categoryId: 'lips',
      price: 1850,
      salePrice: null,
      description: 'Long-wear velvet matte finish — pick your shade.',
      image:
        'https://images.unsplash.com/photo-1586495777744-4413f21062fa?w=700&q=80',
      images: [
        'https://images.unsplash.com/photo-1586495777744-4413f21062fa?w=700&q=80',
        'https://images.unsplash.com/photo-1631214499012-6307b63ea4bc?w=700&q=80',
        'https://images.unsplash.com/photo-1591360236480-4ed5c2a9b7f0?w=700&q=80',
      ],
      featured: true,
      inStock: true,
      colors: [
        { id: 'c1', name: 'Rosewood', hex: '#9B4B5A' },
        { id: 'c2', name: 'Berry Kiss', hex: '#7A1F3D' },
        { id: 'c3', name: 'Nude Blush', hex: '#C98B7A' },
        { id: 'c4', name: 'Cherry Red', hex: '#B91C1C' },
      ],
    },
    {
      id: 'p2',
      name: 'Silk Glow Foundation',
      categoryId: 'face',
      price: 3200,
      salePrice: 2750,
      description: 'Lightweight, buildable coverage with a natural silk-glow finish.',
      image:
        'https://images.unsplash.com/photo-1631730486572-226d1f595b68?w=700&q=80',
      images: [
        'https://images.unsplash.com/photo-1631730486572-226d1f595b68?w=700&q=80',
        'https://images.unsplash.com/photo-1596462502278-27bfdc403348?w=700&q=80',
      ],
      featured: true,
      inStock: true,
      colors: [
        { id: 'c1', name: 'Ivory', hex: '#F5E6D3' },
        { id: 'c2', name: 'Beige', hex: '#E0C3A3' },
        { id: 'c3', name: 'Sand', hex: '#C9A07A' },
        { id: 'c4', name: 'Golden', hex: '#A87B52' },
        { id: 'c5', name: 'Deep', hex: '#6B4226' },
      ],
    },
    {
      id: 'p3',
      name: 'Precision Eye Liner',
      categoryId: 'eyes',
      price: 1450,
      salePrice: null,
      description: 'Smudge-proof precision liner for the perfect wing, every time.',
      image:
        'https://images.unsplash.com/photo-1583241800698-e8ab01830a07?w=700&q=80',
      featured: true,
      inStock: true,
      colors: [
        { id: 'c1', name: 'Jet Black', hex: '#111111' },
        { id: 'c2', name: 'Brown', hex: '#4A2C1A' },
      ],
    },
    {
      id: 'p4',
      name: 'Rose Quartz Face Roller',
      categoryId: 'tools',
      price: 2400,
      salePrice: null,
      description: 'Cooling rose quartz roller to de-puff and refresh your skin.',
      image:
        'https://images.unsplash.com/photo-1596462502278-27bfdc403348?w=700&q=80',
      featured: false,
      inStock: true,
      colors: [],
    },
    {
      id: 'p5',
      name: 'Hydra Dew Moisturizer',
      categoryId: 'skincare',
      price: 2900,
      salePrice: null,
      description: '72-hour hydration with hyaluronic acid and vitamin E.',
      image:
        'https://images.unsplash.com/photo-1570172619644-dfd03ed5d881?w=700&q=80',
      featured: true,
      inStock: true,
      colors: [],
    },
  ],
}

function getBlobStore() {
  return getStore({ name: 'thebeautyvault', consistency: 'strong' })
}

function isAuthorized(req) {
  const expected = process.env.ADMIN_PASSWORD || 'vault123'
  return req.headers.get('x-admin-password') === expected
}

export default async function handler(req) {
  const headers = {
    'content-type': 'application/json',
    'cache-control': 'no-store',
  }

  try {
    const store = getBlobStore()

    if (req.method === 'GET') {
      let data = await store.get(STORE_KEY, { type: 'json' })
      if (!data) {
        data = seedData
        await store.setJSON(STORE_KEY, data)
      }
      return new Response(JSON.stringify(data), { status: 200, headers })
    }

    if (req.method === 'POST') {
      if (!isAuthorized(req)) {
        return new Response(JSON.stringify({ error: 'Invalid password' }), {
          status: 401,
          headers,
        })
      }
      const body = await req.json()

      // Login check only — no write
      if (body && body.action === 'login') {
        return new Response(JSON.stringify({ ok: true }), { status: 200, headers })
      }

      if (!body || !Array.isArray(body.products) || !Array.isArray(body.categories) || !body.settings) {
        return new Response(JSON.stringify({ error: 'Invalid data shape' }), {
          status: 400,
          headers,
        })
      }

      await store.setJSON(STORE_KEY, {
        settings: body.settings,
        categories: body.categories,
        products: body.products,
      })
      return new Response(JSON.stringify({ ok: true }), { status: 200, headers })
    }

    return new Response(JSON.stringify({ error: 'Method not allowed' }), {
      status: 405,
      headers,
    })
  } catch (err) {
    return new Response(JSON.stringify({ error: err.message }), {
      status: 500,
      headers,
    })
  }
}
