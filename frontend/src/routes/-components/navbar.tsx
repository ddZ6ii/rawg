import { Link } from '@tanstack/react-router'

import logo from '@/assets/logo.webp'

export function NavBar() {
  return (
    <nav aria-label="Main">
      <div className="-mx-2 lg:mx-0">
        <Link to="/">
          <img
            src={logo}
            alt="Home"
            width={48}
            height={48}
            className="size-12"
          />
        </Link>
      </div>
    </nav>
  )
}
