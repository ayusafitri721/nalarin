import ExcelJS from 'exceljs'
import type { Quiz, Topic } from '@/types'

const HEADERS = [
  { key: 'jalur', header: 'Jalur Belajar', width: 16 },
  { key: 'topik', header: 'Topik', width: 26 },
  { key: 'slug', header: 'Slug Topik', width: 26 },
  { key: 'id_soal', header: 'ID Soal', width: 20 },
  { key: 'pertanyaan', header: 'Pertanyaan', width: 42 },
  { key: 'opsi_a', header: 'Pilihan A', width: 26 },
  { key: 'opsi_b', header: 'Pilihan B', width: 26 },
  { key: 'opsi_c', header: 'Pilihan C', width: 26 },
  { key: 'opsi_d', header: 'Pilihan D', width: 26 },
  { key: 'kunci', header: 'Kunci Jawaban', width: 16 },
  { key: 'pembahasan', header: 'Pembahasan', width: 42 },
] as const

type RowKey = (typeof HEADERS)[number]['key']
type QuestionRow = Record<RowKey, string>

const ACCENT = 'FF7563E8'
const ACCENT_SOFT = 'FFEEEBFF'
const INK = 'FF25233A'
const MUTED = 'FF858398'
const LINE = 'FFEAE8F2'
const BG = 'FFF8F7FC'

const descriptions: Array<[string, string]> = [
  ['Jalur Belajar', 'TK, SD, SMP, SMA, SNBT, SKD, TKA, atau Teknologi.'],
  ['Topik', 'Nama topik tempat soal ini berada.'],
  ['Slug Topik', 'Identitas unik topik dalam bentuk slug.'],
  ['ID Soal', 'Kode unik tiap pertanyaan, misalnya qq123abc.'],
  ['Pertanyaan', 'Teks pertanyaan yang akan ditampilkan ke peserta.'],
  ['Pilihan A', 'Teks jawaban A.'],
  ['Pilihan B', 'Teks jawaban B.'],
  ['Pilihan C', 'Teks jawaban C.'],
  ['Pilihan D', 'Teks jawaban D.'],
  ['Kunci Jawaban', 'Isi hanya A, B, C, atau D sesuai jawaban benar.'],
  ['Pembahasan', 'Penjelasan singkat mengapa jawaban tersebut benar.'],
]

function styleHeader(worksheet: ExcelJS.Worksheet) {
  const row = worksheet.getRow(1)
  row.height = 30
  row.eachCell((cell) => {
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: ACCENT } }
    cell.font = { name: 'Plus Jakarta Sans', size: 11, bold: true, color: { argb: 'FFFFFFFF' } }
    cell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true }
    cell.border = {
      top: { style: 'thin', color: { argb: ACCENT } },
      bottom: { style: 'thin', color: { argb: ACCENT } },
      left: { style: 'thin', color: { argb: 'FFFFFFFF' } },
      right: { style: 'thin', color: { argb: 'FFFFFFFF' } },
    }
  })
  HEADERS.forEach((item, index) => { worksheet.getColumn(index + 1).width = item.width })
  worksheet.views = [{ state: 'frozen', ySplit: 1 }]
  worksheet.autoFilter = {
    from: { row: 1, column: 1 },
    to: { row: 1, column: HEADERS.length },
  }
}

function styleBodyRow(row: ExcelJS.Row, index: number) {
  row.height = 40
  row.eachCell((cell) => {
    cell.font = { name: 'Inter', size: 10, color: { argb: INK } }
    cell.alignment = { vertical: 'top', wrapText: true }
    cell.border = { bottom: { style: 'hair', color: { argb: LINE } } }
    if (index % 2 === 1) cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: BG } }
  })
}

