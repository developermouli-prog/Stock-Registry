// Replaces browser-only storage with the local SQLite server when run via server.py.
// The existing UI calls persist() after every add/edit/delete; this writes both SQLite and the Excel workbook.
(() => {
  const saveToDatabase = () => fetch('/api/stocks', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(stocks) })
    .then(response => { if (!response.ok) throw new Error('Database save failed'); })
    .catch(() => toast('Could not save. Please keep server.py running.'));
  fetch('/api/stocks').then(response => { if (!response.ok) throw new Error(); return response.json(); }).then(items => { stocks = items.map(item => ({ ...item, sold: Number(item.sold || 0) })); persist = saveToDatabase; render(); if (typeof renderSales === 'function') renderSales(); }).catch(() => toast('Start server.py to use the SQLite database.'));
})();
