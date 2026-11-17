/* Shared "is the Morphe chat open?" flag. The widget owns the real state and
   publishes it here; the homepage section rail reads it so the two never
   compete for the same corner of the screen. */

type Listener = (open: boolean) => void;

let open = false;
const listeners = new Set<Listener>();

export const chatOpenStore = {
  get: () => open,

  set: (next: boolean) => {
    if (open === next) return;
    open = next;
    listeners.forEach((listener) => listener(open));
  },

  subscribe: (listener: Listener) => {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
};
