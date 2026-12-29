import { jsPDF } from 'jspdf'
import JSZip from 'jszip'
import type { Quiz, Topic } from '@/types'

export type ExportKind = 'material' | 'quiz' | 'notes'
export type ExportScope = 'lesson' | 'topic' | 'all'

export interface StudyExportOptions {
  kinds: ExportKind[]
  scope: ExportScope
  lessonId?: string
  topics: Topic[]
  quizzes: Quiz[]
  notes: Record<string, string>
  bookmarks: string[]
  accent: string
}

const WIDTH = 210
const HEIGHT = 297
const MARGIN = 18
const CONTENT = WIDTH - MARGIN * 2
const HEADER_VIEWBOX_WIDTH = 794
const HEADER_VIEWBOX_HEIGHT = 210
const HEADER_MM = WIDTH * HEADER_VIEWBOX_HEIGHT / HEADER_VIEWBOX_WIDTH

type RGB = [number, number, number]

function toRgb(hex: string): RGB {
  const clean = hex.replace('#', '')
  const full = clean.length === 3 ? clean.split('').map((char) => char + char).join('') : clean
  const value = Number.parseInt(full, 16)
  if (!Number.isFinite(value)) return [117, 99, 232]
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255]
}

function soften([r, g, b]: RGB, ratio = 0.12): RGB {
  return [
    Math.round(r * ratio + 255 * (1 - ratio)),
    Math.round(g * ratio + 255 * (1 - ratio)),
    Math.round(b * ratio + 255 * (1 - ratio)),
  ]
}

function safe(value: string): string {
  return value
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/[–—]/g, '-')
    .replace(/[^\x20-\x7E\n]/g, '')
}

function slug(value: string): string {
  return safe(value).toLowerCase().trim().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '') || 'materi'
}

function escapeXml(value: string): string {
  return safe(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
}

function fitFontSize(text: string, maxChars: number, base: number, min: number): number {
  return text.length <= maxChars ? base : Math.max(min, Math.round(base * maxChars / text.length))
}

let headerTemplateCache: Promise<string | null> | null = null
const headerImageCache = new Map<string, string>()

function loadHeaderTemplate(): Promise<string | null> {
  if (headerTemplateCache) return headerTemplateCache
  headerTemplateCache = fetch('/assets/evenlyns/header-pdf.svg')
    .then((response) => response.ok ? response.text() : null)
    .catch(() => null)
  return headerTemplateCache
}

function svgToPng(svg: string): Promise<string | null> {
  return new Promise((resolve) => {
    const image = new Image()
    image.onload = () => {
      try {
        const canvas = document.createElement('canvas')
        canvas.width = HEADER_VIEWBOX_WIDTH * 2
        canvas.height = HEADER_VIEWBOX_HEIGHT * 2
        const context = canvas.getContext('2d')
        if (!context) return resolve(null)
        context.drawImage(image, 0, 0, canvas.width, canvas.height)
        resolve(canvas.toDataURL('image/png'))
      } catch {
        resolve(null)
      }
    }
    image.onerror = () => resolve(null)
    image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
  })
}

async function loadHeader(title: string, subtitle: string): Promise<string | null> {
  const template = await loadHeaderTemplate()
  if (!template) return null
  const date = new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })
  const key = `${title}|${subtitle}|${date}`
  const cached = headerImageCache.get(key)
  if (cached) return cached

  const titleSize = fitFontSize(title, 38, 30, 18)
  const svg = template
    .replace(
      '<text x="738" y="69" font-size="12" fill="#5b6475" text-anchor="end">29 Desember 2026</text>',
      `<text x="738" y="69" font-size="12" fill="#5b6475" text-anchor="end">${escapeXml(date)}</text>`,
    )
    .replace(
      '<text x="56" y="132" font-size="13" fill="#5b6475">Ringkasan Belajar</text>',
      `<text x="56" y="132" font-size="13" fill="#5b6475">${escapeXml(subtitle)}</text>`,
    )
    .replace(
      '<text x="56" y="166" font-size="30" font-weight="bold" fill="#06367B">Nama Modul di Sini</text>',
      `<text x="56" y="166" font-size="${titleSize}" font-weight="bold" fill="#06367B">${escapeXml(title)}</text>`,
    )

  const png = await svgToPng(svg)
  if (png) headerImageCache.set(key, png)
  return png
}

