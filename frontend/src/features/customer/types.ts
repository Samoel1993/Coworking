
export type CustomerType = 'PF' | 'PJ';

export interface CustomerRequest {
  customerType: CustomerType;
  fullName: string;
  documentNumber: string;
  email: string | null;
  phone: string | null;
  notes: string | null;
}

export interface CustomerResponse {
  id: string;
  customerType: CustomerType;
  fullName: string;
  documentNumber: string;
  email: string | null;
  phone: string | null;
  active: boolean;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CustomerAddressRequest {
  postalCode: string;
  street: string;
  number: string | null;
  complement: string | null;
  neighborhood: string | null;
  city: string;
  state: string;
  country: string | null;
  primary: boolean;
}

export interface CustomerAddressResponse {
  id: string;
  customerId: string;
  postalCode: string;
  street: string;
  number: string | null;
  complement: string | null;
  neighborhood: string | null;
  city: string;
  state: string;
  country: string | null;
  primary: boolean;
  createdAt: string;
}
