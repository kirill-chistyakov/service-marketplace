// More and more visitors, a step each minute, until the system breaks: it finds the limit and what fails first.
// Stops when more than 10% of requests fail.
import { journey, setup, thresholds } from './lib/journey.ts'

export { setup }
export const options = {
  thresholds: { ...thresholds, http_req_failed: [{ threshold: 'rate<0.1', abortOnFail: true, delayAbortEval: '20s' }] },
  scenarios: {
    steps: {
      executor: 'ramping-arrival-rate',
      startRate: 0,
      timeUnit: '1s',
      preAllocatedVUs: 500,
      maxVUs: 4000,
      stages: [100, 200, 300, 450, 600, 800].flatMap((target) => [
        { target, duration: '20s' },
        { target, duration: '1m' },
      ]),
    },
  },
}
export default journey
