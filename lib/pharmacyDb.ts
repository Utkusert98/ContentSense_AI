import Database from "better-sqlite3";
import path from "path";

const DB_PATH = path.join(process.cwd(), "prisma", "pharmacy.db");

let db: Database.Database;

function getDb(): Database.Database {
  if (!db) {
    db = new Database(DB_PATH);
    db.pragma("journal_mode = WAL");
    initTables(db);
    migrate(db);
  }
  return db;
}

function initTables(db: Database.Database) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS pharmacy_users (
      id TEXT PRIMARY KEY,
      pharmacyName TEXT NOT NULL,
      pharmacistName TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL,
      isOpeningPharmacy INTEGER DEFAULT 0,
      createdAt TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS pharmacy_transactions (
      id TEXT PRIMARY KEY,
      userId TEXT NOT NULL,
      type TEXT NOT NULL,
      category TEXT NOT NULL,
      description TEXT NOT NULL,
      amount REAL NOT NULL,
      date TEXT NOT NULL,
      notes TEXT DEFAULT '',
      isInstallment INTEGER DEFAULT 0,
      installmentCount INTEGER DEFAULT 1,
      installmentIndex INTEGER DEFAULT 1,
      parentId TEXT DEFAULT '',
      createdAt TEXT NOT NULL,
      updatedAt TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS pharmacy_stock (
      id TEXT PRIMARY KEY,
      userId TEXT NOT NULL,
      name TEXT NOT NULL,
      barcode TEXT DEFAULT '',
      category TEXT DEFAULT 'Genel',
      quantity INTEGER DEFAULT 0,
      unit TEXT DEFAULT 'kutu',
      buyPrice REAL DEFAULT 0,
      sellPrice REAL DEFAULT 0,
      minStock INTEGER DEFAULT 5,
      expiryDate TEXT DEFAULT '',
      notes TEXT DEFAULT '',
      createdAt TEXT NOT NULL,
      updatedAt TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS pharmacy_prescriptions (
      id TEXT PRIMARY KEY,
      userId TEXT NOT NULL,
      patientName TEXT NOT NULL,
      tcNo TEXT DEFAULT '',
      doctorName TEXT DEFAULT '',
      prescDate TEXT NOT NULL,
      items TEXT NOT NULL,
      totalAmount REAL DEFAULT 0,
      sgkAmount REAL DEFAULT 0,
      patientPays REAL DEFAULT 0,
      status TEXT DEFAULT 'beklemede',
      notes TEXT DEFAULT '',
      prescriptionGroup TEXT DEFAULT 'B Grubu',
      invoiceDate TEXT DEFAULT '',
      dueDate TEXT DEFAULT '',
      createdAt TEXT NOT NULL,
      updatedAt TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS pharmacy_files (
      id TEXT PRIMARY KEY,
      userId TEXT NOT NULL,
      transactionId TEXT,
      fileName TEXT NOT NULL,
      fileType TEXT NOT NULL,
      fileSize INTEGER DEFAULT 0,
      filePath TEXT NOT NULL,
      parsedData TEXT DEFAULT '',
      createdAt TEXT NOT NULL
    );
  `);
}

function migrate(db: Database.Database) {
  const addCol = (table: string, col: string, def: string) => {
    try { db.exec(`ALTER TABLE ${table} ADD COLUMN ${col} ${def}`); } catch {}
  };
  addCol("pharmacy_transactions", "isInstallment", "INTEGER DEFAULT 0");
  addCol("pharmacy_transactions", "installmentCount", "INTEGER DEFAULT 1");
  addCol("pharmacy_transactions", "installmentIndex", "INTEGER DEFAULT 1");
  addCol("pharmacy_transactions", "parentId", "TEXT DEFAULT ''");
  addCol("pharmacy_prescriptions", "prescriptionGroup", "TEXT DEFAULT 'B Grubu'");
  addCol("pharmacy_prescriptions", "invoiceDate", "TEXT DEFAULT ''");
  addCol("pharmacy_prescriptions", "dueDate", "TEXT DEFAULT ''");
}

function cuid(): string {
  return `c${Date.now().toString(36)}${Math.random().toString(36).substring(2, 9)}`;
}

function now(): string {
  return new Date().toISOString();
}

// ── PHARMACY USERS ───────────────────────────────────────────

export type PharmacyUser = {
  id: string;
  pharmacyName: string;
  pharmacistName: string;
  email: string;
  password: string;
  isOpeningPharmacy: number;
  createdAt: string;
};

export function findUserByEmail(email: string): PharmacyUser | undefined {
  const db = getDb();
  return db.prepare("SELECT * FROM pharmacy_users WHERE email = ?").get(email) as PharmacyUser | undefined;
}

export function findUserById(id: string): PharmacyUser | undefined {
  const db = getDb();
  return db.prepare("SELECT * FROM pharmacy_users WHERE id = ?").get(id) as PharmacyUser | undefined;
}

export function createUser(data: Omit<PharmacyUser, "id" | "createdAt">): PharmacyUser {
  const db = getDb();
  const id = cuid();
  const ts = now();
  db.prepare(
    `INSERT INTO pharmacy_users (id, pharmacyName, pharmacistName, email, password, isOpeningPharmacy, createdAt)
     VALUES (?, ?, ?, ?, ?, ?, ?)`
  ).run(id, data.pharmacyName, data.pharmacistName, data.email, data.password, data.isOpeningPharmacy ? 1 : 0, ts);
  return findUserById(id)!;
}

export function updateUserProfile(id: string, data: Partial<Pick<PharmacyUser, "pharmacyName" | "pharmacistName" | "isOpeningPharmacy">>): void {
  const db = getDb();
  if (data.pharmacyName !== undefined) db.prepare("UPDATE pharmacy_users SET pharmacyName=? WHERE id=?").run(data.pharmacyName, id);
  if (data.pharmacistName !== undefined) db.prepare("UPDATE pharmacy_users SET pharmacistName=? WHERE id=?").run(data.pharmacistName, id);
  if (data.isOpeningPharmacy !== undefined) db.prepare("UPDATE pharmacy_users SET isOpeningPharmacy=? WHERE id=?").run(data.isOpeningPharmacy ? 1 : 0, id);
}

// ── TRANSACTIONS ─────────────────────────────────────────────

export type Transaction = {
  id: string;
  userId: string;
  type: "gelir" | "gider";
  category: string;
  description: string;
  amount: number;
  date: string;
  notes: string;
  isInstallment: number;
  installmentCount: number;
  installmentIndex: number;
  parentId: string;
  createdAt: string;
  updatedAt: string;
  files?: PharmacyFile[];
};

export function getTransactions(userId: string): Transaction[] {
  const db = getDb();
  const rows = db.prepare("SELECT * FROM pharmacy_transactions WHERE userId = ? ORDER BY date DESC").all(userId) as Transaction[];
  return rows.map((r) => ({ ...r, files: getFilesByTransaction(r.id) }));
}

export function getTransactionById(id: string): Transaction | undefined {
  const db = getDb();
  const row = db.prepare("SELECT * FROM pharmacy_transactions WHERE id = ?").get(id) as Transaction | undefined;
  if (!row) return undefined;
  return { ...row, files: getFilesByTransaction(id) };
}

export function createTransaction(data: Omit<Transaction, "id" | "createdAt" | "updatedAt" | "files">): Transaction {
  const db = getDb();
  const id = cuid();
  const ts = now();
  db.prepare(
    `INSERT INTO pharmacy_transactions (id, userId, type, category, description, amount, date, notes, isInstallment, installmentCount, installmentIndex, parentId, createdAt, updatedAt)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(id, data.userId, data.type, data.category, data.description, data.amount, data.date, data.notes || "", data.isInstallment || 0, data.installmentCount || 1, data.installmentIndex || 1, data.parentId || "", ts, ts);
  return getTransactionById(id)!;
}

export function createInstallmentTransactions(
  userId: string, category: string, description: string,
  totalAmount: number, startDate: string, installmentCount: number, notes: string
): Transaction[] {
  const parentId = cuid();
  const results: Transaction[] = [];
  const perInstallment = totalAmount / installmentCount;

  for (let i = 0; i < installmentCount; i++) {
    const d = new Date(startDate);
    d.setMonth(d.getMonth() + i);
    const t = createTransaction({
      userId, type: "gelir", category,
      description: `${description} (${i + 1}/${installmentCount}. Taksit)`,
      amount: perInstallment,
      date: d.toISOString().split("T")[0],
      notes,
      isInstallment: 1,
      installmentCount,
      installmentIndex: i + 1,
      parentId,
    });
    results.push(t);
  }
  return results;
}

export function updateTransaction(id: string, data: Partial<Omit<Transaction, "id" | "userId" | "createdAt">>): Transaction | undefined {
  const db = getDb();
  const existing = getTransactionById(id);
  if (!existing) return undefined;
  const merged = { ...existing, ...data, updatedAt: now() };
  db.prepare(
    `UPDATE pharmacy_transactions SET type=?, category=?, description=?, amount=?, date=?, notes=?, updatedAt=? WHERE id=?`
  ).run(merged.type, merged.category, merged.description, merged.amount, merged.date, merged.notes, merged.updatedAt, id);
  return getTransactionById(id);
}

export function deleteTransaction(id: string): boolean {
  const db = getDb();
  const result = db.prepare("DELETE FROM pharmacy_transactions WHERE id = ?").run(id);
  return result.changes > 0;
}

// ── STOCK ────────────────────────────────────────────────────

export type StockItem = {
  id: string; userId: string; name: string; barcode: string; category: string;
  quantity: number; unit: string; buyPrice: number; sellPrice: number;
  minStock: number; expiryDate: string; notes: string; createdAt: string; updatedAt: string;
};

export function getStock(userId: string): StockItem[] {
  const db = getDb();
  return db.prepare("SELECT * FROM pharmacy_stock WHERE userId = ? ORDER BY name ASC").all(userId) as StockItem[];
}

export function getStockById(id: string): StockItem | undefined {
  const db = getDb();
  return db.prepare("SELECT * FROM pharmacy_stock WHERE id = ?").get(id) as StockItem | undefined;
}

export function createStockItem(data: Omit<StockItem, "id" | "createdAt" | "updatedAt">): StockItem {
  const db = getDb();
  const id = cuid();
  const ts = now();
  db.prepare(
    `INSERT INTO pharmacy_stock (id, userId, name, barcode, category, quantity, unit, buyPrice, sellPrice, minStock, expiryDate, notes, createdAt, updatedAt)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(id, data.userId, data.name, data.barcode || "", data.category || "Genel", data.quantity || 0, data.unit || "kutu", data.buyPrice || 0, data.sellPrice || 0, data.minStock || 5, data.expiryDate || "", data.notes || "", ts, ts);
  return getStockById(id)!;
}

export function updateStockItem(id: string, data: Partial<Omit<StockItem, "id" | "userId" | "createdAt">>): StockItem | undefined {
  const db = getDb();
  const existing = getStockById(id);
  if (!existing) return undefined;
  const merged = { ...existing, ...data, updatedAt: now() };
  db.prepare(
    `UPDATE pharmacy_stock SET name=?, barcode=?, category=?, quantity=?, unit=?, buyPrice=?, sellPrice=?, minStock=?, expiryDate=?, notes=?, updatedAt=? WHERE id=?`
  ).run(merged.name, merged.barcode, merged.category, merged.quantity, merged.unit, merged.buyPrice, merged.sellPrice, merged.minStock, merged.expiryDate, merged.notes, merged.updatedAt, id);
  return getStockById(id);
}

export function deleteStockItem(id: string): boolean {
  const db = getDb();
  return db.prepare("DELETE FROM pharmacy_stock WHERE id = ?").run(id).changes > 0;
}

// ── PRESCRIPTIONS ────────────────────────────────────────────

export type Prescription = {
  id: string; userId: string; patientName: string; tcNo: string;
  doctorName: string; prescDate: string; items: string;
  totalAmount: number; sgkAmount: number; patientPays: number;
  status: string; notes: string;
  prescriptionGroup: string;
  invoiceDate: string;
  dueDate: string;
  createdAt: string; updatedAt: string;
};

export function getPrescriptions(userId: string): Prescription[] {
  const db = getDb();
  return db.prepare("SELECT * FROM pharmacy_prescriptions WHERE userId = ? ORDER BY prescDate DESC").all(userId) as Prescription[];
}

export function getPrescriptionById(id: string): Prescription | undefined {
  const db = getDb();
  return db.prepare("SELECT * FROM pharmacy_prescriptions WHERE id = ?").get(id) as Prescription | undefined;
}

export function createPrescription(data: Omit<Prescription, "id" | "createdAt" | "updatedAt">): Prescription {
  const db = getDb();
  const id = cuid();
  const ts = now();
  db.prepare(
    `INSERT INTO pharmacy_prescriptions (id, userId, patientName, tcNo, doctorName, prescDate, items, totalAmount, sgkAmount, patientPays, status, notes, prescriptionGroup, invoiceDate, dueDate, createdAt, updatedAt)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(id, data.userId, data.patientName, data.tcNo || "", data.doctorName || "", data.prescDate, data.items || "[]", data.totalAmount || 0, data.sgkAmount || 0, data.patientPays || 0, data.status || "beklemede", data.notes || "", data.prescriptionGroup || "B Grubu", data.invoiceDate || "", data.dueDate || "", ts, ts);
  return getPrescriptionById(id)!;
}

export function updatePrescription(id: string, data: Partial<Omit<Prescription, "id" | "userId" | "createdAt">>): Prescription | undefined {
  const db = getDb();
  const existing = getPrescriptionById(id);
  if (!existing) return undefined;
  const merged = { ...existing, ...data, updatedAt: now() };
  db.prepare(
    `UPDATE pharmacy_prescriptions SET patientName=?, tcNo=?, doctorName=?, prescDate=?, items=?, totalAmount=?, sgkAmount=?, patientPays=?, status=?, notes=?, prescriptionGroup=?, invoiceDate=?, dueDate=?, updatedAt=? WHERE id=?`
  ).run(merged.patientName, merged.tcNo, merged.doctorName, merged.prescDate, merged.items, merged.totalAmount, merged.sgkAmount, merged.patientPays, merged.status, merged.notes, merged.prescriptionGroup, merged.invoiceDate, merged.dueDate, merged.updatedAt, id);
  return getPrescriptionById(id);
}

export function deletePrescription(id: string): boolean {
  const db = getDb();
  return db.prepare("DELETE FROM pharmacy_prescriptions WHERE id = ?").run(id).changes > 0;
}

// ── FILES ────────────────────────────────────────────────────

export type PharmacyFile = {
  id: string; userId: string; transactionId: string | null;
  fileName: string; fileType: string; fileSize: number;
  filePath: string; parsedData: string; createdAt: string;
};

export function getFilesByTransaction(transactionId: string): PharmacyFile[] {
  const db = getDb();
  return db.prepare("SELECT * FROM pharmacy_files WHERE transactionId = ?").all(transactionId) as PharmacyFile[];
}

export function getFilesByUser(userId: string): PharmacyFile[] {
  const db = getDb();
  return db.prepare("SELECT * FROM pharmacy_files WHERE userId = ? ORDER BY createdAt DESC").all(userId) as PharmacyFile[];
}

export function createFile(data: Omit<PharmacyFile, "id" | "createdAt">): PharmacyFile {
  const db = getDb();
  const id = cuid();
  const ts = now();
  db.prepare(
    `INSERT INTO pharmacy_files (id, userId, transactionId, fileName, fileType, fileSize, filePath, parsedData, createdAt)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(id, data.userId, data.transactionId || null, data.fileName, data.fileType, data.fileSize || 0, data.filePath, data.parsedData || "", ts);
  return db.prepare("SELECT * FROM pharmacy_files WHERE id = ?").get(id) as PharmacyFile;
}

export function deleteFile(id: string): boolean {
  const db = getDb();
  return db.prepare("DELETE FROM pharmacy_files WHERE id = ?").run(id).changes > 0;
}

// ── DASHBOARD SUMMARY ────────────────────────────────────────

export function getDashboardSummary(userId: string) {
  const db = getDb();

  const totalIncome = (db.prepare("SELECT COALESCE(SUM(amount), 0) as total FROM pharmacy_transactions WHERE userId = ? AND type = 'gelir'").get(userId) as any).total as number;
  const totalExpense = (db.prepare("SELECT COALESCE(SUM(amount), 0) as total FROM pharmacy_transactions WHERE userId = ? AND type = 'gider'").get(userId) as any).total as number;
  const totalStockValue = (db.prepare("SELECT COALESCE(SUM(quantity * sellPrice), 0) as total FROM pharmacy_stock WHERE userId = ?").get(userId) as any).total as number;
  const prescriptionCount = (db.prepare("SELECT COUNT(*) as count FROM pharmacy_prescriptions WHERE userId = ?").get(userId) as any).count as number;
  const lowStockItems = db.prepare("SELECT * FROM pharmacy_stock WHERE userId = ? AND quantity <= minStock ORDER BY quantity ASC LIMIT 5").all(userId) as StockItem[];
  const recentTransactions = db.prepare("SELECT * FROM pharmacy_transactions WHERE userId = ? ORDER BY createdAt DESC LIMIT 5").all(userId) as Transaction[];

  // Upcoming due prescriptions (within 30 days)
  const today = new Date().toISOString().split("T")[0];
  const in30 = new Date(Date.now() + 30 * 86400000).toISOString().split("T")[0];
  const upcomingDue = db.prepare(
    "SELECT * FROM pharmacy_prescriptions WHERE userId = ? AND dueDate != '' AND dueDate >= ? AND dueDate <= ? ORDER BY dueDate ASC LIMIT 5"
  ).all(userId, today, in30) as Prescription[];

  const monthlyData: { month: string; gelir: number; gider: number }[] = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date();
    d.setMonth(d.getMonth() - i);
    const yearMonth = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    const label = d.toLocaleDateString("tr-TR", { month: "short", year: "2-digit" });
    const gelir = (db.prepare("SELECT COALESCE(SUM(amount), 0) as total FROM pharmacy_transactions WHERE userId = ? AND type = 'gelir' AND date LIKE ?").get(userId, `${yearMonth}%`) as any).total as number;
    const gider = (db.prepare("SELECT COALESCE(SUM(amount), 0) as total FROM pharmacy_transactions WHERE userId = ? AND type = 'gider' AND date LIKE ?").get(userId, `${yearMonth}%`) as any).total as number;
    monthlyData.push({ month: label, gelir, gider });
  }

  const expenseByCategory = db.prepare(
    "SELECT category, COALESCE(SUM(amount), 0) as total FROM pharmacy_transactions WHERE userId = ? AND type = 'gider' GROUP BY category ORDER BY total DESC LIMIT 8"
  ).all(userId) as { category: string; total: number }[];

  const incomeByCategory = db.prepare(
    "SELECT category, COALESCE(SUM(amount), 0) as total FROM pharmacy_transactions WHERE userId = ? AND type = 'gelir' GROUP BY category ORDER BY total DESC LIMIT 8"
  ).all(userId) as { category: string; total: number }[];

  return {
    totalIncome, totalExpense, netBalance: totalIncome - totalExpense,
    totalStockValue, prescriptionCount,
    lowStockItems, recentTransactions, upcomingDue,
    monthlyData, expenseByCategory, incomeByCategory,
  };
}
