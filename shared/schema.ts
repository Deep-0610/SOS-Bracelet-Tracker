export interface Contact {
  id: string;
  name: string;
  phone: string;
  relationship: string;
}

export interface SosEvent {
  id: string;
  timestamp: string;
  latitude: number;
  longitude: number;
  mapsUrl: string;
  audioAvailable: boolean;
  synced: boolean;
  resolvedAt?: string;
}

export interface DeviceSettings {
  deviceName: string;
  smsTemplate: string;
  autoSendSms: boolean;
}

export interface CreateContactDto {
  name: string;
  phone: string;
  relationship: string;
}

export interface CreateSosEventDto {
  latitude: number;
  longitude: number;
  audioAvailable?: boolean;
}
