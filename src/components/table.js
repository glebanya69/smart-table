import { cloneTemplate } from '../lib/utils.js';

export function initTable(settings, onAction) {
  const { tableTemplate, rowTemplate, before, after } = settings;
  const root = cloneTemplate(tableTemplate);
  const form = root.container;

  function addSection(name) {
    root[name] = cloneTemplate(name);
    return root[name].container;
  }

  form.prepend(...before.map(addSection));
  form.append(...after.map(addSection));

  form.addEventListener('submit', event => {
    event.preventDefault();
    onAction(event.submitter);
  });
  form.addEventListener('input', event => onAction(event.target));
  form.addEventListener('reset', () => {
    setTimeout(() => onAction(root.search.elements.reset), 0);
  });
  // Enter в текстовом поле не должен нажимать первую кнопку сортировки.
  form.addEventListener('keydown', event => {
    if (event.key === 'Enter' && event.target.type === 'text') {
      event.preventDefault();
      onAction();
    }
  });

  function render(items) {
    const rows = items.map(item => {
      const row = cloneTemplate(rowTemplate);
      for (const [key, cell] of Object.entries(row.elements)) {
        cell.textContent = item[key];
      }
      return row.container;
    });
    root.elements.rows.replaceChildren(...rows);
  }

  return { ...root, render };
}
