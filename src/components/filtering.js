export function initFiltering(elements) {
  function updateIndexes(fields, indexes) {
    for (const [key, values] of Object.entries(indexes)) {
      const select = fields[key];
      select.length = 1;
      for (const name of Object.values(values)) {
        select.add(new Option(name, name));
      }
    }
  }

  function applyFiltering(query, state, action) {
    const filter = {};
    for (const field of Object.values(elements)) {
      if (!field.matches('input, select')) continue;
      if (action?.name === 'clear' && action.dataset.field === field.name) {
        field.value = '';
      }
      const value = field.value.trim();
      if (value) filter[`filter[${field.name}]`] = value;
    }
    return { ...query, ...filter };
  }

  return { applyFiltering, updateIndexes };
}
