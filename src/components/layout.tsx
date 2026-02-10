import { NavLink, Outlet, useLocation } from 'react-router-dom'
import {
  LayoutDashboard,
  Package,
  History,
  Wallet,
  Plus,
  Landmark,
  LogOut,
  Menu,
  X,
} from 'lucide-react'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { useAuth } from '@/features/auth/use-auth'
import WorkspaceSelector from '@/features/workspaces/workspace-selector'

const navItems = [
  { to: '/', icon: LayoutDashboard, label: 'Resumen' },
  { to: '/inventory', icon: Package, label: 'Inventario' },
  { to: '/sales', icon: History, label: 'Historial Ventas' },
  { to: '/finances', icon: Wallet, label: 'Finanzas' },
]

function getPageTitle(pathname: string): string {
  switch (pathname) {
    case '/':
      return 'Resumen'
    case '/inventory':
      return 'Inventario'
    case '/sales':
      return 'Historial de Ventas'
    case '/finances':
      return 'Finanzas'
    default:
      return 'Pernova'
  }
}

interface LayoutProps {
  onAddItem: () => void
  onAddCapital: () => void
}

export default function Layout({ onAddItem, onAddCapital }: LayoutProps) {
  const location = useLocation()
  const { signOut } = useAuth()
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  return (
    <div className="flex h-screen bg-white font-sans text-gray-900 overflow-hidden">
      {/* Desktop Sidebar */}
      <aside className="w-56 border-r border-gray-100 flex-col p-4 hidden md:flex">
        <div className="mb-6 flex items-center space-x-2 px-2">
          <div className="w-6 h-6 bg-black rounded flex items-center justify-center">
            <span className="text-white font-bold text-xs">SP</span>
          </div>
          <span className="text-base font-bold">Manager</span>
        </div>
        <div className="mb-4 px-1">
          <WorkspaceSelector />
        </div>
        <nav className="space-y-1 flex-1">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              className={({ isActive }) =>
                `w-full flex items-center space-x-3 px-3 py-2 rounded-lg transition-colors text-sm mb-1 ${
                  isActive
                    ? 'bg-black text-white font-medium'
                    : 'text-gray-500 hover:bg-gray-100'
                }`
              }
            >
              <item.icon size={18} />
              <span>{item.label}</span>
            </NavLink>
          ))}
        </nav>
        <button
          onClick={signOut}
          className="flex items-center space-x-3 px-3 py-2 rounded-lg text-sm text-gray-400 hover:bg-gray-100 hover:text-gray-600 transition-colors"
        >
          <LogOut size={18} />
          <span>Salir</span>
        </button>
      </aside>

      {/* Mobile Menu Overlay */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-40 md:hidden">
          <div
            className="fixed inset-0 bg-black/20"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="fixed left-0 top-0 bottom-0 w-56 bg-white border-r border-gray-100 flex flex-col p-4 z-50">
            <div className="mb-6 flex items-center justify-between px-2">
              <div className="flex items-center space-x-2">
                <div className="w-6 h-6 bg-black rounded flex items-center justify-center">
                  <span className="text-white font-bold text-xs">SP</span>
                </div>
                <span className="text-base font-bold">Manager</span>
              </div>
              <button onClick={() => setMobileMenuOpen(false)}>
                <X size={20} className="text-gray-400" />
              </button>
            </div>
            <div className="mb-4 px-1">
              <WorkspaceSelector />
            </div>
            <nav className="space-y-1 flex-1">
              {navItems.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === '/'}
                  onClick={() => setMobileMenuOpen(false)}
                  className={({ isActive }) =>
                    `w-full flex items-center space-x-3 px-3 py-2 rounded-lg transition-colors text-sm mb-1 ${
                      isActive
                        ? 'bg-black text-white font-medium'
                        : 'text-gray-500 hover:bg-gray-100'
                    }`
                  }
                >
                  <item.icon size={18} />
                  <span>{item.label}</span>
                </NavLink>
              ))}
            </nav>
            <button
              onClick={signOut}
              className="flex items-center space-x-3 px-3 py-2 rounded-lg text-sm text-gray-400 hover:bg-gray-100 hover:text-gray-600 transition-colors"
            >
              <LogOut size={18} />
              <span>Salir</span>
            </button>
          </aside>
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto bg-white">
        <header className="sticky top-0 z-10 bg-white/90 backdrop-blur-sm border-b border-gray-100 px-6 py-3 flex justify-between items-center h-14">
          <div className="flex items-center space-x-3">
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="md:hidden p-1 text-gray-500 hover:text-black"
            >
              <Menu size={20} />
            </button>
            <h1 className="text-lg font-bold">{getPageTitle(location.pathname)}</h1>
          </div>
          <div className="flex items-center space-x-3">
            <Button size="sm" variant="ghost" onClick={onAddCapital}>
              <Landmark size={16} />
              Capital
            </Button>
            <Button size="sm" variant="secondary" onClick={onAddItem}>
              <Plus size={16} />
              Inversión
            </Button>
          </div>
        </header>

        <div className="p-6 max-w-7xl mx-auto">
          <Outlet />
        </div>
      </main>
    </div>
  )
}
