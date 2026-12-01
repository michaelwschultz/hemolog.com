export interface EmergencyContact {
  name: string
  relationship: string
  phone: string
}

export interface Person {
  alertId: string
  name?: string
  uid: string
  photoUrl?: string
  hemophiliaType?: string
  severity?: string
  medication?: string
  monoclonalAntibody?: string
  injectionFrequency?: string
  factor?: number
  apiKey?: string
  emergencyContacts?: EmergencyContact[]
}
