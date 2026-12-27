import type { EventName, Events } from './events.ts';

export type Listener<K extends EventName> = (data: Events[K]) => void;
/** Events without anything to say are sent with their name alone. */
type Sent<K extends EventName> = undefined extends Events[K] ? [data?: Events[K]] : [data: Events[K]];
export type Bus = {
  on<K extends EventName>(type: K, fn: Listener<K>): () => void;
  off<K extends EventName>(type: K, fn: Listener<K>): void;
  emit<K extends EventName>(type: K, ...data: Sent<K>): void;
};

export function createBus(): Bus {
  const map = new Map<EventName, Set<(data: unknown) => void>>();
  return {
    on(type, fn) { if (!map.has(type)) map.set(type, new Set()); map.get(type)!.add(fn as (data: unknown) => void); return () => map.get(type)!.delete(fn as (data: unknown) => void); },
    off(type, fn) { map.get(type)?.delete(fn as (data: unknown) => void); },
    emit(type, data?: unknown) { for (const fn of [...(map.get(type) ?? [])]) fn(data); },
  };
}
