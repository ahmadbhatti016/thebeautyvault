import { useEffect, useMemo, useState } from 'react'
import { buildWhatsAppLink, formatPrice } from './api.js'

const CART_KEY = 'tbv-cart'

function WhatsAppIcon({ size = 22 }) {
  return (
    <svg viewBox="0 0 32 32" width={size} height={size} fill="currentColor" aria-hidden="true">
      <path d="M16.004 3.2c-7.06 0-12.8 5.74-12.8 12.8 0 2.26.59 4.46 1.71 6.4L3.2 28.8l6.59-1.67a12.74 12.74 0 0 0 6.21 1.6h.01c7.06 0 12.8-5.74 12.8-12.8s-5.74-12.73-12.8-12.73zm0 23.39h-.01a10.6 10.6 0 0 1-5.4-1.48l-.39-.23-3.91.99 1.04-3.81-.25-.39a10.55 10.55 0 0 1-1.63-5.67c0-5.86 4.77-10.63 10.64-10.63 2.84 0 5.51 1.11 7.52 3.12a10.57 10.57 0 0 1 3.11 7.52c0 5.87-4.77 10.58-10.72 10.58zm5.83-7.95c-.32-.16-1.89-.93-2.18-1.04-.29-.11-.5-.16-.72.16-.21.32-.82 1.04-1.01 1.25-.18.21-.37.24-.69.08-.32-.16-1.35-.5-2.57-1.59-.95-.85-1.59-1.89-1.78-2.21-.19-.32-.02-.49.14-.65.14-.14.32-.37.48-.56.16-.19.21-.32.32-.53.11-.21.05-.4-.03-.56-.08-.16-.72-1.73-.98-2.37-.26-.62-.52-.54-.72-.55h-.61c-.21 0-.56.08-.85.4-.29.32-1.12 1.09-1.12 2.66s1.15 3.09 1.31 3.3c.16.21 2.26 3.45 5.47 4.84.76.33 1.36.53 1.83.67.77.25 1.47.21 2.02.13.62-.09 1.89-.77 2.16-1.52.27-.75.27-1.39.19-1.52-.08-.13-.29-.21-.61-.37z" />
    </svg>
  )
}

function cartKey(id, colorId) {
  return `${id}__${colorId || 'default'}`
}

function productImages(p) {
  if (Array.isArray(p?.images) && p.images.length) return p.images.filter(Boolean).slice(0, 5)
  return p?.image ? [p.image] : []
}

