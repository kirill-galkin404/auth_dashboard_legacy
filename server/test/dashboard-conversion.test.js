var test = require('node:test');
var assert = require('node:assert');
var app = require('../app');
var support = require('./support');

var JUST_UNDER_ONE = 1 - Math.pow(2, -53);

test('dashboard conversion KPI is between 0 and 5', async function (t) {
  var s = await support.start(app);
  t.after(function () { s.server.close(); });
  var cookie = await support.login(s.port);

  await t.test('stub 0 gives 0.00%', async function () {
    var res = await support.withRandom(0, function () {
      return support.request(s.port, 'GET', '/api/dashboard', undefined, cookie);
    });
    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.body.kpis.conversion, '0.00%');
  });

  await t.test('stub just under 1 gives 5.00%', async function () {
    var res = await support.withRandom(JUST_UNDER_ONE, function () {
      return support.request(s.port, 'GET', '/api/dashboard', undefined, cookie);
    });
    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.body.kpis.conversion, '5.00%');
  });

  await t.test('200 live requests are well-formed and within 0-5', async function () {
    for (var i = 0; i < 200; i++) {
      var res = await support.request(s.port, 'GET', '/api/dashboard', undefined, cookie);
      assert.strictEqual(res.status, 200);
      var conv = res.body.kpis.conversion;
      assert.strictEqual(typeof conv, 'string');
      assert.match(conv, /^\d\.\d{2}%$/);
      var value = parseFloat(conv);
      assert.ok(value >= 0 && value <= 5, 'out of range: ' + conv);
    }
  });
});
