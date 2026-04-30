import { CircularArray, circularArraySteps, QueueStack, queueStackSteps, Calculator, calculatorSteps } from '../ds/queuestack.js';
import { Animator } from '../viz/animator.js';

const C = { blue:'#4f8ef7', green:'#3dd68c', amber:'#f5a623', red:'#f76f6f', muted:'#6b7280', border:'#2d3148', text:'#e8eaf0', surface:'#20243a' };

function renderCircularArray(svg, step) {
  const { snapshot, highlight, msg } = step;
  const { data, front, rear, full, capacity } = snapshot;
  const CX = 160, CY = 130, R = 90, cellR = 22;
  svg.setAttribute('viewBox', '0 0 320 310');

  let html = `<defs>
    <marker id="fp" markerWidth="5" markerHeight="5" refX="5" refY="3" orient="auto">
      <path d="M0,0 L0,6 L6,3 z" fill="${C.green}"/>
    </marker>
    <marker id="rp" markerWidth="5" markerHeight="5" refX="5" refY="3" orient="auto">
      <path d="M0,0 L0,6 L6,3 z" fill="${C.amber}"/>
    </marker></defs>`;

  // compute size
  let sz;
  if (full) sz = capacity;
  else if (rear >= front) sz = rear - front;
  else sz = capacity - front + rear;

  for (let i = 0; i < capacity; i++) {
    const angle = (i / capacity) * 2 * Math.PI - Math.PI / 2;
    const cx = CX + R * Math.cos(angle);
    const cy = CY + R * Math.sin(angle);

    const isOccupied = full ? true : (rear >= front ? i >= front && i < rear : i >= front || i < rear);
    let fill = isOccupied ? C.blue : C.surface;
    let stroke = isOccupied ? C.blue : C.border;

    if (highlight?.type === 'enqueue' && highlight.idx === i) { fill = C.green; stroke = C.green; }
    if (highlight?.type === 'target' && highlight.idx === i) { fill = C.red; stroke = C.red; }
    if (highlight?.type === 'peek' && highlight.idx === i) { fill = C.amber; stroke = C.amber; }

    html += `<circle cx="${cx}" cy="${cy}" r="${cellR}" fill="${fill}" stroke="${stroke}" stroke-width="2"/>`;
    html += `<text x="${cx}" y="${cy + 4}" text-anchor="middle" fill="${C.text}" font-size="12" font-weight="bold">${data[i] !== null ? data[i] : ''}</text>`;
    html += `<text x="${cx}" y="${cy - cellR - 4}" text-anchor="middle" fill="${C.muted}" font-size="9" font-family="monospace">[${i}]</text>`;
  }

  // front pointer
  const fa = (front / capacity) * 2 * Math.PI - Math.PI / 2;
  const fpx = CX + (R - 40) * Math.cos(fa), fpy = CY + (R - 40) * Math.sin(fa);
  const ftx = CX + (R - 26) * Math.cos(fa), fty = CY + (R - 26) * Math.sin(fa);
  html += `<line x1="${fpx}" y1="${fpy}" x2="${ftx}" y2="${fty}" stroke="${C.green}" stroke-width="2" marker-end="url(#fp)"/>`;
  html += `<text x="${fpx - 6}" y="${fpy + 4}" fill="${C.green}" font-size="10" font-family="monospace">F</text>`;

  // rear pointer
  const ra = (rear / capacity) * 2 * Math.PI - Math.PI / 2;
  const rpx = CX + (R - 40) * Math.cos(ra), rpy = CY + (R - 40) * Math.sin(ra);
  const rtx = CX + (R - 26) * Math.cos(ra), rty = CY + (R - 26) * Math.sin(ra);
  html += `<line x1="${rpx}" y1="${rpy}" x2="${rtx}" y2="${rty}" stroke="${C.amber}" stroke-width="2" marker-end="url(#rp)"/>`;
  html += `<text x="${rpx - 6}" y="${rpy + 4}" fill="${C.amber}" font-size="10" font-family="monospace">R</text>`;

  // center info
  html += `<text x="${CX}" y="${CY - 10}" text-anchor="middle" fill="${C.muted}" font-size="12" font-family="monospace">size: ${sz}</text>`;
  html += `<text x="${CX}" y="${CY + 10}" text-anchor="middle" fill="${C.muted}" font-size="11" font-family="monospace">cap: ${capacity}</text>`;

  if (msg) html += `<text x="10" y="298" fill="${C.muted}" font-size="12" font-family="monospace">${escXml(msg)}</text>`;

  svg.innerHTML = html;
}

