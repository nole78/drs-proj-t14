import { useEffect, useMemo, type ReactNode } from 'react'
import { io, type Socket } from 'socket.io-client'
import { useSession } from '../hooks/useSession'
import { SocketContext } from './SocketContext'

const API_URL = import.meta.env.VITE_API_URL

// One Socket.IO connection per token (docs/decisions.md, 2026-12-21 — WebSocket).
// The server checks the token only on connect, so the connection is closed on logout
// and reopened whenever the token changes (e.g. the new token after a role change).
export function SocketProvider({ children }: { children: ReactNode }) {
  const { token } = useSession()
  // Creating the socket does not connect it yet; the effect below opens and closes the connection
  const socket = useMemo<Socket | null>(
    () => (token ? io(API_URL, { auth: { token }, autoConnect: false }) : null),
    [token],
  )

  useEffect(() => {
    if (!socket) return
    socket.connect()
    return () => {
      socket.disconnect()
    }
  }, [socket])

  return <SocketContext value={socket}>{children}</SocketContext>
}
