import { useSuspenseQuery } from '@tanstack/react-query'
import { type FormEvent, useState } from 'react'
import { Link } from 'react-router'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { messagesQuery } from '@/lib/api/queries'
import { useMessageSocket } from '@/lib/messages/context'
import { cn } from '@/lib/utils'

type Props = { userId: string; myId: string; name?: string; listingId?: string }

export function Conversation({ userId, myId, name, listingId }: Props) {
  const { data: history } = useSuspenseQuery(messagesQuery(userId))
  const [socket, { reconnecting, outgoing }] = useMessageSocket()
  const [text, setText] = useState('')
  const waiting = outgoing.filter((message) => message.recipient_id === userId)

  function onSubmit(event: FormEvent) {
    event.preventDefault()
    if (!text.trim() || !socket) return
    socket.send(userId, text.trim())
    setText('')
  }

  return (
    <section className="flex h-[70vh] flex-col gap-3 rounded-lg border p-4">
      <header className="flex items-center justify-between gap-2">
        <h2 className="text-xl font-semibold">{name}</h2>
        {listingId && (
          <Link to={`/listings/${listingId}`} className="text-sm underline">
            Open listing
          </Link>
        )}
      </header>
      {/* column-reverse keeps the view at the newest message. */}
      <div className="flex flex-1 flex-col-reverse overflow-y-auto">
        <ol className="flex flex-col gap-2" aria-label="Messages">
          {history.toReversed().map((message) => (
            <li
              key={message.id}
              className={cn(
                'max-w-[80%] rounded-lg px-3 py-2',
                message.sender_id === myId ? 'self-end bg-primary text-primary-foreground' : 'self-start bg-muted',
              )}
            >
              {message.text}
            </li>
          ))}
          {waiting.map((message) => (
            <li key={message.client_id} className="flex max-w-[80%] flex-col items-end gap-1 self-end">
              <span className="rounded-lg bg-primary px-3 py-2 text-primary-foreground opacity-60">{message.text}</span>
              {message.failed && (
                <span className="flex items-center gap-2 text-sm text-destructive">
                  Not sent
                  <Button variant="outline" size="sm" onClick={() => socket?.retry(message.client_id)}>
                    Retry
                  </Button>
                </span>
              )}
            </li>
          ))}
        </ol>
      </div>
      {reconnecting && (
        <p role="status" className="text-sm text-muted-foreground">
          Reconnecting...
        </p>
      )}
      <form onSubmit={onSubmit} className="flex gap-2">
        <Input
          aria-label="Message"
          placeholder="Write a message"
          maxLength={2000}
          value={text}
          onChange={(event) => setText(event.target.value)}
        />
        <Button type="submit" disabled={!text.trim()}>
          Send
        </Button>
      </form>
    </section>
  )
}
