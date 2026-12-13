import { describe, it, expect } from 'vitest';
import { parseWikiLinks, stripCode, normalizeKey, parseInternalLinks } from '../../src/lib/wikilinks.ts';

describe('wikilink parsing', () => {
  it('parses plain, labelled and heading links', () => {
    const l = parseWikiLinks('See [[Brier score]], [[calibration|being calibrated]] and [[monte-carlo#What it does not fix|limits]].');
    expect(l.map((x) => [x.target, x.heading, x.label])).toEqual([
      ['Brier score', undefined, undefined],
      ['calibration', undefined, 'being calibrated'],
      ['monte-carlo', 'What it does not fix', 'limits']
    ]);
    expect(l[0].index).toBe(4);
  });

  it('ignores malformed and empty brackets', () => {
    expect(parseWikiLinks('[[ ]] [[a\nb]] [single] [[]]')).toHaveLength(0);
  });

  it('ignores links inside code', () => {
    const md = 'real [[a]]\n```\n[[in-fence]]\n```\nand `[[inline]]` <!-- [[comment]] -->';
    expect(parseWikiLinks(stripCode(md)).map((x) => x.target)).toEqual(['a']);
  });

  it('normalises titles, slugs and file names to the same key', () => {
    expect(normalizeKey('Monte Carlo Race Simulation')).toBe('monte-carlo-race-simulation');
    expect(normalizeKey('monte-carlo-race-simulation.md')).toBe('monte-carlo-race-simulation');
    expect(normalizeKey('Leonardo’s notebooks')).toBe('leonardos-notebooks');
    expect(normalizeKey('Garden / Calibration')).toBe('garden/calibration');
  });

  it('finds internal Markdown links with or without the base path', () => {
    const md = '[a](/garden/x) [b](/Portfolio/journal/y/#h) [c](https://e.com/garden/z) [d](#top) [e](../research/w)';
    expect(parseInternalLinks(md, '/Portfolio')).toEqual(['/garden/x/', '/journal/y/', '/research/w/']);
  });
});
