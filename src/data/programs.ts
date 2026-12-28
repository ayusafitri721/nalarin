import type { ProgramSeed } from '@/types/registration'

/** Program bawaan mengikuti penawaran yang sudah tampil di landing page Evenlyns. */
export const defaultProgramSeed: ProgramSeed[] = [
  {
    id: 'program-bela-negara-upn',
    slug: 'bimbel-seleksi-mandiri-bela-negara-upn',
    name: 'Bimbel Seleksi Mandiri Bela Negara UPN',
    description: 'Persiapan Seleksi Mandiri Bela Negara untuk UPNVJ Jakarta, UPNVY Yogyakarta, dan UPNVT Jawa Timur. Materi digital, latihan soal, try out mingguan, kelas Zoom, konsultasi jurusan dan IPI, serta pendampingan pendaftaran.',
    price: 55000,
    duration: 'Sampai seleksi mandiri',
    benefits: [
      '50+ materi digital',
      'Latihan soal berbasis website',
      'Try out mingguan',
      'Kelas Zoom 3 kali seminggu',
      'Konsultasi jurusan dan IPI',
      'Pendampingan pendaftaran',
    ],
    quota: 100,
    status: 'ACTIVE',
  },
]
