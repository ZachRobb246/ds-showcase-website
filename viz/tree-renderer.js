const C = {
  blue:'#4f8ef7', green:'#3dd68c', amber:'#f5a623',
  red:'#f76f6f', purple:'#a78bfa', muted:'#6b7280',
  border:'#2d3148', bg:'#0f1117', text:'#e8eaf0',
};

function hlFill(hl) {
  if (hl === 'found') return C.green;
  if (hl === 'compare') return C.amber;
  if (hl === 'target') return C.red;
  if (hl === 'insert') return C.green;
  return C.blue;
}

/** Reingold-Tilford-style layout (simplified 2-pass) */
function layoutTree(nodes, edges) {
  if (!nodes.length) return {};

  // Build adjacency
  const children = {};
  nodes.forEach(n => children[n.id] = []);
  edges.forEach(e => children[e.from].push(e.to));
  const root = nodes[0].id;

  // depth first → assign x by position in level
  const depths = {}, levels = {};
  const dfs = (id, d) => {
    depths[id] = d;
    if (!levels[d]) levels[d] = [];
    levels[d].push(id);
    children[id].forEach(c => dfs(c, d + 1));
  };
  dfs(root, 0);

  // x = position within level * spacing
  const xOf = {}, yOf = {};
  const XGAP = 52, YGAP = 70;
  Object.keys(levels).forEach(d => {
    levels[d].forEach((id, i) => {
      xOf[id] = i * XGAP;
      yOf[id] = Number(d) * YGAP + 30;
    });
  });

  // center parents over children (single pass up)
  const maxDepth = Math.max(...Object.values(depths));
  for (let d = maxDepth - 1; d >= 0; d--) {
    (levels[d] || []).forEach(id => {
      const ch = children[id];
      if (ch.length) {
        const avg = ch.reduce((s, c) => s + xOf[c], 0) / ch.length;
        xOf[id] = avg;
      }
    });
  }

  // spread: for each level push siblings apart
  Object.keys(levels).forEach(d => {
    const ids = [...levels[d]].sort((a,b) => xOf[a]-xOf[b]);
    for (let i = 1; i < ids.length; i++) {
      if (xOf[ids[i]] < xOf[ids[i-1]] + XGAP) {
        const shift = xOf[ids[i-1]] + XGAP - xOf[ids[i]];
        for (let j = i; j < ids.length; j++) xOf[ids[j]] += shift;
      }
    }
  });

  const minX = Math.min(...Object.values(xOf));
  nodes.forEach(n => xOf[n.id] -= minX - 24);

  return { xOf, yOf };
}

export function renderBST(svg, step) {
  const { snapshot, msg, height } = step;
  const { nodes, edges } = snapshot;

  if (!nodes.length) {
    svg.setAttribute('viewBox', '0 0 300 100');
    svg.innerHTML = `<text x="20" y="50" fill="${C.muted}" font-size="13" font-family="monospace">Tree is empty</text>`;
    return;
  }

  const { xOf, yOf } = layoutTree(nodes, edges);
  const maxX = Math.max(...nodes.map(n => xOf[n.id])) + 60;
  const maxY = Math.max(...nodes.map(n => yOf[n.id])) + 60;
  svg.setAttribute('viewBox', `0 0 ${Math.max(maxX, 300)} ${Math.max(maxY + 30, 200)}`);

  let html = `<defs>
    <marker id="arr" markerWidth="5" markerHeight="5" refX="5" refY="3" orient="auto">
      <path d="M0,0 L0,6 L6,3 z" fill="${C.muted}"/>
    </marker></defs>`;

  // edges first
  edges.forEach(e => {
    const fx = xOf[e.from] + 24, fy = yOf[e.from] + 24;
    const tx = xOf[e.to] + 24,   ty = yOf[e.to] + 24;
    html += `<line x1="${fx}" y1="${fy}" x2="${tx}" y2="${ty}" stroke="${C.border}" stroke-width="1.5"/>`;
  });

  // nodes
  nodes.forEach(n => {
    const cx = xOf[n.id] + 24, cy = yOf[n.id] + 24;
    const fill = hlFill(n.hl);
    html += `<circle cx="${cx}" cy="${cy}" r="20" fill="${fill}" stroke="${fill}" stroke-width="1.5"/>`;
    html += `<text x="${cx}" y="${cy + 5}" text-anchor="middle" fill="${C.text}" font-size="13" font-weight="bold">${n.val}</text>`;
  });

  if (height !== undefined) {
    html += `<text x="8" y="14" fill="${C.muted}" font-size="11" font-family="monospace">height=${height}</text>`;
  }
  if (msg) {
    html += `<text x="8" y="${maxY + 22}" fill="${C.muted}" font-size="12" font-family="monospace">${escapeXml(msg)}</text>`;
  }

  svg.innerHTML = html;
}