let logoCache: Promise<string | null> | null = null

function loadLogo(): Promise<string | null> {
  if (logoCache) return logoCache
  logoCache = (async () => {
  try {
    const response = await fetch('/icons/icon-192.png')
    if (!response.ok) return null
    const blob = await response.blob()
    return await new Promise<string>((resolve, reject) => {
      const reader = new FileReader()
      reader.onload = () => resolve(String(reader.result))
      reader.onerror = reject
      reader.readAsDataURL(blob)
    })
  } catch {
    return null
  }
  })()
  return logoCache
}

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}

class PdfDocument {
  doc: jsPDF
  y = 0
  accent: RGB
  soft: RGB
  private sectionCount = 0

  constructor(accent: string, title: string, subtitle: string, logo: string | null, header: string | null) {
    this.doc = new jsPDF({ unit: 'mm', format: 'a4' })
    this.accent = toRgb(accent)
    this.soft = soften(this.accent)

    if (header) {
      this.doc.addImage(header, 'PNG', 0, 0, WIDTH, HEADER_MM)
      this.y = HEADER_MM + 8
      return
    }

    const [r, g, b] = this.accent
    this.doc.setFillColor(r, g, b)
    this.doc.rect(0, 0, WIDTH, 88, 'F')
    if (logo) this.doc.addImage(logo, 'PNG', MARGIN, 12, 16, 16)
    this.doc.setFont('helvetica', 'bold')
    this.doc.setFontSize(26)
    this.doc.setTextColor(255, 255, 255)
    this.doc.text('EVENLYNS', logo ? MARGIN + 20 : MARGIN, logo ? 24 : 24)
    this.doc.setFontSize(19)
    this.doc.text(safe(title), MARGIN, 51)
    this.doc.setFont('helvetica', 'normal')
    this.doc.setFontSize(10)
    this.doc.text(safe(subtitle), MARGIN, 64)
    this.doc.text(new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }), MARGIN, 75)
    this.y = 104
  }

  private ensure(height: number) {
    if (this.y + height <= HEIGHT - 22) return
    this.doc.addPage()
    this.y = 24
    const [r, g, b] = this.accent
    this.doc.setFont('helvetica', 'bold')
    this.doc.setFontSize(8)
    this.doc.setTextColor(r, g, b)
    this.doc.text('EVENLYNS - RINGKASAN BELAJAR', MARGIN, 12)
    this.doc.setDrawColor(220, 220, 230)
    this.doc.line(MARGIN, 15, WIDTH - MARGIN, 15)
    this.y = 24
  }

  private lines(text: string, size: number, width = CONTENT): string[] {
    this.doc.setFont('helvetica', 'normal')
    this.doc.setFontSize(size)
    return this.doc.splitTextToSize(safe(text), width) as string[]
  }

  divider(gap = 5) {
    this.y += gap
    this.ensure(26)
    this.doc.setDrawColor(226, 233, 247)
    this.doc.line(MARGIN, this.y - 4, WIDTH - MARGIN, this.y - 4)
    this.y += 4
  }

  section(title: string) {
    if (this.sectionCount > 0) this.divider(8)
    this.sectionCount += 1
    this.ensure(16)
    const [sr, sg, sb] = this.soft
    const [r, g, b] = this.accent
    this.doc.setFillColor(sr, sg, sb)
    this.doc.roundedRect(MARGIN, this.y - 5, CONTENT, 10, 2, 2, 'F')
    this.doc.setFont('helvetica', 'bold')
    this.doc.setFontSize(11)
    this.doc.setTextColor(r, g, b)
    this.doc.text(safe(title), MARGIN + 4, this.y + 1)
    this.y += 15
  }

  heading(text: string, size = 12) {
    this.ensure(10)
    this.doc.setFont('helvetica', 'bold')
    this.doc.setFontSize(size)
    this.doc.setTextColor(38, 35, 58)
    this.doc.text(safe(text), MARGIN, this.y)
    this.y += size * 0.5 + 3
  }

  paragraph(text: string, size = 10, color: RGB = [70, 66, 88], bold = false) {
    const rows = this.lines(text, size)
    rows.forEach((row) => {
      this.ensure(size * 0.5 + 2)
      this.doc.setFont('helvetica', bold ? 'bold' : 'normal')
      this.doc.setFontSize(size)
      this.doc.setTextColor(...color)
      this.doc.text(row, MARGIN, this.y)
      this.y += size * 0.46 + 1.8
    })
    this.y += 2
  }

  bullet(text: string) {
    this.paragraph(`- ${text}`, 10, [70, 66, 88])
  }

  callout(label: string, text: string) {
    const rows = this.lines(`${label}: ${text}`, 10, CONTENT - 10)
    const height = rows.length * 6.2 + 8
    this.ensure(height + 3)
    const [sr, sg, sb] = this.soft
    const [r, g, b] = this.accent
    this.doc.setFillColor(sr, sg, sb)
    this.doc.roundedRect(MARGIN, this.y - 4, CONTENT, height, 3, 3, 'F')
    this.doc.setFillColor(r, g, b)
    this.doc.rect(MARGIN, this.y - 4, 1.4, height, 'F')
    rows.forEach((row) => {
      this.doc.setFont('helvetica', 'normal')
      this.doc.setFontSize(10)
      this.doc.setTextColor(52, 46, 76)
      this.doc.text(row, MARGIN + 6, this.y + 2)
      this.y += 6.2
    })
    this.y += 9
  }

  note(title: string, text: string, saved: boolean) {
    this.ensure(16)
    this.heading(`${title}${saved ? '  (tersimpan di koleksi)' : ''}`, 11)
    const rows = this.lines(text, 10, CONTENT - 10)
    this.callout('Catatan', rows.join(' '))
    this.y += 4
  }

  question(index: number, prompt: string, options: Array<{ id: string; label: string }>, correct: string, explanation: string) {
    this.ensure(24)
    this.heading(`${index}. ${prompt}`, 10.5)
    options.forEach((option) => this.paragraph(`   ${option.id.toUpperCase()}. ${option.label}`, 9.5, [80, 76, 96]))
    this.paragraph(`Kunci jawaban: ${correct.toUpperCase()}`, 9.5, [35, 140, 95], true)
    this.paragraph(`Pembahasan: ${explanation}`, 9.5, [70, 66, 88])
    this.y += 5
  }

  finish() {
    const pages = this.doc.getNumberOfPages()
    for (let page = 1; page <= pages; page += 1) {
      this.doc.setPage(page)
      this.doc.setFont('helvetica', 'normal')
      this.doc.setFontSize(8)
      this.doc.setTextColor(140, 140, 155)
      this.doc.text(`Evenlyns - halaman ${page} dari ${pages}`, MARGIN, HEIGHT - 10)
    }
    return this.doc
  }
}

