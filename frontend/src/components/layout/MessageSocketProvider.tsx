import { useQuery, useQueryClient } from '@tanstack/react-query'
import { type ReactNode, useEffect, useMemo } from 'react'

import { conversationsQuery, meQuery, messagesQuery } from '@/lib/api/queries'
import { SocketContext } from '@/lib/messages/context'
import { type Message, MessageSocket } from '@/lib/messages/socket'

// Connects after sign in and disconnects after sign out.
export function MessageSocketProvider({ children }: { children: ReactNode }) {
  const { data: me } = useQuery(meQuery)
  const queryClient = useQueryClient()
  const myId = me?.id

  const socket = useMemo(() => {
    if (!myId) return null
    // Sent and new messages go to the top of their conversation: the history is the newest first.
    const add = (other: string, message: Message) => {
      queryClient.setQueryData(messagesQuery(other).queryKey, (old) =>
        old && !old.some((saved) => saved.id === message.id) ? [message, ...old] : old,
      )
      // The conversation goes to the top of the list. A new one comes with the API, which knows the name.
      const conversations = queryClient.getQueryData(conversationsQuery.queryKey)
      const known = conversations?.find((conversation) => conversation.user_id === other)
      if (!known) return queryClient.invalidateQueries({ queryKey: conversationsQuery.queryKey, exact: true })
      queryClient.setQueryData(conversationsQuery.queryKey, [
        { ...known, last_message: message },
        ...conversations!.filter((conversation) => conversation !== known),
      ])
    }
    return new MessageSocket(myId, {
      onSent: (message) => add(message.recipient_id, message),
      onNew: (message) => add(message.sender_id, message),
      onSessionExpired: () => queryClient.setQueryData(meQuery.queryKey, null),
    })
  }, [myId, queryClient])

  useEffect(() => {
    socket?.start()
    return () => socket?.stop()
  }, [socket])

  return <SocketContext value={socket}>{children}</SocketContext>
}
