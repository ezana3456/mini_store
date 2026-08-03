import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import toast from 'react-hot-toast'
import { supabase } from '../../lib/supabaseClient'
import Loader from '../../components/Loader'

const emptyForm = {
  name: '',
  slug: '',
  description: '',
  price: '',
  image_url: '',
  category_id: '',
  stock: '',
  is_active: true,
}

function slugify(text) {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '')
    .replace(/\s+/g, '-')
}

export default function AdminProductForm() {
  const { id } = useParams()
  const isEditing = Boolean(id)
  const navigate = useNavigate()

  const [form, setForm] = useState(emptyForm)
  const [categories, setCategories] = useState([])
  const [loading, setLoading] = useState(isEditing)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    async function load() {
      const { data: categoryData } = await supabase.from('categories').select('*').order('name')
      setCategories(categoryData ?? [])

      if (isEditing) {
        const { data, error } = await supabase.from('products').select('*').eq('id', id).single()
        if (error) {
          toast.error('Could not load product')
          navigate('/admin/products')
          return
        }
        setForm({ ...data, price: String(data.price), stock: String(data.stock) })
        setLoading(false)
      }
    }
    load()
  }, [id, isEditing, navigate])

  function handleChange(e) {
    const { name, value, type, checked } = e.target
    setForm((f) => {
      const next = { ...f, [name]: type === 'checkbox' ? checked : value }
      if (name === 'name' && !isEditing) next.slug = slugify(value)
      return next
    })
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setSaving(true)

    const payload = {
      name: form.name,
      slug: form.slug || slugify(form.name),
      description: form.description,
      price: Number(form.price),
      image_url: form.image_url,
      category_id: form.category_id || null,
      stock: Number(form.stock),
      is_active: form.is_active,
    }

    const { error } = isEditing
      ? await supabase.from('products').update(payload).eq('id', id)
      : await supabase.from('products').insert(payload)

    setSaving(false)

    if (error) {
      toast.error(error.message)
      return
    }

    toast.success(isEditing ? 'Product updated' : 'Product created')
    navigate('/admin/products')
  }

  if (loading) return <Loader label="Loading product…" />

  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <h1 className="font-display text-3xl font-semibold text-brand-900">
        {isEditing ? 'Edit product' : 'Add product'}
      </h1>

      <form onSubmit={handleSubmit} className="mt-8 space-y-5">
        <div>
          <label className="mb-1 block text-sm font-medium text-brand-800">Name</label>
          <input name="name" required value={form.name} onChange={handleChange} className="input" />
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium text-brand-800">Slug (URL)</label>
          <input name="slug" required value={form.slug} onChange={handleChange} className="input" />
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium text-brand-800">Description</label>
          <textarea
            name="description"
            rows={3}
            value={form.description}
            onChange={handleChange}
            className="input"
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="mb-1 block text-sm font-medium text-brand-800">Price (USD)</label>
            <input
              type="number"
              step="0.01"
              min="0"
              name="price"
              required
              value={form.price}
              onChange={handleChange}
              className="input"
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-brand-800">Stock</label>
            <input
              type="number"
              min="0"
              name="stock"
              required
              value={form.stock}
              onChange={handleChange}
              className="input"
            />
          </div>
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium text-brand-800">Image URL</label>
          <input name="image_url" value={form.image_url} onChange={handleChange} className="input" />
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium text-brand-800">Category</label>
          <select name="category_id" value={form.category_id ?? ''} onChange={handleChange} className="input">
            <option value="">No category</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
        </div>

        <label className="flex items-center gap-2 text-sm text-brand-800">
          <input type="checkbox" name="is_active" checked={form.is_active} onChange={handleChange} />
          Visible in store
        </label>

        <div className="flex gap-3 pt-2">
          <button type="submit" disabled={saving} className="btn-primary">
            {saving ? 'Saving…' : isEditing ? 'Save changes' : 'Create product'}
          </button>
          <button type="button" onClick={() => navigate('/admin/products')} className="btn-outline">
            Cancel
          </button>
        </div>
      </form>
    </div>
  )
}
