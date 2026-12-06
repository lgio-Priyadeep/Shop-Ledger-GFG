var test = require('node:test');
var assert = require('node:assert/strict');
var invoice = require('../lib/invoice');
var pricing = require('../lib/pricing');

var orders = [
  {
    id: 1001,
    coupon: '',
    items: [
      { id: 'rice', name: 'Rice', price: 100, qty: 2, hsn: '1006', gstRate: 5 },
      { id: 'ghee', name: 'Ghee', price: 200, qty: 1, hsn: '0405', gstRate: 12 }
    ],
    expectedInvoice: { subtotal: 400, discount: 0, tax: 34, cgst: 17, sgst: 17, total: 434 }
  },
  {
    id: 1002,
    coupon: 'SAVE10',
    items: [
      { id: 'dal', name: 'Dal', price: 500, qty: 1, hsn: '0713', gstRate: 5 },
      { id: 'tea', name: 'Tea', price: 300, qty: 1, hsn: '0902', gstRate: 18 }
    ],
    expectedInvoice: { subtotal: 800, discount: 80, tax: 71.1, cgst: 35.55, sgst: 35.55, total: 791.1 }
  },
  {
    id: 1004,
    coupon: 'SAVE10',
    items: [
      { id: 'rice', name: 'Rice', price: 1040, qty: 1, hsn: '1006', gstRate: 5 },
      { id: 'tea', name: 'Tea', price: 1200, qty: 1, hsn: '0902', gstRate: 18 }
    ],
    expectedInvoice: { subtotal: 2240, discount: 150, tax: 250.06, cgst: 125.03, sgst: 125.03, total: 2340.06 }
  },
  {
    id: 1008,
    coupon: '',
    items: [
      { id: 'tea', name: 'Tea', price: 100, qty: 2, hsn: '0902', gstRate: 18 },
      { id: 'syrup', name: 'Syrup', price: 150, qty: 2, hsn: '2106', gstRate: 18 }
    ],
    expectedInvoice: { subtotal: 500, discount: 0, tax: 90, cgst: 45, sgst: 45, total: 590 }
  }
];

orders.forEach(function (order) {
  test('Invoice figures for order #' + order.id, function () {
    var invoiceFigures = invoice.computeInvoiceFigures(order);
    var checkoutFigures = pricing.computeTotals(order.items, order.coupon);

    assert.deepEqual({
      subtotal: invoiceFigures.subtotal,
      discount: invoiceFigures.discount,
      tax: invoiceFigures.tax,
      cgst: invoiceFigures.cgst,
      sgst: invoiceFigures.sgst,
      total: invoiceFigures.total
    }, order.expectedInvoice);
    assert.equal(checkoutFigures.subtotal, order.expectedInvoice.subtotal);
  });
});

test('Invoice figures match checkout pricing for mixed slabs and capped coupons', function () {
  orders.forEach(function (order) {
    var invoiceFigures = invoice.computeInvoiceFigures(order);
    var checkoutFigures = pricing.computeTotals(order.items, order.coupon);

    assert.deepEqual({
      subtotal: invoiceFigures.subtotal,
      discount: invoiceFigures.discount,
      tax: invoiceFigures.tax,
      cgst: invoiceFigures.cgst,
      sgst: invoiceFigures.sgst,
      total: invoiceFigures.total
    }, {
      subtotal: checkoutFigures.subtotal,
      discount: checkoutFigures.discount,
      tax: checkoutFigures.tax,
      cgst: checkoutFigures.cgst,
      sgst: checkoutFigures.sgst,
      total: checkoutFigures.total
    });

    assert.deepEqual(invoiceFigures.rows.map(function (row) {
      return { hsn: row.hsn, gstPercent: row.gstPercent, line: row.line, lineTax: row.lineTax };
    }), checkoutFigures.lines.map(function (line) {
      return { hsn: line.hsn, gstPercent: line.gstPercent, line: line.gross, lineTax: line.tax };
    }));
  });
});

