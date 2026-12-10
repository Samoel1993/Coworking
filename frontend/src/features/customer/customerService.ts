
import { api } from '../../services/api';

import type {
  CustomerRequest,
  CustomerResponse,
  CustomerAddressRequest,
  CustomerAddressResponse,
} from './types';

export const customerService = {
  // Clientes

  async findAll(): Promise<CustomerResponse[]> {
    const response = await api.get<CustomerResponse[]>('/customers');
    return response.data;
  },

  async findById(id: string): Promise<CustomerResponse> {
    const response = await api.get<CustomerResponse>(`/customers/${id}`);
    return response.data;
  },

  async create(data: CustomerRequest): Promise<CustomerResponse> {
    const response = await api.post<CustomerResponse>('/customers', data);
    return response.data;
  },

  async update(
    id: string,
    data: CustomerRequest,
  ): Promise<CustomerResponse> {
    const response = await api.put<CustomerResponse>(
      `/customers/${id}`,
      data,
    );
    return response.data;
  },

  async updateStatus(
    id: string,
    active: boolean,
  ): Promise<CustomerResponse> {
    const response = await api.patch<CustomerResponse>(
      `/customers/${id}/status`,
      null,
      { params: { active } },
    );
    return response.data;
  },

  // Endereços

  async findAddresses(
    customerId: string,
  ): Promise<CustomerAddressResponse[]> {
    const response = await api.get<CustomerAddressResponse[]>(
      `/customers/${customerId}/addresses`,
    );
    return response.data;
  },

  async findAddressById(
    customerId: string,
    addressId: string,
  ): Promise<CustomerAddressResponse> {
    const response = await api.get<CustomerAddressResponse>(
      `/customers/${customerId}/addresses/${addressId}`,
    );
    return response.data;
  },

  async createAddress(
    customerId: string,
    data: CustomerAddressRequest,
  ): Promise<CustomerAddressResponse> {
    const response = await api.post<CustomerAddressResponse>(
      `/customers/${customerId}/addresses`,
      data,
    );
    return response.data;
  },

  async updateAddress(
    customerId: string,
    addressId: string,
    data: CustomerAddressRequest,
  ): Promise<CustomerAddressResponse> {
    const response = await api.put<CustomerAddressResponse>(
      `/customers/${customerId}/addresses/${addressId}`,
      data,
    );
    return response.data;
  },
};
