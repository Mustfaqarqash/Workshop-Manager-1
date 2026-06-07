import AsyncStorage from "@react-native-async-storage/async-storage";
import React, { createContext, useCallback, useContext, useEffect, useState } from "react";

export type VehicleInfo = {
  id: number;
  vehicleId: string;
  plate: string;
  type: "vito" | "sprinter" | "atego";
  subModel: string | null;
  year: number;
  color: string | null;
  currentMileage: number | null;
  gearboxType: string;
  customerId: number;
  lastServiceDate: string | null;
  createdAt: string;
};

export type CustomerInfo = {
  id: number;
  customerId: string;
  fullName: string;
  phone: string;
  address: string | null;
  city: string | null;
};

export type OilChangeInfo = {
  id: number;
  vehicleId: number;
  workOrderId: number | null;
  mileageAtChange: number;
  nextChangeMileage: number;
  changeDate: string;
  nextChangeDate: string | null;
  oilType: string | null;
  oilSpec: string | null;
  kmSinceChange: number | null;
  kmRemaining: number | null;
  currentMileage: number | null;
  status: "ok" | "warning" | "overdue";
};

export type CustomerSession = {
  vehicle: VehicleInfo;
  customer: CustomerInfo;
  latestOilChange: OilChangeInfo | null;
};

type CustomerContextType = {
  session: CustomerSession | null;
  isLoading: boolean;
  signIn: (plate: string) => Promise<void>;
  signOut: () => Promise<void>;
  refreshSession: () => Promise<void>;
};

const CustomerContext = createContext<CustomerContextType | null>(null);
const STORAGE_KEY = "workshopos_session_v1";

export function CustomerProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<CustomerSession | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then((raw) => {
        if (raw) setSession(JSON.parse(raw) as CustomerSession);
      })
      .finally(() => setIsLoading(false));
  }, []);

  const lookup = useCallback(async (plate: string): Promise<CustomerSession> => {
    const domain = process.env["EXPO_PUBLIC_DOMAIN"];
    const base = domain ? `https://${domain}` : "";
    const resp = await fetch(`${base}/api/customer/vehicle-by-plate?plate=${encodeURIComponent(plate.trim())}`);
    if (!resp.ok) {
      const err = await resp.json().catch(() => ({ error: "Vehicle not found" })) as { error?: string };
      throw new Error(err.error ?? "Vehicle not found. Check your plate number.");
    }
    return resp.json() as Promise<CustomerSession>;
  }, []);

  const signIn = useCallback(
    async (plate: string) => {
      const data = await lookup(plate);
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(data));
      setSession(data);
    },
    [lookup],
  );

  const refreshSession = useCallback(async () => {
    if (!session) return;
    try {
      const data = await lookup(session.vehicle.plate);
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(data));
      setSession(data);
    } catch {
      // silent — keep stale data
    }
  }, [session, lookup]);

  const signOut = useCallback(async () => {
    await AsyncStorage.removeItem(STORAGE_KEY);
    setSession(null);
  }, []);

  return (
    <CustomerContext.Provider value={{ session, isLoading, signIn, signOut, refreshSession }}>
      {children}
    </CustomerContext.Provider>
  );
}

export function useCustomer() {
  const ctx = useContext(CustomerContext);
  if (!ctx) throw new Error("useCustomer must be used within CustomerProvider");
  return ctx;
}
