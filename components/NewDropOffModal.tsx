'use client';

import { useState } from 'react';
import { EquipmentView } from '@/lib/domain/types';
import { X, Truck, PlusCircle } from 'lucide-react';

interface NewDropOffModalProps {
  equipmentList: EquipmentView[];
  onCreated: (contractId: string) => void;
  onClose: () => void;
}

export function NewDropOffModal({ equipmentList, onCreated, onClose }: NewDropOffModalProps) {
  const [selectedEquipmentId, setSelectedEquipmentId] = useState(equipmentList[0]?.id ?? '');
  const [company, setCompany] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [outgoingHours, setOutgoingHours] = useState('');
  const [maxHours, setMaxHours] = useState('8');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const selectedEquipment = equipmentList.find((equipment) => equipment.id === selectedEquipmentId);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!selectedEquipment) return;

    setBusy(true);
    setError(null);

    try {
      const contractNumber = `YP-${new Date().getFullYear()}-${Math.floor(10000 + Math.random() * 89999)}`;
      const response = await fetch('/api/contracts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contractNumber,
          customerName,
          company,
          phone,
          email,
          equipmentId: selectedEquipment.id,
          checkoutDate: new Date().toISOString().slice(0, 10),
          dueDate: new Date(Date.now() + 4 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
          outgoingMeterHours: Number(outgoingHours),
          maxContractHours: Number(maxHours),
          outgoingFuelPercent: 100,
          outgoingNotes: 'Gate drop-off.',
        }),
      });

      const body = await response.json();
      if (!response.ok) {
        setError(body.error ?? 'Could not queue the machine.');
        setBusy(false);
        return;
      }

      onCreated(body.id);
    } catch {
      setError('Could not queue the machine. Check your connection and try again.');
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-150">
      <div className="w-full max-w-lg rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-2xl space-y-5">
        <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4">
          <div className="flex items-center gap-2.5">
            <span className="p-2 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400">
              <Truck className="size-5" />
            </span>
            <div>
              <h3 className="font-bold text-slate-900 dark:text-slate-100 text-base">
                Check In Arriving Machine
              </h3>
              <p className="text-xs text-slate-500">Record a drop-off at gate receiving</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-md text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
          >
            <X className="size-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Select Machine from Fleet
            </label>
            <select
              value={selectedEquipmentId}
              onChange={(event) => setSelectedEquipmentId(event.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-amber-500"
            >
              {equipmentList.map((equipment) => (
                <option key={equipment.id} value={equipment.id}>
                  {equipment.unitNumber} — {equipment.name} (Tank: {equipment.fuelTankCapacityGallons} Gal{' '}
                  {equipment.fuelType.toUpperCase()})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Contractor Company Name
              </label>
              <input
                type="text"
                required
                value={company}
                onChange={(event) => setCompany(event.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-900 dark:text-slate-100"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Driver / Job Lead Name
              </label>
              <input
                type="text"
                required
                value={customerName}
                onChange={(event) => setCustomerName(event.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-900 dark:text-slate-100"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Mobile Phone
              </label>
              <input
                type="tel"
                required
                value={phone}
                onChange={(event) => setPhone(event.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-900 dark:text-slate-100"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Email for Closeout Packet
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-900 dark:text-slate-100"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 pt-1">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Checkout Meter Reading (hrs)
              </label>
              <input
                type="number"
                step="0.1"
                required
                value={outgoingHours}
                onChange={(event) => setOutgoingHours(event.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-mono text-slate-900 dark:text-slate-100"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Contract Allowed Hours
              </label>
              <input
                type="number"
                step="1"
                required
                value={maxHours}
                onChange={(event) => setMaxHours(event.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-mono text-slate-900 dark:text-slate-100"
              />
            </div>
          </div>

          {error && (
            <p className="text-xs text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 rounded-xl px-3 py-2">
              {error}
            </p>
          )}

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs text-slate-600 dark:text-slate-300 hover:bg-slate-100"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={busy}
              className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-slate-900 dark:bg-amber-500 text-white dark:text-slate-950 font-bold text-xs hover:bg-slate-800 dark:hover:bg-amber-400 transition-colors disabled:opacity-50"
            >
              <PlusCircle className="size-3.5" />
              {busy ? 'Queueing...' : 'Queue Machine at Gate'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
