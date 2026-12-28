import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowUp, Award, Bell, BookOpen, Bookmark, CalendarDays, ChevronDown, Compass, Download,
  ExternalLink, Flame, Gamepad2, Instagram, Lightbulb, ListChecks, Menu, MessageCircle, Palette,
  Route, ScrollText, Search, ShieldCheck, Smartphone, Sparkles, Swords, Target, Timer, Trophy,
  Users, X,
} from 'lucide-react'
import { Logo } from '@/components/Illustrations'
import { games, quests } from '@/data/content'

const asset = (name: string, ext: 'webp' | 'svg' = 'webp') => `/assets/evenlyns/landing/${name}.${ext}`

type TestimonialImage = { src: string; name: string }

// Semua gambar di src/assets/testimoni otomatis tampil sebagai testimoni.
// Format didukung: png, jpg, jpeg, webp, avif. Nama file bebas.
const testimonialImages: TestimonialImage[] = Object.entries(
  import.meta.glob('/src/assets/testimoni/*.{png,jpg,jpeg,webp,avif}', {
    eager: true,
    query: '?url',
    import: 'default',
  }),
)
  .sort(([a], [b]) => a.localeCompare(b, undefined, { numeric: true }))
  .map(([filePath, src]) => ({
    src: String(src),
    name: filePath.split('/').pop() ?? 'testimoni',
  }))

const placeholderTestimonials: TestimonialImage[] = Array.from({ length: 5 }, (_, index) => ({
  src: '',
  name: `placeholder-${index + 1}`,
}))

const testimonialSource = testimonialImages.length > 0 ? testimonialImages : placeholderTestimonials
const testimonialLoop = testimonialSource.length >= 5
  ? testimonialSource
  : Array.from({ length: 5 }, (_, index) => testimonialSource[index % testimonialSource.length])
const testimonialRows = [testimonialLoop, [...testimonialLoop].reverse()]
const testimonialTilts = ['-rotate-2', 'rotate-1', 'rotate-2', '-rotate-1', 'rotate-0']

const waLink = `https://wa.me/6283124708827?text=${encodeURIComponent('Halo Lani, saya ingin bertanya tentang Bimbel Seleksi Mandiri Bela Negara UPN (Evenlyns).')}`

const navLinks = [
  { label: 'Beranda', href: '#beranda' },
  { label: 'Program', href: '#program' },
  { label: 'Fitur', href: '#fitur' },
  { label: 'Keunggulan', href: '#keunggulan' },
  { label: 'Testimoni', href: '#testimoni' },
  { label: 'FAQ', href: '#faq' },
  { label: 'Tentang', href: '#tentang' },
]

// Urutan sesuai DOM, dipakai untuk menentukan section aktif saat scroll.
const sectionIds = ['beranda', 'program', 'fitur', 'keunggulan', 'testimoni', 'faq', 'tentang']

const features = [
  {
    icon: Compass,
    title: 'Materi Seleksi Mandiri',
    text: 'Materi dibagi per program, subtes, dan mata pelajaran supaya mudah dicari.',
  },
  {
    icon: BookOpen,
    title: 'Modul belajar',
    text: 'Setiap topik punya ringkasan materi yang bisa dibuka sebelum latihan soal.',
  },
  {
    icon: ListChecks,
    title: 'Kuis dan pembahasan',
    text: 'Kerjakan soal per topik, lalu baca pembahasan dan lihat riwayat skor.',
  },
  {
    icon: Gamepad2,
    title: 'Game edukatif',
    text: `${games.length} game untuk latihan ringan di sela belajar.`,
  },
  {
    icon: ScrollText,
    title: 'Quest belajar',
    text: `${quests.length} quest harian dan mingguan dengan hadiah XP.`,
  },
  {
    icon: Route,
    title: 'Journey',
    text: 'Lihat urutan materi yang sudah selesai dan yang belum dipelajari.',
  },
  {
    icon: Sparkles,
    title: 'Companion',
    text: 'Pilih karakter pendamping belajarmu.',
  },
  {
    icon: Swords,
    title: 'Duel pengetahuan',
    text: 'Ajak teman adu jawaban soal, lalu bandingkan hasilnya.',
  },
  {
    icon: Trophy,
    title: 'Peringkat',
    text: 'Lihat posisi belajarmu di leaderboard.',
  },
  {
    icon: Palette,
    title: 'Personalisasi',
    text: 'Ganti tema, warna aksen, kepadatan tampilan, dan latar aplikasi.',
  },
  {
    icon: Award,
    title: 'Progres belajar',
    text: 'XP, level, streak, badge, dan skill passport tersimpan di akunmu.',
  },
  {
    icon: MessageCircle,
    title: 'Teman dan pesan',
    text: 'Tambah teman dan kirim pesan langsung dari aplikasi.',
  },
  {
    icon: Users,
    title: 'Ruang belajar',
    text: 'Belajar bersama teman dalam satu ruang diskusi.',
  },
  {
    icon: Search,
    title: 'Pencarian global',
    text: 'Cari topik, kuis, game, quest, dan pengguna.',
  },
  {
    icon: Bell,
    title: 'Pusat notifikasi',
    text: 'Notifikasi aktivitas dan pengingat belajar, termasuk lewat browser.',
  },
  {
    icon: Lightbulb,
    title: 'Curiosity box',
    text: 'Simpan pertanyaan yang muncul saat belajar untuk dibahas nanti.',
  },
  {
    icon: CalendarDays,
    title: 'Ringkasan belajar',
    text: 'Rekap aktivitas dan pencapaian mingguanmu.',
  },
  {
    icon: Smartphone,
    title: 'Pasang aplikasi',
    text: 'Pasang Evenlyns sebagai aplikasi dan buka materi utama saat offline.',
  },
  {
    icon: Flame,
    title: 'Streak harian',
    text: 'Streak bertambah setiap ada aktivitas belajar yang tercatat.',
  },
  {
    icon: Target,
    title: 'Target belajar',
    text: 'Atur target harian 5 sampai 30 menit saat onboarding. Dashboard dan timer mengikuti target itu.',
  },
  {
    icon: Timer,
    title: 'Focus Timer',
    text: 'Timer fokus dengan empat pilihan suasana, mode layar penuh, alarm, dan hadiah 20 XP.',
  },
  {
    icon: Bookmark,
    title: 'Koleksi catatan',
    text: 'Simpan modul dan catatan pribadi untuk dibaca ulang sebelum ujian.',
  },
  {
    icon: Download,
    title: 'Ekspor PDF',
    text: 'Unduh materi, kuis, dan catatan sebagai PDF, atau unduh semuanya dalam ZIP per topik.',
  },
  {
    icon: ShieldCheck,
    title: 'Keamanan akun',
    text: 'Login dengan email atau username, verifikasi email, reset kata sandi, dan sesi admin terpisah.',
  },
]

