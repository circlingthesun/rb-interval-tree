import { copyFile, mkdir, rm, writeFile } from 'node:fs/promises'
import typescript from '@rollup/plugin-typescript'
import { rollup } from 'rollup'

await rm('dist', { recursive: true, force: true })
const bundle = await rollup({
  input: 'src/rb-interval-tree.ts',
  // Keep the ES5 output consumed by older browsers and Node versions.
  plugins: [
    typescript({
      target: 'ES5',
      ignoreDeprecations: '6.0',
      noEmitOnError: true,
    }),
  ],
})
try {
  for (const output of [
    { file: 'dist/rb-interval-tree.mjs', format: 'es' },
    { file: 'dist/rb-interval-tree.es5.js', format: 'es' },
    {
      file: 'dist/rb-interval-tree.umd.js',
      format: 'umd',
      name: 'rbIntervalTree',
      exports: 'default',
    },
  ]) {
    await bundle.write({ ...output, sourcemap: true })
  }
} finally {
  await bundle.close()
}

await copyFile(
  'dist/types/rb-interval-tree.d.ts',
  'dist/rb-interval-tree.d.mts',
)
await writeFile(
  'dist/rb-interval-tree.d.cts',
  "import IntervalTree from './types/rb-interval-tree.js'\nexport = IntervalTree\n",
)
// Preserve the default-export shape of the previous compiled CommonJS subpath.
await mkdir('dist/lib', { recursive: true })
await writeFile(
  'dist/lib/rb-interval-tree.js',
  "Object.defineProperty(exports, '__esModule', { value: true })\nexports.default = require('../rb-interval-tree.umd.js')\n",
)
