const fs = require('fs');
const path = require('path');
const express = require('express');
const { errorHandler } = require('./middleware/error');

const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, '..', 'public')));

// Every file in src/routes is mounted automatically, so each feature only ADDS a file.
const dir = path.join(__dirname, 'routes');
fs.readdirSync(dir)
  .filter((f) => f.endsWith('.routes.js'))
  .sort()
  .forEach((f) => {
    app.use(require(path.join(dir, f)));
    if (process.env.NODE_ENV !== 'test') console.log(`  routes loaded: ${f}`);
  });

app.use('/api', (req, res) => res.status(404).json({ message: `Not found: ${req.method} ${req.originalUrl}` }));
app.use(errorHandler);

module.exports = app;
