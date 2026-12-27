import type { User } from "../types/airline";
import { ApiError, apiRequest } from "./client";

export interface LoginInput {
  email: string;
  password: string;
}

export interface RegisterInput {
  fullName: string;
  email: string;
  password: string;
  phone: string;
  passportNumber: string;
}

export async function getCurrentUser(): Promise<User | null> {
  try {
    const data = await apiRequest<{ user: User }>("/api/auth/me");
    return data.user;
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) {
      return null;
    }
    throw error;
  }
}

export async function loginUser(input: LoginInput): Promise<User> {
  const data = await apiRequest<{ user: User }>("/api/auth/login", {
    method: "POST",
    body: JSON.stringify(input),
  });
  return data.user;
}

export async function registerUser(input: RegisterInput): Promise<User> {
  const data = await apiRequest<{ user: User }>("/api/auth/register", {
    method: "POST",
    body: JSON.stringify(input),
  });
  return data.user;
}

export async function logoutUser(): Promise<void> {
  await apiRequest<{ ok: boolean }>("/api/auth/logout", {
    method: "POST",
  });
}
