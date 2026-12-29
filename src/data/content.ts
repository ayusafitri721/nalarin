import type { Achievement, Game, LearningTrack, Quest, Quiz, Topic, Universe } from '@/types'
import { examQuiz, lessonContent, questionContent, P, C, L, S, type LessonSeed, type QuestionSeed } from './topicContent'

export const universes: Universe[] = [
  {
    id: 'u1', slug: 'upnvj', title: 'UPNVJ', accent: '#4E85FD', soft: '#EAF1FF',
    description: 'Persiapan Seleksi Mandiri UPN "Veteran" Jakarta — TPS, TWK, TIU, TKP, dan literasi Bahasa Indonesia & Inggris.',
    icon: 'GraduationCap', art: 'castle',
    subcategories: ['TPS Penalaran Umum', 'TWK Kebangsaan', 'TIU Intelegensia', 'TKP Karakteristik', 'Literasi Bahasa'],
    track: 'UPNVJ',
  },
  {
    id: 'u2', slug: 'upnvy', title: 'UPNVY', accent: '#5E94F0', soft: '#EAF1FD',
    description: 'Persiapan Seleksi Mandiri UPN "Veteran" Yogyakarta — TPS, TWK, TIU, TKP, dan literasi Bahasa Indonesia & Inggris.',
    icon: 'BookOpen', art: 'island',
    subcategories: ['TPS Penalaran Umum', 'TWK Kebangsaan', 'TIU Intelegensia', 'TKP Karakteristik', 'Literasi Bahasa'],
    track: 'UPNVY',
  },
  {
    id: 'u3', slug: 'upnvt', title: 'UPNVT', accent: '#3D72CE', soft: '#D6E4FC',
    description: 'Persiapan Seleksi Mandiri UPN "Veteran" Jawa Timur — TPS, TWK, TIU, TKP, dan literasi Bahasa Indonesia & Inggris.',
    icon: 'FlaskConical', art: 'brain',
    subcategories: ['TPS Penalaran Umum', 'TWK Kebangsaan', 'TIU Intelegensia', 'TKP Karakteristik', 'Literasi Bahasa'],
    track: 'UPNVT',
  },
]

interface TopicSeed {
  slug: string
  universeSlug: string
  title: string
  description: string
  difficulty: Topic['difficulty']
  duration: number
  objectives: string[]
  art: Universe['art']
  accent: string
  soft: string
  track: Topic['track']
  grade?: number
}

