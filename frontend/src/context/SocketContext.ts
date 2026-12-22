import { createContext } from 'react'
import type { Socket } from 'socket.io-client'

// Read it through hooks/useSocket.ts, not directly. null while logged out.
export const SocketContext = createContext<Socket | null>(null)
