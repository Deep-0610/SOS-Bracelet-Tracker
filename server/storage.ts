import type { Contact, SosEvent, DeviceSettings } from "../shared/schema";

function genId() {
  return Date.now().toString(36) + Math.random().toString(36).substr(2, 9);
}

class InMemoryStorage {
  private contacts: Contact[] = [];
  private sosEvents: SosEvent[] = [];
  private settings: DeviceSettings = {
    deviceName: "SafeBand-001",
    smsTemplate: "SOS! I need help.\nMy location:\n{location}",
    autoSendSms: true,
  };

  getContacts(): Contact[] {
    return this.contacts;
  }

  createContact(data: { name: string; phone: string; relationship: string }): Contact {
    const contact: Contact = { id: genId(), ...data };
    this.contacts.push(contact);
    return contact;
  }

  updateContact(id: string, data: Partial<Omit<Contact, "id">>): Contact | null {
    const idx = this.contacts.findIndex((c) => c.id === id);
    if (idx === -1) return null;
    this.contacts[idx] = { ...this.contacts[idx], ...data };
    return this.contacts[idx];
  }

  deleteContact(id: string): boolean {
    const before = this.contacts.length;
    this.contacts = this.contacts.filter((c) => c.id !== id);
    return this.contacts.length < before;
  }

  getSosEvents(): SosEvent[] {
    return [...this.sosEvents].sort(
      (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
    );
  }

  createSosEvent(data: { latitude: number; longitude: number; audioAvailable?: boolean }): SosEvent {
    const mapsUrl = `https://maps.google.com/?q=${data.latitude},${data.longitude}`;
    const event: SosEvent = {
      id: genId(),
      timestamp: new Date().toISOString(),
      latitude: data.latitude,
      longitude: data.longitude,
      mapsUrl,
      audioAvailable: data.audioAvailable ?? false,
      synced: true,
    };
    this.sosEvents.push(event);
    return event;
  }

  resolveSosEvent(id: string): SosEvent | null {
    const idx = this.sosEvents.findIndex((e) => e.id === id);
    if (idx === -1) return null;
    this.sosEvents[idx].resolvedAt = new Date().toISOString();
    return this.sosEvents[idx];
  }

  deleteSosEvent(id: string): boolean {
    const before = this.sosEvents.length;
    this.sosEvents = this.sosEvents.filter((e) => e.id !== id);
    return this.sosEvents.length < before;
  }

  getSettings(): DeviceSettings {
    return this.settings;
  }

  updateSettings(data: Partial<DeviceSettings>): DeviceSettings {
    this.settings = { ...this.settings, ...data };
    return this.settings;
  }
}

export const storage = new InMemoryStorage();
