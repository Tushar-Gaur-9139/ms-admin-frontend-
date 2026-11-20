let pendingCount = 0
const listeners = new Set()

export function hasPendingApiRequests() {
  return pendingCount > 0
}

export function subscribeToApiRequests(listener) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function startApiRequest() {
  pendingCount += 1
  if (pendingCount === 1) listeners.forEach(listener => listener())

  return () => {
    pendingCount -= 1
    if (pendingCount === 0) listeners.forEach(listener => listener())
  }
}
