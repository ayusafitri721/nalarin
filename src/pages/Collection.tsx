import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Bookmark, BookOpen, Download, MagnifyingGlass, NotePencil, Trash } from '@phosphor-icons/react'
import { EmptyState } from '@/components/ui'
import { useAppStore } from '@/store/useAppStore'
import { useQuizzes, useTopics } from '@/store/useContentStore'
import { exportStudyPdf } from '@/lib/studyExport'
import { cn } from '@/lib/utils'

export default function Collection() {
  const [tab, setTab] = useState<'notes' | 'saved'>('notes')
  const [query, setQuery] = useState('')
  const topics = useTopics()
  const quizzes = useQuizzes()
  const notes = useAppStore((s) => s.notes)
  const bookmarks = useAppStore((s) => s.bookmarks)
  const toggleBookmark = useAppStore((s) => s.toggleBookmark)
  const setNote = useAppStore((s) => s.setNote)
  const showToast = useAppStore((s) => s.showToast)
  const accent = useAppStore((s) => s.theme.accent)

  const entries = useMemo(() => {
    const map = topics.flatMap((topic) => topic.lessons.map((lesson) => ({ topic, lesson })))
    const term = query.trim().toLowerCase()
    if (tab === 'notes') {
      return Object.entries(notes)
        .filter(([, text]) => text.trim())
        .map(([id]) => map.find((item) => item.lesson.id === id))
        .filter((item): item is NonNullable<typeof item> => Boolean(item))
        .filter((item) => !term || `${item.topic.title} ${item.lesson.title}`.toLowerCase().includes(term))
    }
    return bookmarks
      .map((id) => map.find((item) => item.lesson.id === id))
      .filter((item): item is NonNullable<typeof item> => Boolean(item))
      .filter((item) => !term || `${item.topic.title} ${item.lesson.title}`.toLowerCase().includes(term))
  }, [tab, topics, notes, bookmarks, query])

  const handleExport = async () => {
    const count = await exportStudyPdf({ kinds: ['notes'], scope: 'all', topics, quizzes, notes, bookmarks, accent })
    showToast(count ? `${count} catatan berhasil diekspor ke PDF` : 'Belum ada catatan untuk diekspor', count ? 'success' : 'info')
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <span className="pill"><Bookmark size={13} /> Koleksi Belajar</span>
          <h1 className="mt-3 font-display text-2xl font-extrabold sm:text-3xl">Koleksimu</h1>
          <p className="mt-1.5 text-sm text-muted">Semua catatan dan modul yang kamu simpan, dikumpulkan di satu tempat.</p>
        </div>
        <button onClick={() => void handleExport()} className="btn btn-outline !text-xs"><Download size={14} /> Ekspor catatan</button>
      </div>

      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-line bg-surface p-2 shadow-card">
        <div className="flex flex-1 gap-2">
          {([
            { id: 'notes' as const, label: 'Catatan', icon: NotePencil },
            { id: 'saved' as const, label: 'Tersimpan', icon: Bookmark },
          ]).map((item) => {
            const Icon = item.icon
            const active = tab === item.id
            return (
              <button key={item.id} onClick={() => setTab(item.id)} aria-pressed={active} className={cn('flex flex-1 items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-xs font-extrabold transition-all', active ? 'bg-gradient-to-r from-accent to-accent-hover text-accent-on' : 'text-muted hover:bg-accent-soft hover:text-accent')}>
                <Icon size={15} /> {item.label}
              </button>
            )
          })}
        </div>
        <div className="relative w-full sm:w-64">
          <MagnifyingGlass size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
          <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Cari koleksi..." aria-label="Cari koleksi" className="input !py-2 !pl-9 text-xs" />
        </div>
      </div>

      {entries.length === 0 ? (
        <EmptyState
          icon={tab === 'notes' ? <NotePencil size={24} /> : <Bookmark size={24} />}
          title={tab === 'notes' ? 'Belum ada catatan' : 'Belum ada modul tersimpan'}
          description={tab === 'notes' ? 'Buka modul belajar dan tulis catatan pertamamu.' : 'Tekan ikon bookmark pada modul untuk menyimpannya di sini.'}
          action={<Link to="/app/explore" className="btn btn-primary !text-xs"><BookOpen size={14} /> Jelajahi materi</Link>}
        />
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {entries.map(({ topic, lesson }) => {
            const note = notes[lesson.id] ?? ''
            return (
              <div key={lesson.id} className="card flex flex-col">
                <div className="flex items-start gap-3">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-accent-soft text-accent"><BookOpen size={17} /></span>
                  <div className="min-w-0 flex-1">
                    <p className="text-[10px] font-bold uppercase tracking-wide text-accent">{topic.title}</p>
                    <p className="truncate font-display text-sm font-extrabold">{lesson.title}</p>
                  </div>
                  <button onClick={() => toggleBookmark(lesson.id)} className="grid h-8 w-8 place-items-center rounded-xl text-muted hover:bg-danger/10 hover:text-danger" aria-label="Hapus dari koleksi" title="Hapus dari koleksi"><Trash size={15} /></button>
                </div>
                {tab === 'notes' ? (
                  <p className="mt-3 line-clamp-4 whitespace-pre-wrap rounded-xl bg-bg p-3 text-xs leading-relaxed text-muted">{note}</p>
                ) : (
                  <p className="mt-3 text-xs text-muted">{note ? 'Ada catatan pada modul ini.' : 'Belum ada catatan pada modul ini.'}</p>
                )}
                <div className="mt-4 flex gap-2">
                  <Link to={`/app/learn/${lesson.id}`} className="btn btn-soft flex-1 !py-2 !text-xs">Buka modul</Link>
                  {note && tab === 'notes' && (
                    <button onClick={() => { setNote(lesson.id, ''); showToast('Catatan dihapus', 'info') }} className="btn btn-outline !py-2 !text-xs !text-danger">Hapus catatan</button>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
