import { z } from 'zod';

function isValidDateTime(value: string): boolean {
  return Number.isFinite(new Date(value).getTime());
}

export const reservationSchema = z
  .object({
    customerId: z
      .string()
      .uuid('Selecione um cliente válido.'),

    spaceId: z
      .string()
      .uuid('Selecione um espaço válido.'),

    spaceUnitId: z
      .string()
      .uuid('Selecione uma unidade válida.'),

    startAt: z
      .string()
      .min(1, 'Informe a data e o horário inicial.')
      .refine(
        isValidDateTime,
        'Informe uma data inicial válida.',
      ),

    endAt: z
      .string()
      .min(1, 'Informe a data e o horário final.')
      .refine(
        isValidDateTime,
        'Informe uma data final válida.',
      ),

    pricingType: z.enum(
      ['HOURLY', 'DAILY'],
      {
        errorMap: () => ({
          message: 'Selecione o tipo de cobrança.',
        }),
      },
    ),

    notes: z
      .string()
      .max(
        2000,
        'As observações devem ter no máximo 2000 caracteres.',
      ),
  })
  .superRefine((data, context) => {
    const start = new Date(data.startAt).getTime();
    const end = new Date(data.endAt).getTime();

    if (
      Number.isFinite(start) &&
      start < Date.now()
    ) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['startAt'],
        message:
          'A data inicial não pode estar no passado.',
      });
    }

    if (
      Number.isFinite(start) &&
      Number.isFinite(end) &&
      end <= start
    ) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['endAt'],
        message:
          'A data final deve ser posterior à data inicial.',
      });
    }
  });

export type ReservationFormData = z.infer<
  typeof reservationSchema
>;

export const DEFAULT_RESERVATION_FORM_VALUES:
  ReservationFormData = {
    customerId: '',
    spaceId: '',
    spaceUnitId: '',
    startAt: '',
    endAt: '',
    pricingType: 'HOURLY',
    notes: '',
  };