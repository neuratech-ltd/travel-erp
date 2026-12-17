import React, { useEffect, useMemo, useState } from 'react'
import { useForm } from 'react-hook-form'
import { User, Plane, Hotel, Ship, ShieldCheck, Save } from 'lucide-react'
import { Combobox, ComboboxContent, ComboboxEmpty, ComboboxInput, ComboboxItem, ComboboxList } from '../ui/combobox'
import SuccessPopup from '../common/SuccessPopup'
import { useCreateTourPackageInvoice } from '../../hooks/useInvoices'
import { getApiErrorMessage } from '../../hooks/apiResponse'
import { calculateTourPackageFinancials } from '../../../backend/modules/invoice/invoice.calculations'

interface TourPackageFormProps {
  loading: boolean
  employeesList: { id?: string; name: string }[]
  clientsList: { id: string; name: string }[]
  subFormTab: 'passport' | 'ticket' | 'accommodation' | 'visa' | 'billing'
  setSubFormTab: (tab: 'passport' | 'ticket' | 'accommodation' | 'visa' | 'billing') => void
  invoiceNo?: string
  salesDate?: string
  dueDate?: string
  paxName?: string
  passportNo?: string
  nationalId?: string
  contactNo?: string
  email?: string
  dob?: string
  dateOfIssue?: string
  dateOfExpiry?: string
  ticketNo?: string
  pnr?: string
  route?: string
  airline?: string
  journeyDate?: string
  returnDate?: string
  salePrice?: number
  costPrice?: number
  hotelName?: string
  hotelLocation?: string
  roomType?: string
  noOfFlights?: number
  hotelSalePrice?: number
  hotelCostPrice?: number
  visaCountry?: string
  visaCategory?: string
  visaNo?: string
  visaSalePrice?: number
  visaCostPrice?: number
  billingPaxQty?: number
  discountGiven?: number
  extraCharges?: number
  agentCommission?: number
}

