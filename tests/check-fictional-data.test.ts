import { describe, expect, it } from 'bun:test';
import { readFile } from 'node:fs/promises';
import { checkPhoneData } from '../scripts/check-fictional-data';

describe('fictional data scanner', () => {
  it('flags retired phone numbers anywhere in scanned files', () => {
    const retired = ['720', '460', '9281'].join('-');
    const findings = checkPhoneData('src/components/Foo.tsx', `const p = "${retired}";`);
    expect(findings.length).toBeGreaterThan(0);
  });

  it('flags non-555-01xx phone numbers and non-example emails in sample-data', () => {
    const findings = checkPhoneData(
      'src/lib/sample-data.ts',
      `phone: '303-555-0299', email: 'real@company.com'`
    );
    expect(findings.length).toBe(2);
  });

  it('passes on current sample-data, seed, and reset-demo files', async () => {
    for (const file of [
      'src/lib/sample-data.ts',
      'src/db/seed.ts',
      'src/db/reset-demo.ts',
    ]) {
      const content = await readFile(file, 'utf8');
      expect(checkPhoneData(file, content)).toEqual([]);
    }
  });
});
