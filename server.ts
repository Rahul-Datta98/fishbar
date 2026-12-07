import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = Number(process.env.PORT || 3000);
const DATA_FILE = path.resolve(__dirname, '.fishbar-pos-store.json');

interface PersistedState {
  orders: Array<Record<string, unknown>>;
  settings: Record<string, unknown> | null;
  serviceState: Record<string, unknown> | null;
}

const memoryStore: PersistedState = {
  orders: [],
  settings: null,
  serviceState: null,
};

function loadStoreFromDisk(): PersistedState {
  try {
    if (fs.existsSync(DATA_FILE)) {
      const raw = fs.readFileSync(DATA_FILE, 'utf-8');
      const parsed = JSON.parse(raw) as Partial<PersistedState>;
      memoryStore.orders = Array.isArray(parsed.orders) ? parsed.orders : [];
      memoryStore.settings =
        parsed.settings && typeof parsed.settings === 'object' ? parsed.settings : null;
      memoryStore.serviceState =
        parsed.serviceState && typeof parsed.serviceState === 'object'
          ? parsed.serviceState
          : null;
    }
  } catch {
    // Fallback cleanly to in-memory store
  }
  return memoryStore;
}

function saveStoreToDisk(): void {
  try {
    fs.writeFileSync(DATA_FILE, JSON.stringify(memoryStore, null, 2), 'utf-8');
  } catch {
    // Graceful no-op if container filesystem is read-only
  }
}

loadStoreFromDisk();

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  // Health Check
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'fish-bar-whatsapp-pos', ordersCount: memoryStore.orders.length });
  });

  // Get All Delivery Orders
  app.get('/api/orders', (_req, res) => {
    res.json({ orders: memoryStore.orders });
  });

  // Create Delivery Order & KOT
  app.post('/api/orders', (req, res) => {
    const order = req.body as Record<string, unknown> | undefined;
    if (
      !order ||
      typeof order.id !== 'string' ||
      typeof order.billNumber !== 'string' ||
      !Array.isArray(order.items)
    ) {
      res.status(400).json({ error: 'Invalid delivery order payload.' });
      return;
    }

    const exists = memoryStore.orders.some((o) => o.id === order.id);
    if (!exists) {
      memoryStore.orders = [order, ...memoryStore.orders].slice(0, 200);
      saveStoreToDisk();
    }
    res.status(201).json({ order });
  });

  // Bootstrap initial seed orders once if store is empty
  app.post('/api/orders/bootstrap', (req, res) => {
    const incoming = (req.body as { orders?: Array<Record<string, unknown>> } | undefined)?.orders;
    if (!Array.isArray(incoming)) {
      res.status(400).json({ error: 'Invalid bootstrap orders payload.' });
      return;
    }
    if (memoryStore.orders.length === 0 && incoming.length > 0) {
      memoryStore.orders = incoming.slice(0, 200);
      saveStoreToDisk();
    }
    res.json({ orders: memoryStore.orders });
  });

  // Update Order Status / Payment / Rider / WhatsApp Count
  app.patch('/api/orders/:id', (req, res) => {
    const orderId = req.params.id;
    const patch = (req.body || {}) as Record<string, unknown>;
    const idx = memoryStore.orders.findIndex((o) => o.id === orderId);
    if (idx === -1) {
      res.status(404).json({ error: 'Order not found.' });
      return;
    }

    const existing = memoryStore.orders[idx];
    const existingCustomer =
      existing.customer && typeof existing.customer === 'object'
        ? (existing.customer as Record<string, unknown>)
        : {};

    const updated = {
      ...existing,
      ...(typeof patch.status === 'string' ? { status: patch.status } : {}),
      ...(typeof patch.paymentStatus === 'string' ? { paymentStatus: patch.paymentStatus } : {}),
      ...(typeof patch.whatsappSentCount === 'number'
        ? { whatsappSentCount: patch.whatsappSentCount }
        : {}),
      ...(typeof patch.riderName === 'string'
        ? { customer: { ...existingCustomer, riderName: patch.riderName } }
        : {}),
      updatedAt: new Date().toISOString(),
    };

    memoryStore.orders[idx] = updated;
    saveStoreToDisk();
    res.json({ order: updated });
  });

  // Store WhatsApp & GST Billing Settings
  app.get('/api/settings', (_req, res) => {
    res.json({ settings: memoryStore.settings });
  });

  app.put('/api/settings', (req, res) => {
    const nextSettings = req.body as Record<string, unknown> | undefined;
    if (!nextSettings || typeof nextSettings.whatsappNumber !== 'string') {
      res.status(400).json({ error: 'Invalid settings payload.' });
      return;
    }
    memoryStore.settings = nextSettings;
    saveStoreToDisk();
    res.json({ settings: memoryStore.settings });
  });

  // Petpooja Service System State (Tables, KDS KOT Tickets, Menu 86 Availability)
  app.get('/api/service-state', (_req, res) => {
    res.json({ serviceState: memoryStore.serviceState });
  });

  app.put('/api/service-state', (req, res) => {
    const nextState = req.body as Record<string, unknown> | undefined;
    if (!nextState || typeof nextState !== 'object') {
      res.status(400).json({ error: 'Invalid service state payload.' });
      return;
    }
    memoryStore.serviceState = nextState;
    saveStoreToDisk();
    res.json({ serviceState: memoryStore.serviceState });
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Fish Bar server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
