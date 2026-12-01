import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight, ArrowUp, Award, Bell, BookOpen, Bookmark, CalendarDays, Compass, Download,
  Facebook, Flame, Gamepad2, Instagram, Lightbulb, ListChecks, Menu, MessageCircle, Palette,
  Route, ScrollText, Search, ShieldCheck, Smartphone, Sparkles, Swords, Target, Timer, Trophy,
  Twitter, Users, X,
} from 'lucide-react'
import { Logo } from '@/components/Illustrations'
import { games, quests, universes as universeCatalog } from '@/data/content'

const asset = (name: string, ext: 'webp' | 'svg' = 'webp') => `/assets/nalarin/landing/${name}.${ext}`

const navLinks = [
  { label: 'Beranda', href: '#beranda' },
  { label: 'Fitur', href: '#fitur' },
  { label: 'Jelajahi', href: '#jelajahi' },
  { label: 'Tentang', href: '#tentang' },
]

// Urutan sesuai DOM, dipakai untuk menentukan section aktif saat scroll.
const sectionIds = ['beranda', 'fitur', 'jelajahi', 'tentang']

const features = [
  {
    icon: Compass,
    title: 'Jelajahi materi',
    text: `${universeCatalog.length} dunia pengetahuan dengan pencarian serta filter jalur dan jenjang.`,
  },
  {
    icon: BookOpen,
    title: 'Modul belajar',
    text: 'Materi ringkas per topik yang bisa dibuka dari halaman detail topik.',
  },
  {
    icon: ListChecks,
    title: 'Kuis',
    text: 'Soal per topik dengan pembahasan dan riwayat hasil yang tersimpan.',
  },
  {
    icon: Gamepad2,
    title: 'Game edukatif',
    text: `${games.length} game dengan skor yang tercatat di akunmu.`,
  },
  {
    icon: ScrollText,
    title: 'Quest',
    text: `${quests.length} quest yang bisa diselesaikan untuk mendapat XP.`,
  },
  {
    icon: Route,
    title: 'Journey',
    text: 'Peta perjalanan belajarmu untuk melihat topik yang sudah dan belum diselesaikan.',
  },
  {
    icon: Sparkles,
    title: 'Companion',
    text: 'Pilih karakter pendamping dan sesuaikan tampilannya.',
  },
  {
    icon: Swords,
    title: 'Duel pengetahuan',
    text: 'Ajak teman, jawab pertanyaan yang setara, lalu lihat hasilnya.',
  },
  {
    icon: Trophy,
    title: 'Peringkat',
    text: 'Bandingkan progres belajarmu lewat leaderboard.',
  },
  {
    icon: Palette,
    title: 'Personalisasi',
    text: 'Atur tema, warna aksen, densitas, dan latar tampilan.',
  },
  {
    icon: Award,
    title: 'Progres belajar',
    text: 'XP, level, streak, badge, dan skill passport dari aktivitasmu.',
  },
  {
    icon: MessageCircle,
    title: 'Teman & pesan',
    text: 'Tambah teman, lihat profil mereka, dan ngobrol langsung di aplikasi.',
  },
  {
    icon: Users,
    title: 'Ruang belajar',
    text: 'Belajar bareng teman dalam satu ruang yang tetap fokus pada materi.',
  },
  {
    icon: Search,
    title: 'Pencarian global',
    text: 'Cari topik, game, quest, dan pengguna dari satu kolom pencarian.',
  },
  {
    icon: Bell,
    title: 'Pusat notifikasi',
    text: 'Pengingat belajar dari aktivitas nyata, lengkap dengan notifikasi browser.',
  },
  {
    icon: Lightbulb,
    title: 'Curiosity box',
    text: 'Simpan rasa penasaranmu dan kembangkan jadi eksplorasi baru.',
  },
  {
    icon: CalendarDays,
    title: 'Ringkasan belajar',
    text: 'Lihat kembali perjalanan dan pencapaianmu dalam ringkasan mingguan.',
  },
  {
    icon: Smartphone,
    title: 'Pasang aplikasi',
    text: 'Install Nalarin di perangkatmu dan buka halaman utama meski sedang offline.',
  },
  {
    icon: Flame,
    title: 'Streak harian',
    text: 'Streak hanya bertambah saat ada aktivitas belajar valid, dengan animasi api singkat di dashboard saat naik.',
  },
  {
    icon: Target,
    title: 'Target belajar',
    text: 'Tentukan 5–30 menit per hari saat onboarding; dashboard dan timer fokus mengikuti targetmu.',
  },
  {
    icon: Timer,
    title: 'Focus Timer',
    text: 'Pantau waktu berjalan dan sisa sesi lewat panel mengambang yang bisa digeser di halaman mana pun. Ada empat suasana, mode layar penuh, alarm, dan +20 XP.',
  },
  {
    icon: Bookmark,
    title: 'Koleksi catatan',
    text: 'Simpan modul dan catatan pribadi, lalu baca kembali semuanya dari satu halaman.',
  },
  {
    icon: Download,
    title: 'Ekspor PDF',
    text: 'Ekspor materi, kuis, dan catatan ke PDF; cakupan semua dikemas jadi ZIP per topik.',
  },
  {
    icon: ShieldCheck,
    title: 'Keamanan akun',
    text: 'Masuk dengan email atau username, verifikasi email, pemulihan kata sandi, dan sesi user serta admin yang terpisah.',
  },
]