export default function Storefront({ store, navigate }) {
  const { settings, categories, products } = store
  const [activeCat, setActiveCat] = useState('all')
  const [cart, setCart] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(CART_KEY)) || []
    } catch {
      return []
    }
  })
  const [cartOpen, setCartOpen] = useState(false)
  const [toast, setToast] = useState('')

  useEffect(() => {
    localStorage.setItem(CART_KEY, JSON.stringify(cart))
  }, [cart])

  useEffect(() => {
    if (!toast) return
    const t = setTimeout(() => setToast(''), 2200)
    return () => clearTimeout(t)
  }, [toast])

  const catName = (id) => categories.find((c) => c.id === id)?.name || ''
  const priceOf = (p) => (p.salePrice ? p.salePrice : p.price)

  const visibleProducts = useMemo(
    () => (activeCat === 'all' ? products : products.filter((p) => p.categoryId === activeCat)),
    [products, activeCat]
  )
  const featured = products.filter((p) => p.featured)

  const cartItems = cart
    .map((ci) => ({ ...ci, product: products.find((p) => p.id === ci.id) }))
    .filter((ci) => ci.product)
  const cartCount = cartItems.reduce((n, ci) => n + ci.qty, 0)
  const cartTotal = cartItems.reduce((n, ci) => n + priceOf(ci.product) * ci.qty, 0)

  const addToCart = (p, { color, qty }) => {
    const colorId = color?.id || null
    const colorName = color?.name || null
    const key = cartKey(p.id, colorId)
    const amount = Math.max(1, Number(qty) || 1)
    setCart((prev) => {
      const found = prev.find((ci) => cartKey(ci.id, ci.colorId) === key)
      if (found) {
        return prev.map((ci) =>
          cartKey(ci.id, ci.colorId) === key ? { ...ci, qty: ci.qty + amount } : ci
        )
      }
      return [...prev, { id: p.id, qty: amount, colorId, colorName }]
    })
    const shade = colorName ? ` (${colorName})` : ''
    setToast(`${p.name}${shade} ×${amount} added ✦`)
  }

  const changeQty = (key, delta) => {
    setCart((prev) =>
      prev
        .map((ci) =>
          cartKey(ci.id, ci.colorId) === key ? { ...ci, qty: ci.qty + delta } : ci
        )
        .filter((ci) => ci.qty > 0)
    )
  }

  const orderMessage = () => {
    const lines = cartItems.map((ci, i) => {
      const shade = ci.colorName ? ` — ${ci.colorName}` : ''
      return `${i + 1}. ${ci.product.name}${shade} x${ci.qty} — ${formatPrice(settings.currency, priceOf(ci.product) * ci.qty)}`
    })
    return [
      `✨ New Order — The Beauty Vault ✨`,
      '',
      ...lines,
      '',
      `Total: ${formatPrice(settings.currency, cartTotal)}`,
      '',
      `Name:`,
      `Address:`,
      `Phone:`,
    ].join('\n')
  }

  return (
    <div className="shop">
      {settings.announcement && <div className="announce">{settings.announcement}</div>}

      <header className="header">
        <div className="logo" onClick={() => navigate('/')}>
          <span className="logo-the">The</span> Beauty Vault
        </div>
        <nav className="nav">
          <a href="#shop">Shop</a>
          <a href="#featured">Best Sellers</a>
          <a href="#story">Our Story</a>
        </nav>
        <button className="bag-btn" onClick={() => setCartOpen(true)}>
          Bag <span className="bag-count">{cartCount}</span>
        </button>
      </header>

      <section className="hero">
        <div className="hero-blob hero-blob-1" />
        <div className="hero-blob hero-blob-2" />
        <div className="hero-blob hero-blob-3" />
        <p className="hero-eyebrow">Beauty, on your terms</p>
        <h1 className="hero-title">
          {settings.heroTitle?.split(' ').slice(0, -1).join(' ')}{' '}
          <em>{settings.heroTitle?.split(' ').slice(-1)}</em>
        </h1>
        <p className="hero-sub">{settings.heroSubtitle}</p>
        <a className="btn-primary" href="#shop">
          Discover the collection →
        </a>
      </section>

      <div className="ribbon">
        <div className="ribbon-track">
          {[...categories, ...categories, ...categories].map((c, i) => (
            <span key={i}>✦ {c.name}</span>
          ))}
        </div>
      </div>

      {featured.length > 0 && (
        <section className="section" id="featured">
          <p className="section-eyebrow">Loved the most</p>
          <h2 className="section-title">Best sellers</h2>
          <div className="grid">
            {featured.map((p) => (
              <ProductCard
                key={p.id}
                p={p}
                settings={settings}
                catName={catName}
                addToCart={addToCart}
              />
            ))}
          </div>
        </section>
      )}

      <section className="section" id="shop">
        <p className="section-eyebrow">Find your thing</p>
        <h2 className="section-title">Shop by category</h2>
        <div className="cat-chips">
          <button
            className={activeCat === 'all' ? 'chip active' : 'chip'}
            onClick={() => setActiveCat('all')}
          >
            All
          </button>
          {categories.map((c) => (
            <button
              key={c.id}
              className={activeCat === c.id ? 'chip active' : 'chip'}
              onClick={() => setActiveCat(c.id)}
            >
              {c.name}
            </button>
          ))}
        </div>
        {visibleProducts.length === 0 ? (
          <p className="empty-note">No products in this category yet — check back soon ✦</p>
        ) : (
          <div className="grid">
            {visibleProducts.map((p) => (
              <ProductCard
                key={p.id}
                p={p}
                settings={settings}
                catName={catName}
                addToCart={addToCart}
              />
            ))}
          </div>
        )}
      </section>

      <section className="story" id="story">
        <h2 className="section-title">Beauty should feel like you.</h2>
        <p>
          The Beauty Vault began with a simple idea — that everyone deserves premium,
          thoughtful cosmetics without the fuss. Every product in our vault is chosen
          with care, so you can play, express yourself, and find your own kind of beautiful.
        </p>
        <div className="values">
          <div>
            <h3>Made with care</h3>
            <p>Thoughtful formulas, chosen with you in mind.</p>
          </div>
          <div>
            <h3>Order in seconds</h3>
            <p>No checkout forms — just a WhatsApp message away.</p>
          </div>
          <div>
            <h3>For every you</h3>
            <p>Wear it your way. Always.</p>
          </div>
        </div>
      </section>

      <footer className="footer">
        <div className="logo footer-logo">
          <span className="logo-the">The</span> Beauty Vault
        </div>
        <p>Unlock the beauty. Find a little more you.</p>
        <a
          className="footer-wa"
          href={buildWhatsAppLink(settings.whatsapp, 'Hi! I have a question about The Beauty Vault ✨')}
          target="_blank"
          rel="noreferrer"
        >
          <WhatsAppIcon size={18} /> WhatsApp us
        </a>
        <p className="footer-fine">
          © {new Date().getFullYear()} The Beauty Vault ·{' '}
          <a href="/admin" onClick={(e) => { e.preventDefault(); navigate('/admin') }}>
            Admin
          </a>
        </p>
      </footer>

      <a
        className="wa-float"
        href={
          cartCount > 0
            ? buildWhatsAppLink(settings.whatsapp, orderMessage())
            : buildWhatsAppLink(settings.whatsapp, 'Hi! I want to place an order ✨')
        }
        target="_blank"
        rel="noreferrer"
        aria-label="Order on WhatsApp"
      >
        <WhatsAppIcon size={28} />
      </a>

      {toast && <div className="toast">{toast}</div>}

      {cartOpen && (
        <div className="drawer-backdrop" onClick={() => setCartOpen(false)}>
          <aside className="drawer" onClick={(e) => e.stopPropagation()}>
            <div className="drawer-head">
              <h2>Your bag</h2>
              <button className="drawer-close" onClick={() => setCartOpen(false)}>
                ×
              </button>
            </div>
            {cartItems.length === 0 ? (
              <p className="empty-note">Your bag is empty.</p>
            ) : (
              <div className="drawer-items">
                {cartItems.map((ci) => {
                  const key = cartKey(ci.id, ci.colorId)
                  return (
                    <div className="drawer-item" key={key}>
                      <img src={productImages(ci.product)[0] || ''} alt={ci.product.name} />
                      <div className="drawer-item-info">
                        <strong>{ci.product.name}</strong>
                        {ci.colorName && (
                          <span className="cart-shade">Shade: {ci.colorName}</span>
                        )}
                        <span>{formatPrice(settings.currency, priceOf(ci.product))}</span>
                        <div className="qty">
                          <button onClick={() => changeQty(key, -1)}>−</button>
                          <span>{ci.qty}</span>
                          <button onClick={() => changeQty(key, 1)}>+</button>
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
            <div className="drawer-foot">
              <div className="drawer-total">
                <span>Subtotal</span>
                <strong>{formatPrice(settings.currency, cartTotal)}</strong>
              </div>
              <p className="drawer-note">
                WhatsApp opens with your order written out. Press send there to place it.
              </p>
              <a
                className={cartItems.length === 0 ? 'btn-wa disabled' : 'btn-wa'}
                href={buildWhatsAppLink(settings.whatsapp, orderMessage())}
                target="_blank"
                rel="noreferrer"
                onClick={(e) => cartItems.length === 0 && e.preventDefault()}
              >
                <WhatsAppIcon size={20} /> Place order on WhatsApp
              </a>
            </div>
          </aside>
        </div>
      )}
    </div>
  )
}

function ProductCard({ p, settings, catName, addToCart }) {
  const onSale = p.salePrice && p.salePrice < p.price
  const discountPct = onSale
    ? Math.round(((p.price - p.salePrice) / p.price) * 100)
    : 0
  const imgs = productImages(p)
  const colors = Array.isArray(p.colors) ? p.colors : []
  const hasColors = colors.length > 0
  const [imgIndex, setImgIndex] = useState(0)
  const [colorId, setColorId] = useState(hasColors ? colors[0].id : null)
  const [qty, setQty] = useState(1)

  const selected = colors.find((c) => c.id === colorId) || colors[0] || null
  const activeImg = imgs[Math.min(imgIndex, Math.max(imgs.length - 1, 0))] || ''

  const orderLink = () => {
    const shade = selected ? `\nShade: ${selected.name}` : ''
    return buildWhatsAppLink(
      settings.whatsapp,
      `✨ Hi! I'd like to order from The Beauty Vault:\n\n${p.name}${shade}\nQty: ${qty} — ${formatPrice(settings.currency, (onSale ? p.salePrice : p.price) * qty)}\n\nName:\nAddress:\nPhone:`
    )
  }

  const handleAdd = () => {
    if (hasColors && !selected) return
    addToCart(p, { color: selected, qty })
    setQty(1)
  }

  return (
    <article className={p.inStock ? 'card' : 'card out'}>
      <div className="card-img">
        {activeImg ? (
          <img src={activeImg} alt={p.name} loading="lazy" />
        ) : (
          <div className="img-placeholder" />
        )}
        {onSale && <span className="badge-sale">−{discountPct}%</span>}
        {!p.inStock && <span className="badge-out">Out of stock</span>}
        {imgs.length > 1 && (
          <div className="img-dots">
            {imgs.map((_, i) => (
              <button
                key={i}
                type="button"
                className={i === imgIndex ? 'dot active' : 'dot'}
                aria-label={`Image ${i + 1}`}
                onClick={() => setImgIndex(i)}
              />
            ))}
          </div>
        )}
      </div>
      {imgs.length > 1 && (
        <div className="card-thumbs">
          {imgs.map((src, i) => (
            <button
              key={i}
              type="button"
              className={i === imgIndex ? 'card-thumb active' : 'card-thumb'}
              onClick={() => setImgIndex(i)}
            >
              <img src={src} alt="" />
            </button>
          ))}
        </div>
      )}
      <div className="card-body">
        <span className="card-cat">{catName(p.categoryId)}</span>
        <h3>{p.name}</h3>
        {p.description && <p className="card-desc">{p.description}</p>}
        <div className="card-price">
          {onSale && <s>{formatPrice(settings.currency, p.price)}</s>}
          <strong>{formatPrice(settings.currency, onSale ? p.salePrice : p.price)}</strong>
          {onSale && <span className="save-tag">Save {discountPct}%</span>}
        </div>

        {hasColors && (
          <div className="shade-picker">
            <span className="shade-label">
              Shade: <em>{selected?.name}</em>
            </span>
            <div className="swatches">
              {colors.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  className={c.id === selected?.id ? 'swatch active' : 'swatch'}
                  style={{ background: c.hex }}
                  title={c.name}
                  aria-label={c.name}
                  onClick={() => setColorId(c.id)}
                />
              ))}
            </div>
          </div>
        )}

        <div className="card-qty">
          <span>Qty</span>
          <div className="qty">
            <button
              type="button"
              disabled={!p.inStock || qty <= 1}
              onClick={() => setQty((q) => Math.max(1, q - 1))}
            >
              −
            </button>
            <span>{qty}</span>
            <button
              type="button"
              disabled={!p.inStock}
              onClick={() => setQty((q) => q + 1)}
            >
              +
            </button>
          </div>
        </div>

        <div className="card-actions">
          <button className="btn-add" disabled={!p.inStock} onClick={handleAdd}>
            Add to bag
          </button>
          <a
            className={p.inStock ? 'btn-wa-sm' : 'btn-wa-sm disabled'}
            href={orderLink()}
            target="_blank"
            rel="noreferrer"
            onClick={(e) => !p.inStock && e.preventDefault()}
            title="Order on WhatsApp"
          >
            <WhatsAppIcon size={18} />
          </a>
        </div>
      </div>
    </article>
  )
}
