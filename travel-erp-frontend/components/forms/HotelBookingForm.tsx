import HotelAndVisaForm from './HotelAndVisaForm'

interface HotelBookingFormProps {
  loading: boolean
  employeesList: { id?: string; name: string }[]
  clientsList: { id: string; name: string }[]
}

export default function HotelBookingForm(props: HotelBookingFormProps) {
  return <HotelAndVisaForm {...props} bookingType="Hotel" />
}
