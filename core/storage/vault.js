(function () {
  const UI = window.AtelierUI;
  const Source = window.AtelierSource;
  const STORAGE_KEY = "atelier-marea-showroom-v1";
  const FILES = {
    gallery: "./data/gallery.json",
    accounts: "./data/accounts.json",
    orders: "./data/orders.json"
  };
  const API = {
    gallery: "./api/gallery",
    accounts: "./api/accounts",
    orders: "./api/orders"
  };

  const memory = {
    state: null
  };

  const remote = {
    supported:
      (window.location.protocol === "http:" || window.location.protocol === "https:") &&
      typeof window.fetch === "function",
    galleryOnline: false,
    accountsOnline: false,
    ordersOnline: false
  };

  let initPromise = null;

  function clone(value) {
    return UI.clone(value);
  }

  function storageReady() {
    try {
      const key = "__atelier_probe__";
      window.localStorage.setItem(key, "1");
      window.localStorage.removeItem(key);
      return true;
    } catch (error) {
      return false;
    }
  }

  function readLocal() {
    if (!storageReady()) {
      return memory.state ? clone(memory.state) : null;
    }

    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (error) {
      return null;
    }
  }

  function writeLocal(state) {
    const snapshot = clone(state);
    if (storageReady()) {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(snapshot));
    } else {
      memory.state = snapshot;
    }
  }

  async function readJson(url) {
    const response = await window.fetch(url, {
      headers: { Accept: "application/json" },
      cache: "no-store"
    });
    if (!response.ok) {
      throw new Error("Cannot load " + url);
    }
    return response.json();
  }

  async function writeJson(url, payload) {
    if (!remote.supported) {
      return false;
    }

    try {
      const response = await window.fetch(url, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify(payload)
      });
      return response.ok;
    } catch (error) {
      return false;
    }
  }

  function normalizeAccount(account) {
    return {
      id: account.id || UI.createId("account"),
      role: account.role === "admin" ? "admin" : "buyer",
      name: account.name || "Новый покупатель",
      email: String(account.email || "").trim().toLowerCase(),
      password: String(account.password || ""),
      phone: String(account.phone || "").trim(),
      city: String(account.city || "").trim(),
      createdAt: account.createdAt || new Date().toISOString()
    };
  }

  function normalizeOrder(order) {
    return {
      id: order.id || UI.createId("order"),
      paintingId: order.paintingId || "",
      customerUserId: order.customerUserId || "",
      customerName: order.customerName || "",
      phone: String(order.phone || "").trim(),
      city: String(order.city || "").trim(),
      note: String(order.note || "").trim(),
      status: order.status || "new",
      createdAt: order.createdAt || new Date().toISOString()
    };
  }

  function normalizePainting(painting) {
    return {
      id: painting.id || UI.createId("painting"),
      title: painting.title || "Без названия",
      artist: painting.artist || "",
      style: painting.style || "abstract",
      year: Number(painting.year || new Date().getFullYear()),
      size: painting.size || "",
      price: Number(painting.price || 0),
      status: painting.status || "available",
      featured: Boolean(painting.featured),
      medium: painting.medium || "",
      summary: painting.summary || "",
      description: painting.description || "",
      image: painting.image || ""
    };
  }

  function normalizeGallery(gallery) {
    const next = clone(gallery || Source.createBaseData());
    next.paintings = (next.paintings || []).map(normalizePainting);
    return next;
  }

  async function loadGallery() {
    if (remote.supported) {
      try {
        const apiData = await readJson(API.gallery);
        if (apiData && typeof apiData === "object") {
          remote.galleryOnline = true;
          return normalizeGallery(apiData);
        }
      } catch (error) {
        remote.galleryOnline = false;
      }
    }

    const local = readLocal();
    if (local && local.gallery) {
      return normalizeGallery(local.gallery);
    }

    try {
      return normalizeGallery(await readJson(FILES.gallery));
    } catch (error) {
      return normalizeGallery(Source.createBaseData());
    }
  }

  async function loadArray(name, normalizer) {
    if (remote.supported) {
      try {
        const apiData = await readJson(API[name]);
        if (Array.isArray(apiData)) {
          remote[name + "Online"] = true;
          return apiData.map(normalizer);
        }
      } catch (error) {
        remote[name + "Online"] = false;
      }
    }

    const local = readLocal();
    if (local && Array.isArray(local[name])) {
      return local[name].map(normalizer);
    }

    try {
      const fileData = await readJson(FILES[name]);
      return Array.isArray(fileData) ? fileData.map(normalizer) : [];
    } catch (error) {
      return [];
    }
  }

  async function init() {
    if (initPromise) {
      await initPromise;
      return snapshot();
    }

    initPromise = Promise.all([
      Source.init(),
      loadGallery(),
      loadArray("accounts", normalizeAccount),
      loadArray("orders", normalizeOrder)
    ]).then(function (parts) {
      memory.state = {
        gallery: parts[1],
        accounts: parts[2],
        orders: parts[3]
      };
      writeLocal(memory.state);
      return memory.state;
    });

    await initPromise;
    initPromise = null;
    return snapshot();
  }

  function snapshot() {
    if (!memory.state) {
      const local = readLocal();
      memory.state = local || {
        gallery: Source.createBaseData(),
        accounts: [],
        orders: []
      };
    }
    return clone(memory.state);
  }

  function commit(next) {
    memory.state = clone(next);
    writeLocal(memory.state);
    return memory.state;
  }

  async function syncState(next, targets) {
    commit(next);
    const requested = new Set((targets && targets.length ? targets : ["gallery", "accounts", "orders"]).map(String));
    const gallerySynced = requested.has("gallery") ? await writeJson(API.gallery, memory.state.gallery) : true;
    const accountsSynced = requested.has("accounts") ? await writeJson(API.accounts, memory.state.accounts) : true;
    const ordersSynced = requested.has("orders") ? await writeJson(API.orders, memory.state.orders) : true;

    remote.galleryOnline = gallerySynced || remote.galleryOnline;
    remote.accountsOnline = accountsSynced || remote.accountsOnline;
    remote.ordersOnline = ordersSynced || remote.ordersOnline;

    return {
      gallerySynced,
      accountsSynced,
      ordersSynced,
      synced: gallerySynced && accountsSynced && ordersSynced
    };
  }

  async function createAccount(payload) {
    const next = snapshot();
    const account = normalizeAccount(payload);
    const exists = next.accounts.some(function (entry) {
      return entry.email.toLowerCase() === account.email.toLowerCase();
    });

    if (exists) {
      return {
        ok: false,
        message: "Покупатель с таким e-mail уже есть."
      };
    }

    next.accounts.unshift(account);
    const result = await syncState(next, ["accounts"]);
    return {
      ok: result.synced,
      account,
      synced: result.synced,
      message: result.synced ? "" : "Не удалось сохранить покупателя в данные проекта."
    };
  }

  async function removeAccount(id) {
    const next = snapshot();
    const target = next.accounts.find(function (account) {
      return account.id === id;
    });

    if (!target) {
      return { ok: false, message: "Пользователь не найден." };
    }

    if (target.role === "admin") {
      return { ok: false, message: "Администратора удалять нельзя." };
    }

    next.accounts = next.accounts.filter(function (account) {
      return account.id !== id;
    });

    next.orders.forEach(function (order) {
      if (order.customerUserId === id) {
        order.customerUserId = "";
      }
    });

    const result = await syncState(next, ["accounts", "orders"]);
    return {
      ok: result.synced,
      synced: result.synced,
      message: result.synced ? "" : "Не удалось сохранить изменения покупателей."
    };
  }

  async function upsertPainting(painting) {
    const next = snapshot();
    const normalized = normalizePainting(painting);
    const index = next.gallery.paintings.findIndex(function (entry) {
      return entry.id === normalized.id;
    });

    if (index >= 0) {
      next.gallery.paintings[index] = normalized;
    } else {
      next.gallery.paintings.unshift(normalized);
    }

    const result = await syncState(next, ["gallery"]);
    return {
      ok: result.synced,
      painting: normalized,
      synced: result.synced,
      message: result.synced ? "" : "Картина не сохранилась в данные проекта. Проверьте, что сайт запущен через boot.ps1."
    };
  }

  async function removePainting(id) {
    const next = snapshot();
    next.gallery.paintings = next.gallery.paintings.filter(function (painting) {
      return painting.id !== id;
    });

    next.orders.forEach(function (order) {
      if (order.paintingId === id && order.status !== "cancelled") {
        order.status = "cancelled";
      }
    });

    const result = await syncState(next, ["gallery", "orders"]);
    return {
      ok: result.synced,
      synced: result.synced,
      message: result.synced ? "" : "Не удалось удалить картину из данных проекта."
    };
  }

  async function createOrder(payload) {
    const next = snapshot();
    const painting = UI.getPainting(next.gallery, payload.paintingId);

    if (!painting) {
      return { ok: false, message: "Картина не найдена." };
    }

    if (painting.status !== "available") {
      return { ok: false, message: "Эта работа сейчас недоступна." };
    }

    const order = normalizeOrder(payload);
    next.orders.unshift(order);
    painting.status = "reserved";

    const result = await syncState(next, ["gallery", "orders"]);
    return {
      ok: result.synced,
      order,
      synced: result.synced,
      message: result.synced ? "" : "Не удалось сохранить заказ в данные проекта."
    };
  }

  async function setOrderStatus(orderId, status) {
    const next = snapshot();
    const order = UI.getOrderById(next.orders, orderId);

    if (!order) {
      return { ok: false, message: "Заказ не найден." };
    }

    order.status = status;
    const painting = UI.getPainting(next.gallery, order.paintingId);

    if (painting) {
      if (status === "cancelled") {
        painting.status = "available";
      } else if (status === "delivered") {
        painting.status = "sold";
      } else {
        painting.status = "reserved";
      }
    }

    const result = await syncState(next, ["gallery", "orders"]);
    return {
      ok: result.synced,
      order,
      synced: result.synced,
      message: result.synced ? "" : "Не удалось сохранить новый статус заказа."
    };
  }

  async function removeOrder(orderId) {
    const next = snapshot();
    const order = UI.getOrderById(next.orders, orderId);

    if (!order) {
      return { ok: false, message: "Заказ не найден." };
    }

    const painting = UI.getPainting(next.gallery, order.paintingId);
    if (painting && painting.status === "reserved") {
      painting.status = "available";
    }

    next.orders = next.orders.filter(function (entry) {
      return entry.id !== orderId;
    });

    const result = await syncState(next, ["gallery", "orders"]);
    return {
      ok: result.synced,
      synced: result.synced,
      message: result.synced ? "" : "Не удалось удалить заказ из данных проекта."
    };
  }

  window.AtelierVault = {
    STORAGE_KEY,
    API,
    FILES,
    remote,
    init,
    snapshot,
    createAccount,
    removeAccount,
    upsertPainting,
    removePainting,
    createOrder,
    setOrderStatus,
    removeOrder
  };
})();
