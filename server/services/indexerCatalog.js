/**
 * Build the Add Indexer catalog from Cardigann YAML, native torrent
 * definitions, and Newznab definitions. Each row is labeled from metadata.
 */

const path = require('path');
const { getCardigannEngine } = require('../cardigann');
const { newznabDefinitions } = require('../indexers/newznab/definitions');
const {
  protocolsFromDefinition,
  indexerTypeForProtocol,
} = require('./indexerProtocol');

function privacyLabel(type) {
  if (type === 'private') return 'Private';
  if (type === 'semi-private') return 'Semi-Private';
  return 'Public';
}

function categoriesFor(definition) {
  if (Array.isArray(definition.categories) && definition.categories.length) {
    return definition.categories;
  }
  return [...new Set((definition.caps?.categorymappings || []).map((mapping) => mapping.cat).filter(Boolean))];
}

function catalogRow(definition, protocol) {
  const protocols = protocolsFromDefinition(definition);
  return {
    id: definition.id,
    name: definition.name,
    description: definition.description || '',
    language: definition.language || 'en-US',
    protocol,
    protocols,
    privacy: privacyLabel(definition.type),
    indexerType: indexerTypeForProtocol(protocol, definition),
    categories: categoriesFor(definition),
    availableBaseUrls: definition.links || [],
    apiPath: definition.apiPath || (protocol === 'nzb' ? '/api' : undefined),
    settings: (definition.settings || []).map((setting) => ({
      name: setting.name,
      type: setting.type,
      label: setting.label,
      default: setting.default,
      options: setting.options || null,
    })),
  };
}

function catalogFromDefinitions() {
  const engine = getCardigannEngine(path.join(__dirname, '../cardigann-indexer-yamls'));
  return [...engine.getAllIndexers(), ...newznabDefinitions()].flatMap((definition) => {
    const protocols = protocolsFromDefinition(definition);
    return protocols.map((protocol) => catalogRow(definition, protocol));
  }).sort((a, b) => a.name.localeCompare(b.name) || a.protocol.localeCompare(b.protocol));
}

function filterCatalog(catalog, query = {}) {
  let rows = catalog;
  if (query.protocol) {
    rows = rows.filter((indexer) => indexer.protocol === query.protocol);
  }
  if (query.privacy) {
    rows = rows.filter((indexer) => indexer.privacy === query.privacy);
  }
  if (query.language) {
    rows = rows.filter((indexer) => indexer.language === query.language);
  }
  if (query.search) {
    const searchLower = String(query.search).toLowerCase();
    rows = rows.filter(
      (indexer) =>
        indexer.name.toLowerCase().includes(searchLower) ||
        indexer.description.toLowerCase().includes(searchLower) ||
        indexer.id.toLowerCase().includes(searchLower)
    );
  }
  return rows;
}

function catalogDefinition(id, protocol) {
  const matches = catalogFromDefinitions().filter((indexer) => indexer.id === id);
  if (!matches.length) return null;
  if (protocol) {
    return matches.find((indexer) => indexer.protocol === protocol) || matches[0];
  }
  return matches[0];
}

module.exports = {
  catalogFromDefinitions,
  filterCatalog,
  catalogDefinition,
  privacyLabel,
};
