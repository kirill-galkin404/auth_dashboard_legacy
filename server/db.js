var sqlite3 = require('sqlite3');
var path = require('path');

var database = new sqlite3.Database(path.join(__dirname, 'data.sqlite'));

database.serialize(function () {
  database.run('CREATE TABLE IF NOT EXISTS users (id INTEGER PRIMARY KEY, username TEXT, password TEXT)');
  database.get('SELECT COUNT(*) AS c FROM users', function (err, row) {
    if (err) { console.log('database count error', err); return; }
    if (row.c === 0) {
      database.run("INSERT INTO users (username, password) VALUES ('admin', 'admin123')");
      console.log('seeded admin user');
    }
  });
});

module.exports = database;