const programBenefits = [
  {
    icon: ListChecks,
    title: 'Latihan soal berbasis website',
    text: 'Soal latihan bisa dikerjakan langsung dari browser.',
  },
  {
    icon: Target,
    title: 'Try out mingguan',
    text: 'Ada try out tiap minggu untuk melihat kesiapanmu.',
  },
  {
    icon: Compass,
    title: 'Konsultasi jurusan dan IPI',
    text: 'Konsultasi pemilihan jurusan dan IPI bersama tentor.',
  },
  {
    icon: Users,
    title: 'Kelas Zoom 3 kali seminggu',
    text: 'Kelas live lewat Zoom tiga kali dalam seminggu.',
  },
  {
    icon: BookOpen,
    title: 'Akses 50+ materi digital',
    text: 'Tersedia lebih dari 50 materi belajar digital.',
  },
  {
    icon: Lightbulb,
    title: 'Strategi jitu seleksi mandiri',
    text: 'Bahas strategi pengerjaan dan persiapan seleksi mandiri.',
  },
]

const advantages = [
  {
    icon: Award,
    title: 'Tentor berpengalaman dari PTN ternama',
    text: 'Kelas dibimbing tentor dari PTN ternama.',
  },
  {
    icon: Route,
    title: 'Sistem belajar fleksibel dan terstruktur',
    text: 'Materi tersusun berurutan dan bisa diikuti sesuai jadwalmu.',
  },
  {
    icon: ShieldCheck,
    title: 'Pendampingan proses pendaftaran',
    text: 'Kamu dibantu memahami alur pendaftaran seleksi mandiri.',
  },
  {
    icon: Sparkles,
    title: 'Biaya terjangkau dengan fasilitas lengkap',
    text: 'Biaya program 55K dengan akses materi, try out, dan kelas Zoom.',
  },
]

const featuredUniverses = [
  {
    id: 'upnvj',
    title: 'Universitas Pembangunan Nasional "Veteran" Jakarta',
    image: 'logo-upnvj',
    jalur: 'SEMA UPNVJ · Akademik & Prestasi',
    description: 'Persiapan Seleksi Mandiri UPN "Veteran" Jakarta (SEMA UPNVJ) melalui Tes Literasi Bela Negara: 100 soal dalam 110 menit.',
    subcategories: ['Literasi Bela Negara', 'Bahasa Indonesia', 'Bahasa Inggris', 'Numerasi Bela Negara', 'Kewarganegaraan', 'Pancasila', 'Wawasan Kebangsaan'],
    officialLabel: 'penmaru.upnvj.ac.id',
    officialUrl: 'https://penmaru.upnvj.ac.id/',
  },
  {
    id: 'upnvy',
    title: 'Universitas Pembangunan Nasional "Veteran" Yogyakarta',
    image: 'logo-upnvy',
    jalur: 'Kapasitas Bela Negara-1 (BN-1) & BN-2',
    description: 'Persiapan Seleksi Mandiri Skema Kapasitas Bela Negara-1 (BN-1) UPN "Veteran" Yogyakarta. Tersedia juga skema BN-2 tanpa tes tulis.',
    subcategories: ['Potensi Skolastik', 'Pancasila', 'Sejarah Kebangsaan', 'Kewarganegaraan', 'Bela Negara'],
    officialLabel: 'pmb.upnyk.ac.id',
    officialUrl: 'https://pmb.upnyk.ac.id/',
  },
  {
    id: 'upnvjt',
    title: 'Universitas Pembangunan Nasional "Veteran" Jawa Timur',
    image: 'logo-upnvjt',
    jalur: 'SM-CBT · Jalur mandiri lainnya',
    description: 'Persiapan Seleksi Mandiri UPN "Veteran" Jawa Timur melalui SM-CBT. Jalur mandiri lain: SM-Unggul, SM-UTBK, dan SM-Prestasi.',
    subcategories: ['Tes Potensi Akademik', 'Literasi Bahasa Indonesia', 'Literasi Bahasa Inggris', 'Tes Matematika'],
    officialLabel: 'ppmb.upnjatim.ac.id',
    officialUrl: 'https://ppmb.upnjatim.ac.id/',
  },
]

const audiencePills = ['Siswa kelas 12', 'Gap year', 'Alumni SMA/SMK/MA']

const registrationSteps = [
  { title: 'Pilih kampus & jalur', text: 'Tentukan targetmu: UPNVJ (SEMA), UPNVY (BN-1/BN-2), atau UPNVT (SM-CBT).' },
  { title: 'Daftar & konsultasi', text: 'Chat Lani di WhatsApp atau buat akun belajar, lalu ikuti onboarding.' },
  { title: 'Belajar & latihan', text: 'Buka 50+ materi digital, kerjakan latihan soal, try out mingguan, dan kelas Zoom 3 kali seminggu.' },
  { title: 'Ikuti seleksi', text: 'Ikuti timeline kampusmu dengan pendampingan alur pendaftaran dan konsultasi jurusan/IPI.' },
]

