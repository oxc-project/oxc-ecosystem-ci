// See `./register.mjs`
// `vite-plus/config` for a `vite-plus` < 1.10.0: reads the whole config, as oxfmt and oxlint did before oxc-project/oxc#30759
import * as vitePlus from "vite-plus";

export async function loadUserConfig({ configFile }) {
  const config = vitePlus.resolveConfigFromFile
    ? await vitePlus.resolveConfigFromFile(configFile)
    : await vitePlus.resolveConfig({ configFile }, "build");
  return { config };
}
