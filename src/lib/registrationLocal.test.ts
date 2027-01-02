import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  localAdminCancelRegistration,
  localAdminGetRegistrationDetail,
  localAdminListPrograms,
  localAdminListRegistrations,
  localAdminSaveProgram,
  localGetRegistrationStatus,
  localListPublicPrograms,
  localSubmitRegistration,
} from './registrationLocal'
import { registrationSchema } from './registrationValidation'
import type { RegistrationInput } from '@/types/registration'

const storage = new Map<string, string>()

beforeEach(() => {
  storage.clear()
  vi.stubGlobal('window', {
    localStorage: {
      getItem: (key: string) => storage.get(key) ?? null,
      setItem: (key: string, value: string) => storage.set(key, value),
      removeItem: (key: string) => storage.delete(key),
    },
    dispatchEvent: () => true,
  })
})

const validInput = (): RegistrationInput => ({
  fullName: 'Siswa Uji',
  email: 'siswa@example.com',
  phone: '081234567890',
  gender: 'PEREMPUAN',
  dateOfBirth: '2008-05-12',
  schoolName: 'SMA Negeri 1',
  educationLevel: 'SMA',
  educationLevelOther: '',
  graduationYear: 2026,
  city: 'Jakarta',
  schoolMajor: 'IPA',
  programId: 'program-bela-negara-upn',
  targetUniversity: 'Universitas Pembangunan Nasional "Veteran" Jakarta (UPNVJ)',
  targetStudyProgram: 'Kedokteran',
  targetStudyProgram2: 'Teknik Sipil',
  selectionPathway: 'SEMA_UPNVJ',
  selectionYear: 2027,
  referralSource: 'INSTAGRAM',
  referralSourceOther: '',
  motivation: 'Ingin masuk UPN',
  additionalNotes: '',
})

describe('registration local fallback', () => {
  it('menyimpan pendaftaran, nomor unik, status, dan kuota berkurang', () => {
    expect(localListPublicPrograms()[0].quotaRemaining).toBe(100)
    const registration = localSubmitRegistration(validInput())
    expect(registration.registrationNumber).toBe('EVL-2027-000001')
    expect(registration.registrationStatus).toBe('PENDING_PAYMENT')
    expect(registration.paymentStatus).toBe('UNPAID')
    expect(registration.accountStatus).toBe('NOT_CREATED')
    expect(localListPublicPrograms()[0].quotaRemaining).toBe(99)
    const status = localGetRegistrationStatus('EVL-2027-000001', 'siswa@example.com')
    expect(status?.fullName).toBe('Siswa Uji')
    expect(localAdminListRegistrations()).toHaveLength(1)
    const detail = localAdminGetRegistrationDetail(registration.id)
    expect(detail?.transactions).toHaveLength(1)
    expect(detail?.events[0].action).toBe('SUBMITTED')
  })

  it('menolak email duplikat dan nomor registrasi bertambah', () => {
    localSubmitRegistration(validInput())
    expect(() => localSubmitRegistration(validInput())).toThrow(/sudah terdaftar/i)
    const second = localSubmitRegistration({ ...validInput(), email: 'kedua@example.com' })
    expect(second.registrationNumber).toBe('EVL-2027-000002')
  })

  it('admin dapat mengubah program dan membatalkan pendaftaran', () => {
    const program = localAdminListPrograms()[0]
    const updated = localAdminSaveProgram({
      id: program.id,
      name: program.name,
      description: program.description,
      price: 65000,
      duration: program.duration,
      benefits: program.benefits,
      quota: 50,
      status: 'ACTIVE',
    })
    expect(updated.price).toBe(65000)
    const registration = localSubmitRegistration(validInput())
    expect(registration.programPriceSnapshot).toBe(65000)
    localAdminSaveProgram({
      id: program.id,
      name: program.name,
      description: program.description,
      price: 90000,
      duration: program.duration,
      benefits: program.benefits,
      quota: 50,
      status: 'ACTIVE',
    })
    const detailAfterPriceChange = localAdminGetRegistrationDetail(registration.id)
    expect(detailAfterPriceChange?.registration.programPriceSnapshot).toBe(65000)
    const cancelled = localAdminCancelRegistration(registration.id, 'Salah pilih program')
    expect(cancelled.registrationStatus).toBe('CANCELLED')
    expect(() => localSubmitRegistration(validInput())).not.toThrow()
  })
})

describe('registrationSchema', () => {
  it('menolak persetujuan yang belum dicentang dan nomor tidak valid', () => {
    const result = registrationSchema.safeParse({
      fullName: 'Siswa Uji',
      email: 'siswa@example.com',
      phone: '12345',
      gender: '',
      dateOfBirth: '',
      schoolName: 'SMA Negeri 1',
      educationLevel: 'SMA',
      educationLevelOther: '',
      graduationYear: '2026',
      city: 'Jakarta',
      schoolMajor: '',
      programId: 'program-bela-negara-upn',
      targetUniversity: 'UPNVJ',
      targetStudyProgram: 'Kedokteran',
      selectionPathway: 'SEMA_UPNVJ',
      selectionYear: '2027',
      referralSource: '',
      referralSourceOther: '',
      motivation: '',
      additionalNotes: '',
      statementConfirmed: false,
      privacyAgreed: false,
    })
    expect(result.success).toBe(false)
  })
})
