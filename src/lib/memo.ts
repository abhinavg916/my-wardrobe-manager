type Entry<Args extends readonly unknown[], Result> = { args: Args; value: Result }

const sameArgs = (a: readonly unknown[], b: readonly unknown[]) =>
  a.length === b.length && a.every((value, index) => Object.is(value, b[index]))

export function lastResult<Args extends readonly unknown[], Result>(
  compute: (...args: Args) => Result,
) {
  let last: Entry<Args, Result> | undefined
  return (...args: Args): Result => {
    if (last && sameArgs(last.args, args)) return last.value
    const value = compute(...args)
    last = { args, value }
    return value
  }
}

export function resultPer<Key extends object, Args extends readonly unknown[], Result>(
  compute: (key: Key, ...args: Args) => Result,
) {
  const results = new WeakMap<Key, Entry<Args, Result>>()
  return (key: Key, ...args: Args): Result => {
    const hit = results.get(key)
    if (hit && sameArgs(hit.args, args)) return hit.value
    const value = compute(key, ...args)
    results.set(key, { args, value })
    return value
  }
}
