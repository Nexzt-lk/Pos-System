import type { ElectronAPI } from '../../electron/preload'

// Select the backend before executing a request. A failed operation is never retried on another store.
export function createBackendRouter(resolveDesktop: () => ElectronAPI | undefined) {
  return async function route<T>(desktop: (bridge: ElectronAPI) => Promise<T>, web: () => Promise<T>): Promise<T> {
    const bridge = resolveDesktop()
    return bridge ? desktop(bridge) : web()
  }
}
export const routeBackend = createBackendRouter(() => typeof window === 'undefined' ? undefined : window.electronAPI)
