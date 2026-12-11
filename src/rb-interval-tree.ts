enum Direction {
  LEFT,
  RIGHT,
}

enum Color {
  RED,
  BLACK,
}

function color(node: { color: Color } | null) {
  return node?.color ?? Color.BLACK
}

function requiredNode<T>(node: T | null): T {
  if (node === null) throw new Error('Invalid red-black tree structure')
  return node
}

class ITNode<RangeType, ValueType> {
  parent: ITNode<RangeType, ValueType> | null
  right: ITNode<RangeType, ValueType> | null
  left: ITNode<RangeType, ValueType> | null
  color: Color
  min: RangeType
  max: RangeType
  start: RangeType
  end: RangeType
  value: ValueType

  constructor(
    start: RangeType,
    end: RangeType,
    value: ValueType,
    color: Color = Color.RED,
  ) {
    this.parent = null
    this.right = null
    this.left = null
    this.color = color
    this.min = start
    this.max = end
    this.start = start
    this.end = end
    this.value = value
  }

  getChild(currentDir: Direction): ITNode<RangeType, ValueType> | null {
    return currentDir ? this.right : this.left
  }

  setChild(currentDir: Direction, val: ITNode<RangeType, ValueType> | null) {
    this[currentDir ? 'right' : 'left'] = val
    if (val) {
      val.parent = this
    }
  }

  updateMax() {
    this.min = this.start
    this.max = this.end

    if (this.left && this.left.min < this.min) {
      this.min = this.left.min
    }

    if (this.right && this.right.min < this.min) {
      this.min = this.right.min
    }

    if (this.left && this.left.max > this.max) {
      this.max = this.left.max
    }

    if (this.right && this.right.max > this.max) {
      this.max = this.right.max
    }

    if (this.parent) {
      this.parent.updateMax()
    }
  }
}

export default class IntervalTree<RangeType, ValueType> {
  size = 0
  root: ITNode<RangeType, ValueType> | null = null
  valueMap = new Map<ValueType, ITNode<RangeType, ValueType>>()

  fixInsert(node: ITNode<RangeType, ValueType> | null) {
    if (!node) return
    let parent = node.parent
    if (!parent) {
      node.color = Color.BLACK
      return
    }
    if (parent.color === Color.BLACK) return

    // A red parent is never the root.
    const grandparent = requiredNode(parent.parent)
    const parentSide =
      grandparent.right === parent ? Direction.RIGHT : Direction.LEFT
    const uncle =
      parentSide === Direction.RIGHT ? grandparent.left : grandparent.right
    if (uncle?.color === Color.RED) {
      parent.color = Color.BLACK
      uncle.color = Color.BLACK
      grandparent.color = Color.RED
      this.fixInsert(grandparent)
      return
    }

    const nodeSide = parent.right === node ? Direction.RIGHT : Direction.LEFT
    if (nodeSide !== parentSide) {
      this.rotate(parent, parentSide)
      parent = node
    }
    parent.color = Color.BLACK
    grandparent.color = Color.RED
    this.rotate(
      grandparent,
      parentSide === Direction.LEFT ? Direction.RIGHT : Direction.LEFT,
    )
  }

  rotate(node: ITNode<RangeType, ValueType>, direction: Direction) {
    const parent = node.parent
    const pivot = requiredNode(
      node.getChild(!direction ? Direction.RIGHT : Direction.LEFT),
    )

    node.setChild(
      !direction ? Direction.RIGHT : Direction.LEFT,
      pivot.getChild(direction),
    )
    pivot.setChild(direction, node)

    if (parent) {
      parent.setChild(
        parent.right === node ? Direction.RIGHT : Direction.LEFT,
        pivot,
      )
    } else {
      this.root = pivot
      this.root.parent = null
    }

    node.updateMax()
  }

  insert(start: RangeType, end: RangeType, value: ValueType) {
    if (this.valueMap.has(value)) {
      console.warn('Duplicate insert', value)
    }

    const newNode = new ITNode<RangeType, ValueType>(start, end, value)

    if (!this.root) {
      this.root = newNode
      this.root.color = Color.BLACK
      this.size++
    } else {
      let lastNode = this.root
      while (true) {
        const direction =
          newNode.end > lastNode.end ? Direction.RIGHT : Direction.LEFT
        const currentNode = lastNode.getChild(direction)
        if (currentNode === null) {
          lastNode.setChild(direction, newNode)
          this.size++
          break
        } else {
          lastNode = currentNode
        }
      }
    }

    this.fixInsert(newNode)
    newNode.updateMax()
    this.valueMap.set(value, newNode)
    return newNode
  }

