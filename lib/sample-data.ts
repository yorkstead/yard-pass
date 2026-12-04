import { EquipmentAsset, RentalContract, ReturnCheckIn } from './types';

export const INITIAL_EQUIPMENT: EquipmentAsset[] = [
  {
    id: 'eq-bobcat-e35',
    name: 'Bobcat E35 Compact Excavator',
    model: 'E35 R2-Series',
    make: 'Bobcat',
    category: 'earthmoving',
    serialNumber: 'B35K98402',
    unitNumber: 'EXC-418',
    fuelTankCapacityGallons: 13.7,
    fuelType: 'diesel',
    fuelPricePerGallon: 7.50,
    hourRateOvertime: 65.00,
    standardDailyHours: 8,
    previewImage: '/images/mini_excavator_drop_1796336749654.jpg',
    yardLocation: 'Bay 3 - Wash Rack',
    currentMeterHours: 844.2,
  },
  {
    id: 'eq-cat-259d3',
    name: 'Caterpillar 259D3 Compact Track Loader',
    model: '259D3 High Flow',
    make: 'Caterpillar',
    category: 'earthmoving',
    serialNumber: 'CAT0259DV9281',
    unitNumber: 'CTL-2580',
    fuelTankCapacityGallons: 27.7,
    fuelType: 'diesel',
    fuelPricePerGallon: 7.50,
    hourRateOvertime: 55.00,
    standardDailyHours: 8,
    previewImage: '/images/skid_steer_loader_1796336749144.jpg',
    yardLocation: 'Aisle 2 - West Yard',
    currentMeterHours: 1420.5,
  },
  {
    id: 'eq-jlg-600aj',
    name: 'JLG 600AJ 60ft Articulated Boom Lift',
    model: '600AJ 4WD',
    make: 'JLG',
    category: 'aerial_lift',
    serialNumber: 'JLG600AJ118',
    unitNumber: 'LFT-600',
    fuelTankCapacityGallons: 30.0,
    fuelType: 'diesel',
    fuelPricePerGallon: 7.50,
    hourRateOvertime: 75.00,
    standardDailyHours: 8,
    previewImage: '/images/boom_lift_return_1796336750494.jpg',
    yardLocation: 'High Bay 1 - North Lot',
    currentMeterHours: 2190.0,
  },
  {
    id: 'eq-mikasa-compactor',
    name: 'Multiquip Mikasa Reversible Plate Compactor',
    model: 'MVH-308GH',
    make: 'Multiquip',
    category: 'compaction',
    serialNumber: 'MQ-MVH3089',
    unitNumber: 'CMP-104',
    fuelTankCapacityGallons: 1.3,
    fuelType: 'unleaded',
    fuelPricePerGallon: 5.50,
    hourRateOvertime: 25.00,
    standardDailyHours: 8,
    previewImage: '/images/hour_and_fuel_meter_1796336750247.jpg',
    yardLocation: 'Small Tool Cage - Shelf B',
    currentMeterHours: 312.0,
  },
];

