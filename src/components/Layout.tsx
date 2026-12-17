import { NavLink, Outlet, Link, useLocation } from 'react-router-dom'
import { useEffect } from 'react'
import { ConnectKitButton } from 'connectkit'
import { BookOpenCheck, Home, LayoutGrid, PenLine, Search, UserRound, HeartHandshake, Wallet } from 'lucide-react'
import { shortAddress } from '@/lib/format'

const NAV = [
  { to: '/', label: 'Home', icon: Home, end: true },
  { to: '/categories', label: 'Categories', icon: LayoutGrid, end: false },
  { to: '/new', label: 'Create Thread', icon: PenLine, end: false },
  { to: '/search', label: 'Search', icon: Search, end: false },
  { to: '/profile', label: 'Profile', icon: UserRound, end: false },
  { to: '/rules', label: 'Rules', icon: BookOpenCheck, end: false },
]

export function ConnectPill() {
  return (
    <ConnectKitButton.Custom>
      {({ isConnected, show, address }) => (
        <button
          type="button"
          onClick={show}
          className="btn btn-ghost !min-h-[44px] !px-4"
          aria-label={isConnected ? 'Wallet connected' : 'Connect wallet'}
        >
          <Wallet className="size-4" />
          <span className="tabular-nums">{isConnected && address ? shortAddress(address) : 'Connect'}</span>
        </button>
      )}
    </ConnectKitButton.Custom>
  )
}

export function Layout() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo({ top: 0 })
  }, [pathname])

  return (
    <div className="mx-auto min-h-dvh w-full max-w-5xl px-4 pb-24 sm:px-6">
      <header className="flex items-center justify-between gap-3 pb-3 pt-5">
        <Link to="/" className="flex min-w-0 items-center gap-2.5" aria-label="KindredCaregivers home">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-2xl" style={{ background: 'var(--accent)' }}>
            <HeartHandshake className="size-5 text-white" />
          </span>
          <span className="display truncate text-lg font-bold sm:text-xl">KindredCaregivers</span>
        </Link>
        <ConnectPill />
      </header>

      <nav
        aria-label="Main menu"
        className="sticky top-0 z-30 -mx-4 mb-6 overflow-x-auto px-4 py-2 sm:-mx-6 sm:px-6"
        style={{ background: 'rgba(251,248,243,0.88)', backdropFilter: 'blur(12px)', WebkitBackdropFilter: 'blur(12px)', scrollbarWidth: 'none' }}
      >
        <ul className="flex min-w-max gap-1.5">
          {NAV.map(({ to, label, icon: Icon, end }) => (
            <li key={to}>
              <NavLink
                to={to}
                end={end}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-full px-4 text-sm font-semibold transition-colors"
                style={({ isActive }) => ({
                  background: isActive ? 'var(--accent)' : 'transparent',
                  color: isActive ? '#fff' : 'var(--ink-2)',
                  border: `1px solid ${isActive ? 'var(--accent)' : 'var(--border)'}`,
                })}
              >
                <Icon className="size-4" />
                {label}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>

      <main>
        <Outlet />
      </main>

      <footer className="mt-14 border-t pt-6 text-center text-xs" style={{ borderColor: 'var(--border)', color: 'var(--subtle)' }}>
        <p>Peer support from one caregiver to another. Not medical advice. If someone is in danger, contact your local emergency services.</p>
      </footer>
    </div>
  )
}
