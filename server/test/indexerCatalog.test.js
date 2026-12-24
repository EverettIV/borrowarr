/**
 * Add Indexer catalog classification and protocol filtering.
 * Run: node --test test/indexerCatalog.test.js
 */

const { test, describe } = require('node:test');
const assert = require('node:assert/strict');
const { catalogFromDefinitions, filterCatalog } = require('../services/indexerCatalog');

describe('catalogFromDefinitions', () => {
  const catalog = catalogFromDefinitions();

  test('labels Cardigann torrent definitions as torrent', () => {
    const yts = catalog.find((row) => row.id === 'yts');
    assert.ok(yts, 'YTS should remain in the catalog');
    assert.equal(yts.protocol, 'torrent');
    assert.equal(yts.indexerType, 'Cardigann');
    assert.ok(yts.protocols.includes('torrent'));
    assert.equal(yts.protocols.includes('nzb'), false);
  });

  test('includes Newznab definitions labeled nzb', () => {
    const geek = catalog.find((row) => row.id === 'nzbgeek' || row.name === 'NZBgeek');
    assert.ok(geek, 'NZBgeek should appear in the catalog');
    assert.equal(geek.protocol, 'nzb');
    assert.equal(geek.indexerType, 'Newznab');
    assert.ok(geek.availableBaseUrls.length > 0);
    assert.ok((geek.settings || []).some((setting) => setting.name === 'apikey'));
  });

  test('includes Generic Newznab as nzb without a hardcoded site URL', () => {
    const generic = catalog.find((row) => row.id === 'generic-newznab' || row.name === 'Generic Newznab');
    assert.ok(generic, 'Generic Newznab should appear in the catalog');
    assert.equal(generic.protocol, 'nzb');
    assert.equal(generic.indexerType, 'Newznab');
    assert.ok((generic.settings || []).some((setting) => setting.name === 'apikey'));
  });

  test('does not relabel torrent definitions as nzb', () => {
    const torrentRows = catalog.filter((row) => row.indexerType === 'Cardigann');
    assert.ok(torrentRows.length > 100);
    assert.equal(torrentRows.every((row) => row.protocol === 'torrent'), true);
  });
});

describe('filterCatalog', () => {
  const catalog = catalogFromDefinitions();

  test('protocol=nzb returns Newznab rows and no torrent-only rows', () => {
    const nzb = filterCatalog(catalog, { protocol: 'nzb' });
    assert.ok(nzb.length > 0, 'NZB filter should not be empty');
    assert.equal(nzb.every((row) => row.protocols.includes('nzb') && row.protocol === 'nzb'), true);
    assert.equal(nzb.some((row) => row.id === 'yts'), false);
  });

  test('protocol=torrent still returns Cardigann torrent rows', () => {
    const torrent = filterCatalog(catalog, { protocol: 'torrent' });
    assert.ok(torrent.some((row) => row.id === 'yts'));
    assert.equal(torrent.every((row) => row.protocols.includes('torrent') && row.protocol === 'torrent'), true);
    assert.equal(torrent.some((row) => row.protocol === 'nzb'), false);
  });

  test('search matches Newznab names', () => {
    const found = filterCatalog(catalog, { protocol: 'nzb', search: 'geek' });
    assert.ok(found.some((row) => /geek/i.test(row.name)));
  });
});