const faqs = [
  {
    q: 'Apa itu Seleksi Mandiri Bela Negara UPN?',
    a: 'Seleksi mandiri yang diselenggarakan UPN "Veteran" untuk menjaring mahasiswa baru. Setiap kampus punya nama dan skema yang berbeda: UPNVJ (SEMA UPNVJ), UPNVY (Kapasitas Bela Negara-1/2), dan UPNVT (SM-CBT dan jalur mandiri lainnya).',
  },
  {
    q: 'Apa bedanya persiapan untuk UPNVJ, UPNVY, dan UPNVT?',
    a: 'UPNVJ menekankan Tes Literasi Bela Negara (100 soal/110 menit). UPNVY BN-1 menguji Potensi Skolastik, Pancasila, Sejarah Kebangsaan, Kewarganegaraan, dan Bela Negara. UPNVT SM-CBT berbasis nilai UTBK dan akademik. Materi Evenlyns disusun per kampus dan subtes.',
  },
  {
    q: 'Apakah harus punya nilai UTBK-SNBT?',
    a: 'Tergantung kampus dan jalur yang dipilih. UPNVJ Jalur Akademik memakai nilai UTBK-SNBT + Tes Literasi Bela Negara; UPNVY BN-1 memakai tes tulis mandiri; UPNVT SM-CBT mempertimbangkan nilai UTBK dan akademik. Cek jalur pilihanmu di kartu materi atau tanyakan ke Lani.',
  },
  {
    q: 'Berapa biaya program dan apa saja yang didapat?',
    a: 'Biaya program 55K. Sudah termasuk akses 50+ materi digital, latihan soal, try out mingguan, kelas Zoom 3 kali seminggu, konsultasi jurusan dan IPI, serta pendampingan pendaftaran.',
  },
  {
    q: 'Apakah bisa belajar untuk lebih dari satu kampus UPN?',
    a: 'Bisa. Materi tersedia untuk UPNVJ Jakarta, UPNVY Yogyakarta, dan UPNVT Jawa Timur, jadi kamu bisa menyiapkan beberapa jalur sekaligus.',
  },
  {
    q: 'Bagaimana cara mendaftar?',
    a: 'Klik Daftar Sekarang untuk membuat akun, atau chat Lani di WhatsApp 083124708827 untuk konsultasi dan pendaftaran. Setelah daftar, kamu bisa mulai belajar dan ikut kelas Zoom serta try out mingguan.',
  },
  {
    q: 'Kapan jadwal seleksi mandiri UPN dibuka?',
    a: 'Jadwal pendaftaran, tes, dan pengumuman berbeda tiap kampus dan diperbarui setiap tahun. Cek situs resmi masing-masing kampus atau tanyakan jadwal terbaru ke Lani di WhatsApp.',
  },
]

