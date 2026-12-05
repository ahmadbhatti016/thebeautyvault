import { useEffect, useState } from 'react'
import { fetchStore } from './api.js'
import Storefront from './Storefront.jsx'
import Admin from './Admin.jsx'

export default function App() {
  const [path, setPath] = useState(window.location.pathname)
  const [store, setStore] = useState(null)
  const [demo, setDemo] = useState(false)

  const loadStore = () => {
    fetchStore().then(({ data, demo }) => {
      setStore(data)
      setDemo(demo)
    })
  }

  useEffect(() => {
    loadStore()
    const onPop = () => setPath(window.location.pathname)
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [])

  // Re-fetch whenever we leave admin so WhatsApp number / products stay fresh
  useEffect(() => {
    if (!path.startsWith('/admin')) loadStore()
  }, [path])

  const navigate = (to) => {
    window.history.pushState({}, '', to)
    setPath(to)
    window.scrollTo(0, 0)
  }

  if (!store) {
    return (
      <div className="loading-screen">
        <div className="loading-mark">The Beauty Vault</div>
        <div className="loading-dot" />
      </div>
    )
  }

  if (path.startsWith('/admin')) {
    return <Admin store={store} setStore={setStore} demo={demo} navigate={navigate} />
  }

  return <Storefront store={store} navigate={navigate} />
}
