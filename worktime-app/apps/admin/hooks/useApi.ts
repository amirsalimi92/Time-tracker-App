'use client';
import { useMemo } from 'react';
import { createApiClient } from '@worktime/api-client';
import { useAuth } from '../context/AuthContext';

export function useApi() {
  const { accessToken } = useAuth();
  return useMemo(() => {
    const client = createApiClient();
    client.setAccessToken(accessToken);
    return client;
  }, [accessToken]);
}
