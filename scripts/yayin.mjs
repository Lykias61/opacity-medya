import { copyFile, mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const output = 'dist';
await mkdir(output, { recursive: true });
for (const name of await readdir('.')) {
  if (!/\.(html|css|js)$/.test(name)) continue;
  const source = await readFile(name, 'utf8');
  await writeFile(join(output, name), source.normalize('NFC'));
}

for (const dir of ['assets', 'logolar', 'videolar']) {
  const destination = join(output, dir);
  await mkdir(destination, { recursive: true });
  for (const file of await readdir(dir, { withFileTypes: true })) {
    if (!file.isFile() || file.name.startsWith('.')) continue;
    if (dir === 'videolar' && (!file.name.endsWith('.mp4') || ['studyo-seckisi.mp4', 'marka-hikayeleri.mp4'].includes(file.name))) continue;
    await copyFile(join(dir, file.name), join(destination, file.name.normalize('NFC')));
  }
}
