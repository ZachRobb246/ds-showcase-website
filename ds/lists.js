/** ArrayList — dynamic array with explicit capacity tracking */
export class ArrayList {
  constructor(initialCapacity = 8) {
    this.capacity = initialCapacity;
    this.data = new Array(initialCapacity).fill(null);
    this.count = 0;
  }

  size() { return this.count; }
  isEmpty() { return this.count === 0; }
  getCapacity() { return this.capacity; }

  _expand() {
    this.capacity *= 2;
    const next = new Array(this.capacity).fill(null);
    for (let i = 0; i < this.count; i++) next[i] = this.data[i];
    this.data = next;
  }

  _shrink() {
    if (this.capacity <= 8) return;
    this.capacity = Math.max(8, Math.floor(this.capacity / 2));
    const next = new Array(this.capacity).fill(null);
    for (let i = 0; i < this.count; i++) next[i] = this.data[i];
    this.data = next;
  }

  get(index) {
    if (index < 0 || index >= this.count) throw new RangeError('Index out of bounds');
    return this.data[index];
  }

  set(index, val) {
    if (index < 0 || index >= this.count) throw new RangeError('Index out of bounds');
    this.data[index] = val;
  }

  add(item, index = null) {
    if (index === null) index = this.count;
    if (index < 0 || index > this.count) throw new RangeError('Index out of bounds');
    const resized = this.count === this.capacity;
    if (resized) this._expand();
    for (let i = this.count; i > index; i--) this.data[i] = this.data[i - 1];
    this.data[index] = item;
    this.count++;
    return resized;
  }

  remove(index = null) {
    if (index === null) index = this.count - 1;
    if (this.isEmpty()) throw new RangeError('List is empty');
    if (index < 0 || index >= this.count) throw new RangeError('Index out of bounds');
    const item = this.data[index];
    for (let i = index; i < this.count - 1; i++) this.data[i] = this.data[i + 1];
    this.data[this.count - 1] = null;
    this.count--;
    const resized = this.count > 0 && this.count <= Math.floor(this.capacity / 4) && this.capacity > 8;
    if (resized) this._shrink();
    return { item, resized };
  }

  snapshot() {
    return { data: this.data.slice(), count: this.count, capacity: this.capacity };
  }
}

/** Steps for animated ArrayList operations */
export function arrayListSteps(list, op, ...args) {
  const steps = [];

  const snap = (highlight = null, msg = '') => {
    steps.push({ kind: 'arraylist', snapshot: list.snapshot(), highlight, msg });
  };

  if (op === 'add') {
    const [val, idx] = args;
    const index = idx !== undefined ? idx : list.count;
    snap(null, `add(${val}) at index ${index}`);
    if (list.count === list.capacity) {
      list._expand();
      snap({ type: 'resize', val }, `Capacity expanded to ${list.capacity}`);
    }
    for (let i = list.count; i > index; i--) {
      list.data[i] = list.data[i - 1];
      snap({ type: 'shift', idx: i - 1 }, `Shifting index ${i - 1} → ${i}`);
    }
    list.data[index] = val;
    list.count++;
    snap({ type: 'insert', idx: index }, `Inserted ${val} at index ${index}`);

  } else if (op === 'remove') {
    const index = args[0] !== undefined ? args[0] : list.count - 1;
    if (list.isEmpty() || index >= list.count) return steps;
    snap({ type: 'target', idx: index }, `Removing index ${index} (${list.data[index]})`);
    const removed = list.data[index];
    for (let i = index; i < list.count - 1; i++) {
      list.data[i] = list.data[i + 1];
      snap({ type: 'shift', idx: i }, `Shifting index ${i + 1} left`);
    }
    list.data[list.count - 1] = null;
    list.count--;
    snap(null, `Removed ${removed}`);
    if (list.count > 0 && list.count <= Math.floor(list.capacity / 4) && list.capacity > 8) {
      list._shrink();
      snap({ type: 'resize' }, `Shrinking capacity to ${list.capacity}`);
    }

  } else if (op === 'get') {
    const index = args[0];
    snap(null, `get(${index})`);
    for (let i = 0; i <= index; i++) {
      snap({ type: 'traverse', idx: i }, i === index ? `Found ${list.data[i]} at index ${i}` : `Checking index ${i}...`);
    }
  }

  return steps;
}

/** SinglyLinkedList */
export class SinglyLinkedList {
  constructor() { this.head = null; this.tail = null; this._n = 0; }
  size() { return this._n; }
  isEmpty() { return this._n === 0; }

  add(item) {
    const node = { item, next: this.head };
    this.head = node;
    if (!this.tail) this.tail = node;
    this._n++;
  }

  addLast(item) {
    const node = { item, next: null };
    if (!this.tail) { this.head = this.tail = node; }
    else { this.tail.next = node; this.tail = node; }
    this._n++;
  }

  addAt(index, item) {
    if (index === 0) { this.add(item); return; }
    if (index === this._n) { this.addLast(item); return; }
    let cur = this.head;
    for (let i = 0; i < index - 1; i++) cur = cur.next;
    cur.next = { item, next: cur.next };
    this._n++;
  }

  remove() {
    if (this.isEmpty()) throw new RangeError('Empty');
    const item = this.head.item;
    this.head = this.head.next;
    if (!this.head) this.tail = null;
    this._n--;
    return item;
  }

