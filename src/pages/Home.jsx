import { useEffect, useMemo, useState } from 'react'
import { supabase } from '../lib/supabaseClient'
import ProductCard from '../components/ProductCard'
import Loader from '../components/Loader'

export default function Home() {
  const [products, setProducts] = useState([])
  const [categories, setCategories] = useState([])
  const [activeCategory, setActiveCategory] = useState('all')
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    async function load() {
      setLoading(true)
      const [{ data: productData, error: productError }, { data: categoryData }] =
        await Promise.all([
          supabase
            .from('products')
            .select('*')
            .eq('is_active', true)
            .order('created_at', { ascending: false }),
          supabase.from('categories').select('*').order('name'),
        ])

      if (productError) setError(productError.message)
      setProducts(productData ?? [])
      setCategories(categoryData ?? [])
      setLoading(false)
    }
    load()
  }, [])

  const filtered = useMemo(() => {
    return products.filter((p) => {
      const matchesCategory = activeCategory === 'all' || p.category_id === activeCategory
      const matchesSearch = p.name.toLowerCase().includes(search.toLowerCase())
      return matchesCategory && matchesSearch
    })
  }, [products, activeCategory, search])

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <section className="mb-10 rounded-xl bg-brand-900 px-8 py-14 text-white">
        <p className="font-medium uppercase tracking-widest text-brass-400">New season</p>
        <h1 className="mt-3 max-w-lg font-display text-4xl font-semibold leading-tight sm:text-5xl">
          Everyday goods, built to outlast the everyday.
        </h1>
        <p className="mt-4 max-w-md text-brand-100">
          Honest materials, straightforward pricing, and a checkout that respects your time.
        </p>
      </section>

      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setActiveCategory('all')}
            className={`rounded-full px-4 py-1.5 text-sm font-medium transition ${
              activeCategory === 'all'
                ? 'bg-brand-500 text-white'
                : 'bg-brand-50 text-brand-700 hover:bg-brand-100'
            }`}
          >
            All
          </button>
          {categories.map((c) => (
            <button
              key={c.id}
              onClick={() => setActiveCategory(c.id)}
              className={`rounded-full px-4 py-1.5 text-sm font-medium transition ${
                activeCategory === c.id
                  ? 'bg-brand-500 text-white'
                  : 'bg-brand-50 text-brand-700 hover:bg-brand-100'
              }`}
            >
              {c.name}
            </button>
          ))}
        </div>

        <input
          type="text"
          placeholder="Search products…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="input sm:max-w-xs"
        />
      </div>

      {loading && <Loader label="Loading products…" />}
      {error && (
        <p className="rounded-md bg-red-50 p-4 text-sm text-red-700">
          Couldn't load products: {error}. Check your Supabase env vars and that the schema has been run.
        </p>
      )}

      {!loading && !error && filtered.length === 0 && (
        <p className="py-16 text-center text-brand-700">No products match your search.</p>
      )}

      <div className="grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-4">
        {filtered.map((p) => (
          <ProductCard key={p.id} product={p} />
        ))}
      </div>
    </div>
  )
}
