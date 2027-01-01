'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { LayoutDashboard, Calendar, Users, Sparkles, FileText, LogOut, UserCog, ChevronsUpDown, type LucideIcon } from 'lucide-react'
import { cn } from '@/lib/utils'
import { signOut } from '@/lib/auth-actions'
import { APP_VERSION, CHANGELOG_URL } from '@/lib/version'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'

export interface NavItem {
  href: string
  label: string
  icon: LucideIcon
}

export const NAV_ITEMS: NavItem[] = [
  { href: '/inicio',        label: 'Inicio',         icon: LayoutDashboard },
  { href: '/citas',         label: 'Citas',          icon: Calendar  },
  { href: '/pacientes',     label: 'Pacientes',      icon: Users     },
  { href: '/tratamientos',  label: 'Tratamientos',   icon: Sparkles  },
  { href: '/facturas',      label: 'Facturación',    icon: FileText  },
  { href: '/usuarios',      label: 'Usuarios',       icon: UserCog   },
]

interface AppSidebarProps {
  userEmail: string
  // Para cerrar el menú móvil al navegar.
  onNavigate?: () => void
  className?: string
}

export function AppSidebar({ userEmail, onNavigate, className }: AppSidebarProps) {
  const pathname = usePathname()

  return (
    <aside className={cn('flex h-full w-72 flex-col bg-sidebar text-sidebar-foreground md:w-60', className)}>
      <div className="flex h-20 items-center gap-3 px-4 md:h-16">
        <div className="flex size-10 items-center justify-center rounded-lg bg-sidebar-primary text-sidebar-primary-foreground md:size-8">
          <Sparkles className="size-5 md:size-4" />
        </div>
        <div className="flex flex-col leading-tight">
          <span className="font-brand text-xl font-semibold md:text-base">AestheticA</span>
          <span className="text-sm text-muted-foreground md:text-xs">Panel de gestión</span>
        </div>
      </div>

      <nav className="flex flex-1 flex-col gap-0.5 overflow-y-auto px-3 py-2">
        <p className="px-2 pb-2 text-sm font-medium text-muted-foreground md:pb-1.5 md:text-xs">Gestión</p>
        {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
          const active = pathname.startsWith(href)
          return (
            <Link
              key={href}
              href={href}
              onClick={onNavigate}
              aria-current={active ? 'page' : undefined}
              className={cn(
                'flex h-12 items-center gap-4 rounded-lg px-3 text-base transition-colors md:h-9 md:gap-3 md:rounded-md md:px-2 md:text-sm',
                active
                  ? 'bg-sidebar-accent font-medium text-sidebar-accent-foreground'
                  : 'text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground'
              )}
            >
              <Icon className={cn('size-6 shrink-0 md:size-4', active && 'text-sidebar-primary')} />
              {label}
            </Link>
          )
        })}
      </nav>

      <div className="p-3">
        <NavUser email={userEmail} />
        <a
          href={CHANGELOG_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="block px-2 pt-3 text-sm text-muted-foreground hover:text-sidebar-foreground md:pt-2 md:text-xs"
        >
          v{APP_VERSION} · Novedades
        </a>
      </div>
    </aside>
  )
}

function NavUser({ email }: { email: string }) {
  const initials = email.slice(0, 2).toUpperCase()

  return (
    <DropdownMenu>
      <DropdownMenuTrigger className="flex w-full items-center gap-3 rounded-md p-2 text-left text-base outline-none md:gap-2 md:text-sm transition-colors hover:bg-sidebar-accent focus-visible:ring-2 focus-visible:ring-sidebar-ring data-[state=open]:bg-sidebar-accent">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-sidebar-primary text-sm font-medium text-sidebar-primary-foreground md:size-8 md:text-xs">
          {initials}
        </span>
        <span className="flex min-w-0 flex-1 flex-col leading-tight">
          <span className="truncate font-medium">Staff</span>
          <span className="truncate text-sm text-muted-foreground md:text-xs">{email}</span>
        </span>
        <ChevronsUpDown className="size-5 shrink-0 text-muted-foreground md:size-4" />
      </DropdownMenuTrigger>
      <DropdownMenuContent side="top" align="start" className="w-56">
        <DropdownMenuLabel className="truncate font-normal text-muted-foreground">{email}</DropdownMenuLabel>
        <DropdownMenuSeparator />
        <form action={signOut}>
          <DropdownMenuItem asChild>
            <button type="submit" className="w-full">
              <LogOut />
              Cerrar sesión
            </button>
          </DropdownMenuItem>
        </form>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
