import { createHash } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = fileURLToPath(new URL('../', import.meta.url));
const { version, build } = JSON.parse(
  await readFile(path.join(root, 'package.json'), 'utf8'),
);
const output = path.resolve(root, build.directories.output);
const prefix = `${build.productName}-${version}-arm64`;
const files = [`${prefix}.dmg`, `${prefix}-mac.zip`];
const lines = [];

for (const file of files) {
  const hash = createHash('sha256');

  for await (const chunk of createReadStream(path.join(output, file))) {
    hash.update(chunk);
  }

  lines.push(`${hash.digest('hex')}  ${file}`);
}

// const label = version.includes('-')
//   ? version.slice(version.indexOf('-') + 1)
//   : version;
const checksumFile = path.join(output, `SHA256SUMS.txt`);

await writeFile(checksumFile, `${lines.join('\n')}\n`);
console.log(`Created ${path.relative(root, checksumFile)}`);
