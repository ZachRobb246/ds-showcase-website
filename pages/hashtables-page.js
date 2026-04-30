import { SeparateChaining, scSteps, LinearProbing, lpSteps, CuckooHash, cuckooSteps } from '../ds/hashtables.js';
import { Animator } from '../viz/animator.js';
import { renderSC, renderLP, renderCuckoo, updateGauge } from '../viz/hash-renderer.js';

const DEMO_KEYS = ['alice', 'bob', 'carol', 'dave', 'eve', 'frank', 'grace', 'henry'];

export class HashPage {
  constructor(outlet) { this.outlet = outlet; this._anim = null; this._tab = 'sc'; }

  mount() {
    this.outlet.innerHTML = `
<div class="page">
  <div class="page-header">
    <span class="page-title">Hash Tables — SeparateChaining · LinearProbing · CuckooHash</span>
    <span class="page-complexity">C++ → JavaScript</span>
  </div>
  <div class="tabs" id="hash-tabs">
    <button class="tab-btn active" data-tab="sc">Separate Chaining</button>
    <button class="tab-btn" data-tab="lp">Linear Probing</button>
    <button class="tab-btn" data-tab="cuckoo">Cuckoo Hashing</button>
  </div>
  <div class="page-body" style="flex:1;overflow:hidden;">
    <div class="viz-panel" style="align-items:flex-start;padding-top:12px;">
      <svg id="hash-svg" style="width:100%;"></svg>
    </div>
    <div class="ctrl-panel">
      <div class="ctrl-section">
        <div class="ctrl-section-title">Operations</div>
        <div class="input-row">
          <label>Key</label>
          <input type="text" id="hash-key" value="alice" maxlength="20"/>
        </div>
        <div class="input-row">
          <label>Value</label>
          <input type="number" id="hash-val" value="1" min="-999" max="999"/>
        </div>
        <div class="btn-row">
          <button class="btn-primary" id="btn-hash-ins">Insert</button>
          <button class="btn-neutral" id="btn-hash-find">Find</button>
          <button class="btn-danger" id="btn-hash-rem">Remove</button>
        </div>
        <div class="btn-row">
          <button class="btn-neutral" id="btn-hash-reset">Reset</button>
          <button class="btn-amber" id="btn-hash-demo">Load Demo</button>
        </div>
      </div>
      <div class="playback-row">
        <button class="btn-neutral" id="btn-hash-step">Step ▶</button>
        <button class="btn-neutral" id="btn-hash-play">▶ Play</button>
        <span class="speed-label">Speed</span>
        <input type="range" id="hash-speed" min="100" max="1500" value="700"/>
      </div>
      <div class="ctrl-section">
        <div class="ctrl-section-title">Load Factor</div>
        <div class="gauge-bar"><div class="gauge-fill" id="gauge-fill" style="width:0%;"></div></div>
        <div id="hash-stats" style="font-size:11px;font-family:monospace;color:var(--text-muted);margin-top:4px;"></div>
        <div id="hash-callout" class="callout" style="margin-top:6px;font-size:11px;"></div>
      </div>
      <div class="ctrl-section">
        <div class="ctrl-section-title">Complexity</div>
        <table class="bigo-table">
          <thead><tr><th>Method</th><th>Average</th><th>Worst</th></tr></thead>
          <tbody>
            <tr><td>Sep. Chaining</td><td class="good">O(1)</td><td class="bad">O(n)</td></tr>
            <tr><td>Linear Probing</td><td class="good">O(1)</td><td class="bad">O(n)</td></tr>
            <tr><td>Cuckoo</td><td class="good">O(1)</td><td class="mid">O(1) lookup!</td></tr>
          </tbody>
        </table>
        <div class="callout" style="margin-top:6px;font-size:11px;">
          Cuckoo hashing guarantees O(1) worst-case lookup by checking exactly 2 positions.
          Insert may cascade kicks but is still O(1) amortized.
        </div>
      </div>
      <div class="op-log" id="hash-log"></div>
    </div>
  </div>
</div>`;

    this._svg = document.getElementById('hash-svg');
    this._anim = new Animator(
      (step) => this._render(step),
      { stepBtn: document.getElementById('btn-hash-step'), playBtn: document.getElementById('btn-hash-play'), speedSlider: document.getElementById('hash-speed') }
    );

    this._initDS();
    this._bindEvents();
    this._switchTab('sc');
  }

