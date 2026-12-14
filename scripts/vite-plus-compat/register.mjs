// Gives oxfmt and oxlint the `vite-plus` APIs they load `vite.config.*` with, on a `vite-plus` too old to have them.
//
// Vite+ pins the oxfmt and oxlint it runs, but CI pairs the latest ones with each repo's `vite-plus`.
// - `vite-plus/config`'s `loadUserConfig` (since oxc-project/oxc#30759, `vite-plus` >= 1.10.0):
//   `./vite-plus-config.mjs`, which reads the whole config through `vite-plus` instead
// - `vite-plus`'s `resolveConfigFromFile` (since oxc-project/oxc#28801, `vite-plus` >= 1.5.0):
//   `./vite-plus.mjs`, which falls back to `resolveConfig`, the API used before that PR
//
// Usage: `NODE_OPTIONS="--import <this file>"`
// - A no-op with `vite-plus` >= 1.10.0; remove once every repo is there
import { registerHooks } from "node:module";

const WRAPPERS = {
  "vite-plus": new URL("./vite-plus.mjs", import.meta.url).href,
  "vite-plus/config": new URL("./vite-plus-config.mjs", import.meta.url).href,
};
const WRAPPER_URLS = Object.values(WRAPPERS);

registerHooks({
  resolve(specifier, context, next) {
    if (!Object.hasOwn(WRAPPERS, specifier)) return next(specifier, context);
    const wrapper = WRAPPERS[specifier];

    const parent = context.parentURL ?? "";
    // A wrapper's own imports: resolve from where oxfmt or oxlint imported it
    if (WRAPPER_URLS.some((url) => parent.startsWith(`${url}?`))) {
      const from = new URL(parent).searchParams.get("from");
      return next(specifier, { ...context, parentURL: from });
    }
    if (!/\/node_modules\/(oxfmt|oxlint)\//.test(parent)) return next(specifier, context);

    if (specifier === "vite-plus/config") {
      // `vite-plus` >= 1.10.0 has it: use it as is
      try {
        return next(specifier, context);
      } catch (err) {
        if (err?.code !== "ERR_PACKAGE_PATH_NOT_EXPORTED") throw err;
      }
    }
    return { url: `${wrapper}?from=${encodeURIComponent(parent)}`, shortCircuit: true };
  },
});
