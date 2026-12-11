# rb-interval-tree

A balanced red-black interval tree for JavaScript and TypeScript. It indexes comparable endpoints, including numbers and consistently formatted UTC timestamp strings. Searches skip subtrees whose intervals fall entirely outside the requested range.

```sh
npm install rb-interval-tree
```

```js
import IntervalTree from 'rb-interval-tree'
// CommonJS also supports: const IntervalTree = require('rb-interval-tree')

const tree = new IntervalTree()
tree.insert(4, 7, 'busy')
tree.search(5, 10) // [[4, 7, 'busy']]
tree.search(7, 10) // []
tree.remove('busy')
```

An interval ending where another begins does not overlap it. Search returns
`[start, end, value]` tuples in ascending end order. Use a distinct value for
each insertion to support removal by value. Multiple values can share a time range.

`tree.copy()` copies the index and shares its values. Pass a callback such as
`tree.copy(value => ({ ...value }))` to copy object values as well.
`tree.visit((value, start, end) => …)` traverses the tree in order.
In TypeScript, `new IntervalTree<number, string>()` specifies the endpoint and value types.

For standalone browser scripts, the UMD build in `dist/rb-interval-tree.umd.js`
exposes the constructor as `rbIntervalTree`.
