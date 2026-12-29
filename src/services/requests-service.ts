import { API_ROUTES } from "@/constants/api";
import type { ApiData, Page } from "@/types/api";
import type {
  BoardItem,
  RequestListQuery,
  RequestSummary,
  ServiceRequest,
} from "@/types/requests";
import { http } from "./http";

export const requestsService = {
  async list(query: RequestListQuery, signal?: AbortSignal): Promise<Page<ServiceRequest>> {
    const { data } = await http.get<Page<ServiceRequest>>(API_ROUTES.requestList(query), { signal });
    return data;
  },

  async summary(signal?: AbortSignal): Promise<RequestSummary> {
    const { data } = await http.get<ApiData<RequestSummary>>(API_ROUTES.requestSummary, { signal });
    return data.data;
  },

  /** Every request that matches the filters, as the text of a CSV file. */
  async exportCsv(query: RequestListQuery): Promise<string> {
    const { data } = await http.get<string>(API_ROUTES.requestExport(query));
    return data;
  },

  /** Every request in brief, for the charts. */
  async board(signal?: AbortSignal): Promise<BoardItem[]> {
    const { data } = await http.get<ApiData<BoardItem[]>>(API_ROUTES.requestBoard, { signal });
    return data.data;
  },

  async get(id: string, signal?: AbortSignal): Promise<ServiceRequest> {
    const { data } = await http.get<ApiData<ServiceRequest>>(API_ROUTES.request(id), { signal });
    return data.data;
  },

  async cancel(id: string): Promise<ServiceRequest> {
    const { data } = await http.post<ApiData<ServiceRequest>>(API_ROUTES.cancelRequest(id));
    return data.data;
  },
};
