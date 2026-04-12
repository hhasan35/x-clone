const cassandra = require('cassandra-driver');
const fs = require('fs');
const path = require('path');

const SCYLLA_HOSTS = (process.env.SCYLLA_HOSTS || 'localhost').split(',');
const SCYLLA_PORT = parseInt(process.env.SCYLLA_PORT || '9042');

let client = null;

function createClient(keyspace) {
  return new cassandra.Client({
    contactPoints: SCYLLA_HOSTS,
    localDataCenter: 'datacenter1',
    protocolOptions: { port: SCYLLA_PORT },
    ...(keyspace ? { keyspace } : {})
  });
}

async function getClient() {
  if (client) return client;
  client = createClient('xclone');
  return client;
}

async function connectWithRetry(maxRetries = 20) {
  // Phase 1: connect WITHOUT keyspace to create it
  for (let i = 1; i <= maxRetries; i++) {
    try {
      const bootstrapClient = createClient(null);
      await bootstrapClient.connect();
      console.log('✅ Connected to ScyllaDB');
      return bootstrapClient;
    } catch (err) {
      console.log(`[${i}/${maxRetries}] ScyllaDB not ready: ${err.message}`);
      await new Promise(r => setTimeout(r, 5000));
    }
  }
  throw new Error('Failed to connect to ScyllaDB');
}

async function applyMigration(bootstrapClient) {
  const schemaPath = path.join(__dirname, '../schema.cql');
  if (!fs.existsSync(schemaPath)) {
    console.warn('⚠️  schema.cql not found — schema path:', schemaPath);
    return;
  }

  const cql = fs.readFileSync(schemaPath, 'utf8');

  // Split on semicolons, clean up comments and blank lines
  const allStatements = cql
    .split(';')
    .map(s => s.trim())
    .filter(s => s.length > 0)
    .map(s => {
      // Remove standalone comment lines
      return s.split('\n')
        .filter(line => !line.trim().startsWith('--'))
        .join('\n')
        .trim();
    })
    .filter(s => s.length > 0);

  // Phase 1: run only CREATE KEYSPACE (without keyspace context)
  const keyspaceStatements = allStatements.filter(s =>
    s.toUpperCase().startsWith('CREATE KEYSPACE')
  );
  for (const stmt of keyspaceStatements) {
    try {
      await bootstrapClient.execute(stmt);
    } catch (err) {
      console.error('Keyspace creation error:', err.message);
    }
  }
  await bootstrapClient.shutdown();
  console.log('✅ Keyspace created');

  // Phase 2: reconnect WITH xclone keyspace, run table creation
  client = createClient('xclone');
  await client.connect();
  console.log('✅ Reconnected with xclone keyspace');

  const tableStatements = allStatements.filter(s => {
    const upper = s.toUpperCase().trim();
    return upper.startsWith('CREATE TABLE') || upper.startsWith('CREATE TYPE');
  });

  for (const stmt of tableStatements) {
    try {
      await client.execute(stmt);
    } catch (err) {
      // IF NOT EXISTS should prevent errors, but log anyway
      if (!err.message.includes('already exists')) {
        console.error('Table creation error:', stmt.slice(0, 60), '-', err.message);
      }
    }
  }
  console.log('✅ Schema migration applied');
}

module.exports = { getClient, connectWithRetry, applyMigration };
