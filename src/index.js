// src/index.js
require('dotenv').config();
const { initializeSchema } = require('./utils/database');
const app = require('./app');

const PORT = process.env.PORT || 3000;

async function startServer() {
  await initializeSchema();

  const server = app.listen(PORT, () => {
    console.log(`\n🚀 Finance Backend API running on port ${PORT}`);
    console.log(`   Health check: http://localhost:${PORT}/health`);
    console.log(`   Environment: ${process.env.NODE_ENV || 'development'}\n`);
  });

  process.on('SIGTERM', () => {
    server.close(() => {
      const { closeDb } = require('./utils/database');
      closeDb();
      process.exit(0);
    });
  });

  process.on('SIGINT', () => {
    server.close(() => {
      const { closeDb } = require('./utils/database');
      closeDb();
      process.exit(0);
    });
  });

  return server;
}

startServer().catch(err => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
