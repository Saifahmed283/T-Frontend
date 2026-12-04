/** Date-only application deadlines remain open through that day in Cairo. */
export function isDeadlineClosed(deadline: string | null | undefined, now = new Date()): boolean {
  if (!deadline) return false
  if (/^\d{4}-\d{2}-\d{2}$/.test(deadline)) {
    const today = new Intl.DateTimeFormat("en-CA", {
      timeZone: "Africa/Cairo", year: "numeric", month: "2-digit", day: "2-digit",
    }).format(now)
    return today > deadline
  }
  const at = Date.parse(deadline)
  return !Number.isFinite(at) || now.getTime() >= at
}
