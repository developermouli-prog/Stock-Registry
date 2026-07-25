// Browser validation plus numeric-only customer phone handling.
(() => {
  const phone = document.querySelector('#customerPhone');
  phone.addEventListener('input', () => { phone.value = phone.value.replace(/\D/g, '').slice(0, 10); });
  const previousSale = currentSale;
  currentSale = () => {
    if (!document.querySelector('#saleForm').reportValidity()) return null;
    const sale = previousSale();
    if (sale && !/^\d{10}$/.test(sale.customerPhone)) { phone.setCustomValidity('Enter exactly 10 digits.'); phone.reportValidity(); phone.setCustomValidity(''); return null; }
    return sale;
  };
  document.querySelector('#previewBill').onclick = () => { const sale = currentSale(); if (sale) preview(sale); };
  document.querySelectorAll('input[required],textarea[required],select[required]').forEach(field => field.addEventListener('input', () => field.setCustomValidity('')));
})();
