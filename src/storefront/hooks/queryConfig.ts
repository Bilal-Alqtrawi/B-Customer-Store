import { QUERY_CACHE_TIME, QUERY_STALE_TIME } from "@/storefront/lib/constants";

export const defaultQueryOptions = {
  staleTime: QUERY_STALE_TIME,
  gcTime: QUERY_CACHE_TIME,
  refetchOnWindowFocus: false,
  retry: 1,
} as const;
