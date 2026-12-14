import type { StatusEvent } from './status'

export function displayMessage(event: StatusEvent, recording: boolean) {
  if (!recording) return event.message
  return event.publicMessage || 'Status update'
}
