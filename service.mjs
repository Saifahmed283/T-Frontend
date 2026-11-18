// @ts-check
import node from "@prisma/composer/node";
import { compute } from "@prisma/composer-prisma-cloud";

/**
 * The app's single service: a Bun static server for the prerendered site.
 *
 * `vike build` writes the prerendered tree to `dist/client` and the build
 * bundles this server to `dist/server/index.js`, so the shipped build output
 * is the whole `dist` directory — the server and the files it serves travel
 * together, and the entry inside it is what Compute boots with Bun. The
 * server imports this declaration to read its reserved port.
 */
export default compute({
  name: "terramorph-frontend",
  deps: {},
  build: node({ module: import.meta.url, dir: "dist", entry: "server/index.js" }),
});
