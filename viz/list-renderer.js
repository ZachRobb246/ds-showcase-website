const C = {
  blue:   '#4f8ef7', green: '#3dd68c', amber: '#f5a623',
  red:    '#f76f6f', muted: '#6b7280', border: '#2d3148',
  bg:     '#0f1117', surface: '#20243a', text: '#e8eaf0',
};

function hlColor(type) {
  if (type === 'insert' || type === 'found') return C.green;
  if (type === 'compare' || type === 'traverse') return C.amber;
  if (type === 'target' || type === 'deleted') return C.red;
  if (type === 'resize') return C.amber;
  return C.blue;
}

/** ArrayList SVG renderer */
export function renderArrayList(svg, step) {
  const { snapshot, highlight } = step;
  const { data, count, capacity } = snapshot;
  const W = 56, H = 52, PAD = 12;
  const totalW = capacity * (W + 4) + PAD * 2;
  svg.setAttribute('viewBox', `0 0 ${Math.max(totalW, 300)} ${H + 60}`);

  let html = `<defs>
    <marker id="arr" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto">
      <path d="M0,0 L0,6 L6,3 z" fill="${C.muted}"/>
    </marker></defs>`;

  // count / capacity label
  html += `<text x="${PAD}" y="18" fill="${C.muted}" font-size="11" font-family="monospace">size=${count}  capacity=${capacity}</text>`;

  for (let i = 0; i < capacity; i++) {
    const x = PAD + i * (W + 4);
    const y = 26;
    const isOccupied = i < count;
    const val = data[i];
    let fill = isOccupied ? C.blue : 'none';
    let stroke = isOccupied ? C.blue : C.border;
    let opacity = isOccupied ? 1 : 0.4;

    if (highlight) {
      if (highlight.type === 'shift' && highlight.idx === i) { fill = C.amber; stroke = C.amber; opacity = 1; }
      if ((highlight.type === 'insert' || highlight.type === 'found') && highlight.idx === i) { fill = C.green; stroke = C.green; opacity = 1; }
      if (highlight.type === 'target' && highlight.idx === i) { fill = C.red; stroke = C.red; opacity = 1; }
      if (highlight.type === 'traverse' && highlight.idx === i) { fill = C.amber; stroke = C.amber; opacity = 1; }
    }
    if (highlight?.type === 'resize' && !isOccupied) { stroke = C.amber; opacity = 0.7; }

    html += `<rect x="${x}" y="${y}" width="${W}" height="${H}" rx="6"
      fill="${fill}" stroke="${stroke}" stroke-width="1.5" opacity="${opacity}"/>`;
    html += `<text x="${x + W/2}" y="${y + 14}" text-anchor="middle" fill="${C.muted}" font-size="10" font-family="monospace">${i}</text>`;
    if (isOccupied && val !== null) {
      html += `<text x="${x + W/2}" y="${y + 34}" text-anchor="middle" fill="${C.text}" font-size="16" font-weight="bold">${val}</text>`;
    }
  }

  // message
  if (step.msg) {
    html += `<text x="${PAD}" y="${H + 52}" fill="${C.muted}" font-size="12" font-family="monospace">${escapeXml(step.msg)}</text>`;
  }

  svg.innerHTML = html;
}

