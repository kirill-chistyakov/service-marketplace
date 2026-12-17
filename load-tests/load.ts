// The busy hour: about 1,200 requests per second for 3 minutes (NFR-5), p95 within 300 ms (NFR-3).
// One journey is about 4.6 requests, so 260 journeys a second.
import { journey, setup, thresholds } from './lib/journey.ts'

export { setup }
export const options = {
  thresholds,
  scenarios: {
    busyHour: {
      executor: 'ramping-arrival-rate',
      startRate: 0,
      timeUnit: '1s',
      preAllocatedVUs: 300,
      maxVUs: 2000,
      stages: [
        { target: 260, duration: '30s' },
        { target: 260, duration: '3m' },
        { target: 0, duration: '15s' },
      ],
    },
  },
}
export default journey
