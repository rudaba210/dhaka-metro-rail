export const API_ORIGIN = import.meta.env.VITE_API_ORIGIN || "http://localhost:8000";

export async function apiRequest<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = localStorage.getItem("token");
  const headers = new Headers(options.headers);
  if (token) headers.set("Authorization", `Token ${token}`);
  if (typeof options.body === "string" && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  const response = await fetch(`${API_ORIGIN}/api/${path}`, { ...options, headers });
  if (!response.ok) {
    if (response.status === 401) throw new Error("Your session expired. Sign in again and retry.");
    if (response.status === 403) throw new Error("You do not have permission for this action.");
    const data = await response.json().catch(() => null);
    const issue = data && Object.values(data).find(value => typeof value === "string" || Array.isArray(value));
    const message = Array.isArray(issue) ? issue[0] : issue;
    throw new Error(typeof message === "string" ? message : "The request failed. Please try again.");
  }
  return response.status === 204 ? undefined as T : response.json();
}
