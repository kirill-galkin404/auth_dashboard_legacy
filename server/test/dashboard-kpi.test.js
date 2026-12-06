var test = require('node:test');
var assert = require('node:assert');
var app = require('../app');
var support = require('./support');

var JUST_UNDER_ONE = 1 - Number.EPSILON / 2;

function kpisOf(res) {
  assert.strictEqual(res.status, 200);
  return res.body.kpis;
}

test('dashboard KPIs: revenue, users and orders bounds, type and freshness', async function (t) {
  var ctx = await support.start(app);
  t.after(function () { ctx.server.close(); });
  var cookie = await support.login(ctx.port);

  await t.test('Math.random at 0 gives the minimum integers', async function () {
    var k = kpisOf(await support.withRandom(0, function () {
      return support.request(ctx.port, 'GET', '/api/dashboard', undefined, cookie);
    }));
    assert.ok(Number.isInteger(k.revenue) && Number.isInteger(k.users) && Number.isInteger(k.orders));
    assert.strictEqual(k.revenue, 10000);
    assert.strictEqual(k.users, 100);
    assert.strictEqual(k.orders, 50);
  });

  await t.test('Math.random just under 1 gives the maximum integers', async function () {
    assert.ok(JUST_UNDER_ONE < 1);
    var k = kpisOf(await support.withRandom(JUST_UNDER_ONE, function () {
      return support.request(ctx.port, 'GET', '/api/dashboard', undefined, cookie);
    }));
    assert.ok(Number.isInteger(k.revenue) && Number.isInteger(k.users) && Number.isInteger(k.orders));
    assert.strictEqual(k.revenue, 99999);
    assert.strictEqual(k.users, 9999);
    assert.strictEqual(k.orders, 2000);
  });

  await t.test('200 live requests stay in range and vary', async function () {
    var seen = { revenue: new Set(), users: new Set(), orders: new Set() };
    var ranges = { revenue: [10000, 99999], users: [100, 9999], orders: [50, 2000] };
    for (var i = 0; i < 200; i++) {
      var k = kpisOf(await support.request(ctx.port, 'GET', '/api/dashboard', undefined, cookie));
      Object.keys(ranges).forEach(function (name) {
        assert.ok(Number.isInteger(k[name]), name + ' is an integer');
        assert.ok(k[name] >= ranges[name][0] && k[name] <= ranges[name][1], name + ' in range: ' + k[name]);
        seen[name].add(k[name]);
      });
    }
    Object.keys(seen).forEach(function (name) {
      assert.ok(seen[name].size > 1, name + ' changes between requests');
    });
  });

  await t.test('a max request after a min request returns max, so nothing is cached', async function () {
    var min = kpisOf(await support.withRandom(0, function () {
      return support.request(ctx.port, 'GET', '/api/dashboard', undefined, cookie);
    }));
    var max = kpisOf(await support.withRandom(JUST_UNDER_ONE, function () {
      return support.request(ctx.port, 'GET', '/api/dashboard', undefined, cookie);
    }));
    assert.strictEqual(min.revenue, 10000);
    assert.strictEqual(max.revenue, 99999);
    assert.strictEqual(max.users, 9999);
    assert.strictEqual(max.orders, 2000);
  });
});
