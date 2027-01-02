import type { ProgramSeed } from '@/types/registration'

/** Program bawaan mengikuti penawaran yang sudah tampil di landing page Evenlyns. */
export const defaultProgramSeed: ProgramSeed[] = [
  {
    id: 'program-bela-negara-upn',
    slug: 'bimbel-seleksi-mandiri-bela-negara-upn',
    name: 'Bimbel Seleksi Mandiri Bela Negara UPN',
    description: 'Persiapan Seleksi Mandiri Bela Negara untuk UPNVJ Jakarta, UPNVY Yogyakarta, dan UPNVT Jawa Timur. Latihan soal harian, try out mingguan dengan soal asli tahun lalu, kelas Zoom 3 kali seminggu, konsultasi jurusan dan IPI lewat Zoom Meet pribadi, akses 150+ soal dan materi, serta strategi dari tutor pemilik skor 900+.',
    price: 55000,
    duration: 'Sampai seleksi mandiri',
    benefits: [
      'Latihan soal berbasis website setiap hari',
      'Try out mingguan berdasarkan soal asli tahun lalu',
      'Konsultasi jurusan dan IPI secara intensif lewat Zoom Meet pribadi',
      'Kelas Zoom 3 kali seminggu',
      'Akses soal dan materi 150+',
      'Strategi pengerjaan soal berbasis pengalaman tutor pemilik skor 900+',
    ],
    quota: 100,
    status: 'ACTIVE',
  },
]
