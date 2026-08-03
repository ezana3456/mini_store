import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useCart } from '../context/CartContext'

export default function Navbar() {
  const { user, profile, isAdmin, signOut } = useAuth()
  const { itemCount } = useCart()
  const navigate = useNavigate()

  async function handleSignOut() {
    await signOut()
    navigate('/')
  }

  return (
    <header className="sticky top-0 z-40 border-b border-brand-100 bg-paper/95 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4">
        <Link to="/" className="font-display text-2xl font-semibold tracking-tight text-brand-900">
          Fieldstock&nbsp;Co.
        </Link>

        <nav className="hidden items-center gap-6 text-sm font-medium text-brand-700 sm:flex">
          <Link to="/" className="hover:text-brand-900">Shop</Link>
          {user && <Link to="/orders" className="hover:text-brand-900">My Orders</Link>}
          {isAdmin && <Link to="/admin" className="hover:text-brand-900">Admin</Link>}
        </nav>

        <div className="flex items-center gap-4">
          <Link to="/cart" className="relative text-brand-900">
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-6 w-6">
              <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 3h1.5l1.5 12.75A2.25 2.25 0 007.487 18h9.026a2.25 2.25 0 002.237-2.02l1.02-9.48H5.25M9 21a.75.75 0 11-1.5 0 .75.75 0 011.5 0zm9 0a.75.75 0 11-1.5 0 .75.75 0 011.5 0z" />
            </svg>
            {itemCount > 0 && (
              <span className="absolute -right-2 -top-2 flex h-4 w-4 items-center justify-center rounded-full bg-brass-500 text-[10px] font-bold text-ink">
                {itemCount}
              </span>
            )}
          </Link>

          {user ? (
            <div className="flex items-center gap-3 text-sm">
              <span className="hidden text-brand-700 sm:inline">
                Hi, {profile?.full_name?.split(' ')[0] || 'there'}
              </span>
              <button onClick={handleSignOut} className="btn-outline !px-3 !py-1.5 text-xs">
                Sign out
              </button>
            </div>
          ) : (
            <Link to="/login" className="btn-primary !px-3 !py-1.5 text-xs">
              Sign in
            </Link>
          )}
        </div>
      </div>
    </header>
  )
}