const universeImages: Record<string, string> = {
  TK: 'topic-creative',
  SD: 'topic-science',
  SMP: 'topic-science',
  SMA: 'topic-mind',
  SNBT: 'topic-history',
  SKD: 'topic-history',
  TKA: 'topic-digital',
  Teknologi: 'topic-digital',
}

const featuredUniverses = universeCatalog
  .filter((universe) => universeImages[universe.title])
  .map((universe) => ({ ...universe, image: universeImages[universe.title] }))

export default function Landing() {
  const [menuOpen, setMenuOpen] = useState(false)
  const [activeSection, setActiveSection] = useState('beranda')
  const [scrolled, setScrolled] = useState(false)
  const [selectedUniverse, setSelectedUniverse] = useState<(typeof featuredUniverses)[number] | null>(null)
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
          <Link to="/" aria-label="Nalarin beranda"><Logo /></Link>

          <nav className="hidden items-center gap-8 text-[13px] font-semibold md:flex" aria-label="Navigasi publik">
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
            <Link to="/masuk" className="btn btn-ghost hidden px-4 !text-[13px] text-muted sm:inline-flex">Masuk</Link>
            <Link to="/daftar" className="btn btn-primary !px-5 !py-2.5 !text-[13px]">Mulai Belajar</Link>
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
              <Link to="/masuk" className="rounded-xl px-3 py-2.5 text-sm font-semibold text-muted hover:bg-accent-soft hover:text-accent">Masuk</Link>
              <Link to="/daftar" className="btn btn-primary mt-2 !text-xs">Mulai Belajar</Link>
            </nav>
          )}
        </div>
      </header>

      <main>
        <section id="beranda" className="relative w-full scroll-mt-16">
          <img
            src={asset('hero-banner', 'svg')}
            alt="Knowledge Universe: pulau apung dengan kastil, awan, planet, mascot astronaut, dan ponsel Nalarin"
            data-parallax="0.12"
            className="block aspect-[9/4] h-[600px] w-full object-cover object-[72%_center] md:h-auto md:object-fill"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#F6F2FF]/95 via-[#F6F2FF]/75 to-[#F6F2FF]/10 md:bg-none" aria-hidden="true" />
          <div className="absolute inset-0 flex items-center px-6 md:px-12 lg:px-20">
            <div className="min-w-0 max-w-md">
              <h1 data-anim className="anim anim-hero-title font-display text-[30px] font-extrabold leading-[1.06] tracking-tight text-[#25233A] sm:text-[40px] md:text-[48px]">
                Your Curiosity<br />Deserves a<br /><span className="text-accent">Universe.</span>
              </h1>
              <p data-anim className="anim anim-hero-copy mt-4 max-w-md text-[13px] leading-relaxed text-[#5B5875]">
                Explore knowledge, discover new skills, and grow together through a learning experience designed around you.
              </p>
              <div data-anim className="anim anim-hero-cta mt-6 flex flex-wrap gap-3">
                <Link to="/daftar" className="btn btn-primary group min-h-11 !px-5 !py-2.5 !text-xs">Mulai Perjalanan <ArrowRight size={15} className="transition-transform group-hover:translate-x-1" /></Link>
                <Link to="/fitur" className="btn btn-outline min-h-11 !px-5 !py-2.5 !text-xs">Jelajahi Nalarin</Link>
              </div>
            </div>
          </div>
        </section>

        <section id="fitur" className="mx-auto max-w-[1200px] scroll-mt-20 px-4 py-10 md:px-6 md:py-12">
          <div data-anim className="anim anim-slide-left">
            <h2 className="section-heading font-display text-[26px] font-extrabold md:text-[32px]">Learning Meets Play</h2>
            <p className="mt-2 text-sm text-muted">Semua fitur yang bisa kamu pakai setelah membuat akun.</p>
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

        <section id="jelajahi" className="mx-auto max-w-[1200px] scroll-mt-20 px-4 py-8 md:px-6 md:py-10">
          <div className="flex items-end justify-between gap-4">
            <div data-anim className="anim anim-cta-title">
              <h2 className="section-heading font-display text-[22px] font-extrabold md:text-[28px]">Explore Knowledge Universe</h2>
              <p className="mt-1.5 text-sm text-muted">
                Pilih dari {universeCatalog.length} dunia pengetahuan. Berikut {featuredUniverses.length} di antaranya, lengkap dengan topik yang bisa kamu pelajari.
              </p>
            </div>
            <Link to="/daftar" className="group hidden shrink-0 items-center gap-1 text-xs font-bold text-accent hover:underline sm:inline-flex">
              Jelajahi Semua <ArrowRight size={14} className="transition-transform group-hover:translate-x-1" />
            </Link>
          </div>
          <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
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
                    src={asset(universe.image, 'svg')}
                    alt=""
                    className="asset-float h-full w-full object-contain transition-transform duration-300 group-hover:scale-110"
                    style={{ animationDelay: `${(index % 4) * 450}ms` }}
                  />
                </div>
                <p className="mt-2 font-display text-[13px] font-extrabold leading-tight">{universe.title}</p>
                <p className="mt-1.5 line-clamp-2 text-[11px] leading-snug text-muted">{universe.subcategories.slice(0, 3).join(' · ')}</p>
              </button>
            ))}
          </div>
        </section>

        <section className="mx-auto max-w-[1200px] px-4 py-8 md:px-6 md:py-10">
          <div data-anim className="anim anim-slide-right relative h-[300px] overflow-hidden rounded-card border border-line md:h-[330px] lg:h-auto lg:aspect-[4/1]">
            <img data-parallax="0.08" src={asset('banner-learning-space', 'svg')} alt="Companion Nalarin dan ponsel yang menampilkan aplikasi Nalarin" className="absolute inset-0 h-full w-full object-cover object-[28%_center] md:object-center" />
            <div className="relative z-10 flex h-full max-w-md flex-col justify-center px-6 py-8 md:px-12">
              <h2 className="font-display text-[22px] font-extrabold leading-snug text-[#25233A] md:text-[28px]">Make Your Learning Space Yours.</h2>
              <p className="mt-3 text-xs leading-relaxed text-[#5B5875] md:text-sm">
                Pilih tema terang, gelap, atau mengikuti sistem. Atur warna aksen, densitas tampilan, dan companion yang menemani belajarmu.
              </p>
              <Link to="/daftar" className="btn btn-primary mt-6 w-fit !px-5 !py-2.5 !text-xs">Mulai Menyesuaikan <ArrowRight size={14} /></Link>
            </div>
          </div>
        </section>

        <section id="tentang" className="mx-auto max-w-[1200px] scroll-mt-20 px-4 py-8 md:px-6 md:py-10">
          <div className="mb-6 grid gap-4 md:grid-cols-[1.3fr_1fr] md:items-end">
            <div data-anim className="anim anim-slide-left">
              <h2 className="section-heading font-display text-[22px] font-extrabold md:text-[28px]">Tentang Nalarin</h2>
              <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted">
                Nalarin adalah platform belajar personal yang menggabungkan eksplorasi pengetahuan, kuis dan game edukatif, serta belajar bersama teman dalam satu tempat.
              </p>
            </div>
            <div data-anim className="anim anim-slide-right space-y-1.5 text-xs leading-relaxed text-muted">
              <p>Onboarding tujuh langkah menyesuaikan minat, tujuan, dan target harianmu.</p>
              <p>XP, level, streak, dan skill passport merekam progres belajarmu.</p>
            </div>
          </div>
          <div data-anim className="anim anim-cta-title relative h-[330px] overflow-hidden rounded-card md:h-[370px] lg:h-auto lg:aspect-[4/1]">
            <img data-parallax="0.08" src={asset('cta-banner', 'svg')} alt="Pulau pengetahuan mengambang dengan gerbang cahaya di latar ungu" className="absolute inset-0 h-full w-full object-cover object-[28%_center] md:object-center" />
            <div className="absolute inset-0 bg-[#7563E8]/20 md:hidden" aria-hidden="true" />
            <div className="relative z-10 flex h-full max-w-lg flex-col justify-center px-6 py-10 md:px-12">
              <h2 className="font-display text-[24px] font-extrabold leading-tight text-white md:text-[34px]">
                Every Great Discovery<br />Starts with Curiosity.
              </h2>
              <p className="mt-3 text-sm text-white/90">Mulai dari satu topik yang membuatmu penasaran, lalu lihat seberapa jauh kamu bisa pergi.</p>
              <Link to="/daftar" className="btn mt-6 w-fit border-0 bg-white !px-6 !py-2.5 !text-accent hover:bg-white/90">Mulai Belajar <ArrowRight size={15} /></Link>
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
                <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-accent-soft">
                  <img src={asset(selectedUniverse.image, 'svg')} alt="" className="h-11 w-11 object-contain" />
                </span>
                <div>
                  <h2 id="universe-dialog-title" className="font-display text-lg font-extrabold">{selectedUniverse.title}</h2>
                  <p className="text-[11px] font-bold text-accent">Dunia pengetahuan</p>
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
            <p className="mt-4 text-sm leading-relaxed text-muted">{selectedUniverse.description}</p>
            <div className="mt-4">
              <p className="label">Topik yang dibahas</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {selectedUniverse.subcategories.map((subcategory) => (
                  <span key={subcategory} className="pill !py-1 !text-[11px]">{subcategory}</span>
                ))}
              </div>
            </div>
            <p className="mt-4 text-xs leading-relaxed text-muted">Modul, kuis, dan game di dunia ini terbuka setelah kamu membuat akun.</p>
            <div className="mt-5 flex flex-wrap gap-2">
              <Link to="/daftar" className="btn btn-primary min-h-11 !text-xs">Daftar untuk mulai</Link>
              <button type="button" onClick={() => setSelectedUniverse(null)} className="btn btn-outline min-h-11 !text-xs">Tutup</button>
            </div>
          </div>
        </div>
      )}

      <footer className="border-t border-line bg-surface">
        <div data-anim className="anim anim-footer mx-auto grid max-w-[1200px] gap-8 px-4 py-12 md:grid-cols-[1.4fr_1fr_1fr] md:px-6">
          <div>
            <Logo />
            <p className="mt-3 max-w-xs text-xs leading-relaxed text-muted">Learn Beyond Limits. Jelajahi pengetahuan, belajar sambil bermain, dan bertumbuh bersama Nalarin.</p>
            <div className="mt-4 flex gap-2">
              <a href="https://instagram.com" target="_blank" rel="noreferrer" className="grid h-8 w-8 place-items-center rounded-lg bg-accent-soft text-accent hover:bg-accent hover:text-white" aria-label="Instagram"><Instagram size={15} /></a>
              <a href="https://facebook.com" target="_blank" rel="noreferrer" className="grid h-8 w-8 place-items-center rounded-lg bg-accent-soft text-accent hover:bg-accent hover:text-white" aria-label="Facebook"><Facebook size={15} /></a>
              <a href="https://x.com" target="_blank" rel="noreferrer" className="grid h-8 w-8 place-items-center rounded-lg bg-accent-soft text-accent hover:bg-accent hover:text-white" aria-label="X"><Twitter size={15} /></a>
            </div>
          </div>
          <div>
            <p className="font-display text-xs font-extrabold">Navigasi</p>
            <div className="mt-3 flex flex-col gap-2 text-xs text-muted">
              {navLinks.map((l) => <a key={l.href} className="hover:text-accent" href={l.href}>{l.label}</a>)}
              <a className="hover:text-accent" href="#tentang">Tentang Kami</a>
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
          <div className="mx-auto max-w-[1200px] px-4 py-5 text-center text-[11px] text-muted md:px-6">© {new Date().getFullYear()} Nalarin. All rights reserved.</div>
        </div>
      </footer>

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