const topicSeeds: TopicSeed[] = [
  // UPNVJ topics
  {
    slug: 'upnvj-tps-penalaran', universeSlug: 'upnvj', title: 'TPS Penalaran Umum',
    description: 'Latihan Tes Potensi Skolastik: penalaran induktif, deduktif, dan kuantitatif untuk seleksi UPNVJ.',
    difficulty: 'Menengah', duration: 30, objectives: ['Menemukan prinsip dari rangkaian fakta', 'Menarik kesimpulan dari premis yang diberikan', 'Bernalar menggunakan hubungan angka sederhana'],
    art: 'arena', accent: '#4E85FD', soft: '#EAF1FF', track: 'UPNVJ',
  },
  {
    slug: 'upnvj-twk-kebangsaan', universeSlug: 'upnvj', title: 'TWK Kebangsaan',
    description: 'Tes Wawasan Kebangsaan: nasionalisme, integritas, bela negara, dan kewargaan untuk UPNVJ.',
    difficulty: 'Menengah', duration: 25, objectives: ['Menghayati nilai nasionalisme dan integritas', 'Memahami Pancasila, UUD 1945, NKRI', 'Menggunakan Bahasa Indonesia secara tepat'],
    art: 'vault', accent: '#4E85FD', soft: '#EAF1FF', track: 'UPNVJ',
  },
  {
    slug: 'upnvj-tiu-intelegensia', universeSlug: 'upnvj', title: 'TIU Intelegensia Umum',
    description: 'Tes Intelegensia Umum: kemampuan verbal, numerik, dan figural untuk seleksi UPNVJ.',
    difficulty: 'Menengah', duration: 35, objectives: ['Menyusun silogisme dan penalaran induktif', 'Menghitung deret angka dan perbandingan kuantitatif', 'Menganalisis pola dan penalaran matriks'],
    art: 'city', accent: '#4E85FD', soft: '#EAF1FF', track: 'UPNVJ',
  },
  {
    slug: 'upnvj-tkp-karakteristik', universeSlug: 'upnvj', title: 'TKP Karakteristik Pribadi',
    description: 'Tes Karakteristik Pribadi: profesionalisme, sosial budaya, dan etika kerja untuk UPNVJ.',
    difficulty: 'Menengah', duration: 30, objectives: ['Memilih respons situasi kerja yang profesional', 'Menghargai keragaman dan menjaga kolaborasi', 'Menggunakan teknologi secara etis'],
    art: 'studio', accent: '#4E85FD', soft: '#EAF1FF', track: 'UPNVJ',
  },
  // UPNVY topics
  {
    slug: 'upnvy-tps-penalaran', universeSlug: 'upnvy', title: 'TPS Penalaran Umum',
    description: 'Latihan Tes Potensi Skolastik: penalaran induktif, deduktif, dan kuantitatif untuk seleksi UPNVY.',
    difficulty: 'Menengah', duration: 30, objectives: ['Menemukan prinsip dari rangkaian fakta', 'Menarik kesimpulan dari premis yang diberikan', 'Bernalar menggunakan hubungan angka sederhana'],
    art: 'arena', accent: '#5E94F0', soft: '#EAF1FD', track: 'UPNVY',
  },
  {
    slug: 'upnvy-twk-kebangsaan', universeSlug: 'upnvy', title: 'TWK Kebangsaan',
    description: 'Tes Wawasan Kebangsaan: nasionalisme, integritas, bela negara, dan kewargaan untuk UPNVY.',
    difficulty: 'Menengah', duration: 25, objectives: ['Menghayati nilai nasionalisme dan integritas', 'Memahami Pancasila, UUD 1945, NKRI', 'Menggunakan Bahasa Indonesia secara tepat'],
    art: 'vault', accent: '#5E94F0', soft: '#EAF1FD', track: 'UPNVY',
  },
  {
    slug: 'upnvy-tiu-intelegensia', universeSlug: 'upnvy', title: 'TIU Intelegensia Umum',
    description: 'Tes Intelegensia Umum: kemampuan verbal, numerik, dan figural untuk seleksi UPNVY.',
    difficulty: 'Menengah', duration: 35, objectives: ['Menyusun silogisme dan penalaran induktif', 'Menghitung deret angka dan perbandingan kuantitatif', 'Menganalisis pola dan penalaran matriks'],
    art: 'city', accent: '#5E94F0', soft: '#EAF1FD', track: 'UPNVY',
  },
  {
    slug: 'upnvy-tkp-karakteristik', universeSlug: 'upnvy', title: 'TKP Karakteristik Pribadi',
    description: 'Tes Karakteristik Pribadi: profesionalisme, sosial budaya, dan etika kerja untuk UPNVY.',
    difficulty: 'Menengah', duration: 30, objectives: ['Memilih respons situasi kerja yang profesional', 'Menghargai keragaman dan menjaga kolaborasi', 'Menggunakan teknologi secara etis'],
    art: 'studio', accent: '#5E94F0', soft: '#EAF1FD', track: 'UPNVY',
  },
  // UPNVT topics
  {
    slug: 'upnvt-tps-penalaran', universeSlug: 'upnvt', title: 'TPS Penalaran Umum',
    description: 'Latihan Tes Potensi Skolastik: penalaran induktif, deduktif, dan kuantitatif untuk seleksi UPNVT.',
    difficulty: 'Menengah', duration: 30, objectives: ['Menemukan prinsip dari rangkaian fakta', 'Menarik kesimpulan dari premis yang diberikan', 'Bernalar menggunakan hubungan angka sederhana'],
    art: 'arena', accent: '#3D72CE', soft: '#D6E4FC', track: 'UPNVT',
  },
  {
    slug: 'upnvt-twk-kebangsaan', universeSlug: 'upnvt', title: 'TWK Kebangsaan',
    description: 'Tes Wawasan Kebangsaan: nasionalisme, integritas, bela negara, dan kewargaan untuk UPNVT.',
    difficulty: 'Menengah', duration: 25, objectives: ['Menghayati nilai nasionalisme dan integritas', 'Memahami Pancasila, UUD 1945, NKRI', 'Menggunakan Bahasa Indonesia secara tepat'],
    art: 'vault', accent: '#3D72CE', soft: '#D6E4FC', track: 'UPNVT',
  },
  {
    slug: 'upnvt-tiu-intelegensia', universeSlug: 'upnvt', title: 'TIU Intelegensia Umum',
    description: 'Tes Intelegensia Umum: kemampuan verbal, numerik, dan figural untuk seleksi UPNVT.',
    difficulty: 'Menengah', duration: 35, objectives: ['Menyusun silogisme dan penalaran induktif', 'Menghitung deret angka dan perbandingan kuantitatif', 'Menganalisis pola dan penalaran matriks'],
    art: 'city', accent: '#3D72CE', soft: '#D6E4FC', track: 'UPNVT',
  },
  {
    slug: 'upnvt-tkp-karakteristik', universeSlug: 'upnvt', title: 'TKP Karakteristik Pribadi',
    description: 'Tes Karakteristik Pribadi: profesionalisme, sosial budaya, dan etika kerja untuk UPNVT.',
    difficulty: 'Menengah', duration: 30, objectives: ['Memilih respons situasi kerja yang profesional', 'Menghargai keragaman dan menjaga kolaborasi', 'Menggunakan teknologi secara etis'],
    art: 'studio', accent: '#3D72CE', soft: '#D6E4FC', track: 'UPNVT',
  },
]

