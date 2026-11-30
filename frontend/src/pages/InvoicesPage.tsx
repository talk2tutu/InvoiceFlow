import { Fragment, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { formatNzd, getJson, sendJson, todayIso, type InvoiceStatus, type InvoiceSummary } from '../api.ts'
import NewInvoiceForm from '../components/NewInvoiceForm.tsx'

const statusStyles: Record<InvoiceStatus, string> = {
  Draft: 'bg-slate-100 text-slate-700',
  Sent: 'bg-blue-100 text-blue-700',
  PartiallyPaid: 'bg-amber-100 text-amber-800',
  Paid: 'bg-emerald-100 text-emerald-700',
  Overdue: 'bg-red-100 text-red-700',
  Void: 'bg-slate-100 text-slate-400 line-through',
}

const filters: (InvoiceStatus | 'All')[] = ['All', 'Draft', 'Sent', 'PartiallyPaid', 'Overdue', 'Paid', 'Void']
const label = (s: InvoiceStatus | 'All') => (s === 'PartiallyPaid' ? 'Partially paid' : s)
const formatDate = (iso: string) =>
  new Date(`${iso}T00:00:00`).toLocaleDateString('en-NZ', { day: 'numeric', month: 'short', year: 'numeric' })

export default function InvoicesPage() {
  const queryClient = useQueryClient()
  const [filter, setFilter] = useState<InvoiceStatus | 'All'>('All')
  const [showForm, setShowForm] = useState(false)
  const [payingId, setPayingId] = useState<number | null>(null)
  const [payAmount, setPayAmount] = useState('')

  const { data: invoices, isPending, error } = useQuery({
    queryKey: ['invoices', filter],
    queryFn: () => getJson<InvoiceSummary[]>(filter === 'All' ? '/api/invoices' : `/api/invoices?status=${filter}`),
  })

  const action = useMutation({
    mutationFn: ({ url, body }: { url: string; body?: unknown }) => sendJson<unknown>(url, 'POST', body),
    onSuccess: () => {
      setPayingId(null)
      queryClient.invalidateQueries({ queryKey: ['invoices'] })
      queryClient.invalidateQueries({ queryKey: ['dashboard'] })
    },
  })

  const startPayment = (invoice: InvoiceSummary) => {
    action.reset()
    setPayingId(invoice.id)
    setPayAmount(invoice.balance.toFixed(2))
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-semibold">Invoices</h2>
        {!showForm && (
          <button
            onClick={() => setShowForm(true)}
            className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
          >
            + New invoice
          </button>
        )}
      </div>

      {showForm && <NewInvoiceForm onDone={() => setShowForm(false)} />}

      <div className="flex flex-wrap gap-2">
        {filters.map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`rounded-full px-3 py-1 text-sm ${
              filter === f ? 'bg-indigo-600 text-white' : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-100'
            }`}
          >
            {label(f)}
          </button>
        ))}
      </div>

      {action.error && <p className="text-sm text-red-600">{action.error.message}</p>}

      <section className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
        {isPending && <p className="p-5 text-sm text-slate-500">Loading…</p>}
        {error && <p className="p-5 text-sm text-red-600">Could not load invoices: {error.message}</p>}
        {invoices && invoices.length === 0 && <p className="p-5 text-sm text-slate-500">No invoices found.</p>}

        {invoices && invoices.length > 0 && (
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 text-slate-500">
              <tr>
                <th className="px-4 py-3 font-medium">Invoice</th>
                <th className="px-4 py-3 font-medium">Customer</th>
                <th className="px-4 py-3 font-medium">Due</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 text-right font-medium">Total</th>
                <th className="px-4 py-3 text-right font-medium">Balance</th>
                <th className="px-4 py-3 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {invoices.map((inv) => (
                <Fragment key={inv.id}>
                  <tr>
                    <td className="px-4 py-3 font-medium">{inv.invoiceNumber}</td>
                    <td className="px-4 py-3">{inv.customerName}</td>
                    <td className="px-4 py-3 text-slate-600">{formatDate(inv.dueDate)}</td>
                    <td className="px-4 py-3">
                      <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${statusStyles[inv.status]}`}>
                        {label(inv.status)}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">{formatNzd(inv.total)}</td>
                    <td className="px-4 py-3 text-right font-medium">{formatNzd(inv.balance)}</td>
                    <td className="space-x-3 whitespace-nowrap px-4 py-3 text-right">
                      {inv.status === 'Draft' && (
                        <button
                          onClick={() => action.mutate({ url: `/api/invoices/${inv.id}/send` })}
                          className="text-indigo-600 hover:text-indigo-800"
                        >
                          Send
                        </button>
                      )}
                      {['Sent', 'PartiallyPaid', 'Overdue'].includes(inv.status) && (
                        <button onClick={() => startPayment(inv)} className="text-emerald-600 hover:text-emerald-800">
                          Record payment
                        </button>
                      )}
                      {['Draft', 'Sent', 'Overdue'].includes(inv.status) && (
                        <button
                          onClick={() => {
                            if (window.confirm(`Void ${inv.invoiceNumber}? This cannot be undone.`)) {
                              action.mutate({ url: `/api/invoices/${inv.id}/void` })
                            }
                          }}
                          className="text-slate-400 hover:text-red-600"
                        >
                          Void
                        </button>
                      )}
                    </td>
                  </tr>

                  {payingId === inv.id && (
                    <tr className="bg-emerald-50">
                      <td colSpan={7} className="px-4 py-3">
                        <form
                          className="flex flex-wrap items-center justify-end gap-2"
                          onSubmit={(e) => {
                            e.preventDefault()
                            action.mutate({
                              url: `/api/invoices/${inv.id}/payments`,
                              body: { amount: Number(payAmount), paidOn: todayIso(), method: 'Bank transfer', reference: null },
                            })
                          }}
                        >
                          <span className="text-sm text-slate-600">Payment amount (NZD)</span>
                          <input
                            type="number"
                            step="0.01"
                            min="0.01"
                            value={payAmount}
                            onChange={(e) => setPayAmount(e.target.value)}
                            className="w-32 rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
                            autoFocus
                          />
                          <button
                            type="submit"
                            disabled={action.isPending}
                            className="rounded-lg bg-emerald-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-emerald-700 disabled:opacity-50"
                          >
                            Save payment
                          </button>
                          <button
                            type="button"
                            onClick={() => setPayingId(null)}
                            className="rounded-lg px-3 py-1.5 text-sm text-slate-600 hover:bg-white"
                          >
                            Cancel
                          </button>
                        </form>
                      </td>
                    </tr>
                  )}
                </Fragment>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </div>
  )
}
