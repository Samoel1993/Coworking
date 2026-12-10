import {
  Clock,
  CheckCircle,
  CheckCheck,
  XCircle,
} from 'lucide-react';

import type { ReservationStatus } from '../types';

import {
  RESERVATION_STATUS_LABELS,
} from '../utils/reservationUtils';

interface ReservationStatusBadgeProps {
  status: ReservationStatus;
}

const STATUS_CONFIG = {
  PENDING: {
    icon: Clock,
    className:
      'border-amber-500/20 bg-amber-500/10 text-amber-400',
  },

  CONFIRMED: {
    icon: CheckCircle,
    className:
      'border-cyan-500/20 bg-cyan-500/10 text-cyan-400',
  },

  COMPLETED: {
    icon: CheckCheck,
    className:
      'border-emerald-500/20 bg-emerald-500/10 text-emerald-400',
  },

  CANCELLED: {
    icon: XCircle,
    className:
      'border-red-500/20 bg-red-500/10 text-red-400',
  },
};

export default function ReservationStatusBadge({
  status,
}: ReservationStatusBadgeProps) {
  const config = STATUS_CONFIG[status];

  const Icon = config.icon;

  return (
    <span
      className={`
        inline-flex items-center gap-1.5
        whitespace-nowrap rounded-full border
        px-2.5 py-1 text-xs font-medium
        ${config.className}
      `}
    >
      <Icon size={14} aria-hidden="true" />

      {RESERVATION_STATUS_LABELS[status]}
    </span>
  );
}