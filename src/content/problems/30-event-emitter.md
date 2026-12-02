id: event-emitter
track: js
title: JS: event emitter (pub/sub)
difficulty: Medium
time: 15
tags: classes, Map, callbacks
=== description ===
Export a class `EventEmitter` — the pattern behind DOM events, Node streams and every state store.

**Methods**

- `on(event, listener)` — register a listener. Returns an **unsubscribe function** that removes exactly this registration.
- `off(event, listener)` — remove that listener from that event.
- `emit(event, ...args)` — call every listener of that event, in the order they were added, with the arguments. Returns `true` if there was at least one listener, otherwise `false`.
- `once(event, listener)` — like `on`, but the listener is removed after its first call. Also returns an unsubscribe function.

**Details the tests check**

- Events are independent of each other.
- Emitting an event nobody listens to is not an error.
- A listener that unsubscribes itself (or another listener) **while the event is being emitted** must not make other listeners get skipped.

```js
const bus = new EventEmitter()
const stop = bus.on('save', (doc) => console.log('saved', doc))
bus.emit('save', 'a.txt')   // logs: saved a.txt
stop()
bus.emit('save', 'b.txt')   // nothing
```

No preview — run the tests.
=== starter ===
export class EventEmitter {
  on(event, listener) {
    // TODO
  }

  off(event, listener) {
    // TODO
  }

  emit(event, ...args) {
    // TODO
  }

  once(event, listener) {
    // TODO
  }
}
=== tests ===
test('emit calls a listener with the arguments', () => {
  const bus = new mod.EventEmitter()
  const spy = fn()
  bus.on('greet', spy)
  bus.emit('greet', 'hi', 42)
  expect(spy).toHaveBeenCalledTimes(1)
  expect(spy).toHaveBeenCalledWith('hi', 42)
})

test('listeners run in the order they were added', () => {
  const bus = new mod.EventEmitter()
  const order = []
  bus.on('e', () => order.push('first'))
  bus.on('e', () => order.push('second'))
  bus.on('e', () => order.push('third'))
  bus.emit('e')
  expect(order).toEqual(['first', 'second', 'third'])
})

test('events are independent', () => {
  const bus = new mod.EventEmitter()
  const a = fn()
  const b = fn()
  bus.on('a', a)
  bus.on('b', b)
  bus.emit('a')
  expect(a).toHaveBeenCalledTimes(1)
  expect(b).toHaveBeenCalledTimes(0)
})

test('emit reports whether anyone was listening', () => {
  const bus = new mod.EventEmitter()
  expect(bus.emit('nobody')).toBe(false)
  bus.on('somebody', () => {})
  expect(bus.emit('somebody')).toBe(true)
})

test('off removes a listener', () => {
  const bus = new mod.EventEmitter()
  const keep = fn()
  const drop = fn()
  bus.on('e', keep)
  bus.on('e', drop)
  bus.off('e', drop)
  bus.emit('e')
  expect(keep).toHaveBeenCalledTimes(1)
  expect(drop).toHaveBeenCalledTimes(0)
  bus.off('e', () => {}) // removing an unknown listener is harmless
  bus.off('unknown-event', keep)
})

test('on returns an unsubscribe function', () => {
  const bus = new mod.EventEmitter()
  const spy = fn()
  const stop = bus.on('e', spy)
  expect(typeof stop).toBe('function')
  bus.emit('e')
  stop()
  bus.emit('e')
  expect(spy).toHaveBeenCalledTimes(1)
  expect(bus.emit('e')).toBe(false)
})

test('once fires a single time', () => {
  const bus = new mod.EventEmitter()
  const spy = fn()
  bus.once('e', spy)
  bus.emit('e', 1)
  bus.emit('e', 2)
  expect(spy).toHaveBeenCalledTimes(1)
  expect(spy).toHaveBeenCalledWith(1)
})

test('a once listener can be cancelled before it fires', () => {
  const bus = new mod.EventEmitter()
  const spy = fn()
  const stop = bus.once('e', spy)
  stop()
  bus.emit('e')
  expect(spy).toHaveBeenCalledTimes(0)
})

test('unsubscribing during emit does not skip other listeners', () => {
  const bus = new mod.EventEmitter()
  const order = []
  const stopFirst = bus.on('e', () => {
    order.push('first')
    stopFirst()
  })
  bus.on('e', () => order.push('second'))
  bus.on('e', () => order.push('third'))
  bus.emit('e')
  expect(order).toEqual(['first', 'second', 'third'])
  bus.emit('e')
  expect(order).toEqual(['first', 'second', 'third', 'second', 'third'])
})

test('two once listeners both fire', () => {
  const bus = new mod.EventEmitter()
  const a = fn()
  const b = fn()
  bus.once('e', a)
  bus.once('e', b)
  bus.emit('e')
  expect(a).toHaveBeenCalledTimes(1)
  expect(b).toHaveBeenCalledTimes(1)
})

test('separate emitters do not share listeners', () => {
  const one = new mod.EventEmitter()
  const two = new mod.EventEmitter()
  const spy = fn()
  one.on('e', spy)
  two.emit('e')
  expect(spy).toHaveBeenCalledTimes(0)
})
=== solution ===
export class EventEmitter {
  listeners = new Map() // event name -> array of listeners

  on(event, listener) {
    if (!this.listeners.has(event)) this.listeners.set(event, [])
    this.listeners.get(event).push(listener)
    return () => this.off(event, listener)
  }

  off(event, listener) {
    const list = this.listeners.get(event)
    if (!list) return
    // Replace the array instead of splicing it, so an emit in progress keeps its own copy.
    this.listeners.set(
      event,
      list.filter((l) => l !== listener),
    )
  }

  emit(event, ...args) {
    const list = this.listeners.get(event)
    if (!list || list.length === 0) return false
    // `list` is never mutated by off(), so removing during emit skips nobody.
    for (const listener of list) listener(...args)
    return true
  }

  once(event, listener) {
    const wrapper = (...args) => {
      this.off(event, wrapper)
      listener(...args)
    }
    return this.on(event, wrapper)
  }
}
=== notes ===
**Data structure**: a `Map` from event name to a list of listeners. Say that sentence first; the methods follow from it.

**The removal-during-emit bug**

If `off` uses `splice` and `emit` loops over the same array by index, removing the current listener shifts the next one into its slot and the loop skips it. Two fixes, either is fine:

- `off` builds a **new** array with `filter` (as here), so the loop in `emit` keeps iterating its own snapshot.
- or `emit` iterates over a copy: `for (const l of [...list])`.

`once` listeners remove themselves during emit, so this bug appears as soon as two `once` listeners are registered — the test for that exists for this reason.

**`once`** wraps the listener in a function that unsubscribes and then calls the original. Note that the wrapper is what is registered, so `off(event, originalListener)` will not find it; the returned unsubscribe function is the reliable way to cancel. Node solves this by storing the original on the wrapper (`wrapper.listener = listener`).

**Returning an unsubscribe function** from `on` is the modern shape, and it is exactly what `useEffect` cleanup wants:

```js
useEffect(() => bus.on('save', handleSave), [])
```

It is also the `subscribe` half of `useSyncExternalStore`.

**Follow-ups**: a wildcard event; error isolation (one throwing listener should not stop the others — wrap each call in `try/catch`); a `Set` instead of an array (deduplicates listeners, safe to delete during iteration).
