import { useContext, useEffect, useEffectEvent } from 'react'
import { SocketContext } from '../context/SocketContext'

export function useSocket() {
  return useContext(SocketContext)
}

// Calls `handler` for every `event` on the current connection. The handler always sees the
// latest props and state, without reattaching the listener on every render.
export function useSocketEvent<T = unknown>(event: string, handler: (payload: T) => void) {
  const socket = useSocket()
  const onEvent = useEffectEvent(handler)

  useEffect(() => {
    if (!socket) return
    const listener = (payload: T) => onEvent(payload)
    socket.on(event, listener)
    return () => {
      socket.off(event, listener)
    }
  }, [socket, event])
}