const question = (
  prompt: string,
  a: string,
  b: string,
  c: string,
  d: string,
  correct: 'a' | 'b' | 'c' | 'd',
  explanation: string,
): QuestionSeed => ({ prompt, options: [a, b, c, d], correct, explanation })

/** Konten fallback untuk topik UPN (sama materi, contoh disesuaikan kampus). */
function upnModuleContent(slug: string): { lessons: LessonSeed[]; questions: QuestionSeed[] } {
  const subject = slug.split('-')[1] ?? 'tps'
  if (subject === 'twk') {
    return {
      lessons: [
        {
          title: 'Pancasila sebagai Dasar Negara',
          duration: 8,
          blocks: [
            P('Pancasila adalah dasar negara dan ideologi bangsa Indonesia. Kelima sila menjadi pedoman dalam kehidupan bernegara dan berbangsa.'),
            L('Ketuhanan Yang Maha Esa', 'Kemanusiaan yang adil dan beradab', 'Persatuan Indonesia', 'Kerakyatan yang dipimpin hikmat kebijaksanaan', 'Keadilan sosial bagi seluruh rakyat Indonesia'),
            S('Kelima sila bukan lima hal terpisah, melainkan satu kebenaran yang terwujud dalam kehidupan bernegara.'),
          ],
        },
        {
          title: 'UUD 1945 dan Hukum Negara',
          duration: 8,
          blocks: [
            P('UUD 1945 adalah konstitusi Indonesia yang mengatur kekuasaan negara, hak warga negara, dan pembagian lembaga.'),
            L('Pasal dan ayat menjadi rujukan hukum', 'Pemisahan legislatif, eksekutif, dan yudikatif', 'Hak asasi manusia dilindungi negara', 'Perubahan UUD mengikuti prosedur yang ditetapkan'),
            C('Setiap kebijakan negara harus selaras dengan konstitusi dan hukum yang berlaku.'),
            S('UUD 1945 menjadi dasar hukum nasional; pelaksanaan pemerintahan harus berpihak pada kepentingan rakyat.'),
          ],
        },
        {
          title: 'Integritas, Bela Negara, dan Kewargaan',
          duration: 9,
          blocks: [
            P('Integritas berarti konsisten antara nilai, janji, dan tindakan. Bela negara dapat dimulai dari tanggung jawab sehari-hari sebagai warga negara.'),
            L('Menjaga kejujuran dalam memilih dan memutuskan', 'Ikut menjaga persatuan di tengah perbedaan', 'Memahami hak dan kewajiban warga negara', 'Menolak tindakan yang merusak kejujuran'),
            S('Warga negara yang integritas dan sadar hak-kewajibannya ikut menjaga kebersihan dan keamanan bumi pertiwi.'),
          ],
        },
      ],
      questions: [
        question('Sila pertama Pancasila adalah...', 'Ketuhanan Yang Maha Esa', 'Kemanusiaan yang adil', 'Persatuan Indonesia', 'Keadilan sosial', 'a', 'Sila pertama berbicara tentang Ketuhanan Yang Maha Esa.'),
        question('UUD 1945 berperan sebagai...', 'acuan sekolah', 'dasar hukum negara', 'buku tahfidz', 'alat pemilu', 'b', 'UUD 1945 merupakan konstitusi dan dasar hukum negara.'),
        question('Contoh tindakan integritas adalah...', 'mencuri uang kas', 'melaporkan temuan yang tidak menguntungkan diri', 'menyembunyikan kesalahan', 'menghindari tanggung jawab', 'b', 'Integritas berarti berani mengevaluasi dan melaporkan hal yang benar.'),
      ],
    }
  }
  if (subject === 'tiu') {
    return {
      lessons: [
        {
          title: 'Verbal: Sinonim, Antonim, dan Analogi',
          duration: 9,
          blocks: [
            P('Bagian verbal menguji kemampuan memahami kata. Sinonim adalah kata yang maknanya mirip, antonim kebalikannya, dan analogi membandingkan dua pasangan yang berhubungan.'),
            L('Sinonim: makna yang mirip', 'Antonim: makna yang berlawanan', 'Analogi: dua pasangan dengan relasi sama', 'Cari relasi lebih dulu sebelum memilih jawaban'),
            S('Hubungan antarkata adalah kunci; pilih pasangan yang relasinya sama dengan pasangan soal.'),
          ],
        },
        {
          title: 'Numerik: Deret dan Perbandingan',
          duration: 9,
          blocks: [
            P('Soal numerik meminta mengenali pola angka atau membandingkan besaran. Pola bisa berupa penjumlahan, pengurangan, perkalian, atau kombinasi keduanya.'),
            L('Cari selisih antar suku', 'Cek apakah polanya berulang atau naik', 'Gunakan perbandingan untuk menilai besaran', 'Hitung ulang langkah yang meragukan'),
            S('Untuk deret, uji beberapa kemungkinan pola sebelum memilih jawaban yang paling konsisten.'),
          ],
        },
        {
          title: 'Figural: Pola dan Matriks',
          duration: 9,
          blocks: [
            P('Soal figural meminta menelusuri perubahan gambar atau pola. Meskipun disajikan dalam gambar, logikanya sama: tentukan aturan perpindahan lalu terapkan.'),
            L('Perhatikan arah dan posisi setiap elemen', 'Cari bentuk yang tetap dan yang berubah', 'Coba terapkan aturan pada baris kedua', 'Pilih jawaban yang memenuhi semua pola'),
            S('Pada matriks, setiap baris atau kolom biasanya mengikuti aturan yang sama; cek selisih dan posisi.'),
          ],
        },
      ],
      questions: [
        question('Kata yang berlawanan dengan "berkilau" adalah...', 'cerah', 'redup', 'sangat', 'berseri', 'b', 'Berkilau berarti bercahaya; redup adalah lawannya.'),
        question('Deret: 2, 4, 8, 16, ... angka berikutnya adalah...', '20', '24', '32', '64', 'c', 'Setiap suku dikali dua: 16 × 2 = 32.'),
        question('Hubungan "kuda : kaki" mirip dengan...', 'mobil : roda', 'buah : kulit', 'langit : awan', 'rumah : pintu', 'a', 'Keduanya berpasangan sebagai benda dan bagian penopangnya.'),
      ],
    }
  }
  if (subject === 'tkp') {
    return {
      lessons: [
        {
          title: 'Situasi Kerja yang Profesional',
          duration: 8,
          blocks: [
            P('Tes karakteristik menguji cara kamu memutuskan dalam situasi kerja. Jawaban terbaik biasanya yang profesional, etis, dan tetap berpihak pada tujuan bersama.'),
            L('Fokus pada masalah, bukan menyalahkan orang', 'Pilih tindakan yang bisa dipertanggungjawabkan', 'Komunikasi dengan jelas dan sopan', 'Selesaikan sesuai tenggat yang realistis'),
            S('Tindakan profesional adalah tindakan yang tepat secara etika dan efektif, bukan sekadar cepat.'),
          ],
        },
        {
          title: 'Sosial Budaya dan Kolaborasi Tim',
          duration: 8,
          blocks: [
            P('Kerja dalam tim menuntut pemahaman perbedaan dan kemampuan bernegosiasi. Menghargai perbedaan membuat tim lebih kuat, bukan lebih rawan.'),
            L('Dengarkan pendapat sebelum memutuskan', 'Bagikan tugas sesuai kelebihan', 'Jaga komunikasi terbuka', 'Selesaikan konflik dengan data dan rasa hormat'),
            S('Kolaborasi baik muncul ketika setiap anggota merasa didengar dan tanggung jawabnya jelas.'),
          ],
        },
        {
          title: 'Etika, Teknologi, dan Tanggung Jawab',
          duration: 9,
          blocks: [
            P('Teknologi membantu kerja, tetapi penggunaannya tetap tunduk pada etika dan tanggung jawab. Data pribadi, akurasi informasi, dan kejujuran laporan penting.'),
            L('Konfirmasi informasi sebelum menyebarkannya', 'Jaga kerahasiaan data orang lain', 'Jangan menyembunyikan kesalahan', 'Tetapkan batas waktu penyelesaian'),
            C('Memakai kecerdasan buatan untuk membantu, bukan menggantikan tanggung jawab manusia.'),
            S('Etika kerja dan teknologi sejalan bila setiap tindakan tetap dapat dipertanggungjawabkan.'),
          ],
        },
      ],
      questions: [
        question('Kesalahan data ditemukan sebelum laporan dikirim. Tindakan paling profesional adalah...', 'menyembunyikan kesalahan', 'mengoreksi dan melaporkan dengan jujur', 'mengirim apa adanya', 'menugaskan orang lain', 'b', 'Jujur dan cepat mengoreksi menunjukkan integritas.'),
        question('Teman tim mengusung rencana yang merugikan orang lain. Respons terbaik adalah...', 'mengikuti tanpa bicara', 'menunjukkan kekhawatiran dan mencari alternatif', 'menghindari proyek', 'menyebarkan komentar di grup', 'b', 'Kritik yang sopan dan solutis melindungi kepentingan bersama.'),
        question('Penggunaan data pribadi yang paling tepat adalah...', 'dibagikan sebanyak mungkin', 'hanya untuk keperluan yang sah dan diizinkan', 'diunggah ke media sosial', 'dibeli oleh siapa saja', 'b', 'Data pribadi harus dilindungi dan dipakai sesuai tujuan.'),
      ],
    }
  }
  return {
    lessons: [
      {
        title: 'Logika dan Kesimpulan',
        duration: 8,
        blocks: [
          P('Penalaran adalah proses menarik kesimpulan dari informasi yang diberikan. Dua cara berpikir yang sering muncul dalam soal TPS adalah penalaran induktif dan deduktif.'),
          L('Induktif: dari banyak contoh ke pola umum', 'Deduktif: dari premis umum ke kesimpulan khusus', 'Kesimpulan harus konsisten dengan semua data', 'Waspadai kata kunci: semua, beberapa, tidak pernah'),
          C('Jika salah satu premis tidak benar, kesimpulan yang ditarik juga bisa salah. Cek ulang data sebelum menyimpulkan.'),
          S('Induktif menutup kesimpulan dari contoh, sedangkan deduktif membuka kesimpulan dari premis. Kesimpulan yang kuat harus didukung seluruh data.'),
        ],
      },
      {
        title: 'Pola Angka dan Rasio',
        duration: 8,
        blocks: [
          P('Soal kuantitatif sering meminta menemukan pola atau membandingkan dua besaran. Rasio menunjukkan perbandingan nilai, sedangkan proporsi memastikan perbandingan tersebut tetap.'),
          L('Pola: cari selisih atau penggandaan antar suku', 'Rasio a:b berarti a untuk setiap b', 'Sederhanakan rasio sebelum menghitung', 'Perhatikan satuan agar tidak tertukar'),
          S('Temukan pola dengan menguji selisih atau perkalian, lalu pakai pola itu untuk melengkapi deret atau menyelesaikan soal rasio.'),
        ],
      },
      {
        title: 'Persentase, Rata-rata, dan Kecepatan',
        duration: 9,
        blocks: [
          P('Persentase adalah bagian dari nilai per seratus. Rata-rata adalah jumlah semua nilai dibagi banyak nilai. Kecepatan menghubungkan jarak dan waktu.'),
          L('Persentase = bagian / seluruh × 100%', 'Rata-rata = jumlah nilai / banyak nilai', 'Kecepatan = jarak / waktu', 'Cek hasil dengan perkiraan sederhana'),
          C('Kenaikan 20% lalu penurunan 20% tidak selalu kembali ke angka awal karena basis perhitungannya berbeda.'),
          S('Kuantitatif lebih cepat bila rumus diingat dan angka disederhanakan dulu sebelum dihitung.'),
        ],
      },
    ],
    questions: [
      question('Penalaran induktif menarik kesimpulan...', 'dari satu premis umum ke contoh khas', 'dari banyak contoh ke pola umum', 'tanpa menggunakan data', 'hanya dari perasaan', 'b', 'Induktif berpindah dari banyak contoh ke pola umum.'),
      question('Rasio 3:5 berarti...', 'untuk setiap 3 bagian A ada 5 bagian B', 'jumlah A dan B sama', 'A selalu lebih besar dari B', 'B adalah 3 bagian dari A', 'a', 'Rasio 3:5 menyatakan perbandingan 3 bagian terhadap 5 bagian.'),
      question('Rata-rata dari 40, 50, 60, dan 70 adalah...', '50', '55', '60', '65', 'b', 'Jumlah 220 dibagi 4 menghasilkan 55.'),
    ],
  }
}

