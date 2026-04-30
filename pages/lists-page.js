import { ArrayList, arrayListSteps, SinglyLinkedList, linkedListSteps, BalancedList, balancedListSteps } from '../ds/lists.js';
import { Animator } from '../viz/animator.js';
import { renderArrayList, renderLinkedList, renderBalancedList } from '../viz/list-renderer.js';

const BIGO = `<table class="bigo-table">
<thead><tr><th>Operation</th><th>ArrayList</th><th>LinkedList</th><th>BalancedList</th></tr></thead>
<tbody>
<tr><td>add front</td><td class="bad">O(n)</td><td class="good">O(1)</td><td class="good">O(1) amort.</td></tr>
<tr><td>add end</td><td class="good">O(1) amort.</td><td class="mid">O(1)*</td><td class="good">O(1) amort.</td></tr>
<tr><td>add at i</td><td class="bad">O(n)</td><td class="bad">O(n)</td><td class="mid">O(√n)</td></tr>
<tr><td>remove front</td><td class="bad">O(n)</td><td class="good">O(1)</td><td class="good">O(1)</td></tr>
<tr><td>remove at i</td><td class="bad">O(n)</td><td class="bad">O(n)</td><td class="mid">O(√n)</td></tr>
<tr><td>get(i)</td><td class="good">O(1)</td><td class="bad">O(n)</td><td class="mid">O(√n)</td></tr>
</tbody></table>`;

const SNIPPETS = {
  arraylist: `<code class="code-snippet"><span class="kw">void</span> <span class="fn">add</span>(<span class="kw">size_t</span> index, <span class="kw">const</span> T& item) {
  <span class="kw">if</span> (count == capacity) expand();   <span class="cm">// double if full</span>
  <span class="kw">for</span> (<span class="kw">int</span> i = count; i > index; i--)
    data[i] = data[i-<span class="nu">1</span>];           <span class="cm">// shift right</span>
  data[index] = item;
  ++count;
}</code>`,
  linkedlist: `<code class="code-snippet"><span class="kw">void</span> <span class="fn">add</span>(<span class="kw">size_t</span> index, <span class="kw">const</span> T& item) {
  <span class="kw">if</span> (index == <span class="nu">0</span>) { add(item); <span class="kw">return</span>; }
  Node* prev = head;
  <span class="kw">for</span> (<span class="kw">size_t</span> i = <span class="nu">0</span>; i < index-<span class="nu">1</span>; i++)
    prev = prev->next;           <span class="cm">// traverse</span>
  prev->next = <span class="kw">new</span> Node(item, prev->next);
  ++n;
}</code>`,
  balancedlist: `<code class="code-snippet"><span class="kw">void</span> <span class="fn">add</span>(<span class="kw">const</span> T& item) {
  <span class="kw">if</span> (head == <span class="kw">nullptr</span> || head->array.size() >= blockSize)
    head = <span class="kw">new</span> Node(head);      <span class="cm">// prepend block</span>
  head->array.add(<span class="nu">0</span>, item);      <span class="cm">// O(1) amortized</span>
  ++totalSize;
}</code>`,
};

export class ListsPage {
  constructor(outlet) { this.outlet = outlet; this._anim = null; this._tab = 'arraylist'; }

  mount() {
    this.outlet.innerHTML = `
<div class="page">
  <div class="page-header">
    <span class="page-title">Lists — ArrayList · LinkedList · BalancedList</span>
    <span class="page-complexity">C++ → JavaScript</span>
  </div>
  <div class="tabs" id="list-tabs">
    <button class="tab-btn active" data-tab="arraylist">ArrayList</button>
    <button class="tab-btn" data-tab="linkedlist">LinkedList</button>
    <button class="tab-btn" data-tab="balancedlist">BalancedList</button>
  </div>
  <div class="page-body" style="flex:1;overflow:hidden;">
    <div class="viz-panel">
      <svg id="list-svg" style="width:100%;max-height:100%;"></svg>
    </div>
    <div class="ctrl-panel">
      <div class="ctrl-section">
        <div class="ctrl-section-title">Operations</div>
        <div class="input-row">
          <label>Value</label>
          <input type="number" id="list-val" value="42" min="-999" max="999"/>
        </div>
        <div class="input-row">
          <label>Index</label>
          <input type="number" id="list-idx" placeholder="optional" min="0"/>
        </div>
        <div class="btn-row">
          <button class="btn-primary" id="btn-add">Add</button>
          <button class="btn-neutral" id="btn-addIdx">Add at Index</button>
        </div>
        <div class="btn-row">
          <button class="btn-danger" id="btn-rem">Remove</button>
          <button class="btn-neutral" id="btn-remIdx">Remove at Index</button>
          <button class="btn-neutral" id="btn-get">Get</button>
        </div>
        <div class="btn-row">
          <button class="btn-neutral" id="btn-reset">Reset</button>
          <button class="btn-amber" id="btn-demo">Load Demo</button>
        </div>
      </div>
      <div class="playback-row">
        <button class="btn-neutral" id="btn-step">Step ▶</button>
        <button class="btn-neutral" id="btn-play">▶ Play</button>
        <span class="speed-label">Speed</span>
        <input type="range" id="speed-slider" min="100" max="1200" value="600"/>
      </div>
      <div class="ctrl-section" id="info-section">
        <div class="ctrl-section-title">Info</div>
        <div id="list-info"></div>
      </div>
      <div class="ctrl-section">
        <div class="ctrl-section-title">Big-O</div>
        ${BIGO}
      </div>
      <div class="ctrl-section">
        <div class="ctrl-section-title">Source (C++)</div>
        <div id="snippet-area"></div>
      </div>
      <div class="op-log" id="op-log"></div>
    </div>
  </div>
</div>`;

    this._svg = document.getElementById('list-svg');
    this._anim = new Animator(
      (step) => this._render(step),
      {
        stepBtn: document.getElementById('btn-step'),
        playBtn: document.getElementById('btn-play'),
        speedSlider: document.getElementById('speed-slider'),
      }
    );

    this._initDS();
    this._bindEvents();
    this._switchTab('arraylist');
  }

