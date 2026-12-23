import {
  Activity,
  BarChart3,
  Calendar,
  CreditCard,
  FileText,
  LogOut,
  Megaphone,
  Stethoscope,
  Users,
  Clock
} from 'lucide-react'
import { useAuth } from '../hooks/useAuth'

const NAV_ITEMS = [
  { label: 'Live Queue', icon: Clock },
  { label: 'Appointments', icon: Calendar },
  { label: 'Patients', icon: Users },
  { label: 'Treatments', icon: Activity },
  { label: 'Prescriptions', icon: FileText },
  { label: 'Payments', icon: CreditCard },
  { label: 'Broadcasts', icon: Megaphone },
  { label: 'Analytics', icon: BarChart3, dentistOnly: true }
]

export function DashboardPage(): React.JSX.Element {
  const { user, logout } = useAuth()

  return (
    <div className="flex h-screen bg-slate-50 text-slate-900">
      <aside className="flex w-64 flex-col border-r border-slate-200 bg-white">
        <div className="flex items-center gap-3 border-b border-slate-200 px-5 py-4">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-teal-600 text-white">
            <Stethoscope className="h-5 w-5" />
          </div>
          <div>
            <div className="font-bold text-slate-900">Oralia DPMS</div>
            <div className="text-xs text-slate-500">{user?.pcStation}</div>
          </div>
        </div>

        <nav className="flex-1 space-y-1 p-3">
          {NAV_ITEMS.filter((item) => !item.dentistOnly || user?.role === 'DENTIST').map((item) => {
            const Icon = item.icon
            return (
              <button
                key={item.label}
                type="button"
                className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100"
              >
                <Icon className="h-4 w-4 text-slate-500" />
                {item.label}
              </button>
            )
          })}
        </nav>

        <div className="border-t border-slate-200 p-4">
          <div className="mb-3">
            <div className="text-sm font-semibold text-slate-900">{user?.fullName}</div>
            <div className="text-xs font-medium text-teal-700">{user?.role}</div>
          </div>
          <button
            type="button"
            onClick={logout}
            className="flex w-full items-center justify-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100"
          >
            <LogOut className="h-4 w-4" />
            Sign Out
          </button>
        </div>
      </aside>

      <main className="flex-1 overflow-y-auto p-8">
        <h2 className="text-2xl font-bold text-slate-900">Welcome, {user?.fullName}</h2>
        <p className="mt-1 text-sm text-slate-600">
          Frontend workspace is ready. Connect feature modules under{' '}
          <code className="rounded bg-slate-200 px-1.5 py-0.5 text-xs">
            src/renderer/src/features/
          </code>{' '}
          to start building views.
        </p>
      </main>
    </div>
  )
}
