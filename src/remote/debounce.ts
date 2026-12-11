export type Debounce<T> = {
  push: (v: T) => void;
  flush: () => void;
  cancel: () => void;
};

/** Dernière valeur gagnante. `cancel` empêche tout envoi après perte de liaison. */
export function creerDebounce<T>(ms: number, fn: (v: T) => void): Debounce<T> {
  let timer: ReturnType<typeof setTimeout> | null = null;
  let last: T | undefined;
  let has = false;
  return {
    push(v: T) {
      last = v;
      has = true;
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => {
        timer = null;
        if (!has) return;
        has = false;
        fn(last as T);
      }, ms);
    },
    flush() {
      if (timer) {
        clearTimeout(timer);
        timer = null;
      }
      if (!has) return;
      has = false;
      fn(last as T);
    },
    cancel() {
      if (timer) clearTimeout(timer);
      timer = null;
      has = false;
    },
  };
}
