'use client';

import React, { useState } from 'react';
import { EquipmentAsset, RentalContract } from '@/lib/types';
import { X, Truck, PlusCircle, User, Phone, Building } from 'lucide-react';

interface NewDropOffModalProps {
  equipmentList: EquipmentAsset[];
  onAddContract: (contract: RentalContract) => void;
  onClose: () => void;
}

export function NewDropOffModal({ equipmentList, onAddContract, onClose }: NewDropOffModalProps) {
  const [selectedEquipmentId, setSelectedEquipmentId] = useState(equipmentList[0]?.id || '');
  const [company, setCompany] = useState('Frontier Civil Grading');
  const [customerName, setCustomerName] = useState('Bill Rawlings');
  const [phone, setPhone] = useState('720-555-8321');
  const [email, setEmail] = useState('bill@frontiercivil.com');
  const [outgoingHours, setOutgoingHours] = useState('412.0');
  const [maxHours, setMaxHours] = useState('16.0');

  const selectedEquipment = equipmentList.find((e) => e.id === selectedEquipmentId);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedEquipment) return;

    const newContract: RentalContract = {
      id: `rc-${Date.now()}`,
      contractNumber: `YP-2026-${Math.floor(10000 + Math.random() * 90000)}`,
      customerName,
      company,
      phone,
      email,
      checkoutDate: new Date().toISOString().slice(0, 10),
      dueDate: new Date().toISOString().slice(0, 10),
      equipmentId: selectedEquipment.id,
      outgoingMeterHours: parseFloat(outgoingHours) || selectedEquipment.currentMeterHours,
      maxContractHours: parseFloat(maxHours) || 8.0,
      outgoingFuelPercent: 100,
      outgoingNotes: 'Standard 4-day utility rental check-in.',
      status: 'at_gate_pending',
      arrivedAt: new Date().toISOString(),
    };

    onAddContract(newContract);
    onClose();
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
              <h3 className="font-bold text-slate-900 dark:text-slate-100 text-base">Check In Arriving Machine</h3>
              <p className="text-xs text-slate-500">Record a drop-off at gate receiving</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-md text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
          >
            <X className="size-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Equipment selector */}
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Select Machine from Fleet
            </label>
            <select
              value={selectedEquipmentId}
              onChange={(e) => setSelectedEquipmentId(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-amber-500"
            >
              {equipmentList.map((eq) => (
                <option key={eq.id} value={eq.id}>
                  {eq.unitNumber} — {eq.name} (Tank: {eq.fuelTankCapacityGallons} Gal {eq.fuelType.toUpperCase()})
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
                onChange={(e) => setCompany(e.target.value)}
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
                onChange={(e) => setCustomerName(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-900 dark:text-slate-100"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Mobile Phone (for SMS Sign-Off Link)
              </label>
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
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
                onChange={(e) => setEmail(e.target.value)}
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
                onChange={(e) => setOutgoingHours(e.target.value)}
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
                onChange={(e) => setMaxHours(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-mono text-slate-900 dark:text-slate-100"
              />
            </div>
          </div>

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
              className="px-5 py-2 rounded-xl bg-slate-900 dark:bg-amber-500 text-white dark:text-slate-950 font-bold text-xs hover:bg-slate-800 dark:hover:bg-amber-400 transition-colors"
            >
              Queue Machine at Gate
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
