import { useCallback, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, ClockCountdown, ChatCircle, MagnifyingGlass, PaperPlaneTilt, ShieldCheck, Sword, Trophy, UserPlus, Users, X } from '@phosphor-icons/react'
import { Check } from '@/components/CheckIcon'
import { Pagination } from '@/components/Pagination'
import { Select } from '@/components/Select'
import { Avatar, EmptyState } from '@/components/ui'
import { cn } from '@/lib/utils'
import { isAvatarImage, normalizeAvatar } from '@/lib/avatarImage'
import { supabase } from '@/lib/supabase'
import { useRealtimeRefresh } from '@/lib/useRealtimeRefresh'
import { relativeTime } from '@/lib/notifications'
import { fetchConversations, fetchThread, fetchUnreadCounts, markThreadRead, sendMessage, type ChatMessage, type Conversation } from '@/lib/messages'
import { useAppStore } from '@/store/useAppStore'
import {
  cancelFriendRequest,
  fetchFriendsState,
  removeFriendship,
  respondFriendRequest,
  sendFriendRequest,
  type FriendUser,
  type FriendsState,
} from '@/lib/friends'

const DIRECTORY_PAGE_SIZE = 8

export function Friends() {
  const [state, setState] = useState<FriendsState | null>(null)
  const [busy, setBusy] = useState<string | null>(null)
  const [query, setQuery] = useState('')
  const [page, setPage] = useState(1)
  const [tab, setTab] = useState<'friends' | 'discover' | 'requests' | 'messages'>('friends')
  const [unread, setUnread] = useState<Record<string, number>>({})
  const [conversations, setConversations] = useState<Conversation[]>([])
  const showToast = useAppStore((s) => s.showToast)

  const load = useCallback(async () => {
    const [next, counts] = await Promise.all([fetchFriendsState(), fetchUnreadCounts()])
    setState(next)
    setUnread(counts)
    if (next.status === 'ready') setConversations(await fetchConversations(next.users))
  }, [])
  const meId = state?.status === 'ready' ? state.meId : null
  useRealtimeRefresh(meId, load)
  useEffect(() => { void load() }, [load])
  useEffect(() => { setPage(1) }, [query])

  const run = async (key: string, action: () => Promise<{ ok: boolean; message: string }>) => {
    setBusy(key)
    const result = await action()
    setBusy(null)
    showToast(result.message, result.ok ? 'success' : 'error')
    if (result.ok) await load()
  }

  if (!state) return <div className="card animate-pulse p-6 text-sm font-semibold text-muted">Memuat daftar teman...</div>
  if (state.status === 'unconfigured') {
    return <EmptyState icon={<Users size={24} />} title="Supabase belum dikonfigurasi" description="Fitur teman memakai akun Supabase. Isi .env.local dan jalankan migrasi 0003_friends.sql dulu, ya." />
  }
  if (state.status === 'error') {
    return <EmptyState icon={<ShieldCheck size={24} />} title="Daftar teman belum bisa dimuat" description={`${state.message}. Pastikan migrasi 0003_friends.sql sudah dijalankan.`} action={<button onClick={() => void load()} className="btn btn-primary !text-xs">Coba lagi</button>} />
  }

  const byId = new Map(state.users.map((user) => [user.id, user]))
  const friends = state.friendIds.map((id) => byId.get(id)).filter((user): user is FriendUser => Boolean(user))
  const incomingIds = new Set(state.incoming.map((request) => request.requesterId))
  const outgoingIds = new Set(state.outgoing.map((request) => request.addresseeId))
  const term = query.trim().toLowerCase()
  const candidates = state.users.filter((user) => {
    if (state.friendIds.includes(user.id) || incomingIds.has(user.id) || outgoingIds.has(user.id)) return false
    return !term || `${user.name} ${user.username}`.toLowerCase().includes(term)
  })
  const totalPages = Math.max(1, Math.ceil(candidates.length / DIRECTORY_PAGE_SIZE))
  const currentPage = Math.min(page, totalPages)
  const pageUsers = candidates.slice((currentPage - 1) * DIRECTORY_PAGE_SIZE, currentPage * DIRECTORY_PAGE_SIZE)

  const totalUnread = Object.values(unread).reduce((sum, value) => sum + value, 0)
  const tabs = [
    { id: 'friends' as const, label: 'Temanmu', icon: Users, count: friends.length },
    { id: 'discover' as const, label: 'Cari teman', icon: MagnifyingGlass, count: null },
    { id: 'requests' as const, label: 'Permintaan', icon: UserPlus, count: state.incoming.length },
    { id: 'messages' as const, label: 'Pesan', icon: ChatCircle, count: totalUnread },
  ]

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <div>
        <span className="pill"><Users size={13} /> Sosial</span>
        <h1 className="mt-3 font-display text-2xl font-extrabold sm:text-3xl">Friends</h1>
        <p className="mt-1.5 text-sm text-muted">{friends.length} teman terhubung · {state.incoming.length} permintaan masuk.</p>
      </div>

      <div className="grid w-full grid-cols-2 gap-2 rounded-2xl border border-line bg-surface p-1.5 shadow-card sm:grid-cols-4" role="tablist" aria-label="Menu teman">
        {tabs.map((item) => {
          const Icon = item.icon
          const active = tab === item.id
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setTab(item.id)}
              className={cn(
                'flex items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-xs font-extrabold transition-all',
                active ? 'bg-gradient-to-r from-accent to-accent-hover text-accent-on shadow-sm' : 'text-muted hover:bg-accent-soft hover:text-accent',
              )}
            >
              <Icon size={16} /> {item.label}
              {item.count !== null && item.count > 0 && (
                <span className={cn('rounded-full px-2 py-0.5 text-[10px] font-extrabold', active ? 'bg-white/25 text-accent-on' : 'bg-accent-soft text-accent')}>{item.count}</span>
              )}
            </button>
          )
        })}
      </div>

      {tab === 'friends' && (
        friends.length === 0 ? (
          <EmptyState
            icon={<Users size={24} />}
            title="Belum ada teman"
            description="Belum ada permintaan yang diterima. Cari pengguna lalu kirim permintaan pertemanan."
            action={<button onClick={() => setTab('discover')} className="btn btn-primary !text-xs"><UserPlus size={14} /> Cari teman</button>}
          />
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            {friends.map((friend) => (
              <div key={friend.id} className="card">
                <div className="flex items-center gap-3">
                  <Avatar name={friend.name} color={friend.avatar} size={44} />
                  <div className="min-w-0 flex-1">
                    <Link to={`/app/friends/${friend.username}`} className="font-display text-sm font-extrabold hover:text-accent">{friend.name}</Link>
                    <p className="text-xs text-muted">@{friend.username} · Lv {friend.level}</p>
                    <p className="text-[11px] text-muted">{friend.streak} hari streak</p>
                  </div>
                  <button onClick={() => void run(friend.id, () => removeFriendship(friend.id))} disabled={busy === friend.id} className="grid h-8 w-8 shrink-0 place-items-center rounded-xl text-muted transition-colors hover:bg-danger/10 hover:text-danger" aria-label={`Hapus ${friend.name} dari teman`} title="Hapus teman"><X size={16} /></button>
                </div>
                <div className="mt-4 flex gap-2">
                  <Link to={`/app/messages/${friend.username}`} className="btn btn-soft relative flex-1 !py-2 !text-xs">
                    <ChatCircle size={14} /> Chat
                    {(unread[friend.id] ?? 0) > 0 && (
                      <span className="absolute -right-1 -top-1 grid h-4 min-w-4 place-items-center rounded-full bg-danger px-1 text-[9px] font-extrabold text-white ring-2 ring-surface">
                        {unread[friend.id] > 9 ? '9+' : unread[friend.id]}
                      </span>
                    )}
                  </Link>
                  <Link to="/app/duel" className="btn btn-outline flex-1 !py-2 !text-xs"><Sword size={14} /> Tantang</Link>
                </div>
              </div>
            ))}
          </div>
        )
      )}

      {tab === 'discover' && (
        <div className="space-y-3">
          <div className="relative">
            <MagnifyingGlass size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
            <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Cari nama atau username..." aria-label="Cari pengguna" className="input !pl-10" />
          </div>
          {pageUsers.length === 0 ? (
            <EmptyState icon={<MagnifyingGlass size={24} />} title="Tidak ada pengguna" description="Coba kata kunci lain. Akun yang sudah berteman atau punya permintaan tidak ditampilkan di sini." />
          ) : (
            <div className="card !p-0">
              <ul className="divide-y divide-line">
                {pageUsers.map((user) => (
                  <li key={user.id} className="flex items-center gap-3 px-4 py-3">
                    <Avatar name={user.name} color={user.avatar} size={38} />
                    <div className="min-w-0 flex-1">
                      <Link to={`/app/friends/${user.username}`} className="block truncate text-sm font-bold hover:text-accent">{user.name}</Link>
                      <p className="truncate text-xs text-muted">@{user.username} · Lv {user.level}</p>
                    </div>
                    <button onClick={() => void run(user.id, () => sendFriendRequest(user.id))} disabled={busy === user.id} className="btn btn-primary shrink-0 !px-3 !py-1.5 !text-[11px]"><UserPlus size={14} /> Kirim</button>
                  </li>
                ))}
              </ul>
              <Pagination page={currentPage} totalPages={totalPages} total={candidates.length} pageSize={DIRECTORY_PAGE_SIZE} onChange={setPage} />
            </div>
          )}
        </div>
      )}

      {tab === 'requests' && (
        <div className="grid gap-4 md:grid-cols-2">
          <section className="card">
            <h2 className="section-title">Permintaan masuk</h2>
            <div className="mt-3 space-y-3">
              {state.incoming.length === 0 ? (
                <p className="text-xs text-muted">Tidak ada permintaan masuk.</p>
              ) : state.incoming.map((request) => {
                const sender = byId.get(request.requesterId)
                return (
                  <div key={request.id} className="rounded-2xl border border-line p-3">
                    <div className="flex items-center gap-2">
                      <Avatar name={sender?.name ?? 'Pengguna'} color={sender?.avatar} size={34} />
                      <div className="min-w-0"><p className="truncate text-xs font-bold">{sender?.name ?? 'Pengguna'}</p><p className="truncate text-[10px] text-muted">@{sender?.username ?? 'learner'}</p></div>
                    </div>
                    <div className="mt-3 flex gap-2">
                      <button onClick={() => void run(`accept-${request.id}`, () => respondFriendRequest(request.id, true))} disabled={busy === `accept-${request.id}`} className="btn btn-primary flex-1 !py-1.5 !text-[11px]"><Check size={13} /> Terima</button>
                      <button onClick={() => void run(`decline-${request.id}`, () => respondFriendRequest(request.id, false))} disabled={busy === `decline-${request.id}`} className="btn btn-outline flex-1 !py-1.5 !text-[11px]"><X size={13} /> Tolak</button>
                    </div>
                  </div>
                )
              })}
            </div>
          </section>

          <section className="card">
            <h2 className="section-title">Permintaan terkirim</h2>
            <div className="mt-3 space-y-2">
              {state.outgoing.length === 0 ? (
                <p className="text-xs text-muted">Belum ada permintaan terkirim.</p>
              ) : state.outgoing.map((request) => {
                const target = byId.get(request.addresseeId)
                return (
                  <div key={request.id} className="flex items-center gap-2 rounded-xl bg-bg px-3 py-2">
                    <ClockCountdown size={14} className="text-warning" />
                    <p className="min-w-0 flex-1 truncate text-xs font-semibold">{target?.name ?? 'Pengguna'}</p>
                    <button onClick={() => void run(`cancel-${request.id}`, () => cancelFriendRequest(request.id))} disabled={busy === `cancel-${request.id}`} className="text-[11px] font-bold text-danger hover:underline">Batal</button>
                  </div>
                )
              })}
            </div>
            <p className="mt-4 rounded-xl bg-accent-soft p-3 text-[11px] leading-relaxed text-muted">Akun admin tidak muncul di daftar teman. Permintaan hanya bisa dikirim ke akun user terdaftar.</p>
          </section>
        </div>
      )}

      {tab === 'messages' && (
        conversations.length === 0 ? (
          <EmptyState
            icon={<ChatCircle size={24} />}
            title="Belum ada pesan"
            description="Buka profil teman untuk memulai percakapan."
            action={<Link className="btn btn-primary !text-xs" to="/app/messages">Buka Chat</Link>}
          />
        ) : (
          <div className="card !p-0">
            <ul className="divide-y divide-line">
              {conversations.map((conversation) => (
                <li key={conversation.user.id}>
                  <Link to={`/app/messages/${conversation.user.username}`} className="flex items-center gap-3 px-4 py-3 hover:bg-surface-2">
                    <Avatar name={conversation.user.name} color={conversation.user.avatar} size={40} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-bold">{conversation.user.name}</p>
                      <p className="truncate text-xs text-muted">{conversation.lastMessage}</p>
                    </div>
                    {(unread[conversation.user.id] ?? 0) > 0 && (
                      <span className="grid h-5 min-w-5 shrink-0 place-items-center rounded-full bg-danger px-1.5 text-[10px] font-extrabold text-white">
                        {unread[conversation.user.id] > 9 ? '9+' : unread[conversation.user.id]}
                      </span>
                    )}
                    <p className="shrink-0 text-[11px] text-muted">{relativeTime(conversation.lastAt)}</p>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        )
      )}
    </div>
  )
}

export function FriendProfile() {
  const { username } = useParams()
  const [state, setState] = useState<FriendsState | null>(null)
  const [busy, setBusy] = useState(false)
  const showToast = useAppStore((s) => s.showToast)

  const load = useCallback(async () => { setState(await fetchFriendsState()) }, [])
  useEffect(() => { void load() }, [load, username])

  if (!state) return <div className="card animate-pulse p-6 text-sm font-semibold text-muted">Memuat profil...</div>
  if (state.status !== 'ready') {
    return <EmptyState title="Profil tidak tersedia" description="Daftar pengguna belum bisa dimuat. Periksa koneksi dan migrasi 0003_friends.sql." action={<Link className="btn btn-primary" to="/app/friends">Kembali</Link>} />
  }

  const friend = state.users.find((user) => user.username === username)
  if (!friend) {
    return <EmptyState title="Pengguna tidak ditemukan" description="Profil ini tidak tersedia." action={<Link className="btn btn-primary" to="/app/friends">Kembali</Link>} />
  }

  const isFriend = state.friendIds.includes(friend.id)
  const incoming = state.incoming.find((request) => request.requesterId === friend.id)
  const outgoing = state.outgoing.find((request) => request.addresseeId === friend.id)

  const act = async (action: () => Promise<{ ok: boolean; message: string }>) => {
    setBusy(true)
    const result = await action()
    setBusy(false)
    showToast(result.message, result.ok ? 'success' : 'error')
    if (result.ok) await load()
  }

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <Link to="/app/friends" className="inline-flex items-center gap-1.5 text-sm font-bold text-muted hover:text-accent"><ArrowLeft size={15} /> Kembali ke Friends</Link>
      <div className="card overflow-hidden !p-0">
        {(() => {
          const avatar = normalizeAvatar(friend.avatar)
          return (
            <div
              className="h-24 bg-cover bg-center"
              style={isAvatarImage(avatar) ? { backgroundImage: `url("${avatar}")` } : { background: avatar }}
            />
          )
        })()}
        <div className="px-5 pb-5">
          <div className="-mt-9 w-fit rounded-full border-4 border-surface"><Avatar name={friend.name} color={friend.avatar} size={72} /></div>
          <h1 className="mt-3 font-display text-2xl font-extrabold">{friend.name}</h1>
          <p className="text-sm text-muted">@{friend.username}</p>
          <div className="mt-5 grid grid-cols-3 gap-3 text-center">
            <div className="rounded-2xl bg-bg p-3"><p className="font-display text-lg font-extrabold">{friend.streak}</p><p className="text-[11px] text-muted">Streak</p></div>
            <div className="rounded-2xl bg-bg p-3"><p className="font-display text-lg font-extrabold">{friend.level}</p><p className="text-[11px] text-muted">Level</p></div>
            <div className="rounded-2xl bg-bg p-3"><p className="font-display text-lg font-extrabold">{friend.xp.toLocaleString('id-ID')}</p><p className="text-[11px] text-muted">XP</p></div>
          </div>
          <div className="mt-5 flex flex-wrap gap-2">
            {isFriend ? (
              <>
                <Link to={`/app/messages/${friend.username}`} className="btn btn-primary flex-1"><ChatCircle size={15} /> Chat</Link>
                <Link to="/app/duel" className="btn btn-outline flex-1"><Sword size={15} /> Tantang</Link>
                <button onClick={() => void act(() => removeFriendship(friend.id))} disabled={busy} className="btn btn-outline !text-danger">Hapus teman</button>
              </>
            ) : incoming ? (
              <>
                <button onClick={() => void act(() => respondFriendRequest(incoming.id, true))} disabled={busy} className="btn btn-primary flex-1"><Check size={15} /> Terima permintaan</button>
                <button onClick={() => void act(() => respondFriendRequest(incoming.id, false))} disabled={busy} className="btn btn-outline flex-1"><X size={15} /> Tolak</button>
              </>
            ) : outgoing ? (
              <button onClick={() => void act(() => cancelFriendRequest(outgoing.id))} disabled={busy} className="btn btn-outline w-full"><ClockCountdown size={15} /> Menunggu konfirmasi · Batalkan</button>
            ) : (
              <button onClick={() => void act(() => sendFriendRequest(friend.id))} disabled={busy} className="btn btn-primary w-full"><UserPlus size={15} /> Kirim permintaan pertemanan</button>
            )}
          </div>
          <p className="mt-3 text-[11px] text-muted">Hanya statistik yang diizinkan pengguna yang ditampilkan.</p>
        </div>
      </div>
    </div>
  )
}

