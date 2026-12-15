import React, { useEffect, useState } from 'react'
import { Hotel } from 'lucide-react'
import TitleCard from '../components/common/TitleCard'
import HotelBookingForm from '../components/forms/HotelBookingForm'
import { api } from '../lib/api'

export default function HotelInvoice() {
  const [loading, setLoading] = useState(true)
  const [employeesList, setEmployeesList] = useState<any[]>([])
  const [clientsList, setClientsList] = useState<any[]>([])

  useEffect(() => {
    const loadData = async () => {
      try {
        const [employeesResponse, clientsResponse] = await Promise.all([
          api.get('/employees'),
          api.get('/clients'),
        ])
        if (employeesResponse.data.success) setEmployeesList(employeesResponse.data.data)
        if (clientsResponse.data.success) setClientsList(clientsResponse.data.data)
      } catch (error) {
        console.error('Failed to load hotel form data:', error)
      } finally {
        setLoading(false)
      }
    }
    loadData()
  }, [])

  return (
    <div className="flex-1 p-8 bg-slate-50 overflow-y-auto space-y-6 animate-fade-in">
      <div className="bg-white p-6 rounded-2xl border border-slate-200/60">
        <TitleCard
          icon={<Hotel className="h-5 w-5 text-indigo-500" />}
          title="CREATE HOTEL BOOKING INVOICE"
          description="Create a standalone hotel and accommodation voucher"
        />
      </div>
      <HotelBookingForm loading={loading} employeesList={employeesList} clientsList={clientsList} />
    </div>
  )
}
