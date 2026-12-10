
export type SpaceType =
  | 'OFFICE'
  | 'MEETING_ROOM'
  | 'COWORKING_AREA'
  | 'AUDITORIUM'
  | 'OTHER';

export type SpaceUnitStatus =
  | 'AVAILABLE'
  | 'MAINTENANCE'
  | 'INACTIVE';

export interface SpaceRequest {
  name: string;
  description: string | null;
  type: SpaceType;
  locationDescription: string | null;
}

export interface SpaceResponse {
  id: string;
  name: string;
  description: string | null;
  type: SpaceType;
  locationDescription: string | null;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface SpaceUnitRequest {
  name: string;
  description: string | null;
  capacity: number;
  hourlyPrice: number;
  dailyPrice: number;
}

export interface SpaceUnitResponse {
  id: string;
  spaceId: string;
  spaceName: string;
  name: string;
  description: string | null;
  capacity: number;
  hourlyPrice: number;
  dailyPrice: number;
  status: SpaceUnitStatus;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ResourceRequest {
  name: string;
  description: string | null;
}

export interface ResourceResponse {
  id: string;
  name: string;
  description: string | null;
  active: boolean;
  createdAt: string;
}

export interface SpaceResourceRequest {
  resourceId: string;
  quantity: number;
}
