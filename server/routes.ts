import type { Express } from "express";
import { createServer, type Server } from "node:http";
import { storage } from "./storage";

export async function registerRoutes(app: Express): Promise<Server> {
  // Contacts
  app.get("/api/contacts", (_req, res) => {
    res.json(storage.getContacts());
  });

  app.post("/api/contacts", (req, res) => {
    const { name, phone, relationship } = req.body;
    if (!name || !phone) {
      return res.status(400).json({ message: "name and phone are required" });
    }
    const contact = storage.createContact({ name, phone, relationship: relationship || "Other" });
    res.status(201).json(contact);
  });

  app.put("/api/contacts/:id", (req, res) => {
    const contact = storage.updateContact(req.params.id, req.body);
    if (!contact) return res.status(404).json({ message: "Contact not found" });
    res.json(contact);
  });

  app.delete("/api/contacts/:id", (req, res) => {
    const ok = storage.deleteContact(req.params.id);
    if (!ok) return res.status(404).json({ message: "Contact not found" });
    res.json({ success: true });
  });

  // SOS Events
  app.get("/api/sos/history", (_req, res) => {
    res.json(storage.getSosEvents());
  });

  app.post("/api/sos", (req, res) => {
    const { latitude, longitude, audioAvailable } = req.body;
    if (latitude === undefined || longitude === undefined) {
      return res.status(400).json({ message: "latitude and longitude are required" });
    }
    const event = storage.createSosEvent({ latitude, longitude, audioAvailable });
    res.status(201).json(event);
  });

  app.post("/api/sos/:id/resolve", (req, res) => {
    const event = storage.resolveSosEvent(req.params.id);
    if (!event) return res.status(404).json({ message: "SOS event not found" });
    res.json(event);
  });

  app.delete("/api/sos/:id", (req, res) => {
    const ok = storage.deleteSosEvent(req.params.id);
    if (!ok) return res.status(404).json({ message: "SOS event not found" });
    res.json({ success: true });
  });

  // Settings
  app.get("/api/settings", (_req, res) => {
    res.json(storage.getSettings());
  });

  app.put("/api/settings", (req, res) => {
    const settings = storage.updateSettings(req.body);
    res.json(settings);
  });

  const httpServer = createServer(app);
  return httpServer;
}
