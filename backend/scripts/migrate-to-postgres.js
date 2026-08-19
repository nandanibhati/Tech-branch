// One-time migration: copies every document from MongoDB (the current production
// database) into the PostgreSQL schema used by backend-java (Flyway migrations
// V1-V3, which must already be applied — simplest way is to boot backend-java once
// against the target Postgres before running this).
//
// Read-only against Mongo, purely additive against Postgres (upserts by id, so this
// is safe to re-run — e.g. for a final sync right before cutover). Never touches
// Mongo. Run a `mongodump` backup before the first run regardless.
//
// Connects to Mongo via MONGODB_URI (same as the app). Connects to Postgres via the
// standard libpq env vars pg reads automatically: PGHOST, PGPORT, PGDATABASE,
// PGUSER, PGPASSWORD (or PGCONNECTIONSTRING is not a thing - use PGHOST etc, or set
// DATABASE_URL to a postgres:// connection string and this script will use that).
//
// Usage: npm run migrate-to-postgres
import "dotenv/config"

import pg from "pg"

import { connectDB } from "../src/config/db.js"
import { Alert } from "../src/models/Alert.js"
import { Device } from "../src/models/Device.js"
import { Employee } from "../src/models/Employee.js"
import { Note } from "../src/models/Note.js"
import { Order } from "../src/models/Order.js"
import { Part } from "../src/models/Part.js"
import { PurchaseOrder } from "../src/models/PurchaseOrder.js"
import { Setting } from "../src/models/Setting.js"
import { Task } from "../src/models/Task.js"
import { Template } from "../src/models/Template.js"
import { User } from "../src/models/User.js"

const PURCHASE_ORDER_STATUSES = new Set(["pending", "in_transit", "received", "cancelled"])

function pgClientFromEnv() {
  return process.env.DATABASE_URL
    ? new pg.Client({ connectionString: process.env.DATABASE_URL })
    : new pg.Client()
}

// Builds a parameterized `INSERT ... ON CONFLICT (id) DO UPDATE SET ...` from a
// plain {column: value} row object, so every migrate* function below just builds
// the row shape and this handles the SQL — upsert by id makes every migrate*
// function idempotent/re-runnable (needed for a final pre-cutover re-sync).
async function upsertRow(client, table, row) {
  const columns = Object.keys(row)
  const values = columns.map((c) => row[c])
  const placeholders = columns.map((_, i) => `$${i + 1}`)
  const updates = columns.filter((c) => c !== "id").map((c) => `${c} = EXCLUDED.${c}`)
  await client.query(
    `INSERT INTO ${table} (${columns.join(", ")}) VALUES (${placeholders.join(", ")})
     ON CONFLICT (id) DO UPDATE SET ${updates.join(", ")}`,
    values
  )
}

// Child tables (repair timeline, QC checklist, parts used, usage log, settings
// arrays) are keyed on (parent_id, order_index) with no natural per-row id to
// upsert against, so the simplest correct re-run strategy is delete-then-reinsert
// for that parent on every run.
async function replaceChildRows(client, table, parentColumn, parentId, rows) {
  await client.query(`DELETE FROM ${table} WHERE ${parentColumn} = $1`, [parentId])
  let i = 0
  for (const row of rows) {
    const columns = [parentColumn, "order_index", ...Object.keys(row)]
    const values = [parentId, i, ...Object.values(row)]
    const placeholders = values.map((_, idx) => `$${idx + 1}`)
    await client.query(`INSERT INTO ${table} (${columns.join(", ")}) VALUES (${placeholders.join(", ")})`, values)
    i++
  }
}

async function migrateUsers(pgc) {
  // .lean() returns the raw stored document with no schema defaults applied - critical
  // here, because `status` was added to the schema after real users already existed in
  // production. A hydrated (non-lean) read would show every pre-existing user as
  // "pending" (the schema default), which would lock out the entire existing staff
  // roster post-migration. Anyone missing the field was already trusted/active under
  // the old signup flow, so they migrate as "active" regardless of role; only accounts
  // that genuinely have a stored "pending" status (signed up after approval-gating
  // shipped) stay pending.
  const docs = await User.find().lean()
  for (const d of docs) {
    await upsertRow(pgc, "users", {
      id: d.id,
      full_name: d.fullName,
      email: d.email,
      phone: d.phone ?? null,
      password_hash: d.passwordHash,
      role: d.role ?? "employee",
      status: d.status ?? "active",
      created_at: d.createdAt,
      updated_at: d.updatedAt,
    })
  }
  return docs.length
}

