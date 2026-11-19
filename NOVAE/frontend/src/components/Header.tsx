import {useCart} from '@/context/CartContext';
import { Link } from 'react-router-dom'
import { useSiteContent } from '@/context/SiteContentContext';
import { User } from 'lucide-react';

type HeaderProps = {
  onSearchOpen: () => void
  onCartOpen: () => void
}

export default function Header({ onSearchOpen, onCartOpen }: HeaderProps) {
  const {totalItems}=useCart();
  const {content}=useSiteContent();
  return (
    <header className="sticky top-0 z-20 bg-nova-950 shadow-sm">
      <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between">
        <Link to="/" aria-label={`${content.brandName} home`} className="inline-flex items-center">
          <span className="font-sans text-xl sm:text-[28px] font-bold uppercase tracking-[0.17em] text-white">
            {content.brandName}
          </span>
        </Link>
        <nav className="hidden md:flex gap-6 text-sm text-white/75">
          <Link to="/shop" className="hover:text-white">{content.navigation.shop}</Link>
          <Link to="/offers" className="hover:text-white">{content.navigation.offers}</Link>
          <Link to="/about" className="hover:text-white">{content.navigation.about}</Link>
        </nav>
        <div className="flex items-center gap-3">
          <Link
            to="/account"
            aria-label="Account"
            title="Account"
            className="inline-flex items-center gap-2 text-sm font-medium text-white/75 hover:text-white"
          >
            <User className="h-5 w-5" aria-hidden="true" />
            <span className="hidden sm:inline">Account</span>
          </Link>
          <button
            type="button"
            onClick={onSearchOpen}
            className="text-sm font-medium text-white/75 hover:text-white"
          >
            {content.navigation.search}
          </button>
          <button
            type="button"
            onClick={onCartOpen}
            className="text-sm font-medium text-white/75 hover:text-white"
          >
            {content.navigation.cart} ({totalItems})
          </button>
        </div>
      </div>
    </header>
  )
}
