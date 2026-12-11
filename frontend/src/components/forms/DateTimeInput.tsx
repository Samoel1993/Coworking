
import { useEffect, useRef, useState } from 'react';

import DateInput from './DateInput';
import TimeInput from './TimeInput';

import {
  combineLocalDateTime,
  splitLocalDateTime,
} from '../../utils/dateTime';

interface DateTimeInputProps {
  id: string;
  value: string;
  onChange: (value: string) => void;
  onBlur?: () => void;
  min?: string;
  max?: string;
  disabled?: boolean;
  required?: boolean;
  className?: string;
}

const LABEL_CLASS = `
  mb-2 block text-xs font-medium text-slate-400
`;

export default function DateTimeInput({
  id,
  value,
  onChange,
  onBlur,
  min,
  max,
  disabled = false,
  required = false,
  className,
}: DateTimeInputProps) {
  const initialValue = splitLocalDateTime(value);

  const [date, setDate] = useState(
    initialValue.date,
  );

  const [time, setTime] = useState(
    initialValue.time,
  );

  const [touched, setTouched] = useState(false);

  const lastEmittedValue = useRef(value);

  useEffect(() => {
    if (value !== lastEmittedValue.current) {
      lastEmittedValue.current = value;

      const nextValue = splitLocalDateTime(value);

      setDate(nextValue.date);
      setTime(nextValue.time);
      setTouched(false);
    }
  }, [value]);

  const minimum = splitLocalDateTime(min || '');
  const maximum = splitLocalDateTime(max || '');

  const combinedValue = combineLocalDateTime(
    date,
    time,
  );

  const belowMinimum = Boolean(
    combinedValue &&
      min &&
      combinedValue < min,
  );

  const aboveMaximum = Boolean(
    combinedValue &&
      max &&
      combinedValue > max,
  );

  const errorMessage =
    touched && belowMinimum
      ? 'A data e o horário não podem ser anteriores ao limite mínimo.'
      : touched && aboveMaximum
        ? 'A data e o horário não podem ser posteriores ao limite máximo.'
        : '';

  function emitValue(
    nextDate: string,
    nextTime: string,
  ) {
    const nextValue = combineLocalDateTime(
      nextDate,
      nextTime,
    );

    lastEmittedValue.current = nextValue;

    onChange(nextValue);
  }

  function handleDateChange(nextDate: string) {
    setDate(nextDate);
    emitValue(nextDate, time);
  }

  function handleTimeChange(nextTime: string) {
    setTime(nextTime);
    emitValue(date, nextTime);
  }

  function handleBlur() {
    setTouched(true);
    onBlur?.();
  }

  return (
    <div
      id={`${id}-group`}
      role="group"
      aria-labelledby={`${id}-label`}
      className="space-y-2"
    >
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="min-w-0">
          <label
            htmlFor={id}
            className={LABEL_CLASS}
          >
            Data
          </label>

          <DateInput
            id={id}
            value={date}
            onChange={handleDateChange}
            onBlur={handleBlur}
            min={minimum.date || undefined}
            max={maximum.date || undefined}
            disabled={disabled}
            required={required}
            className={className}
          />
        </div>

        <div className="min-w-0">
          <label
            htmlFor={`${id}-time`}
            className={LABEL_CLASS}
          >
            Horário
          </label>

          <TimeInput
            id={`${id}-time`}
            value={time}
            onChange={handleTimeChange}
            onBlur={handleBlur}
            disabled={disabled}
            required={required}
            className={className}
          />
        </div>
      </div>

      {errorMessage && (
        <p
          role="alert"
          className="text-sm text-red-400"
        >
          {errorMessage}
        </p>
      )}
    </div>
  );
}
