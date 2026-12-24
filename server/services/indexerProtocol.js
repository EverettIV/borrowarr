/**
 * Classify indexer definitions as torrent and/or NZB.
 * Cardigann YAML defaults to torrent. Protocol comes from explicit metadata,
 * not from names, descriptions, or Newznab category labels.
 */

const TORRENT_TOKENS = new Set(['torrent', 'torznab', 'bittorrent']);
const NZB_TOKENS = new Set(['nzb', 'usenet', 'newznab']);

function tokensFrom(value) {
  if (value == null || value === '') return [];
  if (Array.isArray(value)) return value.flatMap(tokensFrom);
  return String(value)
    .split(/[,|/]/)
    .map((part) => part.trim().toLowerCase())
    .filter(Boolean);
}

function protocolFromToken(token) {
  if (NZB_TOKENS.has(token)) return 'nzb';
  if (TORRENT_TOKENS.has(token)) return 'torrent';
  return null;
}

function uniqueProtocols(protocols) {
  const ordered = [];
  for (const protocol of ['torrent', 'nzb']) {
    if (protocols.includes(protocol) && !ordered.includes(protocol)) {
      ordered.push(protocol);
    }
  }
  return ordered;
}

function protocolsFromDefinition(definition = {}) {
  const declared = [
    ...tokensFrom(definition.protocol),
    ...tokensFrom(definition.protocols),
  ]
    .map(protocolFromToken)
    .filter(Boolean);

  if (declared.length) {
    return uniqueProtocols(declared);
  }

  const implementation = String(definition.implementation || definition.indexerType || '').toLowerCase();
  if (implementation === 'newznab') return ['nzb'];
  if (implementation === 'torznab') return ['torrent'];

  return ['torrent'];
}

function catalogProtocol(protocols) {
  const list = uniqueProtocols(protocols || []);
  if (list.length === 1) return list[0];
  if (list.includes('torrent')) return 'torrent';
  if (list.includes('nzb')) return 'nzb';
  return 'torrent';
}

function indexerTypeForProtocol(protocol, definition = {}) {
  if (protocol === 'nzb') return 'Newznab';
  const implementation = String(definition.implementation || definition.indexerType || '');
  if (implementation && implementation.toLowerCase() !== 'newznab') return implementation;
  return 'Cardigann';
}

function definitionSupportsProtocol(definition, protocol) {
  return protocolsFromDefinition(definition).includes(protocol);
}

module.exports = {
  protocolsFromDefinition,
  catalogProtocol,
  indexerTypeForProtocol,
  definitionSupportsProtocol,
};
