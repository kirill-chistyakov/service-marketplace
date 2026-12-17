// 11000 → "110 EUR", 15050 → "150.50 EUR".
export const price = (cents: number) => `${cents % 100 ? (cents / 100).toFixed(2) : cents / 100} EUR`

// "47 recommendations · Member since 2023"
export const standing = (recommendations: number, memberSince: string) =>
  `${recommendations} ${recommendations === 1 ? 'recommendation' : 'recommendations'} · Member since ${new Date(memberSince).getFullYear()}`

// Today "8:14 AM", this week "Mon", earlier "Dec 2".
export function messageTime(sentAt: string, now = new Date()) {
  const date = new Date(sentAt)
  if (date.toDateString() === now.toDateString())
    return date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
  if (now.getTime() - date.getTime() < 6 * 86_400_000) return date.toLocaleDateString('en-US', { weekday: 'short' })
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}

// Today "Today, 9:40 AM", earlier "Dec 9".
export function reportTime(createdAt: string, now = new Date()) {
  const date = new Date(createdAt)
  if (date.toDateString() === now.toDateString())
    return `Today, ${date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}`
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}
