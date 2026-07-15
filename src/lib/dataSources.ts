import { getApiClient } from "./httpClient";
import type {
  LeaveCalendarResponse,
  QmetryByUsersResponse,
  TeamActivityResponse,
  UsersResponse,
  VendorDevelopersResponse,
  VendorQaResponse
} from "./types";

interface WindowParams {
  start: string;
  end: string;
}

interface VendorParams extends WindowParams {
  projectKey: string; // comma-separated
  sprintId: string; // comma-separated
}

export async function fetchUsers(): Promise<UsersResponse> {
  const { data } = await getApiClient().get<UsersResponse>("/api/data/users");
  return data;
}

export async function fetchTeamActivity(params: WindowParams): Promise<TeamActivityResponse> {
  const { data } = await getApiClient().get<TeamActivityResponse>("/api/data/team-activity", {
    params: {
      start: params.start,
      end: params.end,
      includeOffGitlab: 1,
      vendorScope: 1,
      all: 1
    }
  });
  return data;
}

export async function fetchVendorDevelopers(params: VendorParams): Promise<VendorDevelopersResponse> {
  const { data } = await getApiClient().get<VendorDevelopersResponse>("/api/data/vendor-developers", {
    params
  });
  return data;
}

export async function fetchVendorQa(params: VendorParams): Promise<VendorQaResponse> {
  const { data } = await getApiClient().get<VendorQaResponse>("/api/data/vendor-qa", {
    params
  });
  return data;
}

export async function fetchLeaveCalendar(params: WindowParams): Promise<LeaveCalendarResponse> {
  const { data } = await getApiClient().get<LeaveCalendarResponse>("/api/data/leave-calendar", {
    params
  });
  return data;
}

export async function fetchQmetryByUsers(
  emails: string[],
  params: WindowParams
): Promise<QmetryByUsersResponse> {
  const { data } = await getApiClient().post<QmetryByUsersResponse>(
    "/api/qmetry/cache/by-users",
    { emails, start: params.start, end: params.end },
    { headers: { "Content-Type": "application/json" } }
  );
  return data;
}
