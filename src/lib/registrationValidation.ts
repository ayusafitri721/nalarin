import { z } from 'zod'
import { otherPathwayOption, selectionPathwayByCampus, upnCampuses } from '@/data/upnPrograms'

export const genderOptions = [
  { value: 'LAKI_LAKI', label: 'Laki-laki' },
  { value: 'PEREMPUAN', label: 'Perempuan' },
]

export const educationLevelOptions = [
  { value: 'SMA', label: 'SMA' },
  { value: 'SMK', label: 'SMK' },
  { value: 'GAP_YEAR', label: 'Gap Year' },
  { value: 'OTHER', label: 'Other' },
]

export const referralSourceOptions = [
  { value: 'INSTAGRAM', label: 'Instagram' },
  { value: 'TIKTOK', label: 'TikTok' },
  { value: 'TEMAN', label: 'Teman' },
  { value: 'SEKOLAH', label: 'Sekolah' },
  { value: 'WEBSITE', label: 'Website' },
  { value: 'OTHER', label: 'Other' },
]

export const selectionPathwayOptions = [...selectionPathwayByCampus, otherPathwayOption]

export const targetUniversityOptions = upnCampuses.map((campus) => campus.name)

export const phoneRegex = /^(\+62|62|0)8[1-9][0-9]{6,11}$/

export function normalizePhone(value: string): string {
  return value.replace(/[^0-9+]/g, '')
}

export function graduationYearOptions(): string[] {
  return Array.from({ length: 2027 - 1990 + 1 }, (_, index) => String(2027 - index))
}

export function selectionYearOptions(): string[] {
  const current = new Date().getFullYear()
  return [current, current + 1, current + 2].map(String)
}

export const registrationSchema = z.object({
  fullName: z.string().refine((value) => value.trim().length >= 2, 'Nama lengkap minimal 2 karakter'),
  email: z.string().email('Format email tidak valid'),
  phone: z.string().refine((value) => phoneRegex.test(normalizePhone(value)), 'Nomor WhatsApp tidak valid. Contoh: 081234567890'),
  gender: z.string().optional(),
  dateOfBirth: z.string().optional(),
  schoolName: z.string().refine((value) => value.trim().length >= 2, 'Nama sekolah wajib diisi'),
  schoolNpsn: z.string().optional(),
  educationLevel: z.string().min(1, 'Pilih jenjang pendidikan').refine(
    (value) => ['SMA', 'SMK', 'GAP_YEAR', 'OTHER'].includes(value),
    'Pilih jenjang pendidikan',
  ),
  educationLevelOther: z.string().optional(),
  graduationYear: z.string().min(1, 'Pilih tahun kelulusan'),
  schoolMajor: z.string().optional(),
  programId: z.string().min(1, 'Pilih program belajar'),
  targetUniversity: z.string().refine((value) => value.trim().length >= 2, 'Target universitas wajib diisi'),
  targetStudyProgram: z.string().refine((value) => value.trim().length >= 2, 'Target program studi wajib diisi'),
  targetStudyProgram2: z.string().refine((value) => value.trim().length >= 2, 'Target program studi pilihan 2 wajib diisi'),
  selectionPathway: z.string().min(1, 'Pilih jalur seleksi'),
  selectionYear: z.string().min(1, 'Pilih tahun seleksi'),
  referralSource: z.string().optional(),
  referralSourceOther: z.string().optional(),
  motivation: z.string().optional(),
  additionalNotes: z.string().optional(),
  statementConfirmed: z.boolean().refine((value) => value === true, 'Kamu harus menyatakan informasi yang diberikan sudah benar'),
  privacyAgreed: z.boolean().refine((value) => value === true, 'Kamu harus menyetujui kebijakan privasi dan ketentuan pendaftaran'),
}).superRefine((data, ctx) => {
  if (data.educationLevel === 'OTHER' && !data.educationLevelOther?.trim()) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['educationLevelOther'],
      message: 'Sebutkan jenjang pendidikan lainnya',
    })
  }
  if (data.referralSource === 'OTHER' && !data.referralSourceOther?.trim()) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['referralSourceOther'],
      message: 'Sebutkan dari mana kamu mengetahui Evenlyns',
    })
  }
  if (data.targetStudyProgram.trim() && data.targetStudyProgram2.trim() && data.targetStudyProgram.trim().toLowerCase() === data.targetStudyProgram2.trim().toLowerCase()) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['targetStudyProgram2'],
      message: 'Pilihan 2 harus berbeda dari pilihan 1',
    })
  }
})

export type RegistrationForm = z.infer<typeof registrationSchema>
