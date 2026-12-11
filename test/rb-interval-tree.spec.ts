import { describe, expect, it } from 'vitest'
import IntervalTree from '../src/rb-interval-tree'

describe('Interval tree', () => {
  it.each([
    [3, 5],
    [5, 6],
    [6, 10],
    [0, 10],
  ])('finds overlap from %i to %i', (start, end) => {
    const tree = new IntervalTree<number, string>()
    tree.insert(4, 7, 'foo')
    expect(tree.search(start, end)).toEqual([[4, 7, 'foo']])
  })

  it('should prune later intervals when searching near the start', () => {
    const index = new IntervalTree<number, number>()
    const count = 4096
    for (let i = 0; i < count; i++) {
      index.insert(i, i + 1, i)
    }

    // Count endpoint reads so this regression is independent of machine speed.
    let reads = 0
    index.valueMap.forEach((node) => {
      const start = node.start
      Object.defineProperty(node, 'start', {
        get() {
          reads++
          return start
        },
      })
    })
    expect(index.search(0, 1)).toEqual([[0, 1, 0]])
    expect(reads).toBeLessThan(64)
  })

  it('should keep nested overlaps after copies, removals and rotations', () => {
    const index = new IntervalTree<number, string>()
    index.insert(10, 20, 'middle')
    index.insert(8, 15, 'left')
    index.insert(0, 30, 'outer')
    index.insert(0, 30, 'duplicate')
    const copy = index.copy()
    const matches = () =>
      copy
        .search(1, 8)
        .map((hit) => hit[2])
        .sort()
    expect(matches()).toEqual(['duplicate', 'outer'])
    copy.remove('middle')
    expect(matches()).toEqual(['duplicate', 'outer'])
    copy.remove('outer')
    expect(matches()).toEqual(['duplicate'])
    copy.remove('duplicate')
    expect(matches()).toEqual([])
    copy.insert(0, 5, 'early')
    copy.insert(2, 4, 'nested')
    expect(matches()).toEqual(['early', 'nested'])
    expect(index.search(1, 8)).toHaveLength(2)
  })

  it('removes values and tolerates missing entries', () => {
    const tree = new IntervalTree<number, string>()
    tree.insert(4, 7, 'foo')
    tree.remove('bar')
    expect(tree.search(0, 10)).toEqual([[4, 7, 'foo']])
    tree.remove('foo')
    tree.remove('bar')
    expect(tree.search(0, 10)).toEqual([])
  })

  it('should handle many insertions and deletions', () => {
    const tree = new IntervalTree<number, string>()
    tree.insert(2240, 2456, '1')
    tree.insert(3104, 3320, '2')
    tree.insert(3968, 4184, '3')
    tree.insert(4832, 5048, '4')
    tree.insert(5696, 5912, '5')
    tree.insert(2252, 2270, '6')

    expect(tree.search(0, 6000).length).toEqual(6)
    expect(tree.search(5000, 6000).length).toEqual(2)

    tree.remove('1')
    tree.remove('2')
    tree.remove('3')
    tree.remove('4')
    tree.remove('5')
    tree.remove('6')

    expect(tree.search(0, 6000).length).toEqual(0)
  })

  it('should preserve search bounds while removing sorted intervals', () => {
    const index = new IntervalTree<number, number>()
    for (let i = 0; i < 32; i++) {
      index.insert(i, i + 1, i)
    }
    for (let i = 0; i < 32; i++) {
      index.remove(i)
      expect(index.search(0, i + 1)).toEqual([])
      expect(index.search(i + 1, 32)).toHaveLength(31 - i)
    }
  })

  it('copies values and visits them in end order', () => {
    const tree = new IntervalTree<number, string>()
    tree.insert(5, 9, 'late')
    tree.insert(3, 7, 'early')
    const copy = tree.copy((value) => value.toUpperCase())
    const visited: string[] = []
    copy.visit((value) => visited.push(value))
    expect(visited).toEqual(['EARLY', 'LATE'])
    expect(tree.search(3, 4)).toEqual([[3, 7, 'early']])
  })

  it('matches a linear scan through insertions and removals', () => {
    const tree = new IntervalTree<number, number>()
    const entries = new Map<number, [number, number]>()
    let seed = 37123
    function pick(limit: number) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
      return seed % limit
    }
    for (let id = 0; id < 1500; id++) {
      if (!entries.size || pick(10) < 6) {
        const start = pick(80)
        const end = start + 1 + pick(25)
        tree.insert(start, end, id)
        entries.set(id, [start, end])
      } else {
        const value = [...entries.keys()][pick(entries.size)]
        tree.remove(value)
        entries.delete(value)
      }

      const from = pick(80)
      const until = from + 1 + pick(15)
      const expected = [...entries]
        .filter(([, [start, end]]) => start < until && from < end)
        .map(([value]) => value)
      expect(
        tree
          .search(from, until)
          .map((hit) => hit[2])
          .sort((a, b) => a - b),
      ).toEqual(expected)
    }
  })
})
