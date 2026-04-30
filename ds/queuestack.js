/** CircularArray — circular queue backed by a fixed array */
export class CircularArray {
  constructor(capacity = 8) {
    this.capacity = capacity;
    this.data = new Array(capacity).fill(null);
    this.front = 0;
    this.rear = 0;
    this.full = false;
  }

  isEmpty() { return !this.full && this.front === this.rear; }
  isFull()  { return this.full; }

  size() {
    if (this.full) return this.capacity;
    if (this.rear >= this.front) return this.rear - this.front;
    return this.capacity - this.front + this.rear;
  }

  enqueue(item) {
    if (this.isFull()) this._resize();
    this.data[this.rear] = item;
    this.rear = (this.rear + 1) % this.capacity;
    if (this.rear === this.front) this.full = true;
  }

  dequeue() {
    if (this.isEmpty()) throw new RangeError('Empty queue');
    const item = this.data[this.front];
    this.data[this.front] = null;
    this.front = (this.front + 1) % this.capacity;
    this.full = false;
    return item;
  }

  peek() {
    if (this.isEmpty()) throw new RangeError('Empty queue');
    return this.data[this.front];
  }

  _resize() {
    const oldCap = this.capacity;
    const sz = this.size();
    const newData = new Array(oldCap * 2).fill(null);
    for (let i = 0; i < sz; i++) newData[i] = this.data[(this.front + i) % oldCap];
    this.data = newData;
    this.capacity = oldCap * 2;
    this.front = 0;
    this.rear = sz;
    this.full = false;
  }

  snapshot() {
    return {
      data: this.data.slice(),
      front: this.front,
      rear: this.rear,
      full: this.full,
      capacity: this.capacity,
    };
  }
}

export function circularArraySteps(ca, op, val) {
  const steps = [];
  const snap = (highlight = null, msg = '') =>
    steps.push({ kind: 'circulararray', snapshot: ca.snapshot(), highlight, msg });

  if (op === 'enqueue') {
    snap(null, `enqueue(${val})`);
    if (ca.isFull()) {
      snap({ type: 'resize' }, `Full — resizing to ${ca.capacity * 2}`);
    }
    const idx = ca.rear;
    ca.enqueue(val);
    snap({ type: 'enqueue', idx }, `Enqueued ${val} at slot ${idx}`);

  } else if (op === 'dequeue') {
    if (ca.isEmpty()) return steps;
    snap({ type: 'target', idx: ca.front }, `Dequeuing ${ca.data[ca.front]} from front (${ca.front})`);
    const item = ca.dequeue();
    snap(null, `Dequeued ${item}`);

  } else if (op === 'peek') {
    snap({ type: 'peek', idx: ca.front }, `Peek → ${ca.data[ca.front]}`);
  }

  return steps;
}

/** QueueStack — stack implemented with two circular queues */
export class QueueStack {
  constructor() {
    this.q1 = new CircularArray(8);
    this.q2 = new CircularArray(8);
  }

  isEmpty() { return this.q1.isEmpty(); }

  push(item) { this.q1.enqueue(item); }

  pop() {
    if (this.isEmpty()) throw new RangeError('Empty stack');
    while (this.q1.size() > 1) this.q2.enqueue(this.q1.dequeue());
    const item = this.q1.dequeue();
    [this.q1, this.q2] = [this.q2, this.q1];
    return item;
  }

  peek() {
    if (this.isEmpty()) throw new RangeError('Empty stack');
    let item;
    while (!this.q1.isEmpty()) { item = this.q1.dequeue(); this.q2.enqueue(item); }
    [this.q1, this.q2] = [this.q2, this.q1];
    return item;
  }

  snapshot() {
    return { q1: this.q1.snapshot(), q2: this.q2.snapshot() };
  }
}

export function queueStackSteps(qs, op, val) {
  const steps = [];
  const snap = (highlight = null, msg = '') =>
    steps.push({ kind: 'queuestack', snapshot: qs.snapshot(), highlight, msg });

  if (op === 'push') {
    qs.q1.enqueue(val);
    snap({ type: 'push' }, `push(${val}) → enqueued to Q1`);

  } else if (op === 'pop') {
    if (qs.isEmpty()) return steps;
    snap(null, 'pop() — transfer all but last from Q1 → Q2');
    const items = [];
    while (qs.q1.size() > 1) {
      const moved = qs.q1.dequeue();
      qs.q2.enqueue(moved);
      items.push(moved);
      snap({ type: 'transfer', val: moved }, `Move ${moved}: Q1 → Q2`);
    }
    const top = qs.q1.dequeue();
    snap({ type: 'pop', val: top }, `Pop top ${top} from Q1`);
    while (!qs.q2.isEmpty()) {
      const moved = qs.q2.dequeue();
      qs.q1.enqueue(moved);
      snap({ type: 'transfer', val: moved }, `Restore ${moved}: Q2 → Q1`);
    }
    snap(null, `Popped ${top} — O(n) cost`);
  }

  return steps;
}

/** Calculator — RPN calculator using QueueStack */
export class Calculator {
  constructor() { this.memory = new QueueStack(); }

  push(val) { this.memory.push(val); }
  pop() { return this.memory.pop(); }
  isEmpty() { return this.memory.isEmpty(); }

  _perform(op, a, b) {
    switch (op) {
      case '+': return a + b;
      case '-': return a - b;
      case '*': return a * b;
      case '/':
        if (b === 0) throw new Error('Division by zero');
        return Math.floor(a / b);
      default: throw new Error('Unknown operator');
    }
  }

  applyOp(op) {
    const b = this.memory.pop();
    const a = this.memory.pop();
    const result = this._perform(op, a, b);
    this.memory.push(result);
    return result;
  }

  snapshot() {
    return this.memory.snapshot();
  }
}

export function calculatorSteps(calc, op, val) {
  const steps = [];
  const snap = (highlight = null, msg = '') =>
    steps.push({ kind: 'calculator', snapshot: calc.snapshot(), highlight, msg });

  if (op === 'push') {
    calc.push(val);
    snap({ type: 'push', val }, `push(${val})`);
  } else if (op === 'op') {
    snap(null, `Apply operator ${val}`);
    try {
      const result = calc.applyOp(val);
      snap({ type: 'result', val: result }, `Result: ${result}`);
    } catch (e) {
      snap({ type: 'error' }, e.message);
    }
  } else if (op === 'pop') {
    if (!calc.isEmpty()) {
      const item = calc.pop();
      snap(null, `pop() → ${item}`);
    }
  }

  return steps;
}
