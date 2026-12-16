const memory = new Map<string, string>();

// Web is only a development target. The browser manages its own origin storage.
export const authStorage = {
  getItem: (key: string) => Promise.resolve(typeof localStorage === 'undefined' ? memory.get(key) ?? null : localStorage.getItem(key)),
  setItem: (key: string, value: string) => {
    if (typeof localStorage === 'undefined') memory.set(key, value);
    else localStorage.setItem(key, value);
    return Promise.resolve();
  },
  removeItem: (key: string) => {
    if (typeof localStorage === 'undefined') memory.delete(key);
    else localStorage.removeItem(key);
    return Promise.resolve();
  },
};
