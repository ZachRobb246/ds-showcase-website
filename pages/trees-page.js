import { BSTTree, bstSteps, HeapTree, heapSteps } from '../ds/trees.js';
import { Animator } from '../viz/animator.js';
import { renderBST, renderHeap, renderHeapSort } from '../viz/tree-renderer.js';

export class TreesPage {
  constructor(outlet) { this.outlet = outlet; this._anim = null; this._tab = 'bst'; }

  mount() {
    this.outlet.innerHTML = `
<div class="page">
  <div class="page-header">
    <span class="page-title">BST &amp; Heap — BSTTree · HeapTree · HeapSort</span>
    <span class="page-complexity">C++ → JavaScript</span>
  </div>
  <div class="tabs" id="tree-tabs">
    <button class="tab-btn active" data-tab="bst">Binary Search Tree</button>
    <button class="tab-btn" data-tab="heap">Max-Heap</button>
  </div>
  <div class="page-body" style="flex:1;overflow:hidden;">
    <div class="viz-panel">
      <svg id="tree-svg" style="width:100%;max-height:100%;overflow:visible;"></svg>
    </div>
    <div class="ctrl-panel">
      <div class="ctrl-section">
        <div class="ctrl-section-title">Operations</div>
        <div class="input-row">
          <label>Value</label>
          <input type="number" id="tree-val" value="42" min="-999" max="999"/>
        </div>
        <div class="btn-row" id="tree-btn-row"></div>
        <div class="btn-row">
          <button class="btn-neutral" id="btn-tree-reset">Reset</button>
          <button class="btn-amber" id="btn-tree-demo">Load Demo (10)</button>
          <button class="btn-neutral" id="btn-tree-sorted">Load Sorted</button>
        </div>
      </div>
      <div class="playback-row">
        <button class="btn-neutral" id="btn-tree-step">Step ▶</button>
        <button class="btn-neutral" id="btn-tree-play">▶ Play</button>
        <span class="speed-label">Speed</span>
        <input type="range" id="tree-speed" min="100" max="1200" value="600"/>
      </div>
      <div class="ctrl-section">
        <div class="ctrl-section-title">Tree Info</div>
        <div id="tree-info"></div>
        <div id="tree-callout" class="callout" style="margin-top:8px;font-size:11px;"></div>
      </div>
      <div class="ctrl-section">
        <div class="ctrl-section-title">Complexity</div>
        <table class="bigo-table">
          <thead><tr><th>Operation</th><th>BST avg</th><th>BST worst</th><th>Heap</th></tr></thead>
          <tbody>
            <tr><td>insert</td><td class="good">O(log n)</td><td class="bad">O(n)</td><td class="good">O(log n)</td></tr>
            <tr><td>find/peek max</td><td class="good">O(log n)</td><td class="bad">O(n)</td><td class="good">O(1)</td></tr>
            <tr><td>delete max</td><td class="mid">O(log n)</td><td class="bad">O(n)</td><td class="good">O(log n)</td></tr>
            <tr><td>sort</td><td class="mid">O(n log n)</td><td class="bad">O(n²)</td><td class="good">O(n log n)</td></tr>
          </tbody>
        </table>
      </div>
      <div class="op-log" id="tree-log"></div>
    </div>
  </div>
</div>`;

    this._svg = document.getElementById('tree-svg');
    this._anim = new Animator(
      (step) => this._render(step),
      { stepBtn: document.getElementById('btn-tree-step'), playBtn: document.getElementById('btn-tree-play'), speedSlider: document.getElementById('tree-speed') }
    );

    this._bst = new BSTTree();
    this._heap = new HeapTree();

    document.getElementById('tree-tabs').addEventListener('click', e => {
      const t = e.target.dataset.tab; if (t) this._switchTab(t);
    });
    document.getElementById('btn-tree-reset').addEventListener('click', () => {
      this._bst = new BSTTree(); this._heap = new HeapTree(); this._showCurrent();
    });
    document.getElementById('btn-tree-demo').addEventListener('click', () => {
      this._bst = new BSTTree(); this._heap = new HeapTree();
      const vals = [50, 30, 70, 20, 40, 60, 80, 10, 35, 55];
      vals.forEach(v => { this._bst.insert(v); this._heap.insert(v); });
      this._showCurrent();
    });
    document.getElementById('btn-tree-sorted').addEventListener('click', () => {
      this._bst = new BSTTree(); this._heap = new HeapTree();
      [10,20,30,40,50,60,70].forEach(v => { this._bst.insert(v); this._heap.insert(v); });
      this._showCurrent();
      this._log('Loaded sorted input — BST degenerates to a linked list!');
    });

    this._switchTab('bst');
  }

