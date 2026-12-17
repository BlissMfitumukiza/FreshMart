require('dotenv').config();
const { createApp } = require('./app');

const PORT = Number(process.env.PORT || 5000);
const app = createApp();

app.listen(PORT, '0.0.0.0', () => {
  console.log(`FreshMart API running on http://localhost:${PORT} (storage: ${process.env.STORAGE_MODE || (process.env.DB_HOST || process.env.DATABASE_URL ? 'postgres' : 'memory')})`);
});