  _initDS() {
    this._sc = new SeparateChaining(16);
    this._lp = new LinearProbing(16);
    this._ck = new CuckooHash(8);
  }

  _switchTab(tab) {
    this._tab = tab;
    document.querySelectorAll('#hash-tabs .tab-btn').forEach(b => b.classList.toggle('active', b.dataset.tab === tab));
    this._updateCallout();
    this._showCurrent();
  }

  _updateCallout() {
    const el = document.getElementById('hash-callout');
    if (this._tab === 'sc') el.textContent = 'Each bucket holds a linked list of entries. Collisions grow the chain. Lookup traverses the chain.';
    else if (this._tab === 'lp') el.textContent = 'On collision, probe the next slot (wrap around). Deleted slots become tombstones — not empty — to preserve probe chains.';
    else el.textContent = 'Two hash functions, two tables. On collision, evict the occupant to its alternate slot, repeating until an empty slot is found.';
  }

  _current() { return this._tab === 'sc' ? this._sc : this._tab === 'lp' ? this._lp : this._ck; }
  _key()  { return document.getElementById('hash-key').value || 'key'; }
  _hval() { return parseInt(document.getElementById('hash-val').value) || 0; }

  _run(steps) { if (steps.length) this._anim.run(steps); }

  _render(step) {
    if (!step) return;
    if (step.kind === 'sc') renderSC(this._svg, step);
    else if (step.kind === 'lp') renderLP(this._svg, step);
    else if (step.kind === 'cuckoo') renderCuckoo(this._svg, step);

    if (step.loadFactor !== undefined) {
      updateGauge(document.getElementById('gauge-fill'), step.loadFactor);
      document.getElementById('hash-stats').textContent = `load factor: ${step.loadFactor.toFixed(2)}  count: ${step.snapshot?.count ?? '?'}`;
    }
    if (step.msg) this._log(step.msg);
  }

  _showCurrent() {
    const lf = this._current().loadFactor?.() ?? 0;
    if (this._tab === 'sc') this._render({ kind: 'sc', snapshot: this._sc.snapshot(), msg: '', loadFactor: lf });
    else if (this._tab === 'lp') this._render({ kind: 'lp', snapshot: this._lp.snapshot(), msg: '', loadFactor: lf });
    else this._render({ kind: 'cuckoo', snapshot: this._ck.snapshot(), msg: '', loadFactor: lf });
  }

  _bindEvents() {
    document.getElementById('hash-tabs').addEventListener('click', e => {
      const t = e.target.dataset.tab; if (t) this._switchTab(t);
    });
    document.getElementById('btn-hash-ins').addEventListener('click', () => {
      if (this._tab === 'sc') this._run(scSteps(this._sc, 'insert', this._key(), this._hval()));
      else if (this._tab === 'lp') this._run(lpSteps(this._lp, 'insert', this._key(), this._hval()));
      else this._run(cuckooSteps(this._ck, 'insert', this._key(), this._hval()));
    });
    document.getElementById('btn-hash-find').addEventListener('click', () => {
      if (this._tab === 'sc') this._run(scSteps(this._sc, 'find', this._key()));
      else if (this._tab === 'lp') this._run(lpSteps(this._lp, 'find', this._key()));
      else this._run(cuckooSteps(this._ck, 'find', this._key()));
    });
    document.getElementById('btn-hash-rem').addEventListener('click', () => {
      if (this._tab === 'sc') this._run(scSteps(this._sc, 'remove', this._key()));
      else if (this._tab === 'lp') this._run(lpSteps(this._lp, 'remove', this._key()));
      else this._run(cuckooSteps(this._ck, 'remove', this._key()));
    });
    document.getElementById('btn-hash-reset').addEventListener('click', () => { this._initDS(); this._showCurrent(); });
    document.getElementById('btn-hash-demo').addEventListener('click', () => {
      this._initDS();
      DEMO_KEYS.forEach((k, i) => {
        this._sc.insert(k, i);
        this._lp.insert(k, i);
        this._ck.insert(k, i);
      });
      this._showCurrent();
      this._log('Loaded 8 demo keys');
    });
  }

  _log(msg) {
    const el = document.getElementById('hash-log');
    const d = document.createElement('div');
    d.className = 'op-log-entry';
    d.textContent = msg;
    el.prepend(d);
    while (el.children.length > 10) el.removeChild(el.lastChild);
  }

  destroy() { this._anim?.destroy(); }
}
