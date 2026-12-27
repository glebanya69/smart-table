const BASE_URL = 'https://webinars.webdev.education-services.ru/sp7-api';

async function request(path) {
  const response = await fetch(BASE_URL + path);
  if (!response.ok) throw new Error(`Ошибка сервера ${response.status}`);
  return response.json();
}

export function initData() {
  let sellers;
  let customers;
  let lastQuery;
  let lastResult;
  let requestId = 0;

  async function getIndexes() {
    if (!sellers || !customers) {
      [sellers, customers] = await Promise.all([
        request('/sellers'),
        request('/customers')
      ]);
    }
    return { sellers, customers };
  }

  function mapRecords(data) {
    return data.map(item => ({
      id: item.receipt_id,
      date: item.date,
      seller: sellers[item.seller_id],
      customer: customers[item.customer_id],
      total: item.total_amount
    }));
  }

  async function getRecords(query, isUpdated = false) {
    const id = ++requestId;
    const qs = new URLSearchParams(query).toString();
    if (!isUpdated && lastQuery === qs) return lastResult;
    await getIndexes();
    const { total, items } = await request('/records?' + qs);
    const result = { total, items: mapRecords(items) };
    if (id === requestId) {
      lastQuery = qs;
      lastResult = result;
    }
    return result;
  }

  return { getIndexes, getRecords };
}
