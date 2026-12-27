// Recalcule les quantités écrites en texte libre quand on change le nombre de personnes.
// Les temps, températures, dimensions et pourcentages ne sont jamais modifiés.

const NUM = String.raw`(?:\d+\s+\d\/\d|\d+\s?[½¼¾⅓⅔]|\d+\/\d+|[½¼¾⅓⅔]|\d+(?:[.,]\d+)?)`;
const QUANTITY = new RegExp(String.raw`(${NUM})(?:(\s?à\s|\s?-\s?|\sou\s)(${NUM}))?`, 'g');
const END = '(?![a-zà-ÿœ])';

// Ce qui suit un nombre qui n'est pas une quantité.
const NOT_A_QUANTITY = new RegExp(
  String.raw`^\s*(?:°|%|x\s?\d|-ounce|(?:degrés|min|mn|minutes?|h|heures?|jours?|fois|blooms|épices|écrémé)${END})`,
  'i'
);
const DIMENSION = new RegExp(String.raw`^\s*(?:cm|mm)${END}`);

// Dans les étapes, seuls les nombres suivis d'une de ces unités sont recalculés.
const STEP_UNIT = new RegExp(
  String.raw`^\s*(?:(?:kg|g|gr|ml|cl|dl|l|litres?|c\.\s?à\.?\s?(?:soupe|café|s|c)|cà[sc]|ca[sc]|cc|cups?|tablespoons?|teaspoons?|verres?|pincées?|sachets?|gousses?|jaunes?|carottes?|oignons?|avocats?|échalotes?|poivrons?|courgettes?|aubergines?|kiwis?|mangues?|tomates?|nectarines?|crottins?|magrets?|tranches?|bouchons?|blancs?|cubes?\sde\sbouillon|tablette|patties)${END}|(?:cuillères?|cuillerées?|cuil\.)\s?(?:à\s)?(?:soupe|café|s\.|c\.)|feuilles?\sde\sgélatine|blancs\sd|(?:gros\s)?(?:œufs?|oeufs?)${END})`,
  'i'
);

const EGGS = /^\s*(?:gros\s|petits?\s)?(?:œufs?|oeufs?|blancs?\sd|jaunes?)/i;
const PRECISE = new RegExp(String.raw`^\s*(?:kg|l|litres?)${END}`, 'i');
const GRAMS = new RegExp(String.raw`^\s*(?:g|gr|ml)${END}`, 'i');
const CENTILITRES = new RegExp(String.raw`^\s*(?:cl|dl)${END}`, 'i');

const FRACTIONS: Record<string, number> = { '½': 0.5, '¼': 0.25, '¾': 0.75, '⅓': 1 / 3, '⅔': 2 / 3 };