function renderQueueStack(svg, step) {
  const { snapshot, highlight, msg } = step;
  const { q1, q2 } = snapshot;
  const CELL_W = 40, CELL_H = 36, PAD = 12, GAP = 20;
  const maxCap = Math.max(q1.capacity, q2.capacity);
  const totalW = maxCap * (CELL_W + 2) + PAD * 2;
  svg.setAttribute('viewBox', `0 0 ${Math.max(totalW, 300)} 200`);

  let html = '';
  const renderQ = (q, yOff, label, isQ1) => {
    html += `<text x="${PAD}" y="${yOff - 4}" fill="${C.muted}" font-size="11" font-family="monospace">${label}</text>`;
    for (let i = 0; i < q.capacity; i++) {
      const x = PAD + i * (CELL_W + 2), y = yOff;
      const sz = q.full ? q.capacity : (q.rear >= q.front ? q.rear - q.front : q.capacity - q.front + q.rear);
      const isOccupied = q.full ? true : (q.rear >= q.front ? i >= q.front && i < q.rear : i >= q.front || i < q.rear);
      let fill = isOccupied ? C.blue : C.surface;
      if (highlight?.type === 'transfer' && isQ1 && !isOccupied) fill = C.amber;
      html += `<rect x="${x}" y="${y}" width="${CELL_W}" height="${CELL_H}" rx="4" fill="${fill}" stroke="${C.border}" stroke-width="1.5"/>`;
      if (isOccupied && q.data[i] !== null) {
        html += `<text x="${x + CELL_W/2}" y="${y + CELL_H/2 + 5}" text-anchor="middle" fill="${C.text}" font-size="14" font-weight="bold">${q.data[i]}</text>`;
      }
    }
  };

  renderQ(q1, 30, 'Q1 (active)', true);
  renderQ(q2, 110, 'Q2 (temp)', false);

  if (msg) html += `<text x="${PAD}" y="185" fill="${C.muted}" font-size="12" font-family="monospace">${escXml(msg)}</text>`;
  svg.innerHTML = html;
}

function renderCalculator(svg, step) {
  const { snapshot, highlight, msg } = step;
  const { q1 } = snapshot;
  const CELL_H = 40, CELL_W = 120, PAD = 80;
  const items = [];
  let i = q1.front;
  const sz = q1.full ? q1.capacity : (q1.rear >= q1.front ? q1.rear - q1.front : q1.capacity - q1.front + q1.rear);
  for (let k = 0; k < sz; k++) { items.push(q1.data[(q1.front + k) % q1.capacity]); }

  const totalH = Math.max(items.length, 1) * (CELL_H + 4) + 60;
  svg.setAttribute('viewBox', `0 0 280 ${totalH}`);
  let html = '';

  html += `<text x="140" y="18" text-anchor="middle" fill="${C.muted}" font-size="11" font-family="monospace">Stack (top → bottom)</text>`;

  items.slice().reverse().forEach((val, ri) => {
    const y = 26 + ri * (CELL_H + 4);
    const isTop = ri === 0;
    const fill = isTop ? (highlight?.type === 'result' ? C.green : C.blue) : C.surface;
    html += `<rect x="${PAD}" y="${y}" width="${CELL_W}" height="${CELL_H}" rx="6" fill="${fill}" stroke="${fill}" stroke-width="1.5"/>`;
    html += `<text x="${PAD + CELL_W/2}" y="${y + CELL_H/2 + 6}" text-anchor="middle" fill="${C.text}" font-size="20" font-weight="bold">${val}</text>`;
    if (isTop) html += `<text x="${PAD - 4}" y="${y + CELL_H/2 + 4}" text-anchor="end" fill="${C.green}" font-size="11" font-family="monospace">top</text>`;
  });

  if (items.length === 0) {
    html += `<text x="140" y="80" text-anchor="middle" fill="${C.muted}" font-size="13" font-family="monospace">Stack empty</text>`;
  }

  if (msg) html += `<text x="10" y="${totalH - 8}" fill="${highlight?.type === 'error' ? C.red : C.muted}" font-size="12" font-family="monospace">${escXml(msg)}</text>`;
  svg.innerHTML = html;
}

