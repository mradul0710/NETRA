import Papa from 'papaparse';
import { z } from 'zod';

function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function exportToCsv<T extends object>(rows: T[], filename: string): void {
  const csv = Papa.unparse(rows);
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  triggerDownload(blob, filename.endsWith('.csv') ? filename : `${filename}.csv`);
}

export function exportToJson(data: unknown, filename: string): void {
  const json = JSON.stringify(data, null, 2);
  const blob = new Blob([json], { type: 'application/json;charset=utf-8;' });
  triggerDownload(blob, filename.endsWith('.json') ? filename : `${filename}.json`);
}

const SettingsImportSchema = z.object({
  labName: z.string().min(2).max(120).optional(),
  organization: z.string().min(2).max(120).optional(),
  timezone: z.string().min(2).optional(),
  simulationIntervalMs: z.number().int().min(1000).max(30000).optional(),
  theme: z.enum(['dark', 'light']).optional(),
  density: z.enum(['comfortable', 'compact']).optional(),
  apiBaseUrl: z.string().url().optional(),
  wsUrl: z.string().min(5).optional(),
});

export function validateImportedConfig(rawText: string): {
  valid: boolean;
  data?: z.infer<typeof SettingsImportSchema>;
  error?: string;
} {
  try {
    const parsed: unknown = JSON.parse(rawText);
    const result = SettingsImportSchema.safeParse(parsed);
    if (!result.success) {
      return {
        valid: false,
        error: result.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; '),
      };
    }
    return { valid: true, data: result.data };
  } catch (err) {
    return {
      valid: false,
      error: err instanceof Error ? err.message : 'Invalid JSON format',
    };
  }
}