export const interestTrack: Record<string, LearningTrack> = {
  upnvj: 'UPNVJ',
  upnvy: 'UPNVY',
  upnvt: 'UPNVT',
}

export const topics: Topic[] = topicSeeds.map((seed, index) => {
  const fallback = upnModuleContent(seed.slug)
  return {
    ...seed,
    id: `t${index + 1}`,
    quizId: `q${index + 1}`,
    lessons: (lessonContent[seed.slug] ?? fallback.lessons).map((lesson, lessonIndex) => ({ ...lesson, id: `${seed.slug}-l${lessonIndex + 1}` })),
  }
})

export const quizzes: Quiz[] = topics.map((topic) => {
  const questions = questionContent[topic.slug] ?? upnModuleContent(topic.slug).questions
  return examQuiz(topic.quizId, topic.title, questions)
})

export const games: Game[] = [
  { slug: 'brain-rush', title: 'Brain Rush', description: 'Jawab pertanyaan cepat, kejar skor tertinggi!', category: 'Brain', difficulty: 'Pemula', accent: '#2E60B8', xp: 20 },
  { slug: 'logic-escape', title: 'Logic Escape', description: 'Pecahkan teka-teki untuk keluar dari ruangan.', category: 'Puzzle', difficulty: 'Menengah', accent: '#3D72CE', xp: 30 },
  { slug: 'word-quest', title: 'Word Quest', description: 'Susun kata dan perluas kosakatamu.', category: 'Word', difficulty: 'Pemula', accent: '#4EA8FD', xp: 15 },
  { slug: 'mystery-case', title: 'Mystery Case', description: 'Kumpulkan petunjuk dan selesaikan kasusnya.', category: 'Story', difficulty: 'Lanjut', accent: '#153382', xp: 40 },
  { slug: 'memory-grid', title: 'Memory Grid', description: 'Ingat posisi objek sebelum hilang.', category: 'Memory', difficulty: 'Menengah', accent: '#4E85FD', xp: 20 },
  { slug: 'fact-or-fiction', title: 'Fact or Fiction', description: 'Bedakan fakta dari klaim yang menyesatkan.', category: 'Fact', difficulty: 'Menengah', accent: '#5E94F0', xp: 25 },
  { slug: 'decision-room', title: 'Decision Room', description: 'Pilih solusi terbaik dari situasi nyata.', category: 'Decision', difficulty: 'Lanjut', accent: '#72A2F5', xp: 35 },
]

