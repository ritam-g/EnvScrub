import { describe, it, expect } from 'vitest';
import { serialize } from './serialize';
import { parseDocument } from './parseDocument';
import { scrub } from './scrub';
import type { ScrubbedLine } from '../types';

describe('serialize', () => {
  it('formats entries with tight spacing (KEY=value / KEY=)', () => {
    const lines: ScrubbedLine[] = [
      {
        kind: 'entry',
        key: 'PORT',
        value: '3000',
        exportPrefix: false,
        isRemoved: false,
      },
      {
        kind: 'entry',
        key: 'SECRET',
        value: '',
        exportPrefix: false,
        isRemoved: true,
      },
    ];

    expect(serialize(lines, 'tight')).toBe('PORT=3000\nSECRET=');
  });

  it('formats entries with spaced option (KEY =value / KEY =)', () => {
    const lines: ScrubbedLine[] = [
      {
        kind: 'entry',
        key: 'PORT',
        value: '3000',
        exportPrefix: false,
        isRemoved: false,
      },
      {
        kind: 'entry',
        key: 'SECRET',
        value: '',
        exportPrefix: false,
        isRemoved: true,
      },
    ];

    expect(serialize(lines, 'spaced')).toBe('PORT =3000\nSECRET =');
  });

  it('preserves export prefix, inline comments, and multi-line formatting', () => {
    const lines: ScrubbedLine[] = [
      {
        kind: 'entry',
        key: 'API_HOST',
        value: 'api.example.com',
        exportPrefix: true,
        trailingComment: 'production endpoint',
        isRemoved: false,
      },
      {
        kind: 'comment',
        raw: '# Section header',
      },
      {
        kind: 'blank',
        raw: '',
      },
      {
        kind: 'entry',
        key: 'RSA_KEY',
        value: 'line1\nline2',
        exportPrefix: false,
        isRemoved: false,
      },
    ];

    const expected =
      'export API_HOST=api.example.com # production endpoint\n# Section header\n\nRSA_KEY="line1\nline2"';
    expect(serialize(lines, 'tight')).toBe(expected);
  });

  it('is completely idempotent (scrubbing output leaves it unchanged)', () => {
    const originalInput = `# Server Environment
PORT=8080
API_KEY="mysecret123"
export DEBUG = false # inline note
`;

    // First pass (Sanitize mode)
    const parsed1 = parseDocument(originalInput);
    const scrubbed1 = scrub(parsed1, { keepValues: false, overrides: {}, spacing: 'tight' });
    const output1 = serialize(scrubbed1.lines, 'tight');

    // Second pass on output1
    const parsed2 = parseDocument(output1);
    const scrubbed2 = scrub(parsed2, { keepValues: false, overrides: {}, spacing: 'tight' });
    const output2 = serialize(scrubbed2.lines, 'tight');

    expect(output2).toBe(output1);
  });

  it('serializes to YAML format with unquoted booleans/numbers and quoted strings with spaces', () => {
    const lines: ScrubbedLine[] = [
      { kind: 'comment', raw: '# App settings' },
      { kind: 'entry', key: 'data', value: 'true', exportPrefix: false, isRemoved: false },
      { kind: 'entry', key: 'PORT', value: '3000', exportPrefix: false, isRemoved: false },
      {
        kind: 'entry',
        key: 'token',
        value: 'o73408orhblsn 9yo3r',
        exportPrefix: false,
        isRemoved: false,
      },
      { kind: 'entry', key: 'SECRET', value: '', exportPrefix: false, isRemoved: true },
    ];

    expect(serialize(lines, 'tight', 'yaml')).toBe(
      '# App settings\ndata: true\nPORT: 3000\ntoken: "o73408orhblsn 9yo3r"\nSECRET: ""'
    );
  });

  it('serializes to JSON, Shell export, and Nginx formats', () => {
    const lines: ScrubbedLine[] = [
      { kind: 'entry', key: 'data', value: 'true', exportPrefix: false, isRemoved: false },
      { kind: 'entry', key: 'PORT', value: '3000', exportPrefix: false, isRemoved: false },
      { kind: 'entry', key: 'token', value: 'abc 123', exportPrefix: false, isRemoved: false },
      { kind: 'entry', key: 'SECRET', value: '', exportPrefix: false, isRemoved: true },
    ];

    expect(JSON.parse(serialize(lines, 'tight', 'json'))).toEqual({
      data: true,
      PORT: 3000,
      token: 'abc 123',
      SECRET: '',
    });

    expect(serialize(lines, 'tight', 'shell')).toBe(
      'export data=true\nexport PORT=3000\nexport token="abc 123"\nexport SECRET=""'
    );

    expect(serialize(lines, 'tight', 'nginx')).toBe(
      'set $data "true";\nset $PORT "3000";\nset $token "abc 123";\nset $SECRET "";'
    );
  });
});
