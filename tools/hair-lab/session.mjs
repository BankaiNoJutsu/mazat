// Only the local study process can supply an unbaked guide. The editor
// and downloads never import this module or the studio recipes.
import { registerHooks } from "node:module";
import { AsyncLocalStorage } from "node:async_hooks";

const consumer = new URL("../../src/detailed/hair/bridge/install.js", import.meta.url).href;
const alternate = new URL("./mount.mjs", import.meta.url).href;
export const study = new AsyncLocalStorage();
registerHooks({
  resolve(specifier, context, next) {
    if (context.parentURL === consumer && ["../wear.js", "../guide.js", "../bind.js"].includes(specifier))
      return { url: alternate, shortCircuit: true };
    return next(specifier, context);
  },
});