export const quests: Quest[] = [
  { id: 'qd1', title: 'Selesaikan 1 pelajaran', description: 'Buka materi apa pun dan selesaikan satu lesson.', category: 'Harian', reward: 50, target: 1 },
  { id: 'qd2', title: 'Selesaikan 5 kuis', description: 'Uji pemahamanmu lewat kuis apa pun.', category: 'Harian', reward: 30, target: 5 },
  { id: 'qd3', title: 'Jelajahi 2 universe', description: 'Kunjungi dua dunia pengetahuan berbeda.', category: 'Harian', reward: 25, target: 2 },
  { id: 'qw1', title: 'Belajar 3 hari berturut-turut', description: 'Jaga konsistensi dengan aktivitas belajar harian.', category: 'Mingguan', reward: 100, target: 3, deadline: 'Minggu ini' },
  { id: 'qw2', title: 'Mainkan 2 mini game', description: 'Belajar sambil bermain di Games Center.', category: 'Mingguan', reward: 60, target: 2, deadline: 'Minggu ini' },
  { id: 'qr1', title: 'Tanya satu hal baru', description: 'Tulis satu pertanyaan yang muncul saat belajar.', category: 'Dunia Nyata', reward: 40, target: 1 },
]

export const achievements: Achievement[] = [
  { id: 'a1', name: 'First Explorer', description: 'Selesaikan pelajaran pertama', color: '#2E60B8' },
  { id: 'a2', name: 'Knowledge Seeker', description: 'Selesaikan 5 kuis', color: '#3D72CE' },
  { id: 'a3', name: 'Consistency Master', description: 'Capai streak 7 hari', color: '#4EA8FD' },
  { id: 'a4', name: 'Logic Expert', description: 'Selesaikan 10 kuis', color: '#3D72CE' },
  { id: 'a5', name: 'Social Learner', description: 'Selesaikan tantangan bersama teman', color: '#5E94F0' },
  { id: 'a6', name: 'Curiosity Champion', description: 'Simpan 5 Catatan', color: '#153382' },
]

