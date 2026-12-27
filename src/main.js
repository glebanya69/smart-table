import './fonts/ys-display/fonts.css';
import './style.css';

import { initData } from './data.js';
import { processFormData } from './lib/utils.js';
import { initTable } from './components/table.js';
import { initPagination } from './components/pagination.js';
import { initFiltering } from './components/filtering.js';
import { initSearching } from './components/searching.js';
import { initSorting } from './components/sorting.js';

const api = initData();
const sampleTable = initTable({
  tableTemplate: 'table',
  rowTemplate: 'row',
  before: ['search', 'header', 'filter'],
  after: ['pagination']
}, handleAction);

const { applyPagination, updatePagination } = initPagination(sampleTable.pagination.elements);
const { applyFiltering, updateIndexes } = initFiltering(sampleTable.filter.elements);
const applySorting = initSorting(sampleTable.header.elements);
const applySearching = initSearching(sampleTable.search.elements.search.name);

const message = document.createElement('div');
message.setAttribute('role', 'status');
const retry = document.createElement('button');
retry.type = 'button';
retry.textContent = 'Try again';
retry.hidden = true;
document.querySelector('#app').append(message, retry, sampleTable.container);

let ready = false;
let latest = 0;
let timer;

function collectState() {
  const state = processFormData(new FormData(sampleTable.container));
  return { ...state, page: Number(state.page) || 1, rowsPerPage: Number(state.rowsPerPage) };
}

function handleAction(action) {
  if (!ready) return;
  clearTimeout(timer);
  latest++;
  if (action?.type === 'text') {
    timer = setTimeout(() => render(action), 300);
  } else {
    render(action);
  }
}

function showError(error) {
  sampleTable.render([]);
  updatePagination(0, { page: 1, limit: collectState().rowsPerPage });
  message.textContent = error.message;
  retry.hidden = false;
}

async function render(action) {
  const id = ++latest;
  const state = collectState();
  let query = {};
  query = applySearching(query, state, action);
  query = applyFiltering(query, state, action);
  query = applySorting(query, state, action);
  query = applyPagination(query, state, action);

  retry.hidden = true;
  message.textContent = '';
  sampleTable.container.setAttribute('aria-busy', 'true');
  try {
    const { total, items } = await api.getRecords(query);
    // Медленный ответ на предыдущий запрос не должен заменять свежие строки.
    if (id !== latest) return;
    updatePagination(total, query);
    sampleTable.render(items);
    if (!total) message.textContent = 'No results';
  } catch (error) {
    if (id === latest) showError(error);
  } finally {
    if (id === latest) sampleTable.container.setAttribute('aria-busy', 'false');
  }
}

async function init() {
  retry.hidden = true;
  message.textContent = 'Loading…';
  const indexes = await api.getIndexes();
  updateIndexes(sampleTable.filter.elements, { searchBySeller: indexes.sellers });
  ready = true;
}

function start() {
  init().then(render).catch(showError);
}

retry.addEventListener('click', start);
start();
