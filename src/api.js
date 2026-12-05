// Data layer: talks to the Netlify Function (backed by Netlify Blobs).
// Falls back to localStorage demo mode when the API is unreachable
// (e.g. running `vite dev` without `netlify dev`).

const LOCAL_KEY = 'tbv-demo-store'

export const fallbackSeed = {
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
  products: [],
}

export async function fetchStore() {
  try {
    const res = await fetch('/api/store', { cache: 'no-store' })
    if (!res.ok) throw new Error('API error ' + res.status)
    const data = await res.json()
    // Keep demo localStorage in sync so a later offline fallback isn't stale
    localStorage.removeItem(LOCAL_KEY)
    return { data, demo: false }
  } catch {
    const local = localStorage.getItem(LOCAL_KEY)
    if (local) {
      try {
        const parsed = JSON.parse(local)
        // Ensure WhatsApp always matches the latest default if still on placeholder
        if (!parsed.settings) parsed.settings = { ...fallbackSeed.settings }
        if (
          !parsed.settings.whatsapp ||
          parsed.settings.whatsapp === '923001234567'
        ) {
          parsed.settings.whatsapp = fallbackSeed.settings.whatsapp
          localStorage.setItem(LOCAL_KEY, JSON.stringify(parsed))
        }
        return { data: parsed, demo: true }
      } catch {
        /* fall through */
      }
    }
    return { data: fallbackSeed, demo: true }
  }
}

export async function saveStore(data, password) {
  const res = await fetch('/api/store', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'x-admin-password': password,
    },
    body: JSON.stringify(data),
  }).catch(() => null)

  if (res && res.ok) return { ok: true, demo: false }
  if (res && res.status === 401) return { ok: false, error: 'Wrong password' }

  // Demo fallback
  localStorage.setItem(LOCAL_KEY, JSON.stringify(data))
  return { ok: true, demo: true }
}

export async function checkLogin(password) {
  const res = await fetch('/api/store', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'x-admin-password': password,
    },
    body: JSON.stringify({ action: 'login' }),
  }).catch(() => null)

  if (!res) return { ok: true, demo: true } // offline demo mode: allow
  return { ok: res.ok, demo: false }
}

export function formatPrice(currency, value) {
  return `${currency} ${Number(value || 0).toLocaleString('en-PK')}`
}

export function buildWhatsAppLink(number, text) {
  const clean = String(number || '').replace(/[^0-9]/g, '')
  return `https://wa.me/${clean}?text=${encodeURIComponent(text)}`
}
