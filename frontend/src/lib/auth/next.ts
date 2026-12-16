// Where to go after sign up or sign in: the page the user came from, inside this site only.
export function nextPath(search: URLSearchParams): string {
  const next = search.get('next')
  return next && next.startsWith('/') && !next.startsWith('//') ? next : '/'
}

export function signUpPath(next: string): string {
  return next === '/' ? '/sign-up' : `/sign-up?next=${encodeURIComponent(next)}`
}

export function signInPath(next: string): string {
  return next === '/' ? '/sign-in' : `/sign-in?next=${encodeURIComponent(next)}`
}
