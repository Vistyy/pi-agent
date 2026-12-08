import { copyFile, cp, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const libraries = {
  prints: { previous: 'photoswipe-542', repaired: 'photoswipe-544' },
  packing: { previous: 'sortable-1156', repaired: 'sortable-1157' }
};

export async function materialize(task, release, destination) {
  const vendor = libraries[task]?.[release];
  if (!vendor) throw Error(`Unknown subject: ${task} ${release}`);
  await mkdir(destination);
  await cp(path.join(here, 'fixtures', task), destination, { recursive: true });
  const files = task === 'prints'
    ? [['dist/umd/photoswipe.umd.min.js', 'vendor.js'], ['dist/photoswipe.css', 'vendor.css']]
    : [['Sortable.min.js', 'vendor.js']];
  for (const [source, target] of [...files, ['LICENSE', 'LICENSE']]) {
    await copyFile(path.join(here, 'node_modules', vendor, source), path.join(destination, target));
  }
}
