// Display remaining inventory (received quantity minus sales) across the whole application.
const remainingStock = stock => Math.max(0, Number(stock.quantity || 0) - Number(stock.sold || 0));
status = stock => remainingStock(stock) <= Number(stock.threshold || 0) ? '<span class="status low">Low stock</span>' : '<span class="status good">In stock</span>';
renderDashboard = function () {
  const from = $('#dashStart').value, to = $('#dashEnd').value;
  const selected = stocks.filter(stock => inRange(stock.date, from, to));
  const value = stocks.reduce((sum, stock) => sum + remainingStock(stock) * Number(stock.price || 0), 0);
  const units = stocks.reduce((sum, stock) => sum + remainingStock(stock), 0);
  const low = stocks.filter(stock => remainingStock(stock) <= Number(stock.threshold || 0));
  $('#totalValue').textContent = money(value); $('#totalUnits').textContent = units.toLocaleString('en-IN');
  $('#receivedUnits').textContent = selected.reduce((sum, stock) => sum + remainingStock(stock), 0).toLocaleString('en-IN');
  $('#lowStock').textContent = low.length; $('#lowInfo').textContent = low.length ? `${low.map(stock => stock.name).slice(0, 2).join(', ')}${low.length > 2 ? ' + more' : ''}` : 'All items healthy';
  $('#recentTable').innerHTML = [...stocks].sort((a,b) => b.date.localeCompare(a.date)).slice(0,5).map(stock => `<tr><td><div class="item-cell"><span class="item-icon">▣</span>${esc(stock.name)}</div></td><td>${esc(stock.category)}</td><td>${remainingStock(stock)}</td><td>${money(stock.price)}</td><td>${formatDate(stock.date)}</td><td>${status(stock)}</td></tr>`).join('') || empty(6);
  const groups = {}; stocks.forEach(stock => groups[stock.category] = (groups[stock.category] || 0) + remainingStock(stock)); const max = Math.max(...Object.values(groups), 1);
  $('#categoryList').innerHTML = Object.entries(groups).sort((a,b) => b[1]-a[1]).slice(0,4).map(([name, units]) => `<div class="category-row"><div class="category-meta"><b>${esc(name)}</b><span>${units} units</span></div><div class="bar"><i style="width:${units / max * 100}%"></i></div></div>`).join(''); drawChart(selected);
};
renderStocks = function () {
  const rows = filtered('stock'); $('#stockResultText').textContent = `${rows.length} item${rows.length === 1 ? '' : 's'}`;
  $('#stocksTable').innerHTML = rows.map(stock => `<tr><td><div class="item-cell"><span class="item-icon">▣</span><button class="stock-link" onclick="showDetails('${stock.id}')">${esc(stock.name)}</button></div></td><td>${esc(stock.sku)}</td><td>${esc(stock.category)}</td><td>${remainingStock(stock)} ${status(stock)}</td><td>${money(stock.price)}</td><td>${money(remainingStock(stock)*stock.price)}</td><td>${formatDate(stock.date)}</td><td><button class="action-btn" onclick="editStock('${stock.id}')">Edit</button><button class="action-btn delete" onclick="askDelete('${stock.id}')">Delete</button></td></tr>`).join('') || empty(8);
};
renderReports = function () {
  const rows = filtered('report'), value = rows.reduce((sum, stock) => sum + remainingStock(stock) * stock.price, 0);
  $('#reportValue').textContent = money(value); $('#reportEntries').textContent = rows.length; $('#reportUnits').textContent = rows.reduce((sum, stock) => sum + remainingStock(stock), 0); $('#reportResultText').textContent = `${rows.length} matching entr${rows.length === 1 ? 'y' : 'ies'}`;
  $('#reportsTable').innerHTML = rows.map(stock => `<tr><td>${esc(stock.name)}</td><td>${esc(stock.sku)}</td><td>${esc(stock.category)}</td><td>${remainingStock(stock)}</td><td>${money(stock.price)}</td><td>${money(remainingStock(stock)*stock.price)}</td><td>${formatDate(stock.date)}</td><td>${esc(stock.supplier || '—')}</td></tr>`).join('') || empty(8);
};
render = function () { categoryOptions(); renderDashboard(); renderStocks(); renderReports(); if (typeof renderSales === 'function') renderSales(); $('#stockCount').textContent = stocks.length; };
render();
