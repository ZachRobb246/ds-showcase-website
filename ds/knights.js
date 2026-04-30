const MOVES = [[-2,-1],[-2,1],[-1,-2],[-1,2],[1,-2],[1,2],[2,-1],[2,1]];

/** KnightTourBoard */
export class KnightTourBoard {
  constructor(size = 8) {
    this.size = size;
    this.board = Array.from({ length: size }, () => new Array(size).fill(0));
    this.moveNum = 0;
    this.row = -1; this.col = -1;
  }

  reset() {
    this.board = Array.from({ length: this.size }, () => new Array(this.size).fill(0));
    this.moveNum = 0; this.row = -1; this.col = -1;
  }

  isValid(r, c) { return r >= 0 && r < this.size && c >= 0 && c < this.size && this.board[r][c] === 0; }

  makeMove(r, c) {
    if (!this.isValid(r, c) && this.moveNum > 0) throw new Error('Invalid move');
    this.moveNum++;
    this.board[r][c] = this.moveNum;
    this.row = r; this.col = c;
  }

  getLegalMoves(r, c) {
    return MOVES.map(([dr, dc]) => [r + dr, c + dc]).filter(([nr, nc]) => this.isValid(nr, nc));
  }

  countLegalMoves(r, c) { return this.getLegalMoves(r, c).length; }

  snapshot() {
    return {
      board: this.board.map(row => row.slice()),
      size: this.size,
      moveNum: this.moveNum,
      row: this.row,
      col: this.col,
    };
  }
}

/** LLRB BinaryTree for ScoredMove */
class LLRBNode {
  constructor(val) { this.val = val; this.left = null; this.right = null; this.red = true; }
}

export class LLRBTree {
  constructor() { this.root = null; this._height = 0; }

  _isRed(n) { return n !== null && n.red; }

  _rotateLeft(n) {
    const x = n.right; n.right = x.left; x.left = n;
    x.red = n.red; n.red = true; return x;
  }
  _rotateRight(n) {
    const x = n.left; n.left = x.right; x.right = n;
    x.red = n.red; n.red = true; return x;
  }
  _flipColors(n) { n.red = !n.red; n.left.red = !n.left.red; n.right.red = !n.right.red; }

  insert(val) {
    this.root = this._insert(this.root, val);
    this.root.red = false;
    this._height = this._calcHeight(this.root);
  }

  _insert(n, val) {
    if (!n) return new LLRBNode(val);
    if (val < n.val) n.left = this._insert(n.left, val);
    else if (val > n.val) n.right = this._insert(n.right, val);
    else n.val = val;
    if (this._isRed(n.right) && !this._isRed(n.left)) n = this._rotateLeft(n);
    if (this._isRed(n.left) && this._isRed(n.left?.left)) n = this._rotateRight(n);
    if (this._isRed(n.left) && this._isRed(n.right)) this._flipColors(n);
    return n;
  }

  findMin() {
    let c = this.root;
    while (c?.left) c = c.left;
    return c ? c.val : null;
  }

  getHeight() { return this._height; }
  _calcHeight(n) { return n ? 1 + Math.max(this._calcHeight(n.left), this._calcHeight(n.right)) : 0; }

  toVizNodes() {
    const nodes = [], edges = [];
    let id = 0;
    const walk = (n, parent = null) => {
      if (!n) return;
      const myId = id++;
      n._id = myId;
      nodes.push({ id: myId, val: n.val, red: n.red });
      if (parent !== null) edges.push({ from: parent, to: myId });
      walk(n.left, myId); walk(n.right, myId);
    };
    walk(this.root);
    return { nodes, edges };
  }
}

/** Plain BST for comparison */
export class PlainBST {
  constructor() { this.root = null; this._height = 0; }

  insert(val) { this.root = this._ins(this.root, val); this._height = this._h(this.root); }
  _ins(n, val) {
    if (!n) return { val, left: null, right: null };
    if (val < n.val) n.left = this._ins(n.left, val);
    else if (val > n.val) n.right = this._ins(n.right, val);
    return n;
  }
  findMin() { let c = this.root; while (c?.left) c = c.left; return c ? c.val : null; }
  getHeight() { return this._height; }
  _h(n) { return n ? 1 + Math.max(this._h(n.left), this._h(n.right)) : 0; }

  toVizNodes() {
    const nodes = [], edges = [];
    let id = 0;
    const walk = (n, parent = null) => {
      if (!n) return;
      const myId = id++;
      n._id = myId;
      nodes.push({ id: myId, val: n.val, red: false });
      if (parent !== null) edges.push({ from: parent, to: myId });
      walk(n.left, myId); walk(n.right, myId);
    };
    walk(this.root);
    return { nodes, edges };
  }
}

/** Warnsdorff AI solver — returns array of move steps */
export function solveTour(size = 8, startRow = 0, startCol = 0) {
  const board = new KnightTourBoard(size);
  board.makeMove(startRow, startCol);

  const moveSteps = [];
  const bstHeights = [], llrbHeights = [];

  let row = startRow, col = startCol;

  while (true) {
    const legal = board.getLegalMoves(row, col);
    if (legal.length === 0) break;

    const scored = legal.map(([r, c]) => ({ r, c, score: board.countLegalMoves(r, c) }));

    const bst = new PlainBST();
    const llrb = new LLRBTree();
    for (const m of scored) { bst.insert(m.score); llrb.insert(m.score); }

    const bstH = bst.getHeight(), llrbH = llrb.getHeight();
    bstHeights.push(bstH); llrbHeights.push(llrbH);

    const best = scored.reduce((a, b) => b.score < a.score ? b : a);
    board.makeMove(best.r, best.c);
    row = best.r; col = best.col = best.c;

    moveSteps.push({
      snapshot: board.snapshot(),
      bstViz: bst.toVizNodes(),
      llrbViz: llrb.toVizNodes(),
      bstH, llrbH,
      bstHeights: bstHeights.slice(),
      llrbHeights: llrbHeights.slice(),
      scored,
      chosenRow: best.r, chosenCol: best.c,
    });
  }

  const solved = board.moveNum === size * size;
  return { steps: moveSteps, solved, bstHeights, llrbHeights, finalSnapshot: board.snapshot() };
}
