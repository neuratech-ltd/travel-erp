import HotelAndVisaForm from './HotelAndVisaForm'

interface VisaBookingFormProps {
  loading: boolean
  employeesList: { id?: string; name: string }[]
  clientsList: { id: string; name: string }[]
}

export default function VisaBookingForm(props: VisaBookingFormProps) {
  return <HotelAndVisaForm {...props} bookingType="Visa" />
}
