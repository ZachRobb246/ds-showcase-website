import { ListsPage }      from './pages/lists-page.js';
import { QueueStackPage } from './pages/queuestack-page.js';
import { TreesPage }      from './pages/trees-page.js';
import { HashPage }       from './pages/hashtables-page.js';
import { KnightsPage }    from './pages/knights-page.js';

const pages = {
  lists:      ListsPage,
  queuestack: QueueStackPage,
  trees:      TreesPage,
  hashtables: HashPage,
  knights:    KnightsPage,
};

let currentPage = null;

function route() {
  const hash = (location.hash.slice(1) || 'lists');
  const PageClass = pages[hash] || pages.lists;

  // highlight active link
  document.querySelectorAll('.nav-link').forEach(a => {
    a.classList.toggle('active', a.dataset.page === hash);
  });

  // teardown old page
  if (currentPage?.destroy) currentPage.destroy();

  const outlet = document.getElementById('page-outlet');
  outlet.innerHTML = '';

  currentPage = new PageClass(outlet);
  currentPage.mount();
}

window.addEventListener('hashchange', route);
document.addEventListener('DOMContentLoaded', route);
