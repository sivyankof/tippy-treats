import type { PerfPart } from '../../data/debug/perf';

/** Objects of the run and menu screens that belong to a part `?perf=1` can hide (each part marks its own). */
const marks = new WeakMap<object, PerfPart>();

/** Tells the benchmark which part an object is: a WeakMap entry, nothing else changes. */
export function markPerfPart(object: object, part: PerfPart): void {
  marks.set(object, part);
}

/** Marks every object of `objects` as `part`. */
export function markPerfParts(objects: readonly object[], part: PerfPart): void {
  for (const object of objects) marks.set(object, part);
}

/** The part an object was marked as, `undefined` when none. */
export function perfPartOf(object: object): PerfPart | undefined {
  return marks.get(object);
}
