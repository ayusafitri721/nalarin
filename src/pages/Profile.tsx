import { useEffect, useRef, useState, type ChangeEvent } from 'react'
import { Link } from 'react-router-dom'
import { Medal, BookOpen, Brain, Compass, Flame, ImageSquare, Lightbulb, Pencil, Gear, CompassRose, MapTrifold, Trash, Users, Lightning } from '@phosphor-icons/react'
import { Check } from '@/components/CheckIcon'
import { ProfileBanner } from '@/components/ProfileBanner'
import { Toggle } from '@/components/Toggle'
import { Avatar, StatCard } from '@/components/ui'
import { achievements, companionAssets } from '@/data/content'
import { useTopics } from '@/store/useContentStore'
import { cn, formatNumber } from '@/lib/utils'
import { DEFAULT_AVATAR, fileToAvatarDataUrl, normalizeAvatar } from '@/lib/avatarImage'
import { useAppStore } from '@/store/useAppStore'

export default function Profile() {
  const topics = useTopics()
  const user = useAppStore((s) => s.user)
  const updateProfile = useAppStore((s) => s.updateProfile)
  const completed = useAppStore((s) => s.completedLessons)
  const quizResults = useAppStore((s) => s.quizResults)
  const notes = useAppStore((s) => s.notes)
  const showToast = useAppStore((s) => s.showToast)
  const [editing, setEditing] = useState(false)
  const [name, setName] = useState(user?.name ?? '')
  const [bio, setBio] = useState(user?.bio ?? '')
  const [avatar, setAvatar] = useState(normalizeAvatar(user?.avatar))
  const fileRef = useRef<HTMLInputElement>(null)
  const [publicStats, setPublicStats] = useState(true)
  const [publicAchievements, setPublicAchievements] = useState(true)

  useEffect(() => { setAvatar(normalizeAvatar(user?.avatar)) }, [user?.avatar])

  const handleAvatarFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    try {
      setAvatar(await fileToAvatarDataUrl(file))
      showToast('Avatar siap disimpan', 'success')
    } catch (error) {
      showToast(error instanceof Error ? error.message : 'Gagal memproses gambar', 'error')
    }
  }

  const unlockedAchievements: Record<string, boolean> = {
    a1: completed.length >= 1,
    a2: quizResults.length >= 5,
    a3: (user?.streak ?? 0) >= 7,
    a4: quizResults.length >= 10,
    a5: false,
    a6: Object.keys(notes).length >= 5,
  }
  const achievementIcons: Record<string, typeof Medal> = {
    a1: Compass, a2: BookOpen, a3: Flame, a4: Brain, a5: Users, a6: Lightbulb,
  }
  const topicsExplored = topics.filter((topic) => topic.lessons.some((lesson) => completed.includes(lesson.id))).length

  const save = () => {
    updateProfile({ name: name.trim() || 'Learner', bio, avatar: normalizeAvatar(avatar) })
    setEditing(false)
    showToast('Profil berhasil diperbarui', 'success')
  }

  return (
    <div className="space-y-6">
      <section className="card overflow-hidden !p-0">
        <ProfileBanner>
          <div className="flex items-center gap-3">
            <div className="rounded-full border-4 border-white/40"><Avatar name={user?.name ?? 'Learner'} color={user?.avatar} size={68} /></div>
            <div>
              <h1 className="font-display text-xl font-extrabold text-white sm:text-2xl">{user?.name ?? 'Learner'}</h1>
              <p className="text-sm text-white/75">@{user?.username ?? 'learner'}</p>
              <span className="pill mt-1 !bg-white/15 !py-1 !text-[11px] !text-white"><CompassRose size={12} /> Evenlyns Explorer</span>
            </div>
          </div>
          <div className="flex shrink-0 gap-2">
            <button onClick={() => setEditing(!editing)} className="btn !border-white/40 !bg-white/10 !py-2 !text-xs !text-white hover:!bg-white/20"><Pencil size={14} /> Edit Profil</button>
            <Link to="/app/settings" className="btn !border-white/40 !bg-white/10 !py-2 !text-xs !text-white hover:!bg-white/20"><Gear size={14} /> Pengaturan</Link>
          </div>
        </ProfileBanner>
        <div className="relative px-5 pb-5 md:px-7">
          <p className="mt-5 max-w-xl text-sm text-muted">{user?.bio || 'Sedang membangun kebiasaan belajar yang konsisten, satu langkah kecil setiap hari.'}</p>

          {editing && (
            <div className="mt-5 grid gap-4 rounded-2xl bg-bg p-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="label">Foto profil</label>
                <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={(event) => void handleAvatarFile(event)} aria-label="Pilih foto profil" />
                <div className="flex flex-wrap items-center gap-3">
                  <Avatar name={name || 'Learner'} color={avatar} size={56} />
                  <button type="button" onClick={() => fileRef.current?.click()} className="btn btn-outline !py-2 !text-xs"><ImageSquare size={14} /> Pilih gambar</button>
                  {avatar.startsWith('data:image/') && (
                    <button type="button" onClick={() => setAvatar(DEFAULT_AVATAR)} className="btn btn-outline !py-2 !text-xs !text-danger"><Trash size={14} /> Hapus foto</button>
                  )}
                </div>
                <p className="mt-2 text-[11px] leading-relaxed text-muted">PNG, JPG, atau WebP maksimal 5 MB. Gambar dipangkas 256×256 dan disimpan sebagai data URL base64, bukan tautan eksternal.</p>
              </div>
              <div><label className="label">Nama tampilan</label><input className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="Nama kamu" /></div>
              <div className="sm:col-span-2"><label className="label">Bio</label><input className="input" value={bio} onChange={(e) => setBio(e.target.value)} placeholder="Ceritakan sedikit tentang dirimu" /></div>
              <div className="sm:col-span-2 flex justify-end gap-2">
                <button className="btn btn-outline !py-2 !text-xs" onClick={() => setEditing(false)}>Batal</button>
                <button className="btn btn-primary !py-2 !text-xs" onClick={save}><Check size={14} /> Simpan</button>
              </div>
            </div>
          )}

          <div className="mt-6 grid grid-cols-3 gap-3">
            <StatCard icon={<Flame size={18} />} label="Streak" value={user?.streak ?? 0} />
            <StatCard icon={<Medal size={18} />} label="Achievement" value={achievements.filter((a) => unlockedAchievements[a.id]).length} />
            <StatCard icon={<BookOpen size={18} />} label="Pelajaran" value={completed.length} />
          </div>
        </div>
      </section>

      <div className="grid gap-3 sm:grid-cols-2">
        <StatCard icon={<Lightning size={18} />} label="Total XP" value={formatNumber(user?.xp ?? 0)} hint={`Level ${user?.level ?? 1}`} />
        <StatCard icon={<MapTrifold size={18} />} label="Topik dijelajahi" value={topicsExplored} />
      </div>

      <div className="grid gap-5 lg:grid-cols-[1.4fr_1fr]">
        <section>
          <h2 className="section-title">Achievement Pilihan</h2>
          <div className="mt-4 grid grid-cols-3 gap-3 sm:grid-cols-4">
            {achievements.map((a) => {
              const Icon = achievementIcons[a.id] ?? Medal
              return (
              <div key={a.id} className={cn('card flex flex-col items-center !p-3 text-center', !unlockedAchievements[a.id] && 'opacity-50')}>
                <span className="grid h-12 w-12 place-items-center rounded-2xl" style={{ background: `${a.color}22`, color: a.color }}><Icon size={22} /></span>
                <p className="mt-2 text-[11px] font-bold leading-tight">{a.name}</p>
                <p className="mt-1 text-[10px] leading-tight text-muted">{a.description}</p>
              </div>
              )
            })}
          </div>
          <Link to="/app/achievements" className="mt-4 inline-block text-sm font-bold text-accent hover:underline">Lihat semua achievement →</Link>
        </section>

        <section>
          <h2 className="section-title">Privasi Profil</h2>
          <div className="card mt-4 space-y-4">
            {[
              { label: 'Tampilkan statistik belajar', value: publicStats, set: setPublicStats, hint: 'Statistik publik terlihat teman.' },
              { label: 'Tampilkan achievement', value: publicAchievements, set: setPublicAchievements, hint: 'Badge yang sudah dibuka.' },
            ].map((row) => (
              <Toggle key={row.label} checked={row.value} onChange={row.set} label={row.label} hint={row.hint} />
            ))}
            <p className="rounded-xl bg-bg p-3 text-xs leading-relaxed text-muted">Email dan kontak pribadi tidak pernah ditampilkan kepada pengguna lain.</p>
          </div>
        </section>
      </div>

      <div className="card flex items-center gap-4">
        <img src={companionAssets[user?.companion ?? 'nori']} alt="Companion" className="h-[72px] w-[72px] object-contain" />
        <div><p className="font-display text-sm font-extrabold">Companion kamu</p><p className="text-xs text-muted">Kustomisasi teman belajarmu di halaman Companion.</p></div>
        <Link to="/app/companion" className="btn btn-soft ml-auto !text-xs">Lihat →</Link>
      </div>
    </div>
  )
}
