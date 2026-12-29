import { useEffect, useMemo, useRef, useState, type ChangeEvent } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import Swal from 'sweetalert2'
import { ArrowLeft, BookOpen, CaretDown, ClipboardText, Database, Download, FileXls, Funnel, Stack, Pencil, Plus, ArrowCounterClockwise, FloppyDisk, MagnifyingGlass, Trash, Upload } from '@phosphor-icons/react'
import { Check } from '@/components/CheckIcon'
import { Pagination } from '@/components/Pagination'
import { Select } from '@/components/Select'
import { EmptyState } from '@/components/ui'
import { universes } from '@/data/content'
import { cn } from '@/lib/utils'
import { useContentStore, useQuizzes, useTopics } from '@/store/useContentStore'
import type { ContentBlock, Quiz, QuizQuestion, Topic } from '@/types'

const PAGE_SIZE = 10

const slugify = (value: string) => value.toLowerCase().trim().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '')

const blankTopic = (): Topic => ({
  id: `t${Date.now()}`,
  slug: '',
  universeSlug: 'upnvj',
  title: '',
  description: '',
  difficulty: 'Pemula',
  duration: 10,
  objectives: [],
  lessons: [],
  quizId: `q${Date.now()}`,
  art: 'island',
  accent: '#4E85FD',
  soft: '#EAF1FF',
  track: 'UPNVJ',
})

const blankQuestion = (): QuizQuestion => ({
  id: `qq${Date.now()}${Math.random().toString(36).slice(2, 6)}`,
  prompt: '',
  options: [
    { id: 'a', label: '' },
    { id: 'b', label: '' },
    { id: 'c', label: '' },
    { id: 'd', label: '' },
  ],
  correctId: 'a',
  explanation: '',
})

const blankQuiz = (topics: Topic[]): Quiz => ({
  id: `q${Date.now()}`,
  topicTitle: topics[0]?.title ?? '',
  questions: [blankQuestion()],
})

async function confirmAction(title: string, text: string, confirmText = 'Ya, hapus'): Promise<boolean> {
  const result = await Swal.fire({
    title,
    text,
    icon: 'warning',
    showCancelButton: true,
    confirmButtonText: confirmText,
    cancelButtonText: 'Batal',
    confirmButtonColor: '#EA777D',
    cancelButtonColor: '#5D7198',
    background: 'var(--surface)',
    color: 'var(--ink)',
  })
  return result.isConfirmed
}