  fixDelete(
    node: ITNode<RangeType, ValueType> | null,
    parent: ITNode<RangeType, ValueType> | null,
  ) {
    if (parent === null) {
      return
    }

    // The double-black node has a sibling while rebalancing a valid tree.
    let sibling = requiredNode(
      parent.right === node ? parent.left : parent.right,
    )

    if (color(sibling) === Color.RED) {
      parent.color = Color.RED
      sibling.color = Color.BLACK
      this.rotate(
        parent,
        parent.right === node ? Direction.RIGHT : Direction.LEFT,
      )
      this.fixDelete(node, parent)
    } else if (
      color(parent) === Color.BLACK &&
      color(sibling) === Color.BLACK &&
      color(sibling.left) === Color.BLACK &&
      color(sibling.right) === Color.BLACK
    ) {
      sibling.color = Color.RED
      this.fixDelete(parent, parent.parent)
    } else if (
      color(parent) === Color.RED &&
      color(sibling) === Color.BLACK &&
      color(sibling.left) === Color.BLACK &&
      color(sibling.right) === Color.BLACK
    ) {
      sibling.color = Color.RED
      parent.color = Color.BLACK
    } else {
      if (color(sibling) === Color.BLACK) {
        if (
          node === parent.left &&
          color(sibling.right) === Color.BLACK &&
          sibling.left?.color === Color.RED
        ) {
          sibling.color = Color.RED
          sibling.left.color = Color.BLACK
          this.rotate(sibling, Direction.RIGHT)
        } else if (
          node === parent.right &&
          color(sibling.left) === Color.BLACK &&
          sibling.right?.color === Color.RED
        ) {
          sibling.color = Color.RED
          sibling.right.color = Color.BLACK
          this.rotate(sibling, Direction.LEFT)
        }
      }

      sibling = requiredNode(parent.right === node ? parent.left : parent.right)

      sibling.color = color(parent)
      parent.color = Color.BLACK

      requiredNode(
        sibling.getChild(
          node === parent.left ? Direction.RIGHT : Direction.LEFT,
        ),
      ).color = Color.BLACK
      this.rotate(
        parent,
        node === parent.right ? Direction.RIGHT : Direction.LEFT,
      )
    }
  }

  remove(value: ValueType) {
    if (this.root === null) {
      return
    }

    let node = this.valueMap.get(value)

    if (!node) {
      console.warn('Cannot find: ', value)
      return
    }

    if (node.right && node.left) {
      let replacement = node.left
      // Find Direction.RIGHT most node, Direction.RIGHT most node should have no Direction.RIGHT child
      while (true) {
        if (replacement.right === null) {
          break
        }
        replacement = replacement.right
      }

      // swap in placeholder
      const placeholder = new ITNode<RangeType, ValueType>(
        replacement.start,
        replacement.end,
        replacement.value,
        replacement.color,
      )
      const previousParent = requiredNode(replacement.parent)
      previousParent.setChild(
        previousParent.right === replacement ? Direction.RIGHT : Direction.LEFT,
        placeholder,
      )
      placeholder.setChild(Direction.LEFT, replacement.left)

      // assign new children
      replacement.setChild(Direction.LEFT, node.left)
      replacement.setChild(Direction.RIGHT, node.right)

      replacement.color = node.color

      if (node.parent) {
        node.parent.setChild(
          node.parent.right === node ? Direction.RIGHT : Direction.LEFT,
          replacement,
        )
      } else {
        this.root = replacement
        this.root.parent = null
      }

      // node placeholder is the new deletion target
      node = placeholder
    }

    const child = node.right || node.left

    if (node.parent) {
      node.parent.setChild(
        node.parent.right === node ? Direction.RIGHT : Direction.LEFT,
        child,
      )
    } else {
      this.root = child
      if (child) {
        child.parent = null
      }
    }

    if (color(node) === Color.BLACK) {
      if (child?.color === Color.RED) {
        child.color = Color.BLACK
      } else {
        this.fixDelete(child, node.parent)
      }
    }

    ;(child ?? node.parent)?.updateMax()

    this.valueMap.delete(value)
    this.size--
  }

  /** Return intervals that overlap the query, excluding touching endpoints. */
  search(start: RangeType, end: RangeType) {
    const results: [RangeType, RangeType, ValueType][] = []
    function searchRecursive(node: ITNode<RangeType, ValueType> | null) {
      if (!node || node.max <= start || node.min >= end) {
        return
      }

      if (node.left !== null) {
        searchRecursive(node.left)
      }

      if (node.start < end && node.end > start) {
        results.push([node.start, node.end, node.value])
      }

      if (node.right !== null) {
        searchRecursive(node.right)
      }
    }

    searchRecursive(this.root)
    return results
  }

  copy(valueCopier = (v: ValueType) => v) {
    // Build copy with same values
    const newTree = new IntervalTree<RangeType, ValueType>()
    newTree.size = this.size
    newTree.root = copyRecursive(this.root)

    function copyRecursive(
      original: ITNode<RangeType, ValueType> | null,
      copyParent: ITNode<RangeType, ValueType> | null = null,
    ): ITNode<RangeType, ValueType> | null {
      if (original === null) {
        return null
      }

      const copy = new ITNode<RangeType, ValueType>(
        original.start,
        original.end,
        valueCopier(original.value),
      )
      copy.color = original.color
      copy.min = original.min
      copy.max = original.max
      copy.parent = copyParent

      newTree.valueMap.set(copy.value, copy)

      if (original.left) {
        copy.left = copyRecursive(original.left, copy)
      }

      if (original.right) {
        copy.right = copyRecursive(original.right, copy)
      }

      return copy
    }

    return newTree
  }

  visit(visitor: (v: ValueType, s: RangeType, end: RangeType) => void) {
    visitRecurse(this.root)

    function visitRecurse(node: ITNode<RangeType, ValueType> | null) {
      if (node === null) {
        return
      }
      visitRecurse(node.left)
      visitor(node.value, node.start, node.end)
      visitRecurse(node.right)
    }
  }
}
