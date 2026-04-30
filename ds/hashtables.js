function djb2(str, cap) {
  let h = 5381;
  for (let i = 0; i < str.length; i++) h = ((h * 33) ^ str.charCodeAt(i)) >>> 0;
  return h % cap;
}

function fnv1a1(str, cap) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
  return h % cap;
}

function fnv1a2(str, cap) {
  let h = 16777619;
  for (let i = 0; i < str.length; i++) { h ^= (str.charCodeAt(i) + 31) & 0xff; h = Math.imul(h, 2166136261) >>> 0; }
  return h % cap;
}

/** Separate Chaining */
export class SeparateChaining {
  constructor(buckets = 16) {
    this.buckets = buckets;
    this.table = Array.from({ length: buckets }, () => []);
    this.count = 0;
  }

  _hash(key) { return djb2(String(key), this.buckets); }
  size() { return this.count; }
  loadFactor() { return this.count / this.buckets; }

  insert(key, val) {
    const b = this._hash(key);
    const chain = this.table[b];
    const existing = chain.find(e => e.key === key);
    if (existing) { existing.val = val; return { bucket: b, collision: true }; }
    chain.push({ key, val });
    this.count++;
    return { bucket: b, collision: chain.length > 1 };
  }

  find(key) {
    const b = this._hash(key);
    return this.table[b].find(e => e.key === key) || null;
  }

  remove(key) {
    const b = this._hash(key);
    const idx = this.table[b].findIndex(e => e.key === key);
    if (idx === -1) return false;
    this.table[b].splice(idx, 1);
    this.count--;
    return true;
  }

  snapshot(hlBucket = -1, hlKey = null) {
    return {
      table: this.table.map((chain, i) => ({
        idx: i,
        chain: chain.map(e => ({ ...e })),
        hl: i === hlBucket,
      })),
      buckets: this.buckets,
      count: this.count,
      hlKey,
    };
  }
}

export function scSteps(sc, op, key, val) {
  const steps = [];
  const snap = (hlBucket = -1, hlKey = null, msg = '') =>
    steps.push({ kind: 'sc', snapshot: sc.snapshot(hlBucket, hlKey), msg, loadFactor: sc.loadFactor() });

  const hash = djb2(String(key), sc.buckets);

  if (op === 'insert') {
    snap(-1, null, `insert("${key}", ${val})`);
    snap(hash, key, `hash("${key}") = ${hash}`);
    const r = sc.insert(key, val);
    snap(hash, key, r.collision ? `Collision! Append to chain at bucket ${hash}` : `Inserted at bucket ${hash}`);

  } else if (op === 'find') {
    snap(-1, null, `find("${key}")`);
    snap(hash, key, `hash("${key}") = ${hash} → check bucket`);
    const found = sc.find(key);
    snap(hash, key, found ? `Found "${key}" → ${found.val}` : `"${key}" not found`);

  } else if (op === 'remove') {
    snap(-1, null, `remove("${key}")`);
    snap(hash, key, `hash("${key}") = ${hash}`);
    const ok = sc.remove(key);
    snap(hash, null, ok ? `Removed "${key}"` : `"${key}" not found`);
  }

  return steps;
}

/** Linear Probing */
export class LinearProbing {
  constructor(capacity = 16) {
    this.capacity = capacity;
    this.slots = Array.from({ length: capacity }, () => ({ status: 'empty', key: null, val: null }));
    this.count = 0;
  }

  _hash(key) { return djb2(String(key), this.capacity); }
  size() { return this.count; }
  loadFactor() { return this.count / this.capacity; }

  insert(key, val) {
    if (this.loadFactor() > 0.7) this._rehash();
    let i = this._hash(key);
    const probes = [];
    for (let k = 0; k < this.capacity; k++) {
      const slot = this.slots[i];
      probes.push(i);
      if (slot.status === 'empty' || slot.status === 'deleted') {
        slot.status = 'occupied'; slot.key = key; slot.val = val;
        this.count++;
        return { start: probes[0], probes, inserted: i };
      }
      if (slot.key === key) { slot.val = val; return { start: probes[0], probes, inserted: i }; }
      i = (i + 1) % this.capacity;
    }
    throw new Error('Table full');
  }

