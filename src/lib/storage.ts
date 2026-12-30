// Safe Web Storage wrappers. Accessing localStorage/sessionStorage can throw
// in blocked-storage contexts (private mode, embedded webviews, quota), and
// a throw during render/initializer would crash the whole app. Every access
// in the app should go through these helpers.

function safeGet(store: 'localStorage' | 'sessionStorage', key: string): string | null {
  try {
    return window[store].getItem(key);
  } catch {
    return null;
  }
}

function safeSet(store: 'localStorage' | 'sessionStorage', key: string, value: string): boolean {
  try {
    window[store].setItem(key, value);
    return true;
  } catch {
    return false;
  }
}

function safeRemove(store: 'localStorage' | 'sessionStorage', key: string): void {
  try {
    window[store].removeItem(key);
  } catch {
    // ignore
  }
}

export const storage = {
  get: (key: string) => safeGet('localStorage', key),
  set: (key: string, value: string) => safeSet('localStorage', key, value),
  remove: (key: string) => safeRemove('localStorage', key),
};

export const session = {
  get: (key: string) => safeGet('sessionStorage', key),
  set: (key: string, value: string) => safeSet('sessionStorage', key, value),
  remove: (key: string) => safeRemove('sessionStorage', key),
};
