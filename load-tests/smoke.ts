// One visitor for 30 seconds: the scripts work and the API answers.
import { journey, setup, thresholds } from './lib/journey.ts'

export { setup }
export const options = { vus: 1, duration: '30s', thresholds }
export default journey
