import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useForm, type FieldPath } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { ChatCircle, CircleNotch } from '@phosphor-icons/react'
import { Check } from '@/components/CheckIcon'
import { Logo } from '@/components/Illustrations'
import { Select } from '@/components/Select'
import { cn } from '@/lib/utils'
import { useAppStore } from '@/store/useAppStore'
import {
  educationLevelOptions, genderOptions, graduationYearOptions, normalizePhone,
  referralSourceOptions, registrationSchema, selectionPathwayOptions,
  selectionYearOptions, type RegistrationForm,
} from '@/lib/registrationValidation'
import { fetchWilayah, searchSchools, type SchoolOption, type WilayahOption } from '@/lib/schoolApi'
import { schoolMajorOptions, smkMajorOther } from '@/data/schoolMajors'
import { findUpnCampus, otherPathwayOption, upnCampuses } from '@/data/upnPrograms'
import { checkEmailAvailable, listPublicPrograms, saveRegistrationCampus, submitRegistration } from '@/lib/registrationApi'
import { friendlyRegistrationError, RegistrationError } from '@/lib/registrationErrors'
import {
  educationLevelLabel, formatRupiah, genderLabel,
  referralSourceLabel, selectionPathwayLabel,
} from '@/lib/registrationFormat'
import type { EducationLevel, Program, Registration, RegistrationInput } from '@/types/registration'

const waLink = `https://wa.me/6283124708827?text=${encodeURIComponent('Halo Lani, saya ingin bertanya tentang pendaftaran Bimbel Seleksi Mandiri Bela Negara UPN (Evenlyns).')}`

const steps = [
  { title: 'Data Diri', subtitle: 'Identitas & kontak' },
  { title: 'Pendidikan', subtitle: 'Asal sekolah' },
  { title: 'Program', subtitle: 'Pilihan & target' },
  { title: 'Tambahan', subtitle: 'Informasi opsional' },
  { title: 'Konfirmasi', subtitle: 'Periksa & kirim' },
]

const stepFields: FieldPath<RegistrationForm>[][] = [
  ['fullName', 'email', 'phone', 'gender', 'dateOfBirth'],
  ['city', 'cityCode', 'schoolCity', 'schoolCityCode', 'educationLevel', 'educationLevelOther', 'schoolName', 'schoolMajor', 'graduationYear'],
  ['programId', 'targetUniversity', 'targetStudyProgram', 'selectionPathway', 'selectionYear'],
  ['referralSource', 'referralSourceOther', 'motivation', 'additionalNotes'],
  ['statementConfirmed', 'privacyAgreed'],
]

function Field({ label, htmlFor, error, required, hint, children }: {
  label: string
  htmlFor?: string
  error?: string
  required?: boolean
  hint?: string
  children: ReactNode
}) {
  return (
    <div className="min-w-0">
      <label htmlFor={htmlFor} className="label">
        {label} {required && <span className="text-danger" aria-hidden="true">*</span>}
      </label>
      {children}
      {hint && !error && <p className="mt-1.5 text-[11px] text-muted">{hint}</p>}
      {error && <p className="mt-1.5 text-xs font-semibold text-danger" role="alert">{error}</p>}
    </div>
  )
}

function FieldGroup({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="min-w-0 rounded-xl border border-line bg-bg/60 p-4 sm:p-5">
      <h3 className="mb-4 flex items-center gap-2 font-display text-xs font-extrabold uppercase tracking-[0.06em] text-[#153382]">
        <span className="h-3 w-[3px] rounded-sm bg-accent" aria-hidden="true" />
        {title}
      </h3>
      {children}
    </div>
  )
}

function ReviewRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="grid gap-0.5 py-2 sm:grid-cols-[150px_1fr] sm:gap-4">
      <dt className="text-xs text-muted">{label}</dt>
      <dd className="break-words text-xs font-semibold text-ink">{value || '-'}</dd>
    </div>
  )
}

function ReviewSection({ title, onEdit, children }: { title: string; onEdit: () => void; children: ReactNode }) {
  return (
    <section className="py-4 first:pt-0 last:pb-0">
      <div className="flex items-baseline justify-between gap-3 rounded-lg bg-bg/70 px-3 py-2">
        <h3 className="font-display text-sm font-extrabold text-[#153382]">{title}</h3>
        <button type="button" onClick={onEdit} className="text-xs font-bold text-[#153382] underline decoration-accent decoration-2 underline-offset-4 hover:text-accent">Ubah</button>
      </div>
      <dl className="mt-1 divide-y divide-line/70 px-3">{children}</dl>
    </section>
  )
}

