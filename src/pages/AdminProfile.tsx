import { useEffect, useRef, useState, type ChangeEvent } from 'react'
import { Link } from 'react-router-dom'
import { ImageSquare, Envelope, Pencil, Gear, ShieldCheck, Trash } from '@phosphor-icons/react'
import { Check } from '@/components/CheckIcon'
import { ProfileBanner } from '@/components/ProfileBanner'
import { Avatar } from '@/components/ui'
import { adminSupabase } from '@/lib/supabase'
import { fetchAdminAccess } from '@/lib/adminAccess'
import { DEFAULT_AVATAR, fileToAvatarDataUrl, normalizeAvatar } from '@/lib/avatarImage'
import { useAdminProfile } from '@/store/useAdminProfile'
import { useAppStore } from '@/store/useAppStore'

export default function AdminProfile() {
  const profile = useAdminProfile()
  const update = useAdminProfile((state) => state.update)
  const showToast = useAppStore((state) => state.showToast)
  const [email, setEmail] = useState('')
  const [role, setRole] = useState('Administrator')
  const [editing, setEditing] = useState(false)
  const [name, setName] = useState(profile.name)
  const [username, setUsername] = useState(profile.username)
  const [bio, setBio] = useState(profile.bio)
  const [avatar, setAvatar] = useState(normalizeAvatar(profile.avatar))
  const fileRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (!adminSupabase) return
    void adminSupabase.auth.getUser().then(async ({ data }) => {
      const currentEmail = data.user?.email ?? ''
      setEmail(currentEmail)
      const access = await fetchAdminAccess(currentEmail)
      setRole(access.role)
    })
  }, [])

  useEffect(() => {
    setName(profile.name)
    setUsername(profile.username)
    setBio(profile.bio)
    setAvatar(normalizeAvatar(profile.avatar))
  }, [profile.name, profile.username, profile.bio, profile.avatar])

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

  const save = () => {
    update({
      name: name.trim() || 'Administrator',
      username: username.trim().replace(/^@/, '').toLowerCase() || 'admin',
      bio,
      avatar: normalizeAvatar(avatar),
    })
    setEditing(false)
    showToast('Profil admin berhasil diperbarui', 'success')
  }

  return (
    <div className="space-y-6">
      <section className="card overflow-hidden !p-0">
        <ProfileBanner>
          <div className="flex items-center gap-3">
            <div className="rounded-full border-4 border-white/40"><Avatar name={profile.name} color={profile.avatar} size={68} /></div>
            <div>
              <h1 className="font-display text-xl font-extrabold text-white sm:text-2xl">{profile.name}</h1>
              <p className="text-sm text-white/75">@{profile.username}</p>
              <span className="pill mt-1 !bg-white/15 !py-1 !text-[11px] !text-white"><ShieldCheck size={12} /> Admin Evenlyns</span>
            </div>
          </div>
          <div className="flex shrink-0 gap-2">
            <button onClick={() => setEditing(!editing)} className="btn !border-white/40 !bg-white/10 !py-2 !text-xs !text-white hover:!bg-white/20"><Pencil size={14} /> Edit Profil</button>
            <Link to="/admin/settings" className="btn !border-white/40 !bg-white/10 !py-2 !text-xs !text-white hover:!bg-white/20"><Gear size={14} /> Pengaturan</Link>
          </div>
        </ProfileBanner>
        <div className="px-5 pb-5 md:px-7">
          <p className="mt-5 max-w-xl text-sm text-muted">{profile.bio || 'Pengelola konten dan pengguna Evenlyns. Akun admin terpisah dari akun peserta didik.'}</p>

          {editing && (
            <div className="mt-5 grid gap-4 rounded-2xl bg-bg p-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="label">Foto profil</label>
                <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={(event) => void handleAvatarFile(event)} aria-label="Pilih foto profil admin" />
                <div className="flex flex-wrap items-center gap-3">
                  <Avatar name={name || 'Administrator'} color={avatar} size={56} />
                  <button type="button" onClick={() => fileRef.current?.click()} className="btn btn-outline !py-2 !text-xs"><ImageSquare size={14} /> Pilih gambar</button>
                  {avatar.startsWith('data:image/') && (
                    <button type="button" onClick={() => setAvatar(DEFAULT_AVATAR)} className="btn btn-outline !py-2 !text-xs !text-danger"><Trash size={14} /> Hapus foto</button>
                  )}
                </div>
                <p className="mt-2 text-[11px] leading-relaxed text-muted">PNG, JPG, atau WebP maksimal 5 MB. Gambar dipangkas 256×256 dan disimpan sebagai data URL base64 di perangkat ini.</p>
              </div>
              <div><label className="label">Nama tampilan</label><input className="input" value={name} onChange={(event) => setName(event.target.value)} placeholder="Administrator" /></div>
              <div><label className="label">Username</label><input className="input" value={username} onChange={(event) => setUsername(event.target.value)} placeholder="admin" /></div>
              <div className="sm:col-span-2"><label className="label">Bio</label><input className="input" value={bio} onChange={(event) => setBio(event.target.value)} placeholder="Ceritakan sedikit tentang peranmu" /></div>
              <div className="sm:col-span-2 flex justify-end gap-2">
                <button className="btn btn-outline !py-2 !text-xs" onClick={() => setEditing(false)}>Batal</button>
                <button className="btn btn-primary !py-2 !text-xs" onClick={save}><Check size={14} /> Simpan</button>
              </div>
            </div>
          )}
        </div>
      </section>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="card flex items-center gap-3">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-accent-soft text-accent"><Envelope size={19} /></span>
          <div className="min-w-0"><p className="text-xs text-muted">Email admin</p><p className="truncate font-display text-sm font-extrabold">{email || '-'}</p></div>
        </div>
        <div className="card flex items-center gap-3">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-success/15 text-success"><ShieldCheck size={19} /></span>
          <div><p className="text-xs text-muted">Peran</p><p className="font-display text-sm font-extrabold">{role}</p></div>
        </div>
      </div>

      <div className="card">
        <h2 className="section-title">Akun terpisah</h2>
        <p className="mt-2 text-sm leading-relaxed text-muted">Sesi admin disimpan terpisah dari akun user. Email admin tidak dapat dipakai untuk masuk sebagai peserta didik, dan profil ini hanya disimpan di perangkat ini.</p>
        <Link to="/admin/settings" className="mt-4 inline-block text-sm font-bold text-accent hover:underline">Buka pengaturan admin →</Link>
      </div>
    </div>
  )
}
