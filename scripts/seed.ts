import 'server-only';

import { queryOne } from '@/lib/db/client';
import { createStaffUser } from '@/lib/db/repo/tenants';
import { createEquipment } from '@/lib/db/repo/equipment';
import { createContract } from '@/lib/db/repo/contracts';

/**
 * Local and demo seed data.
 *
 * Everything here is synthetic: no real names, phone numbers, emails or
 * photos. Photos are never seeded, because a return needs photos taken for
 * that return.
 */

const TENANT = {
  slug: 'front-range',
  name: 'Front Range Equipment Rentals',
  companyName: 'Front Range Equipment Rentals',
  address: '12840 W Colfax Ave, Lakewood, CO',
  gateLabel: 'Yard Gate 1',
  timeZone: 'America/Denver',
};

async function seed(): Promise<void> {
  const existing = await queryOne<{ id: string }>('SELECT id FROM tenants WHERE slug = $1', [
    TENANT.slug,
  ]);

  let tenantId = existing?.id;

  if (!tenantId) {
    const row = await queryOne<{ id: string }>(
      `INSERT INTO tenants (slug, name, company_name, address, gate_label, time_zone, disclaimer_text)
       VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING id`,
      [
        TENANT.slug,
        TENANT.name,
        TENANT.companyName,
        TENANT.address,
        TENANT.gateLabel,
        TENANT.timeZone,
        'Sample data. The charge lines below are illustrative and are recalculated by the server.',
      ]
    );
    tenantId = row?.id ?? '';
    console.log(`Created tenant ${TENANT.slug}`);
  } else {
    console.log(`Tenant ${TENANT.slug} already exists`);
  }

  const owner = await queryOne<{ id: string }>(
    'SELECT id FROM users WHERE tenant_id = $1 AND lower(email) = lower($2)',
    [tenantId, 'yard.lead@example.com']
  );

  let ownerId = owner?.id;
  if (!ownerId) {
    ownerId = await createStaffUser({
      tenantId,
      email: 'yard.lead@example.com',
      displayName: 'Sample Yard Lead',
      password: process.env.SEED_STAFF_PASSWORD ?? 'yardpass-local-demo',
      role: 'owner',
    });
    console.log('Created staff user yard.lead@example.com');
  }

  const attendant = await queryOne<{ id: string }>(
    'SELECT id FROM users WHERE tenant_id = $1 AND lower(email) = lower($2)',
    [tenantId, 'gate.attendant@example.com']
  );

  let attendantId = attendant?.id;
  if (!attendantId) {
    attendantId = await createStaffUser({
      tenantId,
      email: 'gate.attendant@example.com',
      displayName: 'Sample Gate Attendant',
      password: process.env.SEED_STAFF_PASSWORD ?? 'yardpass-local-demo',
      role: 'attendant',
    });
    console.log('Created staff user gate.attendant@example.com');
  }

  const machines = [
    {
      unitNumber: 'EXC-418',
      name: 'Bobcat E35 Compact Excavator',
      make: 'Bobcat',
      model: 'E35 R2-Series',
      serialNumber: 'SAMPLE-EXC-418',
      fuelType: 'diesel' as const,
      fuelTankCapacityGallons: 13.7,
      fuelPriceCentsPerGallon: 750,
      hourRateCentsPerHour: 6500,
      standardDailyHours: 8,
      previewImagePath: '/images/mini_excavator_drop_1796336749654.jpg',
      yardLocation: 'Bay 3 - Wash Rack',
    },
    {
      unitNumber: 'CTL-2580',
      name: 'Caterpillar 259D3 Compact Track Loader',
      make: 'Caterpillar',
      model: '259D3 High Flow',
      serialNumber: 'SAMPLE-CTL-2580',
      fuelType: 'diesel' as const,
      fuelTankCapacityGallons: 27.7,
      fuelPriceCentsPerGallon: 750,
      hourRateCentsPerHour: 5500,
      standardDailyHours: 8,
      previewImagePath: '/images/skid_steer_loader_1796336749144.jpg',
      yardLocation: 'Aisle 2 - West Yard',
    },
    {
      unitNumber: 'LFT-600',
      name: 'JLG 600AJ 60ft Articulated Boom Lift',
      make: 'JLG',
      model: '600AJ 4WD',
      serialNumber: 'SAMPLE-LFT-600',
      fuelType: 'diesel' as const,
      fuelTankCapacityGallons: 30,
      fuelPriceCentsPerGallon: 750,
      hourRateCentsPerHour: 7500,
      standardDailyHours: 8,
      previewImagePath: '/images/boom_lift_return_1796336750494.jpg',
      yardLocation: 'High Bay 1 - North Lot',
    },
    {
      unitNumber: 'CMP-104',
      name: 'Multiquip Mikasa Reversible Plate Compactor',
      make: 'Multiquip',
      model: 'MVH-308GH',
      serialNumber: 'SAMPLE-CMP-104',
      fuelType: 'unleaded' as const,
      fuelTankCapacityGallons: 1.3,
      fuelPriceCentsPerGallon: 550,
      hourRateCentsPerHour: 2500,
      standardDailyHours: 8,
      previewImagePath: '/images/hour_and_fuel_meter_1796336750247.jpg',
      yardLocation: 'Small Tool Cage - Shelf B',
    },
  ];

  const equipmentIds = new Map<string, string>();
  for (const machine of machines) {
    const existingMachine = await queryOne<{ id: string }>(
      'SELECT id FROM equipment WHERE tenant_id = $1 AND unit_number = $2',
      [tenantId, machine.unitNumber]
    );
    if (existingMachine) {
      equipmentIds.set(machine.unitNumber, existingMachine.id);
      continue;
    }
    const id = await createEquipment(tenantId, machine);
    equipmentIds.set(machine.unitNumber, id);
    console.log(`Created machine ${machine.unitNumber}`);
  }

  const contracts = [
    {
      contractNumber: 'YP-2026-10482',
      customerName: 'Sample Contractor A',
      company: 'Sample Civil Works LLC',
      phone: '555-0100',
      email: 'contractor-a@example.com',
      equipmentUnit: 'EXC-418',
      status: 'at_gate_pending' as const,
      checkoutDate: '2026-03-28',
      dueDate: '2026-03-31',
      outgoingMeterHours: 828.2,
      maxContractHours: 24,
      outgoingFuelPercent: 100,
      outgoingNotes: 'Sample rental. Bucket teeth inspected at dispatch.',
    },
    {
      contractNumber: 'YP-2026-10479',
      customerName: 'Sample Contractor B',
      company: 'Sample Paving & Concrete',
      phone: '555-0101',
      email: 'contractor-b@example.com',
      equipmentUnit: 'CTL-2580',
      status: 'out_in_field' as const,
      checkoutDate: '2026-03-25',
      dueDate: '2026-04-01',
      outgoingMeterHours: 1396.5,
      maxContractHours: 56,
      outgoingFuelPercent: 100,
      outgoingNotes: 'Sample rental. 100-hour service completed prior to release.',
    },
    {
      contractNumber: 'YP-2026-10468',
      customerName: 'Sample Contractor C',
      company: 'Sample Framing Co',
      phone: '555-0102',
      email: 'contractor-c@example.com',
      equipmentUnit: 'LFT-600',
      status: 'at_gate_pending' as const,
      checkoutDate: '2026-03-20',
      dueDate: '2026-03-31',
      outgoingMeterHours: 2165,
      maxContractHours: 80,
      outgoingFuelPercent: 100,
      outgoingNotes: 'Sample rental. Annual safety certificate current.',
    },
    {
      contractNumber: 'YP-2026-10450',
      customerName: 'Sample Contractor D',
      company: 'Sample Flatwork Specialists',
      phone: '555-0103',
      email: 'contractor-d@example.com',
      equipmentUnit: 'CMP-104',
      status: 'at_gate_pending' as const,
      checkoutDate: '2026-03-29',
      dueDate: '2026-03-30',
      outgoingMeterHours: 304,
      maxContractHours: 8,
      outgoingFuelPercent: 100,
      outgoingNotes: 'Sample rental. Base plate polished at dispatch.',
    },
  ];

  for (const contract of contracts) {
    const existingContract = await queryOne<{ id: string }>(
      'SELECT id FROM contracts WHERE tenant_id = $1 AND contract_number = $2',
      [tenantId, contract.contractNumber]
    );
    if (existingContract) continue;

    await createContract(tenantId, attendantId, {
      contractNumber: contract.contractNumber,
      customerName: contract.customerName,
      company: contract.company,
      phone: contract.phone,
      email: contract.email,
      equipmentId: equipmentIds.get(contract.equipmentUnit) ?? '',
      checkoutDate: contract.checkoutDate,
      dueDate: contract.dueDate,
      outgoingMeterHours: contract.outgoingMeterHours,
      maxContractHours: contract.maxContractHours,
      outgoingFuelPercent: contract.outgoingFuelPercent,
      outgoingNotes: contract.outgoingNotes,
      status: contract.status,
    });
    console.log(`Created contract ${contract.contractNumber}`);
  }
}

seed()
  .then(() => {
    console.log('Seed complete.');
    process.exit(0);
  })
  .catch((error) => {
    console.error('Seed failed:', error);
    process.exit(1);
  });
