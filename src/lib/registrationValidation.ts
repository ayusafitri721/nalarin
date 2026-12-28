import { z } from 'zod'

export const genderOptions = [
  { value: 'LAKI_LAKI', label: 'Laki-laki' },
  { value: 'PEREMPUAN', label: 'Perempuan' },
]

export const educationLevelOptions = [
  { value: 'SMA', label: 'SMA' },
  { value: 'SMK', label: 'SMK' },
  { value: 'MA', label: 'MA' },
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

export const selectionPathwayOptions = [
  { value: 'SEMA_UPNVJ', label: 'SEMA UPNVJ - Jalur Akademik' },
  { value: 'PRESTASI_UPNVJ', label: 'SEMA UPNVJ - Jalur Prestasi' },
  { value: 'BN1_UPNVY', label: 'Kapasitas Bela Negara-1 (BN-1) UPNVY' },
  { value: 'BN2_UPNVY', label: 'Kapasitas Bela Negara-2 (BN-2) UPNVY' },
  { value: 'PRESTASI_WIMAYA', label: 'Prestasi Wimaya UPNVY' },
  { value: 'SM_CBT_UPNVT', label: 'SM-CBT UPNVT' },
  { value: 'SM_UTBK_UPNVT', label: 'SM-UTBK UPNVT' },
  { value: 'SM_UNGGUL_UPNVT', label: 'SM-Unggul UPNVT' },
  { value: 'SM_PRESTASI_UPNVT', label: 'SM-Prestasi UPNVT' },
  { value: 'LAINNYA', label: 'Jalur mandiri lainnya' },
]

export const targetUniversityOptions = [
  'Universitas Pembangunan Nasional "Veteran" Jakarta (UPNVJ)',
  'Universitas Pembangunan Nasional "Veteran" Yogyakarta (UPNVY)',
  'Universitas Pembangunan Nasional "Veteran" Jawa Timur (UPNVT)',
]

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
    (value) => ['SMA', 'SMK', 'MA', 'GAP_YEAR', 'OTHER'].includes(value),
    'Pilih jenjang pendidikan',
  ),
  educationLevelOther: z.string().optional(),
  graduationYear: z.string().min(1, 'Pilih tahun kelulusan'),
  city: z.string().refine((value) => value.trim().length >= 2, 'Kota domisili wajib diisi'),
  cityCode: z.string().regex(/^\d{2}\.\d{2}$/, 'Pilih kota domisili dari daftar'),
  schoolCity: z.string().refine((value) => value.trim().length >= 2, 'Kota sekolah wajib diisi'),
  schoolCityCode: z.string().regex(/^\d{2}\.\d{2}$/, 'Pilih kota sekolah dari daftar'),
  schoolMajor: z.string().optional(),
  programId: z.string().min(1, 'Pilih program belajar'),
  targetUniversity: z.string().refine((value) => value.trim().length >= 2, 'Target universitas wajib diisi'),
  targetStudyProgram: z.string().refine((value) => value.trim().length >= 2, 'Target program studi wajib diisi'),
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
})

export type RegistrationForm = z.infer<typeof registrationSchema>