async function buildPdf(options: StudyExportOptions, topics: Topic[], kinds: ExportKind[], title: string, subtitle: string): Promise<jsPDF> {
  const { lessonId, quizzes, notes, bookmarks, accent } = options
  const header = await loadHeader(title, subtitle)
  const pdf = new PdfDocument(accent, title, subtitle, header ? null : await loadLogo(), header)

  if (kinds.includes('material')) {
    pdf.section('Materi Pembelajaran')
    let drawn = 0
    topics.forEach((topic) => {
      const lessons = lessonId && topic.lessons.some((item) => item.id === lessonId)
        ? topic.lessons.filter((item) => item.id === lessonId)
        : topic.lessons
      if (!lessons.length) return
      if (drawn > 0) pdf.divider()
      drawn += 1
      pdf.heading(topic.title, 13)
      lessons.forEach((lesson) => {
        pdf.heading(lesson.title, 11)
        lesson.blocks.forEach((block) => {
          if (block.type === 'heading') pdf.heading(block.text, 10.5)
          else if (block.type === 'paragraph') pdf.paragraph(block.text)
          else if (block.type === 'list') (block.items ?? []).forEach((item) => pdf.bullet(item))
          else if (block.type === 'callout') pdf.callout('Tips belajar', block.text)
          else if (block.type === 'quote') pdf.paragraph(`"${block.text}"`, 10, [90, 86, 108])
          else if (block.type === 'summary') pdf.callout('Ringkasan', block.text)
        })
        pdf.y += 5
      })
    })
  }

  if (kinds.includes('quiz')) {
    pdf.section('Kuis dan Pembahasan')
    let drawn = 0
    topics.forEach((topic) => {
      const quiz = quizzes.find((item) => item.id === topic.quizId || item.topicTitle === topic.title)
      if (!quiz?.questions.length) return
      if (drawn > 0) pdf.divider()
      drawn += 1
      pdf.heading(topic.title, 13)
      quiz.questions.forEach((question, index) => pdf.question(index + 1, question.prompt, question.options, question.correctId, question.explanation))
    })
  }

  if (kinds.includes('notes')) {
    pdf.section('Catatan Pribadi')
    const ids = new Set(topics.flatMap((topic) => topic.lessons.map((lesson) => lesson.id)))
    const entries = Object.entries(notes).filter(([id, text]) => ids.has(id) && text.trim())
    if (!entries.length) pdf.paragraph('Belum ada catatan pada cakupan ini.', 10, [110, 106, 125])
    entries.forEach(([id, text]) => {
      const found = topics.map((topic) => ({ topic, lesson: topic.lessons.find((lesson) => lesson.id === id) })).find((item) => item.lesson)
      if (!found) return
      pdf.note(`${found.topic.title} - ${found.lesson!.title}`, text, bookmarks.includes(id))
    })
  }

  return pdf.finish()
}

