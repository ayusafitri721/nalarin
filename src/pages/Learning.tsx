import { useState } from 'react'
import { createPortal } from 'react-dom'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, ArrowRight, Bookmark, BookOpen, CaretLeft, ClipboardText, Download, FileText, Lightbulb, Minus, Plus, ListBullets, NotePencil, X } from '@phosphor-icons/react'
import { Check } from '@/components/CheckIcon'
import { EmptyState, ProgressBar } from '@/components/ui'
import { Select } from '@/components/Select'
import { useQuizzes, useTopics } from '@/store/useContentStore'
import { cn } from '@/lib/utils'
import { useAppStore } from '@/store/useAppStore'
import { exportStudyPdf, exportStudyZip, type ExportKind, type ExportScope } from '@/lib/studyExport'

const exportFilters: Array<{ id: ExportKind; label: string; hint: string; icon: typeof BookOpen }> = [
  { id: 'material', label: 'Materi', hint: 'Isi modul dan ringkasan', icon: BookOpen },
  { id: 'quiz', label: 'Kuis', hint: 'Soal, kunci, pembahasan', icon: ClipboardText },
  { id: 'notes', label: 'Catatan', hint: 'Catatan pribadimu', icon: NotePencil },
]

export default function Learning() {
  const topics = useTopics()
  const quizzes = useQuizzes()
  const { lessonId } = useParams()
  const navigate = useNavigate()
  const [fontSize, setFontSize] = useState(16)
  const [showNotes, setShowNotes] = useState(false)
  const [showExport, setShowExport] = useState(false)
  const [kinds, setKinds] = useState<ExportKind[]>(['material', 'quiz', 'notes'])
  const [scope, setScope] = useState<ExportScope>('lesson')
  const completed = useAppStore((s) => s.completedLessons)
  const completeLesson = useAppStore((s) => s.completeLesson)
  const bookmarks = useAppStore((s) => s.bookmarks)
  const toggleBookmark = useAppStore((s) => s.toggleBookmark)
  const notes = useAppStore((s) => s.notes)
  const setNote = useAppStore((s) => s.setNote)
  const showToast = useAppStore((s) => s.showToast)
  const accent = useAppStore((s) => s.theme.accent)

  const found = topics.map((topic) => ({ topic, lesson: topic.lessons.find((l) => l.id === lessonId) })).find((item) => item.lesson)
  if (!found) return <EmptyState title="Materi tidak ditemukan" description="Lesson yang kamu cari belum tersedia." action={<Link className="btn btn-primary" to="/app/explore">Kembali ke Explore</Link>} />

  const { topic, lesson } = found
  const currentLesson = lesson!
  const index = topic.lessons.findIndex((item) => item.id === currentLesson.id)
  const isDone = completed.includes(currentLesson.id)
  const doneCount = topic.lessons.filter((item) => completed.includes(item.id)).length
  const progress = topic.lessons.length ? Math.round((doneCount / topic.lessons.length) * 100) : 0
  const noteText = notes[currentLesson.id] ?? ''
  const wordCount = noteText.trim() ? noteText.trim().split(/\s+/).length : 0

  const appendNote = (prefix: string) => {
    const separator = noteText && !noteText.endsWith('\n') ? '\n' : ''
    setNote(currentLesson.id, `${noteText}${separator}${prefix}`)
  }

  const toggleKind = (kind: ExportKind) => {
    setKinds((current) => current.includes(kind) ? current.filter((item) => item !== kind) : [...current, kind])
  }

  const selectedTopics = scope === 'all' ? topics : topics.filter((item) => item.lessons.some((l) => l.id === currentLesson.id))
  const exportCount = selectedTopics.reduce((total, item) => {
    let count = 0
    if (kinds.includes('material')) count += scope === 'lesson' ? item.lessons.filter((l) => l.id === currentLesson.id).length : item.lessons.length
    if (kinds.includes('quiz')) count += quizzes.find((quiz) => quiz.id === item.quizId || quiz.topicTitle === item.title)?.questions.length ?? 0
    return total + count
  }, 0) + (kinds.includes('notes') ? Object.entries(notes).filter(([id, text]) => {
    if (!text.trim()) return false
    if (scope === 'all') return true
    const related = (scope === 'topic' ? [topic] : topics).flatMap((item) => item.lessons.map((itemLesson) => itemLesson.id))
    return related.includes(id)
  }).length : 0)

  const handleExport = async () => {
    const options = { kinds, scope, lessonId: currentLesson.id, topics, quizzes, notes, bookmarks, accent }
    setShowExport(false)
    if (scope === 'all') {
      const files = await exportStudyZip(options)
      showToast(files ? `${files} berkas PDF berhasil dikemas ke ZIP` : 'Tidak ada konten untuk diekspor', files ? 'success' : 'info')
      return
    }
    await exportStudyPdf(options)
    showToast('PDF berhasil diunduh', 'success')
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link to={`/app/topic/${topic.slug}`} className="inline-flex items-center gap-1.5 text-sm font-bold text-muted hover:text-accent"><ArrowLeft size={15} /> {topic.title}</Link>
        <div className="flex flex-wrap items-center gap-2">
          <button onClick={() => setShowExport(true)} className="btn btn-outline !px-3 !py-2 !text-xs"><Download size={15} /> Ekspor PDF</button>
          <button onClick={() => setFontSize(Math.max(14, fontSize - 1))} className="grid h-9 w-9 place-items-center rounded-xl border border-line text-muted hover:text-accent" aria-label="Kecilkan teks"><Minus size={15} /></button>
          <span className="text-xs font-bold text-muted">{fontSize}px</span>
          <button onClick={() => setFontSize(Math.min(22, fontSize + 1))} className="grid h-9 w-9 place-items-center rounded-xl border border-line text-muted hover:text-accent" aria-label="Perbesar teks"><Plus size={15} /></button>
          <button onClick={() => setShowNotes(!showNotes)} className={cn('btn !px-3 !py-2 !text-xs', showNotes ? 'btn-primary' : 'btn-outline')}><NotePencil size={15} /> Catatan</button>
          <button onClick={() => toggleBookmark(currentLesson.id)} className="grid h-9 w-9 place-items-center rounded-xl border border-line text-muted hover:text-accent" aria-label="Simpan ke koleksi" title="Simpan ke koleksi">
            <Bookmark size={16} fill={bookmarks.includes(currentLesson.id) ? 'currentColor' : 'none'} />
          </button>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-[200px_1fr_320px]">
        <aside className="card h-fit !p-3 lg:sticky lg:top-20">
          <p className="mb-3 px-2 font-display text-xs font-extrabold uppercase tracking-wide text-muted">Modul pembelajaran</p>
          <nav className="space-y-1" aria-label="Daftar modul">
            {topic.lessons.map((item, i) => {
              const done = completed.includes(item.id)
              const active = item.id === currentLesson.id
              return (
                <Link key={item.id} to={`/app/learn/${item.id}`} className={cn('flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-xs font-semibold', active ? 'bg-accent-soft text-accent' : 'text-muted hover:bg-accent-soft/50')}>
                  <span className={cn('grid h-6 w-6 shrink-0 place-items-center rounded-full text-[10px] font-extrabold', done ? 'bg-success text-white' : active ? 'bg-accent text-white' : 'bg-bg')}>{done ? <Check size={13} /> : i + 1}</span>
                  <span className="truncate">{item.title}</span>
                </Link>
              )
            })}
          </nav>
          <div className="mt-4 px-2">
            <div className="mb-1.5 flex justify-between text-[11px] font-bold text-muted"><span>Progress</span><span>{progress}%</span></div>
            <ProgressBar value={progress} className="!h-1.5" />
          </div>
        </aside>

        <article className="card min-w-0 !p-6 md:!p-8">
          <span className="pill !py-1 !text-[11px]">Modul {index + 1} dari {topic.lessons.length}</span>
          <h1 className="mt-3 font-display text-2xl font-extrabold sm:text-3xl">{currentLesson.title}</h1>
          <p className="mt-1.5 text-xs text-muted">Estimasi {currentLesson.duration} menit dibaca</p>
          <div className="mt-7 space-y-5" style={{ fontSize }}>
            {currentLesson.blocks.map((block, i) => {
              switch (block.type) {
                case 'heading': return <h2 key={i} className="font-display text-xl font-extrabold">{block.text}</h2>
                case 'paragraph': return <p key={i} className="leading-[1.85] text-muted">{block.text}</p>
                case 'callout': return <div key={i} className="rounded-2xl border-l-4 border-accent bg-accent-soft p-4 text-sm leading-relaxed"><strong className="font-extrabold text-accent">Tips belajar · </strong>{block.text}</div>
                case 'quote': return <blockquote key={i} className="border-l-2 border-line pl-4 font-display text-base font-bold italic text-muted">“{block.text}”</blockquote>
                case 'list': return <ul key={i} className="space-y-2">{block.items?.map((item) => <li key={item} className="flex items-start gap-2 text-muted"><Check size={16} className="mt-1 shrink-0 text-success" /> {item}</li>)}</ul>
                case 'summary': return <div key={i} className="rounded-2xl bg-bg p-4 text-sm leading-relaxed"><strong className="font-display font-extrabold">Ringkasan. </strong>{block.text}</div>
                default: return null
              }
            })}
          </div>

          <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-5">
            <button disabled={index === 0} onClick={() => navigate(`/app/learn/${topic.lessons[index - 1].id}`)} className="btn btn-outline disabled:opacity-40"><CaretLeft size={16} /> Sebelumnya</button>
            {isDone ? (
              <span className="pill !bg-success/15 !text-success"><Check size={14} /> Modul selesai</span>
            ) : (
              <button onClick={() => completeLesson(currentLesson.id)} className="btn btn-primary"><Check size={16} /> Tandai Selesai</button>
            )}
            {index < topic.lessons.length - 1 ? (
              <button onClick={() => navigate(`/app/learn/${topic.lessons[index + 1].id}`)} className="btn btn-primary">Berikutnya <ArrowRight size={16} /></button>
            ) : (
              <Link to={`/app/quiz/${topic.quizId}`} className="btn btn-primary">Coba Kuis <ArrowRight size={16} /></Link>
            )}
          </div>
        </article>

        <aside className={cn('space-y-4', showNotes ? 'block' : 'hidden lg:block')}>
          <div className="card !p-4">
            <div className="flex items-center justify-between gap-2">
              <p className="font-display text-sm font-extrabold">Catatan pribadi</p>
              <span className="text-[10px] font-bold text-success">Tersimpan otomatis</span>
            </div>
            <p className="mt-1 text-xs text-muted">Tulis poin penting agar mudah diulang nanti.</p>

            <div className="mt-3 flex flex-wrap gap-1.5">
              <button onClick={() => appendNote('- ') } className="btn btn-outline !px-2 !py-1 !text-[10px]"><ListBullets size={12} /> Poin</button>
              <button onClick={() => appendNote('Pertanyaan: ')} className="btn btn-outline !px-2 !py-1 !text-[10px]"><Lightbulb size={12} /> Pertanyaan</button>
              <button onClick={() => appendNote('Ringkasan: ')} className="btn btn-outline !px-2 !py-1 !text-[10px]"><FileText size={12} /> Ringkasan</button>
            </div>

            <textarea
              className="input mt-3 min-h-64 resize-y leading-relaxed"
              placeholder="Tulis poin penting dari materi ini..."
              value={noteText}
              onChange={(event) => setNote(currentLesson.id, event.target.value)}
              aria-label="Catatan pribadi"
            />
            <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[10px] text-muted">
              <span>{noteText.length} karakter · {wordCount} kata</span>
              {noteText && <button onClick={() => setNote(currentLesson.id, '')} className="font-bold text-danger hover:underline">Kosongkan</button>}
            </div>
            <div className="mt-3 flex flex-wrap gap-2 border-t border-line pt-3">
              <button onClick={() => toggleBookmark(currentLesson.id)} className={cn('btn !px-2.5 !py-1.5 !text-[10px]', bookmarks.includes(currentLesson.id) ? 'btn-soft' : 'btn-outline')}>
                <Bookmark size={12} fill={bookmarks.includes(currentLesson.id) ? 'currentColor' : 'none'} /> {bookmarks.includes(currentLesson.id) ? 'Di koleksi' : 'Simpan ke koleksi'}
              </button>
              <Link to="/app/koleksi" className="btn btn-outline !px-2.5 !py-1.5 !text-[10px]">Lihat koleksi</Link>
            </div>
          </div>

          <div className="card !p-4">
            <p className="font-display text-sm font-extrabold">Poin penting</p>
            <ul className="mt-3 space-y-2 text-xs text-muted">
              {topic.objectives.slice(0, 3).map((item) => <li key={item} className="flex gap-2"><Check size={14} className="shrink-0 text-success" /> {item}</li>)}
            </ul>
          </div>
        </aside>
      </div>

      {showExport && createPortal(
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm" role="dialog" aria-modal="true" aria-label="Ekspor PDF">
          <div className="card w-full max-w-md !p-5 shadow-modal">
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="pill"><Download size={13} /> Ekspor PDF</span>
                <h2 className="mt-3 font-display text-xl font-extrabold">Pilih yang mau diekspor</h2>
                <p className="mt-1 text-xs text-muted">Hasil dirapikan dengan gaya Evenlyns dan siap dicetak.</p>
              </div>
              <button onClick={() => setShowExport(false)} className="grid h-9 w-9 place-items-center rounded-xl text-muted hover:bg-accent-soft" aria-label="Tutup"><X size={18} /></button>
            </div>

            <div className="mt-4 space-y-2">
              {exportFilters.map((item) => {
                const Icon = item.icon
                const active = kinds.includes(item.id)
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => toggleKind(item.id)}
                    aria-pressed={active}
                    className={cn('flex w-full items-center gap-3 rounded-2xl border p-3 text-left transition-all', active ? 'border-accent bg-accent-soft' : 'border-line hover:border-accent/50')}
                  >
                    <span className={cn('grid h-9 w-9 place-items-center rounded-xl', active ? 'bg-accent text-white' : 'bg-bg text-muted')}><Icon size={17} /></span>
                    <span className="min-w-0 flex-1"><span className="block text-sm font-bold">{item.label}</span><span className="block text-[11px] text-muted">{item.hint}</span></span>
                    <span className={cn('grid h-5 w-5 place-items-center rounded-md border', active ? 'border-accent bg-accent text-white' : 'border-line')}>{active && <Check size={13} />}</span>
                  </button>
                )
              })}
            </div>

            <div className="mt-4">
              <label className="label">Cakupan</label>
              <Select
                label="Cakupan ekspor"
                value={scope}
                onChange={(value) => setScope(value as ExportScope)}
                options={[
                  { value: 'lesson', label: 'Modul ini' },
                  { value: 'topic', label: 'Topik ini' },
                  { value: 'all', label: 'Semua topik' },
                ]}
              />
            </div>

            <p className="mt-3 text-[11px] text-muted">{exportCount} item akan dimasukkan ke PDF.</p>
            <div className="mt-4 flex justify-end gap-2">
              <button onClick={() => setShowExport(false)} className="btn btn-outline !text-xs">Batal</button>
              <button onClick={() => void handleExport()} disabled={kinds.length === 0} className="btn btn-primary !text-xs"><Download size={14} /> {scope === 'all' ? 'Unduh ZIP' : 'Unduh PDF'}</button>
            </div>
          </div>
        </div>,
        document.body,
      )}
    </div>
  )
}
