const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

const publicDir = path.join(__dirname, '..', '..', 'public');
const html = fs.readFileSync(path.join(publicDir, 'dashboard.html'), 'utf8');
const js = fs.readFileSync(path.join(publicDir, 'app.js'), 'utf8');

function interpolations(src) {
  return [...src.matchAll(/\{\{([^}]*)\}\}/g)].map((m) => m[1].trim());
}

test('dashboard.html binds the four KPI fields', () => {
  const bound = interpolations(html);
  ['revenue', 'users', 'orders', 'conversion'].forEach((k) => {
    assert.ok(bound.includes('data.kpis.' + k), 'missing binding data.kpis.' + k);
  });
});

test('conversion binding applies no filter, so the server string shows as received', () => {
  const conv = interpolations(html).filter((e) => e.startsWith('data.kpis.conversion'));
  assert.deepStrictEqual(conv, ['data.kpis.conversion']);
  assert.ok(!conv[0].includes('|'));
});

test('DashboardCtrl loads on entry and Refresh through the same loadDashboard', () => {
  const ctrl = js.slice(js.indexOf("app.controller('DashboardCtrl'"));
  assert.ok(ctrl.includes("app.controller('DashboardCtrl'"));
  const me = ctrl.indexOf("$http.get('/api/me')");
  const call = ctrl.indexOf('loadDashboard();');
  assert.ok(me >= 0 && call > me, 'loadDashboard() is called after /api/me');
  assert.match(ctrl, /function loadDashboard\(\)\s*\{[^}]*\$http\.get\('\/api\/dashboard'\)/);
  assert.match(ctrl, /\$scope\.refresh\s*=\s*loadDashboard\s*;/);
  assert.match(html, /ng-click="refresh\(\)"/);
});