  removeAt(index) {
    if (index === 0) return this.remove();
    let prev = this.head;
    for (let i = 0; i < index - 1; i++) prev = prev.next;
    const item = prev.next.item;
    if (prev.next === this.tail) this.tail = prev;
    prev.next = prev.next.next;
    this._n--;
    return item;
  }

  toArray() {
    const a = []; let c = this.head;
    while (c) { a.push(c.item); c = c.next; }
    return a;
  }

  snapshot() {
    const nodes = [];
    let c = this.head, id = 0;
    while (c) { nodes.push({ id: id++, item: c.item }); c = c.next; }
    return { nodes, n: this._n };
  }
}

export function linkedListSteps(list, op, ...args) {
  const steps = [];
  const snap = (highlight = null, msg = '') => {
    steps.push({ kind: 'linkedlist', snapshot: list.snapshot(), highlight, msg });
  };

  if (op === 'add') {
    const [val, idx] = args;
    const index = idx !== undefined ? idx : 0;
    snap(null, `add(${val}${idx !== undefined ? `, ${idx}` : ''})`);
    if (index > 0) {
      let c = list.head, i = 0;
      while (c && i < index) {
        snap({ type: 'traverse', id: i }, `Traversing to index ${i}...`);
        c = c.next; i++;
      }
    }
    if (idx !== undefined) list.addAt(index, val);
    else list.add(val);
    snap({ type: 'insert', id: index }, `Inserted ${val} at index ${index}`);

  } else if (op === 'remove') {
    const index = args[0] !== undefined ? args[0] : 0;
    snap(null, `remove(${index})`);
    let c = list.head, i = 0;
    while (c && i < index) {
      snap({ type: 'traverse', id: i }, `Traversing to index ${i}...`);
      c = c.next; i++;
    }
    if (c) snap({ type: 'target', id: index }, `Removing ${c.item} at index ${index}`);
    if (args[0] !== undefined) list.removeAt(index);
    else list.remove();
    snap(null, `Removed node at index ${index}`);

  } else if (op === 'get') {
    const index = args[0];
    snap(null, `get(${index})`);
    let c = list.head, i = 0;
    while (c) {
      snap({ type: 'traverse', id: i }, i === index ? `Found ${c.item} at index ${i}` : `Checking index ${i}...`);
      if (i === index) break;
      c = c.next; i++;
    }
  }

  return steps;
}

/** BalancedList — linked list of ArrayList blocks */
export class BalancedList {
  constructor(blockSize = 8) {
    this.blockSize = blockSize;
    this.blocks = []; // each: { items: [...] }
    this.totalSize = 0;
  }

  size() { return this.totalSize; }
  isEmpty() { return this.totalSize === 0; }

  add(item) {
    if (this.blocks.length === 0 || this.blocks[0].items.length >= this.blockSize) {
      this.blocks.unshift({ items: [] });
    }
    this.blocks[0].items.unshift(item);
    this.totalSize++;
  }

  addAt(index, item) {
    if (index === 0) { this.add(item); return; }
    let pos = 0;
    for (let b = 0; b < this.blocks.length; b++) {
      const blk = this.blocks[b];
      if (index <= pos + blk.items.length) {
        const localIdx = index - pos;
        if (blk.items.length >= this.blockSize) {
          const half = Math.floor(this.blockSize / 2);
          const right = { items: blk.items.splice(half) };
          this.blocks.splice(b + 1, 0, right);
          if (localIdx > blk.items.length) {
            right.items.splice(localIdx - blk.items.length, 0, item);
          } else {
            blk.items.splice(localIdx, 0, item);
          }
        } else {
          blk.items.splice(localIdx, 0, item);
        }
        this.totalSize++;
        return;
      }
      pos += blk.items.length;
    }
    this.blocks[this.blocks.length - 1].items.push(item);
    this.totalSize++;
  }

  remove() {
    if (this.isEmpty()) throw new RangeError('Empty');
    const item = this.blocks[0].items.shift();
    if (this.blocks[0].items.length === 0) this.blocks.shift();
    this.totalSize--;
    return item;
  }

  get(index) {
    let pos = 0;
    for (const blk of this.blocks) {
      if (index < pos + blk.items.length) return blk.items[index - pos];
      pos += blk.items.length;
    }
    throw new RangeError('Index out of bounds');
  }

  snapshot() {
    return {
      blocks: this.blocks.map(b => ({ items: b.items.slice() })),
      blockSize: this.blockSize,
      totalSize: this.totalSize,
    };
  }
}

export function balancedListSteps(list, op, ...args) {
  const steps = [];
  const snap = (highlight = null, msg = '') => {
    steps.push({ kind: 'balancedlist', snapshot: list.snapshot(), highlight, msg });
  };

  if (op === 'add') {
    const [val, idx] = args;
    snap(null, `add(${val}${idx !== undefined ? ` at ${idx}` : ''})`);
    if (idx !== undefined) list.addAt(idx, val);
    else list.add(val);
    snap({ type: 'insert' }, `Inserted ${val}`);
  } else if (op === 'remove') {
    snap({ type: 'target' }, `Removing front element`);
    const removed = list.remove();
    snap(null, `Removed ${removed}`);
  } else if (op === 'get') {
    const index = args[0];
    snap(null, `get(${index})`);
    const val = list.get(index);
    snap({ type: 'found', index }, `Found ${val} at index ${index}`);
  }

  return steps;
}