async function migrateSettings(pgc) {
  const docs = await Setting.find().lean()
  if (docs.length === 0) return 0
  // The app treats Settings as a singleton; Java hardcodes the row id "singleton"
  // (SettingService.getOrCreate()) rather than using Mongo's own _id. Migrating with
  // the original Mongo id would create a second, empty settings row the app never
  // reads from. If more than one Setting document somehow exists in Mongo (shouldn't
  // happen in practice), only the first is migrated - a singleton means there is no
  // sound way to merge more than one.
  const d = docs[0]
  await upsertRow(pgc, "settings", {
    id: "singleton",
    company_name: d.companyName ?? "Tech Branch",
    support_email: d.supportEmail ?? null,
    support_phone: d.supportPhone ?? null,
    address: d.address ?? null,
    currency: d.currency ?? "GBP",
    date_format: d.dateFormat ?? "DD/MM/YYYY",
    default_warranty: d.defaultWarranty ?? "Out of Warranty",
    low_stock_threshold: d.lowStockThreshold ?? 3,
    data_wipe_deadline_days: d.dataWipeDeadlineDays ?? 3,
    notify_low_stock: d.notifyLowStock ?? true,
    notify_qc_failures: d.notifyQcFailures ?? true,
    notify_icloud_locked: d.notifyIcloudLocked ?? true,
    notify_dwf_overdue: d.notifyDwfOverdue ?? true,
    created_at: d.createdAt,
    updated_at: d.updatedAt,
  })

  const arrayFields = [
    ["technicians", "settings_technicians"],
    ["suppliers", "settings_suppliers"],
    ["soldToChannels", "settings_sold_to_channels"],
    ["templateCategories", "settings_template_categories"],
    ["employeeRoles", "settings_employee_roles"],
    ["qcChecklistLabels", "settings_qc_checklist_labels"],
    ["hiddenStatuses", "settings_hidden_statuses"],
    ["hiddenGrades", "settings_hidden_grades"],
    ["hiddenDataWipeStatuses", "settings_hidden_data_wipe_statuses"],
    ["hiddenWarrantyStatuses", "settings_hidden_warranty_statuses"],
  ]
  for (const [field, table] of arrayFields) {
    const values = (d[field] ?? []).map((value) => ({ value }))
    await replaceChildRows(pgc, table, "setting_id", "singleton", values)
  }

  await pgc.query("DELETE FROM settings_status_labels WHERE setting_id = $1", ["singleton"])
  for (const [key, value] of Object.entries(d.statusLabels ?? {})) {
    await pgc.query("INSERT INTO settings_status_labels (setting_id, key, value) VALUES ($1, $2, $3)", [
      "singleton",
      key,
      value,
    ])
  }

  return 1
}

async function migrateEmployees(pgc) {
  const docs = await Employee.find().lean()
  for (const d of docs) {
    await upsertRow(pgc, "employees", {
      id: d.id,
      name: d.name,
      role: d.role ?? "Technician",
      email: d.email ?? null,
      phone: d.phone ?? null,
      status: d.status ?? "Active",
      date_joined: d.dateJoined ?? null,
      notes: d.notes ?? null,
      created_at: d.createdAt,
      updated_at: d.updatedAt,
    })
  }
  return docs.length
}

async function migrateTemplates(pgc) {
  const docs = await Template.find().lean()
  for (const d of docs) {
    await upsertRow(pgc, "templates", {
      id: d.id,
      title: d.title,
      content: d.content,
      category: d.category ?? "General",
      created_by: d.createdBy ?? null,
      created_at: d.createdAt,
      updated_at: d.updatedAt,
    })
  }
  return docs.length
}

async function migratePurchaseOrders(pgc) {
  const docs = await PurchaseOrder.find().lean()
  for (const d of docs) {
    const status = PURCHASE_ORDER_STATUSES.has(d.status) ? d.status : "pending"
    await upsertRow(pgc, "purchase_orders", {
      id: d.id,
      po_number: d.poNumber,
      supplier: d.supplier,
      status,
      order_date: d.orderDate,
      expected_date: d.expectedDate ?? null,
      received_date: d.receivedDate ?? null,
      expected_quantity: d.expectedQuantity ?? 1,
      expected_cost: d.expectedCost ?? 0,
      notes: d.notes ?? null,
      created_at: d.createdAt,
      updated_at: d.updatedAt,
    })
  }
  return docs.length
}

