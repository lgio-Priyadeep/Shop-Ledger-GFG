var test = require('node:test');
var assert = require('node:assert/strict');
var orders = require('../lib/orders');
var dates = require('../lib/dates');
var ledger = require('../lib/ledger');

function order(id, date) {
  return { id: id, date: date };
}

function customerDb() {
  return {
    nextSettlementId: 501,
    settlements: [],
    customers: [{
      id: 7,
      name: 'Meera',
      openingBalance: 0,
      totalBilled: 2432.01,
      totalSettled: 1200,
      balance: 1232.01
    }]
  };
}

test('orders.list sorts existing DD/MM/YYYY dates newest first', function () {
  var db = {
    orders: [
      order(1, '15/03/2022'),
      order(2, '30/01/2022'),
      order(3, '28/12/2021')
    ]
  };

  assert.deepEqual(orders.list(db).map(function (item) { return item.id; }), [1, 2, 3]);
});

test('orders.list applies inclusive date-picker filters to DD/MM/YYYY orders', function () {
  var db = {
    orders: [
      order(1, '15/03/2022'),
      order(2, '30/01/2022'),
      order(3, '28/12/2021')
    ]
  };

  assert.deepEqual(orders.list(db, { from: '2022-01-01' }).map(function (item) { return item.id; }), [1, 2]);
  assert.deepEqual(orders.list(db, { to: '2022-03-15' }).map(function (item) { return item.id; }), [1, 2, 3]);
  assert.deepEqual(orders.list(db, { from: '2022-01-01', to: '2022-03-15' }).map(function (item) { return item.id; }), [1, 2]);
});

test('dates.normalizeDateKey returns a sortable key for picker and stored dates', function () {
  assert.equal(dates.normalizeDateKey('2022-03-15'), '2022-03-15');
  assert.equal(dates.normalizeDateKey(' 15/03/2022 '), '2022-03-15');
  assert.equal(dates.normalizeDateKey('2022-3-5'), '2022-03-05');
  assert.equal(dates.normalizeDateKey('not-a-date'), 'not-a-date');
  assert.equal(dates.normalizeDateKey(''), '');
});

test('ledger.recordSettlement numeric amount updates Meera balance to 732.01', function () {
  var db = customerDb();
  var result = ledger.recordSettlement(db, 7, 500, 'cash');

  assert.equal(result.ok, true);
  assert.equal(result.customer.totalSettled, 1700);
  assert.equal(result.customer.balance, 732.01);
  assert.equal(result.settlement.amount, 500);
  assert.equal(typeof result.settlement.amount, 'number');
});

test('ledger.recordSettlement converts string amounts before updating totals', function () {
  var db = customerDb();
  var result = ledger.recordSettlement(db, 7, '500', 'cash');

  assert.equal(result.ok, true);
  assert.equal(result.customer.totalSettled, 1700);
  assert.equal(result.customer.balance, 732.01);
  assert.equal(result.settlement.amount, 500);
});

test('ledger.recordSettlement rejects zero, negative, and non-numeric amounts', function () {
  var zeroDb = customerDb();
  var negativeDb = customerDb();
  var textDb = customerDb();

  assert.deepEqual(ledger.recordSettlement(zeroDb, 7, 0), {
    ok: false,
    error: 'Settlement amount must be greater than zero'
  });
  assert.deepEqual(ledger.recordSettlement(negativeDb, 7, -1), {
    ok: false,
    error: 'Settlement amount must be greater than zero'
  });

  assert.deepEqual(ledger.recordSettlement(textDb, 7, 'abc'), {
    ok: false,
    error: 'Settlement amount must be greater than zero'
  });
});

test('orders.list sorts newest first by calendar date and applies picker range inclusively', function () {
  var db = {
    orders: [
      order(1, '15/03/2022'),
      order(2, '30/01/2022'),
      order(3, '28/12/2021')
    ]
  };

  assert.deepEqual(orders.list(db).map(function (item) { return item.id; }), [1, 2, 3]);
  assert.deepEqual(orders.list(db, { from: '2022-01-01', to: '2022-03-15' }).map(function (item) { return item.id; }), [1, 2]);
});

test('ledger.recordSettlement treats JSON string amounts as numbers and rejects invalid amounts', function () {
  var db = customerDb();
  var result = ledger.recordSettlement(db, 7, '500', 'cash');

  assert.equal(result.ok, true);
  assert.equal(result.customer.totalSettled, 1700);
  assert.equal(result.customer.balance, 732.01);
  assert.equal(result.settlement.amount, 500);
  assert.equal(typeof result.settlement.amount, 'number');
  assert.equal(ledger.recordSettlement(customerDb(), 7, 0).ok, false);
  assert.equal(ledger.recordSettlement(customerDb(), 7, -1).ok, false);
  assert.equal(ledger.recordSettlement(customerDb(), 7, 'abc').ok, false);
  assert.equal(ledger.recordSettlement(customerDb(), 7, true).ok, false);
});
