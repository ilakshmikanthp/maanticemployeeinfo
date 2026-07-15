import https from "node:https";
import axios, { type AxiosInstance } from "axios";

// Centralized server-side HTTP client for the analytics API.
// The analytics server uses a self-signed TLS cert; ALLOW_INSECURE_TLS controls trust.

const baseURL = process.env.REPORT_API_BASE ?? "https://10.107.102.170:3000";
const allowInsecure = process.env.ALLOW_INSECURE_TLS === "1";

let client: AxiosInstance | null = null;

export function getApiClient(): AxiosInstance {
  if (client) {
    return client;
  }

  client = axios.create({
    baseURL,
    timeout: 120_000,
    httpsAgent: new https.Agent({ rejectUnauthorized: !allowInsecure }),
    headers: { Accept: "application/json" }
  });

  return client;
}

export function getBaseUrl(): string {
  return baseURL;
}
