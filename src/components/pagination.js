import { getPages } from '../lib/utils.js';

export function initPagination(elements) {
  const { pages, fromRow, toRow, totalRows, firstPage, previousPage, nextPage, lastPage } = elements;
  const template = pages.firstElementChild;
  pages.replaceChildren();
  let pageCount = 1;

  function applyPagination(query, state, action) {
    const limit = state.rowsPerPage;
    let page = state.page;
    switch (action?.name) {
      case 'page': break;
      case 'prev': page--; break;
      case 'next': page++; break;
      case 'last': page = pageCount; break;
      default: page = 1;
    }
    page = Math.max(1, Math.min(pageCount, page));
    return { ...query, limit, page };
  }

  function updatePagination(total, { page, limit }) {
    pageCount = Math.ceil(total / limit);
    const buttons = getPages(page, pageCount, 5).map(number => {
      const label = template.cloneNode(true);
      const input = label.querySelector('input');
      input.value = number;
      input.checked = number === page;
      label.querySelector('span').textContent = number;
      label.setAttribute('aria-label', `Goto page ${number}`);
      return label;
    });
    pages.replaceChildren(...buttons);
    firstPage.disabled = previousPage.disabled = page <= 1;
    lastPage.disabled = nextPage.disabled = page >= pageCount;
    fromRow.textContent = total ? (page - 1) * limit + 1 : 0;
    toRow.textContent = Math.min(page * limit, total);
    totalRows.textContent = total;
  }

  return { applyPagination, updatePagination };
}
