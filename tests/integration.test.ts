import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
import { closePool, query, queryOne } from '../lib/db/client';
import { runMigrations } from '../lib/db/migrate';
import { createStaffUser } from '../lib/db/repo/tenants';
import { createEquipment } from '../lib/db/repo/equipment';
import { createContract, contractSnapshot, getContract } from '../lib/db/repo/contracts';
import {
  getCheckIn,
  getLatestCheckInForContract,
  recordCustomerDecision,
  saveCheckIn,
} from '../lib/db/repo/check-ins';
import { issueSignLink, resolveSignToken } from '../lib/db/repo/sign-links';
import { InvalidReadingError } from '../lib/domain/fees';

const databaseUrl = process.env.DATABASE_URL;
const describeWithDatabase = databaseUrl ? describe : describe.skip;

async function createTenant(slug: string) {
  const row = await queryOne<{ id: string }>(
    `INSERT INTO tenants (slug, name, company_name, address, gate_label, time_zone)
     VALUES ($1,$2,$3,$4,$5,$6) RETURNING id`,
    [slug, `Test Yard ${slug}`, `Test Yard ${slug}`, '1 Test Way', 'Test Gate', 'America/Denver']
  );
  return row!.id;
}

async function createContractFixture(tenantId: string, userId: string, suffix: string) {
  const equipmentId = await createEquipment(tenantId, {
    unitNumber: `T-${suffix}`,
    name: 'Test Excavator',
    make: 'Test',
    model: 'T1',
    serialNumber: `SER-${suffix}`,
    fuelType: 'diesel',
    fuelTankCapacityGallons: 10,
    fuelPriceCentsPerGallon: 750,
    hourRateCentsPerHour: 6500,
    standardDailyHours: 8,
    previewImagePath: '',
    yardLocation: 'Yard',
  });

  const contractId = await createContract(tenantId, userId, {
    contractNumber: `TEST-${suffix}`,
    customerName: 'Test Contractor',
    company: 'Test Company',
    phone: '555-0100',
    email: 'contractor@example.com',
    equipmentId,
    checkoutDate: '2026-03-28',
    dueDate: '2026-03-31',
    outgoingMeterHours: 100,
    maxContractHours: 8,
    outgoingFuelPercent: 100,
    outgoingNotes: '',
    status: 'at_gate_pending',
  });

  return { contractId, equipmentId };
}