// Singulier / pluriel des mots qui suivent un nombre.
const ADJECTIVES: [string, string][] = [
  ['petit', 'petits'], ['petite', 'petites'], ['gros', 'gros'], ['grosse', 'grosses'],
  ['beau', 'beaux'], ['belle', 'belles'], ['large', 'large'], ['bonne', 'bonnes'],
];
const NOUNS: [string, string][] = [
  ['oignon', 'oignons'], ['gousse', 'gousses'], ['échalote', 'échalotes'], ['œuf', 'œufs'], ['oeuf', 'oeufs'],
  ['carotte', 'carottes'], ['poivron', 'poivrons'], ['courgette', 'courgettes'], ['citron', 'citrons'],
  ['orange', 'oranges'], ['avocat', 'avocats'], ['tomate', 'tomates'], ['pêche', 'pêches'], ['boule', 'boules'],
  ['paquet', 'paquets'], ['sachet', 'sachets'], ['boîte', 'boîtes'], ['boite', 'boites'], ['bouquet', 'bouquets'],
  ['botte', 'bottes'], ['pincée', 'pincées'], ['pointe', 'pointes'], ['verre', 'verres'], ['cuillère', 'cuillères'],
  ['cuillerée', 'cuillerées'], ['feuille', 'feuilles'], ['tranche', 'tranches'], ['filet', 'filets'],
  ['brin', 'brins'], ['pâte', 'pâtes'], ['pintade', 'pintades'], ['pavé', 'pavés'], ['morceau', 'morceaux'],
  ['bâton', 'bâtons'], ['baton', 'batons'], ['tablette', 'tablettes'], ['tour', 'tours'], ['poignée', 'poignées'],
  ['piment', 'piments'], ['poireau', 'poireaux'], ['blanc', 'blancs'], ['jaune', 'jaunes'], ['grappe', 'grappes'],
  ['souris', 'souris'], ['rôti', 'rôtis'], ['foie', 'foies'], ['poularde', 'poulardes'], ['épaule', 'épaules'],
  ['pack', 'packs'], ['litre', 'litres'], ['tête', 'têtes'], ['clou', 'clous'], ['biscotte', 'biscottes'],
  ['crevette', 'crevettes'], ['pomme', 'pommes'], ['galette', 'galettes'], ['aubergine', 'aubergines'],
  ['tige', 'tiges'], ['cuisse', 'cuisses'], ['aile', 'ailes'], ['quartier', 'quartiers'], ['dosette', 'dosettes'],
  ['carré', 'carrés'], ['pamplemousse', 'pamplemousses'], ['pied', 'pieds'], ['camembert', 'camemberts'], ['yaourt', 'yaourts'], ['tasse', 'tasses'],
  ['champignon', 'champignons'], ['kiwi', 'kiwis'], ['mangue', 'mangues'], ['nectarine', 'nectarines'], ['crottin', 'crottins'], ['magret', 'magrets'], ['burrata', 'burratas'], ['salade', 'salades'], ['bûche', 'bûches'], ['bouchon', 'bouchons'], ['bouquet', 'bouquets'], ['pavé', 'pavés'], ['gousse', 'gousses'], ['pot', 'pots'], ['cube', 'cubes'], ['branche', 'branches'], ['demi', 'demis'], ['sauce', 'sauces'],
];
// Adjectifs placés après le nom : « 2 bouquets garnis ».
const AFTER_NOUN: [string, string][] = [
  ['garni', 'garnis'], ['jaune', 'jaunes'], ['rouge', 'rouges'], ['blanc', 'blancs'], ['entier', 'entiers'],
  ['râpée', 'râpées'], ['mûr', 'mûrs'], ['rose', 'roses'], ['moyenne', 'moyennes'], ['mignon', 'mignons'], ['feuilletée', 'feuilletées'], ['vert', 'verts'], ['carrée', 'carrées'],
];
const ENGLISH: [string, string][] = [['cup', 'cups'], ['tablespoon', 'tablespoons'], ['teaspoon', 'teaspoons'], ['clove', 'cloves']];

function toNumbers(raw: string): number[] {
  const slash = raw.match(/^(\d+)\/(\d+)$/);
  if (slash) {
    const [a, b] = [Number(slash[1]), Number(slash[2])];
    // « 1/2 » est une fraction, « 500/600 » est une fourchette.
    return a < b && [2, 3, 4, 8].includes(b) ? [a / b] : [a, b];
  }
  const mixed = raw.match(/^(\d+)\s+(\d)\/(\d)$/);
  if (mixed) return [Number(mixed[1]) + Number(mixed[2]) / Number(mixed[3])];
  const glyph = raw.match(/^(\d*)\s?([½¼¾⅓⅔])$/);
  if (glyph) return [Number(glyph[1] || 0) + FRACTIONS[glyph[2]]];
  return [Number(raw.replace(',', '.'))];
}

function formatNumber(value: number, after: string): string {
  const decimal = (n: number) => String(Math.round(n * 100) / 100).replace('.', ',');
  if (PRECISE.test(after) && value >= 1) return decimal(value);
  if (GRAMS.test(after)) {
    if (value >= 100) return String(Math.round(value / 5) * 5);
    if (value >= 10) return String(Math.round(value));
    return decimal(Math.max(0.5, Math.round(value * 2) / 2));
  }
  if (CENTILITRES.test(after)) {
    return decimal(value >= 10 ? Math.round(value) : Math.max(0.5, Math.round(value * 2) / 2));
  }
  let rounded: number;
  if (EGGS.test(after)) rounded = Math.max(1, Math.round(value));
  else if (value < 2) rounded = Math.max(0.25, Math.round(value * 4) / 4);
  else if (value < 10) rounded = Math.round(value * 2) / 2;
  else rounded = Math.round(value);
  const whole = Math.floor(rounded);
  const glyph = ({ 0.25: '¼', 0.5: '½', 0.75: '¾' } as Record<number, string>)[rounded - whole] ?? '';
  if (!glyph) return String(whole);
  return whole ? `${whole} ${glyph}` : glyph;
}

function matchCase(source: string, word: string) {
  return source[0] === source[0].toUpperCase() ? word[0].toUpperCase() + word.slice(1) : word;
}

