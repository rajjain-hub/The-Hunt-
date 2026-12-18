const express = require('express');
const { createApiRouter } = require('../engine');

const app = express();
app.use('/api', createApiRouter());
app.use('/', createApiRouter());

module.exports = app;
