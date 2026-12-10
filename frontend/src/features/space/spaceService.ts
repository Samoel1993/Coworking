
import { api } from '../../services/api';
import type {
  SpaceRequest,
  SpaceResponse,
  SpaceUnitRequest,
  SpaceUnitResponse,
  SpaceUnitStatus,
  ResourceRequest,
  ResourceResponse,
  SpaceResourceRequest,
} from './types';

export const spaceService = {
  // Espaços
  async findAll(activeOnly = false): Promise<SpaceResponse[]> {
    const response = await api.get<SpaceResponse[]>('/spaces', {
      params: { activeOnly },
    });

    return response.data;
  },

  async findById(id: string): Promise<SpaceResponse> {
    const response = await api.get<SpaceResponse>(`/spaces/${id}`);
    return response.data;
  },

  async create(data: SpaceRequest): Promise<SpaceResponse> {
    const response = await api.post<SpaceResponse>('/spaces', data);
    return response.data;
  },

  async update(id: string, data: SpaceRequest): Promise<SpaceResponse> {
    const response = await api.put<SpaceResponse>(`/spaces/${id}`, data);
    return response.data;
  },

  async updateStatus(id: string, active: boolean): Promise<SpaceResponse> {
    const response = await api.patch<SpaceResponse>(
      `/spaces/${id}/status`,
      { active },
    );

    return response.data;
  },

  // Unidades
  async findUnits(
    spaceId: string,
    activeOnly = false,
  ): Promise<SpaceUnitResponse[]> {
    const response = await api.get<SpaceUnitResponse[]>(
      `/spaces/${spaceId}/units`,
      { params: { activeOnly } },
    );

    return response.data;
  },

  async findUnitById(id: string): Promise<SpaceUnitResponse> {
    const response = await api.get<SpaceUnitResponse>(`/space-units/${id}`);
    return response.data;
  },

  async createUnit(
    spaceId: string,
    data: SpaceUnitRequest,
  ): Promise<SpaceUnitResponse> {
    const response = await api.post<SpaceUnitResponse>(
      `/spaces/${spaceId}/units`,
      data,
    );

    return response.data;
  },

  async updateUnit(
    id: string,
    data: SpaceUnitRequest,
  ): Promise<SpaceUnitResponse> {
    const response = await api.put<SpaceUnitResponse>(
      `/space-units/${id}`,
      data,
    );

    return response.data;
  },

  async updateUnitStatus(
    id: string,
    status: SpaceUnitStatus,
  ): Promise<SpaceUnitResponse> {
    const response = await api.patch<SpaceUnitResponse>(
      `/space-units/${id}/status`,
      { status },
    );

    return response.data;
  },

  async updateUnitActive(
    id: string,
    active: boolean,
  ): Promise<SpaceUnitResponse> {
    const response = await api.patch<SpaceUnitResponse>(
      `/space-units/${id}/active`,
      { active },
    );

    return response.data;
  },

  // Recursos
  async findResources(activeOnly = false): Promise<ResourceResponse[]> {
    const response = await api.get<ResourceResponse[]>('/resources', {
      params: { activeOnly },
    });

    return response.data;
  },

  async findResourceById(id: string): Promise<ResourceResponse> {
    const response = await api.get<ResourceResponse>(`/resources/${id}`);
    return response.data;
  },

  async createResource(data: ResourceRequest): Promise<ResourceResponse> {
    const response = await api.post<ResourceResponse>('/resources', data);
    return response.data;
  },

  async updateResource(
    id: string,
    data: ResourceRequest,
  ): Promise<ResourceResponse> {
    const response = await api.put<ResourceResponse>(`/resources/${id}`, data);
    return response.data;
  },

  async updateResourceStatus(
    id: string,
    active: boolean,
  ): Promise<ResourceResponse> {
    const response = await api.patch<ResourceResponse>(
      `/resources/${id}/status`,
      { active },
    );

    return response.data;
  },

  // Recursos vinculados a um espaço
async findSpaceResources(spaceId: string): Promise<
  { resourceId: string; resourceName: string; quantity: number }[]
> {
  const response = await api.get<
    { resourceId: string; resourceName: string; quantity: number }[]
  >(`/spaces/${spaceId}/resources`);

  return response.data;
},

  async addOrUpdateSpaceResource(
    spaceId: string,
    data: SpaceResourceRequest,
  ): Promise<void> {
    await api.put(
      `/spaces/${spaceId}/resources`,
      data,
    );
  },
};
