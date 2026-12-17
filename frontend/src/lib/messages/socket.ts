import type { components } from '@/lib/api/schema'

export type Message = components['schemas']['Message']

// A message on its way: until message.sent it is "sending"; a lost connection or an error makes it "failed".
export type Outgoing = { client_id: string; recipient_id: string; text: string; failed: boolean }

export type SocketState = { reconnecting: boolean; outgoing: Outgoing[] }

type Events = {
  onSent: (message: Message) => void
  onNew: (message: Message) => void
  onSessionExpired: () => void
}

const MAX_DELAY = 10_000

// The one WebSocket of a signed-in user (/v1/ws). It reconnects in a loop until stop().
export class MessageSocket {
  private socket: WebSocket | null = null
  private stopped = true
  private attempt = 0
  private timer: ReturnType<typeof setTimeout> | undefined
  private state: SocketState = { reconnecting: false, outgoing: [] }
  private listeners = new Set<() => void>()

  private me: string
  private events: Events

  constructor(me: string, events: Events) {
    this.me = me
    this.events = events
  }

  start() {
    this.stopped = false
    this.connect()
  }

  stop() {
    this.stopped = true
    clearTimeout(this.timer)
    this.socket?.close()
    this.socket = null
  }

  send(recipient_id: string, text: string, client_id: string = crypto.randomUUID()) {
    const others = this.state.outgoing.filter((message) => message.client_id !== client_id)
    const open = this.socket?.readyState === WebSocket.OPEN
    this.set({ outgoing: [...others, { client_id, recipient_id, text, failed: !open }] })
    if (open) this.socket!.send(JSON.stringify({ event: 'message.send', client_id, recipient_id, text }))
  }

  retry(client_id: string) {
    const message = this.state.outgoing.find((outgoing) => outgoing.client_id === client_id)
    if (message) this.send(message.recipient_id, message.text, client_id)
  }

  subscribe = (listener: () => void) => {
    this.listeners.add(listener)
    return () => this.listeners.delete(listener)
  }

  getState = () => this.state

  private set(change: Partial<SocketState>) {
    this.state = { ...this.state, ...change }
    this.listeners.forEach((listener) => listener())
  }

  private connect() {
    const url = `${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/v1/ws`
    const socket = new WebSocket(url)
    this.socket = socket
    socket.onopen = () => {
      this.attempt = 0
      this.set({ reconnecting: false })
    }
    socket.onmessage = (event) => this.receive(JSON.parse(event.data))
    socket.onclose = () => {
      if (this.socket !== socket) return
      // Messages without message.sent may be lost: the user sees "Not sent" and can retry.
      this.set({ outgoing: this.state.outgoing.map((message) => ({ ...message, failed: true })) })
      if (this.stopped) return
      this.set({ reconnecting: true })
      this.timer = setTimeout(() => this.connect(), Math.min(1000 * 2 ** this.attempt++, MAX_DELAY))
    }
  }

  private receive(event: { event: string; [field: string]: unknown }) {
    if (event.event === 'message.sent') {
      const { id, client_id, sent_at } = event as unknown as Message
      const sent = this.state.outgoing.find((message) => message.client_id === client_id)
      if (!sent) return
      this.set({ outgoing: this.state.outgoing.filter((message) => message !== sent) })
      this.events.onSent({
        id,
        client_id,
        sent_at,
        sender_id: this.me,
        recipient_id: sent.recipient_id,
        text: sent.text,
      })
    } else if (event.event === 'message.new') {
      const { id, client_id, sender_id, recipient_id, text, sent_at } = event as unknown as Message
      this.events.onNew({ id, client_id, sender_id, recipient_id, text, sent_at })
    } else if (event.code === 'session_expired') {
      this.stop()
      this.events.onSessionExpired()
    } else if (event.client_id) {
      this.set({
        outgoing: this.state.outgoing.map((message) =>
          message.client_id === event.client_id ? { ...message, failed: true } : message,
        ),
      })
    }
  }
}
