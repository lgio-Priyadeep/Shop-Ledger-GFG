var test = require('node:test');
var assert = require('node:assert/strict');
var invoice = require('../lib/invoice');
var pricing = require('../lib/pricing');

function item(name, price, qty, hsn, gstRate) {
  return { name: name, price: price, qty: qty, hsn: hsn, gstRate: gstRate };
}

test('CURRENT BEHAVIOUR: #1001 mixed GST order without a coupon', function () {
  var items = [
    item('Rice', 100, 2, '1006', 5),
    item('Ghee', 500, 1, '0405', 12)
  ];
  var order = { id: 1001, items: items, coupon: '' };
  var figures = invoice.computeInvoiceFigures(order);
  var checkout = pricing.computeTotals(items, '');

  assert.deepEqual(figures, {
    subtotal: 700,
    discount: 0,
    tax: 70,
    cgst: 35,
    sgst: 35,
    total: 770,
    rows: [
      { name: 'Rice', sku: '-', hsn: '1006', qty: 2, price: 100, gstPercent: 5, line: 200, lineTax: 10 },
      { name: 'Ghee', sku: '-', hsn: '0405', qty: 1, price: 500, gstPercent: 12, line: 500, lineTax: 60 }
    ]
  });
  assert.equal(checkout.subtotal, 700);
  assert.equal(checkout.tax, 70);
  assert.equal(checkout.total, 770);
});

test('CURRENT BEHAVIOUR: #1002 SAVE10 discounts the subtotal before tax', function () {
  var items = [
    item('Rice', 500, 1, '1006', 5),
    item('Ghee', 200, 1, '0405', 12)
  ];
  var order = { id: 1002, items: items, coupon: 'SAVE10' };
  var figures = invoice.computeInvoiceFigures(order);
  var checkout = pricing.computeTotals(items, 'SAVE10');

  assert.equal(figures.subtotal, 700);
  assert.equal(figures.discount, 70);
  assert.equal(figures.tax, 44.1);
  assert.equal(figures.total, 674.1);
  assert.equal(figures.rows[0].lineTax, 22.5);
  assert.equal(figures.rows[1].lineTax, 21.6);
  assert.deepEqual(
    { subtotal: checkout.subtotal, discount: checkout.discount, tax: checkout.tax, total: checkout.total },
    { subtotal: 700, discount: 70, tax: 44.1, total: 674.1 }
  );
});

test('CURRENT BEHAVIOUR: #1004 SAVE10 on ₹2,240 applies the ₹150 cap before tax', function () {
  var items = [
    item('Rice', 1000, 1, '1006', 5),
    item('Ghee', 800, 1, '0405', 12),
    item('Tea', 440, 1, '0902', 18)
  ];
  var order = { id: 1004, items: items, coupon: 'SAVE10' };
  var figures = invoice.computeInvoiceFigures(order);
  var checkout = pricing.computeTotals(items, 'SAVE10');

  assert.equal(figures.subtotal, 2240);
  assert.equal(figures.discount, 150);
  assert.equal(figures.tax, 210.12);
  assert.equal(figures.total, 2300.12);
  assert.deepEqual(
    { subtotal: checkout.subtotal, discount: checkout.discount, tax: checkout.tax, total: checkout.total },
    { subtotal: 2240, discount: 150, tax: 210.12, total: 2300.12 }
  );
});

test('INVOICE MATCHES CHECKOUT: #1004 applies the capped coupon before per-line GST', function () {
  var items = [
    item('Rice', 1000, 1, '1006', 5),
    item('Ghee', 800, 1, '0405', 12),
    item('Tea', 440, 1, '0902', 18)
  ];
  var order = { id: 1004, items: items, coupon: 'SAVE10' };
  var figures = invoice.computeInvoiceFigures(order);
  var checkout = pricing.computeTotals(items, 'SAVE10');

  assert.deepEqual(
    { subtotal: figures.subtotal, discount: figures.discount, tax: figures.tax, cgst: figures.cgst, sgst: figures.sgst, total: figures.total },
    { subtotal: checkout.subtotal, discount: checkout.discount, tax: checkout.tax, cgst: checkout.cgst, sgst: checkout.sgst, total: checkout.total }
  );
  assert.deepEqual(figures.rows.map(function (row) { return { hsn: row.hsn, gstPercent: row.gstPercent, lineTax: row.lineTax }; }), [
    { hsn: '1006', gstPercent: 5, lineTax: 46.65 },
    { hsn: '0405', gstPercent: 12, lineTax: 89.57 },
    { hsn: '0902', gstPercent: 18, lineTax: 73.9 }
  ]);
});

test('CURRENT BEHAVIOUR: #1008 all 18% items without a coupon', function () {
  var items = [
    item('Coffee', 300, 1, '0901', 18),
    item('Tea', 200, 2, '0902', 18)
  ];
  var order = { id: 1008, items: items, coupon: '' };
  var figures = invoice.computeInvoiceFigures(order);
  var checkout = pricing.computeTotals(items, '');

  assert.equal(figures.subtotal, 700);
  assert.equal(figures.discount, 0);
  assert.equal(figures.tax, 126);
  assert.equal(figures.total, 826);
  assert.equal(figures.rows[0].gstPercent, 18);
  assert.equal(figures.rows[1].gstPercent, 18);
  assert.equal(checkout.subtotal, 700);
  assert.equal(checkout.tax, 126);
  assert.equal(checkout.total, 826);
});
