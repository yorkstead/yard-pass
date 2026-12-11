import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';

const ROOT = process.cwd();
const EXCLUDED = new Set(['.git', 'node_modules', '.next', '.data', '.playwright-mcp']);

// Keep retired numbers assembled so they never appear as complete literals.
const retiredNumbers = [
  ['720', '460', '9281'],
  ['720', '515', '8456'],
  ['720', '331', '4865'],
].map((parts) => parts.join('-'));

export function checkPhoneData(
  filePath: string,
  source: string
): string[] {
  const findings: string[] = [];

  for (const number of retiredNumbers) {
    if (source.includes(number)) findings.push(`${filePath}: retired phone number found`);
  }

  if (
    filePath.endsWith('src/lib/sample-data.ts') ||
    filePath.endsWith('src/db/seed.ts') ||
    filePath.endsWith('src/db/reset-demo.ts')
  ) {
    const phonePattern = /\b\d{3}-\d{3}-\d{4}\b/g;
    for (const match of source.matchAll(phonePattern)) {
      if (!/^\d{3}-555-01\d{2}$/.test(match[0])) {
        findings.push(`${filePath}: phone number outside the reserved 555-01xx range`);
      }
    }

    const emails = source.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi) ?? [];
    for (const email of emails) {
      if (!/@example\.(com|org)$/i.test(email)) {
        findings.push(`${filePath}: demo email must use example.com or example.org`);
      }
    }
  }

  return findings;
}

async function walk(directory: string): Promise<string[]> {
  const results: string[] = [];
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    if (entry.isDirectory() && EXCLUDED.has(entry.name)) continue;
    const fullPath = path.join(directory, entry.name);
    if (entry.isDirectory()) results.push(...(await walk(fullPath)));
    else if (/\.(ts|tsx|js|jsx|md|json|sql|csv|yml|yaml|env|example)$/.test(entry.name)) {
      results.push(fullPath);
    }
  }
  return results;
}

async function main() {
  const files = await walk(ROOT);
  const findings: string[] = [];

  for (const file of files) {
    const relative = path.relative(ROOT, file);
    findings.push(...checkPhoneData(relative, await readFile(file, 'utf8')));
  }

  if (findings.length) {
    console.error(findings.join('\n'));
    process.exitCode = 1;
    return;
  }

  console.log(`Fictional data check passed (${files.length} files scanned).`);
}

if ((import.meta as ImportMeta & { main?: boolean }).main) void main();

