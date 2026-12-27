import './fonts/ys-display/fonts.css';
import './style.css';

import { initData } from './data.js';
import { data as initialData } from './data/dataset_1.js';
import { makeIndex, processFormData } from './lib/utils.js';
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

let latest = 0;
let timer;
let indexesPromise;

function collectState() {
  const state = processFormData(new FormData(sampleTable.container));
  return { ...state, page: Number(state.page) || 1, rowsPerPage: Number(state.rowsPerPage) };
}

// Для предварительного показа используем снимок из стартового проекта.
const fullName = person => `${person.first_name} ${person.last_name}`;
const sellers = makeIndex(initialData.sellers, 'id', fullName);
const customers = makeIndex(initialData.customers, 'id', fullName);
const snapshot = initialData.purchase_records.map(item => ({
  date: item.date,
  seller: sellers[item.seller_id],
  customer: customers[item.customer_id],
  total: item.total_amount
}));

function getPreview(query) {
  const contains = (text, value) => !value || text.toLowerCase().includes(value.toLowerCase());
  const min = Number(query['filter[totalFrom]'] ?? -Infinity);
  const max = Number(query['filter[totalTo]'] ?? Infinity);
  const records = snapshot.filter(({ date, customer, seller, total }) =>
    contains(date, query['filter[date]']) &&
    contains(customer, query['filter[customer]']) &&
    (!query['filter[seller]'] || seller === query['filter[seller]']) &&
    total >= min && total <= max &&
    [date, customer, seller].some(text => contains(text, query.search))
  );

  if (query.sort) {
    const [field, order] = query.sort.split(':');
    const direction = order === 'up' ? 1 : -1;
    records.sort((a, b) => {
      if (a[field] === b[field]) return 0;
      return a[field] > b[field] ? direction : -direction;
    });
  }

  const start = (query.page - 1) * query.limit;
  return { total: records.length, items: records.slice(start, start + query.limit) };
}

function display({ total, items }, query) {
  updatePagination(total, query);
  sampleTable.render(items);
}

async function init() {
  const indexes = await api.getIndexes();
  const fields = sampleTable.filter.elements;
  const selected = fields.searchBySeller.value;
  updateIndexes(fields, { searchBySeller: indexes.sellers });
  fields.searchBySeller.value = selected;
}

async function render(query, id) {
  try {
    // Все параллельные запросы ждут одну загрузку справочников.
    indexesPromise ??= init().catch(error => {
      indexesPromise = undefined;
      throw error;
    });
    await indexesPromise;
    if (id !== latest) return;
    const result = await api.getRecords(query);
    if (id !== latest) return;
    display(result, query);
    message.textContent = result.total ? '' : 'No results';
  } catch (error) {
    if (id !== latest) return;
    message.textContent = 'Showing local data. ' + error.message;
    retry.hidden = false;
  } finally {
    if (id === latest) sampleTable.container.setAttribute('aria-busy', 'false');
  }
}

function handleAction(action) {
  clearTimeout(timer);
  const id = ++latest;
  const state = collectState();
  let query = {};
  query = applySearching(query, state, action);
  query = applyFiltering(query, state, action);
  query = applySorting(query, state, action);
  query = applyPagination(query, state, action);

  retry.hidden = true;
  sampleTable.container.setAttribute('aria-busy', 'true');
  message.textContent = 'Updating…';
  display(getPreview(query), query);

  // Задержка при наборе текста касается только сетевого запроса.
  if (action?.type === 'text') {
    timer = setTimeout(() => render(query, id), 250);
  } else {
    render(query, id);
  }
}

retry.addEventListener('click', () => handleAction({ name: 'page' }));
updateIndexes(sampleTable.filter.elements, { searchBySeller: sellers });
handleAction();
