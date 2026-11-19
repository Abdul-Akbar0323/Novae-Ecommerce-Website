import { ArrowUpRight, Mail, MapPin, Phone } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useSiteContent } from '@/context/SiteContentContext';

const linkClass =
  'inline-flex items-center gap-1 text-sm text-white/65 transition-colors hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white';

export default function Footer() {
  const { content } = useSiteContent();

  return (
    <footer className="bg-nova-950 text-white">
      <div className="section-padding mx-auto max-w-7xl pt-14 sm:pt-18 lg:pt-20">
        <div className="grid gap-12 border-b border-white/15 pb-12 sm:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr_1.2fr] lg:gap-10 lg:pb-16">
          <div className="max-w-sm">
            <Link
              to="/"
              aria-label={`${content.brandName} home`}
              className="inline-flex text-xl font-semibold uppercase tracking-[0.18em] text-white"
            >
              {content.brandName}
            </Link>
            <Link to="/shop" className={`${linkClass} mt-6`}>
              Discover the collection <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          <nav aria-label="Shop links">
            <h2 className="text-xs font-semibold uppercase tracking-[0.18em] text-white">
              Explore
            </h2>
            <ul className="mt-5 space-y-3">
              <li><Link to="/shop" className={linkClass}>{content.navigation.shop}</Link></li>
              <li><Link to="/shop?filter=new" className={linkClass}>New arrivals</Link></li>
              <li><Link to="/shop?filter=bestsellers" className={linkClass}>Best sellers</Link></li>
              <li><Link to="/shop?filter=featured" className={linkClass}>Featured</Link></li>
              <li><Link to="/offers" className={linkClass}>{content.navigation.offers}</Link></li>
            </ul>
          </nav>

          <nav aria-label="Customer care links">
            <h2 className="text-xs font-semibold uppercase tracking-[0.18em] text-white">
              Customer care
            </h2>
            <ul className="mt-5 space-y-3">
              <li><Link to="/contact" className={linkClass}>Contact us</Link></li>
              <li><Link to="/faq" className={linkClass}>Frequently asked questions</Link></li>
              <li><Link to="/about" className={linkClass}>{content.navigation.about}</Link></li>
              <li><Link to="/account" className={linkClass}>My account</Link></li>
              <li><Link to="/cart" className={linkClass}>Shopping bag</Link></li>
            </ul>
          </nav>

          <div>
            <h2 className="text-xs font-semibold uppercase tracking-[0.18em] text-white">
              Get in touch
            </h2>
            <p className="mt-5 text-sm leading-6 text-white/65">
              Questions about an order or a product? We’re here to help.
            </p>
            <ul className="mt-5 space-y-4">
              {content.contact.supportEmail && (
                <li>
                  <a href={`mailto:${content.contact.supportEmail}`} className={linkClass}>
                    <Mail className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{content.contact.supportEmail}</span>
                  </a>
                </li>
              )}
              {content.contact.phone && (
                <li>
                  <a href={`tel:${content.contact.phone.replace(/[^\d+]/g, '')}`} className={linkClass}>
                    <Phone className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{content.contact.phone}</span>
                  </a>
                </li>
              )}
              {content.contact.address && (
                <li className="flex items-start gap-2 text-sm leading-6 text-white/65">
                  <MapPin className="mt-1 h-4 w-4 shrink-0" aria-hidden="true" />
                  <span className="whitespace-pre-line">{content.contact.address}</span>
                </li>
              )}
            </ul>
          </div>
        </div>

        <div className="flex flex-col gap-3 py-6 text-xs text-white/50 sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} NADDEM AHMAD. All rights reserved.</p>
        </div>
      </div>
    </footer>
  );
}
