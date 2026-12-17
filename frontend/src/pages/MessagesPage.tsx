import { useSuspenseQuery } from '@tanstack/react-query'
import { Link, Navigate, NavLink, useLocation, useParams } from 'react-router'

import { Conversation } from '@/components/messages/Conversation'
import { conversationsQuery, meQuery } from '@/lib/api/queries'
import { signUpPath } from '@/lib/auth/next'
import { messageTime } from '@/lib/format'
import { cn } from '@/lib/utils'

export function MessagesPage() {
  const location = useLocation()
  const { data: me } = useSuspenseQuery(meQuery)
  if (!me) return <Navigate to={signUpPath(location.pathname)} replace />
  return <Messages myId={me.id} />
}

function Messages({ myId }: { myId: string }) {
  const { userId } = useParams()
  const location = useLocation()
  const { data: conversations } = useSuspenseQuery(conversationsQuery)

  if (!conversations.length && !userId)
    return (
      <div className="flex flex-col items-center gap-2 py-16">
        <p>No messages yet.</p>
        <Link to="/" className="underline">
          Home
        </Link>
      </div>
    )

  // A new conversation is not in the list yet: the listing passes the name and the listing.
  const open = conversations.find((conversation) => conversation.user_id === userId)
  const fromListing = location.state as { name?: string; listingId?: string } | null

  return (
    <div className="grid gap-6 md:grid-cols-[1fr_2fr]">
      <section className="flex flex-col gap-2">
        <h1 className="text-xl font-semibold">Messages</h1>
        <ul className="flex flex-col gap-2" aria-label="Conversations">
          {conversations.map(({ user_id, user_name, last_message }) => (
            <li key={user_id}>
              <NavLink
                to={`/messages/${user_id}`}
                className={({ isActive }) =>
                  cn('flex flex-col gap-1 rounded-lg border p-3 hover:bg-muted', isActive && 'bg-muted')
                }
              >
                <span className="flex justify-between gap-2">
                  <span className="font-medium">{user_name}</span>
                  <span className="text-sm text-muted-foreground">{messageTime(last_message.sent_at)}</span>
                </span>
                <span className="truncate text-sm text-muted-foreground">{last_message.text}</span>
              </NavLink>
            </li>
          ))}
        </ul>
      </section>
      {userId && (
        <Conversation
          key={userId}
          userId={userId}
          myId={myId}
          name={open?.user_name ?? fromListing?.name}
          listingId={open?.listing_id ?? fromListing?.listingId}
        />
      )}
    </div>
  )
}