  _switchTab(tab) {
    this._tab = tab;
    document.querySelectorAll('#tree-tabs .tab-btn').forEach(b => b.classList.toggle('active', b.dataset.tab === tab));
    this._rebuildButtons();
    this._updateInfo();
    this._showCurrent();
  }

  _rebuildButtons() {
    const row = document.getElementById('tree-btn-row');
    if (this._tab === 'bst') {
      row.innerHTML = `
        <button class="btn-primary" id="btn-top-a">Insert</button>
        <button class="btn-neutral" id="btn-top-b">Find</button>
        <button class="btn-success" id="btn-top-c">In-order Sort</button>`;
      row.querySelector('#btn-top-a').onclick = () => this._run(bstSteps(this._bst, 'insert', this._val()));
      row.querySelector('#btn-top-b').onclick = () => this._run(bstSteps(this._bst, 'find', this._val()));
      row.querySelector('#btn-top-c').onclick = () => this._run(bstSteps(this._bst, 'sort'));
    } else {
      row.innerHTML = `
        <button class="btn-primary" id="btn-top-a">Insert</button>
        <button class="btn-danger" id="btn-top-b">Delete Max</button>
        <button class="btn-neutral" id="btn-top-c">Peek Max</button>
        <button class="btn-success" id="btn-top-d">Heap Sort</button>`;
      row.querySelector('#btn-top-a').onclick = () => this._run(heapSteps(this._heap, 'insert', this._val()));
      row.querySelector('#btn-top-b').onclick = () => this._run(heapSteps(this._heap, 'deleteMax'));
      row.querySelector('#btn-top-c').onclick = () => {
        if (!this._heap.isEmpty()) this._log(`Peek max → ${this._heap.peekMax()}`);
      };
      row.querySelector('#btn-top-d').onclick = () => this._run(heapSteps(this._heap, 'sort'));
    }
  }

  _val() { return parseInt(document.getElementById('tree-val').value) || 42; }
  _run(steps) { if (steps.length) this._anim.run(steps); }

  _render(step) {
    if (!step) return;
    if (step.kind === 'bst') renderBST(this._svg, step);
    else if (step.kind === 'heap') renderHeap(this._svg, step);
    else if (step.kind === 'heapsort') renderHeapSort(this._svg, step);
    this._updateInfo();
    if (step.msg) this._log(step.msg);
  }

  _showCurrent() {
    if (this._tab === 'bst') {
      const snap = this._bst.snapshot();
      this._render({ kind: 'bst', snapshot: snap, msg: '', height: this._bst.height() });
    } else {
      const snap = this._heap.snapshot();
      this._render({ kind: 'heap', snapshot: snap, msg: '', size: this._heap.size() });
    }
  }

  _updateInfo() {
    const el = document.getElementById('tree-info');
    const co = document.getElementById('tree-callout');
    if (this._tab === 'bst') {
      const h = this._bst.height(), n = this._bst.size();
      const ideal = n > 0 ? Math.ceil(Math.log2(n + 1)) : 0;
      el.innerHTML = `<span class="info-badge">nodes: ${n}</span><span class="info-badge">height: ${h}</span><span class="info-badge">ideal: ${ideal}</span>`;
      if (n > 3 && h > ideal * 1.5) {
        co.textContent = '⚠ Tree is taller than ideal — sorted/skewed insertion causes O(n) worst case!';
      } else if (n > 0) {
        co.textContent = `Height ${h} vs ideal ${ideal} for ${n} nodes. Random insertion approaches O(log n).`;
      } else co.textContent = '';
    } else {
      const s = this._heap.size(), max = this._heap.isEmpty() ? '—' : this._heap.peekMax();
      el.innerHTML = `<span class="info-badge">size: ${s}</span><span class="info-badge">max: ${max}</span>`;
      co.textContent = 'Max-heap: parent ≥ both children at every node. Backed by a 1-indexed array.';
    }
  }

  _log(msg) {
    const el = document.getElementById('tree-log');
    const d = document.createElement('div');
    d.className = 'op-log-entry';
    d.textContent = msg;
    el.prepend(d);
    while (el.children.length > 10) el.removeChild(el.lastChild);
  }

  destroy() { this._anim?.destroy(); }
}
