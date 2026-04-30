import { KnightTourBoard, solveTour } from '../ds/knights.js';
import { KnightRenderer, renderHeightChart } from '../viz/knight-renderer.js';
import { renderMiniTree } from '../viz/tree-renderer.js';

export class KnightsPage {
  constructor(outlet) {
    this.outlet = outlet;
    this._board = null;
    this._renderer = null;
    this._mode = 'human';
    this._boardSize = 8;
    this._aiSteps = null;
    this._aiIdx = 0;
    this._aiTimer = null;
    this._playing = false;
  }

  mount() {
    this.outlet.innerHTML = `
<div class="page">
  <div class="page-header">
    <span class="page-title">Knight's Tour — Warnsdorff AI · BST vs LLRB</span>
    <span class="page-complexity">C++ → JavaScript</span>
  </div>
  <div class="page-body" style="flex:1;overflow:hidden;">
    <div class="viz-panel" style="flex-direction:column;align-items:center;padding:12px;gap:12px;">
      <canvas id="knight-canvas" width="420" height="420" style="border-radius:8px;cursor:pointer;"></canvas>
      <div id="knight-status" style="font-family:monospace;font-size:12px;color:var(--text-muted);"></div>
    </div>
    <div class="ctrl-panel" style="overflow-y:auto;">
      <div class="ctrl-section">
        <div class="ctrl-section-title">Mode &amp; Board</div>
        <div class="btn-row">
          <button class="btn-primary" id="btn-mode-human" style="flex:1;">Human</button>
          <button class="btn-neutral" id="btn-mode-ai" style="flex:1;">AI (Warnsdorff)</button>
        </div>
        <div class="input-row" style="margin-top:8px;">
          <label>Size</label>
          <select id="board-size" style="background:var(--bg-card);border:1px solid var(--border);color:var(--text-primary);padding:5px;border-radius:6px;width:100%;">
            <option value="5">5 × 5</option>
            <option value="6">6 × 6</option>
            <option value="8" selected>8 × 8</option>
          </select>
        </div>
        <div class="btn-row" style="margin-top:6px;">
          <button class="btn-neutral" id="btn-reset-board" style="flex:1;">Reset</button>
          <button class="btn-amber" id="btn-solve" style="flex:1;">Run AI</button>
          <button class="btn-success" id="btn-instant" style="flex:1;">Instant</button>
        </div>
      </div>
      <div class="playback-row">
        <button class="btn-neutral" id="btn-ai-step">Step ▶</button>
        <button class="btn-neutral" id="btn-ai-play">▶ Play</button>
        <span class="speed-label">Speed</span>
        <input type="range" id="ai-speed" min="50" max="1000" value="300"/>
      </div>
      <div class="ctrl-section">
        <div class="ctrl-section-title">BST vs LLRB Heights</div>
        <div class="height-chart-label">Height per move (BST=red, LLRB=green)</div>
        <svg id="height-chart" style="width:100%;height:100px;"></svg>
        <div id="tree-stats" style="font-size:11px;font-family:monospace;color:var(--text-muted);margin-top:4px;"></div>
      </div>
      <div class="ctrl-section" style="display:flex;gap:8px;">
        <div style="flex:1;">
          <div class="ctrl-section-title">BST (move scores)</div>
          <svg id="bst-mini" style="width:100%;height:80px;"></svg>
        </div>
        <div style="flex:1;">
          <div class="ctrl-section-title">LLRB (balanced)</div>
          <svg id="llrb-mini" style="width:100%;height:80px;"></svg>
        </div>
      </div>
      <div class="ctrl-section">
        <div class="callout" style="font-size:11px;">
          Each AI move, candidate squares are scored by Warnsdorff's rule (fewer onward moves = better). Scores are inserted into both a plain BST and an LLRB tree. The LLRB stays balanced while the BST can degenerate — watch the height chart.
        </div>
      </div>
      <div class="op-log" id="knight-log"></div>
    </div>
  </div>
</div>`;

    const canvas = document.getElementById('knight-canvas');
    this._renderer = new KnightRenderer(canvas);
    this._resetBoard();
    this._bindEvents();
  }

  _resetBoard() {
    this._board = new KnightTourBoard(this._boardSize);
    this._aiSteps = null;
    this._aiIdx = 0;
    this._stopAI();
    this._renderer.drawEmpty(this._boardSize);
    document.getElementById('knight-status').textContent = `Click any square to start (${this._boardSize}×${this._boardSize})`;
    document.getElementById('height-chart').innerHTML = '';
    document.getElementById('bst-mini').innerHTML = '';
    document.getElementById('llrb-mini').innerHTML = '';
    document.getElementById('tree-stats').textContent = '';
    document.getElementById('knight-log').innerHTML = '';
  }

