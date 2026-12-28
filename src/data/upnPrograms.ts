// Daftar fakultas & program studi jenjang S1/D3/D4 dari situs resmi masing-masing kampus UPN
// (UPNVJ: upnvj.ac.id/id/akademik, UPNVY: upnyk.ac.id & pmb.upnyk.ac.id,
//  UPNVT: ppmb.upnjatim.ac.id/seleksi-mandiri), diperbarui untuk PMB 2026.

export type UpnFaculty = {
  name: string
  programs: string[]
}

export type UpnPathway = { value: string; label: string }

export type UpnCampus = {
  code: 'UPNVJ' | 'UPNVY' | 'UPNVT'
  name: string
  shortName: string
  faculties: UpnFaculty[]
  pathways: UpnPathway[]
}

export const otherPathwayOption: UpnPathway = { value: 'LAINNYA', label: 'Jalur mandiri lainnya' }

export const upnCampuses: UpnCampus[] = [
  {
    code: 'UPNVJ',
    name: 'Universitas Pembangunan Nasional "Veteran" Jakarta (UPNVJ)',
    shortName: 'UPNVJ',
    faculties: [
      {
        name: 'Fakultas Ekonomi dan Bisnis (FEB)',
        programs: [
          'D3 Perbankan dan Keuangan',
          'D3 Akuntansi',
          'S1 Manajemen',
          'S1 Akuntansi',
          'S1 Ekonomi Pembangunan',
          'S1 Ekonomi Syariah',
        ],
      },
      {
        name: 'Fakultas Kedokteran (FK)',
        programs: ['S1 Kedokteran', 'S1 Farmasi', 'S1 Biologi'],
      },
      {
        name: 'Fakultas Teknik (FT)',
        programs: [
          'S1 Teknik Mesin',
          'S1 Teknik Industri',
          'S1 Teknik Perkapalan',
          'S1 Teknik Elektro',
          'S1 Teknik Logistik',
        ],
      },
      {
        name: 'Fakultas Ilmu Sosial dan Ilmu Politik (FISIP)',
        programs: [
          'S1 Ilmu Komunikasi',
          'S1 Hubungan Internasional',
          'S1 Ilmu Politik',
          'S1 Sains Informasi',
          'S1 Kajian Film, Televisi, dan Media',
        ],
      },
      {
        name: 'Fakultas Ilmu Komputer (FIK)',
        programs: ['D3 Sistem Informasi', 'S1 Informatika', 'S1 Sistem Informasi', 'S1 Sains Data'],
      },
      {
        name: 'Fakultas Hukum (FH)',
        programs: ['S1 Hukum', 'S1 Hukum Bisnis'],
      },
      {
        name: 'Fakultas Ilmu Kesehatan (FIKES)',
        programs: [
          'D3 Keperawatan',
          'D3 Fisioterapi',
          'S1 Keperawatan',
          'S1 Kesehatan Masyarakat',
          'S1 Gizi',
          'S1 Fisioterapi',
        ],
      },
    ],
    pathways: [
      { value: 'SEMA_UPNVJ', label: 'SEMA UPNVJ - Jalur Akademik (UTBK + Literasi Bela Negara)' },
      { value: 'PRESTASI_UPNVJ', label: 'SEMA UPNVJ - Jalur Prestasi' },
    ],
  },
  {
    code: 'UPNVY',
    name: 'Universitas Pembangunan Nasional "Veteran" Yogyakarta (UPNVY)',
    shortName: 'UPNVY',
    faculties: [
      {
        name: 'Fakultas Teknologi Mineral dan Energi (FTME)',
        programs: [
          'S1 Teknik Geologi',
          'S1 Teknik Pertambangan',
          'S1 Teknik Perminyakan',
          'S1 Teknik Lingkungan',
          'S1 Teknik Geofisika',
          'S1 Teknik Geomatika',
          'S1 Teknik Metalurgi',
        ],
      },
      {
        name: 'Fakultas Teknik Industri (FTI)',
        programs: [
          'S1 Teknik Kimia',
          'D3 Teknik Kimia',
          'S1 Teknik Industri',
          'S1 Informatika',
          'S1 Sistem Informasi',
        ],
      },
      {
        name: 'Fakultas Pertanian (FP)',
        programs: ['S1 Ilmu Tanah', 'S1 Agroteknologi', 'S1 Agribisnis'],
      },
      {
        name: 'Fakultas Ekonomi dan Bisnis (FEB)',
        programs: ['S1 Manajemen', 'S1 Akuntansi', 'S1 Ekonomi Pembangunan'],
      },
      {
        name: 'Fakultas Ilmu Sosial dan Ilmu Politik (FISIP)',
        programs: [
          'S1 Ilmu Hubungan Internasional',
          'S1 Ilmu Administrasi Bisnis',
          'S1 Ilmu Komunikasi',
          'S1 Hubungan Masyarakat',
        ],
      },
    ],
    pathways: [
      { value: 'BN1_UPNVY', label: 'SM Kapasitas Bela Negara-1 (BN-1, CBT/PBT)' },
      { value: 'BN2_UPNVY', label: 'SM Kapasitas Bela Negara-2 (BN-2, UTBK/BN-1)' },
      { value: 'PRESTASI_WIMAYA', label: 'SM Prestasi Wimaya' },
    ],
  },
  {
    code: 'UPNVT',
    name: 'Universitas Pembangunan Nasional "Veteran" Jawa Timur (UPNVT)',
    shortName: 'UPNVT',
    faculties: [
      {
        name: 'Fakultas Ekonomi dan Bisnis (FEB)',
        programs: ['S1 Ekonomi Pembangunan', 'S1 Manajemen', 'S1 Akuntansi', 'S1 Kewirausahaan'],
      },
      {
        name: 'Fakultas Pertanian (FAPERTA)',
        programs: ['S1 Agribisnis', 'S1 Agroteknologi'],
      },
      {
        name: 'Fakultas Teknik dan Sains (FTS)',
        programs: [
          'S1 Teknik Kimia',
          'S1 Teknik Industri',
          'S1 Teknologi Pangan',
          'S1 Teknik Lingkungan',
          'S1 Teknik Sipil',
          'S1 Teknik Mesin',
          'S1 Fisika',
        ],
      },
      {
        name: 'Fakultas Ilmu Sosial, Budaya, dan Politik (FISIP)',
        programs: [
          'S1 Administrasi Publik',
          'S1 Administrasi Bisnis',
          'S1 Ilmu Komunikasi',
          'S1 Hubungan Internasional',
          'S1 Pariwisata',
          'S1 Linguistik Indonesia',
          'D4 Bahasa Inggris untuk Komunikasi Bisnis dan Profesional',
        ],
      },
      {
        name: 'Fakultas Arsitektur dan Desain (FAD)',
        programs: ['S1 Arsitektur', 'S1 Desain Komunikasi Visual', 'S1 Desain Interior'],
      },
      {
        name: 'Fakultas Hukum (FH)',
        programs: ['S1 Hukum'],
      },
      {
        name: 'Fakultas Ilmu Komputer (Fasilkom)',
        programs: ['S1 Informatika', 'S1 Sistem Informasi', 'S1 Sains Data', 'S1 Bisnis Digital'],
      },
      {
        name: 'Fakultas Kedokteran (FK)',
        programs: ['S1 Kedokteran'],
      },
    ],
    pathways: [
      { value: 'SM_CBT_UPNVT', label: 'SM-CBT (Computer Based Test)' },
      { value: 'SM_UTBK_UPNVT', label: 'SM-UTBK (Nilai UTBK, tanpa tes)' },
      { value: 'SM_UNGGUL_UPNVT', label: 'SM-Unggul (Seleksi Mandiri Rapor)' },
      { value: 'SM_PRESTASI_UPNVT', label: 'SM-Prestasi' },
    ],
  },
]

export const selectionPathwayByCampus: UpnPathway[] = upnCampuses.flatMap((campus) => campus.pathways)

export function findUpnCampus(universityName: string): UpnCampus | undefined {
  return upnCampuses.find((campus) => campus.name === universityName)
}