export function Messages() {
  const { conversationId } = useParams()
  const [state, setState] = useState<FriendsState | null>(null)
  const [conversations, setConversations] = useState<Conversation[]>([])
  const [thread, setThread] = useState<ChatMessage[]>([])
  const [input, setInput] = useState('')
  const [sending, setSending] = useState(false)
  const [unread, setUnread] = useState<Record<string, number>>({})
  const showToast = useAppStore((s) => s.showToast)

  const users = state?.status === 'ready' ? state.users : []
  const meId = state?.status === 'ready' ? state.meId : null
  const target = conversationId ? users.find((user) => user.username === conversationId) : undefined

  const refresh = useCallback(async () => {
    const [next, counts] = await Promise.all([fetchFriendsState(), fetchUnreadCounts()])
    setState(next)
    setUnread(counts)
    if (next.status === 'ready') setConversations(await fetchConversations(next.users))
  }, [])

  const handleRealtime = useCallback(() => { void refresh() }, [refresh])
  useRealtimeRefresh(meId, handleRealtime)
  useEffect(() => { void refresh() }, [refresh])

  const loadThread = useCallback(async (otherId: string) => {
    setThread(await fetchThread(otherId))
    await markThreadRead(otherId)
    await refresh()
  }, [refresh])

  useEffect(() => { if (target) void loadThread(target.id) }, [target?.id, loadThread])

  useEffect(() => {
    if (!supabase || !target || !meId) return
    const channel = supabase
      .channel(`chat-${[meId, target.id].sort().join('-')}`)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages' }, (payload) => {
        const row = payload.new as { sender_id: string; recipient_id: string }
        const related = (row.sender_id === target.id && row.recipient_id === meId)
          || (row.sender_id === meId && row.recipient_id === target.id)
        if (!related) return
        void loadThread(target.id)
        void refresh()
      })
      .subscribe()
    return () => { if (supabase) void supabase.removeChannel(channel) }
  }, [target?.id, meId, loadThread, refresh])

  const send = async (event: React.FormEvent) => {
    event.preventDefault()
    if (!target || !input.trim() || sending) return
    setSending(true)
    const result = await sendMessage(target.id, input)
    setSending(false)
    if (!result.ok) {
      showToast(result.message, 'error')
      return
    }
    setInput('')
    await loadThread(target.id)
    await refresh()
  }

  if (!state) return <div className="card animate-pulse p-6 text-sm font-semibold text-muted">Memuat pesan...</div>

  if (state.status !== 'ready') {
    return <EmptyState title="Chat belum tersedia" description="Isi .env.local dan jalankan migrasi 0004_messages.sql untuk mengaktifkan pesan." action={<Link className="btn btn-primary" to="/app/friends">Kembali ke Friends</Link>} />
  }

  if (conversationId && !target) {
    return <EmptyState title="Pengguna tidak ditemukan" description="Percakapan ini tidak tersedia." action={<Link className="btn btn-primary" to="/app/messages">Kembali ke pesan</Link>} />
  }

  if (target) {
    return (
      <div className="mx-auto max-w-2xl space-y-4">
        <Link to="/app/messages" className="inline-flex items-center gap-1.5 text-sm font-bold text-muted hover:text-accent"><ArrowLeft size={15} /> Daftar chat</Link>
        <div className="card overflow-hidden !p-0">
          <div className="flex items-center gap-3 border-b border-line p-4">
            <Avatar name={target.name} color={target.avatar} size={38} />
            <div><p className="font-display text-sm font-extrabold">{target.name}</p><p className="text-xs text-muted">@{target.username} · percakapan privat</p></div>
            <Link to={`/app/friends/${target.username}`} className="ml-auto text-xs font-bold text-accent">Profil</Link>
          </div>
          <div className="min-h-80 space-y-3 bg-bg p-4">
            {thread.length === 0 ? (
              <p className="py-16 text-center text-xs text-muted">Belum ada pesan. Mulai percakapan dengan salam sederhana.</p>
            ) : thread.map((message) => {
              const mine = message.senderId === meId
              return (
                <div key={message.id} className={cn('flex', mine ? 'justify-end' : 'justify-start')}>
                  <div className={cn('max-w-[80%] rounded-2xl px-4 py-2.5 text-sm', mine ? 'rounded-br-md bg-accent text-accent-on' : 'rounded-bl-md bg-surface')}>
                    {message.body}
                    <span className={cn('mt-1 block text-[10px]', mine ? 'opacity-70' : 'text-muted')}>
                      {new Date(message.createdAt).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                </div>
              )
            })}
          </div>
          <form onSubmit={(event) => void send(event)} className="flex gap-2 border-t border-line p-3">
            <input className="input" placeholder="Tulis pesan..." value={input} onChange={(event) => setInput(event.target.value)} aria-label="Pesan" maxLength={2000} />
            <button className="btn btn-primary !px-4" disabled={!input.trim() || sending} aria-label="Kirim"><PaperPlaneTilt size={16} /></button>
          </form>
          <p className="px-4 pb-3 text-[11px] text-muted">Pesan tersimpan di akun kamu dan penerima.</p>
        </div>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <div><span className="pill"><ChatCircle size={13} /> Messages</span><h1 className="mt-3 font-display text-2xl font-extrabold">Chat</h1><p className="mt-1.5 text-sm text-muted">Lanjutkan percakapan dengan temanmu.</p></div>
      {conversations.length === 0 ? (
        <EmptyState icon={<ChatCircle size={24} />} title="Belum ada percakapan" description="Buka Friends, pilih teman, lalu mulai chat dari profilnya." action={<Link className="btn btn-primary !text-xs" to="/app/friends">Cari teman</Link>} />
      ) : (
        <div className="space-y-2.5">
          {conversations.map((conversation) => (
            <Link key={conversation.user.id} to={`/app/messages/${conversation.user.username}`} className="card flex items-center gap-3 hover:shadow-hover">
              <Avatar name={conversation.user.name} color={conversation.user.avatar} size={44} />
              <div className="min-w-0 flex-1">
                <p className="font-display text-sm font-extrabold">{conversation.user.name}</p>
                <p className="truncate text-xs text-muted">{conversation.lastMessage}</p>
              </div>
              {(unread[conversation.user.id] ?? 0) > 0 && (
                <span className="grid h-5 min-w-5 shrink-0 place-items-center rounded-full bg-danger px-1.5 text-[10px] font-extrabold text-white">
                  {unread[conversation.user.id] > 9 ? '9+' : unread[conversation.user.id]}
                </span>
              )}
              <p className="shrink-0 text-[11px] text-muted">{relativeTime(conversation.lastAt)}</p>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}

export function StudyRooms() {
  const [joined, setJoined] = useState<string[]>([])
  const showToast = useAppStore((s) => s.showToast)
  const rooms: { id: string; name: string; desc: string; members: number; topic: string }[] = []
  return (
    <div className="space-y-5">
      <div><span className="pill"><Users size={13} /> Group Study</span><h1 className="mt-3 font-display text-2xl font-extrabold">Study Room</h1><p className="mt-1.5 text-sm text-muted">Ruang kolaborasi teks dan materi bersama. Video call bukan bagian dari versi awal.</p></div>
      {rooms.length ? (
        <div className="grid gap-3 md:grid-cols-2">
          {rooms.map((r) => (
            <div key={r.id} className="card">
              <p className="pill !text-[10px]">{r.topic}</p>
              <h2 className="mt-3 font-display text-base font-extrabold">{r.name}</h2>
              <p className="mt-1 text-xs text-muted">{r.desc}</p>
              <div className="mt-4 flex items-center justify-between">
                <span className="text-xs text-muted">{r.members} anggota</span>
                <button onClick={() => { setJoined([...joined, r.id]); showToast(`Kamu bergabung dengan ${r.name}`, 'success') }} disabled={joined.includes(r.id)} className="btn btn-primary !py-2 !text-xs">{joined.includes(r.id) ? 'Tergabung' : 'Gabung'}</button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <EmptyState icon={<Users size={24} />} title="Belum ada study room" description="Ruang belajar bersama akan muncul di sini saat tersedia." />
      )}
    </div>
  )
}

export function Duel() {
  const [friend, setFriend] = useState<string | null>(null)
  const [started, setStarted] = useState(false)
  const [score, setScore] = useState(0)
  const [done, setDone] = useState(false)
  const [duelFriends, setDuelFriends] = useState<FriendUser[]>([])
  const [duelCategory, setDuelCategory] = useState('Logika')
  const [duelLevel, setDuelLevel] = useState('Pemula')
  const awardXp = useAppStore((s) => s.awardXp)

  useEffect(() => {
    void fetchFriendsState().then((result) => {
      if (result.status !== 'ready') return
      const byId = new Map(result.users.map((user) => [user.id, user]))
      setDuelFriends(result.friendIds.map((id) => byId.get(id)).filter((user): user is FriendUser => Boolean(user)))
    })
  }, [])

  const questions = [
    { q: 'Manakah bilangan prima?', options: ['12', '17', '20', '25'], correct: 1 },
    { q: 'Singkatan dari CPU adalah...', options: ['Central Process Unit', 'Central Processing Unit', 'Computer Process Unit', 'Central Program Unit'], correct: 1 },
    { q: 'Air termasuk benda...', options: ['Padat', 'Cair', 'Gas', 'Plasma'], correct: 1 },
  ]
  const [index, setIndex] = useState(0)

  const answer = (i: number) => {
    if (i === questions[index].correct) setScore(score + 1)
    if (index < questions.length - 1) setIndex(index + 1)
    else { setDone(true); awardXp(15, 'duel:completed') }
  }

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <div><span className="pill"><Sword size={13} /> Knowledge Duel</span><h1 className="mt-3 font-display text-2xl font-extrabold">Duel Pengetahuan</h1><p className="mt-1.5 text-sm text-muted">Ajak teman, jawab pertanyaan yang setara, dan lihat hasilnya.</p></div>
      {!started ? (
        <div className="card">
          <h2 className="font-display text-base font-extrabold">1. Pilih teman</h2>
          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            {duelFriends.map((f) => (
              <button key={f.id} onClick={() => setFriend(f.username)} className={cn('flex items-center gap-3 rounded-2xl border p-3 text-left', friend === f.username ? 'border-accent bg-accent-soft' : 'border-line')}>
                <Avatar name={f.name} color={f.avatar} size={34} /><span className="text-sm font-bold">{f.name}</span>
                {friend === f.username && <Check size={16} className="ml-auto text-accent" />}
              </button>
            ))}
            {duelFriends.length === 0 && <p className="col-span-full text-xs text-muted">Belum ada teman yang bisa diajak duel. Tambahkan teman di halaman Friends dulu.</p>}
          </div>
          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            <div>
              <label className="label">Kategori</label>
              <Select label="Kategori duel" value={duelCategory} onChange={setDuelCategory} options={['Logika', 'Pengetahuan Umum', 'Sains'].map((item) => ({ value: item, label: item }))} />
            </div>
            <div>
              <label className="label">Tingkat kesulitan</label>
              <Select label="Tingkat kesulitan duel" value={duelLevel} onChange={setDuelLevel} options={['Pemula', 'Menengah'].map((item) => ({ value: item, label: item }))} />
            </div>
          </div>
          <button disabled={!friend} className="btn btn-primary mt-5 w-full" onClick={() => setStarted(true)}>Kirim undangan & mulai duel</button>
        </div>
      ) : done ? (
        <div className="card text-center !py-10">
          <Trophy size={48} className="mx-auto text-warning" />
          <h2 className="mt-4 font-display text-2xl font-extrabold">Duel selesai!</h2>
          <p className="mt-2 text-sm text-muted">Skor kamu: {score}/{questions.length} · +15 XP</p>
          <p className="mt-1 text-xs text-muted">Hasil disimpan dan ditampilkan kepada kedua pemain.</p>
          <button className="btn btn-primary mt-6" onClick={() => { setStarted(false); setDone(false); setScore(0); setIndex(0) }}>Rematch</button>
        </div>
      ) : (
        <div className="card !p-6">
          <div className="flex items-center justify-between"><p className="text-sm font-bold text-muted">Versus · {friend}</p><span className="pill">Soal {index + 1}/{questions.length}</span></div>
          <h2 className="mt-5 font-display text-lg font-extrabold">{questions[index].q}</h2>
          <div className="mt-4 grid gap-2 sm:grid-cols-2">
            {questions[index].options.map((o, i) => <button key={o} onClick={() => answer(i)} className="rounded-2xl border border-line p-3.5 text-left text-sm font-semibold hover:border-accent hover:bg-accent-soft">{o}</button>)}
          </div>
        </div>
      )}
    </div>
  )
}

export function Leaderboard() {
  const [hidden, setHidden] = useState(false)
  const user = useAppStore((s) => s.user)
  const entries = user ? [{ name: user.name, xp: user.xp, level: user.level, color: user.avatar }] : []
  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <div><span className="pill">Leaderboard</span><h1 className="mt-3 font-display text-2xl font-extrabold">Peringkat</h1></div>
      <div className="space-y-2.5">
        {entries.filter(() => !hidden).map((e, i) => (
          <div key={e.name} className="card flex items-center gap-3">
            <span className={cn('grid h-8 w-8 place-items-center rounded-full font-display text-sm font-extrabold', i === 0 ? 'bg-warning/20 text-warning' : 'bg-bg text-muted')}>{i + 1}</span>
            <Avatar name={e.name} color={e.color} size={38} />
            <div className="flex-1"><p className="font-display text-sm font-extrabold">{e.name}</p><p className="text-xs text-muted">Level {e.level}</p></div>
            <p className="text-sm font-extrabold text-accent">{e.xp.toLocaleString('id-ID')} XP</p>
          </div>
        ))}
      </div>
      <button onClick={() => setHidden(!hidden)} className="btn btn-outline !text-xs">Sembunyikan diri dari leaderboard: {hidden ? 'Ya' : 'Tidak'}</button>
    </div>
  )
}
