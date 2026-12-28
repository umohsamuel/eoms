import axios from "axios";
import { SECOND } from "@/constants/time";
import { toApiError } from "./api-error";

/** The only place that uses axios directly. The services add one typed function per endpoint. */
export const http = axios.create({
  // Unlike the default (XMLHttpRequest), this can pick up answers that the page has preloaded.
  adapter: "fetch",
  timeout: 20 * SECOND,
});

http.interceptors.response.use(undefined, (cause) => Promise.reject(toApiError(cause)));
