const C = {
  blue:'#4f8ef7', green:'#3dd68c', amber:'#f5a623',
  red:'#f76f6f', muted:'#6b7280', border:'#2d3148',
  bg:'#0f1117', surface:'#20243a', text:'#e8eaf0',
};

function esc(s) { return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;'); }

/** Separate Chaining renderer */
export function renderSC(svg, step) {
  const { snapshot, msg } = step;
  const { table } = snapshot;
  const ROW_H = 28, W = 500, BUCKET_W = 40, ITEM_W = 70, PAD = 10;
  const totalH = table.length * (ROW_H + 2) + 50;
  svg.setAttribute('viewBox', `0 0 ${W} ${totalH}`);

  let html = `<defs>
    <marker id="arr" markerWidth="5" markerHeight="5" refX="5" refY="3" orient="auto">
      <path d="M0,0 L0,6 L6,3 z" fill="${C.muted}"/>
    </marker></defs>`;

  table.forEach((bucket, i) => {
    const y = PAD + i * (ROW_H + 2);
    const fill = bucket.hl ? C.amber : C.surface;

    html += `<rect x="${PAD}" y="${y}" width="${BUCKET_W}" height="${ROW_H}" rx="4" fill="${fill}" stroke="${C.border}" stroke-width="1.5"/>`;
    html += `<text x="${PAD + BUCKET_W/2}" y="${y + ROW_H/2 + 5}" text-anchor="middle" fill="${C.muted}" font-size="11" font-family="monospace">[${i}]</text>`;

    bucket.chain.forEach((entry, ci) => {
      const ix = PAD + BUCKET_W + 6 + ci * (ITEM_W + 6);
      const isHl = bucket.hl && entry.key === snapshot.hlKey;
      const boxFill = isHl ? C.green : C.blue;
      html += `<rect x="${ix}" y="${y}" width="${ITEM_W}" height="${ROW_H}" rx="4" fill="${boxFill}" stroke="${boxFill}" stroke-width="1.5"/>`;
      html += `<text x="${ix + ITEM_W/2}" y="${y + ROW_H/2 + 5}" text-anchor="middle" fill="${C.text}" font-size="11" font-family="monospace">${esc(entry.key)}</text>`;
      if (ci < bucket.chain.length - 1) {
        const ax = ix + ITEM_W + 2;
        html += `<line x1="${ax}" y1="${y + ROW_H/2}" x2="${ax + 4}" y2="${y + ROW_H/2}" stroke="${C.muted}" stroke-width="1" marker-end="url(#arr)"/>`;
      }
    });

    if (bucket.chain.length === 0) {
      html += `<text x="${PAD + BUCKET_W + 10}" y="${y + ROW_H/2 + 4}" fill="${C.border}" font-size="11" font-family="monospace">—</text>`;
    }
  });

  if (msg) html += `<text x="${PAD}" y="${totalH - 8}" fill="${C.muted}" font-size="12" font-family="monospace">${esc(msg)}</text>`;

  svg.innerHTML = html;
}

/** Linear Probing renderer — 2-column grid */
export function renderLP(svg, step) {
  const { snapshot, msg } = step;
  const { slots, capacity } = snapshot;
  const COLS = 2, ROW_H = 28, CELL_W = 200, GAP = 8, PAD = 10;
  const rows = Math.ceil(capacity / COLS);
  const totalH = rows * (ROW_H + GAP) + 50;
  svg.setAttribute('viewBox', `0 0 ${COLS * (CELL_W + GAP) + PAD * 2} ${totalH}`);

  let html = '';
  slots.forEach((slot, i) => {
    const col = i % COLS, row = Math.floor(i / COLS);
    const x = PAD + col * (CELL_W + GAP);
    const y = PAD + row * (ROW_H + GAP);

    let fill = C.surface, stroke = C.border, textColor = C.muted;
    if (slot.status === 'occupied') { fill = slot.hl ? C.amber : C.blue; stroke = fill; textColor = C.text; }
    if (slot.status === 'deleted')  { fill = 'none'; stroke = C.red; textColor = C.red; }
    if (slot.hl && slot.status === 'occupied') { fill = C.amber; stroke = C.amber; }

    html += `<rect x="${x}" y="${y}" width="${CELL_W}" height="${ROW_H}" rx="4" fill="${fill}" stroke="${stroke}" stroke-width="1.5"/>`;
    html += `<text x="${x + 8}" y="${y + ROW_H/2 + 4}" fill="${C.muted}" font-size="10" font-family="monospace">[${i}]</text>`;
    if (slot.status === 'occupied') {
      html += `<text x="${x + 32}" y="${y + ROW_H/2 + 4}" fill="${textColor}" font-size="11" font-family="monospace">${esc(slot.key)}</text>`;
    }
    if (slot.status === 'deleted') {
      html += `<text x="${x + CELL_W/2}" y="${y + ROW_H/2 + 4}" text-anchor="middle" fill="${C.red}" font-size="14">✕</text>`;
    }
  });

  if (msg) html += `<text x="${PAD}" y="${totalH - 8}" fill="${C.muted}" font-size="12" font-family="monospace">${esc(msg)}</text>`;

  svg.innerHTML = html;
}

/** Cuckoo Hash renderer — two side-by-side tables */
export function renderCuckoo(svg, step) {
  const { snapshot, msg } = step;
  if (!snapshot) return;
  const { tableA, tableB, flyKey } = snapshot;
  const ROW_H = 26, CELL_W = 170, GAP = 40, PAD = 10;
  const rows = Math.max(tableA.length, tableB.length);
  const totalH = rows * (ROW_H + 2) + 70;
  const totalW = 2 * CELL_W + GAP + PAD * 2 + 60;
  svg.setAttribute('viewBox', `0 0 ${totalW} ${totalH}`);

  let html = `<defs>
    <marker id="fly" markerWidth="5" markerHeight="5" refX="5" refY="3" orient="auto">
      <path d="M0,0 L0,6 L6,3 z" fill="${C.amber}"/>
    </marker></defs>`;

  // Headers
  const AX = PAD + 24, BX = PAD + 24 + CELL_W + GAP;
  html += `<text x="${AX + CELL_W/2}" y="16" text-anchor="middle" fill="${C.muted}" font-size="12" font-family="monospace">Table A (h1)</text>`;
  html += `<text x="${BX + CELL_W/2}" y="16" text-anchor="middle" fill="${C.muted}" font-size="12" font-family="monospace">Table B (h2)</text>`;

  const renderTable = (table, baseX) => {
    table.forEach((slot, i) => {
      const y = 22 + i * (ROW_H + 2);
      let fill = C.surface, stroke = C.border;
      if (slot.occupied) { fill = slot.hl ? C.amber : C.blue; stroke = fill; }
      html += `<rect x="${baseX}" y="${y}" width="${CELL_W}" height="${ROW_H}" rx="4" fill="${fill}" stroke="${stroke}" stroke-width="1.5"/>`;
      html += `<text x="${baseX + 6}" y="${y + ROW_H/2 + 4}" fill="${C.muted}" font-size="10" font-family="monospace">[${i}]</text>`;
      if (slot.occupied) {
        html += `<text x="${baseX + 26}" y="${y + ROW_H/2 + 4}" fill="${C.text}" font-size="11" font-family="monospace">${esc(slot.key)}</text>`;
      }
    });
  };

  renderTable(tableA, AX);
  renderTable(tableB, BX);

  // Draw divider
  const midX = AX + CELL_W + GAP / 2;
  html += `<line x1="${midX}" y1="22" x2="${midX}" y2="${totalH - 40}" stroke="${C.border}" stroke-width="1" stroke-dasharray="4,3"/>`;

  // Fly arrow if eviction
  if (flyKey !== null) {
    const midY = totalH / 2 - 10;
    html += `<path d="M ${AX + CELL_W} ${midY} Q ${midX} ${midY - 30} ${BX} ${midY}" fill="none" stroke="${C.amber}" stroke-width="2" marker-end="url(#fly)"/>`;
    html += `<text x="${midX}" y="${midY - 34}" text-anchor="middle" fill="${C.amber}" font-size="11" font-family="monospace">evict: ${esc(flyKey)}</text>`;
  }

  if (msg) html += `<text x="${PAD}" y="${totalH - 8}" fill="${C.muted}" font-size="12" font-family="monospace">${esc(msg)}</text>`;

  svg.innerHTML = html;
}

/** Load factor gauge helper */
export function updateGauge(el, lf) {
  const pct = Math.min(lf * 100, 100);
  const fill = lf < 0.5 ? C.green : lf < 0.7 ? C.amber : C.red;
  el.style.width = pct + '%';
  el.style.background = fill;
}
