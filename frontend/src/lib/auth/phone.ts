// People write phones with spaces and dashes; the API wants +31612345678.
export function cleanPhone(phone: string): string {
  return phone.replace(/[\s\-()]/g, '')
}
