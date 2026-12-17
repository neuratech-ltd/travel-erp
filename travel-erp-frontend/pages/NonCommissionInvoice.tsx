import { Coins } from 'lucide-react'
import TitleCard from '../components/common/TitleCard'
import NonCommissionForm from '../components/forms/NonCommissionForm'
import { useClients } from '../hooks/useClients'
import { useEmployees } from '../hooks/useEmployees'

export default function NonCommissionInvoice() {
  const { data: employeesList = [] } = useEmployees()
  const { data: clientsList = [] } = useClients()

  return (
    <div id="non-commission-container" className="flex-1 p-8 bg-slate-50 overflow-y-auto space-y-6">
      <div
        id="nc-header"
        className="bg-white p-6 rounded-2xl border border-slate-200/60 flex flex-col md:flex-row md:items-center md:justify-between gap-4"
      >
        <TitleCard
          icon={<Coins className="h-5 w-5 text-indigo-500 animate-bounce" />}
          title="CREATE NON-COMMISSION INVOICE"
          description="Logs Net-Rate tickets, consolidates markups, and tracks booking files"
        />
      </div>

      <NonCommissionForm clientsList={clientsList} employeesList={employeesList} />
    </div>
  )
}
