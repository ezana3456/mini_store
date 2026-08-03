import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import { supabase } from '../lib/supabaseClient'
import { useCart } from '../context/CartContext'
import { useAuth } from '../context/AuthContext'

const initialForm = {
  name: '',
  address: '',
  city: '',
  postalCode: '',
  phone: '',
}

export default function Checkout() {
  const { items, subtotal, clearCart } = useCart()
  const { user, profile } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState({ ...initialForm, name: profile?.full_name ?? '' })
  const [placing, setPlacing] = useState(false)

  if (items.length === 0) {
    navigate('/cart')
    return null
  }

  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value })
  }

  async function handlePlaceOrder(e) {
    e.preventDefault()
    setPlacing(true)

    try {
      const { data: order, error: orderError } = await supabase
        .from('orders')
        .insert({
          user_id: user.id,
          status: 'pending',
          total: subtotal,
          shipping_name: form.name,
          shipping_address: form.address,
          shipping_city: form.city,
          shipping_postal_code: form.postalCode,
          shipping_phone: form.phone,
        })
        .select()
        .single()

      if (orderError) throw orderError

      const orderItems = items.map((item) => ({
        order_id: order.id,
        product_id: item.id,
        product_name: item.name,
        quantity: item.quantity,
        price: item.price,
      }))

      const { error: itemsError } = await supabase.from('order_items').insert(orderItems)
      if (itemsError) throw itemsError

      clearCart()
      navigate(`/order-success/${order.id}`)
    } catch (err) {
      toast.error(err.message || 'Could not place order')
    } finally {
      setPlacing(false)
    }
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <h1 className="font-display text-3xl font-semibold text-brand-900">Checkout</h1>
      <p className="mt-1 text-sm text-brand-600">
        This is a simulated checkout — no real payment will be charged.
      </p>

      <form onSubmit={handlePlaceOrder} className="mt-8 grid gap-6 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label className="mb-1 block text-sm font-medium text-brand-800">Full name</label>
          <input name="name" required value={form.name} onChange={handleChange} className="input" />
        </div>
        <div className="sm:col-span-2">
          <label className="mb-1 block text-sm font-medium text-brand-800">Address</label>
          <input name="address" required value={form.address} onChange={handleChange} className="input" />
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium text-brand-800">City</label>
          <input name="city" required value={form.city} onChange={handleChange} className="input" />
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium text-brand-800">Postal code</label>
          <input name="postalCode" required value={form.postalCode} onChange={handleChange} className="input" />
        </div>
        <div className="sm:col-span-2">
          <label className="mb-1 block text-sm font-medium text-brand-800">Phone</label>
          <input name="phone" required value={form.phone} onChange={handleChange} className="input" />
        </div>

        <div className="sm:col-span-2 rounded-lg border border-dashed border-brand-300 bg-brand-50 p-4">
          <p className="text-sm font-medium text-brand-800">Payment</p>
          <p className="mt-1 text-sm text-brand-600">
            Mock payment — click "Place order" to simulate a successful charge of ${subtotal.toFixed(2)}.
          </p>
        </div>

        <div className="sm:col-span-2 flex items-center justify-between border-t border-brand-100 pt-4">
          <p className="text-lg font-semibold text-brand-900">Total: ${subtotal.toFixed(2)}</p>
          <button type="submit" disabled={placing} className="btn-primary">
            {placing ? 'Placing order…' : 'Place order'}
          </button>
        </div>
      </form>
    </div>
  )
}
