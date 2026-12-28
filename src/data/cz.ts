// Schematic Czech railway network for the home screen.
//
// Border: Natural Earth 1:50m Admin 0 (public domain), via the world-atlas package, simplified.
// Stations: approximate positions of real towns (facts, rounded). Lines: hand-drawn schematics of
// the four transit corridors and other main lines through those towns — not survey data.

export type LonLat = [number, number];

export const outline: LonLat[] = [[18.834,49.511],[18.596,49.491],[18.416,49.392],[18.366,49.336],[18.16,49.258],[18.11,49.18],[18.085,49.065],[18.052,49.036],[17.912,48.999],[17.894,48.972],[17.757,48.888],[17.624,48.841],[17.484,48.827],[17.188,48.86],[17.134,48.841],[17.062,48.781],[16.954,48.598],[16.882,48.704],[16.713,48.734],[16.544,48.796],[16.479,48.8],[16.368,48.739],[16.058,48.755],[15.824,48.864],[15.702,48.86],[15.309,48.973],[15.162,48.946],[15.068,48.998],[14.992,49.001],[14.971,48.984],[14.949,48.827],[14.924,48.772],[14.823,48.774],[14.787,48.748],[14.708,48.671],[14.69,48.6],[14.488,48.626],[14.431,48.616],[14.366,48.576],[14.049,48.602],[13.988,48.692],[13.815,48.767],[13.686,48.876],[13.549,48.959],[13.441,48.956],[13.29,49.098],[13.142,49.159],[12.915,49.331],[12.814,49.329],[12.75,49.366],[12.631,49.461],[12.501,49.64],[12.39,49.739],[12.498,49.853],[12.512,49.895],[12.458,49.956],[12.278,50.043],[12.21,50.098],[12.174,50.176],[12.091,50.268],[12.098,50.312],[12.174,50.289],[12.278,50.182],[12.454,50.35],[12.548,50.393],[12.706,50.409],[12.764,50.432],[12.944,50.407],[12.998,50.456],[13.016,50.491],[13.182,50.51],[13.239,50.577],[13.308,50.586],[13.34,50.612],[13.376,50.622],[13.437,50.602],[13.473,50.617],[13.527,50.694],[13.556,50.704],[13.898,50.761],[14.2,50.862],[14.37,50.899],[14.377,50.914],[14.301,50.952],[14.254,51.003],[14.283,51.029],[14.319,51.037],[14.546,50.994],[14.56,50.954],[14.625,50.914],[14.614,50.855],[14.722,50.815],[14.766,50.819],[14.809,50.859],[14.982,50.886],[14.992,51.015],[15.259,50.959],[15.277,50.883],[15.356,50.812],[15.73,50.741],[15.892,50.676],[15.95,50.671],[16.008,50.612],[16.281,50.655],[16.36,50.621],[16.418,50.574],[16.378,50.517],[16.281,50.484],[16.209,50.425],[16.231,50.393],[16.335,50.367],[16.638,50.102],[16.681,50.098],[16.843,50.187],[16.99,50.237],[16.994,50.26],[16.868,50.414],[16.879,50.426],[17.152,50.378],[17.415,50.254],[17.556,50.265],[17.703,50.307],[17.721,50.298],[17.736,50.23],[17.71,50.194],[17.588,50.157],[17.628,50.116],[17.682,50.1],[17.793,50.006],[17.876,49.971],[17.984,49.999],[18.027,50.036],[18.304,49.914],[18.348,49.93],[18.564,49.879],[18.578,49.841],[18.567,49.819],[18.596,49.758],[18.808,49.614],[18.834,49.511]];

/** `side` is where the name stands, so that it stays clear of the lines (above right when nothing is said). */
export interface Station { id: string; name: string; lon: number; lat: number; rank: 1 | 2 | 3; side?: 'n' | 'e' | 'w' | 'se' | 'sw' }

