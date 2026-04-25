(function () {
  const PAINTING_STATUS = {
    available: "Доступна",
    reserved: "В резерве",
    sold: "Продана"
  };

  const ORDER_STATUS = {
    new: "Новая заявка",
    confirmed: "Подтверждён",
    delivered: "Завершён",
    cancelled: "Отменён"
  };

  function clone(value) {
    return JSON.parse(JSON.stringify(value));
  }

  function escapeHtml(value) {
    return String(value || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");
  }

  function createId(prefix) {
    return prefix + "-" + Math.random().toString(36).slice(2, 10);
  }

  function formatMoney(value) {
    return new Intl.NumberFormat("ru-RU").format(Number(value || 0)) + " ₽";
  }

  function formatLongDate(value) {
    if (!value) {
      return "Дата не указана";
    }

    const date = new Date(value);
    if (Number.isNaN(date.getTime())) {
      return "Дата не указана";
    }

    return new Intl.DateTimeFormat("ru-RU", {
      day: "numeric",
      month: "long",
      year: "numeric"
    }).format(date);
  }

  function formatShortDate(value) {
    if (!value) {
      return "нет даты";
    }

    const date = new Date(value);
    if (Number.isNaN(date.getTime())) {
      return "нет даты";
    }

    return new Intl.DateTimeFormat("ru-RU", {
      day: "2-digit",
      month: "2-digit",
      year: "2-digit"
    }).format(date);
  }

  function statusLabel(kind, value) {
    if (kind === "painting") {
      return PAINTING_STATUS[value] || "Неизвестно";
    }
    if (kind === "order") {
      return ORDER_STATUS[value] || "Неизвестно";
    }
    return value || "";
  }

  function statusClass(kind, value) {
    return kind + "-status " + kind + "-status-" + (value || "unknown");
  }

  function splitList(value) {
    return String(value || "")
      .split(/[\n,;]/)
      .map(function (item) {
        return item.trim();
      })
      .filter(Boolean);
  }

  function readForm(form) {
    const data = new FormData(form);
    const result = {};
    data.forEach(function (value, key) {
      result[key] = String(value || "").trim();
    });
    return result;
  }

  function getPainting(gallery, paintingId) {
    const paintings = gallery && Array.isArray(gallery.paintings) ? gallery.paintings : [];
    return paintings.find(function (painting) {
      return painting.id === paintingId;
    }) || null;
  }

  function getOrderById(orders, id) {
    return (orders || []).find(function (order) {
      return order.id === id;
    }) || null;
  }

  function getBuyer(accounts, id) {
    return (accounts || []).find(function (account) {
      return account.id === id;
    }) || null;
  }

  window.AtelierUI = {
    PAINTING_STATUS,
    ORDER_STATUS,
    clone,
    escapeHtml,
    createId,
    formatMoney,
    formatLongDate,
    formatShortDate,
    statusLabel,
    statusClass,
    splitList,
    readForm,
    getPainting,
    getOrderById,
    getBuyer
  };
})();
