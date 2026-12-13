import { Link } from 'react-router'

import { buttonVariants } from '@/components/ui/button'

export function Header() {
  return (
    <header className="border-b">
      <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-3">
        <Link to="/" className="font-semibold">
          Service Marketplace
        </Link>
        <nav className="flex gap-2">
          <Link to="/listings/new" className={buttonVariants({ variant: 'ghost' })}>
            Create a listing
          </Link>
          <Link to="/sign-in" className={buttonVariants()}>
            Sign in
          </Link>
        </nav>
      </div>
    </header>
  )
}