async function migrateParts(pgc) {
  const docs = await Part.find().lean()
  for (const d of docs) {
    await upsertRow(pgc, "parts", {
      id: d.id,
      name: d.name,
      sku: d.sku ?? null,
      category: d.category ?? null,
      quantity_in_stock: d.quantityInStock ?? 0,
      reorder_level: d.reorderLevel ?? 5,
      unit_cost: d.unitCost ?? 0,
      supplier: d.supplier ?? null,
      notes: d.notes ?? null,
      created_at: d.createdAt,
      updated_at: d.updatedAt,
    })
    const usageRows = (d.usageLog ?? []).map((u) => ({
      id: u.id,
      date: u.date,
      quantity: u.quantity,
      device_ref: u.deviceRef ?? null,
      note: u.note ?? null,
    }))
    await replaceChildRows(pgc, "part_usage_log", "part_id", d.id, usageRows)
  }
  return docs.length
}

async function migrateOrders(pgc) {
  const docs = await Order.find().lean()
  for (const d of docs) {
    await upsertRow(pgc, "orders", {
      id: d.id,
      site: d.site,
      order_id: d.orderId,
      sku: d.sku ?? null,
      product: d.product ?? null,
      date: d.date ?? null,
      quantity: d.quantity ?? 1,
      cost_price: d.costPrice ?? 0,
      selling_price: d.sellingPrice ?? 0,
      ebay_fee: d.ebayFee ?? 0,
      ad_fee: d.adFee ?? 0,
      delivery_cost: d.deliveryCost ?? 0,
      revenue: d.revenue ?? 0,
      profit: d.profit ?? 0,
      margin: d.margin ?? 0,
      status: d.status ?? "Pending",
      courier_scanned: d.courierScanned ?? "No",
      tracking_no: d.trackingNo ?? null,
      notes: d.notes ?? null,
      employee_name: d.employeeName ?? null,
      created_at: d.createdAt,
      updated_at: d.updatedAt,
    })
  }
  return docs.length
}

// Mongo allows a decimal battery reading; the Postgres column is `integer` - round
// rather than let the insert fail or silently truncate via driver coercion.
function roundBatteryHealth(value) {
  return value === undefined || value === null ? null : Math.round(value)
}

async function migrateDevices(pgc) {
  const docs = await Device.find().lean()
  for (const d of docs) {
    await upsertRow(pgc, "devices", {
      id: d.id,
      sku: d.sku,
      imei: d.imei,
      batch_no: d.batchNo ?? null,
      purchase_order_id: d.purchaseOrderId ?? null,
      entered_by: d.enteredBy ?? null,
      data_wipe_status: d.dataWipeStatus,
      data_wipe_deadline: d.dataWipeDeadline ?? null,
      data_wipe_date: d.dataWipeDate ?? null,
      manufacturer: d.manufacturer,
      model: d.model,
      capacity: d.capacity ?? null,
      colour: d.colour ?? null,
      battery_health: roundBatteryHealth(d.batteryHealth),
      quantity: d.quantity ?? 1,
      purchase_price: d.purchasePrice ?? 0,
      additional_cost: d.additionalCost ?? 0,
      supplier: d.supplier ?? null,
      purchase_date: d.purchaseDate ?? null,
      fault_mentioned: d.faultMentioned ?? null,
      fault_identified: d.faultIdentified ?? null,
      further_notes: d.furtherNotes ?? null,
      action: d.action ?? null,
      grade_screen: d.grade?.screen ?? null,
      grade_body: d.grade?.body ?? null,
      status: d.status ?? "intake",
      icloud_status: d.icloudStatus ?? "UNLOCKED",
      warranty: d.warranty ?? "Out of Warranty",
      assigned_technician: d.assignedTechnician ?? null,
      repair_parts_cost: d.repairPartsCost ?? 0,
      repair_labour_cost: d.repairLabourCost ?? 0,
      qc_result: d.qcResult ?? "Pending",
      qc_notes: d.qcNotes ?? null,
      ebay_listing_id: d.ebayListingId ?? null,
      ebay_listing_url: d.ebayListingUrl ?? null,
      date_listed: d.dateListed ?? null,
      date_sold: d.dateSold ?? null,
      sale_price: d.salePrice ?? null,
      sold_to: d.soldTo ?? null,
      customer_name: d.customerName ?? null,
      tracking_number: d.trackingNumber ?? null,
      return_details: d.returnDetails ?? null,
      image_url: d.imageUrl ?? null,
      created_at: d.createdAt,
      updated_at: d.updatedAt,
    })

    const partsUsedRows = (d.partsUsed ?? []).map((value) => ({ value }))
    await replaceChildRows(pgc, "device_parts_used", "device_id", d.id, partsUsedRows)

    const timelineRows = (d.repairTimeline ?? []).map((e) => ({
      id: e.id,
      date: e.date,
      label: e.label,
      technician: e.technician ?? null,
      note: e.note ?? null,
      cost: e.cost ?? null,
      returned_date: e.returnedDate ?? null,
    }))
    await replaceChildRows(pgc, "device_repair_timeline", "device_id", d.id, timelineRows)

    const qcRows = (d.qcChecklist ?? []).map((q) => ({
      id: q.id,
      label: q.label,
      passed: q.passed ?? null,
    }))
    await replaceChildRows(pgc, "device_qc_checklist", "device_id", d.id, qcRows)
  }
  return docs.length
}

