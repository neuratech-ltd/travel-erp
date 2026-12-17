import { useId } from 'react'
import { useIurSuggestions as useIurSuggestionsQuery } from '../../hooks/useIurImports'

export type IurSuggestionField =
  | 'passengerName'
  | 'passengerType'
  | 'passportNo'
  | 'contactNo'
  | 'passengerEmail'
  | 'dateOfBirth'
  | 'passportIssueDate'
  | 'passportExpiryDate'
  | 'ticketNo'
  | 'pnr'
  | 'route'
  | 'class'
  | 'journeyDate'
  | 'returnDate'
  | 'travelSegment'
  | 'ticketingRemarks'
  | 'baseFare'
  | 'taxesCommission'
  | 'aitTax'
  | 'clientPrice'
  | 'commission'
  | 'calculatedCommission'
  | 'purchaseCost'
  | 'netCommission'
  | 'discount'
  | 'extraFee'
  | 'profit'
  | 'airline'

type IurSuggestionsResponse = {
  suggestions: Partial<Record<IurSuggestionField, string[]>>
}

export function useIurSuggestions() {
  const { data, error } = useIurSuggestionsQuery()
  const formId = useId().replace(/:/g, '')

  return {
    error: error instanceof Error ? error.message : '',
    listId: (field: IurSuggestionField) => `iur-${formId}-${field}`,
    values: (field: IurSuggestionField) => (data?.suggestions as IurSuggestionsResponse['suggestions'] | undefined)?.[field] ?? [],
  }
}

export function IurSuggestionOptions({
  id,
  values,
}: {
  id: string
  values: string[]
}) {
  if (!values.length) return null

  return (
    <datalist id={id}>
      {values.map((value) => (
        <option key={value} value={value} />
      ))}
    </datalist>
  )
}

export function IurSuggestionStatus({ error }: { error: string }) {
  if (!error) return null

  return (
    <p className="text-xs text-amber-700" role="status">
      IUR suggestions unavailable: {error}
    </p>
  )
}
