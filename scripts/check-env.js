#!/usr/bin/env node
/* Fail fast on unsupported Node and warn for cloud-synced dev paths. */
const semverMajor = parseInt(process.versions.node.split('.')[0], 10);
if (semverMajor !== 20) {
  console.error(
    `\n❌ Unsupported Node version: v${process.versions.node}. ` +
    `This app is pinned to Node 20.x. Use nvm: \n` +
    `  nvm install 20 && nvm use 20\n`
  );
  process.exit(1);
}

const cwd = process.cwd();
const cloudHints = [
  'Mobile Documents',          // iCloud
  'com~apple~CloudDocs',       // iCloud
  'Dropbox',
  'OneDrive'
];
if (cloudHints.some(h => cwd.includes(h))) {
  console.warn(
    `\n⚠️  Detected cloud-synced directory:\n  ${cwd}\n` +
    `Avoid developing from iCloud/Dropbox/OneDrive. ` +
    `These can offload files in node_modules and break Next.js. ` +
    `Move the project to a local path (e.g., ~/code/kairos).\n`
  );
}