  _initDS() {
    this._al = new ArrayList(8);
    this._ll = new SinglyLinkedList();
    this._bl = new BalancedList(6);
  }

  _switchTab(tab) {
    this._tab = tab;
    document.querySelectorAll('.tab-btn').forEach(b => b.classList.toggle('active', b.dataset.tab === tab));
    document.getElementById('snippet-area').innerHTML = SNIPPETS[tab] || '';
    this._showCurrent();
  }

  _current() { return this._tab === 'arraylist' ? this._al : this._tab === 'linkedlist' ? this._ll : this._bl; }

  _render(step) {
    if (!step) return;
    if (step.kind === 'arraylist') renderArrayList(this._svg, step);
    else if (step.kind === 'linkedlist') renderLinkedList(this._svg, step);
    else if (step.kind === 'balancedlist') renderBalancedList(this._svg, step);
    this._updateInfo();
    if (step.msg) this._logOp(step.msg);
  }

  _showCurrent() {
    const tab = this._tab;
    let step;
    if (tab === 'arraylist') step = { kind: 'arraylist', snapshot: this._al.snapshot(), highlight: null, msg: '' };
    else if (tab === 'linkedlist') step = { kind: 'linkedlist', snapshot: this._ll.snapshot(), highlight: null, msg: '' };
    else step = { kind: 'balancedlist', snapshot: this._bl.snapshot(), highlight: null, msg: '' };
    this._render(step);
  }

  _updateInfo() {
    const el = document.getElementById('list-info');
    if (this._tab === 'arraylist') {
      el.innerHTML = `<span class="info-badge">size ${this._al.count}</span><span class="info-badge">capacity ${this._al.capacity}</span>`;
    } else if (this._tab === 'linkedlist') {
      el.innerHTML = `<span class="info-badge">size ${this._ll.size()}</span>`;
    } else {
      el.innerHTML = `<span class="info-badge">size ${this._bl.size()}</span><span class="info-badge">blocks ${this._bl.blocks.length}</span>`;
    }
  }

  _logOp(msg) {
    const log = document.getElementById('op-log');
    const entry = document.createElement('div');
    entry.className = 'op-log-entry';
    entry.textContent = msg;
    log.prepend(entry);
    while (log.children.length > 10) log.removeChild(log.lastChild);
  }

  _val() { return parseInt(document.getElementById('list-val').value) || 42; }
  _idx() { const v = document.getElementById('list-idx').value; return v === '' ? null : parseInt(v); }

  _run(steps) { if (steps.length) this._anim.run(steps); }

  _bindEvents() {
    document.getElementById('list-tabs').addEventListener('click', e => {
      const t = e.target.dataset.tab; if (t) this._switchTab(t);
    });

    document.getElementById('btn-add').addEventListener('click', () => {
      const val = this._val();
      if (this._tab === 'arraylist') this._run(arrayListSteps(this._al, 'add', val));
      else if (this._tab === 'linkedlist') this._run(linkedListSteps(this._ll, 'add', val));
      else this._run(balancedListSteps(this._bl, 'add', val));
    });

    document.getElementById('btn-addIdx').addEventListener('click', () => {
      const val = this._val(), idx = this._idx() ?? 0;
      if (this._tab === 'arraylist') this._run(arrayListSteps(this._al, 'add', val, idx));
      else if (this._tab === 'linkedlist') this._run(linkedListSteps(this._ll, 'add', val, idx));
      else this._run(balancedListSteps(this._bl, 'add', val, idx));
    });

    document.getElementById('btn-rem').addEventListener('click', () => {
      if (this._tab === 'arraylist') this._run(arrayListSteps(this._al, 'remove'));
      else if (this._tab === 'linkedlist') this._run(linkedListSteps(this._ll, 'remove'));
      else this._run(balancedListSteps(this._bl, 'remove'));
    });

    document.getElementById('btn-remIdx').addEventListener('click', () => {
      const idx = this._idx() ?? 0;
      if (this._tab === 'arraylist') this._run(arrayListSteps(this._al, 'remove', idx));
      else if (this._tab === 'linkedlist') this._run(linkedListSteps(this._ll, 'remove', idx));
      else { try { this._run(balancedListSteps(this._bl, 'remove')); } catch(e) {} }
    });

    document.getElementById('btn-get').addEventListener('click', () => {
      const idx = this._idx() ?? 0;
      if (this._tab === 'arraylist') this._run(arrayListSteps(this._al, 'get', idx));
      else if (this._tab === 'linkedlist') this._run(linkedListSteps(this._ll, 'get', idx));
      else this._run(balancedListSteps(this._bl, 'get', idx));
    });

    document.getElementById('btn-reset').addEventListener('click', () => {
      this._initDS(); this._showCurrent();
    });

    document.getElementById('btn-demo').addEventListener('click', () => {
      this._initDS();
      const vals = [15, 3, 42, 8, 27, 56];
      if (this._tab === 'arraylist') vals.forEach(v => this._al.add(v));
      else if (this._tab === 'linkedlist') vals.forEach(v => this._ll.add(v));
      else vals.forEach(v => this._bl.add(v));
      this._showCurrent();
    });
  }

  destroy() { this._anim?.destroy(); }
}
