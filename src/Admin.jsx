import { useRef, useState } from 'react'
import { checkLogin, saveStore } from './api.js'

const AUTH_KEY = 'tbv-admin-pass'

function uid() {
  return Math.random().toString(36).slice(2, 9)
}

// Compress uploaded image to a small data URL so it stores well
function fileToDataUrl(file, maxSize = 800) {
  return new Promise((resolve, reject) => {
    const img = new Image()
    const reader = new FileReader()
    reader.onload = () => {
      img.onload = () => {
        const scale = Math.min(1, maxSize / Math.max(img.width, img.height))
        const canvas = document.createElement('canvas')
        canvas.width = Math.round(img.width * scale)
        canvas.height = Math.round(img.height * scale)
        canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height)
        resolve(canvas.toDataURL('image/jpeg', 0.82))
      }
      img.onerror = reject
      img.src = reader.result
    }
    reader.onerror = reject
    reader.readAsDataURL(file)
  })
}

const MAX_IMAGES = 5

function normalizeImages(p) {
  if (Array.isArray(p?.images) && p.images.length) {
    return p.images.filter(Boolean).slice(0, MAX_IMAGES)
  }
  if (p?.image) return [p.image]
  return []
}

const emptyProduct = {
  name: '',
  categoryId: '',
  price: '',
  salePrice: '',
  description: '',
  images: [],
  featured: false,
  inStock: true,
  colors: [],
}

