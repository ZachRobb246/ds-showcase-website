const C = {
  light: '#2d3148', dark: '#1a1d2e',
  knight: '#e8eaf0', trail: '#4f8ef7',
  legal: '#3dd68c', text: '#e8eaf0',
  visited: '#4f8ef7', muted: '#6b7280',
};

export class KnightRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
  }

  draw(snapshot, legalMoves = [], animKnight = null) {
    const { board, size, row, col } = snapshot;
    const { ctx, canvas } = this;
    const dim = Math.min(canvas.width, canvas.height);
    const cell = Math.floor(dim / size);
    const offX = Math.floor((canvas.width - cell * size) / 2);
    const offY = Math.floor((canvas.height - cell * size) / 2);

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    const legalSet = new Set(legalMoves.map(([r, c]) => `${r},${c}`));
    const maxMove = snapshot.moveNum;

    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        const x = offX + c * cell, y = offY + r * cell;
        const isLight = (r + c) % 2 === 0;
        const moveN = board[r][c];
        const isLegal = legalSet.has(`${r},${c}`);

        ctx.fillStyle = isLight ? C.light : C.dark;
        ctx.fillRect(x, y, cell, cell);

        if (moveN > 0) {
          const age = (moveN - 1) / Math.max(maxMove - 1, 1);
          const alpha = 0.2 + age * 0.7;
          ctx.fillStyle = `rgba(79,142,247,${alpha})`;
          ctx.fillRect(x + 2, y + 2, cell - 4, cell - 4);

          ctx.fillStyle = C.text;
          ctx.font = `bold ${Math.floor(cell * 0.28)}px monospace`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(moveN, x + cell / 2, y + cell / 2);
        }

        if (isLegal) {
          ctx.strokeStyle = C.legal;
          ctx.lineWidth = 2.5;
          ctx.strokeRect(x + 2, y + 2, cell - 4, cell - 4);
          ctx.fillStyle = 'rgba(61,214,140,0.15)';
          ctx.fillRect(x + 2, y + 2, cell - 4, cell - 4);
        }
      }
    }

    // Draw knight
    const kr = animKnight ? animKnight.r : row;
    const kc = animKnight ? animKnight.c : col;
    if (kr >= 0 && kc >= 0) {
      const kx = offX + kc * cell + cell / 2;
      const ky = offY + kr * cell + cell / 2;
      ctx.font = `${Math.floor(cell * 0.65)}px serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('♞', kx, ky + 2);
    }
  }

  drawEmpty(size = 8) {
    const { ctx, canvas } = this;
    const dim = Math.min(canvas.width, canvas.height);
    const cell = Math.floor(dim / size);
    const offX = Math.floor((canvas.width - cell * size) / 2);
    const offY = Math.floor((canvas.height - cell * size) / 2);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        const x = offX + c * cell, y = offY + r * cell;
        ctx.fillStyle = (r + c) % 2 === 0 ? C.light : C.dark;
        ctx.fillRect(x, y, cell, cell);
      }
    }
  }

  cellFromClick(evt, size) {
    const rect = this.canvas.getBoundingClientRect();
    const mx = (evt.clientX - rect.left) * (this.canvas.width / rect.width);
    const my = (evt.clientY - rect.top) * (this.canvas.height / rect.height);
    const dim = Math.min(this.canvas.width, this.canvas.height);
    const cell = Math.floor(dim / size);
    const offX = Math.floor((this.canvas.width - cell * size) / 2);
    const offY = Math.floor((this.canvas.height - cell * size) / 2);
    const c = Math.floor((mx - offX) / cell);
    const r = Math.floor((my - offY) / cell);
    if (r >= 0 && r < size && c >= 0 && c < size) return [r, c];
    return null;
  }
}

/** Height chart — SVG polyline */
export function renderHeightChart(svg, bstHeights, llrbHeights) {
  if (!bstHeights.length) { svg.innerHTML = ''; return; }
  const W = 260, H = 80, PAD = 24;
  svg.setAttribute('viewBox', `0 0 ${W} ${H + 20}`);

  const maxH = Math.max(...bstHeights, ...llrbHeights, 1);
  const xs = bstHeights.map((_, i) => PAD + (i / Math.max(bstHeights.length - 1, 1)) * (W - PAD * 2));
  const ys = h => PAD + (1 - h / maxH) * (H - PAD * 2);

  const bstPts = bstHeights.map((h, i) => `${xs[i]},${ys(h)}`).join(' ');
  const llrbPts = llrbHeights.map((h, i) => `${xs[i]},${ys(h)}`).join(' ');

  let html = '';
  if (bstHeights.length > 1) {
    html += `<polyline points="${bstPts}" fill="none" stroke="#f76f6f" stroke-width="2"/>`;
    html += `<polyline points="${llrbPts}" fill="none" stroke="#3dd68c" stroke-width="2"/>`;
  }

  // Legend
  html += `<rect x="${PAD}" y="${H - 2}" width="10" height="3" fill="#f76f6f"/>`;
  html += `<text x="${PAD + 13}" y="${H + 4}" fill="#f76f6f" font-size="10" font-family="monospace">BST</text>`;
  html += `<rect x="${PAD + 46}" y="${H - 2}" width="10" height="3" fill="#3dd68c"/>`;
  html += `<text x="${PAD + 59}" y="${H + 4}" fill="#3dd68c" font-size="10" font-family="monospace">LLRB</text>`;

  // Axis labels
  html += `<text x="${PAD - 2}" y="${ys(maxH) + 4}" fill="#6b7280" font-size="9" font-family="monospace">${maxH}</text>`;
  html += `<text x="${PAD - 2}" y="${ys(0) + 4}" fill="#6b7280" font-size="9" font-family="monospace">0</text>`;
  html += `<line x1="${PAD - 2}" y1="${PAD}" x2="${PAD - 2}" y2="${ys(0)}" stroke="#2d3148" stroke-width="1"/>`;

  svg.innerHTML = html;
}
