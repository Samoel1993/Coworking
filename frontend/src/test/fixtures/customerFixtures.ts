
import type {
  CustomerResponse,
} from '../../features/customer/types';

export const customerFixture: CustomerResponse = {
  id: '11111111-1111-4111-8111-111111111111',
  customerType: 'PF',
  fullName: 'Cliente de Teste',
  documentNumber: '00000000000',
  email: 'cliente@example.test',
  phone: null,
  active: true,
  notes: null,
  createdAt: '2026-01-01T12:00:00.000Z',
  updatedAt: '2026-01-01T12:00:00.000Z',
};

export const customersFixture: CustomerResponse[] = [
  customerFixture,
];
