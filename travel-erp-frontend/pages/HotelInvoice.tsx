import { Hotel } from 'lucide-react'
import TitleCard from '../components/common/TitleCard'
import HotelBookingForm from '../components/forms/HotelBookingForm'
import { useClients } from '../hooks/useClients'
import { useEmployees } from '../hooks/useEmployees'

export default function HotelInvoice() {
  const { data: employeesList = [], isLoading: employeesLoading } = useEmployees()
  const { data: clientsList = [], isLoading: clientsLoading } = useClients()
  const loading = employeesLoading || clientsLoading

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
