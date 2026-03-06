import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useMemo,
  ReactNode,
} from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { apiRequest } from "@/lib/query-client";
import type { Contact, SosEvent, DeviceSettings } from "@/shared/schema";

export type BleStatus = "disconnected" | "scanning" | "connecting" | "connected";

interface AppContextValue {
  bleStatus: BleStatus;
  setBleStatus: (s: BleStatus) => void;
  batteryLevel: number;
  startScan: () => void;
  disconnect: () => void;

  activeSosEvent: SosEvent | null;
  setActiveSosEvent: (e: SosEvent | null) => void;
  triggerSos: (latitude: number, longitude: number, audioAvailable?: boolean) => Promise<SosEvent>;
  resolveSos: (id: string) => Promise<void>;

  contacts: Contact[];
  loadContacts: () => Promise<void>;
  addContact: (data: Omit<Contact, "id">) => Promise<Contact>;
  deleteContact: (id: string) => Promise<void>;
  updateContact: (id: string, data: Omit<Contact, "id">) => Promise<Contact>;

  sosHistory: SosEvent[];
  loadHistory: () => Promise<void>;
  deleteSosEvent: (id: string) => Promise<void>;

  settings: DeviceSettings;
  updateSettings: (data: Partial<DeviceSettings>) => Promise<void>;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [bleStatus, setBleStatus] = useState<BleStatus>("disconnected");
  const [batteryLevel, setBatteryLevel] = useState(78);
  const [activeSosEvent, setActiveSosEvent] = useState<SosEvent | null>(null);
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [sosHistory, setSosHistory] = useState<SosEvent[]>([]);
  const [settings, setSettings] = useState<DeviceSettings>({
    deviceName: "SafeBand-001",
    smsTemplate: "SOS! I need help.\nMy location:\n{location}",
    autoSendSms: true,
  });

  useEffect(() => {
    loadContacts();
    loadHistory();
    loadSettings();
  }, []);

  const startScan = useCallback(() => {
    setBleStatus("scanning");
    setTimeout(() => {
      setBleStatus("connecting");
      setTimeout(() => {
        setBleStatus("connected");
        setBatteryLevel(Math.floor(60 + Math.random() * 35));
      }, 1500);
    }, 2000);
  }, []);

  const disconnect = useCallback(() => {
    setBleStatus("disconnected");
  }, []);

  const triggerSos = useCallback(
    async (latitude: number, longitude: number, audioAvailable?: boolean): Promise<SosEvent> => {
      const res = await apiRequest("POST", "/api/sos", { latitude, longitude, audioAvailable });
      const event: SosEvent = await res.json();
      setActiveSosEvent(event);
      setSosHistory((prev) => [event, ...prev]);
      return event;
    },
    []
  );

  const resolveSos = useCallback(async (id: string) => {
    await apiRequest("POST", `/api/sos/${id}/resolve`);
    setActiveSosEvent(null);
    await loadHistory();
  }, []);

  const loadContacts = useCallback(async () => {
    try {
      const res = await apiRequest("GET", "/api/contacts");
      const data: Contact[] = await res.json();
      setContacts(data);
    } catch {}
  }, []);

  const addContact = useCallback(async (data: Omit<Contact, "id">): Promise<Contact> => {
    const res = await apiRequest("POST", "/api/contacts", data);
    const contact: Contact = await res.json();
    setContacts((prev) => [...prev, contact]);
    return contact;
  }, []);

  const deleteContact = useCallback(async (id: string) => {
    await apiRequest("DELETE", `/api/contacts/${id}`);
    setContacts((prev) => prev.filter((c) => c.id !== id));
  }, []);

  const updateContact = useCallback(async (id: string, data: Omit<Contact, "id">): Promise<Contact> => {
    const res = await apiRequest("PUT", `/api/contacts/${id}`, data);
    const updated: Contact = await res.json();
    setContacts((prev) => prev.map((c) => (c.id === id ? updated : c)));
    return updated;
  }, []);

  const loadHistory = useCallback(async () => {
    try {
      const res = await apiRequest("GET", "/api/sos/history");
      const data: SosEvent[] = await res.json();
      setSosHistory(data);
    } catch {}
  }, []);

  const deleteSosEvent = useCallback(async (id: string) => {
    await apiRequest("DELETE", `/api/sos/${id}`);
    setSosHistory((prev) => prev.filter((e) => e.id !== id));
  }, []);

  const loadSettings = useCallback(async () => {
    try {
      const res = await apiRequest("GET", "/api/settings");
      const data: DeviceSettings = await res.json();
      setSettings(data);
    } catch {}
  }, []);

  const updateSettings = useCallback(async (data: Partial<DeviceSettings>) => {
    const res = await apiRequest("PUT", "/api/settings", data);
    const updated: DeviceSettings = await res.json();
    setSettings(updated);
  }, []);

  const value = useMemo(
    () => ({
      bleStatus,
      setBleStatus,
      batteryLevel,
      startScan,
      disconnect,
      activeSosEvent,
      setActiveSosEvent,
      triggerSos,
      resolveSos,
      contacts,
      loadContacts,
      addContact,
      deleteContact,
      updateContact,
      sosHistory,
      loadHistory,
      deleteSosEvent,
      settings,
      updateSettings,
    }),
    [
      bleStatus,
      batteryLevel,
      startScan,
      disconnect,
      activeSosEvent,
      triggerSos,
      resolveSos,
      contacts,
      loadContacts,
      addContact,
      deleteContact,
      updateContact,
      sosHistory,
      loadHistory,
      deleteSosEvent,
      settings,
      updateSettings,
    ]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used within AppProvider");
  return ctx;
}
