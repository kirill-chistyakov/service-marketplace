import { Suspense } from 'react'
import { Outlet } from 'react-router'

import { Header } from '@/components/layout/Header'
import { MessageSocketProvider } from '@/components/layout/MessageSocketProvider'
import { PageSkeleton } from '@/components/layout/PageSkeleton'
import { Toaster } from '@/components/ui/sonner'

export function RootLayout() {
  return (
    <MessageSocketProvider>
      <Header />
      <main className="mx-auto max-w-5xl p-6">
        <Suspense fallback={<PageSkeleton />}>
          <Outlet />
        </Suspense>
      </main>
      <Toaster />
    </MessageSocketProvider>
  )
}
