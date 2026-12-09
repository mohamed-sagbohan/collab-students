import { useState, useEffect, useRef } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router'
import { Bell, Award, MessageSquare, MessageCircle, BookOpen, CheckCheck, PhoneMissed } from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import { supabase } from '../lib/supabase'
import { acquireChannel } from '../lib/realtimeChannel'

const TYPE_ICON = {
  badge:         { Icon: Award,         color: 'text-muted-foreground', bg: 'bg-muted', border: 'border-border' },
  comment_reply: { Icon: MessageSquare, color: 'text-muted-foreground', bg: 'bg-muted', border: 'border-border' },
  new_course:    { Icon: BookOpen,      color: 'text-muted-foreground', bg: 'bg-muted', border: 'border-border' },
  chat_message:  { Icon: MessageCircle, color: 'text-muted-foreground', bg: 'bg-muted', border: 'border-border' },
  missed_call:   { Icon: PhoneMissed,   color: 'text-destructive',      bg: 'bg-destructive/10', border: 'border-destructive/20' },
}

function timeAgo(dateStr) {
  const diff = Date.now() - new Date(dateStr).getTime()
  const m = Math.floor(diff / 60000)
  if (m < 1) return 'à l\'instant'
  if (m < 60) return `il y a ${m} min`
  const h = Math.floor(m / 60)
  if (h < 24) return `il y a ${h}h`
  const d = Math.floor(h / 24)
  return `il y a ${d}j`
}

export default function NotificationBell() {
  const { user } = useAuth()
  const [open, setOpen] = useState(false)
  const containerRef = useRef(null)
  const queryClient = useQueryClient()
  const navigate = useNavigate()

  // Fermer si clic extérieur
  useEffect(() => {
    const handler = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) setOpen(false)
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  const { data: notifications = [] } = useQuery({
    queryKey: ['notifications', user?.id],
    queryFn: async () => {
      const { data } = await supabase
        .from('notifications')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(30)
      return data ?? []
    },
    enabled: !!user,
  })

  // Realtime : nouvelles notifications
  useEffect(() => {
    if (!user) return
    const handle = acquireChannel(`notifications-${user.id}`, undefined, (channel) => {
      channel.on('postgres_changes', {
        event: 'INSERT',
        schema: 'public',
        table: 'notifications',
        filter: `user_id=eq.${user.id}`,
      }, (payload) => {
        queryClient.invalidateQueries({ queryKey: ['notifications', user.id] })
        // Premier message du staff : la conversation vient peut-être d'être
        // créée côté serveur — le widget de chat doit la découvrir pour
        // afficher son badge de non-lus.
        if (payload.new?.type === 'chat_message') {
          queryClient.invalidateQueries({ queryKey: ['my-conversation'] })
        }
      })
    })
    return () => { handle.remove() }
  }, [user, queryClient])

  const unreadCount = notifications.filter((n) => !n.read).length

  async function markRead(notif) {
    setOpen(false)
    if (!notif.read) {
      await supabase.from('notifications').update({ read: true }).eq('id', notif.id)
      queryClient.setQueryData(['notifications', user.id], (old) =>
        old?.map((n) => n.id === notif.id ? { ...n, read: true } : n)
      )
    }
    if (notif.link) navigate(notif.link)
  }

  async function markAllRead() {
    await supabase
      .from('notifications')
      .update({ read: true })
      .eq('user_id', user.id)
      .eq('read', false)
    queryClient.setQueryData(['notifications', user.id], (old) =>
      old?.map((n) => ({ ...n, read: true }))
    )
  }

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="relative flex h-11 w-11 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
        aria-label="Notifications"
        aria-expanded={open}
      >
        <Bell className="h-5 w-5" aria-hidden="true" />
        {unreadCount > 0 && (
          <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-xs font-medium leading-none text-primary-foreground">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="enter-fade absolute right-0 top-full z-50 mt-2 w-80 overflow-hidden rounded-lg border border-border bg-card shadow-card">
          {/* Header */}
          <div className="flex items-center justify-between border-b border-border px-4 py-3">
            <p className="text-sm font-medium text-foreground">Notifications</p>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={markAllRead}
                className="flex min-h-11 items-center gap-1.5 text-sm font-medium text-primary transition-colors hover:text-primary-hover"
              >
                <CheckCheck className="h-4 w-4" aria-hidden="true" />
                Tout marquer lu
              </button>
            )}
          </div>

          {/* Liste */}
          <div className="max-h-96 divide-y divide-border overflow-y-auto">
            {notifications.length === 0 && (
              <div className="px-4 py-8 text-center">
                <Bell className="mx-auto mb-2 h-5 w-5 text-muted-foreground" aria-hidden="true" />
                <p className="text-sm text-muted-foreground">Aucune notification pour l’instant.</p>
              </div>
            )}
            {notifications.map((notif) => {
              const { Icon, color, bg, border } = TYPE_ICON[notif.type] ?? TYPE_ICON.badge
              return (
                <button
                  key={notif.id}
                  type="button"
                  onClick={() => markRead(notif)}
                  className={`flex w-full items-start gap-3 px-4 py-3 text-left transition-colors hover:bg-muted ${
                    !notif.read ? 'bg-primary/5' : ''
                  }`}
                >
                  <span className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-md border ${bg} ${border}`}>
                    <Icon className={`h-4 w-4 ${color}`} aria-hidden="true" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className={`block text-sm font-medium leading-snug ${notif.read ? 'text-muted-foreground' : 'text-foreground'}`}>
                      {notif.title}
                    </span>
                    {notif.body && (
                      <span className="mt-0.5 line-clamp-2 block text-sm leading-snug text-muted-foreground">{notif.body}</span>
                    )}
                    <span className="mt-1 block text-xs text-muted-foreground">{timeAgo(notif.created_at)}</span>
                  </span>
                  {!notif.read && (
                    <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-primary" aria-hidden="true" />
                  )}
                </button>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}
