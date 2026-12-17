import { useSuspenseQuery } from '@tanstack/react-query'
import { Link } from 'react-router'

import { OnlyModerator } from '@/components/layout/OnlyModerator'
import { buttonVariants } from '@/components/ui/button'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { reportedListingsQuery } from '@/lib/api/queries'
import { reportTime } from '@/lib/format'

export function ReportsPage() {
  return (
    <OnlyModerator>
      <Reports />
    </OnlyModerator>
  )
}

function Reports() {
  const { data: listings } = useSuspenseQuery(reportedListingsQuery)
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold">Reports</h1>
      {listings.length ? (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Specialist</TableHead>
              <TableHead>Reports</TableHead>
              <TableHead>Last report</TableHead>
              <TableHead>
                <span className="sr-only">Open</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {listings.map((listing) => (
              <TableRow key={listing.id}>
                <TableCell>
                  {listing.specialist_name} · {listing.category.name} · {listing.city.name}
                </TableCell>
                <TableCell>{listing.reports}</TableCell>
                <TableCell>{reportTime(listing.last_report_at)}</TableCell>
                <TableCell className="text-right">
                  <Link to={`/reports/${listing.id}`} className={buttonVariants({ variant: 'outline', size: 'sm' })}>
                    Open
                  </Link>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      ) : (
        <p className="text-muted-foreground">No reports.</p>
      )}
    </div>
  )
}
