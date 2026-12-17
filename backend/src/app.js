const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const { createStore } = require('./store');
const { createApiRouter } = require('./routes/api');

function createApp(customStore) {
  const app = express();
  const store = customStore || createStore();

  app.use(helmet());
  app.use(cors());
  app.use(express.json());
  if (process.env.NODE_ENV !== 'test') {
    app.use(morgan('dev'));
  }

  app.get('/', (req, res) => {
    res.json({
      name: 'FreshMart Supermarket Management API',
      version: '1.0.0',
      docs: '/api/health'
    });
  });

  app.use('/api', createApiRouter(store));

  app.use((req, res) => {
    res.status(404).json({ error: 'Endpoint not found' });
  });

  app.use((err, req, res, next) => {
    const statusCode = err.statusCode || 500;
    res.status(statusCode).json({
      error: err.message || 'Internal server error'
    });
  });

  return app;
}

module.exports = { createApp };
