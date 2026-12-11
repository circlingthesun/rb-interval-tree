import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { test } from 'node:test'
import { runInNewContext } from 'node:vm'

test('the published tarball supports CommonJS, ESM, TypeScript, and browser scripts', async (t) => {
  const dir = await mkdtemp(join(tmpdir(), 'rb-interval-tree-package-'))
  t.after(() => rm(dir, { recursive: true, force: true }))
  const npm = (...args) =>
    execFileSync(process.execPath, [process.env.npm_execpath, ...args], {
      encoding: 'utf8',
    })
  const [{ filename }] = JSON.parse(
    npm('pack', '--json', '--pack-destination', dir, '--silent'),
  )
  await writeFile(join(dir, 'package.json'), '{"private":true}')
  npm(
    'install',
    '--prefix',
    dir,
    '--offline',
    '--ignore-scripts',
    '--no-audit',
    '--no-fund',
    join(dir, filename),
  )

  for (const [extension, load, declaration] of [
    [
      'mts',
      "import IntervalTree from 'rb-interval-tree'",
      "import IntervalTree from 'rb-interval-tree'",
    ],
    [
      'cts',
      "const IntervalTree = require('rb-interval-tree')",
      "import IntervalTree = require('rb-interval-tree')",
    ],
  ]) {
    const code = 'const tree = new IntervalTree(); tree.insert(0, 5, "busy");'
    execFileSync(
      process.execPath,
      [
        '--input-type',
        extension === 'mts' ? 'module' : 'commonjs',
        '-e',
        `${load}; ${code} if (tree.copy().search(1, 2)[0][2] !== 'busy' || tree.search(5, 6).length) throw Error('overlap')`,
      ],
      { cwd: dir },
    )
    await writeFile(
      join(dir, `consumer.${extension}`),
      `${declaration}
const tree = new IntervalTree<number, string>()
const hits: [number, number, string][] = tree.copy().search(1, 2)
// @ts-expect-error The copy retains the original value type.
tree.copy().insert(1, 2, false)
`,
    )
  }
  execFileSync(
    process.execPath,
    [
      resolve('node_modules/typescript/bin/tsc'),
      '--strict',
      '--noEmit',
      '--module',
      'NodeNext',
      'consumer.mts',
      'consumer.cts',
    ],
    { cwd: dir },
  )
  const browser = {}
  runInNewContext(
    await readFile(
      join(dir, 'node_modules/rb-interval-tree/dist/rb-interval-tree.umd.js'),
      'utf8',
    ),
    browser,
  )
  const tree = new browser.rbIntervalTree()
  tree.insert(4, 7, 'busy')
  assert.equal(tree.search(5, 6)[0][2], 'busy')
})
