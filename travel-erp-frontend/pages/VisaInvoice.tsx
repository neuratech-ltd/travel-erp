import React, { useEffect, useState } from 'react'
import { Ship } from 'lucide-react'
import TitleCard from '../components/common/TitleCard'
import VisaBookingForm from '../components/forms/VisaBookingForm'
import { api } from '../lib/api'

export default function VisaInvoice() {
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
        console.error('Failed to load visa form data:', error)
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
          icon={<Ship className="h-5 w-5 text-indigo-500" />}
          title="CREATE VISA SERVICE INVOICE"
          description="Create a standalone visa processing voucher"
        />
      </div>
      <VisaBookingForm loading={loading} employeesList={employeesList} clientsList={clientsList} />
    </div>
  )
}
