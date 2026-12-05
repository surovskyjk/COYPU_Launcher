// Reference links used by the Academy articles and the source list. Hosts must stay on the
// launcher's allowlist (src-tauri/src/launch.rs, ALLOWED_HOSTS); https only.
import type { Source } from '../types';

export const osmCopyright: Source = {
  label: {
    cs: 'OpenStreetMap – autorská práva a licence',
    en: 'OpenStreetMap – copyright and licence',
    de: 'OpenStreetMap – Urheberrecht und Lizenz',
  },
  url: 'https://www.openstreetmap.org/copyright',
};

export const osmWikiRailways: Source = {
  label: {
    cs: 'OpenStreetMap Wiki – mapování železnic (Railways)',
    en: 'OpenStreetMap Wiki – Railways',
    de: 'OpenStreetMap-Wiki – Erfassung von Eisenbahnen (Railways)',
  },
  url: 'https://wiki.openstreetmap.org/wiki/Railways',
};

export const odbl: Source = {
  label: {
    cs: 'Open Database License (ODbL) 1.0 – plné znění',
    en: 'Open Database License (ODbL) 1.0 – full text',
    de: 'Open Database License (ODbL) 1.0 – Volltext',
  },
  url: 'https://opendatacommons.org/licenses/odbl/1-0/',
};

export const osmFoundation: Source = {
  label: {
    cs: 'OpenStreetMap Foundation',
    en: 'OpenStreetMap Foundation',
    de: 'OpenStreetMap Foundation',
  },
  url: 'https://osmfoundation.org/',
};

export const openRailwayMap: Source = {
  label: {
    cs: 'OpenRailwayMap – železniční mapa nad daty OSM',
    en: 'OpenRailwayMap – railway map based on OSM data',
    de: 'OpenRailwayMap – Eisenbahnkarte auf Basis von OSM-Daten',
  },
  url: 'https://www.openrailwaymap.org/',
};

export const spravaZeleznic: Source = {
  label: {
    cs: 'Správa železnic, státní organizace',
    en: 'Správa železnic – Czech railway infrastructure manager',
    de: 'Správa železnic – tschechischer Eisenbahninfrastrukturbetreiber',
  },
  url: 'https://www.spravazeleznic.cz/',
};

export const mdcr: Source = {
  label: {
    cs: 'Ministerstvo dopravy ČR',
    en: 'Ministry of Transport of the Czech Republic',
    de: 'Verkehrsministerium der Tschechischen Republik',
  },
  url: 'https://www.mdcr.cz/',
};

export const cuzk: Source = {
  label: {
    cs: 'Český úřad zeměměřický a katastrální (ČÚZK)',
    en: 'Czech Office for Surveying, Mapping and Cadastre (ČÚZK)',
    de: 'Tschechisches Amt für Landesvermessung und Kataster (ČÚZK)',
  },
  url: 'https://cuzk.gov.cz/',
};

export const cuzkGeoportal: Source = {
  label: {
    cs: 'Geoportál ČÚZK – výškopis (DMR 5G), katastrální mapa a další data',
    en: 'ČÚZK Geoportal – elevation (DMR 5G), cadastral map and other data',
    de: 'Geoportal des ČÚZK – Höhendaten (DMR 5G), Katasterkarte und weitere Daten',
  },
  url: 'https://geoportal.cuzk.gov.cz/',
};

export const era: Source = {
  label: {
    cs: 'Agentura Evropské unie pro železnice (ERA)',
    en: 'European Union Agency for Railways (ERA)',
    de: 'Eisenbahnagentur der Europäischen Union (ERA)',
  },
  url: 'https://www.era.europa.eu/',
};

export const tentRegulation: Source = {
  label: {
    cs: 'Nařízení (EU) 2024/1679 o transevropské dopravní síti (EUR-Lex)',
    en: 'Regulation (EU) 2024/1679 on the trans-European transport network (EUR-Lex)',
    de: 'Verordnung (EU) 2024/1679 über das transeuropäische Verkehrsnetz (EUR-Lex)',
  },
  url: 'https://eur-lex.europa.eu/eli/reg/2024/1679/oj',
};

export const tentPortal: Source = {
  label: {
    cs: 'Evropská komise – transevropská dopravní síť (TEN-T)',
    en: 'European Commission – Trans-European Transport Network (TEN-T)',
    de: 'Europäische Kommission – Transeuropäisches Verkehrsnetz (TEN-T)',
  },
  url: 'https://transport.ec.europa.eu/transport-themes/infrastructure-and-investment/trans-european-transport-network-ten-t_en',
};

export const tsiInfrastructure: Source = {
  label: {
    cs: 'Nařízení (EU) č. 1299/2014 – TSI Infrastruktura, v platném znění (EUR-Lex)',
    en: 'Regulation (EU) No 1299/2014 – TSI Infrastructure, as amended (EUR-Lex)',
    de: 'Verordnung (EU) Nr. 1299/2014 – TSI Infrastruktur, in geltender Fassung (EUR-Lex)',
  },
  url: 'https://eur-lex.europa.eu/eli/reg/2014/1299/oj',
};

export const landXml: Source = {
  label: {
    cs: 'LandXML.org – formát LandXML a jeho schéma',
    en: 'LandXML.org – the LandXML format and schema',
    de: 'LandXML.org – das LandXML-Format und sein Schema',
  },
  url: 'https://www.landxml.org/',
};

export const epsg5514: Source = {
  label: {
    cs: 'EPSG:5514 – S-JTSK / Krovak East North',
    en: 'EPSG:5514 – S-JTSK / Krovak East North',
    de: 'EPSG:5514 – S-JTSK / Krovak East North',
  },
  url: 'https://epsg.io/5514',
};

export const epsg4326: Source = {
  label: {
    cs: 'EPSG:4326 – WGS 84',
    en: 'EPSG:4326 – WGS 84',
    de: 'EPSG:4326 – WGS 84',
  },
  url: 'https://epsg.io/4326',
};

export const epsg25833: Source = {
  label: {
    cs: 'EPSG:25833 – ETRS89 / UTM zóna 33N',
    en: 'EPSG:25833 – ETRS89 / UTM zone 33N',
    de: 'EPSG:25833 – ETRS89 / UTM-Zone 33N',
  },
  url: 'https://epsg.io/25833',
};

export const gdpr: Source = {
  label: {
    cs: 'Nařízení (EU) 2016/679 – obecné nařízení o ochraně osobních údajů (EUR-Lex)',
    en: 'Regulation (EU) 2016/679 – General Data Protection Regulation (EUR-Lex)',
    de: 'Verordnung (EU) 2016/679 – Datenschutz-Grundverordnung (EUR-Lex)',
  },
  url: 'https://eur-lex.europa.eu/eli/reg/2016/679/oj',
};

export const uoou: Source = {
  label: {
    cs: 'Úřad pro ochranu osobních údajů (ÚOOÚ)',
    en: 'Office for Personal Data Protection (ÚOOÚ), Czech supervisory authority',
    de: 'Amt für den Schutz personenbezogener Daten (ÚOOÚ), tschechische Aufsichtsbehörde',
  },
  url: 'https://www.uoou.gov.cz/',
};
