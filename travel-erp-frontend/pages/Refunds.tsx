import React, { useEffect, useMemo, useState } from 'react'
import { Undo2, Search, Plus, X } from 'lucide-react'
import { api } from '../lib/api'
import { Invoice, Refund } from '../types'

export default function Refunds() {
  const [refunds, setRefunds] = useState<Refund[]>([])
  const [invoices, setInvoices] = useState<Invoice[]>([])
  const [search, setSearch] = useState('')
  const [open, setOpen] = useState(false)
  const [invoiceId, setInvoiceId] = useState('')
  const [amount, setAmount] = useState('')
  const [method, setMethod] = useState<'CASH' | 'BANK'>('CASH')
  const [bankChannel, setBankChannel] = useState('')
  const [refundDate, setRefundDate] = useState(new Date().toISOString().slice(0, 10))
  const [reason, setReason] = useState('')
  const [remarks, setRemarks] = useState('')
  const [paymentId, setPaymentId] = useState('')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  const load = async () => {
    const [refundResponse, invoiceResponse] = await Promise.all([api.get('/refunds'), api.get('/invoices')])
    setRefunds(Array.isArray(refundResponse.data.data) ? refundResponse.data.data : [])
    const invoiceData = invoiceResponse.data
    setInvoices(invoiceData.success ? invoiceData.data : Array.isArray(invoiceData) ? invoiceData : [])
  }

  useEffect(() => {
    load().catch((e) => console.error('Failed to load refunds', e))
  }, [])

  const selectedInvoice = invoices.find((invoice) => invoice.id === invoiceId)
  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase()
    if (!query) return refunds
    return refunds.filter((refund) =>
      [refund.refundNo, refund.invoice?.invoiceNo, refund.invoice?.client?.name, refund.reason]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(query)),
    )
  }, [refunds, search])

  const submit = async (event: React.FormEvent) => {
    event.preventDefault()
    setSaving(true)
    setError('')
    try {
      await api.post(`/refunds/invoice/${invoiceId}`, {
        amount: Number(amount),
        method,
        bankChannel: method === 'BANK' ? bankChannel : undefined,
        refundDate,
        reason,
        remarks,
        paymentId: paymentId || undefined,
      })
      setOpen(false)
      setAmount('')
      setReason('')
      setRemarks('')
      setPaymentId('')
      await load()
    } catch (e: any) {
      setError(e?.response?.data?.message || 'Unable to create refund')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="flex-1 p-8 bg-slate-50 overflow-y-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-slate-800 flex items-center gap-2">
            <Undo2 className="h-5 w-5 text-rose-500" /> Refunds
          </h1>
          <p className="text-xs text-slate-400 mt-1">Create and audit invoice refunds</p>
        </div>
        <button
          onClick={() => setOpen(true)}
          className="flex items-center gap-2 rounded-lg bg-rose-600 px-4 py-2 text-xs font-bold text-white"
        >
          <Plus className="h-4 w-4" /> New refund
        </button>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/60 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-slate-100">
          <div className="relative max-w-sm">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search refund, invoice or client..."
              className="w-full rounded-lg border border-slate-200 py-2 pl-9 pr-3 text-xs"
            />
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-3xs uppercase text-slate-400">
              <tr>
                <th className="px-6 py-4">Refund No</th>
                <th className="px-4 py-4">Invoice</th>
                <th className="px-4 py-4">Client</th>
                <th className="px-4 py-4">Date</th>
                <th className="px-4 py-4">Type</th>
                <th className="px-4 py-4 text-right">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((refund) => (
                <tr key={refund.id} className="text-slate-700">
                  <td className="px-6 py-4 font-bold">{refund.refundNo}</td>
                  <td className="px-4 py-4">{refund.invoice?.invoiceNo || '-'}</td>
                  <td className="px-4 py-4">{refund.invoice?.client?.name || '-'}</td>
                  <td className="px-4 py-4">{new Date(refund.refundDate).toLocaleDateString()}</td>
                  <td className="px-4 py-4">
                    <span className="rounded-full border border-rose-100 bg-rose-50 px-2.5 py-1 font-bold text-rose-700">
                      REFUND
                    </span>
                  </td>
                  <td className="px-4 py-4 text-right font-bold text-rose-600">
                    -৳{refund.amount.toLocaleString()}
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr><td colSpan={6} className="py-12 text-center text-slate-400">No refunds found</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <form onSubmit={submit} className="w-full max-w-lg space-y-4 rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-800">Create Refund</h2>
              <button type="button" onClick={() => setOpen(false)}><X className="h-4 w-4" /></button>
            </div>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <label className="col-span-2 space-y-1 font-semibold text-slate-600">
                Invoice
                <select required value={invoiceId} onChange={(e) => { setInvoiceId(e.target.value); setPaymentId('') }} className="w-full rounded-lg border p-2">
                  <option value="">Select invoice</option>
                  {invoices.map((invoice) => (
                    <option key={invoice.id} value={invoice.id}>
                      {invoice.invoiceNo} - {invoice.client?.name || 'Walk-In'}
                    </option>
                  ))}
                </select>
              </label>
              <label className="space-y-1 font-semibold text-slate-600">
                Amount
                <input required min="0.01" step="0.01" type="number" value={amount} onChange={(e) => setAmount(e.target.value)} className="w-full rounded-lg border p-2" />
              </label>
              <label className="space-y-1 font-semibold text-slate-600">
                Refund date
                <input required type="date" value={refundDate} onChange={(e) => setRefundDate(e.target.value)} className="w-full rounded-lg border p-2" />
              </label>
              <label className="space-y-1 font-semibold text-slate-600">
                Method
                <select value={method} onChange={(e) => setMethod(e.target.value as 'CASH' | 'BANK')} className="w-full rounded-lg border p-2">
                  <option value="CASH">Cash</option>
                  <option value="BANK">Bank</option>
                </select>
              </label>
              {method === 'BANK' && (
                <label className="space-y-1 font-semibold text-slate-600">
                  Bank channel
                  <input required value={bankChannel} onChange={(e) => setBankChannel(e.target.value)} className="w-full rounded-lg border p-2" />
                </label>
              )}
              {selectedInvoice?.payments && selectedInvoice.payments.length > 0 && (
                <label className="col-span-2 space-y-1 font-semibold text-slate-600">
                  Linked payment
                  <select value={paymentId} onChange={(e) => setPaymentId(e.target.value)} className="w-full rounded-lg border p-2">
                    <option value="">None</option>
                    {selectedInvoice.payments.map((payment) => (
                      <option key={payment.id} value={payment.id}>৳{payment.amount.toLocaleString()} - {new Date(payment.receivedDate).toLocaleDateString()}</option>
                    ))}
                  </select>
                </label>
              )}
              <label className="col-span-2 space-y-1 font-semibold text-slate-600">
                Reason
                <input value={reason} onChange={(e) => setReason(e.target.value)} className="w-full rounded-lg border p-2" />
              </label>
              <label className="col-span-2 space-y-1 font-semibold text-slate-600">
                Remarks
                <textarea value={remarks} onChange={(e) => setRemarks(e.target.value)} className="w-full rounded-lg border p-2" rows={2} />
              </label>
            </div>
            {error && <p className="text-xs font-semibold text-rose-600">{error}</p>}
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setOpen(false)} className="rounded-lg border px-4 py-2 text-xs font-semibold">Cancel</button>
              <button disabled={saving} type="submit" className="rounded-lg bg-rose-600 px-4 py-2 text-xs font-bold text-white disabled:opacity-50">
                {saving ? 'Saving...' : 'Create refund'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  )
}
