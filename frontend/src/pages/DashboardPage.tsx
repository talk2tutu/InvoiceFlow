import { useQuery } from '@tanstack/react-query'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { formatNzd, getJson, type Dashboard } from '../api.ts'

function StatCard({ label, value, tone = 'text-slate-900' }: { label: string; value: string; tone?: string }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5">
      <p className="text-sm text-slate-500">{label}</p>
      <p className={`mt-1 text-2xl font-semibold ${tone}`}>{value}</p>
    </div>
  )
}

export default function DashboardPage() {
  const { data, isPending, error } = useQuery({
    queryKey: ['dashboard'],
    queryFn: () => getJson<Dashboard>('/api/dashboard'),
  })

  if (isPending) return <p className="text-slate-500">Loading dashboard…</p>
  if (error) return <p className="text-red-600">Could not load the dashboard: {error.message}</p>

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-semibold">Dashboard</h2>

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Outstanding" value={formatNzd(data.outstanding)} />
        <StatCard
          label={`Overdue (${data.overdueCount})`}
          value={formatNzd(data.overdue)}
          tone={data.overdue > 0 ? 'text-red-600' : 'text-slate-900'}
        />
        <StatCard label="Paid this month" value={formatNzd(data.paidThisMonth)} tone="text-emerald-600" />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <section className="rounded-xl border border-slate-200 bg-white p-5 lg:col-span-2">
          <h3 className="mb-4 font-medium">Payments received (last 6 months)</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.revenueByMonth}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip formatter={(value) => formatNzd(Number(value))} />
                <Bar dataKey="amount" fill="#4f46e5" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-5">
          <h3 className="mb-4 font-medium">Top customers</h3>
          {data.topCustomers.length === 0 ? (
            <p className="text-sm text-slate-500">No invoices yet.</p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {data.topCustomers.map((c) => (
                <li key={c.name} className="flex justify-between py-2 text-sm">
                  <span>{c.name}</span>
                  <span className="font-medium">{formatNzd(c.totalInvoiced)}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  )
}