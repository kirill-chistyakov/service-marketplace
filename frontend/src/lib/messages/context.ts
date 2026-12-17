import { createContext, useContext, useSyncExternalStore } from 'react'

import type { MessageSocket, SocketState } from '@/lib/messages/socket'

export const SocketContext = createContext<MessageSocket | null>(null)

const offline: SocketState = { reconnecting: false, outgoing: [] }
const noop = () => () => {}

// The socket of the signed-in user (null for a guest) and its state.
export function useMessageSocket(): [MessageSocket | null, SocketState] {
  const socket = useContext(SocketContext)
  const state = useSyncExternalStore(socket?.subscribe ?? noop, socket?.getState ?? (() => offline))
  return [socket, state]
}
