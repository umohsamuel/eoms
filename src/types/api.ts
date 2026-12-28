import type { RequestStatus } from "./requests";

export type ApiData<T> = { data: T };

export type PageMeta = {
  page: number;
  pageSize: number;
  totalItems: number;
  totalPages: number;
};

export type Page<T> = { data: T[]; meta: PageMeta };

export type ApiErrorBody = {
  error: { code: string; message: string; currentStatus?: RequestStatus };
};
