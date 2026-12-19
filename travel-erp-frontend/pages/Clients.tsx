import { useMemo, useState } from 'react'
import { Plus, Search, RefreshCw } from 'lucide-react'
import DataTable from '../components/client/DataTable'
import { getClientColumns, ClientColumnsProps } from '../components/client/ClientColums'
import AddClientModal from '../components/client/AddClientModal'
import EditClientModal from '../components/client/EditClientModal'
import { useClients, useDeleteClient } from '../hooks/useClients'
import { getApiErrorMessage } from '../hooks/apiResponse'

export default function Clients() {
  const { data: clients = [], refetch, isLoading, error } = useClients()
  const deleteClient = useDeleteClient()
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [isEditModalOpen, setIsEditModalOpen] = useState(false)
  const [selectedClientId, setSelectedClientId] = useState<string | undefined>(undefined)
  const [searchTerm, setSearchTerm] = useState('')

  const filteredClients = useMemo(() => {
    const query = searchTerm.trim().toLocaleLowerCase()
    if (!query) return clients

    return clients.filter((client) =>
      [client.name, client.email, client.passportNumber, client.phone, client.address]
        .some((value) => value?.toLocaleLowerCase().includes(query)),
    )
  }, [clients, searchTerm])

  const handleEdit = (client: ClientColumnsProps) => {
    setSelectedClientId(client.id)
    setIsEditModalOpen(true)
  }

  const handleDelete = async (client: ClientColumnsProps) => {
    if (!window.confirm(`Delete client ${client.name}? Clients with invoice history cannot be deleted.`)) return
    try {
      await deleteClient.mutateAsync(client.id)
    } catch (deleteError) {
      window.alert(getApiErrorMessage(deleteError, 'Unable to delete client.'))
    }
  }

  const columns = getClientColumns({ onEdit: handleEdit, onDelete: handleDelete })

  return (
    <div id="employees-container" className="flex-1 p-6 bg-slate-50 overflow-y-auto space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-[#0A1D1C]">Client Directory</h2>
          <p className="text-xs text-slate-500 font-medium">
            Manage Welcare Trip advisors, executives and office administrators
          </p>
        </div>

        <button
          onClick={setIsModalOpen.bind(null, true)}
          className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-md flex items-center gap-1.5 transition-all cursor-pointer self-start md:self-auto"
        >
          <Plus className="h-4 w-4" />
          ADD NEW CLIENT
        </button>
      </div>

      <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <Search className="h-4 w-4 text-slate-400" />
          </span>
          <input
            type="text"
            value={searchTerm}
            onChange={(event) => setSearchTerm(event.target.value)}
            placeholder="Search clients by name, email, passport, phone, or address..."
            className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-700 outline-none focus:ring-2 focus:ring-emerald-500/10 focus:border-emerald-500"
          />
        </div>

        <button
          onClick={() => void refetch()}
          className="p-2 text-slate-500 hover:text-emerald-600 rounded-xl bg-slate-50 hover:bg-slate-100 cursor-pointer self-start sm:self-auto"
          title="Refresh employees list"
        >
          <RefreshCw className="h-4 w-4" />
        </button>
      </div>

      {error && <p className="text-sm text-rose-700" role="alert">Unable to load clients.</p>}
      {isLoading && <p className="text-sm text-slate-500">Loading clients...</p>}
      <DataTable columns={columns} data={filteredClients} />

      {isModalOpen && <AddClientModal setIsModalOpen={setIsModalOpen} />}
      {isEditModalOpen && <EditClientModal id={selectedClientId} setIsModalOpen={setIsEditModalOpen} />}
    </div>
  )
}
