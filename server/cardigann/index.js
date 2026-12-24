/**
 * Cardigann Scraper Engine for Node.js
 * Complete implementation compatible with Prowlarr's Cardigann YAML definitions
 */

const path = require('path');
const CardigannLoader = require('./loader');
const CardigannScraper = require('./scraper');
const { extraDefinitions, extraDefinition, createExtraScraper } = require('../indexers/native');
const { newznabDefinitions, newznabDefinitionById } = require('../indexers/newznab/definitions');
const CardigannTemplateEngine = require('./templateEngine');
const CardigannFilterEngine = require('./filterEngine');
const CardigannParser = require('./parser');

const defaultDefinitionsPath = path.join(__dirname, '..', 'cardigann-indexer-yamls');
let sharedEngine = null;

/**
 * Get shared Cardigann engine (loads definitions once, avoids duplicate logs)
 */
function getCardigannEngine(definitionsPath) {
  const pathToUse = definitionsPath || defaultDefinitionsPath;
  if (!sharedEngine) {
    sharedEngine = new CardigannEngine(pathToUse);
  }
  return sharedEngine;
}

class CardigannEngine {
  constructor(definitionsPath) {
    this.loader = new CardigannLoader(definitionsPath);
    this.scrapers = new Map();
  }

  /**
   * Get or create a scraper for an indexer
   */
  getScraper(indexerId) {
    const extra = createExtraScraper(indexerId);
    if (extra) return extra;

    const definition = this.loader.getDefinition(indexerId);
    if (!definition) {
      throw new Error(`Indexer definition not found: ${indexerId}`);
    }

    // A scraper holds cookies and settings for one configured indexer.
    // Always create a new one so instances do not share a session.
    return new CardigannScraper(definition);
  }

  /**
   * Search across one or multiple indexers
   */
  async search(indexerIds, query, options = {}) {
    const ids = Array.isArray(indexerIds) ? indexerIds : [indexerIds];
    const results = [];

    for (const id of ids) {
      try {
        const scraper = this.getScraper(id);
        const result = await scraper.search(query, options);
        results.push(result);
      } catch (error) {
        console.error(`Error searching indexer ${id}:`, error.message);
        results.push({
          success: false,
          indexerId: id,
          error: error.message,
          results: []
        });
      }
    }

    return results;
  }

  /**
   * Get all available indexers
   */
  getAllIndexers() {
    return [...this.loader.getAllDefinitions(), ...extraDefinitions()];
  }

  /**
   * Get indexer by ID
   */
  getIndexer(id) {
    return this.loader.getDefinition(id) || extraDefinition(id) || newznabDefinitionById(id);
  }

  /**
   * Search indexers by name
   */
  searchIndexers(query) {
    return this.loader.searchDefinitions(query);
  }

  /**
   * Reload definitions (for development)
   */
  reload() {
    const loaded = this.loader.reload();
    this.scrapers.clear();
    return loaded || this.loader.lastLoad;
  }
}

module.exports = {
  CardigannEngine,
  getCardigannEngine,
  CardigannLoader,
  CardigannScraper,
  CardigannTemplateEngine,
  CardigannFilterEngine,
  CardigannParser
};

