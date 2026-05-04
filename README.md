# DS Showcase

An interactive browser-based visualizer for fundamental data structures, with step-by-step animations of insert, delete, and search operations. Originally implemented in C++, ported to JavaScript for in-browser execution.

**[Live Demo →](https://zachrobb246.github.io/ds-showcase-website/)**

![DS Showcase — Hash Tables view](screenshot.png)

## About

This project started as coursework in Data Structure Implementation & Analysis (ICS 46) at UC Irvine, where I implemented the underlying data structures in C++. I extended it on my own by porting the core logic to JavaScript and building a unified web interface, so the structures could be visualized and interacted with directly in the browser.

The goal was to make the internal behavior of common data structures — pointer manipulation, collision resolution, recursive traversal — visible rather than abstract.

## What's Included

- **Lists** — singly-linked node insertion, deletion, traversal
- **Queues & Stacks** — FIFO and LIFO operations
- **BST & Heap** — binary search tree and heap operations
- **Hash Tables** — three competing collision-resolution strategies side by side:
  - Separate Chaining
  - Linear Probing
  - Cuckoo Hashing
- **Knight's Tour** — recursive backtracking visualization on a chessboard

Each section animates the underlying operations step-by-step. Hash tables include a live load factor display. Animation speed is adjustable, and operations can be stepped through one at a time.

## Tech Stack

- **Frontend:** Vanilla HTML, CSS, JavaScript (no frameworks)
- **Original C++ implementations:** built and tested with CMake + Google Test
- **Hosting:** GitHub Pages (static site)

## Running Locally

The site is fully static — no build step or server required.

```bash
git clone https://github.com/ZachRobb246/ds-showcase-website.git
cd ds-showcase-website
open index.html
```

Or just visit the [live demo](https://zachrobb246.github.io/ds-showcase-website/).

## What I Learned

- Translating algorithmic logic across languages (C++ → JavaScript) without losing behavioral correctness
- Designing a single UI that exposes a consistent interface over very different underlying structures
- Building a controllable animation loop (step/play/speed) on top of imperative data structure operations
- Tradeoffs between visualization clarity and animation fidelity, especially for pointer-heavy operations like cuckoo hashing's eviction chains

## Author

**Zachary Robb** — CS undergraduate at UC Irvine
[GitHub](https://github.com/ZachRobb246) · [LinkedIn](https://linkedin.com/in/zachary-robb111)