export default function Registration() {
  const navigate = useNavigate()
  const showToast = useAppStore((state) => state.showToast)
  const [step, setStep] = useState(0)
  const [programs, setPrograms] = useState<Program[]>([])
  const [programsLoading, setProgramsLoading] = useState(true)
  const [programsError, setProgramsError] = useState('')
  const [submitError, setSubmitError] = useState('')
  const [emailChecking, setEmailChecking] = useState(false)
  const [emailAvailable, setEmailAvailable] = useState(true)
  const [wilayah, setWilayah] = useState<WilayahOption[]>([])
  const [wilayahLoading, setWilayahLoading] = useState(false)
  const [wilayahError, setWilayahError] = useState('')
  const [schoolQuery, setSchoolQuery] = useState('')
  const [schoolPicked, setSchoolPicked] = useState(false)
  const [schoolOpen, setSchoolOpen] = useState(false)
  const [schoolResults, setSchoolResults] = useState<SchoolOption[]>([])
  const [schoolSearching, setSchoolSearching] = useState(false)
  const [schoolSearchError, setSchoolSearchError] = useState('')
  const [manualSchool, setManualSchool] = useState(false)
  const [manualMajor, setManualMajor] = useState(false)
  const [selectedFaculty, setSelectedFaculty] = useState('')
  const emailCheckTimeout = useRef<number | null>(null)

  const {
    register, handleSubmit, watch, setValue, setError, trigger, getValues,
    formState: { errors, isSubmitting },
  } = useForm<RegistrationForm>({
    resolver: zodResolver(registrationSchema),
    defaultValues: {
      fullName: '',
      email: '',
      phone: '',
      gender: '',
      dateOfBirth: '',
      schoolName: '',
      schoolNpsn: '',
      educationLevel: '',
      educationLevelOther: '',
      graduationYear: '',
      city: '',
      cityCode: '',
      schoolCity: '',
      schoolCityCode: '',
      schoolMajor: '',
      programId: '',
      targetUniversity: '',
      targetStudyProgram: '',
      selectionPathway: '',
      selectionYear: String(new Date().getFullYear()),
      referralSource: '',
      referralSourceOther: '',
      motivation: '',
      additionalNotes: '',
      statementConfirmed: false,
      privacyAgreed: false,
    },
  })

  const values = watch()
  const statementConfirmed = watch('statementConfirmed')
  const privacyAgreed = watch('privacyAgreed')

  // Deteksi autofill / ketik email: cek ketersediaan ke backend setelah jeda.
  useEffect(() => {
    if (emailCheckTimeout.current !== null) {
      window.clearTimeout(emailCheckTimeout.current)
      emailCheckTimeout.current = null
    }
    const email = values.email.trim().toLowerCase()
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setEmailAvailable(true)
      setEmailChecking(false)
      return
    }
    setEmailChecking(true)
    emailCheckTimeout.current = window.setTimeout(async () => {
      const available = await checkEmailAvailable(email)
      setEmailChecking(false)
      setEmailAvailable(available)
      if (!available) {
        setError('email', { type: 'manual', message: 'Email ini sudah terdaftar. Gunakan email lain.' })
      } else if (errors.email?.type === 'manual') {
        setError('email', { type: 'manual', message: '' })
      }
    }, 400)

    return () => {
      if (emailCheckTimeout.current !== null) {
        window.clearTimeout(emailCheckTimeout.current)
        emailCheckTimeout.current = null
      }
    }
  }, [values.email])

  const loadPrograms = async () => {
    setProgramsLoading(true)
    setProgramsError('')
    try {
      const list = await listPublicPrograms()
      setPrograms(list)
    } catch (error) {
      setProgramsError(friendlyRegistrationError(error))
    } finally {
      setProgramsLoading(false)
    }
  }

  useEffect(() => {
    void loadPrograms()
  }, [])

  const loadWilayah = async () => {
    setWilayahLoading(true)
    setWilayahError('')
    try {
      setWilayah(await fetchWilayah())
    } catch (error) {
      setWilayahError(error instanceof Error ? error.message : 'Gagal memuat daftar kota.')
    } finally {
      setWilayahLoading(false)
    }
  }

  useEffect(() => {
    if (step === 1 && wilayah.length === 0 && !wilayahLoading && !wilayahError) {
      void loadWilayah()
    }
  }, [step, wilayah.length, wilayahLoading, wilayahError])

  const level = values.educationLevel ?? ''
  const isOtherLevel = level === 'OTHER'
  const isGapYear = level === 'GAP_YEAR'
  const majorChoices = schoolMajorOptions(level)
  const majorSelectChoices = majorChoices.filter((item) => item !== smkMajorOther)
  const showMajor = level === 'SMA' || level === 'SMK' || isOtherLevel
  const cityOption = wilayah.find((item) => item.code === values.cityCode)
  const schoolCityOption = wilayah.find((item) => item.code === values.schoolCityCode)
  const schoolCode = schoolCityOption?.schoolCode ?? cityOption?.schoolCode ?? ''
  const selectedCampus = findUpnCampus(values.targetUniversity ?? '')
  const facultyChoices = selectedCampus?.faculties ?? []
  const programChoices = facultyChoices.find((faculty) => faculty.name === selectedFaculty)?.programs ?? []
  const pathwayChoices = selectedCampus
    ? [...selectedCampus.pathways, otherPathwayOption]
    : selectionPathwayOptions

  useEffect(() => {
    const term = schoolQuery.trim()
    if (isOtherLevel || isGapYear || manualSchool || schoolPicked || !schoolOpen || !term || !schoolCode) {
      setSchoolResults([])
      setSchoolSearching(false)
      setSchoolSearchError('')
      return
    }

    const controller = new AbortController()
    setSchoolSearching(true)
    setSchoolSearchError('')
    const timer = window.setTimeout(() => {
      searchSchools({ nama: term, kodeWilayah: schoolCode, bentukPendidikan: level, signal: controller.signal })
        .then((items) => {
          if (!controller.signal.aborted) setSchoolResults(items)
        })
        .catch((error) => {
          if (!controller.signal.aborted) {
            setSchoolSearchError(error instanceof Error ? error.message : 'Gagal mencari sekolah.')
          }
        })
        .finally(() => {
          if (!controller.signal.aborted) setSchoolSearching(false)
        })
    }, 400)

    return () => {
      window.clearTimeout(timer)
      controller.abort()
    }
  }, [schoolQuery, schoolCode, level, isOtherLevel, manualSchool, schoolPicked, schoolOpen])

  // Tutup dropdown pencarian sekolah saat halaman discroll agar tidak menghalangi konten di belakang.
  useEffect(() => {
    if (!schoolOpen) return
    const handleScroll = () => setSchoolOpen(false)
    window.addEventListener('scroll', handleScroll)
    return () => window.removeEventListener('scroll', handleScroll)
  }, [schoolOpen])

  const resetSchoolAndMajor = () => {
    setValue('schoolName', '')
    setValue('schoolNpsn', '')
    setValue('schoolMajor', '')
    setSchoolQuery('')
    setSchoolPicked(false)
    setSchoolOpen(false)
    setSchoolResults([])
    setSchoolSearchError('')
    setManualSchool(false)
    setManualMajor(false)
  }

  const handleCityChange = (code: string) => {
    const option = wilayah.find((item) => item.code === code)
    setValue('cityCode', code, { shouldValidate: true })
    setValue('city', option?.label ?? '', { shouldValidate: true })
    setValue('schoolCityCode', code, { shouldValidate: true })
    setValue('schoolCity', option?.label ?? '', { shouldValidate: true })
    resetSchoolAndMajor()
  }

  const handleSchoolCityChange = (code: string) => {
    const option = wilayah.find((item) => item.code === code)
    setValue('schoolCityCode', code, { shouldValidate: true })
    setValue('schoolCity', option?.label ?? '', { shouldValidate: true })
    resetSchoolAndMajor()
  }

  const handleLevelChange = (value: string) => {
    setValue('educationLevel', value, { shouldValidate: true })
    resetSchoolAndMajor()
  }

  const pickSchool = (school: SchoolOption) => {
    setValue('schoolName', school.nama, { shouldValidate: true })
    setValue('schoolNpsn', school.npsn)
    setSchoolQuery(school.nama)
    setSchoolPicked(true)
    setSchoolOpen(false)
    setSchoolResults([])
    setSchoolSearchError('')
  }

  const handleNext = async () => {
    setSubmitError('')
    const valid = await trigger(stepFields[step], { shouldFocus: true })
    if (!valid) return

    if (step === 2) {
      const selectedProgram = programs.find((program) => program.id === getValues('programId'))
      if (!selectedProgram || !selectedProgram.isAvailable) {
        setError('programId', { type: 'manual', message: 'Pilih program yang masih aktif dan tersedia.' })
        return
      }
    }

    setStep((current) => Math.min(4, current + 1))
  }

  const onSubmit = async (data: RegistrationForm) => {
    if (step !== 4) return
    setSubmitError('')
    const input: RegistrationInput = {
      fullName: data.fullName.trim(),
      email: data.email.trim().toLowerCase(),
      phone: normalizePhone(data.phone),
      gender: data.gender || '',
      dateOfBirth: data.dateOfBirth || '',
      schoolName: data.schoolName.trim(),
      schoolNpsn: (data.schoolNpsn ?? '').trim(),
      educationLevel: data.educationLevel as EducationLevel,
      educationLevelOther: (data.educationLevelOther ?? '').trim(),
      graduationYear: Number(data.graduationYear),
      city: data.city.trim(),
      cityCode: data.cityCode,
      schoolCity: data.schoolCity.trim(),
      schoolCityCode: data.schoolCityCode,
      schoolMajor: (data.schoolMajor ?? '').trim(),
      programId: data.programId,
      targetUniversity: data.targetUniversity.trim(),
      targetStudyProgram: data.targetStudyProgram.trim(),
      selectionPathway: data.selectionPathway,
      selectionYear: Number(data.selectionYear),
      referralSource: data.referralSource || '',
      referralSourceOther: (data.referralSourceOther ?? '').trim(),
      motivation: (data.motivation ?? '').trim(),
      additionalNotes: (data.additionalNotes ?? '').trim(),
    }

    try {
      const registration: Registration = await submitRegistration(input)
      try {
        sessionStorage.setItem('evenlyns-registration-success', JSON.stringify(registration))
      } catch {
        // sessionStorage opsional; state navigasi tetap membawa data.
      }
      // Simpan kampus pilihan untuk onboarding (fallback lokal).
      const campusCode = findUpnCampus(data.targetUniversity)?.code.toLowerCase()
      if (campusCode) saveRegistrationCampus(registration.email, campusCode)
      showToast('Pendaftaran berhasil dikirim.', 'success')
      navigate('/pendaftaran/sukses', { state: { registration }, replace: true })
    } catch (error) {
      if (error instanceof RegistrationError && error.code === 'EMAIL_EXISTS') {
        setStep(0)
        setError('email', { type: 'manual', message: error.message })
        showToast(error.message, 'error')
        return
      }
      const message = friendlyRegistrationError(error)
      setSubmitError(message)
      showToast(message, 'error')
    }
  }

  const selectedProgram = programs.find((program) => program.id === values.programId)

  return (
    <div className="landing-light min-h-screen bg-bg text-ink">
      <header className="sticky top-0 z-40 border-b border-line bg-surface">
        <div className="mx-auto flex h-16 max-w-[1120px] items-center justify-between gap-3 px-4 md:px-6">
          <Link to="/" aria-label="Evenlyns beranda"><Logo /></Link>
          <div className="flex items-center gap-2">
            <span className="hidden text-xs text-muted sm:inline">Sudah punya akun?</span>
            <Link to="/masuk" className="btn btn-outline !rounded-xl !px-4 !py-2 !text-xs">Masuk</Link>
          </div>
        </div>
      </header>

      <div className="relative overflow-hidden bg-[#163283] text-white">
        <img
          src="/assets/evenlyns/landing/registration-banner.svg"
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute bottom-0 right-0 h-auto w-[520px] max-w-none opacity-60 lg:inset-0 lg:h-full lg:w-full lg:object-cover lg:object-right lg:opacity-100"
        />
        <div className="relative mx-auto flex max-w-[1120px] flex-col gap-4 px-4 py-7 md:flex-row md:items-end md:justify-between md:px-6 md:py-9">
          <div className="max-w-2xl">
            <h1 className="font-display text-2xl font-extrabold leading-tight sm:text-3xl md:text-[34px]">
              Daftar Bimbel Seleksi Mandiri<br className="hidden sm:block" /> Bela Negara UPN
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-white/85">
              Lengkapi data diri, pilih program, lalu kirim pendaftaran. Nomor pendaftaran dan cara pembayaran muncul setelah data tersimpan.
            </p>
          </div>
          <a href={waLink} target="_blank" rel="noreferrer" className="btn shrink-0 !rounded-xl border border-white/40 bg-white/10 !px-4 !py-2.5 !text-xs !text-white hover:bg-white/20">
            <ChatCircle size={15} /> Tanya Lani via WhatsApp
          </a>
        </div>
      </div>

      <main className="mx-auto max-w-[1120px] px-4 py-7 md:px-6 md:py-10">
        <div className="grid min-w-0 gap-6 lg:grid-cols-[250px_minmax(0,1fr)]">
          <aside className="min-w-0 space-y-4">
            <nav aria-label="Langkah pendaftaran" className="rounded-2xl border border-line bg-surface p-4">
              <p className="font-display text-sm font-extrabold text-[#153382]">Alur Pendaftaran</p>
              <p className="mt-0.5 text-[11px] text-muted">Langkah {step + 1} dari {steps.length}</p>
              <ol className="relative mt-4 space-y-1 before:absolute before:bottom-4 before:left-[15px] before:top-4 before:w-px before:bg-line">
                {steps.map((item, index) => {
                  const active = index === step
                  const done = index < step
                  return (
                    <li key={item.title} className="relative">
                      <button
                        type="button"
                        disabled={index > step}
                        onClick={() => index < step && setStep(index)}
                        aria-current={active ? 'step' : undefined}
                        className={cn(
                          'flex w-full items-center gap-3 rounded-xl px-2 py-2.5 text-left transition-colors',
                          active ? 'bg-accent-soft/80' : done ? 'hover:bg-bg' : 'cursor-default',
                        )}
                      >
                        <span className={cn(
                          'relative z-10 grid h-8 w-8 shrink-0 place-items-center rounded-lg text-xs font-extrabold',
                          active ? 'bg-[#153382] text-white' : done ? 'bg-success/15 text-success' : 'border border-line bg-surface text-muted',
                        )}>
                          {done ? <Check size={15} weight="bold" /> : String(index + 1).padStart(2, '0')}
                        </span>
                        <span className="min-w-0">
                          <span className={cn('block font-display text-xs font-extrabold', active ? 'text-[#153382]' : done ? 'text-ink' : 'text-muted')}>
                            {item.title}
                          </span>
                          <span className="block text-[10px] text-muted">{item.subtitle}</span>
                        </span>
                      </button>
                    </li>
                  )
                })}
              </ol>
            </nav>

            <div className="rounded-2xl border border-line bg-surface p-4">
              <p className="font-display text-xs font-extrabold text-[#153382]">Ringkasan pilihanmu</p>
              {selectedProgram ? (
                <div className="mt-3 border-t border-line pt-3">
                  <p className="font-display text-sm font-extrabold leading-snug">{selectedProgram.name}</p>
                  <p className="mt-1 text-base font-extrabold text-[#153382]">{formatRupiah(selectedProgram.price)}</p>
                  <p className="mt-1 text-[11px] text-muted">
                    {selectedProgram.isAvailable ? `Sisa ${selectedProgram.quotaRemaining} kuota` : 'Kuota penuh'} · {selectedProgram.duration}
                  </p>
                  {values.targetUniversity && (
                    <p className="mt-3 border-t border-line pt-2 text-[11px] text-muted">
                      Target: <strong className="text-ink">{values.targetUniversity}</strong>
                    </p>
                  )}
                </div>
              ) : (
                <p className="mt-3 border-t border-line pt-3 text-[11px] leading-relaxed text-muted">
                  Program dan target kampusmu akan tampil di sini setelah dipilih pada langkah Program.
                </p>
              )}
            </div>
          </aside>

          <section className="min-w-0 rounded-2xl border border-line bg-surface">
            <div className="border-b border-line bg-bg/50 px-5 py-5 sm:px-7">
              <p className="font-display text-[11px] font-extrabold tracking-[0.08em] text-[#2B5FD9]">
                LANGKAH {String(step + 1).padStart(2, '0')} / {String(steps.length).padStart(2, '0')}
              </p>
              <h2 className="mt-1 font-display text-xl font-extrabold text-[#153382] sm:text-2xl">{steps[step].title}</h2>
              <p className="mt-1 text-xs leading-relaxed text-muted">
                {step === 0 && 'Isi data pribadi yang bisa dihubungi. Email aktif dan nomor WhatsApp wajib valid.'}
                {step === 1 && 'Ceritakan pendidikan terakhirmu. Pilih Other jika jenjangmu tidak ada di daftar.'}
                {step === 2 && 'Pilih program belajar yang tersedia dan tentukan target kampus serta jalur seleksimu.'}
                {step === 3 && 'Bagian ini opsional, tapi membantu kami memahami kebutuhan belajarmu.'}
                {step === 4 && 'Periksa kembali seluruh data sebelum dikirim. Kamu masih bisa kembali untuk mengedit.'}
              </p>
            </div>

            <form onSubmit={handleSubmit(onSubmit, () => showToast('Periksa kembali isian wajib sebelum mengirim.', 'error'))} noValidate className="px-5 py-6 sm:px-7">
              <div className="space-y-5">
                {step === 0 && (
                  <>
                    <FieldGroup title="Identitas">
                      <div className="grid gap-4 sm:grid-cols-2">
                        <div className="sm:col-span-2">
                          <Field label="Nama Lengkap" htmlFor="reg-name" required error={errors.fullName?.message}>
                            <input id="reg-name" className="input" placeholder="Sesuai nama di ijazah/rapor" autoComplete="name" {...register('fullName')} />
                          </Field>
                        </div>
                        <Field label="Jenis Kelamin" htmlFor="reg-gender" error={errors.gender?.message}>
                          <Select
                            id="reg-gender"
                            label="Jenis Kelamin"
                            value={values.gender ?? ''}
                            onChange={(value) => setValue('gender', value)}
                            options={genderOptions}
                            placeholder="Pilih (opsional)"
                          />
                        </Field>
                        <Field label="Tanggal Lahir" htmlFor="reg-dob" error={errors.dateOfBirth?.message}>
                          <input id="reg-dob" className="input" type="date" {...register('dateOfBirth')} />
                        </Field>
                      </div>
                    </FieldGroup>
                    <FieldGroup title="Kontak">
                      <div className="grid gap-4 sm:grid-cols-2">
                        <Field label="Email Aktif" htmlFor="reg-email" required error={errors.email?.message} hint="Dipakai untuk cek status pendaftaran dan informasi pembayaran.">
                          <input
                            id="reg-email"
                            className="input"
                            type="email"
                            placeholder="nama@email.com"
                            autoComplete="email"
                            {...register('email')}
                            onBlur={async (event) => {
                              await trigger('email')
                              const value = event.target.value.trim().toLowerCase()
                              if (!value || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) return
                              setEmailChecking(true)
                              const available = await checkEmailAvailable(value)
                              setEmailChecking(false)
                              if (!available) {
                                setEmailAvailable(false)
                                setError('email', { type: 'manual', message: 'Email ini sudah terdaftar. Gunakan email lain.' })
                              } else {
                                setEmailAvailable(true)
                                if (errors.email?.type === 'manual') setError('email', { type: 'manual', message: '' })
                              }
                            }}
                          />
                          {emailChecking && <p className="mt-1.5 text-[11px] text-muted">Memeriksa ketersediaan email...</p>}
                        </Field>
                        <Field label="Nomor WhatsApp" htmlFor="reg-phone" required error={errors.phone?.message} hint="Contoh: 081234567890 atau 6281234567890.">
                          <input id="reg-phone" className="input" type="tel" placeholder="08xxxxxxxxxx" autoComplete="tel" {...register('phone')} onBlur={() => void trigger('phone')} />
                        </Field>
                      </div>
                    </FieldGroup>
                  </>
                )}

                {step === 1 && (
                  <>
                    <FieldGroup title="Domisili">
                      <Field
                        label="Kota Domisili"
                        htmlFor="reg-city"
                        required
                        error={errors.city?.message || errors.cityCode?.message}
                        hint="Pilih kota/kabupaten dan provinsi tempat tinggalmu."
                      >
                        {wilayahLoading ? (
                          <input id="reg-city" className="input" disabled placeholder="Memuat daftar kota..." />
                        ) : wilayahError ? (
                          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-danger/40 bg-danger/5 px-3 py-2 text-xs text-danger">
                            <span>{wilayahError}</span>
                            <button type="button" onClick={() => void loadWilayah()} className="font-bold underline">Coba lagi</button>
                          </div>
                        ) : (
                          <Select
                            id="reg-city"
                            label="Kota Domisili"
                            searchable
                            value={values.cityCode ?? ''}
                            onChange={handleCityChange}
                            options={wilayah.map((item) => ({ value: item.code, label: item.label }))}
                            placeholder="Cari kota/kabupaten, provinsi"
                          />
                        )}
                      </Field>
                    </FieldGroup>

                    <fieldset
                      disabled={!values.cityCode}
                      className={cn('space-y-5', !values.cityCode && 'opacity-60')}
                    >
                      {!values.cityCode && (
                        <p className="text-[11px] text-muted">Pilih Kota Domisili dulu untuk mengisi asal sekolah.</p>
                      )}
                      <FieldGroup title="Asal Sekolah">
                        <div className="grid gap-4 sm:grid-cols-2">
                          <Field label="Jenjang Pendidikan" htmlFor="reg-level" required error={errors.educationLevel?.message}>
                            <Select
                              id="reg-level"
                              label="Jenjang Pendidikan"
                              value={values.educationLevel ?? ''}
                              onChange={handleLevelChange}
                              options={educationLevelOptions}
                              placeholder="Pilih jenjang"
                            />
                          </Field>
                          {isOtherLevel && (
                            <Field label="Jenjang Lainnya" htmlFor="reg-level-other" required error={errors.educationLevelOther?.message}>
                              <input
                                id="reg-level-other"
                                className="input"
                                placeholder="Tuliskan jenjang pendidikanmu"
                                {...register('educationLevelOther')}
                              />
                            </Field>
                          )}
                          <Field
                            label="Kota Sekolah"
                            htmlFor="reg-school-city"
                            required
                            error={errors.schoolCity?.message || errors.schoolCityCode?.message}
                            hint="Otomatis mengikuti domisili, bisa diganti."
                          >
                            <Select
                              id="reg-school-city"
                              label="Kota Sekolah"
                              searchable
                              value={values.schoolCityCode ?? ''}
                              onChange={handleSchoolCityChange}
                              options={wilayah.map((item) => ({ value: item.code, label: item.label }))}
                              placeholder="Cari kota/kabupaten, provinsi"
                            />
                          </Field>
                          <Field label="Tahun Kelulusan" htmlFor="reg-graduation" required error={errors.graduationYear?.message}>
                            <Select
                              id="reg-graduation"
                              label="Tahun Kelulusan"
                              value={values.graduationYear ?? ''}
                              onChange={(value) => setValue('graduationYear', value, { shouldValidate: true })}
                              options={graduationYearOptions().map((year) => ({ value: year, label: year }))}
                              placeholder="Pilih tahun"
                            />
                          </Field>

                          <div className="sm:col-span-2">
                            <Field
                              label="Nama Sekolah"
                              htmlFor="reg-school"
                              required
                              error={errors.schoolName?.message}
                              hint={isOtherLevel ? 'Jenjang Other: ketik nama sekolah secara manual.' : 'Ketik nama sekolah untuk mencari dari data sekolah.'}
                            >
                              {isOtherLevel || manualSchool ? (
                                <input
                                  id="reg-school"
                                  className="input"
                                  value={values.schoolName ?? ''}
                                  onChange={(event) => {
                                    setValue('schoolName', event.target.value, { shouldValidate: true })
                                    setValue('schoolNpsn', '')
                                  }}
                                  placeholder="Tuliskan nama sekolah"
                                />
                              ) : null}
                              {manualSchool && !isOtherLevel && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setManualSchool(false)
                                    setSchoolQuery('')
                                    setValue('schoolName', '')
                                    setValue('schoolNpsn', '')
                                  }}
                                  className="mt-1.5 text-[11px] font-bold text-[#153382] underline"
                                >
                                  Cari dari daftar sekolah lagi
                                </button>
                              )}
                              {!isOtherLevel && !manualSchool && (
                                <div className="relative">
                                  <input
                                    id="reg-school"
                                    className="input"
                                    role="combobox"
                                    aria-expanded={schoolOpen && schoolQuery.trim().length > 0}
                                    aria-controls="reg-school-list"
                                    autoComplete="off"
                                    value={schoolQuery}
                                    onFocus={() => setSchoolOpen(true)}
                                    onBlur={() => window.setTimeout(() => setSchoolOpen(false), 150)}
                                    onChange={(event) => {
                                      const next = event.target.value
                                      setSchoolQuery(next)
                                      setSchoolPicked(false)
                                      setSchoolOpen(true)
                                      setValue('schoolName', '')
                                      setValue('schoolNpsn', '')
                                    }}
                                    placeholder="Ketik nama sekolah"
                                  />
                                  {schoolOpen && schoolQuery.trim().length > 0 && (
                                    <div
                                      id="reg-school-list"
                                      role="listbox"
                                      className="absolute z-30 mt-1 max-h-64 w-full overflow-y-auto rounded-xl border border-line bg-surface p-1.5 shadow-modal"
                                    >
                                      {schoolSearching && (
                                        <p className="px-3 py-3 text-xs text-muted">Mencari sekolah...</p>
                                      )}
                                      {schoolSearchError && (
                                        <p className="px-3 py-3 text-xs font-semibold text-danger" role="alert">{schoolSearchError}</p>
                                      )}
                                      {!schoolSearching && !schoolSearchError && schoolResults.length === 0 && (
                                        <p className="px-3 py-3 text-xs text-muted">Sekolah tidak ditemukan di kota dan jenjang ini.</p>
                                      )}
                                      {schoolResults.map((school) => (
                                        <button
                                          key={school.npsn || school.nama}
                                          type="button"
                                          role="option"
                                          aria-selected={values.schoolNpsn === school.npsn}
                                          onMouseDown={(event) => event.preventDefault()}
                                          onClick={() => pickSchool(school)}
                                          className="flex w-full flex-col gap-0.5 rounded-lg px-3 py-2 text-left hover:bg-accent-soft/70"
                                        >
                                          <span className="text-xs font-bold text-ink">{school.nama}</span>
                                          <span className="text-[11px] text-muted">
                                            {school.status || 'Status tidak tercantum'}
                                            {school.kecamatan ? ` · Kec. ${school.kecamatan}` : ''}
                                            {school.npsn ? ` · NPSN ${school.npsn}` : ''}
                                          </span>
                                        </button>
                                      ))}
                                      <button
                                        type="button"
                                        onMouseDown={(event) => event.preventDefault()}
                                        onClick={() => {
                                          setManualSchool(true)
                                          setSchoolOpen(false)
                                          setSchoolResults([])
                                          setValue('schoolName', schoolQuery.trim(), { shouldValidate: true })
                                          setValue('schoolNpsn', '')
                                        }}
                                        className="w-full rounded-lg border-t border-line px-3 py-2.5 text-left text-xs font-bold text-[#153382] hover:bg-bg"
                                      >
                                        Tidak ada di daftar? Isi nama sekolah manual
                                      </button>
                                    </div>
                                  )}
                                  {schoolPicked && values.schoolNpsn && (
                                    <p className="mt-1.5 text-[11px] text-muted">Tersimpan: NPSN {values.schoolNpsn}</p>
                                  )}
                                </div>
                              )}
                            </Field>
                          </div>

                          {showMajor && (
                            <Field
                              label="Jurusan Sekolah"
                              htmlFor="reg-major"
                              error={errors.schoolMajor?.message}
                              hint={level === 'SMK' ? 'Pilih kompetensi keahlian sesuai sekolah terpilih.' : undefined}
                            >
                              {isOtherLevel || manualMajor ? (
                                <input
                                  id="reg-major"
                                  className="input"
                                  value={values.schoolMajor ?? ''}
                                  onChange={(event) => setValue('schoolMajor', event.target.value, { shouldValidate: true })}
                                  placeholder="Tuliskan jurusan sekolah (opsional)"
                                />
                              ) : (
                                <Select
                                  id="reg-major"
                                  label="Jurusan Sekolah"
                                  searchable
                                  value={values.schoolMajor ?? ''}
                                  onChange={(value) => {
                                    if (value === smkMajorOther) {
                                      setManualMajor(true)
                                      setValue('schoolMajor', '', { shouldValidate: true })
                                      return
                                    }
                                    setValue('schoolMajor', value, { shouldValidate: true })
                                  }}
                                  options={majorSelectChoices.map((item) => ({ value: item, label: item }))}
                                  placeholder="Pilih (opsional)"
                                />
                              )}
                            </Field>
                          )}
                        </div>
                      </FieldGroup>
                    </fieldset>
                  </>
                )}

                {step === 2 && (
                  <>
                    <div>
                      <p className="label" id="reg-program-label">Program Belajar <span className="text-danger" aria-hidden="true">*</span></p>
                      {programsLoading ? (
                        <div role="status" aria-label="Memuat program belajar" className="grid gap-3 sm:grid-cols-2">
                          {[1, 2].map((slot) => (
                            <div key={slot} className="animate-pulse rounded-xl border border-line p-4">
                              <div className="h-4 w-2/3 rounded bg-bg" />
                              <div className="mt-3 h-3 w-full rounded bg-bg" />
                              <div className="mt-2 h-3 w-4/5 rounded bg-bg" />
                              <div className="mt-4 h-6 w-24 rounded bg-bg" />
                            </div>
                          ))}
                        </div>
                      ) : programsError ? (
                        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-danger/40 bg-danger/5 px-4 py-3 text-xs font-semibold text-danger">
                          <span>{programsError}</span>
                          <button type="button" onClick={() => void loadPrograms()} className="btn btn-outline !rounded-xl !px-3 !py-1.5 !text-[11px]">Coba lagi</button>
                        </div>
                      ) : programs.length === 0 ? (
                        <div className="rounded-xl border border-line bg-bg px-4 py-4 text-xs text-muted">Belum ada program aktif yang bisa dipilih saat ini.</div>
                      ) : (
                        <div role="group" aria-labelledby="reg-program-label" className="grid gap-3 sm:grid-cols-2">
                          {programs.map((program) => {
                            const selected = values.programId === program.id
                            const disabled = !program.isAvailable
                            return (
                              <button
                                key={program.id}
                                type="button"
                                disabled={disabled}
                                onClick={() => setValue('programId', program.id, { shouldValidate: true })}
                                aria-pressed={selected}
                                className={cn(
                                  'flex flex-col rounded-xl border-2 p-4 text-left transition-colors',
                                  selected ? 'border-accent bg-accent-soft/70' : 'border-line bg-surface hover:border-accent/60',
                                  disabled && 'cursor-not-allowed opacity-60',
                                )}
                              >
                                <div className="flex items-start justify-between gap-2">
                                  <p className="font-display text-sm font-extrabold leading-snug text-[#153382]">{program.name}</p>
                                  <span className={cn(
                                    'grid h-5 w-5 shrink-0 place-items-center rounded-md border',
                                    selected ? 'border-accent bg-accent text-white' : 'border-line bg-surface',
                                  )}>
                                    {selected && <Check size={13} weight="bold" />}
                                  </span>
                                </div>
                                <p className="mt-2 text-xs leading-relaxed text-muted">{program.description}</p>
                                <div className="mt-3 flex items-baseline justify-between gap-2 border-t border-line/80 pt-3">
                                  <span className="font-display text-base font-extrabold text-[#153382]">{formatRupiah(program.price)}</span>
                                  <span className="text-[11px] font-semibold text-muted">
                                    {program.isAvailable ? `Sisa ${program.quotaRemaining} kuota` : 'Kuota penuh'}
                                  </span>
                                </div>
                                {program.benefits.length > 0 && (
                                  <ul className="mt-3 grid gap-1 text-[11px] text-muted">
                                    {program.benefits.slice(0, 3).map((benefit) => (
                                      <li key={benefit} className="flex items-start gap-1.5">
                                        <Check size={12} weight="bold" className="mt-0.5 shrink-0 text-accent" />
                                        <span>{benefit}</span>
                                      </li>
                                    ))}
                                  </ul>
                                )}
                              </button>
                            )
                          })}
                        </div>
                      )}
                      {errors.programId && <p className="mt-1.5 text-xs font-semibold text-danger" role="alert">{errors.programId.message}</p>}
                    </div>

                    <FieldGroup title="Target Seleksi">
                      <div className="grid gap-4 sm:grid-cols-2">
                        <Field label="Target Universitas" htmlFor="reg-university" required error={errors.targetUniversity?.message} hint="Pilih kampus UPN tujuan.">
                          <Select
                            id="reg-university"
                            label="Target Universitas"
                            searchable
                            value={values.targetUniversity ?? ''}
                            onChange={(value) => {
                              setValue('targetUniversity', value, { shouldValidate: true })
                              setSelectedFaculty('')
                              setValue('targetStudyProgram', '', { shouldValidate: true })
                              setValue('selectionPathway', '', { shouldValidate: true })
                            }}
                            options={upnCampuses.map((campus) => ({ value: campus.name, label: campus.name }))}
                            placeholder="Pilih kampus UPN"
                          />
                        </Field>
                        <Field label="Fakultas" htmlFor="reg-faculty" required={Boolean(selectedCampus)} hint="Pilih fakultas di kampus terpilih.">
                          <Select
                            id="reg-faculty"
                            label="Fakultas"
                            searchable
                            disabled={!selectedCampus}
                            value={selectedFaculty}
                            onChange={(value) => {
                              setSelectedFaculty(value)
                              setValue('targetStudyProgram', '', { shouldValidate: true })
                            }}
                            options={facultyChoices.map((faculty) => ({ value: faculty.name, label: faculty.name }))}
                            placeholder={selectedCampus ? 'Pilih fakultas' : 'Pilih kampus dulu'}
                          />
                        </Field>
                        <Field label="Target Program Studi" htmlFor="reg-study-program" required error={errors.targetStudyProgram?.message} hint="Pilih program studi dari fakultas terpilih.">
                          <Select
                            id="reg-study-program"
                            label="Target Program Studi"
                            searchable
                            disabled={!selectedFaculty}
                            value={values.targetStudyProgram ?? ''}
                            onChange={(value) => setValue('targetStudyProgram', value, { shouldValidate: true })}
                            options={programChoices.map((program) => ({ value: program, label: program }))}
                            placeholder={selectedFaculty ? 'Pilih program studi' : 'Pilih fakultas dulu'}
                          />
                        </Field>
                        <Field label="Jalur Seleksi" htmlFor="reg-pathway" required error={errors.selectionPathway?.message} hint={selectedCampus ? `Jalur mandiri yang tersedia di ${selectedCampus.shortName}.` : 'Pilih kampus dulu untuk melihat jalur mandiri.'}>
                          <Select
                            id="reg-pathway"
                            label="Jalur Seleksi"
                            searchable
                            disabled={!selectedCampus}
                            value={values.selectionPathway ?? ''}
                            onChange={(value) => setValue('selectionPathway', value, { shouldValidate: true })}
                            options={pathwayChoices.map((option) => ({ value: option.value, label: option.label }))}
                            placeholder={selectedCampus ? 'Pilih jalur seleksi' : 'Pilih kampus dulu'}
                          />
                        </Field>
                        <Field label="Tahun Seleksi" htmlFor="reg-selection-year" required error={errors.selectionYear?.message}>
                          <Select
                            id="reg-selection-year"
                            label="Tahun Seleksi"
                            value={values.selectionYear ?? ''}
                            onChange={(value) => setValue('selectionYear', value, { shouldValidate: true })}
                            options={selectionYearOptions().map((year) => ({ value: year, label: year }))}
                            placeholder="Pilih tahun seleksi"
                          />
                        </Field>
                      </div>
                    </FieldGroup>
                  </>
                )}

                {step === 3 && (
                  <FieldGroup title="Informasi Tambahan (Opsional)">
                    <div className="space-y-4">
                      <div className="grid gap-4 sm:grid-cols-2">
                        <Field label="Mengetahui Evenlyns dari mana?" htmlFor="reg-referral" error={errors.referralSource?.message}>
                          <Select
                            id="reg-referral"
                            label="Sumber informasi"
                            value={values.referralSource ?? ''}
                            onChange={(value) => setValue('referralSource', value, { shouldValidate: true })}
                            options={referralSourceOptions}
                            placeholder="Pilih (opsional)"
                          />
                        </Field>
                        {values.referralSource === 'OTHER' && (
                          <Field label="Sebutkan sumber lainnya" htmlFor="reg-referral-other" required error={errors.referralSourceOther?.message}>
                            <input id="reg-referral-other" className="input" placeholder="Tuliskan dari mana kamu tahu Evenlyns" {...register('referralSourceOther')} />
                          </Field>
                        )}
                      </div>
                      <Field label="Alasan Mengikuti Program" htmlFor="reg-motivation" error={errors.motivation?.message}>
                        <textarea id="reg-motivation" className="input min-h-24" placeholder="Ceritakan tujuan belajarmu (opsional)" {...register('motivation')} />
                      </Field>
                      <Field label="Catatan Tambahan" htmlFor="reg-notes" error={errors.additionalNotes?.message}>
                        <textarea id="reg-notes" className="input min-h-20" placeholder="Ada hal lain yang perlu kami ketahui? (opsional)" {...register('additionalNotes')} />
                      </Field>
                    </div>
                  </FieldGroup>
                )}

                {step === 4 && (
                  <div className="space-y-5">
                    <div className="divide-y divide-line rounded-xl border border-line">
                      <ReviewSection title="Data Diri" onEdit={() => setStep(0)}>
                        <ReviewRow label="Nama lengkap" value={values.fullName} />
                        <ReviewRow label="Email" value={values.email} />
                        <ReviewRow label="WhatsApp" value={values.phone} />
                        <ReviewRow label="Jenis kelamin" value={values.gender ? genderLabel(values.gender) : '-'} />
                        <ReviewRow label="Tanggal lahir" value={values.dateOfBirth || '-'} />
                      </ReviewSection>
                      <ReviewSection title="Pendidikan" onEdit={() => setStep(1)}>
                        <ReviewRow label="Kota domisili" value={values.city} />
                        <ReviewRow label="Kota sekolah" value={values.schoolCity || values.city} />
                        <ReviewRow label="Jenjang" value={educationLevelLabel(values.educationLevel, values.educationLevelOther)} />
                        <ReviewRow label="Asal sekolah" value={values.schoolName} />
                        {values.schoolNpsn && <ReviewRow label="NPSN" value={values.schoolNpsn} />}
                        <ReviewRow label="Jurusan sekolah" value={values.schoolMajor || '-'} />
                        <ReviewRow label="Tahun kelulusan" value={values.graduationYear} />
                      </ReviewSection>
                      <ReviewSection title="Program & Target" onEdit={() => setStep(2)}>
                        <ReviewRow label="Program" value={selectedProgram?.name ?? '-'} />
                        <ReviewRow label="Harga program" value={selectedProgram ? formatRupiah(selectedProgram.price) : '-'} />
                        <ReviewRow label="Durasi" value={selectedProgram?.duration ?? '-'} />
                        <ReviewRow label="Target universitas" value={values.targetUniversity} />
                        <ReviewRow label="Target program studi" value={values.targetStudyProgram} />
                        <ReviewRow label="Jalur seleksi" value={selectionPathwayLabel(values.selectionPathway)} />
                        <ReviewRow label="Tahun seleksi" value={values.selectionYear} />
                      </ReviewSection>
                      <ReviewSection title="Informasi Tambahan" onEdit={() => setStep(3)}>
                        <ReviewRow label="Sumber informasi" value={values.referralSource ? referralSourceLabel(values.referralSource, values.referralSourceOther) : '-'} />
                        <ReviewRow label="Alasan mengikuti" value={values.motivation || '-'} />
                        <ReviewRow label="Catatan tambahan" value={values.additionalNotes || '-'} />
                      </ReviewSection>
                    </div>

                    {selectedProgram && (
                      <div className="flex flex-wrap items-baseline justify-between gap-2 rounded-xl bg-[#153382] px-4 py-3.5 text-white">
                        <span className="text-xs text-white/85">Total tagihan pendaftaran · {selectedProgram.name}</span>
                        <span className="font-display text-lg font-extrabold">{formatRupiah(selectedProgram.price)}</span>
                      </div>
                    )}
                    <p className="text-[11px] leading-relaxed text-muted">
                      Setelah dikirim, status menjadi <strong className="text-ink">Menunggu Pembayaran</strong> dan admin akan menyampaikan informasi pembayaran.
                    </p>

                    <div className="space-y-3 rounded-xl border border-line bg-bg/60 px-4 py-4">
                      <div>
                        <label htmlFor="reg-statement" className="flex cursor-pointer items-start gap-2.5 text-xs leading-relaxed text-muted">
                          <input id="reg-statement" type="checkbox" className="mt-0.5 h-4 w-4 shrink-0 accent-[var(--accent)]" {...register('statementConfirmed')} />
                          <span>Saya menyatakan informasi yang diberikan sudah benar. <span className="text-danger" aria-hidden="true">*</span></span>
                        </label>
                        {errors.statementConfirmed && <p className="mt-1 text-xs font-semibold text-danger" role="alert">{errors.statementConfirmed.message}</p>}
                      </div>
                      <div>
                        <label htmlFor="reg-privacy" className="flex cursor-pointer items-start gap-2.5 text-xs leading-relaxed text-muted">
                          <input id="reg-privacy" type="checkbox" className="mt-0.5 h-4 w-4 shrink-0 accent-[var(--accent)]" {...register('privacyAgreed')} />
                          <span>
                            Saya menyetujui <Link to="/ketentuan" target="_blank" rel="noopener noreferrer" className="font-bold text-[#153382] underline decoration-accent decoration-2 underline-offset-2">ketentuan pendaftaran</Link> dan <Link to="/privasi" target="_blank" rel="noopener noreferrer" className="font-bold text-[#153382] underline decoration-accent decoration-2 underline-offset-2">kebijakan privasi</Link> Evenlyns. <span className="text-danger" aria-hidden="true">*</span>
                          </span>
                        </label>
                        {errors.privacyAgreed && <p className="mt-1 text-xs font-semibold text-danger" role="alert">{errors.privacyAgreed.message}</p>}
                      </div>
                      {(!statementConfirmed || !privacyAgreed) && (
                        <p className="text-[11px] text-muted">Tombol Kirim Pendaftaran aktif setelah kedua persetujuan dicentang.</p>
                      )}
                    </div>
                  </div>
                )}

                {submitError && <p className="rounded-xl border border-danger/40 bg-danger/5 p-3 text-xs font-semibold text-danger" role="alert">{submitError}</p>}
              </div>

              <div className="mt-7 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-5">
                {step > 0 ? (
                  <button type="button" onClick={() => setStep((current) => Math.max(0, current - 1))} className="btn btn-outline !rounded-xl !text-xs" disabled={isSubmitting}>
                    Kembali
                  </button>
                ) : (
                  <Link to="/" className="btn btn-outline !rounded-xl !text-xs">Kembali ke Beranda</Link>
                )}

                {step < 4 ? (
                  <button type="button" onClick={() => void handleNext()} disabled={step === 0 && !emailAvailable} className="btn btn-primary !rounded-xl !text-xs">
                    Lanjut ke {steps[step + 1].title}
                  </button>
                ) : (
                  <button type="submit" disabled={!statementConfirmed || !privacyAgreed || isSubmitting} className="btn btn-primary !rounded-xl !text-xs">
                    {isSubmitting ? <><CircleNotch size={15} className="animate-spin" /> Mengirim pendaftaran...</> : 'Kirim Pendaftaran'}
                  </button>
                )}
              </div>
            </form>
          </section>
        </div>
      </main>
    </div>
  )
}
