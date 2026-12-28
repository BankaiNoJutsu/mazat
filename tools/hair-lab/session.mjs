// This Node-only hook swaps one ESM dependency of the VRM exporter's
// install step in this process. It never replaces files or registers
// catalog IDs. Everything else (including every stock control) uses Mazat.
import { registerHooks } from "node:module";
import { AsyncLocalStorage } from "node:async_hooks";

const consumer = new URL("../../src/detailed/hair/bridge/install.js", import.meta.url).href;
const alternate = new URL("./mount.mjs", import.meta.url).href;
export const study = new AsyncLocalStorage();
registerHooks({
  resolve(specifier, context, next) {
    if (context.parentURL === consumer && specifier === "../wear.js")
      return { url: alternate, shortCircuit: true };
    return next(specifier, context);
  },
});