export const stations: Station[] = [
  { id: 'PHA', name: 'Praha', lon: 14.435, lat: 50.083, rank: 1, side: 'w' },
  { id: 'BRN', name: 'Brno', lon: 16.613, lat: 49.191, rank: 1, side: 'e' },
  { id: 'OVA', name: 'Ostrava', lon: 18.27, lat: 49.849, rank: 1, side: 'se' },
  { id: 'PLZ', name: 'Plzeň', lon: 13.388, lat: 49.743, rank: 1, side: 'n' },
  { id: 'OLO', name: 'Olomouc', lon: 17.278, lat: 49.593, rank: 2, side: 'sw' },
  { id: 'PCE', name: 'Pardubice', lon: 15.756, lat: 50.032, rank: 2 },
  { id: 'HKR', name: 'Hradec Králové', lon: 15.813, lat: 50.213, rank: 2, side: 'e' },
  { id: 'CBU', name: 'České Budějovice', lon: 14.488, lat: 48.975, rank: 2, side: 'e' },
  { id: 'ULB', name: 'Ústí nad Labem', lon: 14.045, lat: 50.659, rank: 2, side: 'e' },
  { id: 'LBC', name: 'Liberec', lon: 15.047, lat: 50.762, rank: 2 },
  { id: 'DEC', name: 'Děčín', lon: 14.196, lat: 50.773, rank: 3 },
  { id: 'KOL', name: 'Kolín', lon: 15.208, lat: 50.025, rank: 2 },
  { id: 'CTR', name: 'Česká Třebová', lon: 16.444, lat: 49.904, rank: 2, side: 'sw' },
  { id: 'BRV', name: 'Břeclav', lon: 16.889, lat: 48.758, rank: 2, side: 'e' },
  { id: 'PRE', name: 'Přerov', lon: 17.447, lat: 49.448, rank: 2, side: 'se' },
  { id: 'HRA', name: 'Hranice na Moravě', lon: 17.731, lat: 49.548, rank: 3 },
  { id: 'BOH', name: 'Bohumín', lon: 18.355, lat: 49.903, rank: 3 },
  { id: 'PET', name: 'Petrovice u Karviné', lon: 18.548, lat: 49.896, rank: 3 },
  { id: 'CTE', name: 'Český Těšín', lon: 18.627, lat: 49.746, rank: 3 },
  { id: 'MOS', name: 'Mosty u Jablunkova', lon: 18.756, lat: 49.528, rank: 3 },
  { id: 'CHB', name: 'Cheb', lon: 12.374, lat: 50.073, rank: 2, side: 'n' },
  { id: 'KVY', name: 'Karlovy Vary', lon: 12.866, lat: 50.229, rank: 2, side: 'se' },
  { id: 'CHO', name: 'Chomutov', lon: 13.418, lat: 50.46, rank: 3 },
  { id: 'MST', name: 'Most', lon: 13.636, lat: 50.503, rank: 3 },
  { id: 'BER', name: 'Beroun', lon: 14.072, lat: 49.964, rank: 3 },
  { id: 'KRA', name: 'Kralupy nad Vltavou', lon: 14.311, lat: 50.241, rank: 3 },
  { id: 'NER', name: 'Neratovice', lon: 14.517, lat: 50.259, rank: 3 },
  { id: 'MBO', name: 'Mladá Boleslav', lon: 14.917, lat: 50.416, rank: 3 },
  { id: 'TUR', name: 'Turnov', lon: 15.157, lat: 50.587, rank: 3 },
  { id: 'NYM', name: 'Nymburk', lon: 15.042, lat: 50.186, rank: 3 },
  { id: 'TRU', name: 'Trutnov', lon: 15.913, lat: 50.561, rank: 3 },
  { id: 'TAB', name: 'Tábor', lon: 14.676, lat: 49.41, rank: 3 },
  { id: 'BEN', name: 'Benešov', lon: 14.687, lat: 49.782, rank: 3 },
  { id: 'VES', name: 'Veselí nad Lužnicí', lon: 14.697, lat: 49.184, rank: 3 },
  { id: 'HDV', name: 'Horní Dvořiště', lon: 14.405, lat: 48.604, rank: 3 },
  { id: 'HBR', name: 'Havlíčkův Brod', lon: 15.58, lat: 49.607, rank: 3 },
  { id: 'JIH', name: 'Jihlava', lon: 15.588, lat: 49.396, rank: 2 },
  { id: 'ZDR', name: 'Žďár nad Sázavou', lon: 15.939, lat: 49.563, rank: 3 },
  { id: 'TIS', name: 'Tišnov', lon: 16.424, lat: 49.348, rank: 3 },
  { id: 'TRB', name: 'Třebíč', lon: 15.88, lat: 49.215, rank: 3 },
  { id: 'KHO', name: 'Kutná Hora', lon: 15.268, lat: 49.948, rank: 3 },
  { id: 'STR', name: 'Strakonice', lon: 13.903, lat: 49.261, rank: 3 },
  { id: 'KLA', name: 'Klatovy', lon: 13.295, lat: 49.395, rank: 3 },
  { id: 'DOM', name: 'Domažlice', lon: 12.93, lat: 49.44, rank: 3 },
  { id: 'ZAB', name: 'Zábřeh na Moravě', lon: 16.872, lat: 49.883, rank: 3 },
  { id: 'SUM', name: 'Šumperk', lon: 16.97, lat: 49.965, rank: 3 },
  { id: 'OPA', name: 'Opava', lon: 17.902, lat: 49.938, rank: 3 },
  { id: 'KRN', name: 'Krnov', lon: 17.704, lat: 50.09, rank: 3 },
  { id: 'VAL', name: 'Valašské Meziříčí', lon: 17.971, lat: 49.471, rank: 3 },
  { id: 'VSE', name: 'Vsetín', lon: 17.996, lat: 49.339, rank: 3 },
  { id: 'OTR', name: 'Otrokovice', lon: 17.533, lat: 49.207, rank: 3 },
  { id: 'SMV', name: 'Staré Město', lon: 17.437, lat: 49.075, rank: 3 },
  { id: 'VYS', name: 'Vyškov', lon: 16.999, lat: 49.277, rank: 3 },
  { id: 'ZNO', name: 'Znojmo', lon: 16.049, lat: 48.856, rank: 3 },
  { id: 'LOV', name: 'Lovosice', lon: 14.051, lat: 50.515, rank: 3 },
  { id: 'TEP', name: 'Teplice', lon: 13.824, lat: 50.64, rank: 3 },
  { id: 'UOR', name: 'Ústí nad Orlicí', lon: 16.394, lat: 49.974, rank: 3 },
];

