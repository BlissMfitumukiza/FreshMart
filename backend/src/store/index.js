const { createMemoryStore } = require('./memoryStore');
const { createPostgresStore } = require('./postgresStore');

function createStore() {
  const mode = process.env.STORAGE_MODE || (process.env.DB_HOST || process.env.DATABASE_URL ? 'postgres' : 'memory');
  if (mode === 'postgres') {
    return createPostgresStore();
  }
  return createMemoryStore();
}

module.exports = { createStore };
