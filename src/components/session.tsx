"use client";
import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { api } from "@/lib/client/api";
import type { Role, UserType } from "@/lib/domain";
import type { Area, Emirate } from "@/lib/types";

export interface SessionUser {
  id: string;
  fullName: string;
  email: string;
  mobile: string;
  userType: UserType;
  emirate: Emirate;
  area: Area;
  role: Role;
  emailVerified: boolean;
}

interface Ctx {
  user: SessionUser | null;
  loading: boolean;
  mail: boolean;
  refresh: () => Promise<void>;
  setUser: (u: SessionUser | null) => void;
}

const SessionCtx = createContext<Ctx>({ user: null, loading: true, mail: false, refresh: async () => {}, setUser: () => {} });
export const useSession = () => useContext(SessionCtx);

export function SessionProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<SessionUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [mail, setMail] = useState(false);
  const refresh = useCallback(async () => {
    const r = await api<{ user: SessionUser | null; mail: boolean }>("/api/auth/me");
    if (r.ok && r.data) {
      setUser(r.data.user);
      setMail(r.data.mail);
    }
    setLoading(false);
  }, []);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void refresh();
  }, [refresh]);
  return <SessionCtx.Provider value={{ user, loading, mail, refresh, setUser }}>{children}</SessionCtx.Provider>;
}
