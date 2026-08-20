import { supabase } from "./supabase";

const apiUrl = import.meta.env.VITE_API_URL;

export async function apiRequest(path, options = {}) {
  const {
    data: { session },
  } = await supabase.auth.getSession();

  if (!session?.access_token) {
    throw new Error("You must sign in before accessing the API.");
  }

  const response = await fetch(`${apiUrl}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${session.access_token}`,
      ...options.headers,
    },
  });

  const result = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(
      result?.detail || "The SmartQuery API request failed.",
    );
  }

  return result;
}