import {copyFile, mkdir} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';

const destination = process.argv[2];
if (!destination) throw Error('Specify a preview output directory.');
const source = fileURLToPath(new URL('.', import.meta.url));
await mkdir(destination, {recursive: true});
await Promise.all([
  ...['index.html', 'expense.css'].map(file => copyFile(path.join(source, file), path.join(destination, file))),
  build({
    entryPoints: [path.join(source, 'expense.js')],
    outfile: path.join(destination, 'expense.js'),
    bundle: true,
    format: 'esm',
    target: 'safari16',
  }),
]);
