// 11000 → "110 EUR", 15050 → "150.50 EUR".
export const price = (cents: number) => `${cents % 100 ? (cents / 100).toFixed(2) : cents / 100} EUR`

// "47 recommendations · Member since 2023"
export const standing = (recommendations: number, memberSince: string) =>
  `${recommendations} ${recommendations === 1 ? 'recommendation' : 'recommendations'} · Member since ${new Date(memberSince).getFullYear()}`
