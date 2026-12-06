var test = require('node:test');
var assert = require('node:assert/strict');
var inventory = require('../lib/inventory');
var orders = require('../lib/orders');

test('CURRENT BEHAVIOUR: check allows buying exactly the last sellable unit', function () {
  var products = [{ id: 1, name: 'Tea', stock: 1, reserved: 0 }];

  assert.deepEqual(inventory.check(products, [{ id: 1, qty: 1 }]), { ok: true });
});

test('CURRENT BEHAVIOUR: check rejects more than sellable stock and allows zero quantity', function () {
  var products = [{ id: 1, name: 'Tea', stock: 1, reserved: 0 }];

  assert.deepEqual(inventory.check(products, [{ id: 1, qty: 2 }]), {
    ok: false,
    msg: 'Tea is out of stock (1 sellable available)'
  });
  assert.deepEqual(inventory.check(products, [{ id: 1, qty: 0 }]), { ok: true });
});

test('CURRENT BEHAVIOUR: check allows quantity equal to stock remaining after reservations', function () {
  var products = [{ id: 1, name: 'Tea', stock: 4, reserved: 3 }];

  assert.deepEqual(inventory.check(products, [{ id: 1, qty: 1 }]), { ok: true });
});

test('CURRENT BEHAVIOUR: cancelling a pending order restores deducted stock and preserves reservations', function () {
  var product = { id: 1, sku: 'TEA-1', name: 'Tea', hsn: '0902', price: 10, stock: 4, reserved: 0 };
  var items = [{ id: product.id, sku: product.sku, name: product.name, hsn: product.hsn, price: product.price, qty: 1 }];
  var db = {
    products: [product],
    orders: [{ id: 1001, status: 'pending', paymentMode: 'cash', items: items }]
  };
  var before = { stock: product.stock, reserved: product.reserved };

  inventory.reserve(db.products, items);
  var afterReserve = { stock: product.stock, reserved: product.reserved };
  var result = orders.cancel(db, 1001, 'Test cancellation');
  var afterCancel = { stock: product.stock, reserved: product.reserved };

  assert.equal(result.ok, true);
  assert.deepEqual({ before: before, afterReserve: afterReserve, afterCancel: afterCancel }, {
    before: { stock: 4, reserved: 0 },
    afterReserve: { stock: 3, reserved: 0 },
    afterCancel: { stock: 4, reserved: 0 }
  });
});

test('FIX: check allows the full sellable quantity and rejects anything above it', function () {
  var products = [{ id: 1, name: 'Tea', stock: 4, reserved: 3 }];

  assert.deepEqual(inventory.check(products, [{ id: 1, qty: 1 }]), { ok: true });
  assert.equal(inventory.check(products, [{ id: 1, qty: 2 }]).ok, false);
});

test('FIX: cancelling a pending order restores stock once and preserves reservations', function () {
  var product = { id: 1, sku: 'TEA-1', name: 'Tea', hsn: '0902', price: 10, stock: 4, reserved: 1 };
  var items = [{ id: product.id, sku: product.sku, name: product.name, hsn: product.hsn, price: product.price, qty: 3 }];
  var db = {
    products: [product],
    orders: [{ id: 1001, status: 'pending', paymentMode: 'cash', items: items }]
  };

  inventory.reserve(db.products, items);
  assert.deepEqual({ stock: product.stock, reserved: product.reserved }, { stock: 1, reserved: 1 });
  assert.equal(orders.cancel(db, 1001, 'Test cancellation').ok, true);
  assert.deepEqual({ stock: product.stock, reserved: product.reserved }, { stock: 4, reserved: 1 });
  assert.equal(orders.cancel(db, 1001, 'Repeated cancellation').ok, false);
  assert.deepEqual({ stock: product.stock, reserved: product.reserved }, { stock: 4, reserved: 1 });
});