  _bindEvents() {
    document.getElementById('board-size').addEventListener('change', e => {
      this._boardSize = parseInt(e.target.value);
      this._resetBoard();
    });

    document.getElementById('btn-reset-board').addEventListener('click', () => this._resetBoard());

    document.getElementById('btn-mode-human').addEventListener('click', () => {
      this._mode = 'human';
      document.getElementById('btn-mode-human').className = 'btn-primary';
      document.getElementById('btn-mode-ai').className = 'btn-neutral';
      this._resetBoard();
    });

    document.getElementById('btn-mode-ai').addEventListener('click', () => {
      this._mode = 'ai';
      document.getElementById('btn-mode-ai').className = 'btn-primary';
      document.getElementById('btn-mode-human').className = 'btn-neutral';
      this._resetBoard();
    });

    document.getElementById('knight-canvas').addEventListener('click', (e) => {
      const cell = this._renderer.cellFromClick(e, this._boardSize);
      if (!cell) return;
      const [r, c] = cell;
      if (this._mode === 'human') this._humanMove(r, c);
      else this._aiStartFrom(r, c);
    });

    document.getElementById('btn-solve').addEventListener('click', () => {
      if (this._board.moveNum === 0) {
        // pick random start
        const r = Math.floor(Math.random() * this._boardSize);
        const c = Math.floor(Math.random() * this._boardSize);
        this._aiStartFrom(r, c);
      } else {
        this._playAI();
      }
    });

    document.getElementById('btn-instant').addEventListener('click', () => {
      if (!this._aiSteps) {
        const r = Math.floor(Math.random() * this._boardSize);
        const c = Math.floor(Math.random() * this._boardSize);
        const result = solveTour(this._boardSize, r, c);
        this._aiSteps = result.steps;
      }
      this._stopAI();
      this._aiIdx = this._aiSteps.length - 1;
      this._renderAIStep(this._aiSteps[this._aiIdx]);
    });

    document.getElementById('btn-ai-step').addEventListener('click', () => this._stepAI());
    document.getElementById('btn-ai-play').addEventListener('click', () => {
      this._playing ? this._stopAI() : this._playAI();
    });
  }

  _humanMove(r, c) {
    if (this._board.moveNum === 0) {
      this._board.makeMove(r, c);
      this._drawHuman();
      this._log(`Move 1: (${r}, ${c})`);
      return;
    }
    const legal = this._board.getLegalMoves(this._board.row, this._board.col);
    const isLegal = legal.some(([lr, lc]) => lr === r && lc === c);
    if (!isLegal) {
      document.getElementById('knight-status').textContent = `Illegal move — try a highlighted square`;
      return;
    }
    this._board.makeMove(r, c);
    this._drawHuman();
    this._log(`Move ${this._board.moveNum}: (${r}, ${c})`);
    const remaining = this._board.getLegalMoves(r, c);
    if (remaining.length === 0) {
      const solved = this._board.moveNum === this._boardSize * this._boardSize;
      document.getElementById('knight-status').textContent = solved ? '🎉 Tour complete! All squares visited.' : `Stuck after ${this._board.moveNum} moves — no legal moves.`;
    }
  }

  _drawHuman() {
    const legal = this._board.moveNum > 0 ? this._board.getLegalMoves(this._board.row, this._board.col) : [];
    this._renderer.draw(this._board.snapshot(), legal);
    document.getElementById('knight-status').textContent = `Move ${this._board.moveNum} — ${legal.length} legal moves remaining`;
  }

  _aiStartFrom(r, c) {
    this._resetBoard();
    this._mode = 'ai';
    const result = solveTour(this._boardSize, r, c);
    this._aiSteps = result.steps;
    this._aiIdx = 0;
    this._renderAIStep(result.steps[0] || { snapshot: { board: this._board.board, size: this._boardSize, moveNum: 1, row: r, col: c }, bstHeights: [], llrbHeights: [] });
    document.getElementById('knight-status').textContent = `AI tour from (${r},${c}) — ${result.steps.length} moves computed`;
    this._log(`AI starting from (${r}, ${c})`);
  }

  _renderAIStep(step) {
    if (!step) return;
    this._renderer.draw(step.snapshot, []);
    renderHeightChart(document.getElementById('height-chart'), step.bstHeights, step.llrbHeights);
    if (step.bstViz) renderMiniTree(document.getElementById('bst-mini'), step.bstViz, false);
    if (step.llrbViz) renderMiniTree(document.getElementById('llrb-mini'), step.llrbViz, true);
    if (step.bstH !== undefined) {
      const n = step.bstHeights.length;
      const bstAvg = step.bstHeights.reduce((a,b)=>a+b,0) / Math.max(n,1);
      const llrbAvg = step.llrbHeights.reduce((a,b)=>a+b,0) / Math.max(n,1);
      document.getElementById('tree-stats').textContent =
        `Move ${n}: BST h=${step.bstH} (avg ${bstAvg.toFixed(1)})  LLRB h=${step.llrbH} (avg ${llrbAvg.toFixed(1)})`;
    }
    const solved = step.snapshot.moveNum === this._boardSize * this._boardSize;
    document.getElementById('knight-status').textContent = `Move ${step.snapshot.moveNum} of ${this._boardSize * this._boardSize}` + (solved ? ' — Tour complete! ✓' : '');
  }

  _stepAI() {
    if (!this._aiSteps || this._aiIdx >= this._aiSteps.length - 1) return;
    this._aiIdx++;
    const step = this._aiSteps[this._aiIdx];
    this._renderAIStep(step);
    this._log(`Move ${step.snapshot.moveNum}: (${step.chosenRow},${step.chosenCol}) BST h=${step.bstH} LLRB h=${step.llrbH}`);
  }

  _playAI() {
    if (!this._aiSteps) return;
    this._playing = true;
    document.getElementById('btn-ai-play').textContent = '⏸ Pause';
    this._tickAI();
  }

  _tickAI() {
    if (!this._playing) return;
    if (this._aiIdx >= (this._aiSteps?.length ?? 0) - 1) { this._stopAI(); return; }
    this._stepAI();
    const speed = parseInt(document.getElementById('ai-speed').value) || 300;
    this._aiTimer = setTimeout(() => this._tickAI(), speed);
  }

  _stopAI() {
    this._playing = false;
    clearTimeout(this._aiTimer);
    const btn = document.getElementById('btn-ai-play');
    if (btn) btn.textContent = '▶ Play';
  }

  _log(msg) {
    const el = document.getElementById('knight-log');
    const d = document.createElement('div');
    d.className = 'op-log-entry';
    d.textContent = msg;
    el.prepend(d);
    while (el.children.length > 15) el.removeChild(el.lastChild);
  }

  destroy() { this._stopAI(); }
}
