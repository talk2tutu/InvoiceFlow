import { NavLink, Route, Routes } from 'react-router'
import DashboardPage from './pages/DashboardPage.tsx'
import CustomersPage from './pages/CustomersPage.tsx'
import InvoicesPage from './pages/InvoicesPage.tsx'

const navClass = ({ isActive }: { isActive: boolean }) =>
  `block rounded-lg px-3 py-2 text-sm font-medium ${
    isActive ? 'bg-indigo-50 text-indigo-700' : 'text-slate-600 hover:bg-slate-100'
  }`

export default function App() {
  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900">
      <aside className="w-56 shrink-0 border-r border-slate-200 bg-white p-4">
        <h1 className="mb-6 px-3 text-lg font-bold text-indigo-700">InvoiceFlow</h1>
        <nav className="space-y-1">
          <NavLink to="/" end className={navClass}>Dashboard</NavLink>
          <NavLink to="/customers" className={navClass}>Customers</NavLink>
          <NavLink to="/invoices" className={navClass}>Invoices</NavLink>
        </nav>
      </aside>

      <main className="flex-1 p-8">
        <Routes>
          <Route path="/" element={<DashboardPage />} />
          <Route path="/customers" element={<CustomersPage />} />
          <Route path="/invoices" element={<InvoicesPage />} />
        </Routes>
      </main>
    </div>
  )
}