export default function Landing() {
  const [menuOpen, setMenuOpen] = useState(false)
  const [activeSection, setActiveSection] = useState('beranda')
  const [scrolled, setScrolled] = useState(false)
  const [selectedUniverse, setSelectedUniverse] = useState<(typeof featuredUniverses)[number] | null>(null)
  const [openFaq, setOpenFaq] = useState<number | null>(0)
  const [selectedTestimonial, setSelectedTestimonial] = useState<TestimonialImage | null>(null)
  const closeButtonRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!selectedUniverse) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setSelectedUniverse(null)
    }
    document.addEventListener('keydown', onKeyDown)
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    closeButtonRef.current?.focus()
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      document.body.style.overflow = previousOverflow
    }
  }, [selectedUniverse])

  useEffect(() => {
    if (!selectedTestimonial) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setSelectedTestimonial(null)
    }
    document.addEventListener('keydown', onKeyDown)
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      document.body.style.overflow = previousOverflow
    }
  }, [selectedTestimonial])

  useEffect(() => {
    const updateActive = () => {
      // Saat halaman mentok di bawah, section terakhir tidak bisa mencapai
      // puncak viewport, jadi ditentukan eksplisit sebagai aktif.
      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) {
        setActiveSection(sectionIds[sectionIds.length - 1])
        setScrolled(true)
        return
      }
      const marker = window.scrollY + 96
      let current = sectionIds[0]
      for (const id of sectionIds) {
        const section = document.getElementById(id)
        if (section && section.getBoundingClientRect().top + window.scrollY <= marker) current = id
      }
      setActiveSection(current)
      setScrolled(window.scrollY > 8)
    }

    updateActive()
    setScrolled(window.scrollY > 8)
    window.addEventListener('scroll', updateActive, { passive: true })
    window.addEventListener('resize', updateActive)
    window.addEventListener('load', updateActive)
    return () => {
      window.removeEventListener('scroll', updateActive)
      window.removeEventListener('resize', updateActive)
      window.removeEventListener('load', updateActive)
    }
  }, [])

  useLayoutEffect(() => {
    const elements = document.querySelectorAll<HTMLElement>('[data-anim]')
    document.documentElement.classList.add('anim-ready')
    if (!('IntersectionObserver' in window)) {
      elements.forEach((element) => element.classList.add('is-visible'))
      return () => document.documentElement.classList.remove('anim-ready')
    }
    const pending = new Set<HTMLElement>()
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return
          entry.target.classList.add('is-visible')
          observer.unobserve(entry.target)
          pending.delete(entry.target as HTMLElement)
        })
      },
      { threshold: 0, rootMargin: '0px' },
    )
    const revealInView = () => {
      pending.forEach((element) => {
        const rect = element.getBoundingClientRect()
        if (rect.top > window.innerHeight || rect.bottom < 0) return
        element.classList.add('is-visible')
        observer.unobserve(element)
        pending.delete(element)
      })
    }
    elements.forEach((element) => {
      const rect = element.getBoundingClientRect()
      if (rect.top < window.innerHeight && rect.bottom > 0) {
        element.classList.add('is-visible')
      } else {
        pending.add(element)
        observer.observe(element)
      }
    })
    let frame = 0
    const onScroll = () => {
      if (frame) return
      frame = window.requestAnimationFrame(() => {
        frame = 0
        revealInView()
      })
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      window.removeEventListener('scroll', onScroll)
      if (frame) window.cancelAnimationFrame(frame)
      observer.disconnect()
      document.documentElement.classList.remove('anim-ready')
    }
  }, [])

  useEffect(() => {
    const targets = document.querySelectorAll<HTMLElement>('[data-parallax]')
    if (!targets.length) return
    let frame = 0
    const update = () => {
      frame = 0
      targets.forEach((target) => {
        const speed = Number(target.dataset.parallax ?? 0.1)
        const rect = target.getBoundingClientRect()
        const distance = rect.top + rect.height / 2 - window.innerHeight / 2
        target.style.setProperty('--parallax', `${(distance * speed).toFixed(1)}px`)
      })
    }
    const schedule = () => {
      if (!frame) frame = window.requestAnimationFrame(update)
    }
    update()
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule)
    return () => {
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
      if (frame) window.cancelAnimationFrame(frame)
    }
  }, [])

  return (
    <div className="landing-light min-h-screen overflow-x-clip bg-bg text-ink">
      <header className={`sticky top-0 z-40 border-b border-line bg-surface transition-shadow ${scrolled ? 'shadow-card' : ''}`}>
        <div className="relative mx-auto flex h-16 max-w-[1200px] items-center justify-between gap-4 px-4 md:px-6">
          <Link to="/" aria-label="Evenlyns beranda"><Logo /></Link>

          <nav className="hidden items-center gap-5 text-[13px] font-semibold md:flex xl:gap-8" aria-label="Navigasi publik">
            {navLinks.map((l) => {
              const id = l.href.slice(1)
              const isActive = activeSection === id
              return (
                <a
                  key={l.href}
                  href={l.href}
                  aria-current={isActive ? 'location' : undefined}
                  className={`transition-colors ${isActive ? 'text-accent' : 'text-muted hover:text-accent'}`}
                >
                  {l.label}
                </a>
              )
            })}
          </nav>

          <div className="flex items-center gap-2">
            <Link to="/daftar" className="btn btn-primary !px-5 !py-2.5 !text-[13px]">Daftar Sekarang</Link>
            <button
              className="grid h-9 w-9 place-items-center rounded-xl text-ink hover:bg-accent-soft md:hidden"
              onClick={() => setMenuOpen(!menuOpen)}
              aria-label={menuOpen ? 'Tutup menu' : 'Buka menu'}
              aria-expanded={menuOpen}
            >
              {menuOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>

          {menuOpen && (
            <nav className="absolute left-0 right-0 top-full flex flex-col gap-1 border-b border-line bg-surface p-4 shadow-card md:hidden" aria-label="Navigasi mobile">
              {navLinks.map((l) => {
                const id = l.href.slice(1)
                const isActive = activeSection === id
                return (
                  <a
                    key={l.href}
                    href={l.href}
                    onClick={() => setMenuOpen(false)}
                    aria-current={isActive ? 'location' : undefined}
                    className={`rounded-xl px-3 py-2.5 text-sm font-semibold ${isActive ? 'bg-accent-soft text-accent' : 'text-muted hover:bg-accent-soft hover:text-accent'}`}
                  >
                    {l.label}
                  </a>
                )
              })}
              <Link to="/daftar" className="btn btn-primary mt-2 !text-xs">Daftar Sekarang</Link>
            </nav>
          )}
        </div>
      </header>

      <main>
        <section id="beranda" className="relative w-full scroll-mt-16">
          <img
            src={asset('hero-banner', 'svg')}
            alt="Ilustrasi pulau belajar Evenlyns dengan maskot kucing biru bertelinga headphone"
            data-parallax="0.12"
            className="block aspect-[9/4] h-[520px] w-full object-cover object-[96%_center] md:h-auto md:object-fill"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#EAF1FF]/95 via-[#EAF1FF]/75 to-[#EAF1FF]/10 md:bg-none" aria-hidden="true" />
          <div className="absolute inset-0 flex items-center">
            <div className="mx-auto w-full max-w-[1200px] px-4 md:px-6">
              <div className="min-w-0 max-w-md md:max-w-[560px] lg:max-w-[640px]">
                <h1 data-anim className="anim anim-hero-title font-display text-[30px] font-extrabold leading-[1.06] tracking-tight text-[#153382] sm:text-[40px] md:text-[clamp(48px,3.6vw,72px)]">
                  Belajar untuk<br />Seleksi Mandiri<br /><span className="text-accent">Bela Negara UPN.</span>
                </h1>
                <p data-anim className="anim anim-hero-copy mt-4 max-w-md text-[13px] leading-relaxed text-[#5D7198] md:text-[clamp(13px,0.95vw,16px)]">
                  Bimbel Seleksi Mandiri Bela Negara UPN untuk masuk PTN kampus UPN: UPNVJ, UPNVY, dan UPNVT. Belajar 50+ materi digital, latihan soal, try out mingguan, kelas Zoom tiga kali seminggu, dan pendampingan pendaftaran.
                </p>
                <div data-anim className="anim anim-hero-copy mt-4 flex flex-wrap gap-2 text-[11px] font-bold md:text-xs">
                  <span className="rounded-lg bg-[#153382] px-3 py-1.5 text-white">Biaya program: hanya 55K</span>
                  <span className="rounded-lg border border-[#D4E3FC] bg-white/85 px-3 py-1.5 text-[#153382]">Try out mingguan</span>
                  <span className="rounded-lg border border-[#D4E3FC] bg-white/85 px-3 py-1.5 text-[#153382]">Kelas Zoom 3 kali seminggu</span>
                  <span className="rounded-lg border border-[#D4E3FC] bg-white/85 px-3 py-1.5 text-[#153382]">600+ siswa lolos</span>
                </div>
                <div data-anim className="anim anim-hero-cta mt-6 flex flex-wrap gap-3">
                  <Link to="/daftar" className="btn btn-primary min-h-11 !px-5 !py-2.5 !text-xs">Daftar Sekarang</Link>
                  <a href="#program" className="btn btn-outline min-h-11 !px-5 !py-2.5 !text-xs">Lihat Program</a>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section id="program" className="mx-auto max-w-[1200px] scroll-mt-20 px-4 py-8 md:px-6 md:py-10">
          <div data-anim className="anim anim-slide-left">
            <h2 className="section-heading font-display text-[22px] font-extrabold md:text-[28px]">Program Belajar & Benefit</h2>
            <p className="mt-2 text-sm text-muted">Yang kamu dapatkan setelah mendaftar di Bimbel Seleksi Mandiri Bela Negara UPN.</p>
          </div>
          <div className="mt-8 grid gap-px overflow-hidden rounded-card border border-line bg-line sm:grid-cols-2 lg:grid-cols-3">
            {programBenefits.map((benefit, index) => {
              const Icon = benefit.icon
              return (
                <div
                  key={benefit.title}
                  data-anim
                  className="anim anim-feature group flex gap-3 bg-surface p-4 hover:border-accent/40"
                  style={{ transitionDelay: `${index * 45}ms` }}
                >
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-accent-soft text-accent transition-transform duration-300 group-hover:rotate-6 group-hover:scale-110">
                    <Icon size={18} strokeWidth={2} />
                  </span>
                  <div className="min-w-0">
                    <h3 className="font-display text-sm font-extrabold">{benefit.title}</h3>
                    <p className="mt-1 text-xs leading-relaxed text-muted">{benefit.text}</p>
                  </div>
                </div>
              )
            })}
          </div>

          <div className="mt-12 flex items-end justify-between gap-4">
            <div data-anim className="anim anim-cta-title">
              <h2 className="section-heading font-display text-[22px] font-extrabold md:text-[28px]">Materi dan Jalur Persiapan</h2>
              <p className="mt-1.5 text-sm text-muted">
                Materi disusun khusus untuk Seleksi Mandiri Bela Negara di seluruh kampus UPN "Veteran": Universitas Pembangunan Nasional "Veteran" Jakarta, Yogyakarta, dan Jawa Timur. Klik salah satu untuk melihat cakupan materinya.
              </p>
            </div>
            <Link to="/daftar" className="group hidden shrink-0 items-center gap-1 text-xs font-bold text-accent hover:underline sm:inline-flex">
              Daftar Sekarang
            </Link>
          </div>
          <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3">
            {featuredUniverses.map((universe, index) => (
              <button
                key={universe.id}
                type="button"
                onClick={() => setSelectedUniverse(universe)}
                aria-label={`Lihat detail ${universe.title}`}
                data-anim
                className="card anim anim-universe lift shine group flex min-h-[210px] min-w-0 flex-col items-center justify-center !p-3 text-center hover:border-accent/40"
                style={{ transitionDelay: `${index * 60}ms` }}
              >
                <div className="h-24 w-full">
                  <img
                    src={asset(universe.image, 'webp')}
                    alt={`Logo ${universe.title}`}
                    className="asset-float h-full w-full object-contain transition-transform duration-300 group-hover:scale-110"
                    style={{ animationDelay: `${(index % 4) * 450}ms` }}
                  />
                </div>
                <p className="mt-2 text-balance font-display text-[13px] font-extrabold leading-tight">{universe.title}</p>
                <p className="mt-1.5 line-clamp-2 text-[11px] leading-snug text-muted">{universe.subcategories.slice(0, 3).join(' · ')}</p>
              </button>
            ))}
          </div>

          <div id="alur" className="mt-12 scroll-mt-20">
            <div data-anim className="anim anim-slide-left flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2 className="section-heading font-display text-[22px] font-extrabold md:text-[28px]">Alur Pendaftaran &amp; Persiapan</h2>
                <p className="mt-1.5 text-sm text-muted">Empat langkah dari konsultasi sampai ikut seleksi. Jadwal resmi tiap kampus mengikuti pengumuman tahun berjalan.</p>
              </div>
              <div className="flex flex-wrap gap-2">
                {audiencePills.map((pill) => (
                  <span key={pill} className="pill !text-[11px]">{pill}</span>
                ))}
              </div>
            </div>
            <ol className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {registrationSteps.map((step, index) => (
                <li key={step.title} data-anim className="card anim anim-feature relative overflow-hidden !p-4" style={{ transitionDelay: `${index * 50}ms` }}>
                  <span className="pointer-events-none absolute right-2 top-1 font-display text-[44px] font-extrabold leading-none text-accent/10">0{index + 1}</span>
                  <p className="relative font-display text-sm font-extrabold">{step.title}</p>
                  <p className="relative mt-1.5 text-xs leading-relaxed text-muted">{step.text}</p>
                </li>
              ))}
            </ol>
            <div data-anim className="anim anim-slide-right mt-3 flex flex-col items-start justify-between gap-3 rounded-2xl border border-line bg-accent-soft/60 p-4 sm:flex-row sm:items-center">
              <p className="text-xs leading-relaxed text-muted">Jadwal pendaftaran, tes, dan pengumuman beda tiap kampus dan diperbarui setiap tahun. Tanyakan jadwal terbaru ke Lani.</p>
              <a href={waLink} target="_blank" rel="noreferrer" className="btn btn-primary shrink-0 !px-4 !py-2 !text-xs">Tanya Jadwal via WhatsApp</a>
            </div>
          </div>
        </section>

        <section id="fitur" className="mx-auto max-w-[1200px] scroll-mt-20 px-4 py-10 md:px-6 md:py-12">
          <div data-anim className="anim anim-slide-left">
            <h2 className="section-heading font-display text-[26px] font-extrabold md:text-[32px]">Fitur Belajar di Evenlyns</h2>
            <p className="mt-2 text-sm text-muted">Fitur yang bisa dipakai setelah kamu membuat akun.</p>
          </div>
          <div className="mt-8 grid gap-px overflow-hidden rounded-card border border-line bg-line sm:grid-cols-2 lg:grid-cols-3">
            {features.map((feature, index) => {
              const Icon = feature.icon
              return (
                <div
                  key={feature.title}
                  data-anim
                  className="anim anim-feature group flex gap-3 bg-surface p-4 hover:border-accent/40"
                  style={{ transitionDelay: `${index * 45}ms` }}
                >
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-accent-soft text-accent transition-transform duration-300 group-hover:rotate-6 group-hover:scale-110">
                    <Icon size={18} strokeWidth={2} />
                  </span>
                  <div className="min-w-0">
                    <h3 className="font-display text-sm font-extrabold">{feature.title}</h3>
                    <p className="mt-1 text-xs leading-relaxed text-muted">{feature.text}</p>
                  </div>
                </div>
              )
            })}
          </div>
        </section>

        <section id="keunggulan" className="mx-auto max-w-[1200px] scroll-mt-20 px-4 py-8 md:px-6 md:py-10">
          <div data-anim className="anim anim-slide-left">
            <h2 className="section-heading font-display text-[22px] font-extrabold md:text-[28px]">Keunggulan Evenlyns</h2>
            <p className="mt-2 text-sm text-muted">Kenapa siswa belajar di Evenlyns.</p>
          </div>
          <div className="mt-8 rounded-[28px] border border-line bg-gradient-to-br from-[#EAF1FF] via-white to-[#F7FAFF] p-4 sm:p-6">
            <div className="grid gap-4 sm:grid-cols-2">
              {advantages.map((advantage, index) => {
                const Icon = advantage.icon
                return (
                  <div
                    key={advantage.title}
                    data-anim
                    className="anim anim-slide-left relative overflow-hidden rounded-2xl border border-white bg-surface p-5 shadow-card transition-all duration-300 hover:-translate-y-1 hover:shadow-hover"
                    style={{ transitionDelay: `${index * 60}ms` }}
                  >
                    <span className="pointer-events-none absolute right-1 top-0 font-display text-[64px] font-extrabold leading-none text-accent/10">0{index + 1}</span>
                    <div className="relative flex items-start gap-4">
                      <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-accent text-white shadow-[0_8px_20px_-8px_rgba(78,133,253,.7)]">
                        <Icon size={22} strokeWidth={2} />
                      </span>
                      <div className="min-w-0">
                        <h3 className="font-display text-base font-extrabold leading-snug">{advantage.title}</h3>
                        <p className="mt-1.5 text-xs leading-relaxed text-muted">{advantage.text}</p>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
            <div data-anim className="anim anim-slide-right mt-4 flex flex-col items-start justify-between gap-4 rounded-2xl bg-[#153382] p-5 text-white sm:flex-row sm:items-center sm:p-6">
              <div className="flex items-center gap-4">
                <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-white/15 text-white"><Trophy size={22} /></span>
                <div>
                  <p className="font-display text-3xl font-extrabold leading-none">600+</p>
                  <p className="mt-1 font-display text-sm font-extrabold">siswa lolos seleksi mandiri</p>
                </div>
              </div>
              <p className="max-w-xs text-xs leading-relaxed text-white/75">Terbukti mengantarkan 600+ siswa lolos seleksi mandiri.</p>
            </div>
          </div>
        </section>

        <section id="testimoni" className="mx-auto max-w-[1200px] scroll-mt-20 px-4 py-8 md:px-6 md:py-10">
          <div data-anim className="anim anim-slide-left relative overflow-hidden rounded-[32px] bg-gradient-to-br from-[#153382] via-[#1E4AA5] to-[#4E85FD] px-4 pb-10 pt-8 text-white sm:px-6 md:pb-12 md:pt-10">
            <div className="pointer-events-none absolute -left-16 -top-16 h-56 w-56 rounded-full bg-white/10 blur-2xl" aria-hidden="true" />
            <div className="pointer-events-none absolute -bottom-20 -right-12 h-64 w-64 rounded-full bg-[#8FB6FF]/25 blur-3xl" aria-hidden="true" />
            <Sparkles className="pointer-events-none absolute right-8 top-7 text-white/35" size={28} aria-hidden="true" />
            <Sparkles className="pointer-events-none absolute left-10 top-24 hidden text-white/20 md:block" size={20} aria-hidden="true" />

            <div className="relative mx-auto max-w-2xl text-center">
              <span className="pill !bg-white/15 !text-white">Cerita siswa</span>
              <h2 className="section-heading mt-3 font-display text-[24px] font-extrabold text-white md:text-[32px] [&::after]:mx-auto">Testimoni Siswa Evenlyns</h2>
              <p className="mt-3 text-xs leading-relaxed text-white/75 md:text-sm">Cerita dan bukti dari siswa yang sudah belajar bersama Evenlyns. Klik gambar untuk memperbesar.</p>
            </div>

            <div className="relative mt-8 space-y-4">
              {testimonialRows.map((items, rowIndex) => (
                <div key={rowIndex} className="testimonial-marquee overflow-hidden">
                  <div className={`testimonial-track flex w-max ${rowIndex === 1 ? 'testimonial-track-reverse' : ''}`}>
                    {[0, 1].map((group) => (
                      <div key={group} className="flex shrink-0 items-center gap-4 pr-4" aria-hidden={group === 1 ? 'true' : undefined}>
                        {items.map((item, index) => {
                          const tilt = testimonialTilts[(index + rowIndex) % testimonialTilts.length]
                          const isPlaceholder = !item.src
                          return (
                            <button
                              key={`${group}-${index}-${item.name}`}
                              type="button"
                              disabled={isPlaceholder}
                              tabIndex={group === 1 || isPlaceholder ? -1 : undefined}
                              onClick={() => { if (item.src) setSelectedTestimonial(item) }}
                              aria-label={isPlaceholder ? 'Placeholder testimoni siswa' : `Perbesar testimoni ${index + 1}`}
                              className={`group relative shrink-0 ${tilt} transition-transform duration-300 hover:z-10 hover:-translate-y-1 hover:rotate-0 disabled:cursor-default disabled:hover:translate-y-0 disabled:hover:rotate-0`}
                            >
                              <span className="absolute -top-2 left-1/2 z-10 h-3.5 w-14 -translate-x-1/2 -rotate-3 rounded-sm bg-[#EAF1FF]/90 shadow-sm" aria-hidden="true" />
                              <span className="block rounded-[18px] bg-white p-2 shadow-[0_18px_40px_-18px_rgba(8,18,38,.6)]">
                                {item.src ? (
                                  <img
                                    src={item.src}
                                    alt={`Testimoni siswa Evenlyns ${index + 1}`}
                                    loading="lazy"
                                    decoding="async"
                                    className="block h-[300px] w-[210px] rounded-xl bg-[#F4F8FF] object-contain sm:h-[320px] sm:w-[240px] lg:h-[340px] lg:w-[260px]"
                                  />
                                ) : (
                                  <span className="flex h-[300px] w-[210px] flex-col items-center justify-center gap-2 rounded-xl bg-accent-soft px-4 text-center sm:h-[320px] sm:w-[240px] lg:h-[340px] lg:w-[260px]">
                                    <span className="grid h-11 w-11 place-items-center rounded-2xl bg-white text-accent shadow-card">
                                      <MessageCircle size={20} />
                                    </span>
                                    <span className="font-display text-sm font-extrabold text-[#153382]">Testimoni siswa</span>
                                    <span className="text-[11px] leading-relaxed text-[#5D7198]">Screenshot testimoni akan tampil di sini.</span>
                                  </span>
                                )}
                              </span>
                            </button>
                          )
                        })}
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            <div className="relative mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <p className="text-xs text-white/80">Mau jadi cerita sukses berikutnya?</p>
              <div className="flex flex-wrap justify-center gap-2">
                <Link to="/daftar" className="btn border-0 bg-white !px-5 !py-2.5 !text-xs !text-accent hover:bg-white/90">Daftar Sekarang</Link>
                <a href={waLink} target="_blank" rel="noreferrer" className="btn border border-white/40 bg-white/10 !px-5 !py-2.5 !text-xs !text-white hover:bg-white/20">
                  <MessageCircle size={14} /> Chat Lani
                </a>
              </div>
            </div>
          </div>
        </section>

        <section id="faq" className="mx-auto max-w-[1200px] scroll-mt-20 px-4 py-8 md:px-6 md:py-10">
          <div data-anim className="anim anim-slide-left">
            <h2 className="section-heading font-display text-[22px] font-extrabold md:text-[28px]">Pertanyaan Seputar Seleksi Mandiri Bela Negara</h2>
            <p className="mt-2 text-sm text-muted">Jawaban singkat untuk hal yang paling sering ditanyakan calon peserta.</p>
          </div>
          <div className="mt-6 grid gap-3">
            {faqs.map((faq, index) => {
              const isOpen = openFaq === index
              return (
                <div key={faq.q} data-anim className="card anim anim-slide-left overflow-hidden !p-0" style={{ transitionDelay: `${index * 40}ms` }}>
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? null : index)}
                    aria-expanded={isOpen}
                    aria-controls={`faq-answer-${index}`}
                    className="flex w-full items-center justify-between gap-4 px-4 py-4 text-left md:px-5"
                  >
                    <span className="font-display text-sm font-extrabold md:text-base">{faq.q}</span>
                    <ChevronDown size={18} className={`shrink-0 text-accent transition-transform duration-300 ${isOpen ? 'rotate-180' : ''}`} />
                  </button>
                  {isOpen && (
                    <p id={`faq-answer-${index}`} className="px-4 pb-4 text-xs leading-relaxed text-muted md:px-5 md:text-sm">{faq.a}</p>
                  )}
                </div>
              )
            })}
          </div>
        </section>

        <section className="mx-auto max-w-[1200px] px-4 py-8 md:px-6 md:py-10">
          <div data-anim className="anim anim-slide-right relative h-[300px] overflow-hidden rounded-card border border-line md:h-[330px] lg:h-auto lg:aspect-[4/1]">
            <img data-parallax="0.08" src={asset('banner-learning-space', 'svg')} alt="Maskot kucing Evenlyns bertelinga headphone di samping ponsel berisi ikon aplikasi belajar" className="absolute inset-0 h-full w-full object-cover object-[95%_center] md:object-center" />
            <div className="absolute inset-0 bg-gradient-to-r from-[#ECF6FF]/95 via-[#ECF6FF]/75 to-[#ECF6FF]/20 md:hidden" aria-hidden="true" />
            <div className="relative z-10 flex h-full max-w-md flex-col justify-center px-6 py-8 md:px-12">
              <h2 className="font-display text-[22px] font-extrabold leading-snug text-[#153382] md:text-[28px]">Atur Tampilan Belajarmu.</h2>
              <p className="mt-3 text-xs leading-relaxed text-[#5D7198] md:text-sm">
                Pilih mode terang, gelap, atau ikut sistem. Warna aksen, kepadatan tampilan, dan companion bisa diubah dari menu Personalisasi.
              </p>
              <Link to="/daftar" className="btn btn-primary mt-6 w-fit !px-5 !py-2.5 !text-xs">Daftar untuk Menyesuaikan</Link>
            </div>
          </div>
        </section>

        <section id="tentang" className="mx-auto max-w-[1200px] scroll-mt-20 px-4 py-8 md:px-6 md:py-10">
          <div className="mb-6 grid gap-4 md:grid-cols-[1.3fr_1fr] md:items-end">
            <div data-anim className="anim anim-slide-left">
              <h2 className="section-heading font-display text-[22px] font-extrabold md:text-[28px]">Tentang Evenlyns</h2>
              <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted">
                Evenlyns adalah bimbel Seleksi Mandiri Bela Negara UPN untuk masuk PTN kampus UPN: UPNVJ, UPNVY, dan UPNVT. Programnya mencakup latihan soal berbasis website, try out mingguan, kelas Zoom tiga kali seminggu, konsultasi jurusan dan IPI, serta pendampingan pendaftaran.
              </p>
            </div>
            <div data-anim className="anim anim-slide-right space-y-1.5 text-xs leading-relaxed text-muted">
              <p>Onboarding mengatur fokus belajar, target harian, dan companion.</p>
              <p>Progres belajar tercatat lewat XP, level, streak, dan skill passport.</p>
              <p>Fitur teman dan pesan bisa dipakai untuk belajar bersama.</p>
            </div>
          </div>
          <div data-anim className="anim anim-cta-title relative min-h-[420px] overflow-hidden rounded-card md:min-h-[440px] lg:min-h-0 lg:aspect-[4/1]">
            <img src={asset('cta-banner', 'svg')} alt="Pulau pengetahuan mengambang dengan gerbang cahaya dan air terjun di latar biru" className="absolute inset-0 h-full w-full object-cover object-[81%_center] md:object-center" />
            <div className="absolute inset-0 bg-gradient-to-r from-[#1F63B4]/90 via-[#3184DB]/60 to-[#4EA8FD]/25 md:hidden" aria-hidden="true" />
            <div className="relative z-10 flex max-w-lg flex-col justify-center px-6 py-10 md:px-12 md:py-12 lg:h-full lg:max-w-[580px] lg:px-10 lg:py-3 xl:py-5">
              <p className="mb-2 text-sm font-extrabold text-white lg:mb-1 lg:text-xs">Biaya program: hanya 55K</p>
              <h2 className="font-display text-[24px] font-extrabold leading-tight text-white md:text-[34px] lg:text-[30px] xl:text-[32px]">
                Daftar Bimbel<br />Seleksi Mandiri<br />Bela Negara UPN.
              </h2>
              <p className="mt-3 text-sm text-white/90 lg:mt-1.5 lg:text-[13px]">Daftar lewat WhatsApp atau buat akun untuk mulai belajar di platform.</p>
              <div className="mt-6 flex flex-wrap gap-2 lg:mt-3">
                <a href="https://wa.me/6283124708827?text=Halo%20Lani%2C%20saya%20ingin%20mendaftar%20Bimbel%20Seleksi%20Mandiri%20Bela%20Negara%20UPN." target="_blank" rel="noreferrer" className="btn border-0 bg-white !px-5 !py-2.5 !text-xs !text-accent hover:bg-white/90 lg:!py-2"><MessageCircle size={15} /> Chat Lani di WhatsApp</a>
                <Link to="/daftar" className="btn border border-white/40 bg-white/10 !px-5 !py-2.5 !text-xs !text-white hover:bg-white/20 lg:!py-2">Buat Akun Belajar</Link>
              </div>
              <p className="mt-3 text-[11px] text-white/80 lg:mt-1.5 lg:text-[10px]">Info pendaftaran dan testimoni: WhatsApp 083124708827 (Lani)</p>
            </div>
          </div>
        </section>
      </main>

      {selectedUniverse && (
        <div className="backdrop-in fixed inset-0 z-50 flex items-center justify-center bg-ink/55 p-4 backdrop-blur-sm" onClick={() => setSelectedUniverse(null)}>
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="universe-dialog-title"
            className="modal-in card max-h-[88vh] w-full max-w-md overflow-y-auto !p-5 sm:!p-6"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex min-w-0 items-center gap-3">
                <span className="grid h-14 w-14 shrink-0 place-items-center">
                  <img src={asset(selectedUniverse.image, 'webp')} alt={`Logo ${selectedUniverse.title}`} className="h-14 w-14 object-contain" />
                </span>
                <div>
                  <h2 id="universe-dialog-title" className="text-balance font-display text-base font-extrabold leading-tight md:text-lg">{selectedUniverse.title}</h2>
                  <p className="text-[11px] font-bold text-accent">Materi seleksi mandiri</p>
                </div>
              </div>
              <button
                ref={closeButtonRef}
                type="button"
                onClick={() => setSelectedUniverse(null)}
                aria-label="Tutup detail"
                className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-bg text-muted transition-colors hover:text-ink"
              >
                <X size={18} />
              </button>
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              <span className="pill !py-1 !text-[11px]">{selectedUniverse.jalur}</span>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-muted">{selectedUniverse.description}</p>
            <div className="mt-4">
              <p className="label">Topik yang dibahas</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {selectedUniverse.subcategories.map((subcategory) => (
                  <span key={subcategory} className="pill !py-1 !text-[11px]">{subcategory}</span>
                ))}
              </div>
            </div>
            <p className="mt-4 text-xs leading-relaxed text-muted">
              Sumber resmi:{' '}
              <a href={selectedUniverse.officialUrl} target="_blank" rel="noreferrer" className="font-bold text-accent hover:underline">
                {selectedUniverse.officialLabel} <ExternalLink size={11} className="inline" />
              </a>
            </p>
            <p className="mt-2 text-xs leading-relaxed text-muted">Modul, kuis, dan latihan di program ini bisa dibuka setelah kamu membuat akun.</p>
            <div className="mt-5 flex flex-wrap gap-2">
              <Link to="/daftar" className="btn btn-primary min-h-11 !text-xs">Daftar Sekarang</Link>
              <button type="button" onClick={() => setSelectedUniverse(null)} className="btn btn-outline min-h-11 !text-xs">Tutup</button>
            </div>
          </div>
        </div>
      )}

      {selectedTestimonial && (
        <div className="backdrop-in fixed inset-0 z-50 flex items-center justify-center bg-ink/55 p-4 backdrop-blur-sm" onClick={() => setSelectedTestimonial(null)}>
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Testimoni siswa Evenlyns"
            className="modal-in relative max-h-[92vh] max-w-2xl overflow-auto rounded-card bg-surface p-2 shadow-hover sm:p-3"
            onClick={(event) => event.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setSelectedTestimonial(null)}
              aria-label="Tutup testimoni"
              className="absolute right-4 top-4 grid h-9 w-9 place-items-center rounded-full bg-surface/90 text-muted shadow-card transition-colors hover:text-ink"
            >
              <X size={18} />
            </button>
            <img
              src={selectedTestimonial.src}
              alt={`Testimoni siswa Evenlyns: ${selectedTestimonial.name}`}
              className="mx-auto block h-auto max-h-[86vh] w-auto max-w-full rounded-xl object-contain"
            />
          </div>
        </div>
      )}

      <footer className="border-t border-line bg-surface">
        <div data-anim className="anim anim-footer mx-auto grid max-w-[1200px] gap-8 px-4 py-12 md:grid-cols-[1.4fr_1fr_1fr] md:px-6">
          <div>
            <Logo />
            <p className="mt-3 max-w-xs text-xs leading-relaxed text-muted">Bimbel Seleksi Mandiri Bela Negara UPN. Evenlyns for Future, Fights to Win.</p>
            <p className="mt-2 text-xs font-bold text-accent"><a href={waLink} target="_blank" rel="noreferrer" className="hover:underline">WhatsApp 083124708827 (Lani)</a></p>
            <div className="mt-4 flex gap-2">
              <a href={waLink} target="_blank" rel="noreferrer" className="grid h-8 w-8 place-items-center rounded-lg bg-accent-soft text-accent hover:bg-accent hover:text-white" aria-label="Chat WhatsApp 083124708827 (Lani)">
                <svg viewBox="0 0 24 24" width="15" height="15" fill="currentColor" aria-hidden="true">
                  <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.71.306 1.263.489 1.695.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
                </svg>
              </a>
              <a href="https://www.instagram.com/evenlyns.educa" target="_blank" rel="noreferrer" className="grid h-8 w-8 place-items-center rounded-lg bg-accent-soft text-accent hover:bg-accent hover:text-white" aria-label="Instagram @evenlyns.educa"><Instagram size={15} /></a>
              <a href="https://www.tiktok.com/@evenlynsbimbelmandiri" target="_blank" rel="noreferrer" className="grid h-8 w-8 place-items-center rounded-lg bg-accent-soft text-accent hover:bg-accent hover:text-white" aria-label="TikTok @evenlynsbimbelmandiri">
                <svg viewBox="0 0 24 24" width="15" height="15" fill="currentColor" aria-hidden="true">
                  <path d="M12.53.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.15 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07Z" />
                </svg>
              </a>
            </div>
            <p className="mt-2 text-[11px] text-muted">Instagram @evenlyns.educa · TikTok @evenlynsbimbelmandiri</p>
          </div>
          <div>
            <p className="font-display text-xs font-extrabold">Navigasi</p>
            <div className="mt-3 flex flex-col gap-2 text-xs text-muted">
              {navLinks.map((l) => <a key={l.href} className="hover:text-accent" href={l.href}>{l.label}</a>)}
            </div>
          </div>
          <div>
            <p className="font-display text-xs font-extrabold">Legal</p>
            <div className="mt-3 flex flex-col gap-2 text-xs text-muted">
              <Link className="hover:text-accent" to="/privasi">Kebijakan Privasi</Link>
              <Link className="hover:text-accent" to="/ketentuan">Ketentuan Layanan</Link>
            </div>
          </div>
        </div>
        <div className="border-t border-line">
          <div className="mx-auto max-w-[1200px] px-4 py-5 text-center text-[11px] text-muted md:px-6">© {new Date().getFullYear()} Evenlyns. All rights reserved.</div>
        </div>
      </footer>

      <a
        href={waLink}
        target="_blank"
        rel="noreferrer"
        aria-label="Chat Lani di WhatsApp"
        title="Chat Lani di WhatsApp"
        className="fixed bottom-6 left-6 z-30 grid h-11 w-11 place-items-center rounded-full bg-accent text-accent-on shadow-hover transition-transform duration-300 hover:scale-105"
      >
        <MessageCircle size={18} />
      </a>

      <button
        type="button"
        onClick={() => {
          const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
          window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' })
        }}
        aria-label="Kembali ke atas"
        title="Kembali ke atas"
        className={`fixed bottom-6 right-6 z-30 grid h-11 w-11 place-items-center rounded-full bg-accent text-accent-on shadow-hover transition-all duration-300 hover:scale-105 ${scrolled ? 'translate-y-0 opacity-100' : 'pointer-events-none translate-y-3 opacity-0'}`}
      >
        <ArrowUp size={18} />
      </button>
    </div>
  )
}