const TourPackageForm = ({ loading, employeesList, clientsList, subFormTab, setSubFormTab }: TourPackageFormProps) => {
  const createInvoiceMutation = useCreateTourPackageInvoice()
  const {
    register,
    handleSubmit: validateForm,
    reset,
    formState: { errors },
  } = useForm<Record<string, string>>()
  const [ticketSalePrice, setTicketSalePrice] = useState(0)
  const [ticketCostPrice, setTicketCostPrice] = useState(0)
  const [hotelNights, setHotelNights] = useState(1)
  const [hotelSalePrice, setHotelSalePrice] = useState(0)
  const [hotelCostPrice, setHotelCostPrice] = useState(0)
  const [visaSalePrice, setVisaSalePrice] = useState(0)
  const [visaCostPrice, setVisaCostPrice] = useState(0)
  const [billingQty, setBillingQty] = useState(1)
  const [discount, setDiscount] = useState(0)
  const [extraFee, setExtraFee] = useState(0)
  const [agentCommission, setAgentCommission] = useState(0)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [successOpen, setSuccessOpen] = useState(false)
  const [successDetail, setSuccessDetail] = useState('')
  const [formError, setFormError] = useState('')

  const toStringValue = (value: FormDataEntryValue | null) => {
    if (value === null) {
      return ''
    }
    return String(value).trim()
  }

  const tourFinancials = useMemo(
    () =>
      calculateTourPackageFinancials({
        ticketSalePrice,
        ticketCostPrice,
        hotelSalePrice,
        hotelCostPrice,
        hotelNights,
        visaSalePrice,
        visaCostPrice,
        transportSalePrice: 0,
        transportCostPrice: 0,
        billingQty,
        discount,
        extraFee,
        agentCommission,
      }),
    [
      agentCommission,
      billingQty,
      discount,
      extraFee,
      hotelCostPrice,
      hotelNights,
      hotelSalePrice,
      ticketCostPrice,
      ticketSalePrice,
      visaCostPrice,
      visaSalePrice,
    ],
  )
  const {
    billingSubtotal,
    billingTotalCost,
    billingTotalProfit,
  } = tourFinancials

  useEffect(() => {
    if (!successOpen) {
      return
    }

    const timeout = window.setTimeout(() => setSuccessOpen(false), 2500)
    return () => window.clearTimeout(timeout)
  }, [successOpen])

  const submitForm = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setIsSubmitting(true)
    setFormError('')

    const form = e.currentTarget
    const formData = new FormData(form)

    const invoiceData = {
      clientName: toStringValue(formData.get('clientName')),
      salesBy: toStringValue(formData.get('salesBy')),
      invoiceNumber: toStringValue(formData.get('invoiceNo')),
      salesDate: toStringValue(formData.get('salesDate')),
      dueDate: toStringValue(formData.get('dueDate')),

      passportInfo: {
        paxName: toStringValue(formData.get('paxName')),
        passportNo: toStringValue(formData.get('passportNo')),
        nationalId: toStringValue(formData.get('nationalId')),
        contactNo: toStringValue(formData.get('contactNo')),
        email: toStringValue(formData.get('email')),
        dob: toStringValue(formData.get('dob')),
        dateOfIssue: toStringValue(formData.get('dateOfIssue')),
        dateOfExpiry: toStringValue(formData.get('dateOfExpiry')),
      },

      ticketInfo: {
        ticketNo: toStringValue(formData.get('ticketNo')),
        pnr: toStringValue(formData.get('pnr')),
        route: toStringValue(formData.get('route')),
        airline: toStringValue(formData.get('airline')),
        journeyDate: toStringValue(formData.get('journeyDate')),
        returnDate: toStringValue(formData.get('returnDate')),
        salePrice: ticketSalePrice,
        costPrice: ticketCostPrice,
      },

      accommodation: {
        hotelName: toStringValue(formData.get('hotelName')),
        hotelLocation: toStringValue(formData.get('hotelLocation')),
        roomType: toStringValue(formData.get('roomType')),
        nights: hotelNights,
        salePrice: hotelSalePrice,
        costPrice: hotelCostPrice,
      },

      visaInfo: {
        country: toStringValue(formData.get('visaCountry')),
        visaCategory: toStringValue(formData.get('visaCategory')),
        visaNo: toStringValue(formData.get('visaNo')),
        salePrice: visaSalePrice,
        costPrice: visaCostPrice,
      },

      billing: {
        billingQty,
        discount,
        extraFee,
        agentCommission,
      },
    }

    try {
      const result = await createInvoiceMutation.mutateAsync(invoiceData)
      const savedNetTotal = result.totalClientPrice
      if (typeof savedNetTotal !== 'number' || !Number.isFinite(savedNetTotal)) {
        throw new Error('Invoice response did not include the saved net total')
      }
      setSuccessDetail(
        `Invoice ${result.invoiceNo || invoiceData.invoiceNumber} saved with ৳${savedNetTotal.toFixed(2)} net total.`,
      )
      setSuccessOpen(true)
      form.reset()
      reset()
      setTicketSalePrice(0)
      setTicketCostPrice(0)
      setHotelNights(1)
      setHotelSalePrice(0)
      setHotelCostPrice(0)
      setVisaSalePrice(0)
      setVisaCostPrice(0)
      setBillingQty(1)
      setDiscount(0)
      setExtraFee(0)
      setAgentCommission(0)
    } catch (error) {
      console.error('Error creating invoice:', error)
      setFormError(getApiErrorMessage(error, 'Failed to save tour package.'))
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleSubmit = validateForm(
    (_values, event) => {
      if (event) void submitForm(event as React.FormEvent<HTMLFormElement>)
    },
    (formErrors) => {
      const message = Object.values(formErrors).find((fieldError) => fieldError?.message)?.message
      setFormError(typeof message === 'string' ? message : 'Please correct the highlighted form fields.')
    },
  )

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-6">
      <SuccessPopup
        open={successOpen}
        title="Tour package saved"
        message="The tour package invoice was created successfully."
        detail={successDetail}
        onClose={() => setSuccessOpen(false)}
      />

      <div className="bg-white p-6 rounded-2xl border border-slate-200/60 grid grid-cols-1 md:grid-cols-5 gap-4 text-xs">
        <div>
          <label className="block text-slate-500 font-bold mb-1">Search Client *</label>
          <Combobox items={clientsList}>
            <ComboboxInput {...register('clientName', { required: 'Client is required.' })} placeholder="Select a client" />
            <ComboboxContent>
              <ComboboxEmpty>No items found.</ComboboxEmpty>
              <ComboboxList>
                {(item) => (
                  <ComboboxItem key={item.id} value={item.name}>
                    {item.name}
                  </ComboboxItem>
                )}
              </ComboboxList>
            </ComboboxContent>
          </Combobox>
        </div>
        <div>
          <label className="block text-slate-500 font-bold mb-1">Sales By</label>
          <select
            name="salesBy"
            // value={salesBy}
            // onChange={(e) => setSalesBy(e.target.value)}
            className="w-full border border-slate-200 rounded-lg p-2 bg-slate-50 text-slate-800 outline-none"
          >
            <option value="Select Employee">Select Employee</option>
            {employeesList.map((emp) => (
              <option key={emp.id} value={emp.name}>
                {emp.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-slate-500 font-bold mb-1">Invoice No *</label>
          <input
            type="text"
            {...register('invoiceNo', { required: 'Invoice number is required.' })}
            // value={invoiceNumber}
            // onChange={(e) => setInvoiceNumber(e.target.value)}
            className="w-full border border-slate-200 rounded-lg p-2 bg-slate-50 text-slate-800 font-semibold outline-none"
            required
          />
        </div>
        {(formError || errors.clientName || errors.invoiceNo) && (
          <p className="text-xs font-semibold text-rose-600" role="alert">
            {formError || errors.clientName?.message || errors.invoiceNo?.message}
          </p>
        )}
        <div>
          <label className="block text-slate-500 font-bold mb-1">Sales Date</label>
          <input
            type="date"
            name="salesDate"
            //value={salesDate}
            //onChange={(e) => setSalesDate(e.target.value)}
            className="w-full border border-slate-200 rounded-lg p-2 bg-slate-50 text-slate-800 outline-none"
          />
        </div>
        <div>
          <label className="block text-slate-500 font-bold mb-1">Due Date</label>
          <input
            type="date"
            name="dueDate"
            //value={dueDate}
            //onChange={(e) => setDueDate(e.target.value)}
            className="w-full border border-slate-200 rounded-lg p-2 bg-slate-50 text-slate-800 outline-none"
          />
        </div>
      </div>

      {/* Subform Tab Selector */}
      <div className="flex border-b border-slate-200 gap-1 text-xs">
        <button
          type="button"

          onClick={() => setSubFormTab('passport')}
          className={`px-4 py-2 font-bold cursor-pointer border-b-2 ${subFormTab === 'passport' ? 'border-emerald-500 text-emerald-600' : 'border-transparent text-slate-500 hover:text-slate-800'}`}
        >
          Passport Details
        </button>
        <button
          type="button"
          onClick={() => setSubFormTab('ticket')}
          className={`px-4 py-2 font-bold cursor-pointer border-b-2 ${subFormTab === 'ticket' ? 'border-emerald-500 text-emerald-600' : 'border-transparent text-slate-500 hover:text-slate-800'}`}
        >
          Flights Information
        </button>
        <button
          type="button"
          onClick={() => setSubFormTab('accommodation')}
          className={`px-4 py-2 font-bold cursor-pointer border-b-2 ${subFormTab === 'accommodation' ? 'border-emerald-500 text-emerald-600' : 'border-transparent text-slate-500 hover:text-slate-800'}`}
        >
          Accommodation
        </button>
        <button
          type="button"
          onClick={() => setSubFormTab('visa')}
          className={`px-4 py-2 font-bold cursor-pointer border-b-2 ${subFormTab === 'visa' ? 'border-emerald-500 text-emerald-600' : 'border-transparent text-slate-500 hover:text-slate-800'}`}
        >
          Visa Services
        </button>
        <button
          type="button"
          onClick={() => setSubFormTab('billing')}
          className={`px-4 py-2 font-bold cursor-pointer border-b-2 ${subFormTab === 'billing' ? 'border-emerald-500 text-emerald-600' : 'border-transparent text-slate-500 hover:text-slate-800'}`}
        >
          Billing Ledger
        </button>
      </div>

      {/* Subform content */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200/60 shadow-sm min-h-64">
        <div className={`${subFormTab === 'passport' ? 'block' : 'hidden'} space-y-4 text-xs animate-fade-in`}>
          <h3 className="font-bold text-slate-700 flex items-center gap-1.5">
            <User className="h-4 w-4 text-emerald-500" /> Primary Passport Information
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <label className="block text-slate-500 font-bold mb-1">Pax Name</label>
              <input
                type="text"
                name="paxName"
                // value={paxName}
                // onChange={(e) => setPaxName(e.target.value)}
                className="w-full border border-slate-200 rounded-lg p-2 outline-none"
              />
            </div>
            <div>
              <label className="block text-slate-500 font-bold mb-1">Passport No</label>
              <input
                type="text"
                name="passportNo"
                // value={passportNo}
                // onChange={(e) => setPassportNo(e.target.value)}
                className="w-full border border-slate-200 rounded-lg p-2 outline-none"
              />
            </div>
            <div>
              <label className="block text-slate-500 font-bold mb-1">National ID</label>
              <input
                type="text"
                name="nationalId"
                // value={nationalId}
                // onChange={(e) => setNationalId(e.target.value)}
                className="w-full border border-slate-200 rounded-lg p-2 outline-none"
              />
            </div>
            <div>
              <label className="block text-slate-500 font-bold mb-1">Contact No</label>
              <input
                type="text"
                name="contactNo"
                // value={contactNo}
                // onChange={(e) => setContactNo(e.target.value)}
                className="w-full border border-slate-200 rounded-lg p-2 outline-none"
              />
            </div>
            <div>
              <label className="block text-slate-500 font-bold mb-1">Email</label>
              <input
                type="email"
                name="email"
                // value={email}
                // onChange={(e) => setEmail(e.target.value)}
                className="w-full border border-slate-200 rounded-lg p-2 outline-none"
              />
            </div>
            <div>
              <label className="block text-slate-500 font-bold mb-1">DOB</label>
              <input
                type="date"
                name="dob"
                // value={dob}
                // onChange={(e) => setDob(e.target.value)}
                className="w-full border border-slate-200 rounded-lg p-2 outline-none"
              />
            </div>
            <div>
              <label className="block text-slate-500 font-bold mb-1">Date of Issue</label>
              <input
                type="date"
                name="dateOfIssue"
                // value={doi}
                // onChange={(e) => setDoi(e.target.value)}
                className="w-full border border-slate-200 rounded-lg p-2 outline-none"
              />
            </div>
            <div>
              <label className="block text-slate-500 font-bold mb-1">Date of Expire</label>
              <input
                type="date"
                name="dateOfExpiry"
                // value={doe}
                // onChange={(e) => setDoe(e.target.value)}
                className="w-full border border-slate-200 rounded-lg p-2 outline-none"
              />
            </div>
          </div>
        </div>

        <div className={`${subFormTab === 'ticket' ? 'block' : 'hidden'} space-y-4 text-xs animate-fade-in`}>
          <h3 className="font-bold text-slate-700 flex items-center gap-1.5">
            <Plane className="h-4 w-4 text-emerald-500" /> Package Flight Connections
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <label className="block text-slate-500 font-bold mb-1">Ticket No</label>
              <input
                type="text"
                name="ticketNo"
                // value={tktNo}
                // onChange={(e) => setTktNo(e.target.value)}
                className="w-full border border-slate-200 rounded-lg p-2 outline-none"
              />
            </div>
            <div>
              <label className="block text-slate-500 font-bold mb-1">PNR</label>
              <input
                type="text"
                name="pnr"
                // value={tktPnr}
                // onChange={(e) => setTktPnr(e.target.value)}
                className="w-full border border-slate-200 rounded-lg p-2 outline-none"
              />
            </div>
            <div>
              <label className="block text-slate-500 font-bold mb-1">Route / Sector</label>
              <input
                type="text"
                name="route"
                // value={tktRoute}
                // onChange={(e) => setTktRoute(e.target.value)}
                className="w-full border border-slate-200 rounded-lg p-2 outline-none"
              />
            </div>
            <div>
              <label className="block text-slate-500 font-bold mb-1">Airline</label>
              <input
                type="text"
                name="airline"
                // value={tktAirline}
                // onChange={(e) => setTktAirline(e.target.value)}
                className="w-full border border-slate-200 rounded-lg p-2 outline-none"
              />
            </div>
            <div>
              <label className="block text-slate-500 font-bold mb-1">Journey Date</label>
              <input
                type="date"
                name="journeyDate"
                // value={tktJourneyDate}
                // onChange={(e) => setTktJourneyDate(e.target.value)}
                className="w-full border border-slate-200 rounded-lg p-2 outline-none"
              />
            </div>
            <div>
              <label className="block text-slate-500 font-bold mb-1">Return Date</label>
              <input
                type="date"
                name="returnDate"
                // value={tktReturnDate}
                // onChange={(e) => setTktReturnDate(e.target.value)}
                className="w-full border border-slate-200 rounded-lg p-2 outline-none"
              />
            </div>
            <div>
              <label className="block text-slate-500 font-bold mb-1">Sale Price</label>
              <input
                type="number"
                name="salePrice"
                onChange={(e) => setTicketSalePrice(Number(e.target.value) || 0)}
                className="w-full border border-slate-200 rounded-lg p-2 outline-none"
              />
            </div>
            <div>
              <label className="block text-slate-500 font-bold mb-1">Cost Price (Buy)</label>
              <input
                type="number"
                name="costPrice"
                onChange={(e) => setTicketCostPrice(Number(e.target.value) || 0)}
                className="w-full border border-slate-200 rounded-lg p-2 outline-none"
              />
            </div>
          </div>
        </div>

        <div className={`${subFormTab === 'accommodation' ? 'block' : 'hidden'} space-y-4 text-xs animate-fade-in`}>
          <h3 className="font-bold text-slate-700 flex items-center gap-1.5">
            <Hotel className="h-4 w-4 text-emerald-500" /> Accommodation Staying
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <label className="block text-slate-500 font-bold mb-1">Hotel Name</label>
              <input
                type="text"
                name="hotelName"
                // value={hotelName}
                // onChange={(e) => setHotelName(e.target.value)}
                className="w-full border border-slate-200 rounded-lg p-2 outline-none"
              />
            </div>
            <div>
              <label className="block text-slate-500 font-bold mb-1">Hotel Location</label>
              <input
                type="text"
                name="hotelLocation"
                // value={hotelLocation}
                // onChange={(e) => setHotelLocation(e.target.value)}
                className="w-full border border-slate-200 rounded-lg p-2 outline-none"
              />
            </div>
            <div>
              <label className="block text-slate-500 font-bold mb-1">Room Type</label>
              <input
                type="text"
                name="roomType"
                // value={roomType}
                // onChange={(e) => setRoomType(e.target.value)}
                className="w-full border border-slate-200 rounded-lg p-2 outline-none"
              />
            </div>
            <div>
              <label className="block text-slate-500 font-bold mb-1">No of Nights</label>
              <input
                type="number"
                name="nights"
                min={1}
                defaultValue={1}
                onChange={(e) => setHotelNights(Number(e.target.value) || 1)}
                className="w-full border border-slate-200 rounded-lg p-2 outline-none"
              />
            </div>
            <div>
              <label className="block text-slate-500 font-bold mb-1">Hotel Sale Price</label>
              <input
                type="number"
                name="hotelSalePrice"
                onChange={(e) => setHotelSalePrice(Number(e.target.value) || 0)}
                className="w-full border border-slate-200 rounded-lg p-2 outline-none"
              />
            </div>
            <div>
              <label className="block text-slate-500 font-bold mb-1">Hotel Cost Price</label>
              <input
                type="number"
                name="hotelCostPrice"
                onChange={(e) => setHotelCostPrice(Number(e.target.value) || 0)}
                className="w-full border border-slate-200 rounded-lg p-2 outline-none"
              />
            </div>
          </div>
        </div>

        <div className={`${subFormTab === 'visa' ? 'block' : 'hidden'} space-y-4 text-xs animate-fade-in`}>
          <h3 className="font-bold text-slate-700 flex items-center gap-1.5">
            <Ship className="h-4 w-4 text-emerald-500" /> Visa Services
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <label className="block text-slate-500 font-bold mb-1">Visa Country</label>
              <input
                type="text"
                name="visaCountry"
                // value={visaCountry}
                // onChange={(e) => setVisaCountry(e.target.value)}
                className="w-full border border-slate-200 rounded-lg p-2 outline-none"
              />
            </div>
            <div>
              <label className="block text-slate-500 font-bold mb-1">Visa Category</label>
              <input
                type="text"
                name="visaCategory"
                // value={visaCategory}
                // onChange={(e) => setVisaCategory(e.target.value)}
                className="w-full border border-slate-200 rounded-lg p-2 outline-none"
              />
            </div>
            <div>
              <label className="block text-slate-500 font-bold mb-1">Visa No / Ref</label>
              <input
                type="text"
                name="visaNo"
                // value={visaNo}
                // onChange={(e) => setVisaNo(e.target.value)}
                className="w-full border border-slate-200 rounded-lg p-2 outline-none"
              />
            </div>
            <div>
              <label className="block text-slate-500 font-bold mb-1">Visa Sale Price</label>
              <input
                type="number"
                name="visaSalePrice"
                onChange={(e) => setVisaSalePrice(Number(e.target.value) || 0)}
                className="w-full border border-slate-200 rounded-lg p-2 outline-none"
              />
            </div>
            <div>
              <label className="block text-slate-500 font-bold mb-1">Visa Cost Price</label>
              <input
                type="number"
                name="visaCostPrice"
                onChange={(e) => setVisaCostPrice(Number(e.target.value) || 0)}
                className="w-full border border-slate-200 rounded-lg p-2 outline-none"
              />
            </div>
          </div>
        </div>

        <div className={`${subFormTab === 'billing' ? 'block' : 'hidden'} space-y-6 text-xs animate-fade-in`}>
          <h3 className="font-bold text-slate-700 flex items-center gap-1.5">
            <ShieldCheck className="h-4 w-4 text-emerald-500" /> Billing Ledger Summary
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <label className="block text-slate-500 font-bold mb-1">Billing Pax Quantity</label>
              <input
                type="number"
                name="billingQty"
                min={1}
                defaultValue={1}
                onChange={(e) => setBillingQty(Math.max(1, Number(e.target.value) || 1))}
                className="w-full border border-slate-200 rounded-lg p-2 outline-none font-bold"
              />
            </div>
            <div>
              <label className="block text-slate-500 font-bold mb-1">Discount Given</label>
              <input
                type="number"
                name="discount"
                onChange={(e) => setDiscount(Number(e.target.value) || 0)}
                className="w-full border border-slate-200 rounded-lg p-2 outline-none"
              />
            </div>
            <div>
              <label className="block text-slate-500 font-bold mb-1">Extra Fee / Surcharge</label>
              <input
                type="number"
                name="extraFee"
                onChange={(e) => setExtraFee(Number(e.target.value) || 0)}
                className="w-full border border-slate-200 rounded-lg p-2 outline-none"
              />
            </div>
            <div>
              <label className="block text-slate-500 font-bold mb-1">Agent Commissions</label>
              <input
                type="number"
                name="agentCommission"
                onChange={(e) => setAgentCommission(Number(e.target.value) || 0)}
                className="w-full border border-slate-200 rounded-lg p-2 outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 border-t border-slate-100 pt-6">
            <div className="p-4 bg-slate-50 border border-slate-100 rounded-xl text-center">
              <span className="block text-4xs font-bold text-slate-400 uppercase">Aggregated Cost (Buy)</span>
              <span className="text-sm font-black text-slate-700">৳{billingTotalCost.toFixed(2)}</span>
            </div>
            <div className="p-4 bg-slate-50 border border-slate-100 rounded-xl text-center">
              <span className="block text-4xs font-bold text-slate-400 uppercase">Aggregated Sales Price</span>
              <span className="text-sm font-black text-slate-700">৳{billingSubtotal.toFixed(2)}</span>
            </div>
            <div className="p-4 bg-emerald-50 border border-emerald-100 rounded-xl text-center">
              <span className="block text-4xs font-bold text-emerald-500 uppercase">Consolidated Margin</span>
              <span className="text-sm font-black text-emerald-700">৳{billingTotalProfit.toFixed(2)}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Form Actions */}
      <div className="flex items-center justify-end gap-3 pb-8">
        <button
          type="button"
          // onClick={() => onNavigateToTab('dashboard')}
          className="px-6 py-2.5 border border-slate-200 bg-white text-slate-600 rounded-xl text-xs font-bold cursor-pointer transition-all hover:bg-slate-50"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={loading || isSubmitting}
          className="flex items-center gap-1.5 px-8 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold cursor-pointer transition-all shadow-lg shadow-emerald-500/20"
        >
          <Save className="h-4 w-4" />
          {isSubmitting ? 'Assembling Tour...' : 'Save Packaged Tour Invoice'}
        </button>
      </div>
    </form>
  )
}

export default TourPackageForm
