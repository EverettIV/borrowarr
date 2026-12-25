/**
 * Protocol classification for Cardigann YAML and Newznab catalog definitions.
 * Run: node --test test/indexerProtocol.test.js
 */

const { test, describe } = require('node:test');
const assert = require('node:assert/strict');
const {
  protocolsFromDefinition,
  catalogProtocol,
  indexerTypeForProtocol,
} = require('../services/indexerProtocol');

describe('protocolsFromDefinition', () => {
  test('Cardigann YAML without a protocol field is torrent', () => {
    assert.deepEqual(
      protocolsFromDefinition({
        id: 'yts',
        name: 'YTS',
        type: 'public',
        caps: { categorymappings: [{ id: 45, cat: 'Movies/HD' }] },
      }),
      ['torrent']
    );
  });

  test('honors protocol: usenet and protocol: nzb', () => {
    assert.deepEqual(protocolsFromDefinition({ id: 'site', protocol: 'usenet' }), ['nzb']);
    assert.deepEqual(protocolsFromDefinition({ id: 'site', protocol: 'NZB' }), ['nzb']);
  });

  test('honors protocol: torrent and protocol: torznab', () => {
    assert.deepEqual(protocolsFromDefinition({ id: 'site', protocol: 'torrent' }), ['torrent']);
    assert.deepEqual(protocolsFromDefinition({ id: 'site', protocol: 'Torznab' }), ['torrent']);
  });

  test('does not treat Newznab category names as Usenet', () => {
    assert.deepEqual(
      protocolsFromDefinition({
        id: '1337x',
        name: '1337x',
        caps: {
          categorymappings: [
            { id: 1, cat: 'Movies' },
            { id: 2, cat: 'TV' },
          ],
        },
      }),
      ['torrent']
    );
  });

  test('does not classify from the indexer name or description', () => {
    assert.deepEqual(
      protocolsFromDefinition({
        id: 'nzb-in-name',
        name: 'NZB Files Tracker',
        description: 'A public torrent tracker that happens to mention NZB',
        type: 'public',
      }),
      ['torrent']
    );
  });

  test('keeps both protocols when a definition lists them', () => {
    assert.deepEqual(
      protocolsFromDefinition({ id: 'dual', protocol: ['torrent', 'usenet'] }),
      ['torrent', 'nzb']
    );
    assert.deepEqual(
      protocolsFromDefinition({ id: 'dual', protocols: ['nzb', 'torrent'] }),
      ['torrent', 'nzb']
    );
  });

  test('Generic Newznab is nzb and Generic Torznab is torrent', () => {
    assert.deepEqual(
      protocolsFromDefinition({
        id: 'generic-newznab',
        name: 'Generic Newznab',
        implementation: 'Newznab',
      }),
      ['nzb']
    );
    assert.deepEqual(
      protocolsFromDefinition({
        id: 'generic-torznab',
        name: 'Generic Torznab',
        implementation: 'Torznab',
      }),
      ['torrent']
    );
  });

  test('unknown protocol values fall back to torrent for Cardigann', () => {
    assert.deepEqual(protocolsFromDefinition({ id: 'site', protocol: 'ftp' }), ['torrent']);
  });
});

describe('catalogProtocol', () => {
  test('uses the only supported protocol', () => {
    assert.equal(catalogProtocol(['nzb']), 'nzb');
    assert.equal(catalogProtocol(['torrent']), 'torrent');
  });

  test('does not collapse a dual-protocol definition to torrent', () => {
    assert.equal(catalogProtocol(['torrent', 'nzb']), 'torrent');
    assert.deepEqual(['torrent', 'nzb'].filter(Boolean), ['torrent', 'nzb']);
  });
});

describe('indexerTypeForProtocol', () => {
  test('maps nzb to Newznab and torrent to Cardigann', () => {
    assert.equal(indexerTypeForProtocol('nzb'), 'Newznab');
    assert.equal(indexerTypeForProtocol('torrent'), 'Cardigann');
  });
});
