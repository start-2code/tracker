import { db } from "./db";
import { clients } from "@shared/schema";
import { sql } from "drizzle-orm";

export async function seedDatabase() {
  const existing = await db.select({ count: sql<number>`count(*)` }).from(clients);
  if (Number(existing[0].count) > 0) return;

  const seedClients = [
    {
      clientCode: "TC001",
      name: "Sarah Mitchell",
      email: "sarah.mitchell@email.co.uk",
      office: "London",
      niNumber: "AB123456C",
      assignee: "John Smith",
      recordsIn: true,
      inProgress: true,
      readyForReview: false,
      reviewed: false,
      signed: false,
      submitted: false,
      deadline: "2026-04-30",
    },
    {
      clientCode: "TC002",
      name: "David Thompson",
      email: "d.thompson@business.com",
      office: "Manchester",
      niNumber: "CD789012E",
      assignee: "Emma Wilson",
      recordsIn: true,
      inProgress: true,
      readyForReview: true,
      reviewed: false,
      signed: false,
      submitted: false,
      deadline: "2026-03-15",
    },
    {
      clientCode: "TC003",
      name: "Patricia Collins",
      email: "p.collins@outlook.com",
      office: "Birmingham",
      niNumber: "EF345678G",
      assignee: "John Smith",
      recordsIn: true,
      inProgress: true,
      readyForReview: true,
      reviewed: true,
      signed: true,
      submitted: false,
      deadline: "2026-02-28",
    },
    {
      clientCode: "TC004",
      name: "Michael O'Brien",
      email: "mobrien@gmail.com",
      office: "Edinburgh",
      niNumber: "GH901234I",
      assignee: "Alice Brown",
      recordsIn: false,
      inProgress: false,
      readyForReview: false,
      reviewed: false,
      signed: false,
      submitted: false,
      deadline: "2026-05-31",
    },
    {
      clientCode: "TC005",
      name: "Jennifer Clarke",
      email: "jen.clarke@company.co.uk",
      office: "Bristol",
      niNumber: "IJ567890K",
      assignee: "Emma Wilson",
      recordsIn: true,
      inProgress: true,
      readyForReview: true,
      reviewed: true,
      signed: true,
      submitted: true,
      deadline: "2026-01-31",
    },
  ];

  await db.insert(clients).values(seedClients);
  console.log("Seeded database with 5 sample clients");
}
