'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ContractView, EquipmentView } from '@/lib/domain/types';
import { CounterDispatchBoard } from './CounterDispatchBoard';
import { NewDropOffModal } from './NewDropOffModal';

export function DispatchBoardClient({
  contracts,
  equipmentList,
  gateLabel,
  timeZone,
}: {
  contracts: ContractView[];
  equipmentList: EquipmentView[];
  gateLabel: string;
  timeZone?: string;
}) {
  const router = useRouter();
  const [isDropOffOpen, setIsDropOffOpen] = useState(false);

  return (
    <>
      <CounterDispatchBoard
        contracts={contracts}
        equipmentList={equipmentList}
        gateLabel={gateLabel}
        timeZone={timeZone}
        onNewDropOff={() => setIsDropOffOpen(true)}
      />

      {isDropOffOpen && (
        <NewDropOffModal
          equipmentList={equipmentList}
          onCreated={() => {
            setIsDropOffOpen(false);
            router.refresh();
          }}
          onClose={() => setIsDropOffOpen(false)}
        />
      )}
    </>
  );
}
