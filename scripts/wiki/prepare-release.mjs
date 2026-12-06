/**
 * Run only after selecting articles for publication. Does not publish or deploy.
 *
 * Reads the channel's allowlist and writes its snapshot: content/wiki for
 * production, content/wiki/staging with NDG_WIKI_CHANNEL=staging for the
 * protected preview on the `staging` branch.
 */
import fs from "node:fs";
import path from "node:path";
import { channel, channelDir, compileContent, refuseUnresolved } from "./content.mjs";
const release = JSON.parse(
  fs.readFileSync(path.join(channelDir, "release.json"), "utf8")
);
const content = compileContent({ fromSources: true });
refuseUnresolved(content);
const output = path.join(channelDir, "published.json");
fs.writeFileSync(
  output,
  JSON.stringify({ sourceFiles: release.articles, content }, null, 2) + "\n"
);
console.log(
  `Prepared ${content.articles.length} ${channel} articles. Review ${output} before committing; no deployment performed.`
);