export async function exportStudyPdf(options: StudyExportOptions): Promise<number> {
  const { scope, lessonId, kinds, topics } = options
  const selected = scope === 'all'
    ? topics
    : topics.filter((topic) => topic.lessons.some((lesson) => lesson.id === lessonId))
  const doc = await buildPdf(options, selected, kinds, 'Ringkasan Belajar', scope === 'lesson' ? 'Modul yang sedang dipelajari' : scope === 'topic' ? 'Topik terkait' : 'Seluruh topik')
  doc.save(`evenlyns-belajar-${new Date().toISOString().slice(0, 10)}.pdf`)
  return kinds.length
}

export async function exportStudyZip(options: StudyExportOptions): Promise<number> {
  const { kinds, topics, quizzes, notes } = options
  const zip = new JSZip()
  const root = zip.folder('evenlyns-belajar')!
  const date = new Date().toISOString().slice(0, 10)
  let count = 0

  if (kinds.includes('material')) {
    const folder = root.folder('materi')!
    for (const topic of topics) {
      if (!topic.lessons.length) continue
      const doc = await buildPdf(options, [topic], ['material'], topic.title, `Materi - ${topic.title}`)
      folder.file(`${slug(topic.title)}.pdf`, doc.output('arraybuffer'))
      count += 1
    }
  }

  if (kinds.includes('quiz')) {
    const folder = root.folder('kuis')!
    for (const topic of topics) {
      const quiz = quizzes.find((item) => item.id === topic.quizId || item.topicTitle === topic.title)
      if (!quiz?.questions.length) continue
      const doc = await buildPdf(options, [topic], ['quiz'], `Kuis ${topic.title}`, `Soal dan pembahasan - ${topic.title}`)
      folder.file(`${slug(topic.title)}.pdf`, doc.output('arraybuffer'))
      count += 1
    }
  }

  if (kinds.includes('notes')) {
    const entries = Object.entries(notes).filter(([id, text]) => topics.some((topic) => topic.lessons.some((lesson) => lesson.id === id)) && text.trim())
    if (entries.length) {
      const doc = await buildPdf(options, topics, ['notes'], 'Catatan Saya', 'Kumpulan catatan dari seluruh modul')
      root.folder('catatan')!.file('catatan-saya.pdf', doc.output('arraybuffer'))
      count += 1
    }
  }

  root.file(
    'PETUNJUK.txt',
    safe('Ekspor Evenlyns\n\nFolder materi berisi PDF materi per topik.\nFolder kuis berisi PDF soal dan pembahasan per topik.\nFolder catatan berisi PDF kumpulan catatan pribadimu.\n\nCatatan yang ditandai bookmark akan diberi keterangan tersimpan di koleksi.'),
  )

  const blob = await zip.generateAsync({ type: 'blob' })
  downloadBlob(blob, `evenlyns-belajar-${date}.zip`)
  return count
}
