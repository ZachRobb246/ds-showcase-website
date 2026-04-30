/** BSTTree — Binary Search Tree */
export class BSTTree {
  constructor() { this.root = null; this._size = 0; }
  size() { return this._size; }
  isEmpty() { return this.root === null; }

  insert(val) { this.root = this._insertBST(this.root, val); }
  _insertBST(node, val) {
    if (!node) { this._size++; return { val, left: null, right: null, id: this._size }; }
    if (val < node.val) node.left = this._insertBST(node.left, val);
    else if (val > node.val) node.right = this._insertBST(node.right, val);
    return node;
  }

  find(val) {
    let c = this.root;
    while (c) {
      if (val === c.val) return c;
      c = val < c.val ? c.left : c.right;
    }
    return null;
  }

  height() { return this._height(this.root); }
  _height(n) { return n ? 1 + Math.max(this._height(n.left), this._height(n.right)) : -1; }

  inorder() {
    const res = [];
    const walk = n => { if (n) { walk(n.left); res.push(n.val); walk(n.right); } };
    walk(this.root);
    return res;
  }

  snapshot(highlight = {}) {
    const nodes = [], edges = [];
    let nid = 0;
    const walk = (n, parent = null) => {
      if (!n) return;
      const id = nid++;
      n._id = id;
      nodes.push({ id, val: n.val, hl: highlight[n.val] || 'default' });
      if (parent !== null) edges.push({ from: parent, to: id });
      walk(n.left, id);
      walk(n.right, id);
    };
    walk(this.root);
    return { nodes, edges };
  }
}

export function bstSteps(tree, op, val) {
  const steps = [];
  const snap = (hl = {}, msg = '') =>
    steps.push({ kind: 'bst', snapshot: tree.snapshot(hl), msg, height: tree.height() });

  if (op === 'insert') {
    snap({}, `insert(${val})`);
    const path = [];
    let c = tree.root;
    while (c) {
      path.push(c.val);
      const hl = {};
      path.forEach(v => hl[v] = 'compare');
      snap(hl, val < c.val ? `${val} < ${c.val} → go left` : val > c.val ? `${val} > ${c.val} → go right` : `${val} already exists`);
      if (val === c.val) break;
      c = val < c.val ? c.left : c.right;
    }
    if (!c) {
      tree.insert(val);
      const hl2 = {};
      path.forEach(v => hl2[v] = 'compare');
      hl2[val] = 'found';
      snap(hl2, `Inserted ${val}`);
    }

  } else if (op === 'find') {
    snap({}, `find(${val})`);
    let c = tree.root;
    while (c) {
      const hl = { [c.val]: 'compare' };
      snap(hl, `Checking ${c.val}...`);
      if (val === c.val) { snap({ [c.val]: 'found' }, `Found ${val}!`); break; }
      c = val < c.val ? c.left : c.right;
    }
    if (!c) snap({}, `${val} not found`);

  } else if (op === 'sort') {
    snap({}, 'In-order traversal (sorted)');
    const sorted = [];
    const walkSnap = n => {
      if (!n) return;
      walkSnap(n.left);
      sorted.push(n.val);
      const hl = {};
      sorted.forEach(v => hl[v] = 'found');
      snap(hl, `In-order: [${sorted.join(', ')}]`);
      walkSnap(n.right);
    };
    walkSnap(tree.root);
  }

  return steps;
}

/** HeapTree — max-heap backed by 1-indexed array */
export class HeapTree {
  constructor() { this.heap = [null]; } // index 0 unused

  size() { return this.heap.length - 1; }
  isEmpty() { return this.size() === 0; }

  insert(val) {
    this.heap.push(val);
    this._swim(this.heap.length - 1);
  }

  peekMax() {
    if (this.isEmpty()) throw new RangeError('Empty heap');
    return this.heap[1];
  }

  deleteMax() {
    if (this.isEmpty()) throw new RangeError('Empty heap');
    const max = this.heap[1];
    this.heap[1] = this.heap[this.heap.length - 1];
    this.heap.pop();
    if (this.size() > 0) this._sink(1);
    return max;
  }

