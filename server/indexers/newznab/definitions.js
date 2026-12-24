/**
 * Newznab indexer catalog entries.
 * Prowlarr implements these in C# rather than Cardigann YAML.
 * Base URLs and API paths follow Prowlarr's Newznab DefaultDefinitions.
 */

const NEWZNAB_SETTINGS = [
  {
    name: 'apikey',
    type: 'password',
    label: 'API Key',
  },
];

const CATEGORY_NAMES = {
  1000: 'Console',
  2000: 'Movies',
  3000: 'Audio',
  4000: 'PC',
  5000: 'TV',
  6000: 'XXX',
  7000: 'Books',
  8000: 'Other',
};

function categoriesFrom(ids) {
  return [...new Set((ids || []).map((id) => CATEGORY_NAMES[id] || CATEGORY_NAMES[Math.floor(Number(id) / 1000) * 1000]).filter(Boolean))];
}

function newznabDefinition({
  id,
  name,
  links = [],
  categories = [],
  apiPath = '/api',
  description = 'Newznab is an API search specification for Usenet',
}) {
  return {
    id,
    name,
    description,
    language: 'en-US',
    type: 'private',
    protocol: 'nzb',
    implementation: 'Newznab',
    indexerType: 'Newznab',
    links,
    apiPath,
    settings: NEWZNAB_SETTINGS,
    caps: {
      categorymappings: categories.map((catId) => ({
        id: catId,
        cat: CATEGORY_NAMES[catId] || 'Other',
      })),
    },
    categories: categoriesFrom(categories),
  };
}

const DEFINITIONS = [
  newznabDefinition({
    id: 'abnzb',
    name: 'abNZB',
    links: ['https://abnzb.com/'],
    categories: [2000, 3000, 4000, 5000, 6000, 7000, 8000],
  }),
  newznabDefinition({
    id: 'althub',
    name: 'altHUB',
    links: ['https://api.althub.co.za/'],
    categories: [2000, 3000, 4000, 5000, 7000],
  }),
  newznabDefinition({
    id: 'animetosho-usenet',
    name: 'AnimeTosho (Usenet)',
    links: ['https://feed.animetosho.org/'],
    categories: [2020, 5070],
  }),
  newznabDefinition({
    id: 'dognzb',
    name: 'DOGnzb',
    links: ['https://api.dognzb.cr/'],
    categories: [1000, 2000, 3000, 4000, 5000, 6000, 7000, 8000],
  }),
  newznabDefinition({
    id: 'drunkenslug',
    name: 'DrunkenSlug',
    links: ['https://drunkenslug.com/'],
    categories: [1000, 2000, 3000, 4000, 5000, 6000, 7000],
  }),
  newznabDefinition({
    id: 'gingadaddy',
    name: 'GingaDADDY',
    links: ['https://www.gingadaddy.com/'],
  }),
  newznabDefinition({
    id: 'miatrix',
    name: 'Miatrix',
    links: ['https://www.miatrix.com/'],
    categories: [1000, 2000, 3000, 4000, 5000, 6000, 7000, 8000],
  }),
  newznabDefinition({
    id: 'newz69',
    name: 'Newz69',
    links: ['https://newz69.keagaming.com/'],
    categories: [1000, 2000, 3000, 4000, 5000, 6000, 7000, 8000],
  }),
  newznabDefinition({
    id: 'ninjacentral',
    name: 'NinjaCentral',
    links: ['https://ninjacentral.co.za/'],
    categories: [1000, 2000, 3000, 4000, 5000, 6000, 7000, 8000],
  }),
  newznabDefinition({
    id: 'nzblife',
    name: 'Nzb.life',
    links: ['https://api.nzb.life/'],
    categories: [1000, 2000, 3000, 4000, 5000, 6000, 7000, 8000],
  }),
  newznabDefinition({
    id: 'nzbcat',
    name: 'NZBCat',
    links: ['https://nzb.cat/'],
    categories: [1000, 2000, 3000, 4000, 5000, 6000, 7000],
  }),
  newznabDefinition({
    id: 'nzbfinder',
    name: 'NZBFinder',
    links: ['https://nzbfinder.ws/'],
    categories: [2000, 3000, 5000, 6000, 7000],
  }),
  newznabDefinition({
    id: 'nzbgeek',
    name: 'NZBgeek',
    links: ['https://api.nzbgeek.info/', 'https://nzbgeek.info/'],
    categories: [1000, 2000, 3000, 4000, 5000, 6000, 7000, 8000],
  }),
  newznabDefinition({
    id: 'nzbnoob',
    name: 'NzbNoob',
    links: ['https://www.nzbnoob.com/'],
    categories: [2000, 3000, 4000, 5000, 6000, 7000, 8000],
  }),
  newznabDefinition({
    id: 'nzbndx',
    name: 'NZBNDX',
    links: ['https://www.nzbndx.com/'],
    categories: [1000, 2000, 3000, 4000, 5000, 6000, 7000, 8000],
  }),
  newznabDefinition({
    id: 'nzbplanet',
    name: 'NzbPlanet',
    links: ['https://api.nzbplanet.net/'],
    categories: [1000, 2000, 3000, 4000, 5000, 6000, 7000, 8000],
  }),
  newznabDefinition({
    id: 'nzbstars',
    name: 'NZBStars',
    links: ['https://nzbstars.com/'],
    categories: [1000, 2000, 3000, 4000, 5000, 6000, 7000],
  }),
  newznabDefinition({
    id: 'tabularasa',
    name: 'Tabula Rasa',
    links: ['https://www.tabula-rasa.pw/'],
    categories: [1000, 2000, 3000, 4000, 5000, 6000, 7000],
    apiPath: '/api/v1/api',
  }),
  newznabDefinition({
    id: 'generic-newznab',
    name: 'Generic Newznab',
    links: [],
  }),
];

function newznabDefinitions() {
  return DEFINITIONS.map((definition) => ({ ...definition, links: [...(definition.links || [])] }));
}

function newznabDefinitionById(id) {
  return newznabDefinitions().find((definition) => definition.id === id) || null;
}

module.exports = {
  newznabDefinitions,
  newznabDefinitionById,
};
