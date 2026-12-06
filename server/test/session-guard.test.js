var test = require('node:test');
var assert = require('node:assert');
var app = require('../app.js');
var support = require('./support.js');

test('GET /api/dashboard without a session returns 401', async function () {
  var s = await support.start(app);
  try {
    var res = await support.request(s.port, 'GET', '/api/dashboard');
    assert.strictEqual(res.status, 401);
    assert.deepStrictEqual(res.body, { error: 'not logged in' });
  } finally {
    s.server.close();
  }
});

test('GET /api/dashboard after login returns kpis and transactions', async function () {
  var s = await support.start(app);
  try {
    var cookie = await support.login(s.port);
    var res = await support.request(s.port, 'GET', '/api/dashboard', undefined, cookie);
    assert.strictEqual(res.status, 200);
    assert.ok(res.body.kpis);
    assert.ok(Array.isArray(res.body.transactions));
    assert.strictEqual(res.body.transactions.length, 10);
  } finally {
    s.server.close();
  }
});
