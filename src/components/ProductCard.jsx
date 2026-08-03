import { Link } from 'react-router-dom'

export default function ProductCard({ product }) {
  const outOfStock = product.stock <= 0

  return (
    <Link to={`/product/${product.slug}`} className="card group overflow-hidden transition-shadow hover:shadow-md">
      <div className="relative aspect-square overflow-hidden bg-brand-50">
        <img
          src={product.image_url}
          alt={product.name}
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
          loading="lazy"
        />
        {outOfStock && (
          <span className="absolute left-2 top-2 rounded bg-ink/80 px-2 py-1 text-[11px] font-medium text-white">
            Out of stock
          </span>
        )}
      </div>
      <div className="p-4">
        <h3 className="font-display text-base font-medium text-brand-900">{product.name}</h3>
        <p className="mt-1 text-sm font-semibold text-brand-700">${product.price.toFixed(2)}</p>
      </div>
    </Link>
  )
}
