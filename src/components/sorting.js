import { sortMap } from '../lib/sort.js';

export function initSorting(columns) {
  return (query, state, action) => {
    if (action?.name === 'sort' || action?.type === 'reset') {
      for (const button of Object.values(columns)) {
        button.dataset.value = button === action ? sortMap[button.dataset.value] : 'none';
      }
    }
    const selected = Object.values(columns).find(button => button.dataset.value !== 'none');
    if (!selected) return query;
    const { field, value } = selected.dataset;
    return { ...query, sort: `${field}:${value}` };
  };
}