export default function AdminContent() {
  const topics = useTopics()
  const quizzes = useQuizzes()
  const saveTopic = useContentStore((s) => s.saveTopic)
  const deleteTopic = useContentStore((s) => s.deleteTopic)
  const saveQuiz = useContentStore((s) => s.saveQuiz)
  const deleteQuiz = useContentStore((s) => s.deleteQuiz)
  const reset = useContentStore((s) => s.reset)

  const [searchParams, setSearchParams] = useSearchParams()
  const tab: 'topic' | 'quiz' = searchParams.get('tab') === 'quiz' ? 'quiz' : 'topic'
  const editId = searchParams.get('edit')
  const isNew = searchParams.get('new') === '1'
  const rawTrack = searchParams.get('track') ?? ''
  const track = universes.some((universe) => universe.track === rawTrack) ? rawTrack : ''
  const requestedPage = Number(searchParams.get('page') ?? '1')

  const [topicForm, setTopicForm] = useState<Topic | null>(null)
  const [quizForm, setQuizForm] = useState<Quiz | null>(null)
  const [message, setMessage] = useState('')
  const [query, setQuery] = useState('')
  const [trackOpen, setTrackOpen] = useState(false)
  const [importing, setImporting] = useState(false)
  const trackRef = useRef<HTMLDivElement>(null)
  const fileRef = useRef<HTMLInputElement>(null)

  const updateParams = (patch: Record<string, string | null>) => {
    const next = new URLSearchParams(searchParams)
    Object.entries(patch).forEach(([key, value]) => {
      if (value) next.set(key, value)
      else next.delete(key)
    })
    setSearchParams(next)
  }

  useEffect(() => {
    if (!trackOpen) return
    const onPointerDown = (event: MouseEvent) => {
      if (!trackRef.current?.contains(event.target as Node)) setTrackOpen(false)
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setTrackOpen(false)
    }
    document.addEventListener('mousedown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('mousedown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [trackOpen])

  useEffect(() => {
    setMessage('')
    if (tab === 'topic') {
      setTopicForm(isNew ? blankTopic() : editId ? topics.find((topic) => topic.id === editId) ?? null : null)
      setQuizForm(null)
    } else {
      setQuizForm(isNew ? blankQuiz(topics) : editId ? quizzes.find((quiz) => quiz.id === editId) ?? null : null)
      setTopicForm(null)
    }
  }, [tab, editId, isNew])

  const filteredTopics = useMemo(
    () => track ? topics.filter((topic) => topic.track === track) : topics,
    [topics, track],
  )
  const filteredQuizzes = useMemo(
    () => track ? quizzes.filter((quiz) => topics.find((topic) => topic.quizId === quiz.id || topic.title === quiz.topicTitle)?.track === track) : quizzes,
    [quizzes, topics, track],
  )

  const baseSource = tab === 'topic' ? filteredTopics : filteredQuizzes
  const source = useMemo(() => {
    const term = query.trim().toLowerCase()
    if (!term) return baseSource
    return baseSource.filter((item) => tab === 'topic'
      ? (item as Topic).title.toLowerCase().includes(term) || (item as Topic).slug.toLowerCase().includes(term)
      : (item as Quiz).topicTitle.toLowerCase().includes(term))
  }, [baseSource, query, tab])
  const totalPages = Math.max(1, Math.ceil(source.length / PAGE_SIZE))
  const page = Math.min(Math.max(1, Number.isFinite(requestedPage) ? requestedPage : 1), totalPages)
  const pageItems = source.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)
  const editing = Boolean(editId || isNew)

  const trackCounts = useMemo(() => {
    const allItems = tab === 'topic' ? topics : quizzes
    const trackOf = (item: Topic | Quiz) => tab === 'topic'
      ? (item as Topic).track
      : topics.find((topic) => topic.quizId === (item as Quiz).id || topic.title === (item as Quiz).topicTitle)?.track
    return Object.fromEntries([
      ['semua', allItems.length],
      ...universes.map((universe) => [universe.track, allItems.filter((item) => trackOf(item) === universe.track).length]),
    ]) as Record<string, number>
  }, [tab, topics, quizzes])

  const selectedTrack = universes.find((universe) => universe.track === track)
  const tabOptions = [
    { value: 'topic' as const, label: 'Topik', icon: BookOpen, count: track ? filteredTopics.length : topics.length },
    { value: 'quiz' as const, label: 'Kuis', icon: ClipboardText, count: track ? filteredQuizzes.length : quizzes.length },
  ]

  const patchTopic = (patch: Partial<Topic>) => setTopicForm((current) => current ? { ...current, ...patch } : current)

  const setTrack = (value: Topic['track']) => {
    const universe = universes.find((item) => item.track === value)
    patchTopic({
      track: value,
      universeSlug: universe?.slug ?? value,
      art: universe?.art ?? 'island',
      accent: universe?.accent ?? '#4E85FD',
      soft: universe?.soft ?? '#EAF1FF',
    })
  }

  const updateLesson = (index: number, patch: { title?: string; duration?: number; text?: string }) => {
    setTopicForm((current) => {
      if (!current) return current
      const lessons = [...current.lessons]
      const lesson = { ...lessons[index] }
      if (patch.title !== undefined) lesson.title = patch.title
      if (patch.duration !== undefined) lesson.duration = patch.duration
      if (patch.text !== undefined) {
        const blocks: ContentBlock[] = lesson.blocks.some((block) => block.type === 'paragraph')
          ? lesson.blocks.map((block) => block.type === 'paragraph' ? { ...block, text: patch.text ?? '' } : block)
          : [...lesson.blocks, { type: 'paragraph', text: patch.text ?? '' }]
        lesson.blocks = blocks
      }
      lessons[index] = lesson
      return { ...current, lessons }
    })
  }

  const addLesson = () => {
    setTopicForm((current) => {
      if (!current) return current
      const number = current.lessons.length + 1
      return {
        ...current,
        lessons: [...current.lessons, {
          id: `${current.slug || 'topik'}-l${number}`,
          title: `Modul ${number}`,
          duration: 5,
          blocks: [{ type: 'paragraph', text: '' }],
        }],
      }
    })
  }

  const closeEditor = () => updateParams({ edit: null, new: null })

  const submitTopic = () => {
    if (!topicForm) return
    if (!topicForm.title.trim() || !topicForm.slug.trim()) {
      setMessage('Judul dan slug wajib diisi.')
      return
    }
    const topic = {
      ...topicForm,
      title: topicForm.title.trim(),
      slug: slugify(topicForm.slug) || slugify(topicForm.title),
      description: topicForm.description.trim(),
    }
    saveTopic(topic)
    if (!quizzes.some((quiz) => quiz.id === topic.quizId)) {
      saveQuiz({ id: topic.quizId, topicTitle: topic.title, questions: [] })
    }
    closeEditor()
    setMessage(`Topik "${topic.title}" disimpan.`)
  }

  const removeTopic = async (topic: Topic) => {
    const confirmed = await confirmAction(`Hapus topik "${topic.title}"?`, 'Topik dan kuis terkait akan dihapus dari perangkat ini.')
    if (!confirmed) return
    deleteTopic(topic.id)
    deleteQuiz(topic.quizId)
    setMessage(`Topik "${topic.title}" dihapus.`)
  }

  const patchQuiz = (patch: Partial<Quiz>) => setQuizForm((current) => current ? { ...current, ...patch } : current)

  const updateQuestion = (index: number, patch: Partial<QuizQuestion>) => {
    setQuizForm((current) => {
      if (!current) return current
      const questions = [...current.questions]
      questions[index] = { ...questions[index], ...patch }
      return { ...current, questions }
    })
  }

  const updateOption = (questionIndex: number, optionId: string, label: string) => {
    setQuizForm((current) => {
      if (!current) return current
      const questions = [...current.questions]
      const question = { ...questions[questionIndex] }
      question.options = question.options.map((option) => option.id === optionId ? { ...option, label } : option)
      questions[questionIndex] = question
      return { ...current, questions }
    })
  }

  const submitQuiz = () => {
    if (!quizForm) return
    if (!quizForm.topicTitle.trim()) {
      setMessage('Judul kuis wajib diisi.')
      return
    }
    if (quizForm.questions.length === 0) {
      setMessage('Kuis minimal punya satu pertanyaan.')
      return
    }
    const invalid = quizForm.questions.some((question) => !question.prompt.trim() || question.options.some((option) => !option.label.trim()))
    if (invalid) {
      setMessage('Lengkapi pertanyaan dan semua pilihan jawaban.')
      return
    }
    saveQuiz({ ...quizForm, topicTitle: quizForm.topicTitle.trim() })
    closeEditor()
    setMessage('Kuis disimpan.')
  }

  const removeQuiz = async (quiz: Quiz) => {
    const confirmed = await confirmAction(`Hapus kuis "${quiz.topicTitle}"?`, 'Soal dan pembahasan kuis ini akan dihapus dari perangkat ini.')
    if (!confirmed) return
    deleteQuiz(quiz.id)
    setMessage('Kuis dihapus.')
  }

  const resetAll = async () => {
    const confirmed = await confirmAction('Kembalikan seluruh konten?', 'Semua topik dan kuis hasil edit akan dikembalikan ke versi bawaan.', 'Ya, kembalikan')
    if (!confirmed) return
    reset()
    closeEditor()
    setMessage('Konten kembali ke versi bawaan.')
  }

  const switchTab = (next: 'topic' | 'quiz') => {
    setQuery('')
    updateParams({ tab: next, edit: null, new: null, page: null })
  }

  const changeQuery = (value: string) => {
    setQuery(value)
    updateParams({ page: null })
  }

  const handleExport = async () => {
    try {
      const { exportQuestionsToXlsx } = await import('@/lib/contentExport')
      const count = await exportQuestionsToXlsx(topics, filteredQuizzes)
      setMessage(`${count} soal berhasil diekspor ke XLSX${track ? ` untuk jalur ${selectedTrack?.title ?? track}` : ''}.`)
    } catch {
      setMessage('Gagal mengekspor soal. Coba lagi.')
    }
  }

  const handleTemplate = async () => {
    try {
      const { downloadQuestionTemplate } = await import('@/lib/contentExport')
      await downloadQuestionTemplate()
      setMessage('Template soal XLSX berhasil diunduh.')
    } catch {
      setMessage('Gagal mengunduh template soal. Coba lagi.')
    }
  }

  const handleImport = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    setImporting(true)
    try {
      const { parseQuestionTemplate } = await import('@/lib/contentExport')
      const { rows, skipped } = await parseQuestionTemplate(file)
      if (rows.length === 0) {
        await Swal.fire({
          icon: 'warning',
          title: 'Tidak ada soal valid',
          text: 'Periksa kolom Pertanyaan, Pilihan, dan Kunci Jawaban (A/B/C/D). Baris contoh tidak akan diimpor.',
          background: 'var(--surface)',
          color: 'var(--ink)',
        })
        return
      }

      const groups = new Map<string, typeof rows>()
      rows.forEach((row) => {
        const key = row.slug || slugify(row.topik)
        const list = groups.get(key) ?? []
        list.push(row)
        groups.set(key, list)
      })

      let imported = 0
      groups.forEach((items, key) => {
        const first = items[0]
        const existing = topics.find((topic) => topic.slug === key || topic.title === first.topik)
        const jalur = first.jalur.toLowerCase()
        const universe = universes.find((item) => item.track === jalur || item.title.toLowerCase() === jalur)
        let quizId = existing?.quizId

        if (!existing) {
          quizId = `q${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
          saveTopic({
            id: `t${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            slug: key,
            universeSlug: universe?.slug ?? jalur,
            title: first.topik,
            description: '',
            difficulty: 'Pemula',
            duration: 10,
            objectives: [],
            lessons: [],
            quizId,
            art: universe?.art ?? 'island',
            accent: universe?.accent ?? '#4E85FD',
            soft: universe?.soft ?? '#EAF1FF',
            track: universe?.track ?? 'UPNVJ',
          })
        }
        if (!quizId) return

        saveQuiz({
          id: quizId,
          topicTitle: first.topik,
          questions: items.map((item, index) => ({
            id: item.id || `qq${Date.now()}-${index}-${Math.random().toString(36).slice(2, 5)}`,
            prompt: item.pertanyaan,
            options: item.options,
            correctId: item.kunci.toLowerCase(),
            explanation: item.pembahasan,
          })),
        })
        imported += items.length
      })

      setMessage(`${imported} soal berhasil diimpor dari XLSX${skipped ? `, ${skipped} baris dilewati` : ''}.`)
      await Swal.fire({
        icon: 'success',
        title: 'Import selesai',
        text: `${imported} soal tersimpan${skipped ? ` dan ${skipped} baris dilewati` : ''}.`,
        background: 'var(--surface)',
        color: 'var(--ink)',
      })
    } catch {
      await Swal.fire({
        icon: 'error',
        title: 'Import gagal',
        text: 'Pastikan file XLSX berasal dari template Evenlyns dan tidak sedang dibuka di aplikasi lain.',
        background: 'var(--surface)',
        color: 'var(--ink)',
      })
    } finally {
      setImporting(false)
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <span className="pill"><Database size={13} /> Admin Konten</span>
          <h1 className="mt-3 font-display text-2xl font-extrabold sm:text-3xl">Kelola Konten</h1>
          <p className="mt-1.5 text-sm text-muted">Ubah topik, modul, dan kuis. Perubahan tersimpan di perangkat ini.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={fileRef}
            type="file"
            accept=".xlsx,.xlsm"
            className="hidden"
            onChange={(event) => void handleImport(event)}
            aria-label="Pilih file soal XLSX"
          />
          <button onClick={() => void handleExport()} className="btn btn-soft !text-xs"><Download size={14} /> Export</button>
          <button onClick={() => void handleTemplate()} className="btn !text-xs border border-success/30 bg-success/15 text-success transition-colors hover:bg-success/25"><FileXls size={14} /> Template</button>
          <button onClick={() => fileRef.current?.click()} disabled={importing} className="btn !text-xs border border-warning/30 bg-warning/15 text-warning transition-colors hover:bg-warning/25"><Upload size={14} /> {importing ? 'Mengimpor...' : 'Import'}</button>
          <button onClick={() => void resetAll()} className="btn !text-xs border border-danger/30 bg-danger/10 text-danger transition-colors hover:bg-danger/20"><ArrowCounterClockwise size={15} /> Kembalikan bawaan</button>
        </div>
      </div>

      {message && !editing && <div className="rounded-xl border border-accent/30 bg-accent-soft px-4 py-3 text-sm font-semibold text-accent">{message}</div>}

      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3 rounded-2xl border border-line bg-surface/70 p-2.5 shadow-card">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <div className="inline-flex items-center gap-1 rounded-xl border border-line bg-surface p-1" role="tablist" aria-label="Jenis konten">
          {tabOptions.map((option) => {
            const Icon = option.icon
            const active = tab === option.value
            return (
              <button
                key={option.value}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => { setTrackOpen(false); switchTab(option.value) }}
                className={cn(
                  'group flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-extrabold transition-all duration-200',
                  active
                    ? 'bg-gradient-to-r from-accent to-accent-hover text-accent-on shadow-sm'
                    : 'text-muted hover:bg-accent-soft hover:text-accent',
                )}
              >
                <Icon size={16} className="transition-transform duration-200 group-hover:scale-110" />
                {option.label}
                <span className={cn('rounded-full px-2 py-0.5 text-[10px] font-extrabold', active ? 'bg-white/25 text-accent-on' : 'bg-accent-soft text-accent')}>{option.count}</span>
              </button>
            )
          })}
        </div>

          <p className="hidden text-xs text-muted lg:inline">Kelola {tab === 'topic' ? 'materi topik' : 'soal kuis'} Evenlyns</p>

          {!editing && (
            <>
              <span className="hidden h-5 w-px bg-line lg:block" />
              <p className="text-xs font-bold text-ink">{source.length} {tab === 'topic' ? 'topik' : 'kuis'} tersedia</p>
            </>
          )}
        </div>

        {!editing && (
          <>
            <div className="relative min-w-[180px] max-w-sm flex-1">
              <MagnifyingGlass size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
              <input
                value={query}
                onChange={(event) => changeQuery(event.target.value)}
                placeholder="Cari judul atau slug..."
                aria-label="Cari topik atau kuis"
                className="input !py-2 !pl-9 text-xs"
              />
            </div>

            <div className="relative" ref={trackRef}>
              <button
                type="button"
                onClick={() => setTrackOpen((open) => !open)}
                aria-haspopup="listbox"
                aria-expanded={trackOpen}
                className={cn(
                  'flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-bold transition-all duration-200',
                  trackOpen || track
                    ? 'border-accent/40 bg-accent-soft text-accent'
                    : 'border-line bg-surface text-muted hover:border-accent/40 hover:bg-accent-soft/60 hover:text-accent',
                )}
              >
                <Funnel size={14} />
                <span className="hidden sm:inline">Jalur</span>
                <span className="max-w-[120px] truncate text-ink">{selectedTrack?.title ?? 'Semua jalur'}</span>
                <span className="rounded-full bg-surface px-1.5 py-0.5 text-[10px] font-extrabold text-accent">{trackCounts[track || 'semua'] ?? 0}</span>
                <CaretDown size={14} className={cn('transition-transform duration-200', trackOpen && 'rotate-180')} />
              </button>

              {trackOpen && (
                <div role="listbox" aria-label="Filter jalur belajar" className="absolute left-0 top-full z-40 mt-2 w-60 overflow-hidden rounded-2xl border border-line bg-surface p-1.5 shadow-modal">
                  <p className="flex items-center gap-1.5 px-2.5 py-1.5 text-[10px] font-extrabold uppercase tracking-wide text-muted/70"><Stack size={12} /> Filter jalur belajar</p>
                  <div className="max-h-72 overflow-y-auto">
                    <button
                      type="button"
                      role="option"
                      aria-selected={!track}
                      onClick={() => { updateParams({ track: null, page: null }); setTrackOpen(false) }}
                      className={cn('flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-xs transition-colors', !track ? 'bg-accent-soft font-bold text-ink' : 'text-muted hover:bg-accent-soft/60 hover:text-ink')}
                    >
                      <span className="h-2.5 w-2.5 rounded-full" style={{ background: 'var(--accent)' }} />
                      <span className="flex-1 text-left">Semua jalur</span>
                      <span className="text-[10px] font-bold text-muted">{trackCounts.semua ?? 0}</span>
                      {!track && <Check size={13} className="text-accent" />}
                    </button>
                    {universes.map((universe) => {
                      const active = track === universe.track
                      return (
                        <button
                          key={universe.track}
                          type="button"
                          role="option"
                          aria-selected={active}
                          onClick={() => { updateParams({ track: universe.track, page: null }); setTrackOpen(false) }}
                          className={cn('flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-xs transition-colors', active ? 'bg-accent-soft font-bold text-ink' : 'text-muted hover:bg-accent-soft/60 hover:text-ink')}
                        >
                          <span className="h-2.5 w-2.5 rounded-full" style={{ background: universe.accent }} />
                          <span className="flex-1 text-left">{universe.title}</span>
                          <span className="text-[10px] font-bold text-muted">{trackCounts[universe.track] ?? 0}</span>
                          {active && <Check size={13} className="text-accent" />}
                        </button>
                      )
                    })}
                  </div>
                </div>
              )}
            </div>

            <button
              onClick={() => updateParams({ edit: null, new: '1' })}
              className="btn btn-primary !text-xs"
            >
              <Plus size={15} /> Tambah {tab === 'topic' ? 'topik' : 'kuis'}
            </button>
          </>
        )}
      </div>

      {editing ? (
        <div className="card space-y-4">
          <button onClick={closeEditor} className="inline-flex items-center gap-1.5 text-xs font-bold text-accent hover:underline"><ArrowLeft size={14} /> Kembali ke daftar</button>

          {topicForm && (
            <>
              <h2 className="section-title">{topics.some((topic) => topic.id === topicForm.id) ? 'Edit topik' : 'Topik baru'}</h2>
              <div className="grid gap-3 sm:grid-cols-2">
                <div><label className="label">Judul</label><input className="input" value={topicForm.title} onChange={(e) => patchTopic({ title: e.target.value, slug: topicForm.slug || slugify(e.target.value) })} /></div>
                <div><label className="label">Slug</label><input className="input" value={topicForm.slug} onChange={(e) => patchTopic({ slug: slugify(e.target.value) })} /></div>
                <div className="sm:col-span-2"><label className="label">Deskripsi</label><textarea className="input min-h-20" value={topicForm.description} onChange={(e) => patchTopic({ description: e.target.value })} /></div>
                <div>
                  <label className="label">Jalur</label>
                  <Select
                    label="Jalur topik"
                    value={topicForm.track}
                    onChange={(value) => setTrack(value as Topic['track'])}
                    options={universes.map((universe) => ({ value: universe.track, label: universe.title }))}
                  />
                </div>
                <div><label className="label">Kelas (opsional)</label><input className="input" type="number" min={1} value={topicForm.grade ?? ''} onChange={(e) => patchTopic({ grade: e.target.value ? Number(e.target.value) : undefined })} /></div>
                <div>
                  <label className="label">Kesulitan</label>
                  <Select
                    label="Kesulitan topik"
                    value={topicForm.difficulty}
                    onChange={(value) => patchTopic({ difficulty: value as Topic['difficulty'] })}
                    options={['Pemula', 'Menengah', 'Lanjut'].map((difficulty) => ({ value: difficulty, label: difficulty }))}
                  />
                </div>
                <div><label className="label">Durasi (menit)</label><input className="input" type="number" min={1} value={topicForm.duration} onChange={(e) => patchTopic({ duration: Number(e.target.value) })} /></div>
              </div>

              <div>
                <div className="flex items-center justify-between"><p className="label !mb-0">Modul pembelajaran</p><button onClick={addLesson} className="btn btn-outline !px-3 !py-1.5 !text-[11px]"><Plus size={13} /> Tambah modul</button></div>
                <div className="mt-3 space-y-3">
                  {topicForm.lessons.length === 0 && <p className="text-xs text-muted">Belum ada modul. Topik baru bisa disimpan tanpa modul.</p>}
                  {topicForm.lessons.map((lesson, index) => (
                    <div key={lesson.id} className="rounded-xl border border-line p-3">
                      <div className="flex gap-2">
                        <input className="input flex-1" placeholder="Judul modul" value={lesson.title} onChange={(e) => updateLesson(index, { title: e.target.value })} />
                        <input className="input w-24" type="number" min={1} value={lesson.duration} onChange={(e) => updateLesson(index, { duration: Number(e.target.value) })} />
                        <button onClick={() => patchTopic({ lessons: topicForm.lessons.filter((_, i) => i !== index) })} className="grid h-11 w-11 shrink-0 place-items-center rounded-xl text-danger hover:bg-danger/10" aria-label="Hapus modul"><Trash size={16} /></button>
                      </div>
                      <textarea className="input mt-2 min-h-20" placeholder="Isi materi" value={lesson.blocks.find((block) => block.type === 'paragraph')?.text ?? ''} onChange={(e) => updateLesson(index, { text: e.target.value })} />
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                <button onClick={submitTopic} className="btn btn-primary !text-xs"><FloppyDisk size={15} /> Simpan topik</button>
                <button onClick={closeEditor} className="btn btn-outline !text-xs"><ArrowLeft size={15} /> Batal</button>
              </div>
            </>
          )}

          {quizForm && (
            <>
              <h2 className="section-title">{quizzes.some((quiz) => quiz.id === quizForm.id) ? 'Edit kuis' : 'Kuis baru'}</h2>
              <div><label className="label">Judul kuis</label><input className="input" value={quizForm.topicTitle} onChange={(e) => patchQuiz({ topicTitle: e.target.value })} /></div>
              <div className="space-y-3">
                {quizForm.questions.length === 0 && <p className="text-xs text-muted">Belum ada pertanyaan.</p>}
                {quizForm.questions.map((question, questionIndex) => (
                  <div key={question.id} className="rounded-xl border border-line p-3">
                    <div className="flex gap-2">
                      <input className="input flex-1" placeholder="Pertanyaan" value={question.prompt} onChange={(e) => updateQuestion(questionIndex, { prompt: e.target.value })} />
                      <button onClick={() => patchQuiz({ questions: quizForm.questions.filter((_, i) => i !== questionIndex) })} className="grid h-11 w-11 shrink-0 place-items-center rounded-xl text-danger hover:bg-danger/10" aria-label="Hapus pertanyaan"><Trash size={16} /></button>
                    </div>
                    <div className="mt-2 grid gap-2 sm:grid-cols-2">
                      {question.options.map((option) => (
                        <label key={option.id} className="flex items-center gap-2 text-xs font-bold text-muted">
                          <input type="radio" name={`correct-${question.id}`} checked={question.correctId === option.id} onChange={() => updateQuestion(questionIndex, { correctId: option.id })} />
                          <span className="w-4">{option.id.toUpperCase()}</span>
                          <input className="input !py-2" placeholder="Jawaban" value={option.label} onChange={(e) => updateOption(questionIndex, option.id, e.target.value)} />
                        </label>
                      ))}
                    </div>
                    <textarea className="input mt-2 min-h-16" placeholder="Pembahasan" value={question.explanation} onChange={(e) => updateQuestion(questionIndex, { explanation: e.target.value })} />
                  </div>
                ))}
              </div>
              <div className="flex flex-wrap gap-2">
                <button onClick={() => patchQuiz({ questions: [...quizForm.questions, blankQuestion()] })} className="btn btn-outline !text-xs"><Plus size={15} /> Tambah pertanyaan</button>
                <button onClick={submitQuiz} className="btn btn-primary !text-xs"><FloppyDisk size={15} /> Simpan kuis</button>
                <button onClick={closeEditor} className="btn btn-outline !text-xs"><ArrowLeft size={15} /> Batal</button>
              </div>
            </>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {pageItems.length === 0 ? (
            <EmptyState
              icon={<Database size={24} />}
              title={tab === 'topic' ? 'Belum ada topik' : 'Belum ada kuis'}
              description={query ? 'Tidak ada data yang cocok dengan pencarian ini.' : track ? 'Tidak ada data untuk jalur ini. Pilih jalur lain atau tambahkan data baru.' : 'Tambahkan data baru untuk mulai mengelola konten.'}
            />
          ) : (
            <div className="card !p-0">
              <ul className="divide-y divide-line">
                {pageItems.map((item, index) => {
                  const isTopic = tab === 'topic'
                  const title = isTopic ? (item as Topic).title : (item as Quiz).topicTitle
                  const detail = isTopic
                    ? `${(item as Topic).track.toUpperCase()} · ${(item as Topic).lessons.length} modul · ${(item as Topic).difficulty}`
                    : `${(item as Quiz).questions.length} pertanyaan · ${topics.find((topic) => topic.quizId === (item as Quiz).id || topic.title === (item as Quiz).topicTitle)?.track.toUpperCase() ?? 'Tanpa jalur'}`
                  return (
                    <li key={item.id} className="flex items-center gap-3 px-4 py-3">
                      <span className="w-6 shrink-0 text-right font-mono text-xs font-bold text-muted">{(page - 1) * PAGE_SIZE + index + 1}</span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-display text-sm font-extrabold">{title}</p>
                        <p className="truncate text-xs text-muted">{detail}</p>
                      </div>
                      <button
                        onClick={() => updateParams({ edit: item.id, new: null })}
                        className="grid h-9 w-9 shrink-0 place-items-center rounded-xl text-muted transition-colors hover:bg-accent-soft hover:text-accent"
                        aria-label={`Edit ${title}`}
                        title="Edit"
                      >
                        <Pencil size={16} />
                      </button>
                      <button
                        onClick={() => void (isTopic ? removeTopic(item as Topic) : removeQuiz(item as Quiz))}
                        className="grid h-9 w-9 shrink-0 place-items-center rounded-xl text-danger transition-colors hover:bg-danger/10"
                        aria-label={`Hapus ${title}`}
                        title="Hapus"
                      >
                        <Trash size={16} />
                      </button>
                    </li>
                  )
                })}
              </ul>
              <Pagination page={page} totalPages={totalPages} total={source.length} pageSize={PAGE_SIZE} onChange={(next) => updateParams({ page: String(next) })} />
            </div>
          )}
        </div>
      )}

      <Link to="/admin" className="text-xs font-bold text-accent hover:underline">Kembali ke dashboard admin</Link>
    </div>
  )
}