  find(key) {
    let i = this._hash(key);
    const probes = [];
    for (let k = 0; k < this.capacity; k++) {
      const slot = this.slots[i];
      probes.push(i);
      if (slot.status === 'empty') return { found: null, probes };
      if (slot.status === 'occupied' && slot.key === key) return { found: slot, probes };
      i = (i + 1) % this.capacity;
    }
    return { found: null, probes };
  }

  remove(key) {
    let i = this._hash(key);
    for (let k = 0; k < this.capacity; k++) {
      const slot = this.slots[i];
      if (slot.status === 'empty') return false;
      if (slot.status === 'occupied' && slot.key === key) {
        slot.status = 'deleted'; slot.key = null; slot.val = null;
        this.count--;
        return true;
      }
      i = (i + 1) % this.capacity;
    }
    return false;
  }

  _rehash() {
    const old = this.slots;
    const oldCap = this.capacity;
    this.capacity *= 2;
    this.slots = Array.from({ length: this.capacity }, () => ({ status: 'empty', key: null, val: null }));
    this.count = 0;
    for (const s of old) if (s.status === 'occupied') this.insert(s.key, s.val);
  }

  snapshot(hlSlots = [], msg = '') {
    return {
      slots: this.slots.map((s, i) => ({ ...s, idx: i, hl: hlSlots.includes(i) })),
      capacity: this.capacity,
      count: this.count,
    };
  }
}

export function lpSteps(lp, op, key, val) {
  const steps = [];
  const snap = (hlSlots = [], msg = '') =>
    steps.push({ kind: 'lp', snapshot: lp.snapshot(hlSlots, msg), msg, loadFactor: lp.loadFactor() });

  if (op === 'insert') {
    snap([], `insert("${key}", ${val})`);
    if (lp.loadFactor() > 0.7) {
      snap([], 'Load factor > 0.7 — rehashing!');
    }
    const hash = lp._hash(key);
    snap([hash], `hash("${key}") = ${hash}`);
    const r = lp.insert(key, val);
    for (let i = 1; i < r.probes.length - 1; i++) {
      snap(r.probes.slice(0, i + 1), `Slot ${r.probes[i]} occupied — probe next`);
    }
    snap([r.inserted], `Inserted "${key}" at slot ${r.inserted}`);

  } else if (op === 'find') {
    snap([], `find("${key}")`);
    const hash = lp._hash(key);
    snap([hash], `hash("${key}") = ${hash}`);
    const r = lp.find(key);
    for (let i = 1; i < r.probes.length - 1; i++) {
      snap(r.probes.slice(0, i + 1), `Probing slot ${r.probes[i]}...`);
    }
    snap(r.probes, r.found ? `Found "${key}"` : `"${key}" not found`);

  } else if (op === 'remove') {
    snap([], `remove("${key}")`);
    const hash = lp._hash(key);
    snap([hash], `hash("${key}") = ${hash}`);
    lp.remove(key);
    snap([hash], `Marked as tombstone ✕`);
  }

  return steps;
}

/** Cuckoo Hashing */
export class CuckooHash {
  constructor(capacity = 16) {
    this.capacity = capacity;
    this.tableA = Array.from({ length: capacity }, () => ({ occupied: false, key: null, val: null }));
    this.tableB = Array.from({ length: capacity }, () => ({ occupied: false, key: null, val: null }));
    this.count = 0;
    this.maxKick = Math.max(32, Math.floor(Math.log2(capacity) * 8));
  }

  _h1(key) { return fnv1a1(String(key), this.capacity); }
  _h2(key) { return fnv1a2(String(key), this.capacity); }
  size() { return this.count; }
  loadFactor() { return this.count / (this.capacity * 2); }

  find(key) {
    const i1 = this._h1(key), i2 = this._h2(key);
    if (this.tableA[i1].occupied && this.tableA[i1].key === key) return this.tableA[i1];
    if (this.tableB[i2].occupied && this.tableB[i2].key === key) return this.tableB[i2];
    return null;
  }

