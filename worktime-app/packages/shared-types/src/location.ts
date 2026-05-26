export interface Location {
  id: string;
  name: string;
  address: string | null;
  timezone: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CreateLocationDto {
  name: string;
  address?: string;
  timezone?: string;
}

export interface UpdateLocationDto {
  name?: string;
  address?: string;
  timezone?: string;
  isActive?: boolean;
}
