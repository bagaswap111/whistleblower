"use client";
import { create } from "zustand";
import { User, GovernmentOfficial } from "@/types";

interface AuthState {
  token: string | null;
  user: User | null;
  official: GovernmentOfficial | null;
  authType: "user" | "government" | null;
  setUserAuth: (token: string, user: User) => void;
  setGovAuth: (token: string, official: GovernmentOfficial) => void;
  logout: () => void;
  initFromStorage: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  token: null,
  user: null,
  official: null,
  authType: null,
  setUserAuth: (token, user) => {
    localStorage.setItem("token", token);
    localStorage.setItem("authType", "user");
    localStorage.setItem("user", JSON.stringify(user));
    set({ token, user, authType: "user", official: null });
  },
  setGovAuth: (token, official) => {
    localStorage.setItem("token", token);
    localStorage.setItem("authType", "government");
    localStorage.setItem("official", JSON.stringify(official));
    set({ token, official, authType: "government", user: null });
  },
  logout: () => {
    localStorage.removeItem("token");
    localStorage.removeItem("authType");
    localStorage.removeItem("user");
    localStorage.removeItem("official");
    set({ token: null, user: null, official: null, authType: null });
  },
  initFromStorage: () => {
    if (typeof window === "undefined") return;
    const token = localStorage.getItem("token");
    const authType = localStorage.getItem("authType") as "user" | "government" | null;
    if (!token || !authType) return;
    if (authType === "user") {
      const user = JSON.parse(localStorage.getItem("user") || "null");
      if (user) set({ token, user, authType });
    } else {
      const official = JSON.parse(localStorage.getItem("official") || "null");
      if (official) set({ token, official, authType });
    }
  }
}));
