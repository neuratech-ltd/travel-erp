import React from 'react'
import { User, Plane, Hotel, ShieldCheck, Users } from 'lucide-react'
import {
  Accommodation,
  Billing,
  InvoiceContact,
  InvoiceType,
  Passenger,
  PassportInfo,
  TicketInfo,
  VisaInfo,
} from '../../types'

interface ExpandedDetailsProps {
  inv: {
    type?: InvoiceType
    payments?: {
      id: string
      amount: number
      method: 'CASH' | 'BANK'
      bankChannel?: string
      receivedDate: string
      remarks?: string
    }[]
    originalInvoiceNo?: string
    passengers?: Passenger[]
    passportInfo?: PassportInfo
    client?: InvoiceContact
    reference?: InvoiceContact
    ticketInfo?: TicketInfo
    visaInfo?: VisaInfo
    accommodation?: Accommodation
    billing?: Billing
  }
}

const ExpandedDetails = ({ inv }: ExpandedDetailsProps) => {
  const passengers = inv.passengers ?? []

  return (
    <tr className="bg-slate-50/60">
      <td colSpan={9} className="p-6 border-t border-b border-slate-200/50">
        <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-inner grid grid-cols-1 md:grid-cols-2 gap-6 text-xs animate-fade-in">
          <div className="space-y-4">
            <h4 className="font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5 border-b border-slate-100 pb-2">
              <User className="h-4 w-4 text-emerald-500" />
              Client File
            </h4>

            <div className="grid grid-cols-2 gap-x-4 gap-y-2">
              <div>
                <span className="text-slate-400 block font-medium">Client Name:</span>{' '}
                <span className="font-bold text-slate-800">{inv.client?.name || 'Walk-In Customer'}</span>
              </div>
              <div>
                <span className="text-slate-400 block font-medium">Reference By:</span>{' '}
                <span className="font-semibold text-slate-800">{inv.reference?.name || 'N/A'}</span>
              </div>
              <div>
                <span className="text-slate-400 block font-medium">Address:</span>{' '}
                <span className="text-slate-700">{inv.client?.address || 'N/A'}</span>
              </div>
              <div>
                <span className="text-slate-400 block font-medium">Contact Phone No:</span>{' '}
                <span className="text-slate-700">{inv.client?.phone || 'N/A'}</span>
              </div>
              <div className="col-span-2">
                <span className="text-slate-400 block font-medium">Email Address:</span>{' '}
                <span className="text-slate-700">{inv.client?.email || 'N/A'}</span>
              </div>
            </div>
            {inv.originalInvoiceNo && (
              <div className="rounded-lg bg-indigo-50 border border-indigo-100 p-3">
                <span className="text-indigo-500 block font-medium">Original Invoice No:</span>
                <span className="font-bold text-indigo-900">{inv.originalInvoiceNo}</span>
              </div>
            )}

            {passengers.length > 0 && (
              <div className="mt-4 pt-4 border-t border-slate-100 space-y-3">
                <h4 className="font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5 pb-1">
                  <Users className="h-4 w-4 text-emerald-500" />
                  Passengers ({passengers.length})
                </h4>

                {passengers.map((pax, idx) => (
                  <div key={idx} className="bg-slate-50 rounded-xl border border-slate-100 p-3 space-y-2">
                    <div className="grid grid-cols-2 gap-x-4 gap-y-1.5">
                      <div>
                        <span className="text-slate-400 block font-medium">Passenger Name:</span>{' '}
                        <span className="font-bold text-slate-800">{pax.paxName}</span>
                      </div>
                      <div>
                        <span className="text-slate-400 block font-medium">Passport Number:</span>{' '}
                        <span className="font-semibold text-slate-800 font-mono uppercase">
                          {pax.passportNo || 'N/A'}
                        </span>
                      </div>
                      {inv.type === 'VISA' && (
                        <>
                          {pax.dob && (
                            <div>
                              <span className="text-slate-400 block font-medium">Date of Birth:</span>{' '}
                              <span className="text-slate-700">{pax.dob}</span>
                            </div>
                          )}
                          {pax.contactNo && (
                            <div>
                              <span className="text-slate-400 block font-medium">Contact Number:</span>{' '}
                              <span className="text-slate-700">{pax.contactNo}</span>
                            </div>
                          )}
                          {pax.email && (
                            <div className="col-span-2">
                              <span className="text-slate-400 block font-medium">Email:</span>{' '}
                              <span className="text-slate-700">{pax.email}</span>
                            </div>
                          )}
                          {pax.passportIssueDate && (
                            <div>
                              <span className="text-slate-400 block font-medium">Passport Issue Date:</span>{' '}
                              <span className="text-slate-700">{pax.passportIssueDate}</span>
                            </div>
                          )}
                          {pax.passportExpiryDate && (
                            <div>
                              <span className="text-slate-400 block font-medium">Passport Expiry Date:</span>{' '}
                              <span className="text-slate-700">{pax.passportExpiryDate}</span>
                            </div>
                          )}
                        </>
                      )}
                      {pax.pnr && (
                        <div>
                          <span className="text-slate-400 block font-medium">PNR:</span>{' '}
                          <span className="text-slate-800 font-mono font-bold uppercase">{pax.pnr}</span>
                        </div>
                      )}
                      {pax.ticketNo && (
                        <div>
                          <span className="text-slate-400 block font-medium">
                            {inv.type === 'REISSUE' ? 'New Ticket No:' : 'Ticket No:'}
                          </span>{' '}
                          <span className="text-slate-800 font-mono font-medium">{pax.ticketNo}</span>
                        </div>
                      )}
                      {pax.originalTicketNo && (
                        <div>
                          <span className="text-slate-400 block font-medium">Original Ticket No:</span>{' '}
                          <span className="text-slate-800 font-mono font-medium">{pax.originalTicketNo}</span>
                        </div>
                      )}
                      {pax.route && (
                        <div>
                          <span className="text-slate-400 block font-medium">Route / Sector:</span>{' '}
                          <span className="text-slate-800 font-bold font-mono text-xs">{pax.route}</span>
                        </div>
                      )}
                      {pax.journeyDate && (
                        <div>
                          <span className="text-slate-400 block font-medium">Journey Date:</span>{' '}
                          <span className="text-slate-700">{pax.journeyDate}</span>
                        </div>
                      )}
                      {pax.returnDate && (
                        <div>
                          <span className="text-slate-400 block font-medium">Return Date:</span>{' '}
                          <span className="text-slate-700">{pax.returnDate}</span>
                        </div>
                      )}
                    </div>

                    <div className="flex justify-between border-t border-dashed border-slate-200 pt-1.5 text-2xs font-semibold">
                      <span className="text-slate-500">
                        Base ৳{(pax.baseFare ?? 0).toLocaleString()} · AIT ৳{(pax.aitTax ?? 0).toLocaleString()}
                      </span>
                      <span className="text-emerald-600 font-bold">Profit ৳{(pax.profit ?? 0).toLocaleString()}</span>
                    </div>
                    {(pax.penalties !== undefined ||
                      pax.fareDifference !== undefined ||
                      pax.taxDifference !== undefined) && (
                      <div className="border-t border-dashed border-slate-200 pt-1.5 text-2xs text-slate-500">
                        Penalty ৳{(pax.penalties ?? 0).toLocaleString()} · Fare difference ৳
                        {(pax.fareDifference ?? 0).toLocaleString()} · Tax difference ৳
                        {(pax.taxDifference ?? 0).toLocaleString()}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="space-y-4">
            {inv.accommodation && inv.accommodation.hotelName && (
              <div className="space-y-2">
                <h4 className="font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5 pb-1 border-b border-slate-100">
                  <Hotel className="h-4 w-4 text-emerald-500" />
                  Accommodation Stay
                </h4>
                <div className="grid grid-cols-2 gap-x-4 gap-y-2">
                  <div>
                    <span className="text-slate-400 block font-medium">Hotel Staying:</span>{' '}
                    <span className="font-bold text-slate-800">{inv.accommodation.hotelName}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block font-medium">Location:</span>{' '}
                    <span className="text-slate-800">{inv.accommodation.hotelLocation}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block font-medium">Room Category:</span>{' '}
                    <span className="text-slate-800">{inv.accommodation.roomType}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block font-medium">Nights:</span>{' '}
                    <span className="text-slate-800 font-bold">{inv.accommodation.nights} Nights</span>
                  </div>
                </div>
              </div>
            )}

            {inv.visaInfo && inv.visaInfo.visaNo && (
              <div className="space-y-2 pt-2 border-t border-slate-100">
                <h4 className="font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5 pb-1">
                  <ShieldCheck className="h-4 w-4 text-emerald-500" />
                  Visa Coordination Status
                </h4>
                <div className="grid grid-cols-2 gap-x-4 gap-y-2">
                  <div>
                    <span className="text-slate-400 block font-medium">Country Applied:</span>{' '}
                    <span className="text-slate-800 font-bold">{inv.visaInfo.country}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block font-medium">Visa Reference:</span>{' '}
                    <span className="text-slate-800 font-mono font-semibold">{inv.visaInfo.visaNo}</span>
                  </div>
                </div>
              </div>
            )}

            {inv.billing && (
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-100 space-y-1">
                <p className="font-bold text-slate-700 uppercase tracking-widest text-4xs">Financial Ledger Summary</p>
                <div className="flex justify-between">
                  <span>Flights & Hotel Base:</span>{' '}
                  <span className="font-mono">৳{(inv.billing.subTotal || 0).toLocaleString()}</span>
                </div>
                <div className="flex justify-between">
                  <span>Voucher Fees:</span>{' '}
                  <span className="font-mono">+৳{(inv.billing.extraFee || 0).toLocaleString()}</span>
                </div>
                <div className="flex justify-between text-rose-500">
                  <span>Special Discounts:</span>{' '}
                  <span className="font-mono">-৳{(inv.billing.discount || 0).toLocaleString()}</span>
                </div>
                <div className="flex justify-between border-t border-dashed border-slate-200 pt-1 font-bold">
                  <span>Total Paid Amount:</span>{' '}
                  <span className="text-slate-800 font-mono">৳{(inv.billing.netTotal || 0).toLocaleString()}</span>
                </div>
              </div>
            )}

            <div className="bg-blue-50/50 p-4 rounded-xl border border-blue-100/70 space-y-2">
              <p className="font-bold text-blue-800 uppercase tracking-widest text-4xs">Payment Receipts</p>
              {inv.payments?.length ? (
                inv.payments.map((payment) => (
                  <div
                    key={payment.id}
                    className="flex items-center justify-between border-b border-blue-100 pb-1 text-2xs"
                  >
                    <span className="text-slate-600">
                      {new Date(payment.receivedDate).toLocaleDateString()} ·{' '}
                      {payment.method === 'BANK' ? payment.bankChannel : 'Cash'}
                    </span>
                    <span className="font-bold text-blue-800">৳{payment.amount.toLocaleString()}</span>
                  </div>
                ))
              ) : (
                <p className="text-2xs text-slate-500">No payment receipts recorded.</p>
              )}
            </div>
          </div>
        </div>
      </td>
    </tr>
  )
}

export default ExpandedDetails
