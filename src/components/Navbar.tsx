import { useEffect, useState } from 'react';
import { Menu, X } from 'lucide-react';
import { PRIMARY_NAV_LINKS } from '@/src/config/brand';
import { BrandMark } from '@/src/components/BrandMark';
import { Link, useRouter } from '@/src/components/Router';
import { useAuth } from '@/src/components/AuthContext';
import { ThemeToggle } from '@/src/components/ThemeToggle';

export function Navbar() {
  const { path } = useRouter();
  const { profile } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    setMobileOpen(false);
  }, [path]);

  const isActive = (linkPath: string) => {
    if (linkPath === '/') return path === '/';
    return path === linkPath || path.startsWith(`${linkPath}/`);
  };

  return (
    <header className="glass-nav sticky top-0 z-50 h-16 w-full">
      <div className="mx-auto flex h-full max-w-7xl items-center justify-between gap-8 px-5 sm:px-8">
        {/* Zone 1: Single-line Brand wordmark */}
        <Link to="/" aria-label="NEUROPLAY home" className="shrink-0 focus-visible:rounded-md">
          <BrandMark />
        </Link>

        {/* Zone 2: Clean single-line text navigation links */}
        <nav aria-label="Primary navigation" className="hidden items-center gap-7 md:flex">
          {PRIMARY_NAV_LINKS.map((link) => {
            const active = isActive(link.path);
            return (
              <Link
                key={link.path}
                to={link.path}
                className={`relative py-1 text-sm font-medium whitespace-nowrap shrink-0 transition-colors duration-200 ${
                  active
                    ? 'text-[#F1EFFA]'
                    : 'text-[#B5B2CE] hover:text-[#27E6EC]'
                }`}
              >
                {link.label}
                <span
                  aria-hidden="true"
                  className={`absolute right-0 -bottom-0.5 left-0 h-[2px] rounded-full bg-gradient-to-r from-[#9B5CF6] to-[#27E6EC] transition-transform duration-200 origin-left ${
                    active ? 'scale-x-100' : 'scale-x-0'
                  }`}
                />
              </Link>
            );
          })}
        </nav>

        {/* Zone 3: Theme toggle + Auth actions */}
        <div className="hidden items-center gap-3 md:flex shrink-0">
          <ThemeToggle />
          {profile ? (
            <Link
              to="/dashboard"
              className="btn-neon-primary rounded-lg px-4 py-2 text-sm font-semibold text-[#F1EFFA] whitespace-nowrap shrink-0"
            >
              Dashboard
            </Link>
          ) : (
            <>
              <Link
                to="/login"
                className={`text-sm font-medium whitespace-nowrap shrink-0 transition-colors duration-200 ${
                  isActive('/login')
                    ? 'text-[#27E6EC]'
                    : 'text-[#C8C4DE] hover:text-[#F1EFFA]'
                }`}
              >
                Login
              </Link>
              <Link
                to="/signup"
                className="btn-neon-primary rounded-lg px-4 py-2 text-sm font-semibold text-[#F1EFFA] whitespace-nowrap shrink-0"
              >
                Sign Up
              </Link>
            </>
          )}
        </div>

        {/* Mobile theme + menu buttons */}
        <div className="flex items-center gap-2 md:hidden">
          <ThemeToggle />
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#6F71A1]/30 bg-[#120C1F]/70 text-[#F1EFFA] transition-colors hover:border-[#27E6EC]/60 hover:text-[#27E6EC]"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="glass-panel border-x-0 border-t-0 md:hidden">
          <nav aria-label="Mobile navigation" className="mx-auto flex max-w-7xl flex-col gap-1 px-5 py-4">
            {PRIMARY_NAV_LINKS.map((link) => {
              const active = isActive(link.path);
              return (
                <Link
                  key={link.path}
                  to={link.path}
                  className={`flex h-11 items-center rounded-lg px-3 text-sm font-medium transition-colors ${
                    active
                      ? 'bg-[#9B5CF6]/18 text-[#27E6EC]'
                      : 'text-[#D6D3E8] hover:bg-[#19112B] hover:text-[#F1EFFA]'
                  }`}
                >
                  {link.label}
                </Link>
              );
            })}
            {profile ? (
              <Link
                to="/dashboard"
                className="btn-neon-primary mt-3 flex h-11 items-center justify-center rounded-lg text-sm font-semibold text-[#F1EFFA]"
              >
                Dashboard
              </Link>
            ) : (
              <div className="mt-3 grid grid-cols-2 gap-3 border-t border-[#6F71A1]/20 pt-3">
                <Link
                  to="/login"
                  className="btn-neon-secondary flex h-11 items-center justify-center rounded-lg text-sm font-medium text-[#F1EFFA]"
                >
                  Login
                </Link>
                <Link
                  to="/signup"
                  className="btn-neon-primary flex h-11 items-center justify-center rounded-lg text-sm font-semibold text-[#F1EFFA]"
                >
                  Sign Up
                </Link>
              </div>
            )}
          </nav>
        </div>
      )}
    </header>
  );
}
