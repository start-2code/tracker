import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertClientSchema, updateClientSchema } from "@shared/schema";
import { z } from "zod";
import multer from "multer";
import { parse } from "csv-parse/sync";
import * as XLSX from "xlsx";

const upload = multer({ storage: multer.memoryStorage() });

const loginSchema = z.object({
  assigneeName: z.string().min(1, "Assignee name is required").trim(),
});

function convertDate(dateStr: string): string {
  if (!dateStr) return "";
  if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return dateStr;
  const parts = dateStr.split("/");
  if (parts.length === 3) {
    const [day, month, year] = parts;
    if (day && month && year) {
      return `${year}-${month.padStart(2, "0")}-${day.padStart(2, "0")}`;
    }
  }
  return dateStr;
}

function cleanValue(val: string): string {
  if (!val) return "";
  const trimmed = val.trim();
  if (trimmed === "#N/A" || trimmed === "0" || trimmed === "N/A") return "";
  return trimmed;
}

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {

  app.post("/api/auth/login", async (req, res) => {
    const result = loginSchema.safeParse(req.body);
    if (!result.success) {
      return res.status(400).json({ message: result.error.issues[0].message });
    }
    try {
      const log = await storage.createAccessLog(result.data.assigneeName);
      res.json({ success: true, log });
    } catch (err) {
      res.status(500).json({ message: "Login failed" });
    }
  });

  app.get("/api/clients", async (_req, res) => {
    try {
      const clients = await storage.getClients();
      res.json(clients);
    } catch (err) {
      res.status(500).json({ message: "Failed to fetch clients" });
    }
  });

  app.post("/api/clients", async (req, res) => {
    const result = insertClientSchema.safeParse(req.body);
    if (!result.success) {
      return res.status(400).json({ message: result.error.issues[0].message });
    }
    try {
      const client = await storage.createClient(result.data);
      res.status(201).json(client);
    } catch (err) {
      res.status(500).json({ message: "Failed to create client" });
    }
  });

  app.patch("/api/clients/:id", async (req, res) => {
    const id = parseInt(req.params.id);
    if (isNaN(id)) return res.status(400).json({ message: "Invalid ID" });
    const result = updateClientSchema.safeParse(req.body);
    if (!result.success) {
      return res.status(400).json({ message: result.error.issues[0].message });
    }
    try {
      const client = await storage.updateClient(id, result.data);
      if (!client) return res.status(404).json({ message: "Client not found" });
      res.json(client);
    } catch (err) {
      res.status(500).json({ message: "Failed to update client" });
    }
  });

  app.delete("/api/clients/:id", async (req, res) => {
    const id = parseInt(req.params.id);
    if (isNaN(id)) return res.status(400).json({ message: "Invalid ID" });
    try {
      const deleted = await storage.deleteClient(id);
      if (!deleted) return res.status(404).json({ message: "Client not found" });
      res.json({ success: true });
    } catch (err) {
      res.status(500).json({ message: "Failed to delete client" });
    }
  });

  app.post("/api/clients/batch-delete", async (req, res) => {
    const schema = z.object({ ids: z.array(z.number()).min(1, "At least one ID required") });
    const result = schema.safeParse(req.body);
    if (!result.success) {
      return res.status(400).json({ message: result.error.issues[0].message });
    }
    try {
      const count = await storage.deleteClients(result.data.ids);
      res.json({ count });
    } catch (err) {
      res.status(500).json({ message: "Failed to delete clients" });
    }
  });

  app.post("/api/clients/import", upload.single("file"), async (req, res) => {
    try {
      if (!req.file) return res.status(400).json({ message: "No file uploaded" });
      let content = req.file.buffer.toString("utf-8");
      if (content.charCodeAt(0) === 0xFEFF) {
        content = content.slice(1);
      }

      const records = parse(content, {
        columns: true,
        skip_empty_lines: true,
        trim: true,
        relax_column_count: true,
        bom: true,
      }) as Record<string, string>[];

      if (records.length === 0) {
        return res.status(400).json({ message: "CSV has no data rows" });
      }

      const clientsData = records.map((row) => {
        const normalize = (keys: string[]) => {
          for (const k of keys) {
            const found = Object.keys(row).find(
              (rk) => rk.toLowerCase().replace(/[^a-z0-9]/g, "") === k.toLowerCase().replace(/[^a-z0-9]/g, "")
            );
            if (found && row[found] !== undefined) return row[found].trim();
          }
          return "";
        };

        const rawDeadline = normalize(["deadline", "dealine"]);

        return {
          clientCode: cleanValue(normalize(["code", "clientcode", "client code"])),
          name: cleanValue(normalize(["client", "name"])),
          firstName: cleanValue(normalize(["firstname", "first name"])),
          email: cleanValue(normalize(["email"])),
          office: cleanValue(normalize(["office"])),
          niNumber: cleanValue(normalize(["ninumber", "ni number"])),
          assignee: cleanValue(normalize(["assignee"])),
          deadline: convertDate(rawDeadline),
          recordsIn: false,
          inProgress: false,
          readyForReview: false,
          reviewed: false,
          signed: false,
          submitted: false,
        };
      });

      const validClients = clientsData.filter((c) => c.clientCode && c.name && c.deadline);

      if (validClients.length === 0) {
        return res.status(400).json({ message: "No valid client records found in CSV" });
      }

      const count = await storage.createClients(validClients);
      res.json({ count });
    } catch (err) {
      res.status(500).json({ message: "Failed to import CSV" });
    }
  });

  app.get("/api/clients/export", async (_req, res) => {
    try {
      const allClients = await storage.getClients();
      const rows = allClients.map((c) => ({
        "Code": c.clientCode,
        "Client": c.name,
        "First Name": c.firstName,
        "Office": c.office,
        "NI Number": c.niNumber,
        "Email": c.email,
        "Assignee": c.assignee,
        "Records In": c.recordsIn ? "Yes" : "No",
        "In Progress": c.inProgress ? "Yes" : "No",
        "Ready for Review": c.readyForReview ? "Yes" : "No",
        "Reviewed": c.reviewed ? "Yes" : "No",
        "Signed": c.signed ? "Yes" : "No",
        "Submitted": c.submitted ? "Yes" : "No",
        "Deadline": c.deadline,
      }));
      const wb = XLSX.utils.book_new();
      const ws = XLSX.utils.json_to_sheet(rows);
      XLSX.utils.book_append_sheet(wb, ws, "Clients");
      const buf = XLSX.write(wb, { type: "buffer", bookType: "xlsx" });
      res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
      res.setHeader("Content-Disposition", "attachment; filename=clients_mail_merge.xlsx");
      res.send(buf);
    } catch (err) {
      res.status(500).json({ message: "Failed to export" });
    }
  });

  app.get("/api/access-logs", async (_req, res) => {
    try {
      const logs = await storage.getAccessLogs();
      res.json(logs);
    } catch (err) {
      res.status(500).json({ message: "Failed to fetch access logs" });
    }
  });

  return httpServer;
}