export const INITIAL_CONTRACTS: RentalContract[] = [
  {
    id: 'rc-10482',
    contractNumber: 'YP-2026-10482',
    customerName: 'Dave Miller',
    company: 'Apex Excavation & Utilities LLC',
    phone: '720-555-0192',
    email: 'dave@apexexcavation.com',
    checkoutDate: '2026-03-28',
    dueDate: '2026-03-31',
    equipmentId: 'eq-bobcat-e35',
    outgoingMeterHours: 828.2,
    maxContractHours: 24.0, // 3 days @ 8 hrs/day
    outgoingFuelPercent: 100,
    outgoingNotes: 'Clean return requested. Bucket teeth inspected 100%. Tracks cleaned before dispatch.',
    status: 'at_gate_pending', // Dropping off right now!
    arrivedAt: '2026-03-28T21:42:00.000Z',
  },
  {
    id: 'rc-10479',
    contractNumber: 'YP-2026-10479',
    customerName: 'Sarah Jenkins',
    company: 'Front Range Paving & Concrete',
    phone: '303-555-8841',
    email: 'sjenkins@frontrangepaving.com',
    checkoutDate: '2026-03-25',
    dueDate: '2026-04-01',
    equipmentId: 'eq-cat-259d3',
    outgoingMeterHours: 1396.5,
    maxContractHours: 56.0,
    outgoingFuelPercent: 100,
    outgoingNotes: 'Includes smooth utility bucket + tooth bucket. 100-hour service completed prior to release.',
    status: 'out_in_field',
  },
  {
    id: 'rc-10468',
    contractNumber: 'YP-2026-10468',
    customerName: 'Carlos Ramirez',
    company: 'Mile High Commercial Framing',
    phone: '720-555-3490',
    email: 'carlos@milehighframing.com',
    checkoutDate: '2026-03-20',
    dueDate: '2026-03-31',
    equipmentId: 'eq-jlg-600aj',
    outgoingMeterHours: 2165.0,
    maxContractHours: 80.0,
    outgoingFuelPercent: 100,
    outgoingNotes: 'Annual safety cert current. Harness tie-off points inspected.',
    status: 'at_gate_pending',
    arrivedAt: '2026-03-31T18:10:00.000Z',
  },
  {
    id: 'rc-10450',
    contractNumber: 'YP-2026-10450',
    customerName: 'Tyler Vance',
    company: 'Peak Flatwork Specialists',
    phone: '303-555-2209',
    email: 'tvance@peakflatwork.com',
    checkoutDate: '2026-03-29',
    dueDate: '2026-03-30',
    returnDate: '2026-03-30T22:45:00.000Z',
    equipmentId: 'eq-mikasa-compactor',
    outgoingMeterHours: 304.0,
    maxContractHours: 8.0,
    outgoingFuelPercent: 100,
    outgoingNotes: 'Base plate polished and exciter oil checked.',
    status: 'signed_and_closed',
    checkInId: 'chk-sample-compactor',
  },
];

export const INITIAL_CHECKINS: ReturnCheckIn[] = [
  {
    id: 'chk-sample-compactor',
    contractId: 'rc-10450',
    equipmentId: 'eq-mikasa-compactor',
    timestamp: '2026-03-30T22:45:00.000Z',
    techName: 'Marcus Cole (Yard Lead)',
    returnMeterHours: 312.0,
    returnFuelPercent: 50,
    calculatedFuelDeficitGallons: 0.65,
    calculatedFuelCost: 3.58,
    calculatedHourOverage: 0,
    calculatedHourCost: 0,
    damageNotes: 'Standard dust wear. No structural cracks on exciter plate. Engine oil level normal.',
    damageAnnotations: [],
    damageTotalCost: 0,
    photos: [
      {
        viewAngle: 'front',
        label: 'Front Exciter Plate',
        url: '/images/hour_and_fuel_meter_1796336750247.jpg',
        timestamp: '2026-03-30T22:42:00.000Z',
        hasDamage: false,
      },
    ],
    customerSignature: 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="300" height="100"><path d="M 20 60 Q 50 10, 80 50 T 140 40 T 200 65 T 260 30" stroke="%231e293b" stroke-width="3" fill="none"/></svg>',
    signedAt: '2026-03-30T22:48:00.000Z',
    signedBy: 'Tyler Vance',
    approvalMethod: 'customer_phone_link',
    status: 'reconciled',
    accessToken: 'tok_compactor_closed_8819',
  },
];

// Calculation Helpers
export function calculateFuelDeficit(
  tankCapacityGallons: number,
  returnPercent: number,
  outgoingPercent = 100
): number {
  const checkoutLevel = Math.max(0, Math.min(100, outgoingPercent));
  const returnLevel = Math.max(0, Math.min(100, returnPercent));
  const fractionDeficit = Math.max(0, (checkoutLevel - returnLevel) / 100);
  return Number((tankCapacityGallons * fractionDeficit).toFixed(2));
}

export function calculateFuelCost(
  tankCapacityGallons: number,
  returnPercent: number,
  pricePerGallon: number,
  outgoingPercent = 100
): number {
  const gallons = calculateFuelDeficit(tankCapacityGallons, returnPercent, outgoingPercent);
  return Number((gallons * pricePerGallon).toFixed(2));
}

export function calculateHourOverage(outgoingMeter: number, returnMeter: number, maxContractHours: number): number {
  const hoursUsed = Math.max(0, returnMeter - outgoingMeter);
  return Number(Math.max(0, hoursUsed - maxContractHours).toFixed(1));
}

export function calculateHourCost(hourOverage: number, hourlyRate: number): number {
  return Number((hourOverage * hourlyRate).toFixed(2));
}
