import { Fragment, useEffect, useState, type ChangeEvent } from 'react'
import axios from 'axios'
import { api } from '../../lib/api'

type IurImport = {
  id: string
  fileName: string
  sourceDevice: string
  fileSize: number
  status: string
  errorMessage: string | null
  invoiceId: string | null
  receivedAt: string
  parsedData: {
    records: Array<{ type: string; raw: string }>
  } | null
  extractedData: {
    invoice?: {
      ticketNo: string | null
      pnr: string | null
      route: string | null
      class: string | null
      baseFare: number | null
      taxesCommission: number | null
      aitTax: number | null
      clientPrice: number | null
      commission: number | null
      calculatedCommission: number | null
      purchaseCost: number | null
      netCommission: number | null
      discount: number | null
      extraFee: number | null
      profit: number | null
      passengerName: string | null
      passengerType: string | null
      passportNo: string | null
      contactNo: string | null
      passengerEmail: string | null
      dateOfBirth: string | null
      passportIssueDate: string | null
      passportExpiryDate: string | null
      journeyDate: string | null
      returnDate: string | null
      travelSegment: string | null
      ticketingRemarks: string | null
    }
    passenger: { name: string | null }
    ticket: { number: string | null; currency: string | null; baseAmount: number | null }
    itinerary: Array<unknown>
  } | null
}

type ImportResponse = {
  items: IurImport[]
  pagination: {
    page: number
    limit: number
    total: number
    totalPages: number
  }
}

const getErrorMessage = (error: unknown, fallback: string) => {
  if (axios.isAxiosError<{ message?: string }>(error)) {
    return error.response?.data?.message ?? fallback
  }

  return error instanceof Error ? error.message : fallback
}