async function migrateAlerts(pgc) {
  const docs = await Alert.find().lean()
  for (const d of docs) {
    await upsertRow(pgc, "alerts", {
      id: d.id,
      title: d.title,
      subtitle: d.subtitle ?? null,
      icon: d.icon ?? "info",
      created_by: d.createdBy ?? null,
      created_at: d.createdAt,
      updated_at: d.updatedAt,
    })
  }
  return docs.length
}

async function migrateNotes(pgc) {
  const docs = await Note.find().lean()
  for (const d of docs) {
    await upsertRow(pgc, "notes", {
      id: d.id,
      title: d.title,
      content: d.content,
      created_by: d.createdBy ?? null,
      created_at: d.createdAt,
      updated_at: d.updatedAt,
    })
  }
  return docs.length
}

async function migrateTasks(pgc) {
  const docs = await Task.find().lean()
  for (const d of docs) {
    await upsertRow(pgc, "tasks", {
      id: d.id,
      title: d.title,
      description: d.description ?? null,
      assigned_to_id: d.assignedToId,
      assigned_to_name: d.assignedToName,
      assigned_by_name: d.assignedByName,
      due_date: d.dueDate ?? null,
      status: d.status ?? "Pending",
      priority: d.priority ?? "Medium",
      created_at: d.createdAt,
      updated_at: d.updatedAt,
    })
  }
  return docs.length
}

async function main() {
  await connectDB()
  const pgc = pgClientFromEnv()
  await pgc.connect()

  // Order matters for a couple of these only in that settings/employees/etc have no
  // FK dependency on anything else, and devices/parts are the two with child tables -
  // otherwise every migrate* function is independent and could run in any order.
  const results = {}
  try {
    results.settings = await migrateSettings(pgc)
    results.users = await migrateUsers(pgc)
    results.employees = await migrateEmployees(pgc)
    results.templates = await migrateTemplates(pgc)
    results.purchaseOrders = await migratePurchaseOrders(pgc)
    results.parts = await migrateParts(pgc)
    results.orders = await migrateOrders(pgc)
    results.devices = await migrateDevices(pgc)
    results.notes = await migrateNotes(pgc)
    results.tasks = await migrateTasks(pgc)
    results.alerts = await migrateAlerts(pgc)
  } finally {
    await pgc.end()
    await (await import("mongoose")).default.disconnect()
  }

  console.log("\nMigration summary (documents read from Mongo / rows upserted into Postgres):")
  for (const [resource, count] of Object.entries(results)) {
    console.log(`  ${resource.padEnd(14)} ${count}`)
  }
  console.log("\nVerify these counts match `db.<collection>.countDocuments()` in Mongo for each resource.")
}

main().catch((err) => {
  console.error("Migration failed:", err)
  process.exit(1)
})
