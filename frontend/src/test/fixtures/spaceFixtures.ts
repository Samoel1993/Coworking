
import type {
  SpaceResponse,
  SpaceUnitResponse,
} from '../../features/space/types';

export const spaceFixture: SpaceResponse = {
  id: '22222222-2222-4222-8222-222222222222',
  name: 'Espaço de Teste',
  description: 'Espaço fictício para testes automatizados.',
  type: 'MEETING_ROOM',
  locationDescription: 'Primeiro andar',
  active: true,
  createdAt: '2026-01-01T12:00:00.000Z',
  updatedAt: '2026-01-01T12:00:00.000Z',
};

export const spaceUnitFixture: SpaceUnitResponse = {
  id: '33333333-3333-4333-8333-333333333333',
  spaceId: spaceFixture.id,
  spaceName: spaceFixture.name,
  name: 'Sala de Teste 01',
  description: 'Unidade fictícia para testes de reservas.',
  capacity: 6,
  hourlyPrice: 100,
  dailyPrice: 500,
  status: 'AVAILABLE',
  active: true,
  createdAt: '2026-01-01T12:00:00.000Z',
  updatedAt: '2026-01-01T12:00:00.000Z',
};

export const spacesFixture: SpaceResponse[] = [
  spaceFixture,
];

export const spaceUnitsFixture: SpaceUnitResponse[] = [
  spaceUnitFixture,
];