async function downloadWorkbook(workbook: ExcelJS.Workbook, filename: string) {
  const buffer = await workbook.xlsx.writeBuffer()
  const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export function buildQuestionRows(topics: Topic[], quizzes: Quiz[]): QuestionRow[] {
  const rows: QuestionRow[] = []
  for (const quiz of quizzes) {
    const topic = topics.find((item) => item.quizId === quiz.id || item.title === quiz.topicTitle)
    for (const question of quiz.questions) {
      const option = (id: string) => question.options.find((item) => item.id === id)?.label ?? ''
      rows.push({
        jalur: topic?.track.toUpperCase() ?? '',
        topik: topic?.title ?? quiz.topicTitle,
        slug: topic?.slug ?? '',
        id_soal: question.id,
        pertanyaan: question.prompt,
        opsi_a: option('a'),
        opsi_b: option('b'),
        opsi_c: option('c'),
        opsi_d: option('d'),
        kunci: question.correctId.toUpperCase(),
        pembahasan: question.explanation,
      })
    }
  }
  return rows
}

export async function exportQuestionsToXlsx(topics: Topic[], quizzes: Quiz[]): Promise<number> {
  const rows = buildQuestionRows(topics, quizzes)
  const workbook = new ExcelJS.Workbook()
  workbook.creator = 'Evenlyns Admin'
  workbook.created = new Date()

  const worksheet = workbook.addWorksheet('Soal Evenlyns', {
    properties: { tabColor: { argb: ACCENT } },
    views: [{ state: 'frozen', ySplit: 1 }],
  })
  worksheet.addRow(HEADERS.map((item) => item.header))
  styleHeader(worksheet)

  rows.forEach((row, index) => {
    const sheetRow = worksheet.addRow(HEADERS.map((item) => row[item.key]))
    styleBodyRow(sheetRow, index)
  })

  await downloadWorkbook(workbook, `evenlyns-soal-${new Date().toISOString().slice(0, 10)}.xlsx`)
  return rows.length
}

export async function downloadQuestionTemplate(): Promise<void> {
  const workbook = new ExcelJS.Workbook()
  workbook.creator = 'Evenlyns Admin'
  workbook.created = new Date()

  const worksheet = workbook.addWorksheet('Template Soal', {
    properties: { tabColor: { argb: ACCENT } },
  })
  worksheet.addRow(HEADERS.map((item) => item.header))
  styleHeader(worksheet)
  for (let row = 2; row <= 200; row += 1) {
    worksheet.getCell(`J${row}`).dataValidation = {
      type: 'list',
      allowBlank: true,
      formulae: ['"A,B,C,D"'],
      showErrorMessage: true,
      errorTitle: 'Kunci Jawaban',
      error: 'Isi hanya A, B, C, atau D.',
      showInputMessage: true,
      promptTitle: 'Kunci Jawaban',
      prompt: 'Pilih A, B, C, atau D.',
    }
  }

  const sample = worksheet.addRow([
    'SNBT',
    'Penalaran Umum',
    'snbt-penalaran-umum',
    'contoh-q1',
    'Contoh pertanyaan: apa ibukota Indonesia?',
    'Jakarta',
    'Bandung',
    'Surabaya',
    'Medan',
    'A',
    'Jakarta adalah ibukota Indonesia.',
  ])
  sample.height = 40
  sample.eachCell((cell) => {
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: ACCENT_SOFT } }
    cell.font = { name: 'Inter', size: 10, italic: true, color: { argb: MUTED } }
    cell.alignment = { vertical: 'top', wrapText: true }
    cell.border = { bottom: { style: 'hair', color: { argb: LINE } } }
  })

  const guide = workbook.addWorksheet('Petunjuk', {
    properties: { tabColor: { argb: ACCENT_SOFT } },
  })
  guide.columns = [{ width: 22 }, { width: 70 }]
  guide.getCell('A1').value = 'Kolom'
  guide.getCell('B1').value = 'Keterangan'
  guide.getRow(1).height = 30
  guide.getRow(1).eachCell((cell) => {
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: ACCENT } }
    cell.font = { name: 'Plus Jakarta Sans', size: 11, bold: true, color: { argb: 'FFFFFFFF' } }
    cell.alignment = { vertical: 'middle', horizontal: 'center' }
  })
  descriptions.forEach(([column, description], index) => {
    const row = guide.addRow([column, description])
    row.height = 26
    row.eachCell((cell, cellNumber) => {
      cell.font = { name: 'Inter', size: 10, color: { argb: cellNumber === 1 ? INK : MUTED }, bold: cellNumber === 1 }
      cell.alignment = { vertical: 'middle', wrapText: true }
      cell.border = { bottom: { style: 'hair', color: { argb: LINE } } }
      if (index % 2 === 1) cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: BG } }
    })
  })
  const note = guide.addRow(['Catatan', 'Baris contoh pada sheet Template Soal hanya sebagai panduan. Hapus atau timpa dengan soalmu sendiri.'])
  note.height = 40
  note.getCell(2).font = { name: 'Inter', size: 10, color: { argb: MUTED } }
  note.getCell(2).alignment = { vertical: 'top', wrapText: true }

  await downloadWorkbook(workbook, 'template-soal-evenlyns.xlsx')
}

export interface ImportedQuestion {
  jalur: string
  topik: string
  slug: string
  id: string
  pertanyaan: string
  options: Array<{ id: string; label: string }>
  kunci: string
  pembahasan: string
}

function textOf(value: unknown): string {
  if (value === null || value === undefined) return ''
  if (typeof value === 'string') return value.trim()
  if (typeof value === 'number' || typeof value === 'boolean') return String(value)
  if (value instanceof Date) return value.toISOString()
  if (Array.isArray(value)) return value.map(textOf).join('')
  if (typeof value === 'object') {
    const record = value as Record<string, unknown>
    if ('text' in record) return String(record.text ?? '').trim()
    if ('result' in record) return String(record.result ?? '').trim()
  }
  return ''
}

export async function parseQuestionTemplate(file: File): Promise<{ rows: ImportedQuestion[]; skipped: number }> {
  const workbook = new ExcelJS.Workbook()
  await workbook.xlsx.load(await file.arrayBuffer())
  const sheet = workbook.getWorksheet('Template Soal') ?? workbook.worksheets[0]
  if (!sheet) return { rows: [], skipped: 0 }

  const positions = {} as Record<RowKey, number>
  for (let column = 1; column <= sheet.getRow(1).cellCount; column += 1) {
    const label = textOf(sheet.getRow(1).getCell(column).value).toLowerCase()
    const match = HEADERS.find((item) => item.header.toLowerCase() === label)
    if (match) positions[match.key] = column
  }
  HEADERS.forEach((item, index) => { if (!positions[item.key]) positions[item.key] = index + 1 })

  const rows: ImportedQuestion[] = []
  let skipped = 0
  sheet.eachRow((row, rowNumber) => {
    if (rowNumber === 1) return
    const get = (key: RowKey) => textOf(row.getCell(positions[key]).value)
    const pertanyaan = get('pertanyaan')
    const kunci = get('kunci').toUpperCase()
    const id = get('id_soal')
    if (!pertanyaan || id === 'contoh-q1' || !['A', 'B', 'C', 'D'].includes(kunci)) {
      skipped += 1
      return
    }
    const options = (['a', 'b', 'c', 'd'] as const).map((letter) => ({
      id: letter,
      label: get(`opsi_${letter}` as RowKey),
    }))
    if (options.filter((option) => option.label).length < 2) {
      skipped += 1
      return
    }
    rows.push({
      jalur: get('jalur'),
      topik: get('topik'),
      slug: get('slug'),
      id,
      pertanyaan,
      options,
      kunci,
      pembahasan: get('pembahasan'),
    })
  })

  return { rows, skipped }
}
