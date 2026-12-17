import { createBrowserRouter } from 'react-router'

import { PageError } from '@/components/layout/PageError'
import { RootLayout } from '@/components/layout/RootLayout'
import { CreateListingPage } from '@/pages/CreateListingPage'
import { HomePage } from '@/pages/HomePage'
import { ListingPage } from '@/pages/ListingPage'
import { ListingReportsPage } from '@/pages/ListingReportsPage'
import { MessagesPage } from '@/pages/MessagesPage'
import { NotFoundPage } from '@/pages/NotFoundPage'
import { ReportsPage } from '@/pages/ReportsPage'
import { SearchResultsPage } from '@/pages/SearchResultsPage'
import { SignInPage } from '@/pages/SignInPage'
import { SignUpPage } from '@/pages/SignUpPage'

export const router = createBrowserRouter([
  {
    Component: RootLayout,
    children: [
      {
        ErrorBoundary: PageError,
        children: [
          { index: true, Component: HomePage },
          { path: 'search', Component: SearchResultsPage },
          { path: 'sign-up', Component: SignUpPage },
          { path: 'sign-in', Component: SignInPage },
          { path: 'listings/new', Component: CreateListingPage },
          { path: 'listings/:listingId', Component: ListingPage },
          { path: 'messages', Component: MessagesPage },
          { path: 'messages/:userId', Component: MessagesPage },
          { path: 'reports', Component: ReportsPage },
          { path: 'reports/:listingId', Component: ListingReportsPage },
          { path: '*', Component: NotFoundPage },
        ],
      },
    ],
  },
])
