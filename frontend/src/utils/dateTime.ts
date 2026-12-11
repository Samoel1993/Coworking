
const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const BR_DATE_PATTERN = /^\d{2}\/\d{2}\/\d{4}$/;
const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;

function pad(value: number): string {
  return String(value).padStart(2, '0');
}

// Validação de datas no formato yyyy-MM-dd

export function isValidIsoDate(value: string): boolean {
  if (!ISO_DATE_PATTERN.test(value)) {
    return false;
  }

  const [year, month, day] = value.split('-').map(Number);

  if (
    year < 1 ||
    month < 1 ||
    month > 12 ||
    day < 1 ||
    day > 31
  ) {
    return false;
  }

  const date = new Date(0);

  date.setUTCFullYear(year, month - 1, day);
  date.setUTCHours(0, 0, 0, 0);

  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

// Validação de horários no formato HH:mm

export function isValidTime(value: string): boolean {
  return TIME_PATTERN.test(value);
}

// Conversão de yyyy-MM-dd para dd/MM/yyyy

export function isoDateToBr(value: string): string {
  if (!isValidIsoDate(value)) {
    return '';
  }

  const [year, month, day] = value.split('-');

  return `${day}/${month}/${year}`;
}

// Conversão de dd/MM/yyyy para yyyy-MM-dd

export function brDateToIso(value: string): string {
  if (!BR_DATE_PATTERN.test(value)) {
    return '';
  }

  const [day, month, year] = value.split('/');

  const isoDate = `${year}-${month}-${day}`;

  return isValidIsoDate(isoDate) ? isoDate : '';
}

// Máscara de data brasileira

export function maskBrDate(value: string): string {
  const digits = value.replace(/\D/g, '').slice(0, 8);

  if (digits.length <= 2) {
    return digits;
  }

  if (digits.length <= 4) {
    return `${digits.slice(0, 2)}/${digits.slice(2)}`;
  }

  return (
    `${digits.slice(0, 2)}/` +
    `${digits.slice(2, 4)}/` +
    digits.slice(4)
  );
}

// Máscara de horário de 24 horas

export function maskTime(value: string): string {
  const digits = value.replace(/\D/g, '').slice(0, 4);

  if (digits.length <= 2) {
    return digits;
  }

  return `${digits.slice(0, 2)}:${digits.slice(2)}`;
}

// Combinação de data e horário locais

export function combineLocalDateTime(
  date: string,
  time: string,
): string {
  if (!isValidIsoDate(date) || !isValidTime(time)) {
    return '';
  }

  return `${date}T${time}`;
}

// Separação de data e horário locais

export function splitLocalDateTime(value: string): {
  date: string;
  time: string;
} {
  const [date = '', time = ''] = value.split('T');

  const normalizedTime = time.slice(0, 5);

  return {
    date: isValidIsoDate(date) ? date : '',
    time: isValidTime(normalizedTime)
      ? normalizedTime
      : '',
  };
}

// Data atual no fuso horário local

export function getTodayIsoDate(): string {
  const now = new Date();

  return (
    `${String(now.getFullYear()).padStart(4, '0')}-` +
    `${pad(now.getMonth() + 1)}-` +
    pad(now.getDate())
  );
}

// Formatação brasileira de datas

export function formatDateBr(value: string): string {
  if (ISO_DATE_PATTERN.test(value)) {
    return isoDateToBr(value) || 'Data inválida';
  }

  const date = new Date(value);

  if (!Number.isFinite(date.getTime())) {
    return 'Data inválida';
  }

  return new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(date);
}

// Formatação de horário em 24 horas

export function formatTimeBr(value: string): string {
  if (isValidTime(value)) {
    return value;
  }

  const date = new Date(value);

  if (!Number.isFinite(date.getTime())) {
    return 'Horário inválido';
  }

  return new Intl.DateTimeFormat('pt-BR', {
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).format(date);
}

// Formatação brasileira de data e horário

export function formatDateTimeBr(value: string): string {
  const date = new Date(value);

  if (!Number.isFinite(date.getTime())) {
    return 'Data e horário inválidos';
  }

  return `${formatDateBr(value)} ${formatTimeBr(value)}`;
}
