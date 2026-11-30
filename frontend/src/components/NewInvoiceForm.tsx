import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ApiError, formatNzd, getJson, sendJson, todayIso, type Customer } from '../api.ts'

type Line = { description: string; quantity: string; unitPrice: string }

const emptyLine: Line = { description: '', quantity: '1', unitPrice: '' }
const round2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100

function addDays(iso: string, days: number) {
  const d = new Date(`${iso}T00:00:00`)
  d.setDate(d.getDate() + days)
  return d.toLocaleDateString('en-CA')
}

const inputClass =
  'w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-indigo-200'

export default function NewInvoiceForm({ onDone }: { onDone: () => void }) {
  const queryClient = useQueryClient()
  const { data: customers } = useQuery({
    queryKey: ['customers', ''],
    queryFn: () => getJson<Customer[]>('/api/customers?search='),
  })

  const [customerId, setCustomerId] = useState('')
  const [issueDate, setIssueDate] = useState(todayIso())
  const [dueDate, setDueDate] = useState(addDays(todayIso(), 14))
  const [notes, setNotes] = useState('')
  const [lines, setLines] = useState<Line[]>([{ ...emptyLine }])

  // Live preview only: the server recalculates and is the source of truth
  const lineTotals = lines.map((l) => round2((Number(l.quantity) || 0) * (Number(l.unitPrice) || 0)))
  const subtotal = round2(lineTotals.reduce((sum, t) => sum + t, 0))
  const gst = round2(subtotal * 0.15)
  const total = round2(subtotal + gst)

  const updateLine = (index: number, key: keyof Line, value: string) =>
    setLines(lines.map((l, i) => (i === index ? { ...l, [key]: value } : l)))

  const create = useMutation({
    mutationFn: () =>
      sendJson<unknown>('/api/invoices', 'POST', {
        customerId: Number(customerId),
        issueDate,
        dueDate,
        notes: notes || null,
        lineItems: lines.map((l) => ({
          description: l.description,
          quantity: Number(l.quantity),
          unitPrice: Number(l.unitPrice),
        })),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['invoices'] })
      queryClient.invalidateQueries({ queryKey: ['dashboard'] })
      onDone()
    },
  })

  const errors =
    create.error instanceof ApiError
      ? Object.values(create.error.fieldErrors).flat()
      : create.error
        ? [create.error.message]
        : []

  return (
    <form
      className="space-y-4 rounded-xl border border-slate-200 bg-white p-5"
      onSubmit={(e) => {
        e.preventDefault()
        create.mutate()
      }}
    >
      <h3 className="font-medium">New invoice</h3>

      <div className="grid gap-3 sm:grid-cols-3">
        <label className="block text-sm">
          <span className="text-slate-600">Customer *</span>
          <select value={customerId} onChange={(e) => setCustomerId(e.target.value)} className={`mt-1 ${inputClass}`}>
            <option value="">Select a customer…</option>
            {customers?.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
        </label>
        <label className="block text-sm">
          <span className="text-slate-600">Issue date</span>
          <input type="date" value={issueDate} onChange={(e) => setIssueDate(e.target.value)} className={`mt-1 ${inputClass}`} />
        </label>
        <label className="block text-sm">
          <span className="text-slate-600">Due date</span>
          <input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} className={`mt-1 ${inputClass}`} />
        </label>
      </div>

      <table className="w-full text-left text-sm">
        <thead className="text-slate-500">
          <tr>
            <th className="pb-2 font-medium">Description</th>
            <th className="w-24 pb-2 font-medium">Qty</th>
            <th className="w-32 pb-2 font-medium">Unit price</th>
            <th className="w-28 pb-2 text-right font-medium">Amount</th>
            <th className="w-10" />
          </tr>
        </thead>
        <tbody>
          {lines.map((line, i) => (
            <tr key={i}>
              <td className="py-1 pr-2">
                <input value={line.description} onChange={(e) => updateLine(i, 'description', e.target.value)} className={inputClass} />
              </td>
              <td className="py-1 pr-2">
                <input type="number" step="0.01" min="0" value={line.quantity} onChange={(e) => updateLine(i, 'quantity', e.target.value)} className={inputClass} />
              </td>
              <td className="py-1 pr-2">
                <input type="number" step="0.01" min="0" value={line.unitPrice} onChange={(e) => updateLine(i, 'unitPrice', e.target.value)} className={inputClass} />
              </td>
              <td className="py-1 text-right">{formatNzd(lineTotals[i])}</td>
              <td className="py-1 text-right">
                {lines.length > 1 && (
                  <button
                    type="button"
                    onClick={() => setLines(lines.filter((_, idx) => idx !== i))}
                    className="text-slate-400 hover:text-red-600"
                    aria-label="Remove line"
                  >
                    ✕
                  </button>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <button
        type="button"
        onClick={() => setLines([...lines, { ...emptyLine }])}
        className="text-sm font-medium text-indigo-600 hover:text-indigo-800"
      >
        + Add line
      </button>

      <div className="flex flex-col gap-4 sm:flex-row sm:justify-between">
        <label className="block flex-1 text-sm">
          <span className="text-slate-600">Notes</span>
          <textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={3} className={`mt-1 ${inputClass}`} />
        </label>
        <dl className="w-full space-y-1 text-sm sm:w-64">
          <div className="flex justify-between"><dt className="text-slate-500">Subtotal</dt><dd>{formatNzd(subtotal)}</dd></div>
          <div className="flex justify-between"><dt className="text-slate-500">GST (15%)</dt><dd>{formatNzd(gst)}</dd></div>
          <div className="flex justify-between border-t border-slate-200 pt-1 font-semibold"><dt>Total</dt><dd>{formatNzd(total)}</dd></div>
        </dl>
      </div>

      {errors.length > 0 && (
        <ul className="list-inside list-disc text-sm text-red-600">
          {errors.map((err) => <li key={err}>{err}</li>)}
        </ul>
      )}

      <div className="flex justify-end gap-2">
        <button type="button" onClick={onDone} className="rounded-lg px-4 py-2 text-sm text-slate-600 hover:bg-slate-100">
          Cancel
        </button>
        <button
          type="submit"
          disabled={create.isPending}
          className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
        >
          {create.isPending ? 'Saving…' : 'Create invoice'}
        </button>
      </div>
    </form>
  )
}