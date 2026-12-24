import type { OutputFormat } from './types';

/**
 * Constants for the scrubber engine.
 */

export const SENSITIVE_KEY_PATTERNS = [
  'KEY',
  'SECRET',
  'TOKEN',
  'PASSWORD',
  'PASS',
  'PWD',
  'PRIVATE',
  'CREDENTIAL',
  'AUTH',
  'DSN',
  'CONNECTION',
  'URI',
] as const;

export const VALID_KEY_REGEX = /^[A-Za-z_][A-Za-z0-9_.-]*$/;

export const DEFAULT_SPACING: 'tight' | 'spaced' = 'tight';

export const OUTPUT_FORMAT_OPTIONS: ReadonlyArray<{
  value: OutputFormat;
  label: string;
  headerLabel: string;
  fileName: string;
  downloadLabel: string;
}> = [
  {
    value: 'dotenv',
    label: '.env (Standard)',
    headerLabel: '.env format',
    fileName: '.env',
    downloadLabel: 'Download .env',
  },
  {
    value: 'yaml',
    label: 'YAML (.yml)',
    headerLabel: 'YAML format',
    fileName: 'config.yml',
    downloadLabel: 'Download .yml',
  },
  {
    value: 'json',
    label: 'JSON (.json)',
    headerLabel: 'JSON format',
    fileName: 'config.json',
    downloadLabel: 'Download .json',
  },
  {
    value: 'shell',
    label: 'Shell (export)',
    headerLabel: 'Shell export',
    fileName: 'env.sh',
    downloadLabel: 'Download .sh',
  },
  {
    value: 'nginx',
    label: 'Nginx (.conf)',
    headerLabel: 'Nginx format',
    fileName: 'nginx.conf',
    downloadLabel: 'Download .conf',
  },
];
