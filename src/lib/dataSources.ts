import { getApiClient } from "./httpClient";
import type {
  LeaveCalendarResponse,
  QmetryActivityByDateResponse,
  SprintsListResponse,
  TeamActivityResponse,
  UserCommitsByDateResponse,
  UserJiraUpdatesByDateResponse,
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

export async function fetchSprints(): Promise<SprintsListResponse> {
  const pageSize = 100;
  const all: SprintsListResponse["sprints"] = [];
  let total = 0;
  let offset = 0;

  // The API caps each page at 100 regardless of `limit`, so page through until complete.
  for (let page = 0; page < 50; page += 1) {
    const { data } = await getApiClient().get<SprintsListResponse>("/api/data/sprints", {
      params: { limit: pageSize, offset, loadedOnly: 1 }
    });
    const rows = data.sprints ?? [];
    all.push(...rows);
    total = data.total ?? all.length;
    offset += pageSize;
    if (rows.length < pageSize || all.length >= total) {
      break;
    }
  }

  return { sprints: all, total, limit: pageSize, offset: 0 };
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

export async function fetchVendorDeveloperDetails(
  params: VendorParams & { email: string }
): Promise<VendorDevelopersResponse> {
  const { data } = await getApiClient().get<VendorDevelopersResponse>("/api/data/vendor-developers", {
    params: { ...params, includeDetails: 1, metric: "all" }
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

export async function fetchUserCommitsByDate(params: {
  email: string;
  gitlabUser: string;
  date: string;
}): Promise<UserCommitsByDateResponse> {
  const { data } = await getApiClient().get<UserCommitsByDateResponse>(
    "/api/data/user-commits-by-date",
    { params }
  );
  return data;
}

export async function fetchUserJiraUpdatesByDate(params: {
  email: string;
  date: string;
}): Promise<UserJiraUpdatesByDateResponse> {
  const { data } = await getApiClient().get<UserJiraUpdatesByDateResponse>(
    "/api/data/user-jira-updates-by-date",
    { params }
  );
  return data;
}

export async function fetchQmetryActivityByDate(params: {
  email: string;
  date: string;
}): Promise<QmetryActivityByDateResponse> {
  const { data } = await getApiClient().get<QmetryActivityByDateResponse>(
    "/api/qmetry/cache/user-activity-by-date",
    { params }
  );
  return data;
}