function agree(after: string, value: number): string {
  const piece = after.match(/^(\s+(?:small|large) (?:piece|garlic clove))(?![a-z])/);
  if (piece) return piece[1] + (value > 1 ? 's' : '') + after.slice(piece[0].length);
  const english = after.match(/^(\s+)(cups?|tablespoons?|teaspoons?|cloves?)\b/);
  if (english) {
    const pair = ENGLISH.find((p) => p.includes(english[2]))!;
    return english[1] + pair[value > 1 ? 1 : 0] + after.slice(english[0].length);
  }
  const index = value >= 2 ? 1 : 0;
  let done = '';
  let rest = after;
  for (;;) {
    const match = rest.match(/^(\s+(?:large\s)?)([a-zà-ÿœ]+)/i);
    if (!match) break;
    const lower = match[2].toLowerCase();
    const adjective = ADJECTIVES.find((p) => p.includes(lower));
    const noun = NOUNS.find((p) => p.includes(lower));
    const pair = adjective ?? noun;
    if (!pair) break;
    done += match[1] + matchCase(match[2], pair[index]);
    rest = rest.slice(match[0].length);
    if (noun) {
      const next = rest.match(/^(\s+)([a-zà-ÿœ]+)/i);
      const tail = next && AFTER_NOUN.find((p) => p.includes(next[2]));
      if (next && tail) {
        done += next[1] + tail[index];
        rest = rest.slice(next[0].length);
      }
      break;
    }
  }
  return (done + rest).replace(
    /^(\s+(?:cuill\S+ à (?:soupe|café)|cas|cac) )(bombée|rase)s?/,
    (_, start, word) => start + word + (index ? 's' : '')
  );
}

export function scaleText(text: string, factor: number, mode: 'ingredient' | 'step'): string {
  if (factor === 1) return text;

  // « 1 rôti de porc de 800 g » : on garde 1 rôti et on ajuste le poids.
  const singleWithWeight =
    mode === 'ingredient' && /^1\s(?!(?:kg|g)\s)/.test(text) && /(?:\(|\sde\s)\s?\d+(?:[.,]\d+)?\s?(?:kg|g)(?![a-z])/.test(text);

  let result = '';
  let last = 0;
  for (const match of text.matchAll(QUANTITY)) {
    const [found, first, separator, second] = match;
    const start = match.index!;
    const before = text.slice(0, start);
    const after = text.slice(start + found.length);

    if (/[a-zà-ÿ\d]$/i.test(before)) continue; // T55, 20x25
    if (/(?:th\.?|thermostat)\s?$/i.test(before)) continue;
    if (/\($/.test(before) && /^\)/.test(after) && /^\d$/.test(found)) continue; // renvoi « (1) »
    if (NOT_A_QUANTITY.test(after)) continue;
    if (DIMENSION.test(after) && !(mode === 'ingredient' && start === 0)) continue;
    if (mode === 'step' && (!STEP_UNIT.test(after) || /^[^.,;:]{0,60}par (?:personne|kilo)/.test(after))) continue;
    if (singleWithWeight && start === 0) continue;

    const values = [...toNumbers(first), ...(second ? toNumbers(second) : [])].map((n) => n * factor);
    const formatted = values.map((v) => formatNumber(v, after));
    const joiner = separator ?? ' à ';
    const replaced = formatted.length > 1 && formatted[0] !== formatted[1] ? formatted.join(joiner) : formatted[0];
    const highest = values[values.length - 1];

    let lead = text.slice(last, start);
    if (highest >= 2) lead = lead.replace(/\b(?:la|le) $/, 'les ');
    else if (replaced === '1') lead = lead.replace(/\b(?:la|le) $/, ''); // « la ½ tablette » devient « 1 tablette »

    result += lead + replaced;
    last = start + found.length;

    // On accorde d'après le nombre affiché (arrondi), pas d'après le calcul exact.
    const agreed = agree(after, toNumbers(formatted[formatted.length - 1].replace(',', '.'))[0]);
    if (agreed !== after) {
      // On ne recopie que la partie accordée, le reste est traité par les tours suivants.
      let tail = 0;
      while (tail < after.length && tail < agreed.length && after[after.length - 1 - tail] === agreed[agreed.length - 1 - tail]) tail++;
      result += agreed.slice(0, agreed.length - tail);
      last += after.length - tail;
    }
  }
  return result + text.slice(last);
}

// Une ligne « SAUCE » ou « Pour la pâte : » est un titre, pas un ingrédient.
export function isSectionTitle(line: string): boolean {
  return /:\s*(?:\*\*)?$/.test(line) || /^Pour (?:la|le|les) /.test(line) || (/^[A-ZÀ-Ü][A-ZÀ-Ü\s'’-]{3,}$/.test(line));
}

export function parseServings(servings: string) {
  const match = servings.match(/(\d+)(?:\s*(?:à|-|\/)\s*\d+)?\s*(.*)/);
  if (!match) return null;
  const unit = match[2].replace(/\(.*\)/, '').trim() || 'personnes';
  return { base: Number(match[1]), unit: unit.replace(/s$/, '') };
}