/** SinglyLinkedList SVG renderer */
export function renderLinkedList(svg, step) {
  const { snapshot, highlight } = step;
  const { nodes } = snapshot;
  const W = 64, H = 44, GAP = 32, PAD = 16;
  const totalW = nodes.length * (W + GAP) + PAD * 2 + 60;
  svg.setAttribute('viewBox', `0 0 ${Math.max(totalW, 300)} 110`);

  let html = `<defs>
    <marker id="arr" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto">
      <path d="M0,0 L0,6 L6,3 z" fill="${C.muted}"/>
    </marker></defs>`;

  if (nodes.length === 0) {
    html += `<text x="20" y="40" fill="${C.muted}" font-size="13" font-family="monospace">List is empty</text>`;
    svg.innerHTML = html;
    return;
  }

  html += `<text x="${PAD}" y="18" fill="${C.muted}" font-size="11" font-family="monospace">head</text>`;
  html += `<line x1="${PAD + 20}" y1="18" x2="${PAD + 20}" y2="28" stroke="${C.muted}" stroke-width="1" marker-end="url(#arr)"/>`;

  for (let i = 0; i < nodes.length; i++) {
    const x = PAD + i * (W + GAP);
    const y = 30;
    const { id, item } = nodes[i];

    let fill = C.blue, stroke = C.blue;
    if (highlight) {
      if ((highlight.type === 'insert' || highlight.type === 'found') && highlight.id === i) { fill = C.green; stroke = C.green; }
      if (highlight.type === 'target' && highlight.id === i) { fill = C.red; stroke = C.red; }
      if (highlight.type === 'traverse' && highlight.id === i) { fill = C.amber; stroke = C.amber; }
    }

    html += `<rect x="${x}" y="${y}" width="${W}" height="${H}" rx="6" fill="${fill}" stroke="${stroke}" stroke-width="1.5"/>`;
    html += `<text x="${x + W/2}" y="${y + H/2 + 6}" text-anchor="middle" fill="${C.text}" font-size="18" font-weight="bold">${item}</text>`;

    // arrow to next
    if (i < nodes.length - 1) {
      const ax = x + W + 2, ay = y + H / 2;
      html += `<line x1="${ax}" y1="${ay}" x2="${ax + GAP - 6}" y2="${ay}" stroke="${C.muted}" stroke-width="1.5" marker-end="url(#arr)"/>`;
    } else {
      // null pointer
      html += `<text x="${x + W + 8}" y="${y + H / 2 + 5}" fill="${C.muted}" font-size="11" font-family="monospace">null</text>`;
    }
  }

  if (step.msg) {
    html += `<text x="${PAD}" y="95" fill="${C.muted}" font-size="12" font-family="monospace">${escapeXml(step.msg)}</text>`;
  }

  svg.innerHTML = html;
}

/** BalancedList SVG renderer */
export function renderBalancedList(svg, step) {
  const { snapshot, highlight } = step;
  const { blocks, blockSize } = snapshot;
  const BPAD = 8, ITEM_W = 36, ITEM_H = 36, BH = ITEM_H + BPAD * 2;
  const PAD = 12, GAP = 28;

  if (blocks.length === 0) {
    svg.setAttribute('viewBox', '0 0 300 80');
    svg.innerHTML = `<text x="20" y="40" fill="${C.muted}" font-size="13" font-family="monospace">List is empty</text>`;
    return;
  }

  const blockWidths = blocks.map(b => Math.max(b.items.length, 1) * (ITEM_W + 2) + BPAD * 2);
  const totalW = blockWidths.reduce((s, w) => s + w + GAP, PAD) + PAD;
  svg.setAttribute('viewBox', `0 0 ${Math.max(totalW, 300)} ${BH + 60}`);

  let html = `<defs>
    <marker id="arr" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto">
      <path d="M0,0 L0,6 L6,3 z" fill="${C.muted}"/>
    </marker></defs>`;

  let x = PAD;
  for (let bi = 0; bi < blocks.length; bi++) {
    const blk = blocks[bi];
    const bw = blockWidths[bi];
    const fill = blk.items.length >= blockSize ? C.amber : C.surface;
    const stroke = blk.items.length >= blockSize ? C.amber : C.border;

    html += `<rect x="${x}" y="20" width="${bw}" height="${BH}" rx="6" fill="${fill}" stroke="${stroke}" stroke-width="1.5" opacity="0.8"/>`;
    html += `<text x="${x + bw/2}" y="16" text-anchor="middle" fill="${C.muted}" font-size="10" font-family="monospace">${blk.items.length}/${blockSize}</text>`;

    for (let ii = 0; ii < blk.items.length; ii++) {
      const ix = x + BPAD + ii * (ITEM_W + 2);
      const iy = 20 + BPAD;
      html += `<rect x="${ix}" y="${iy}" width="${ITEM_W}" height="${ITEM_H}" rx="4" fill="${C.blue}" stroke="${C.blue}" stroke-width="1"/>`;
      html += `<text x="${ix + ITEM_W/2}" y="${iy + ITEM_H/2 + 6}" text-anchor="middle" fill="${C.text}" font-size="14" font-weight="bold">${blk.items[ii]}</text>`;
    }

    const nextX = x + bw;
    if (bi < blocks.length - 1) {
      const midY = 20 + BH / 2;
      html += `<line x1="${nextX + 2}" y1="${midY}" x2="${nextX + GAP - 4}" y2="${midY}" stroke="${C.muted}" stroke-width="1.5" marker-end="url(#arr)"/>`;
    }
    x += bw + GAP;
  }

  if (step.msg) {
    html += `<text x="${PAD}" y="${BH + 52}" fill="${C.muted}" font-size="12" font-family="monospace">${escapeXml(step.msg)}</text>`;
  }

  svg.innerHTML = html;
}

function escapeXml(s) { return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;'); }
