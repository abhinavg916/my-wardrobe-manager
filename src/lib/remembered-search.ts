const PREFIX = 'closetmate:'

type Cause = 'preload' | 'enter' | 'stay'

const isSet = (value: unknown) =>
  value !== undefined &&
  value !== false &&
  value !== '' &&
  !(Array.isArray(value) && value.length === 0)

function compact<T extends object>(value: T): Partial<T> {
  return Object.fromEntries(Object.entries(value).filter(([, entry]) => isSet(entry))) as Partial<T>
}

export function readRemembered(key: string): unknown {
  return read(key)
}

function read(key: string): unknown {
  try {
    const raw = localStorage.getItem(PREFIX + key)
    return raw ? (JSON.parse(raw) as unknown) : undefined
  } catch {
    return undefined
  }
}

function write(key: string, value: object) {
  try {
    if (Object.keys(value).length === 0) localStorage.removeItem(PREFIX + key)
    else localStorage.setItem(PREFIX + key, JSON.stringify(value))
  } catch {
    return
  }
}

type RememberOptions<S extends object> = {
  scope: (search: S) => string
  pick: (search: S) => Partial<S>
  parse: (value: unknown) => Partial<S> | undefined
}

export function rememberSearch<S extends object>({ scope, pick, parse }: RememberOptions<S>) {
  let lastScope: string | undefined
  return (search: S, cause: Cause): S | undefined => {
    if (cause === 'preload') return undefined
    const key = scope(search)
    const arrived = cause === 'enter' || key !== lastScope
    lastScope = key
    const preferences = compact(pick(search))
    if (arrived && Object.keys(preferences).length === 0) {
      const saved = compact(parse(read(key)) ?? {})
      if (Object.keys(saved).length > 0) return { ...search, ...saved }
    }
    write(key, preferences)
    return undefined
  }
}