export interface Line { id: string; corridor: 0 | 1 | 2 | 3 | 4; via: string[] }

/** Transit corridors I–IV, then other main lines (schematic). */
export const lines: Line[] = [
  { id: 'I', corridor: 1, via: ['DEC', 'ULB', 'LOV', 'KRA', 'PHA', 'KOL', 'PCE', 'UOR', 'CTR', 'BRN', 'BRV'] },
  { id: 'II', corridor: 2, via: ['BRV', 'SMV', 'OTR', 'PRE', 'HRA', 'OVA', 'BOH', 'PET'] },
  { id: 'III', corridor: 3, via: ['CHB', 'PLZ', 'BER', 'PHA', 'KOL', 'PCE', 'CTR', 'ZAB', 'OLO', 'PRE', 'HRA', 'OVA', 'CTE', 'MOS'] },
  { id: 'IV', corridor: 4, via: ['DEC', 'ULB', 'LOV', 'KRA', 'PHA', 'BEN', 'TAB', 'VES', 'CBU', 'HDV'] },
  { id: 'KV', corridor: 0, via: ['CHB', 'KVY', 'CHO', 'MST', 'TEP', 'ULB'] },
  { id: 'LB', corridor: 0, via: ['PHA', 'MBO', 'TUR', 'LBC'] },
  { id: 'KN', corridor: 0, via: ['KRA', 'NER', 'MBO'] },
  { id: 'HK', corridor: 0, via: ['PHA', 'NYM', 'HKR', 'TRU'] },
  { id: 'PH', corridor: 0, via: ['PCE', 'HKR', 'TUR'] },
  { id: 'HB', corridor: 0, via: ['KOL', 'KHO', 'HBR', 'ZDR', 'TIS', 'BRN'] },
  { id: 'JI', corridor: 0, via: ['HBR', 'JIH', 'TRB', 'BRN'] },
  { id: 'JV', corridor: 0, via: ['JIH', 'VES'] },
  { id: 'ST', corridor: 0, via: ['PLZ', 'STR', 'CBU'] },
  { id: 'KL', corridor: 0, via: ['PLZ', 'KLA'] },
  { id: 'DO', corridor: 0, via: ['PLZ', 'DOM'] },
  { id: 'SU', corridor: 0, via: ['ZAB', 'SUM'] },
  { id: 'OP', corridor: 0, via: ['OVA', 'OPA', 'KRN'] },
  { id: 'VS', corridor: 0, via: ['HRA', 'VAL', 'VSE'] },
  { id: 'VY', corridor: 0, via: ['BRN', 'VYS', 'PRE'] },
  { id: 'ZN', corridor: 0, via: ['BRN', 'ZNO'] },
];
