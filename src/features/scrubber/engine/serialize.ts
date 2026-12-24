import type { OutputFormat, ScrubbedLine } from '../types';

const NUMBER_REGEX = /^-?(?:0|[1-9]\d*)(?:\.\d+)?$/;
const SAFE_YAML_PLAIN_REGEX = /^[A-Za-z0-9_./+-]+$/;

/**
 * Formats a scrubbed value for YAML output.
 * Booleans and finite numbers remain unquoted; empty or special strings are double-quoted.
 */
function formatYamlValue(value: string, isRemoved: boolean): string {
  if (isRemoved || value === '') {
    return '""';
  }
  if (value === 'true' || value === 'false' || NUMBER_REGEX.test(value)) {
    return value;
  }
  if (
    SAFE_YAML_PLAIN_REGEX.test(value) &&
    value.toLowerCase() !== 'null' &&
    value !== '~'
  ) {
    return value;
  }
  return JSON.stringify(value);
}

/**
 * Formats a scrubbed value for POSIX shell `export` statements.
 */
function formatShellValue(value: string, isRemoved: boolean): string {
  if (isRemoved || value === '') {
    return '""';
  }
  if (/^[A-Za-z0-9_./:@+-]+$/.test(value)) {
    return value;
  }
  const escaped = value
    .replace(/\\/g, '\\\\')
    .replace(/"/g, '\\"')
    .replace(/\$/g, '\\$')
    .replace(/`/g, '\\`')
    .replace(/\n/g, '\\n');
  return `"${escaped}"`;
}

/**
 * Converts a scrubbed value to a typed JSON primitive when appropriate.
 */
function toJsonValue(value: string, isRemoved: boolean): string | number | boolean {
  if (isRemoved || value === '') {
    return '';
  }
  if (value === 'true') return true;
  if (value === 'false') return false;
  if (NUMBER_REGEX.test(value)) return Number(value);
  return value;
}

/**
 * Serializes scrubbed lines into JSON format.
 */
function serializeJson(lines: ScrubbedLine[]): string {
  const result: Record<string, string | number | boolean> = {};
  for (const line of lines) {
    if (line.kind === 'entry') {
      result[line.key] = toJsonValue(line.value, line.isRemoved);
    }
  }
  return JSON.stringify(result, null, 2);
}

/**
 * Serializes scrubbed lines back into a clean string representation
 * in the requested output format (.env, YAML, JSON, Shell export, or Nginx).
 */
export function serialize(
  lines: ScrubbedLine[],
  spacing: 'tight' | 'spaced' = 'tight',
  format: OutputFormat = 'dotenv'
): string {
  if (format === 'json') {
    return serializeJson(lines);
  }

  const resultLines: string[] = [];
  const separator = spacing === 'spaced' ? ' =' : '=';

  for (const line of lines) {
    if (line.kind === 'blank' || line.kind === 'comment' || line.kind === 'unparsed') {
      resultLines.push(line.raw);
      continue;
    }

    const commentSuffix = line.trailingComment !== undefined ? ` # ${line.trailingComment}` : '';

    if (format === 'yaml') {
      const yamlVal = formatYamlValue(line.value, line.isRemoved);
      resultLines.push(`${line.key}: ${yamlVal}${commentSuffix}`);
      continue;
    }

    if (format === 'shell') {
      const shellVal = formatShellValue(line.value, line.isRemoved);
      resultLines.push(`export ${line.key}=${shellVal}${commentSuffix}`);
      continue;
    }

    if (format === 'nginx') {
      const nginxKey = line.key.replace(/[^A-Za-z0-9_]/g, '_');
      const nginxVal = line.isRemoved ? '' : line.value;
      resultLines.push(`set $${nginxKey} ${JSON.stringify(nginxVal)};${commentSuffix}`);
      continue;
    }

    // Default: .env format
    const prefix = line.exportPrefix ? 'export ' : '';
    let valPart = line.value;

    // Multi-line values require quotes to stay valid in .env files
    if (valPart.includes('\n')) {
      valPart = `"${valPart}"`;
    }

    resultLines.push(`${prefix}${line.key}${separator}${valPart}${commentSuffix}`);
  }

  return resultLines.join('\n');
}
