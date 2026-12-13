import { createBrowserRouter } from 'react-router'

import { PageError } from '@/components/layout/PageError'
import { RootLayout } from '@/components/layout/RootLayout'
import { HomePage } from '@/pages/HomePage'
import { NotFoundPage } from '@/pages/NotFoundPage'

export const router = createBrowserRouter([
  {
    Component: RootLayout,
    children: [
      {
        ErrorBoundary: PageError,
        children: [
          { index: true, Component: HomePage },
          { path: '*', Component: NotFoundPage },
        ],
      },
    ],
  },
])