export default function IurImports() {
  const [data, setData] = useState<ImportResponse | null>(null)
  const [selectedFiles, setSelectedFiles] = useState<File[]>([])
  const [loading, setLoading] = useState(true)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState('')
  const [importError, setImportError] = useState('')
  const [uploadStatus, setUploadStatus] = useState('')

  async function loadImports(page = 1) {
    try {
      setLoading(true)
      setError('')

      const { data: importsResult } = await api.get<ImportResponse>('/iur/imports', {
        params: { page, limit: 20 },
      })
      setData(importsResult)
    } catch (err) {
      setError(getErrorMessage(err, 'Unable to load IUR imports'))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void loadImports()
  }, [])

  function handleFolderSelection(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.currentTarget.files ?? [])
    setSelectedFiles(files.filter((file) => file.name.toLowerCase().endsWith('.txt')))
    setImportError(
      files.some((file) => !file.name.toLowerCase().endsWith('.txt'))
        ? 'Only TXT files will be uploaded.'
        : '',
    )
    setUploadStatus('')
  }

  async function uploadSelectedFiles() {
    const files = selectedFiles.filter((file) => file.name.toLowerCase().endsWith('.txt'))
    if (files.length === 0) {
      setImportError('Choose a folder containing TXT files first.')
      return
    }

    try {
      setUploading(true)
      setImportError('')
      setUploadStatus('')

      let imported = 0
      let duplicates = 0
      const failures: string[] = []

      for (const file of files) {
        if (file.size > 2_000_000) {
          failures.push(`${file.name}: file exceeds the 2 MB limit`)
          continue
        }

        try {
          const content = await file.text()
          const sourceDevice = (file.webkitRelativePath.split('/')[0] || 'browser-upload').slice(
            0,
            100,
          )
          const { data: result } = await api.post<{ duplicate: boolean }>('/iur/import', {
            fileName: file.name,
            sourceDevice,
            content,
          })

          if (result.duplicate) {
            duplicates += 1
          } else {
            imported += 1
          }
        } catch (uploadError) {
          failures.push(`${file.name}: ${getErrorMessage(uploadError, 'Upload failed')}`)
        }
      }

      setSelectedFiles([])
      await loadImports(1)
      if (failures.length > 0) {
        setImportError(
          `Uploaded ${imported} new file(s); ${duplicates} duplicate(s). ${failures.slice(0, 3).join('; ')}`,
        )
      } else {
        setUploadStatus(`Uploaded ${imported} new file(s); ${duplicates} duplicate(s) skipped.`)
      }
    } catch (err) {
      setImportError(getErrorMessage(err, 'Unable to upload IUR files'))
    } finally {
      setUploading(false)
    }
  }

  if (loading && !data) {
    return <p className="p-8 text-sm text-slate-500">Loading IUR imports...</p>
  }

  if (error) {
    return (
      <div>
        <p role="alert">{error}</p>
        <button onClick={() => void loadImports()}>Retry</button>
      </div>
    )
  }

  return (
    <section className="flex-1 overflow-y-auto bg-slate-50 p-8 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-slate-800">Sabre IUR Imports</h1>
          <p className="mt-1 text-xs text-slate-500">Load, review, and use extracted IUR ticket data.</p>
        </div>

        <button
          className="rounded-md border px-3 py-2 disabled:cursor-not-allowed disabled:opacity-50"
          onClick={() => void loadImports(data?.pagination.page ?? 1)}
          disabled={uploading || loading}
        >
          Refresh
        </button>
      </div>

      <div className="rounded-lg border bg-white p-4">
        <label className="block text-sm font-medium" htmlFor="iur-folder">
          Choose an IUR folder from this device
        </label>
        <p className="mt-1 text-sm text-gray-500">
          TXT files will be uploaded to the server. Choose the folder again when you have new files to import.
        </p>
        <input
          id="iur-folder"
          ref={(input) => input?.setAttribute('webkitdirectory', '')}
          type="file"
          multiple
          accept=".txt,text/plain"
          onChange={handleFolderSelection}
          disabled={uploading}
          className="mt-3 block w-full text-sm disabled:cursor-not-allowed disabled:opacity-50"
        />
        <button
          type="button"
          disabled={uploading || selectedFiles.length === 0}
          onClick={() => void uploadSelectedFiles()}
          className="mt-3 rounded-md bg-black px-3 py-2 text-sm text-white disabled:cursor-not-allowed disabled:opacity-50"
        >
          {uploading ? 'Uploading files...' : `Upload ${selectedFiles.length} TXT file(s)`}
        </button>
        {importError && (
          <p className="mt-2 text-sm text-red-700" role="alert">
            {importError}
          </p>
        )}
        {uploadStatus && (
          <p className="mt-2 text-sm text-emerald-700" role="status">
            {uploadStatus}
          </p>
        )}
      </div>

      <p className="text-sm text-gray-500">{data?.pagination.total ?? 0} imported files</p>

      <div className="overflow-x-auto rounded-lg border">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b bg-gray-50">
              {/* <th className="p-3">File</th> */}
              <th className="p-3">Passenger</th>
              <th className="p-3">Ticket</th>
              <th className="p-3">PNR</th>
              <th className="p-3">Route</th>
              <th className="p-3">Class</th>
              <th className="p-3">Base fare</th>
              <th className="p-3">Passenger type</th>
              <th className="p-3">Contact</th>
              <th className="p-3">Journey date</th>
              <th className="p-3">Status</th>
              <th className="p-3">Records</th>
              <th className="p-3">Imported at</th>
            </tr>
          </thead>

          <tbody>
            {data?.items.map((item) => {
              const invoice = item.extractedData?.invoice
              return (
                <Fragment key={item.id}>
                  <tr className="border-b">
                    {/* <td className="p-3">{item.fileName}</td> */}
                    <td className="p-3">{invoice?.passengerName ?? item.extractedData?.passenger.name ?? '-'}</td>
                    <td className="p-3">{invoice?.ticketNo ?? item.extractedData?.ticket.number ?? '-'}</td>
                    <td className="p-3">{invoice?.pnr ?? '-'}</td>
                    <td className="p-3">{invoice?.route ?? '-'}</td>
                    <td className="p-3">{invoice?.class ?? '-'}</td>
                    <td className="p-3">{invoice?.baseFare ?? '-'}</td>
                    <td className="p-3">{invoice?.passengerType ?? '-'}</td>
                    <td className="p-3">{invoice?.contactNo ?? '-'}</td>
                    <td className="p-3">{invoice?.journeyDate ?? '-'}</td>
                    <td className="p-3">{item.status}</td>
                    <td className="p-3">{item.parsedData?.records.length ?? 0}</td>
                    <td className="p-3">{new Date(item.receivedAt).toLocaleString()}</td>
                  </tr>
                  {/* <tr>
                    <td colSpan={13} className="border-t bg-gray-50 p-3">
                      <div className="grid min-w-[900px] grid-cols-4 gap-2 text-xs">
                        <span>Taxes commission: {invoice?.taxesCommission ?? '-'}</span>
                        <span>AIT tax: {invoice?.aitTax ?? '-'}</span>
                        <span>Client price: {invoice?.clientPrice ?? '-'}</span>
                        <span>Commission: {invoice?.commission ?? '-'}</span>
                        <span>Calculated commission: {invoice?.calculatedCommission ?? '-'}</span>
                        <span>Purchase cost: {invoice?.purchaseCost ?? '-'}</span>
                        <span>Net commission: {invoice?.netCommission ?? '-'}</span>
                        <span>Profit: {invoice?.profit ?? '-'}</span>
                        <span>Passport no: {invoice?.passportNo ?? '-'}</span>
                        <span>Email: {invoice?.passengerEmail ?? '-'}</span>
                        <span>Date of birth: {invoice?.dateOfBirth ?? '-'}</span>
                        <span>Passport issue: {invoice?.passportIssueDate ?? '-'}</span>
                        <span>Passport expiry: {invoice?.passportExpiryDate ?? '-'}</span>
                        <span>Return date: {invoice?.returnDate ?? '-'}</span>
                        <span>Travel segment: {invoice?.travelSegment ?? '-'}</span>
                        <span>Remarks: {invoice?.ticketingRemarks ?? '-'}</span>
                      </div>
                    </td>
                  </tr> */}
                </Fragment>
              )
            })}

            {data?.items.length === 0 && (
              <tr>
                <td colSpan={13} className="p-4 text-center">
                  No IUR imports found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="flex items-center justify-between rounded-lg border bg-white px-4 py-3 text-sm">
        <span className="text-slate-500">
          Page {data?.pagination.page ?? 1} of {Math.max(data?.pagination.totalPages ?? 1, 1)}
        </span>
        <div className="flex gap-2">
          <button
            type="button"
            className="rounded-md border px-3 py-1.5 text-slate-700 disabled:cursor-not-allowed disabled:opacity-40"
            disabled={loading || (data?.pagination.page ?? 1) <= 1}
            onClick={() => void loadImports((data?.pagination.page ?? 1) - 1)}
          >
            Previous
          </button>
          <button
            type="button"
            className="rounded-md border px-3 py-1.5 text-slate-700 disabled:cursor-not-allowed disabled:opacity-40"
            disabled={loading || (data?.pagination.page ?? 1) >= (data?.pagination.totalPages ?? 1)}
            onClick={() => void loadImports((data?.pagination.page ?? 1) + 1)}
          >
            Next
          </button>
        </div>
      </div>
    </section>
  )
}
