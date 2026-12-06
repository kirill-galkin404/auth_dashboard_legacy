// KPI contract check for GET /api/dashboard. Plain Node: http, child_process, path only.
var http = require('http');
var path = require('path');
var spawn = require('child_process').spawn;

var N = 300;
var child = spawn(process.execPath, [path.join(__dirname, '..', 'app.js')], { stdio: ['ignore', 'pipe', 'inherit'] });

function finish(code, msg) {
  if (msg) console.log(msg);
  child.kill();
  process.exit(code);
}
function fail(msg) { finish(1, 'FAIL: ' + msg); }

function request(method, urlPath, cookie, body) {
  return new Promise(function (resolve, reject) {
    var payload = body ? JSON.stringify(body) : null;
    var headers = {};
    if (cookie) headers.Cookie = cookie;
    if (payload) { headers['Content-Type'] = 'application/json'; headers['Content-Length'] = Buffer.byteLength(payload); }
    var req = http.request({ host: '127.0.0.1', port: 3000, method: method, path: urlPath, headers: headers }, function (res) {
      var chunks = [];
      res.on('data', function (c) { chunks.push(c); });
      res.on('end', function () {
        var text = Buffer.concat(chunks).toString('utf8');
        var json = null;
        try { json = JSON.parse(text); } catch (e) { /* leave null */ }
        resolve({ status: res.statusCode, headers: res.headers, json: json });
      });
    });
    req.on('error', reject);
    if (payload) req.write(payload);
    req.end();
  });
}

function inRange(v, min, max) { return typeof v === 'number' && Math.floor(v) === v && v >= min && v <= max; }

async function run() {
  var anon = await request('GET', '/api/dashboard');
  if (anon.status !== 401) fail('unauthenticated GET /api/dashboard returned ' + anon.status + ', expected 401');

  var login = await request('POST', '/api/login', null, { username: 'admin', password: 'admin123' });
  var setCookie = login.headers['set-cookie'];
  if (login.status !== 200 || !setCookie) fail('login failed with status ' + login.status);
  var cookie = setCookie[0].split(';')[0];

  var seen = {};
  for (var i = 0; i < N; i++) {
    var res = await request('GET', '/api/dashboard', cookie);
    if (res.status !== 200 || !res.json) fail('call ' + i + ' returned status ' + res.status);
    var k = res.json.kpis;
    if (!k) fail('call ' + i + ' has no kpis');
    var keys = Object.keys(k).sort().join();
    if (keys !== 'conversion,orders,revenue,users') fail('call ' + i + ' kpi keys: ' + keys);
    if (!inRange(k.revenue, 10000, 99999)) fail('call ' + i + ' revenue out of range: ' + k.revenue);
    if (!inRange(k.users, 100, 9999)) fail('call ' + i + ' users out of range: ' + k.users);
    if (!inRange(k.orders, 50, 2000)) fail('call ' + i + ' orders out of range: ' + k.orders);
    if (typeof k.conversion !== 'string' || !/^\d\.\d{2}%$/.test(k.conversion)) fail('call ' + i + ' conversion format: ' + k.conversion);
    var c = parseFloat(k.conversion);
    if (!(c >= 0 && c <= 5)) fail('call ' + i + ' conversion out of 0-5: ' + k.conversion);
    if (!Array.isArray(res.json.transactions) || res.json.transactions.length !== 10) fail('call ' + i + ' transactions shape');
    seen[JSON.stringify(k)] = true;
  }
  var distinct = Object.keys(seen).length;
  if (distinct < 2) fail('KPIs did not vary across ' + N + ' calls');
  finish(0, 'PASS: ' + N + ' dashboard calls checked, ' + distinct + ' distinct KPI payloads');
}

var started = false;
child.stdout.on('data', function (d) {
  if (!started && String(d).indexOf('listening') !== -1) {
    started = true;
    run().catch(function (e) { fail(String(e && e.message || e)); });
  }
});
child.on('exit', function (code) { if (!started) { console.log('FAIL: server exited early (' + code + ')'); process.exit(1); } });
setTimeout(function () { fail('timeout'); }, 60000);
