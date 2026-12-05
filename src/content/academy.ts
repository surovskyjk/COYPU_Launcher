// Academy tab content: articles, glossary and reference sources, in Czech, English and German.
// The article texts live in ./academy/*.ts; this module assembles and exports them.
import type { Article, GlossaryEntry, Source, L10n } from './types';
import { alignmentGeometry } from './academy/alignment-geometry';
import { cantAndSpeed } from './academy/cant-and-speed';
import { coordinatesAndLandXml } from './academy/coordinates-and-landxml';
import { czechNetwork } from './academy/czech-network';
import { glossaryEntries } from './academy/glossary';
import { openStreetMap } from './academy/openstreetmap';
import { runningTime } from './academy/running-time';
import * as src from './academy/sources';
import { substructureAndLand } from './academy/substructure-and-land';
import { verticalAlignment } from './academy/vertical-alignment';

export const articles: Article[] = [
  alignmentGeometry,
  cantAndSpeed,
  runningTime,
  verticalAlignment,
  coordinatesAndLandXml,
  openStreetMap,
  czechNetwork,
  substructureAndLand,
];

export const glossary: GlossaryEntry[] = glossaryEntries;

export const sourceGroups: { id: string; title: L10n; items: Source[] }[] = [
  {
    id: 'open-data',
    title: { cs: 'Otevřená data a mapy', en: 'Open data and maps', de: 'Offene Daten und Karten' },
    items: [src.osmCopyright, src.odbl, src.osmWikiRailways, src.openRailwayMap, src.osmFoundation],
  },
  {
    id: 'czech-infrastructure',
    title: {
      cs: 'Česká infrastruktura a katastr',
      en: 'Czech infrastructure and cadastre',
      de: 'Tschechische Infrastruktur und Kataster',
    },
    items: [src.spravaZeleznic, src.mdcr, src.cuzk, src.cuzkGeoportal],
  },
  {
    id: 'european-framework',
    title: { cs: 'Evropský železniční rámec', en: 'European rail framework', de: 'Europäischer Rechtsrahmen für die Eisenbahn' },
    items: [src.era, src.tentRegulation, src.tentPortal, src.tsiInfrastructure],
  },
  {
    id: 'formats-coordinates',
    title: { cs: 'Datové formáty a souřadnice', en: 'Data formats and coordinates', de: 'Datenformate und Koordinaten' },
    items: [src.landXml, src.epsg5514, src.epsg4326, src.epsg25833],
  },
  {
    id: 'data-protection',
    title: { cs: 'Ochrana osobních údajů', en: 'Data protection', de: 'Datenschutz' },
    items: [src.gdpr, src.uoou],
  },
];