export default function Admin({ store, setStore, demo, navigate }) {
  const [password, setPassword] = useState(sessionStorage.getItem(AUTH_KEY) || '')
  const [authed, setAuthed] = useState(!!sessionStorage.getItem(AUTH_KEY))
  const [loginError, setLoginError] = useState('')
  const [tab, setTab] = useState('products')
  const [draft, setDraft] = useState(null) // product being edited
  const [status, setStatus] = useState('')
  const fileRef = useRef(null)

  const doLogin = async (e) => {
    e.preventDefault()
    setLoginError('')
    const res = await checkLogin(password)
    if (res.ok) {
      sessionStorage.setItem(AUTH_KEY, password)
      setAuthed(true)
    } else {
      setLoginError('Wrong password. Try again.')
    }
  }

  const persist = async (next) => {
    setStore(next)
    setStatus('Saving…')
    const res = await saveStore(next, sessionStorage.getItem(AUTH_KEY))
    if (!res.ok) {
      setStatus('❌ ' + (res.error || 'Save failed'))
    } else {
      setStatus(res.demo ? 'Saved locally (demo mode — deploy to Netlify for live data)' : '✓ Saved')
      setTimeout(() => setStatus(''), 3000)
    }
  }

  if (!authed) {
    return (
      <div className="admin-login">
        <form onSubmit={doLogin} className="admin-login-card">
          <h1>
            <span className="logo-the">The</span> Beauty Vault
          </h1>
          <p>Admin Panel</p>
          <input
            type="password"
            placeholder="Admin password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoFocus
          />
          {loginError && <div className="form-error">{loginError}</div>}
          <button type="submit" className="btn-primary">
            Enter the vault
          </button>
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault()
              navigate('/')
            }}
          >
            ← Back to shop
          </a>
        </form>
      </div>
    )
  }

  // ---------- Product helpers ----------
  const startNew = () =>
    setDraft({
      ...emptyProduct,
      id: null,
      categoryId: store.categories[0]?.id || '',
      discountOn: false,
      discountPercent: '',
    })
  const startEdit = (p) => {
    const price = Number(p.price) || 0
    const sale = p.salePrice != null && p.salePrice !== '' ? Number(p.salePrice) : null
    const onDiscount = sale != null && sale < price
    const pct =
      onDiscount && price > 0 ? Math.round(((price - sale) / price) * 100) : ''
    setDraft({
      ...p,
      salePrice: onDiscount ? String(sale) : '',
      price: String(p.price),
      discountOn: onDiscount,
      discountPercent: pct === '' ? '' : String(pct),
      images: normalizeImages(p),
      colors: Array.isArray(p.colors) ? p.colors.map((c) => ({ ...c })) : [],
    })
  }

  const setPrice = (value) => {
    const next = { ...draft, price: value }
    const price = Number(value) || 0
    if (draft.discountOn && draft.discountPercent !== '') {
      const pct = Math.min(100, Math.max(0, Number(draft.discountPercent) || 0))
      next.salePrice = String(Math.round(price * (1 - pct / 100)))
    }
    setDraft(next)
  }

  const setDiscountPercent = (value) => {
    const price = Number(draft.price) || 0
    const pct = value === '' ? '' : Math.min(100, Math.max(0, Number(value) || 0))
    setDraft({
      ...draft,
      discountOn: true,
      discountPercent: value === '' ? '' : String(pct),
      salePrice:
        value === '' || price <= 0 ? '' : String(Math.round(price * (1 - Number(pct) / 100))),
    })
  }

  const setSalePrice = (value) => {
    const price = Number(draft.price) || 0
    const sale = value === '' ? null : Number(value)
    const pct =
      sale != null && price > 0 && sale < price
        ? Math.round(((price - sale) / price) * 100)
        : ''
    setDraft({
      ...draft,
      discountOn: value !== '',
      salePrice: value,
      discountPercent: pct === '' ? '' : String(pct),
    })
  }

  const saveDraft = async (e) => {
    e.preventDefault()
    const clean = {
      id: draft.id || uid(),
      name: draft.name.trim(),
      categoryId: draft.categoryId,
      price: Number(draft.price) || 0,
      salePrice:
        draft.discountOn && draft.salePrice !== '' && Number(draft.salePrice) < Number(draft.price)
          ? Number(draft.salePrice)
          : null,
      description: draft.description.trim(),
      images: (draft.images || []).filter(Boolean).slice(0, MAX_IMAGES),
      image: (draft.images || []).filter(Boolean)[0] || '',
      featured: !!draft.featured,
      inStock: !!draft.inStock,
      colors: (draft.colors || [])
        .filter((c) => c.name && c.name.trim())
        .map((c) => ({
          id: c.id || uid(),
          name: c.name.trim(),
          hex: c.hex || '#999999',
        })),
    }
    const products = draft.id
      ? store.products.map((p) => (p.id === draft.id ? clean : p))
      : [...store.products, clean]
    await persist({ ...store, products })
    setDraft(null)
  }

  const deleteProduct = async (id) => {
    if (!confirm('Delete this product?')) return
    await persist({ ...store, products: store.products.filter((p) => p.id !== id) })
  }

  // ---------- Category helpers ----------
  const addCategory = async (name) => {
    if (!name.trim()) return
    await persist({
      ...store,
      categories: [...store.categories, { id: uid(), name: name.trim() }],
    })
  }
  const renameCategory = async (id, name) => {
    await persist({
      ...store,
      categories: store.categories.map((c) => (c.id === id ? { ...c, name } : c)),
    })
  }
  const deleteCategory = async (id) => {
    const used = store.products.some((p) => p.categoryId === id)
    if (used) {
      alert('This category has products in it. Move or delete them first.')
      return
    }
    if (!confirm('Delete this category?')) return
    await persist({ ...store, categories: store.categories.filter((c) => c.id !== id) })
  }

  const catName = (id) => store.categories.find((c) => c.id === id)?.name || '—'

  return (
    <div className="admin">
      <header className="admin-header">
        <h1>
          <span className="logo-the">The</span> Beauty Vault — Admin
        </h1>
        <div className="admin-header-actions">
          {status && <span className="admin-status">{status}</span>}
          <button
            className="btn-ghost"
            onClick={() => {
              navigate('/')
            }}
          >
            View shop
          </button>
          <button
            className="btn-ghost"
            onClick={() => {
              sessionStorage.removeItem(AUTH_KEY)
              setAuthed(false)
            }}
          >
            Log out
          </button>
        </div>
      </header>

      {demo && (
        <div className="demo-banner">
          Demo mode — API not reachable. Changes save to this browser only. On Netlify this
          works live automatically.
        </div>
      )}

      <nav className="admin-tabs">
        {['products', 'categories', 'settings'].map((t) => (
          <button key={t} className={tab === t ? 'active' : ''} onClick={() => setTab(t)}>
            {t[0].toUpperCase() + t.slice(1)}
          </button>
        ))}
      </nav>

      {/* ---------- PRODUCTS ---------- */}
      {tab === 'products' && (
        <section className="admin-section">
          {!draft && (
            <button className="btn-primary" onClick={startNew}>
              + Add product
            </button>
          )}

          {draft && (
            <form className="admin-form" onSubmit={saveDraft}>
              <h2>{draft.id ? 'Edit product' : 'New product'}</h2>
              <label>
                Name *
                <input
                  required
                  value={draft.name}
                  onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                  placeholder="e.g. Velvet Matte Lipstick"
                />
              </label>
              <div className="form-row">
                <label>
                  Category *
                  <select
                    required
                    value={draft.categoryId}
                    onChange={(e) => setDraft({ ...draft, categoryId: e.target.value })}
                  >
                    {store.categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  Price (Rs.) *
                  <input
                    required
                    type="number"
                    min="0"
                    value={draft.price}
                    onChange={(e) => setPrice(e.target.value)}
                  />
                </label>
              </div>

              <div className="discount-box">
                <label className="check">
                  <input
                    type="checkbox"
                    checked={!!draft.discountOn}
                    onChange={(e) => {
                      if (!e.target.checked) {
                        setDraft({
                          ...draft,
                          discountOn: false,
                          discountPercent: '',
                          salePrice: '',
                        })
                      } else {
                        setDraft({ ...draft, discountOn: true })
                      }
                    }}
                  />
                  Discount / Sale
                </label>
                {draft.discountOn && (
                  <div className="form-row">
                    <label>
                      Discount %
                      <input
                        type="number"
                        min="1"
                        max="99"
                        placeholder="e.g. 20"
                        value={draft.discountPercent}
                        onChange={(e) => setDiscountPercent(e.target.value)}
                      />
                    </label>
                    <label>
                      Sale price (Rs.)
                      <input
                        type="number"
                        min="0"
                        placeholder="Final price"
                        value={draft.salePrice}
                        onChange={(e) => setSalePrice(e.target.value)}
                      />
                    </label>
                    {draft.price && draft.salePrice && Number(draft.salePrice) < Number(draft.price) && (
                      <p className="discount-preview">
                        Customer pays Rs. {Number(draft.salePrice).toLocaleString()}{' '}
                        <span>
                          (−{Math.round(
                            ((Number(draft.price) - Number(draft.salePrice)) /
                              Number(draft.price)) *
                              100
                          )}
                          %)
                        </span>
                      </p>
                    )}
                  </div>
                )}
              </div>
              <label>
                Description
                <textarea
                  rows={2}
                  value={draft.description}
                  onChange={(e) => setDraft({ ...draft, description: e.target.value })}
                />
              </label>
              <div className="images-editor">
                <div className="colors-editor-head">
                  <strong>Product images</strong>
                  <span className="hint">
                    {(draft.images || []).length}/{MAX_IMAGES} — first image is the main photo
                  </span>
                </div>
                <div className="form-row">
                  <input
                    type="url"
                    placeholder="Paste image URL and press Add"
                    id="img-url-input"
                    onKeyDown={async (e) => {
                      if (e.key !== 'Enter') return
                      e.preventDefault()
                      const url = e.target.value.trim()
                      if (!url) return
                      const images = draft.images || []
                      if (images.length >= MAX_IMAGES) {
                        alert(`Max ${MAX_IMAGES} images per product`)
                        return
                      }
                      setDraft({ ...draft, images: [...images, url] })
                      e.target.value = ''
                    }}
                  />
                  <button
                    type="button"
                    className="btn-ghost"
                    onClick={() => {
                      const input = document.getElementById('img-url-input')
                      const url = input?.value?.trim()
                      if (!url) return
                      const images = draft.images || []
                      if (images.length >= MAX_IMAGES) {
                        alert(`Max ${MAX_IMAGES} images per product`)
                        return
                      }
                      setDraft({ ...draft, images: [...images, url] })
                      input.value = ''
                    }}
                  >
                    Add URL
                  </button>
                  <button
                    type="button"
                    className="btn-ghost"
                    disabled={(draft.images || []).length >= MAX_IMAGES}
                    onClick={() => fileRef.current?.click()}
                  >
                    Upload
                  </button>
                  <input
                    ref={fileRef}
                    type="file"
                    accept="image/*"
                    multiple
                    hidden
                    onChange={async (e) => {
                      const files = [...(e.target.files || [])]
                      e.target.value = ''
                      if (!files.length) return
                      const images = [...(draft.images || [])]
                      const room = MAX_IMAGES - images.length
                      if (room <= 0) {
                        alert(`Max ${MAX_IMAGES} images per product`)
                        return
                      }
                      const picked = files.slice(0, room)
                      const urls = await Promise.all(picked.map((f) => fileToDataUrl(f)))
                      setDraft({ ...draft, images: [...images, ...urls] })
                    }}
                  />
                </div>
                {(draft.images || []).length > 0 && (
                  <div className="image-thumbs">
                    {draft.images.map((src, i) => (
                      <div className="image-thumb" key={i}>
                        <img src={src} alt="" />
                        {i === 0 && <span className="main-tag">Main</span>}
                        <div className="image-thumb-actions">
                          {i > 0 && (
                            <button
                              type="button"
                              title="Make main"
                              onClick={() => {
                                const images = [...draft.images]
                                const [item] = images.splice(i, 1)
                                images.unshift(item)
                                setDraft({ ...draft, images })
                              }}
                            >
                              ★
                            </button>
                          )}
                          <button
                            type="button"
                            title="Remove"
                            onClick={() =>
                              setDraft({
                                ...draft,
                                images: draft.images.filter((_, j) => j !== i),
                              })
                            }
                          >
                            ×
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
              <div className="form-row checks">
                <label className="check">
                  <input
                    type="checkbox"
                    checked={draft.featured}
                    onChange={(e) => setDraft({ ...draft, featured: e.target.checked })}
                  />
                  Featured (best seller)
                </label>
                <label className="check">
                  <input
                    type="checkbox"
                    checked={draft.inStock}
                    onChange={(e) => setDraft({ ...draft, inStock: e.target.checked })}
                  />
                  In stock
                </label>
              </div>

              <div className="colors-editor">
                <div className="colors-editor-head">
                  <strong>Color options</strong>
                  <span className="hint">Optional — leave empty if product has no shades</span>
                </div>
                {(draft.colors || []).map((c, i) => (
                  <div className="color-row" key={c.id || i}>
                    <input
                      type="color"
                      value={c.hex || '#999999'}
                      onChange={(e) => {
                        const colors = [...draft.colors]
                        colors[i] = { ...colors[i], hex: e.target.value }
                        setDraft({ ...draft, colors })
                      }}
                      title="Shade"
                    />
                    <input
                      type="text"
                      value={c.name}
                      placeholder="Shade name (e.g. Rosewood)"
                      onChange={(e) => {
                        const colors = [...draft.colors]
                        colors[i] = { ...colors[i], name: e.target.value }
                        setDraft({ ...draft, colors })
                      }}
                      required
                    />
                    <button
                      type="button"
                      className="btn-danger"
                      onClick={() =>
                        setDraft({
                          ...draft,
                          colors: draft.colors.filter((_, j) => j !== i),
                        })
                      }
                    >
                      Remove
                    </button>
                  </div>
                ))}
                <button
                  type="button"
                  className="btn-ghost"
                  onClick={() =>
                    setDraft({
                      ...draft,
                      colors: [
                        ...(draft.colors || []),
                        { id: uid(), name: '', hex: '#c4567a' },
                      ],
                    })
                  }
                >
                  + Add color
                </button>
              </div>

              <div className="form-row">
                <button type="submit" className="btn-primary">
                  Save product
                </button>
                <button type="button" className="btn-ghost" onClick={() => setDraft(null)}>
                  Cancel
                </button>
              </div>
            </form>
          )}

          <div className="admin-list">
            {store.products.map((p) => (
              <div className="admin-row" key={p.id}>
                <img src={normalizeImages(p)[0] || ''} alt="" />
                <div className="admin-row-info">
                  <strong>{p.name}</strong>
                  <span>
                    {catName(p.categoryId)} · Rs. {p.price.toLocaleString()}
                    {p.salePrice && p.salePrice < p.price
                      ? ` → Rs. ${p.salePrice.toLocaleString()} (−${Math.round(((p.price - p.salePrice) / p.price) * 100)}%)`
                      : ''}
                    {p.featured ? ' · ★ featured' : ''}
                    {!p.inStock ? ' · out of stock' : ''}
                    {p.colors?.length ? ` · ${p.colors.length} colors` : ''}
                  </span>
                </div>
                <button className="btn-ghost" onClick={() => startEdit(p)}>
                  Edit
                </button>
                <button className="btn-danger" onClick={() => deleteProduct(p.id)}>
                  Delete
                </button>
              </div>
            ))}
            {store.products.length === 0 && (
              <p className="empty-note">No products yet. Add your first one!</p>
            )}
          </div>
        </section>
      )}

      {/* ---------- CATEGORIES ---------- */}
      {tab === 'categories' && (
        <section className="admin-section">
          <form
            className="admin-form inline"
            onSubmit={async (e) => {
              e.preventDefault()
              const input = e.target.elements.catname
              await addCategory(input.value)
              input.value = ''
            }}
          >
            <input name="catname" placeholder="New category name" required />
            <button className="btn-primary" type="submit">
              + Add category
            </button>
          </form>
          <div className="admin-list">
            {store.categories.map((c) => (
              <div className="admin-row" key={c.id}>
                <div className="admin-row-info">
                  <input
                    className="cat-rename"
                    defaultValue={c.name}
                    onBlur={(e) => {
                      if (e.target.value.trim() && e.target.value !== c.name)
                        renameCategory(c.id, e.target.value.trim())
                    }}
                  />
                  <span>
                    {store.products.filter((p) => p.categoryId === c.id).length} products
                  </span>
                </div>
                <button className="btn-danger" onClick={() => deleteCategory(c.id)}>
                  Delete
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* ---------- SETTINGS ---------- */}
      {tab === 'settings' && (
        <section className="admin-section">
          <form
            className="admin-form"
            onSubmit={async (e) => {
              e.preventDefault()
              const f = e.target.elements
              await persist({
                ...store,
                settings: {
                  ...store.settings,
                  whatsapp: f.whatsapp.value.replace(/[^0-9]/g, ''),
                  announcement: f.announcement.value,
                  heroTitle: f.heroTitle.value,
                  heroSubtitle: f.heroSubtitle.value,
                },
              })
            }}
          >
            <h2>Store settings</h2>
            <label>
              WhatsApp number (with country code, digits only) *
              <input
                name="whatsapp"
                required
                defaultValue={store.settings.whatsapp}
                placeholder="923128681028"
              />
            </label>
            <label>
              Announcement bar text
              <input name="announcement" defaultValue={store.settings.announcement} />
            </label>
            <label>
              Hero title
              <input name="heroTitle" defaultValue={store.settings.heroTitle} />
            </label>
            <label>
              Hero subtitle
              <textarea name="heroSubtitle" rows={2} defaultValue={store.settings.heroSubtitle} />
            </label>
            <button className="btn-primary" type="submit">
              Save settings
            </button>
          </form>
        </section>
      )}
    </div>
  )
}