  heapSort() {
    const copy = [...this.heap];
    const out = [];
    const tmp = new HeapTree();
    tmp.heap = copy;
    while (tmp.size() > 0) out.unshift(tmp.deleteMax());
    return out;
  }

  _swim(k) {
    while (k > 1 && this.heap[Math.floor(k / 2)] < this.heap[k]) {
      [this.heap[k], this.heap[Math.floor(k / 2)]] = [this.heap[Math.floor(k / 2)], this.heap[k]];
      k = Math.floor(k / 2);
    }
  }

  _sink(k) {
    const n = this.size();
    while (2 * k <= n) {
      let j = 2 * k;
      if (j < n && this.heap[j] < this.heap[j + 1]) j++;
      if (this.heap[k] >= this.heap[j]) break;
      [this.heap[k], this.heap[j]] = [this.heap[j], this.heap[k]];
      k = j;
    }
  }

  arrayToTree() {
    const nodes = [], edges = [];
    const n = this.size();
    for (let i = 1; i <= n; i++) {
      nodes.push({ id: i - 1, val: this.heap[i], idx: i });
      if (i > 1) edges.push({ from: Math.floor(i / 2) - 1, to: i - 1 });
    }
    return { nodes, edges };
  }

  snapshot(hlIdx = -1, hlColor = 'compare') {
    const tree = this.arrayToTree();
    tree.nodes = tree.nodes.map(n => ({
      ...n,
      hl: n.idx === hlIdx ? hlColor : 'default',
    }));
    return { tree, array: this.heap.slice(), hlIdx };
  }
}

export function heapSteps(heap, op, val) {
  const steps = [];
  const snap = (hlIdx = -1, hlColor = 'compare', msg = '') =>
    steps.push({ kind: 'heap', snapshot: heap.snapshot(hlIdx, hlColor), msg, size: heap.size() });

  if (op === 'insert') {
    snap(-1, 'compare', `insert(${val})`);
    heap.heap.push(val);
    let k = heap.heap.length - 1;
    snap(k, 'insert', `Added ${val} at index ${k}`);
    while (k > 1 && heap.heap[Math.floor(k / 2)] < heap.heap[k]) {
      const parent = Math.floor(k / 2);
      snap(k, 'compare', `${heap.heap[k]} > parent ${heap.heap[parent]} → swim up`);
      [heap.heap[k], heap.heap[parent]] = [heap.heap[parent], heap.heap[k]];
      k = parent;
      snap(k, 'found', `Swapped → now at index ${k}`);
    }
    snap(k, 'found', `${val} in final position`);

  } else if (op === 'deleteMax') {
    if (heap.isEmpty()) return steps;
    const max = heap.heap[1];
    snap(1, 'target', `deleteMax() → max is ${max}`);
    heap.heap[1] = heap.heap[heap.heap.length - 1];
    heap.heap.pop();
    snap(1, 'compare', `Moved last element to root`);
    let k = 1;
    const n = heap.size();
    while (2 * k <= n) {
      let j = 2 * k;
      if (j < n && heap.heap[j] < heap.heap[j + 1]) j++;
      if (heap.heap[k] >= heap.heap[j]) { snap(k, 'found', `Heap restored`); break; }
      snap(j, 'compare', `${heap.heap[k]} < child ${heap.heap[j]} → sink down`);
      [heap.heap[k], heap.heap[j]] = [heap.heap[j], heap.heap[k]];
      k = j;
      snap(k, 'found', `Swapped → now at index ${k}`);
    }
    snap(-1, 'default', `Removed max ${max}`);

  } else if (op === 'sort') {
    snap(-1, 'default', 'Heap Sort — extracting max repeatedly');
    const tmp = new HeapTree();
    tmp.heap = [...heap.heap];
    const sorted = [];
    while (tmp.size() > 0) {
      const m = tmp.deleteMax();
      sorted.unshift(m);
      const s = tmp.snapshot();
      steps.push({ kind: 'heapsort', snapshot: s, sorted: sorted.slice(), msg: `Extracted ${m} → sorted: [${sorted.join(', ')}]`, size: tmp.size() });
    }
  }

  return steps;
}
