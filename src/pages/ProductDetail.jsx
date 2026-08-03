import { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import toast from 'react-hot-toast'
import { supabase } from '../lib/supabaseClient'
import { useCart } from '../context/CartContext'
import Loader from '../components/Loader'

export default function ProductDetail() {
  const { slug } = useParams()
  const { addItem } = useCart()
  const [product, setProduct] = useState(null)
  const [quantity, setQuantity] = useState(1)
  const [loading, setLoading] = useState(true)
  const [notFound, setNotFound] = useState(false)

  useEffect(() => {
    async function load() {
      setLoading(true)
      const { data, error } = await supabase
        .from('products')
        .select('*')
        .eq('slug', slug)
        .single()

      if (error || !data) setNotFound(true)
      else setProduct(data)
      setLoading(false)
    }
    load()
  }, [slug])

  if (loading) return <Loader label="Loading product…" />

  if (notFound) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-24 text-center">
        <p className="text-lg text-brand-900">We couldn't find that product.</p>
        <Link to="/" className="btn-primary mt-6 inline-flex">Back to shop</Link>
      </div>
    )
  }

  const outOfStock = product.stock <= 0

  function handleAddToCart() {
    addItem(product, quantity)
    toast.success(`Added ${quantity} × ${product.name} to cart`)
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <div className="grid gap-10 sm:grid-cols-2">
        <div className="aspect-square overflow-hidden rounded-xl bg-brand-50">
          <img src={product.image_url} alt={product.name} className="h-full w-full object-cover" />
        </div>

        <div>
          <h1 className="font-display text-3xl font-semibold text-brand-900">{product.name}</h1>
          <p className="mt-2 text-2xl font-semibold text-brand-700">${product.price.toFixed(2)}</p>
          <p className="mt-4 leading-relaxed text-brand-700">{product.description}</p>

          <p className="mt-4 text-sm text-brand-600">
            {outOfStock ? 'Currently out of stock' : `${product.stock} in stock`}
          </p>

          {!outOfStock && (
            <div className="mt-6 flex items-center gap-4">
              <div className="flex items-center rounded-md border border-brand-100">
                <button
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className="px-3 py-2 text-lg text-brand-700"
                >
                  −
                </button>
                <span className="w-10 text-center">{quantity}</span>
                <button
                  onClick={() => setQuantity((q) => Math.min(product.stock, q + 1))}
                  className="px-3 py-2 text-lg text-brand-700"
                >
                  +
                </button>
              </div>
              <button onClick={handleAddToCart} className="btn-primary flex-1">
                Add to cart
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
