/**
 * Saving an NZB catalog definition keeps protocol, type, and API key mapping.
 * Run: node --test test/indexerCreate.nzb.test.js
 */

const path = require('path');
const os = require('os');
const fs = require('fs');
const { test, describe, before, after } = require('node:test');
const assert = require('node:assert/strict');
const express = require('express');
const jwt = require('jsonwebtoken');
const http = require('http');

function requestJson(baseUrl, method, urlPath, { token, body } = {}) {
  return new Promise((resolve, reject) => {
    const url = new URL(urlPath, baseUrl);
    const payload = body ? JSON.stringify(body) : null;
    const req = http.request(
      {
        hostname: url.hostname,
        port: url.port,
        path: url.pathname + url.search,
        method,
        headers: {
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
          ...(payload
            ? {
                'Content-Type': 'application/json',
                'Content-Length': Buffer.byteLength(payload),
              }
            : {}),
        },
      },
      (res) => {
        let data = '';
        res.on('data', (chunk) => {
          data += chunk;
        });
        res.on('end', () => {
          let json = null;
          try {
            json = data ? JSON.parse(data) : null;
          } catch {
            json = data;
          }
          resolve({ status: res.statusCode, json });
        });
      },
    );
    req.on('error', reject);
    if (payload) req.write(payload);
    req.end();
  });
}

let server;
let baseUrl;
let tmpDb;
let adminToken;
let userToken;

before(async () => {
  process.env.JWT_SECRET = 'indexer-nzb-test-jwt';
  process.env.JWT_REFRESH_SECRET = 'indexer-nzb-test-refresh';
  tmpDb = path.join(os.tmpdir(), `borrowarr-indexer-nzb-${Date.now()}.sqlite`);
  process.env.SQLITE_STORAGE_PATH = tmpDb;

  require('../models/User');
  require('../models/Indexers');
  const { connectDB } = require('../config/database');
  await connectDB();

  const User = require('../models/User');
  const { v4: uuidv4 } = require('uuid');
  const adminId = uuidv4();
  const userId = uuidv4();

  await User.create({
    id: adminId,
    username: 'nzb_admin',
    passwordHash: 'passwordpassword',
    permissions: { admin: true, request: true },
  });
  await User.create({
    id: userId,
    username: 'nzb_user',
    passwordHash: 'passwordpassword',
    permissions: { admin: false, request: true },
  });

  adminToken = jwt.sign({ userId: adminId, type: 'access' }, process.env.JWT_SECRET, { expiresIn: '1h' });
  userToken = jwt.sign({ userId, type: 'access' }, process.env.JWT_SECRET, { expiresIn: '1h' });

  delete require.cache[require.resolve('../controllers/Indexers')];
  const indexerRoutes = require('../routes/Indexers');

  const app = express();
  app.use(express.json());
  app.use('/api/Indexers', indexerRoutes);

  server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
  if (tmpDb && fs.existsSync(tmpDb)) {
    fs.unlinkSync(tmpDb);
  }
});

describe('NZB indexer catalog and create', () => {
  test('GET /available?protocol=nzb returns Newznab definitions for admin', async () => {
    const res = await requestJson(baseUrl, 'GET', '/api/Indexers/available?protocol=nzb', {
      token: adminToken,
    });
    assert.equal(res.status, 200);
    assert.ok(res.json.total > 0);
    assert.equal(res.json.indexers.every((row) => row.protocol === 'nzb'), true);
    assert.ok(res.json.indexers.some((row) => row.id === 'generic-newznab'));
    assert.equal(res.json.indexers.some((row) => row.id === 'yts'), false);
  });

  test('GET /available?protocol=torrent still returns Cardigann torrent definitions', async () => {
    const res = await requestJson(baseUrl, 'GET', '/api/Indexers/available?protocol=torrent', {
      token: adminToken,
    });
    assert.equal(res.status, 200);
    assert.ok(res.json.indexers.some((row) => row.id === 'yts' && row.protocol === 'torrent'));
    assert.equal(res.json.indexers.some((row) => row.protocol === 'nzb'), false);
  });

  test('non-admin cannot list the catalog', async () => {
    const res = await requestJson(baseUrl, 'GET', '/api/Indexers/available?protocol=nzb', {
      token: userToken,
    });
    assert.equal(res.status, 403);
  });

  test('creating Generic Newznab stores protocol nzb, Newznab type, and API key', async () => {
    const res = await requestJson(baseUrl, 'POST', '/api/Indexers/create', {
      token: adminToken,
      body: {
        name: 'Generic Newznab',
        protocol: 'torrent',
        indexerType: 'Cardigann',
        privacy: 'Private',
        baseUrl: 'http://127.0.0.1:9',
        cardigannId: 'generic-newznab',
        cardigannSettings: { apikey: 'fixture-secret-key' },
        apiKey: 'fixture-secret-key',
      },
    });
    assert.equal(res.status, 201);
    assert.equal(res.json.protocol, 'nzb');
    assert.equal(res.json.indexerType, 'Newznab');
    assert.equal(res.json.apiKey, 'fixture-secret-key');
    assert.equal(res.json.cardigannId, 'generic-newznab');

    const listed = await requestJson(baseUrl, 'GET', '/api/Indexers/read', { token: adminToken });
    const saved = listed.json.data.find((row) => row.cardigannId === 'generic-newznab');
    assert.ok(saved);
    assert.equal(saved.protocol, 'nzb');
    assert.equal(saved.apiKey, 'fixture-secret-key');

    const redacted = await requestJson(baseUrl, 'GET', '/api/Indexers/read', { token: userToken });
    const hidden = redacted.json.data.find((row) => row.cardigannId === 'generic-newznab');
    assert.equal(hidden.apiKey, undefined);
    assert.equal(hidden.cardigannSettings, undefined);
  });
});
