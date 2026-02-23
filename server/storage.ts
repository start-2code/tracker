import { clients, accessLogs, userPreferences, type Client, type InsertClient, type AccessLog } from "@shared/schema";
import { eq, inArray } from "drizzle-orm";
import { db } from "./db";

export interface IStorage {
  getClients(): Promise<Client[]>;
  getClient(id: number): Promise<Client | undefined>;
  createClient(client: InsertClient): Promise<Client>;
  updateClient(id: number, data: Partial<InsertClient>): Promise<Client | undefined>;
  deleteClient(id: number): Promise<boolean>;
  deleteClients(ids: number[]): Promise<number>;
  createClients(clientsData: InsertClient[]): Promise<number>;
  createAccessLog(assigneeName: string): Promise<AccessLog>;
  getAccessLogs(): Promise<AccessLog[]>;
  getVisibleColumns(assigneeName: string): Promise<string[] | null>;
  saveVisibleColumns(assigneeName: string, columns: string[]): Promise<void>;
}

export class DatabaseStorage implements IStorage {
  async getClients(): Promise<Client[]> {
    return db.select().from(clients);
  }

  async getClient(id: number): Promise<Client | undefined> {
    const [client] = await db.select().from(clients).where(eq(clients.id, id));
    return client;
  }

  async createClient(client: InsertClient): Promise<Client> {
    const [created] = await db.insert(clients).values(client).returning();
    return created;
  }

  async updateClient(id: number, data: Partial<InsertClient>): Promise<Client | undefined> {
    const [updated] = await db.update(clients).set(data).where(eq(clients.id, id)).returning();
    return updated;
  }

  async deleteClient(id: number): Promise<boolean> {
    const result = await db.delete(clients).where(eq(clients.id, id)).returning();
    return result.length > 0;
  }

  async deleteClients(ids: number[]): Promise<number> {
    if (ids.length === 0) return 0;
    const result = await db.delete(clients).where(inArray(clients.id, ids)).returning();
    return result.length;
  }

  async createClients(clientsData: InsertClient[]): Promise<number> {
    if (clientsData.length === 0) return 0;
    const result = await db.insert(clients).values(clientsData).returning();
    return result.length;
  }

  async createAccessLog(assigneeName: string): Promise<AccessLog> {
    const [log] = await db.insert(accessLogs).values({ assigneeName }).returning();
    return log;
  }

  async getAccessLogs(): Promise<AccessLog[]> {
    return db.select().from(accessLogs);
  }

  async getVisibleColumns(assigneeName: string): Promise<string[] | null> {
    const [pref] = await db.select().from(userPreferences).where(eq(userPreferences.assigneeName, assigneeName));
    return pref ? pref.visibleColumns : null;
  }

  async saveVisibleColumns(assigneeName: string, columns: string[]): Promise<void> {
    const [existing] = await db.select().from(userPreferences).where(eq(userPreferences.assigneeName, assigneeName));
    if (existing) {
      await db.update(userPreferences).set({ visibleColumns: columns }).where(eq(userPreferences.assigneeName, assigneeName));
    } else {
      await db.insert(userPreferences).values({ assigneeName, visibleColumns: columns });
    }
  }
}

export const storage = new DatabaseStorage();