export function renderHeap(svg, step) {
  const { snapshot, msg, size } = step;
  if (!snapshot) return;
  const { tree, array, hlIdx } = snapshot;
  const { nodes, edges } = tree;

  const ARRAY_Y = 20;
  const TREE_OFFSET = 70;
  const R = 20;

  if (!nodes.length) {
    svg.setAttribute('viewBox', '0 0 300 100');
    svg.innerHTML = `<text x="20" y="50" fill="${C.muted}" font-size="13" font-family="monospace">Heap is empty</text>`;
    return;
  }

  const { xOf, yOf } = layoutTree(nodes, edges);
  const maxX = Math.max(...nodes.map(n => xOf[n.id])) + 60;
  const maxY = Math.max(...nodes.map(n => yOf[n.id])) + 60;
  const totalH = TREE_OFFSET + maxY + 50;
  svg.setAttribute('viewBox', `0 0 ${Math.max(maxX, 300)} ${Math.max(totalH, 250)}`);

  let html = '';

  // 1-indexed array display at top
  const cellW = 38, cellH = 28;
  for (let i = 1; i < array.length; i++) {
    const ax = (i - 1) * (cellW + 2) + 8;
    const isHl = i === hlIdx;
    const fill = isHl ? C.amber : C.surface;
    html += `<rect x="${ax}" y="${ARRAY_Y}" width="${cellW}" height="${cellH}" rx="4" fill="${fill}" stroke="${C.border}" stroke-width="1.5"/>`;
    html += `<text x="${ax + cellW/2}" y="${ARRAY_Y + 10}" text-anchor="middle" fill="${C.muted}" font-size="9" font-family="monospace">[${i}]</text>`;
    html += `<text x="${ax + cellW/2}" y="${ARRAY_Y + 23}" text-anchor="middle" fill="${C.text}" font-size="13" font-weight="bold">${array[i]}</text>`;
  }

  // tree
  edges.forEach(e => {
    const fx = xOf[e.from] + R, fy = yOf[e.from] + R + TREE_OFFSET;
    const tx = xOf[e.to] + R,   ty = yOf[e.to] + R + TREE_OFFSET;
    html += `<line x1="${fx}" y1="${fy}" x2="${tx}" y2="${ty}" stroke="${C.border}" stroke-width="1.5"/>`;
  });

  nodes.forEach(n => {
    const cx = xOf[n.id] + R, cy = yOf[n.id] + R + TREE_OFFSET;
    const isHl = n.idx === hlIdx;
    const fill = isHl ? C.amber : C.blue;
    html += `<circle cx="${cx}" cy="${cy}" r="${R}" fill="${fill}" stroke="${fill}" stroke-width="1.5"/>`;
    html += `<text x="${cx}" y="${cy + 5}" text-anchor="middle" fill="${C.text}" font-size="13" font-weight="bold">${n.val}</text>`;
  });

  if (msg) {
    html += `<text x="8" y="${totalH - 8}" fill="${C.muted}" font-size="12" font-family="monospace">${escapeXml(msg)}</text>`;
  }

  svg.innerHTML = html;
}

export function renderHeapSort(svg, step) {
  const { snapshot, sorted = [], msg } = step;
  renderHeap(svg, step);
  // Append sorted array below
  const existing = svg.innerHTML;
  let html = existing;
  if (sorted.length) {
    const vb = svg.getAttribute('viewBox').split(' ').map(Number);
    const y = vb[3] - 8;
    html += `<text x="8" y="${y - 16}" fill="${C.muted}" font-size="11" font-family="monospace">Sorted: [${sorted.join(', ')}]</text>`;
  }
  svg.innerHTML = html;
}

export function renderMiniTree(svg, { nodes, edges }, useRed = false) {
  if (!nodes.length) { svg.innerHTML = ''; return; }
  const { xOf, yOf } = layoutTree(nodes, edges);
  const maxX = Math.max(...nodes.map(n => xOf[n.id])) + 32;
  const maxY = Math.max(...nodes.map(n => yOf[n.id])) + 32;
  svg.setAttribute('viewBox', `0 0 ${Math.max(maxX, 100)} ${Math.max(maxY + 10, 60)}`);
  let html = '';
  edges.forEach(e => {
    const fx = xOf[e.from]+12, fy = yOf[e.from]+12;
    const tx = xOf[e.to]+12, ty = yOf[e.to]+12;
    html += `<line x1="${fx}" y1="${fy}" x2="${tx}" y2="${ty}" stroke="${C.border}" stroke-width="1"/>`;
  });
  nodes.forEach(n => {
    const cx = xOf[n.id]+12, cy = yOf[n.id]+12;
    const fill = (useRed && n.red) ? C.red : C.blue;
    html += `<circle cx="${cx}" cy="${cy}" r="10" fill="${fill}"/>`;
    html += `<text x="${cx}" y="${cy+4}" text-anchor="middle" fill="${C.text}" font-size="9">${n.val}</text>`;
  });
  svg.innerHTML = html;
}

function escapeXml(s) { return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;'); }