describeWithDatabase('server rules', () => {
  const suffix = String(Date.now()).slice(-8);
  let tenantA: string;
  let tenantB: string;
  let userId: string;

  beforeAll(async () => {
    await runMigrations();
    tenantA = await createTenant(`tenant-a-${suffix}`);
    tenantB = await createTenant(`tenant-b-${suffix}`);
    userId = await createStaffUser({
      tenantId: tenantA,
      email: `lead-${suffix}@example.com`,
      displayName: 'Test Lead',
      password: 'test-password-123',
      role: 'owner',
    });
  });

  afterAll(async () => {
    await query('DELETE FROM tenants WHERE slug = ANY($1)', [[`tenant-a-${suffix}`, `tenant-b-${suffix}`]]);
    await closePool();
  });

  test('one tenant cannot read another tenant contract', async () => {
    const { contractId } = await createContractFixture(tenantA, userId, `iso-${suffix}`);
    expect(await getContract(tenantA, contractId)).not.toBeNull();
    expect(await getContract(tenantB, contractId)).toBeNull();
  });

  test('the server calculates the money and stores the rates', async () => {
    const { contractId } = await createContractFixture(tenantA, userId, `money-${suffix}`);
    const snapshot = await contractSnapshot(tenantA, contractId);

    const checkIn = await saveCheckIn(
      tenantA,
      userId,
      'Test Lead',
      {
        contractId,
        returnMeterHours: 112.5,
        returnFuelPercent: 75,
        damageNotes: '',
        approvalMethod: 'customer_phone_link',
        damageItems: [],
      },
      snapshot!
    );

    // 12.5 hrs used against an 8 hr allowance = 4.5 hrs over at $65.00 = $292.50
    expect(checkIn.calculated_hour_cents).toBe(29250);
    // A quarter of a 10 gallon tank at $7.50 = $18.75
    expect(checkIn.calculated_fuel_cents).toBe(1875);
    expect(checkIn.calculated_total_cents).toBe(31125);
    expect(checkIn.rate_snapshot).toBeTruthy();
  });

  test('a return meter below checkout is rejected', async () => {
    const { contractId } = await createContractFixture(tenantA, userId, `low-${suffix}`);
    const snapshot = await contractSnapshot(tenantA, contractId);

    await expect(
      saveCheckIn(
        tenantA,
        userId,
        'Test Lead',
        {
          contractId,
          returnMeterHours: 90,
          returnFuelPercent: 50,
          damageNotes: '',
          approvalMethod: 'customer_phone_link',
          damageItems: [],
        },
        snapshot!
      )
    ).rejects.toThrow(InvalidReadingError);
  });

  test('a signed record is immutable and a correction becomes a revision', async () => {
    const { contractId } = await createContractFixture(tenantA, userId, `immut-${suffix}`);
    const snapshot = await contractSnapshot(tenantA, contractId);

    const pending = await saveCheckIn(
      tenantA,
      userId,
      'Test Lead',
      {
        contractId,
        returnMeterHours: 105,
        returnFuelPercent: 100,
        damageNotes: '',
        approvalMethod: 'customer_phone_link',
        damageItems: [],
      },
      snapshot!
    );

    const signed = await recordCustomerDecision({
      tenantId: tenantA,
      checkIn: pending,
      decision: 'signed',
      signedBy: 'Test Contractor',
      note: '',
    });
    expect(signed).toBe(true);

    const correction = await saveCheckIn(
      tenantA,
      userId,
      'Test Lead',
      {
        contractId,
        returnMeterHours: 106,
        returnFuelPercent: 100,
        damageNotes: 'Corrected reading',
        approvalMethod: 'customer_phone_link',
        damageItems: [],
      },
      snapshot!
    );

    expect(correction.id).not.toBe(pending.id);
    expect(correction.revision_of_id).toBe(pending.id);

    // The signed record itself did not change.
    const original = await getCheckIn(tenantA, pending.id);
    expect(original?.status).toBe('signed');
    expect(Number(original?.return_meter_hours)).toBe(105);
    expect(original?.signed_by).toBe('Test Contractor');
  });

  test('a link allows exactly one decision', async () => {
    const { contractId } = await createContractFixture(tenantA, userId, `once-${suffix}`);
    const snapshot = await contractSnapshot(tenantA, contractId);

    const pending = await saveCheckIn(
      tenantA,
      userId,
      'Test Lead',
      {
        contractId,
        returnMeterHours: 104,
        returnFuelPercent: 100,
        damageNotes: '',
        approvalMethod: 'customer_phone_link',
        damageItems: [],
      },
      snapshot!
    );

    const link = await issueSignLink(tenantA, userId, pending.id);
    expect(await resolveSignToken(link.token)).not.toBeNull();

    const results = await Promise.all([
      recordCustomerDecision({
        tenantId: tenantA,
        checkIn: pending,
        decision: 'signed',
        signedBy: 'First Signer',
        note: '',
      }),
      recordCustomerDecision({
        tenantId: tenantA,
        checkIn: pending,
        decision: 'signed',
        signedBy: 'Second Signer',
        note: '',
      }),
    ]);

    expect(results.filter(Boolean)).toHaveLength(1);

    const decided = await getCheckIn(tenantA, pending.id);
    expect(['First Signer', 'Second Signer']).toContain(decided?.signed_by ?? '');

    // The link stops working once a decision is recorded.
    expect(await resolveSignToken(link.token)).toBeNull();
  });

  test('an expired or unknown token resolves to nothing', async () => {
    expect(await resolveSignToken('not-a-real-token')).toBeNull();
  });

  test('a new link revokes the old one', async () => {
    const { contractId } = await createContractFixture(tenantA, userId, `revoke-${suffix}`);
    const snapshot = await contractSnapshot(tenantA, contractId);

    const pending = await saveCheckIn(
      tenantA,
      userId,
      'Test Lead',
      {
        contractId,
        returnMeterHours: 103,
        returnFuelPercent: 100,
        damageNotes: '',
        approvalMethod: 'customer_phone_link',
        damageItems: [],
      },
      snapshot!
    );

    const first = await issueSignLink(tenantA, userId, pending.id);
    const second = await issueSignLink(tenantA, userId, pending.id);

    expect(await resolveSignToken(first.token)).toBeNull();
    expect(await resolveSignToken(second.token)).not.toBeNull();
  });

  test('one tenant cannot sign another tenant record', async () => {
    const { contractId } = await createContractFixture(tenantA, userId, `cross-${suffix}`);
    const snapshot = await contractSnapshot(tenantA, contractId);

    const pending = await saveCheckIn(
      tenantA,
      userId,
      'Test Lead',
      {
        contractId,
        returnMeterHours: 102,
        returnFuelPercent: 100,
        damageNotes: '',
        approvalMethod: 'customer_phone_link',
        damageItems: [],
      },
      snapshot!
    );

    const result = await recordCustomerDecision({
      tenantId: tenantB,
      checkIn: pending,
      decision: 'signed',
      signedBy: 'Wrong Tenant',
      note: '',
    });

    expect(result).toBe(false);
    const unchanged = await getCheckIn(tenantA, pending.id);
    expect(unchanged?.status).toBe('pending_signature');
  });

  test('the latest revision is the one a contract points at', async () => {
    const { contractId } = await createContractFixture(tenantA, userId, `latest-${suffix}`);
    const snapshot = await contractSnapshot(tenantA, contractId);

    await saveCheckIn(
      tenantA,
      userId,
      'Test Lead',
      {
        contractId,
        returnMeterHours: 101,
        returnFuelPercent: 100,
        damageNotes: '',
        approvalMethod: 'customer_phone_link',
        damageItems: [],
      },
      snapshot!
    );

    const latest = await getLatestCheckInForContract(tenantA, contractId);
    expect(latest?.revision_number).toBe(1);
  });
});
