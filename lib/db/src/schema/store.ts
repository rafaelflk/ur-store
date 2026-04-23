import {
  pgTable,
  text,
  timestamp,
  integer,
  numeric,
  boolean,
  jsonb,
  index,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { usersTable } from "./auth";

const cuid = () => sql`gen_random_uuid()::text`;

export const stores = pgTable("stores", {
  id: text("id").primaryKey().default(cuid()),
  name: text("name").notNull(),
  code: text("code").notNull().unique(),
  ownerEmail: text("owner_email"),
  ownerUserId: text("owner_user_id").references(() => usersTable.id, { onDelete: "set null" }),
  logoUrl: text("logo_url"),
  address: text("address"),
  phone: text("phone"),
  whatsapp: text("whatsapp"),
  instagram: text("instagram"),
  hours: text("hours"),
  primaryColor: text("primary_color"),
  plan: text("plan").default("free"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const storeMembers = pgTable(
  "store_members",
  {
    id: text("id").primaryKey().default(cuid()),
    storeId: text("store_id").notNull().references(() => stores.id, { onDelete: "cascade" }),
    userId: text("user_id").notNull().references(() => usersTable.id, { onDelete: "cascade" }),
    role: text("role").notNull().default("seller"),
    status: text("status").notNull().default("active"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("store_members_store_user_idx").on(t.storeId, t.userId)],
);

export const storeJoinRequests = pgTable("store_join_requests", {
  id: text("id").primaryKey().default(cuid()),
  storeId: text("store_id").notNull().references(() => stores.id, { onDelete: "cascade" }),
  userId: text("user_id").notNull().references(() => usersTable.id, { onDelete: "cascade" }),
  status: text("status").notNull().default("pending"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const userPreferences = pgTable("user_preferences", {
  userId: text("user_id").primaryKey().references(() => usersTable.id, { onDelete: "cascade" }),
  activeStoreId: text("active_store_id").references(() => stores.id, { onDelete: "set null" }),
});

export const suppliers = pgTable("suppliers", {
  id: text("id").primaryKey().default(cuid()),
  storeId: text("store_id").notNull().references(() => stores.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  tradeName: text("trade_name"),
  document: text("document"),
  phone: text("phone"),
  email: text("email"),
  address: text("address"),
  productsSupplied: text("products_supplied"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const products = pgTable("products", {
  id: text("id").primaryKey().default(cuid()),
  storeId: text("store_id").notNull().references(() => stores.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  sku: text("sku").notNull(),
  category: text("category"),
  brand: text("brand"),
  supplierId: text("supplier_id").references(() => suppliers.id, { onDelete: "set null" }),
  cost: numeric("cost", { precision: 12, scale: 2 }).default("0").notNull(),
  price: numeric("price", { precision: 12, scale: 2 }).default("0").notNull(),
  stock: integer("stock").default(0).notNull(),
  minStock: integer("min_stock").default(0).notNull(),
  imageUrl: text("image_url"),
  description: text("description"),
  active: boolean("active").default(true).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const customers = pgTable("customers", {
  id: text("id").primaryKey().default(cuid()),
  storeId: text("store_id").notNull().references(() => stores.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  birthDate: text("birth_date"),
  document: text("document"),
  phone: text("phone"),
  whatsapp: text("whatsapp"),
  email: text("email"),
  address: text("address"),
  notes: text("notes"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const sales = pgTable("sales", {
  id: text("id").primaryKey().default(cuid()),
  storeId: text("store_id").notNull().references(() => stores.id, { onDelete: "cascade" }),
  customerId: text("customer_id").references(() => customers.id, { onDelete: "set null" }),
  sellerId: text("seller_id").references(() => usersTable.id, { onDelete: "set null" }),
  subtotal: numeric("subtotal", { precision: 12, scale: 2 }).default("0").notNull(),
  discount: numeric("discount", { precision: 12, scale: 2 }).default("0").notNull(),
  total: numeric("total", { precision: 12, scale: 2 }).default("0").notNull(),
  paymentMethod: text("payment_method").notNull(),
  installments: integer("installments").default(1).notNull(),
  status: text("status").default("paid").notNull(),
  notes: text("notes"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const saleItems = pgTable("sale_items", {
  id: text("id").primaryKey().default(cuid()),
  saleId: text("sale_id").notNull().references(() => sales.id, { onDelete: "cascade" }),
  productId: text("product_id").notNull().references(() => products.id, { onDelete: "restrict" }),
  productName: text("product_name").notNull(),
  quantity: integer("quantity").notNull(),
  unitPrice: numeric("unit_price", { precision: 12, scale: 2 }).notNull(),
  unitCost: numeric("unit_cost", { precision: 12, scale: 2 }).default("0").notNull(),
});

export const expenses = pgTable("expenses", {
  id: text("id").primaryKey().default(cuid()),
  storeId: text("store_id").notNull().references(() => stores.id, { onDelete: "cascade" }),
  description: text("description").notNull(),
  category: text("category").notNull(),
  amount: numeric("amount", { precision: 12, scale: 2 }).notNull(),
  dueDate: text("due_date").notNull(),
  status: text("status").default("pending").notNull(),
  notes: text("notes"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const auditLogs = pgTable("audit_logs", {
  id: text("id").primaryKey().default(cuid()),
  storeId: text("store_id").notNull().references(() => stores.id, { onDelete: "cascade" }),
  userId: text("user_id").references(() => usersTable.id, { onDelete: "set null" }),
  action: text("action").notNull(),
  entity: text("entity").notNull(),
  entityId: text("entity_id"),
  screen: text("screen"),
  ip: text("ip"),
  details: jsonb("details"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});
