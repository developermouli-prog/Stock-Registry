// Professional one-page invoice PDF with a structured item table.
buildPdf = function (sale) {
  const safe = value => String(value ?? '').replace(/[\\()]/g, '\\$&').replace(/[^\x20-\x7E]/g, '?');
  const text = (x, y, size, value, bold = false) => `BT /F${bold ? 2 : 1} ${size} Tf ${x} ${y} Td (${safe(value)}) Tj ET`;
  const rect = (x, y, w, h, fill) => `${fill} rg ${x} ${y} ${w} ${h} re f`;
  const line = (x1, y1, x2, y2) => `0.84 0.86 0.93 RG 0.7 w ${x1} ${y1} m ${x2} ${y2} l S`;
  const price = value => `INR ${Number(value).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
  let stream = '';
  stream += rect(0, 760, 595, 82, '0.35 0.29 0.91') + '1 1 1 rg ' + text(46, 801, 25, 'STOCKWISE', true) + text(47, 781, 10, 'SALES INVOICE') + text(400, 801, 10, 'INVOICE DATE') + text(400, 783, 12, sale.date, true);
  stream += '0.12 0.14 0.28 rg ' + text(46, 725, 10, 'BILL TO', true) + text(46, 704, 14, sale.customerName, true) + text(46, 685, 10, `Phone: ${sale.customerPhone}`);
  stream += text(400, 725, 10, 'INVOICE NO.', true) + text(400, 704, 11, sale.id.slice(0, 8).toUpperCase());
  stream += rect(46, 620, 503, 28, '0.94 0.94 0.99') + '0.12 0.14 0.28 rg ' + text(58, 630, 9, 'ITEM', true) + text(330, 630, 9, 'QTY', true) + text(395, 630, 9, 'UNIT PRICE', true) + text(485, 630, 9, 'TOTAL', true);
  stream += text(58, 592, 11, sale.stockName, true) + text(58, 576, 9, `SKU: ${sale.sku}`) + text(335, 587, 11, sale.quantity) + text(395, 587, 10, price(sale.price)) + text(485, 587, 10, price(sale.total));
  stream += line(46, 558, 549, 558) + line(46, 526, 549, 526) + text(390, 500, 11, 'SUBTOTAL') + text(485, 500, 11, price(sale.total));
  stream += rect(360, 448, 189, 36, '0.35 0.29 0.91') + '1 1 1 rg ' + text(376, 461, 11, 'TOTAL', true) + text(466, 461, 12, price(sale.total), true);
  stream += line(46, 128, 549, 128) + text(46, 105, 9, 'Thank you for your purchase.') + text(46, 88, 8, 'This is a computer-generated invoice.');
  const objects = ['<< /Type /Catalog /Pages 2 0 R >>','<< /Type /Pages /Kids [3 0 R] /Count 1 >>','<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 5 0 R /F2 6 0 R >> >> /Contents 4 0 R >>',`<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`,'<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>','<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>'];
  let output = '%PDF-1.4\n', offsets = [0]; objects.forEach((object, index) => { offsets.push(output.length); output += `${index + 1} 0 obj\n${object}\nendobj\n`; }); const start = output.length;
  output += `xref\n0 7\n0000000000 65535 f \n${offsets.slice(1).map(offset => `${String(offset).padStart(10,'0')} 00000 n \n`).join('')}trailer\n<< /Size 7 /Root 1 0 R >>\nstartxref\n${start}\n%%EOF`;
  return new Blob([output], { type: 'application/pdf' });
};
