/**
 * Newznab search against a local fixture server. No third-party indexers.
 * Run: node --test test/newznabSearch.test.js
 */

const http = require('http');
const { test, describe, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { searchConfiguredIndexers } = require('../services/configuredIndexerSearch');

const RSS = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:newznab="http://www.newznab.com/DTD/2010/feeds/attributes/">
  <channel>
    <item>
      <title>Fixture.Release.1080p</title>
      <guid>fixture-1</guid>
      <link>http://127.0.0.1/nzb/fixture-1</link>
      <pubDate>Wed, 01 Jan 2025 00:00:00 +0000</pubDate>
      <enclosure url="http://127.0.0.1/nzb/fixture-1" length="1048576" type="application/x-nzb" />
      <newznab:attr name="category" value="2000" />
      <newznab:attr name="size" value="1048576" />
    </item>
  </channel>
</rss>`;

function startFixture() {
  const requests = [];
  const server = http.createServer((req, res) => {
    const url = new URL(req.url, 'http://127.0.0.1');
    requests.push({ path: url.pathname, query: Object.fromEntries(url.searchParams) });
    if (url.searchParams.get('apikey') !== 'fixture-key') {
      res.writeHead(401, { 'Content-Type': 'application/xml' });
      res.end('<error code="100" description="Invalid API Key" />');
      return;
    }
    res.writeHead(200, { 'Content-Type': 'application/rss+xml' });
    res.end(RSS);
  });
  return new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      resolve({ server, requests, baseUrl: `http://127.0.0.1:${port}` });
    });
  });
}

describe('Newznab search', () => {
  let fixture;

  before(async () => {
    fixture = await startFixture();
  });

  after(async () => {
    await new Promise((resolve) => fixture.server.close(resolve));
  });

  test('searches the Newznab API with the mapped API key and labels results nzb', async () => {
    const { results, indexerErrors } = await searchConfiguredIndexers(
      [
        {
          id: 7,
          name: 'Generic Newznab',
          protocol: 'nzb',
          indexerType: 'Newznab',
          enabled: true,
          baseUrl: fixture.baseUrl,
          apiKey: 'fixture-key',
          cardigannId: 'generic-newznab',
          cardigannSettings: { apikey: 'fixture-key' },
          priority: 25,
        },
      ],
      'Fixture',
      { limit: 10 }
    );

    assert.deepEqual(indexerErrors, []);
    assert.equal(results.length, 1);
    assert.equal(results[0].title, 'Fixture.Release.1080p');
    assert.equal(results[0].protocol, 'nzb');
    assert.equal(fixture.requests.length, 1);
    assert.equal(fixture.requests[0].path, '/api');
    assert.equal(fixture.requests[0].query.t, 'search');
    assert.equal(fixture.requests[0].query.apikey, 'fixture-key');
    assert.equal(fixture.requests[0].query.q, 'Fixture');
  });

  test('reads the API key from cardigannSettings when the apiKey column is empty', async () => {
    fixture.requests.length = 0;
    const { results, indexerErrors } = await searchConfiguredIndexers(
      [
        {
          id: 8,
          name: 'Generic Newznab',
          protocol: 'nzb',
          indexerType: 'Newznab',
          enabled: true,
          baseUrl: fixture.baseUrl,
          apiKey: '',
          cardigannSettings: JSON.stringify({ apikey: 'fixture-key' }),
          priority: 25,
        },
      ],
      'Fixture',
      { limit: 10 }
    );

    assert.deepEqual(indexerErrors, []);
    assert.equal(results.length, 1);
    assert.equal(fixture.requests[0].query.apikey, 'fixture-key');
  });

  test('does not send a torrent Cardigann definition through the Newznab client', async () => {
    fixture.requests.length = 0;
    const { indexerErrors } = await searchConfiguredIndexers(
      [
        {
          id: 9,
          name: 'YTS',
          protocol: 'torrent',
          indexerType: 'Cardigann',
          enabled: true,
          baseUrl: fixture.baseUrl,
          cardigannId: 'yts',
          priority: 25,
        },
      ],
      'Fixture',
      { limit: 1 }
    );

    assert.equal(fixture.requests.length, 0);
    assert.ok(Array.isArray(indexerErrors));
  });
});