function escXml(s) { return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;'); }

export class QueueStackPage {
  constructor(outlet) { this.outlet = outlet; this._anim = null; this._tab = 'circular'; }

  mount() {
    this.outlet.innerHTML = `
<div class="page">
  <div class="page-header">
    <span class="page-title">Queue &amp; Stack — CircularArray · QueueStack · Calculator</span>
    <span class="page-complexity">C++ → JavaScript</span>
  </div>
  <div class="tabs" id="qs-tabs">
    <button class="tab-btn active" data-tab="circular">CircularArray</button>
    <button class="tab-btn" data-tab="stack">QueueStack</button>
    <button class="tab-btn" data-tab="calc">Calculator</button>
  </div>
  <div class="page-body" style="flex:1;overflow:hidden;">
    <div class="viz-panel">
      <svg id="qs-svg" style="width:100%;max-height:100%;"></svg>
    </div>
    <div class="ctrl-panel">
      <div class="ctrl-section">
        <div class="ctrl-section-title">Operations</div>
        <div class="input-row">
          <label>Value</label>
          <input type="number" id="qs-val" value="7" min="-99" max="99"/>
        </div>
        <div class="btn-row" id="qs-btn-row"></div>
        <div class="btn-row">
          <button class="btn-neutral" id="btn-qs-reset">Reset</button>
          <button class="btn-amber" id="btn-qs-demo">Load Demo</button>
        </div>
        <div id="calc-extra" style="display:none;">
          <div class="callout" style="margin-top:8px;font-size:11px;">
            RPN: push numbers, then apply operators (+, -, *, /).<br>
            Stack stores operands; operators pop two and push result.
          </div>
        </div>
      </div>
      <div class="playback-row">
        <button class="btn-neutral" id="btn-qs-step">Step ▶</button>
        <button class="btn-neutral" id="btn-qs-play">▶ Play</button>
        <span class="speed-label">Speed</span>
        <input type="range" id="qs-speed" min="100" max="1200" value="500"/>
      </div>
      <div class="ctrl-section">
        <div class="ctrl-section-title">Complexity</div>
        <table class="bigo-table">
          <thead><tr><th>Op</th><th>CircularArray</th><th>QueueStack</th></tr></thead>
          <tbody>
            <tr><td>enqueue/push</td><td class="good">O(1) amort.</td><td class="good">O(1)</td></tr>
            <tr><td>dequeue/pop</td><td class="good">O(1)</td><td class="bad">O(n)</td></tr>
            <tr><td>peek</td><td class="good">O(1)</td><td class="bad">O(n)</td></tr>
          </tbody>
        </table>
        <div class="callout" style="margin-top:8px;font-size:11px;">
          pop() is O(n) because all elements must transfer from Q1 → Q2 → Q1. Watch the animation!
        </div>
      </div>
      <div class="op-log" id="qs-log"></div>
    </div>
  </div>
</div>`;

    this._svg = document.getElementById('qs-svg');
    this._anim = new Animator(
      (step) => this._render(step),
      { stepBtn: document.getElementById('btn-qs-step'), playBtn: document.getElementById('btn-qs-play'), speedSlider: document.getElementById('qs-speed') }
    );

    this._ca = new CircularArray(8);
    this._qs = new QueueStack();
    this._calc = new Calculator();

    document.getElementById('qs-tabs').addEventListener('click', e => {
      const t = e.target.dataset.tab; if (t) this._switchTab(t);
    });
    document.getElementById('btn-qs-reset').addEventListener('click', () => {
      this._ca = new CircularArray(8); this._qs = new QueueStack(); this._calc = new Calculator();
      this._showCurrent();
    });
    document.getElementById('btn-qs-demo').addEventListener('click', () => {
      this._ca = new CircularArray(8); this._qs = new QueueStack(); this._calc = new Calculator();
      [5, 12, 8, 3, 19].forEach(v => {
        if (this._tab === 'circular') this._ca.enqueue(v);
        else if (this._tab === 'stack') this._qs.push(v);
        else this._calc.push(v);
      });
      this._showCurrent();
    });

    this._switchTab('circular');
  }

  _switchTab(tab) {
    this._tab = tab;
    document.querySelectorAll('#qs-tabs .tab-btn').forEach(b => b.classList.toggle('active', b.dataset.tab === tab));
    document.getElementById('calc-extra').style.display = tab === 'calc' ? '' : 'none';
    this._rebuildButtons();
    this._showCurrent();
  }

  _rebuildButtons() {
    const row = document.getElementById('qs-btn-row');
    if (this._tab === 'circular') {
      row.innerHTML = `
        <button class="btn-primary" id="btn-op-a">Enqueue</button>
        <button class="btn-danger" id="btn-op-b">Dequeue</button>
        <button class="btn-neutral" id="btn-op-c">Peek</button>`;
      row.querySelector('#btn-op-a').onclick = () => this._run(circularArraySteps(this._ca, 'enqueue', this._val()));
      row.querySelector('#btn-op-b').onclick = () => this._run(circularArraySteps(this._ca, 'dequeue'));
      row.querySelector('#btn-op-c').onclick = () => this._run(circularArraySteps(this._ca, 'peek'));
    } else if (this._tab === 'stack') {
      row.innerHTML = `
        <button class="btn-primary" id="btn-op-a">Push</button>
        <button class="btn-danger" id="btn-op-b">Pop</button>`;
      row.querySelector('#btn-op-a').onclick = () => this._run(queueStackSteps(this._qs, 'push', this._val()));
      row.querySelector('#btn-op-b').onclick = () => this._run(queueStackSteps(this._qs, 'pop'));
    } else {
      row.innerHTML = `
        <button class="btn-primary" id="btn-op-a">Push</button>
        <button class="btn-success" id="btn-op-add">+</button>
        <button class="btn-danger" id="btn-op-sub">−</button>
        <button class="btn-neutral" id="btn-op-mul">×</button>
        <button class="btn-neutral" id="btn-op-div">÷</button>
        <button class="btn-amber" id="btn-op-b">Pop</button>`;
      row.querySelector('#btn-op-a').onclick = () => this._run(calculatorSteps(this._calc, 'push', this._val()));
      row.querySelector('#btn-op-add').onclick = () => this._run(calculatorSteps(this._calc, 'op', '+'));
      row.querySelector('#btn-op-sub').onclick = () => this._run(calculatorSteps(this._calc, 'op', '-'));
      row.querySelector('#btn-op-mul').onclick = () => this._run(calculatorSteps(this._calc, 'op', '*'));
      row.querySelector('#btn-op-div').onclick = () => this._run(calculatorSteps(this._calc, 'op', '/'));
      row.querySelector('#btn-op-b').onclick = () => this._run(calculatorSteps(this._calc, 'pop'));
    }
  }

  _val() { return parseInt(document.getElementById('qs-val').value) || 0; }

  _run(steps) { if (steps.length) this._anim.run(steps); }

  _render(step) {
    if (!step) return;
    if (step.kind === 'circulararray') renderCircularArray(this._svg, step);
    else if (step.kind === 'queuestack') renderQueueStack(this._svg, step);
    else if (step.kind === 'calculator') renderCalculator(this._svg, step);
    if (step.msg) this._log(step.msg);
  }

  _showCurrent() {
    if (this._tab === 'circular') {
      this._render({ kind: 'circulararray', snapshot: this._ca.snapshot(), highlight: null, msg: '' });
    } else if (this._tab === 'stack') {
      this._render({ kind: 'queuestack', snapshot: this._qs.snapshot(), highlight: null, msg: '' });
    } else {
      this._render({ kind: 'calculator', snapshot: this._calc.snapshot(), highlight: null, msg: '' });
    }
  }

  _log(msg) {
    const el = document.getElementById('qs-log');
    const d = document.createElement('div');
    d.className = 'op-log-entry';
    d.textContent = msg;
    el.prepend(d);
    while (el.children.length > 10) el.removeChild(el.lastChild);
  }

  destroy() { this._anim?.destroy(); }
}
