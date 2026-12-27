import { Mail } from 'lucide-react';
import { BRAND, LEGAL_LINKS, PRIMARY_NAV_LINKS } from '@/src/config/brand';
import { BrandMark } from '@/src/components/BrandMark';
import { Link } from '@/src/components/Router';

export function Footer() {
  return (
    <footer className="relative border-t border-[#6F71A1]/20 bg-[#06040C]/90">
      <div className="mx-auto max-w-7xl px-5 py-14 sm:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-12">
          {/* Brand column */}
          <div className="md:col-span-5">
            <Link to="/" className="inline-block">
              <BrandMark />
            </Link>
            <p className="mt-3 text-sm font-medium text-[#5AA5CD]">
              {BRAND.tagline}
            </p>
            <p className="mt-3 max-w-sm text-sm leading-relaxed text-[#A39FBD]">
              {BRAND.shortDescription}
            </p>
            <a
              href={`mailto:${BRAND.contactEmail}`}
              className="mt-5 inline-flex items-center gap-2 text-sm text-[#D0CCE6] transition-colors hover:text-[#27E6EC]"
            >
              <Mail className="h-4 w-4 text-[#27E6EC]" />
              <span>{BRAND.contactEmail}</span>
            </a>
          </div>

          {/* Quick links */}
          <div className="md:col-span-2">
            <h3 className="font-display text-sm font-semibold tracking-wide text-[#F1EFFA]">
              Navigation
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              {PRIMARY_NAV_LINKS.map((item) => (
                <li key={item.path}>
                  <Link
                    to={item.path}
                    className="text-[#A39FBD] transition-colors hover:text-[#27E6EC]"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Platform links */}
          <div className="md:col-span-2">
            <h3 className="font-display text-sm font-semibold tracking-wide text-[#F1EFFA]">
              Account
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <Link to="/login" className="text-[#A39FBD] transition-colors hover:text-[#27E6EC]">
                  Login
                </Link>
              </li>
              <li>
                <Link to="/signup" className="text-[#A39FBD] transition-colors hover:text-[#27E6EC]">
                  Sign Up
                </Link>
              </li>
              <li>
                <Link to="/dashboard" className="text-[#A39FBD] transition-colors hover:text-[#27E6EC]">
                  Dashboard
                </Link>
              </li>
            </ul>
          </div>

          {/* Legal links */}
          <div className="md:col-span-3">
            <h3 className="font-display text-sm font-semibold tracking-wide text-[#F1EFFA]">
              Legal & Support
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              {LEGAL_LINKS.map((item) => (
                <li key={item.path}>
                  <Link
                    to={item.path}
                    className="text-[#A39FBD] transition-colors hover:text-[#27E6EC]"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
              <li>
                <Link to="/contact" className="text-[#A39FBD] transition-colors hover:text-[#27E6EC]">
                  Contact Us
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-start justify-between gap-3 border-t border-[#6F71A1]/18 pt-6 text-xs text-[#8E89A8] sm:flex-row sm:items-center">
          <p>
            © {BRAND.copyrightYear} {BRAND.name}. All rights reserved.
          </p>
          <p>{BRAND.projectContext}</p>
        </div>
      </div>
    </footer>
  );
}
