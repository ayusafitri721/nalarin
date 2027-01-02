export type ProgramStatus = 'ACTIVE' | 'INACTIVE'

export interface Program {
  id: string
  slug: string
  name: string
  description: string
  price: number
  duration: string
  benefits: string[]
  quota: number
  status: ProgramStatus
  registeredCount: number
  quotaRemaining: number
  isAvailable: boolean
  createdAt?: string
  updatedAt?: string
}

export interface ProgramSeed {
  id: string
  slug: string
  name: string
  description: string
  price: number
  duration: string
  benefits: string[]
  quota: number
  status: ProgramStatus
}

export interface ProgramSaveInput {
  id?: string
  slug?: string
  name: string
  description: string
  price: number
  duration: string
  benefits: string[]
  quota: number
  status: ProgramStatus
}

export type EducationLevel = 'SMA' | 'SMK' | 'GAP_YEAR' | 'OTHER'
export type RegistrationStatus = 'PENDING_PAYMENT' | 'COMPLETED' | 'CANCELLED' | 'EXPIRED'
export type PaymentStatus = 'UNPAID' | 'PENDING' | 'PAID' | 'FAILED' | 'EXPIRED' | 'REFUNDED'
export type AccountStatus = 'NOT_CREATED' | 'INVITED' | 'ACTIVE' | 'SUSPENDED'

export interface RegistrationInput {
  fullName: string
  email: string
  phone: string
  gender: string
  dateOfBirth: string
  schoolName: string
  educationLevel: EducationLevel
  educationLevelOther: string
  graduationYear: number
  city?: string
  schoolNpsn?: string
  schoolMajor: string
  programId: string
  targetUniversity: string
  targetStudyProgram: string
  targetStudyProgram2: string
  selectionPathway: string
  selectionYear: number
  referralSource: string
  referralSourceOther: string
  motivation: string
  additionalNotes: string
}

export interface Registration {
  id: string
  registrationNumber: string
  fullName: string
  email: string
  phone: string
  gender: string | null
  dateOfBirth: string | null
  schoolName: string
  educationLevel: string
  educationLevelOther: string | null
  graduationYear: number
  city: string
  cityCode: string | null
  schoolCity: string | null
  schoolCityCode: string | null
  schoolNpsn: string | null
  schoolMajor: string | null
  programId: string
  programNameSnapshot: string
  programPriceSnapshot: number
  programDurationSnapshot: string
  targetUniversity: string
  targetStudyProgram: string
  targetStudyProgram2: string
  selectionPathway: string
  selectionYear: number
  referralSource: string | null
  referralSourceOther: string | null
  motivation: string | null
  additionalNotes: string | null
  registrationStatus: RegistrationStatus
  paymentStatus: PaymentStatus
  accountStatus: AccountStatus
  accountCreatedAt: string | null
  accountActivatedAt: string | null
  cancellationReason: string | null
  submittedAt: string
  createdAt: string
  updatedAt: string
}

export interface RegistrationStatusSummary {
  registrationNumber: string
  fullName: string
  email: string
  programNameSnapshot: string
  programPriceSnapshot: number
  programDurationSnapshot: string
  targetUniversity: string
  targetStudyProgram: string
  targetStudyProgram2: string
  registrationStatus: RegistrationStatus
  paymentStatus: PaymentStatus
  accountStatus: AccountStatus
  submittedAt: string
}

export interface PaymentTransaction {
  id: string
  registrationId: string
  paymentProvider: string | null
  providerTransactionId: string | null
  orderId: string
  amount: number
  paymentMethod: string | null
  paymentStatus: PaymentStatus
  paidAt: string | null
  expiresAt: string | null
  failureReason: string | null
  createdAt: string
  updatedAt: string
}

export interface AuditLogEntry {
  id: string
  registrationId: string | null
  actorEmail: string
  entityType: string
  entityId: string | null
  action: string
  note: string | null
  createdAt: string
}

export interface RegistrationDetail {
  registration: Registration
  transactions: PaymentTransaction[]
  events: AuditLogEntry[]
}