export const companions = [
  { id: 'nori', name: 'Mochi', description: 'Sahabat penasaran yang selalu siap menemukan hal baru.', color: '#4E85FD' },
  { id: 'kiko', name: 'Fumi', description: 'Pemberani dan suka tantangan logika.', color: '#4EA8FD' },
  { id: 'mimo', name: 'Pipi', description: 'Tenang, teliti, dan gemar membaca.', color: '#91B9FD' },
  { id: 'lumi', name: 'Koma', description: 'Ceria dan hangat, cocok menemani belajar santai.', color: '#4EA8FD' },
]

export const companionAssets: Record<string, string> = {
  nori: '/assets/evenlyns/avatar-default.svg',
  kiko: '/assets/evenlyns/companion-kiko.svg',
  mimo: '/assets/evenlyns/companion-mimo.svg',
  lumi: '/assets/evenlyns/companion-lumi.svg',
}

export const accentPresets = [
  { name: 'Evenlyns Blue', value: '#4E85FD', soft: '#EAF1FF' },
  { name: 'Ocean Blue', value: '#2C6BD6', soft: '#D4E3FC' },
  { name: 'Sky Blue', value: '#4EA8FD', soft: '#ECF6FF' },
  { name: 'Periwinkle', value: '#5E94F0', soft: '#EAF1FD' },
  { name: 'Deep Blue', value: '#2E60B8', soft: '#D6E4FC' },
  { name: 'Midnight Navy', value: '#153382', soft: '#CEDEFB' },
]

export const getTopic = (slug: string) => topics.find((t) => t.slug === slug)
export const getQuiz = (id: string) => quizzes.find((q) => q.id === id) ?? quizzes[0]
export const getUniverse = (slug: string) => universes.find((u) => u.slug === slug)