  insert(key, val) {
    const existing = this.find(key);
    if (existing) { existing.val = val; return []; }
    if (this.loadFactor() > 0.45) this._rehash();

    let curKey = key, curVal = val;
    let useA = true;
    const kicks = [];

    for (let k = 0; k < this.maxKick; k++) {
      const idx = useA ? this._h1(curKey) : this._h2(curKey);
      const table = useA ? this.tableA : this.tableB;
      const slot = table[idx];

      if (!slot.occupied) {
        slot.occupied = true; slot.key = curKey; slot.val = curVal;
        this.count++;
        kicks.push({ key: curKey, table: useA ? 'A' : 'B', idx, evicted: false });
        return kicks;
      }

      const evKey = slot.key, evVal = slot.val;
      kicks.push({ key: curKey, table: useA ? 'A' : 'B', idx, evicted: true, evictedKey: evKey });
      slot.key = curKey; slot.val = curVal;
      curKey = evKey; curVal = evVal;
      useA = !useA;
    }

    this._rehash();
    return [...kicks, ...this.insert(curKey, curVal)];
  }

  remove(key) {
    const i1 = this._h1(key);
    if (this.tableA[i1].occupied && this.tableA[i1].key === key) {
      this.tableA[i1].occupied = false; this.tableA[i1].key = null; this.count--; return true;
    }
    const i2 = this._h2(key);
    if (this.tableB[i2].occupied && this.tableB[i2].key === key) {
      this.tableB[i2].occupied = false; this.tableB[i2].key = null; this.count--; return true;
    }
    return false;
  }

  _rehash() {
    const oldA = this.tableA, oldB = this.tableB;
    this.capacity *= 2;
    this.tableA = Array.from({ length: this.capacity }, () => ({ occupied: false, key: null, val: null }));
    this.tableB = Array.from({ length: this.capacity }, () => ({ occupied: false, key: null, val: null }));
    this.count = 0;
    for (const s of oldA) if (s.occupied) this.insert(s.key, s.val);
    for (const s of oldB) if (s.occupied) this.insert(s.key, s.val);
  }

  snapshot(hlA = -1, hlB = -1, flyKey = null) {
    return {
      tableA: this.tableA.map((s, i) => ({ ...s, idx: i, hl: i === hlA })),
      tableB: this.tableB.map((s, i) => ({ ...s, idx: i, hl: i === hlB })),
      capacity: this.capacity,
      count: this.count,
      flyKey,
    };
  }
}

export function cuckooSteps(ch, op, key, val) {
  const steps = [];
  const snap = (hlA = -1, hlB = -1, flyKey = null, msg = '') =>
    steps.push({ kind: 'cuckoo', snapshot: ch.snapshot(hlA, hlB, flyKey), msg, loadFactor: ch.loadFactor() });

  if (op === 'insert') {
    snap(-1, -1, null, `insert("${key}", ${val})`);
    const i1 = ch._h1(key), i2 = ch._h2(key);
    snap(i1, i2, null, `h1("${key}")=${i1}, h2("${key}")=${i2}`);
    const kicks = ch.insert(key, val);
    for (const kick of kicks) {
      if (kick.table === 'A') snap(kick.idx, -1, kick.evicted ? kick.evictedKey : null,
        kick.evicted ? `Place "${kick.key}" → Table A[${kick.idx}], evict "${kick.evictedKey}"` : `Place "${kick.key}" → Table A[${kick.idx}]`);
      else snap(-1, kick.idx, kick.evicted ? kick.evictedKey : null,
        kick.evicted ? `Place "${kick.key}" → Table B[${kick.idx}], evict "${kick.evictedKey}"` : `Place "${kick.key}" → Table B[${kick.idx}]`);
    }
    snap(-1, -1, null, kicks.length > 1 ? `Done — ${kicks.length - 1} eviction(s)` : `Inserted "${key}" with no collisions`);

  } else if (op === 'find') {
    const i1 = ch._h1(key), i2 = ch._h2(key);
    snap(i1, -1, null, `find("${key}") — check Table A[${i1}]`);
    const found = ch.find(key);
    if (!found) snap(-1, i2, null, `Not in A — check Table B[${i2}]`);
    snap(found ? (ch.tableA[i1]?.key === key ? i1 : -1) : -1,
         found ? (ch.tableB[i2]?.key === key ? i2 : -1) : -1,
         null, found ? `Found "${key}" → ${found.val}` : `"${key}" not found`);

  } else if (op === 'remove') {
    const i1 = ch._h1(key), i2 = ch._h2(key);
    snap(i1, i2, null, `remove("${key}")`);
    const ok = ch.remove(key);
    snap(-1, -1, null, ok ? `Removed "${key}"` : `"${key}" not found`);
  }

  return steps;
}
