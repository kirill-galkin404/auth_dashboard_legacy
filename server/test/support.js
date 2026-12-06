var http = require('http');

function start(app) {
  return new Promise(function (resolve) {
    var server = app.listen(0, function () {
      resolve({ server: server, port: server.address().port });
    });
  });
}

function request(port, method, path, body, cookie) {
  return new Promise(function (resolve, reject) {
    var payload = body === undefined ? null : JSON.stringify(body);
    var headers = {};
    if (payload) {
      headers['Content-Type'] = 'application/json';
      headers['Content-Length'] = Buffer.byteLength(payload);
    }
    if (cookie) headers.Cookie = cookie;
    var req = http.request({ host: '127.0.0.1', port: port, method: method, path: path, headers: headers }, function (res) {
      var chunks = [];
      res.on('data', function (c) { chunks.push(c); });
      res.on('end', function () {
        var text = Buffer.concat(chunks).toString('utf8');
        var json = null;
        try { json = JSON.parse(text); } catch (e) { json = null; }
        var setCookie = res.headers['set-cookie'];
        resolve({
          status: res.statusCode,
          body: json,
          text: text,
          cookie: setCookie && setCookie.length ? setCookie[0].split(';')[0] : cookie
        });
      });
    });
    req.on('error', reject);
    if (payload) req.write(payload);
    req.end();
  });
}

function login(port) {
  return request(port, 'POST', '/api/login', { username: 'admin', password: 'admin123' }).then(function (res) {
    if (res.status !== 200) throw new Error('login failed with ' + res.status);
    return res.cookie;
  });
}

// Runs fn with Math.random stubbed to value (a number or a function), restoring it afterwards.
async function withRandom(value, fn) {
  var original = Math.random;
  Math.random = typeof value === 'function' ? value : function () { return value; };
  try {
    return await fn();
  } finally {
    Math.random = original;
  }
}

module.exports = { start: start, request: request, login: login, withRandom: withRandom };
