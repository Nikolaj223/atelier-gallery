(function () {
  const DATA_URL = "./data/gallery.json";
  let cache = null;
  let pending = null;

  const fallback = {
    version: 1,
    brand: {
      name: "Atelier Marea",
      tagline: "Галерея авторской живописи",
      hero: {
        eyebrow: "Галерея",
        title: "Картины для пространства",
        text: "Подборка интерьерной живописи с аккуратной подачей и понятным оформлением заказа.",
        primaryAction: "Каталог",
        secondaryAction: "Заказ"
      },
      campaign: {
        label: "Новая развеска",
        title: "Спокойные акценты",
        text: "Подборка интерьерных работ."
      },
      contacts: {
        phone: "+7 (495) 240-19-88",
        email: "hello@atelier-marea.test",
        address: "Москва, Малый Кисельный переулок, 9",
        hours: "Вт-Вс, 11:00-20:00"
      }
    },
    filters: [],
    benefits: [],
    artists: [],
    paintings: []
  };

  function clone(value) {
    return window.AtelierUI.clone(value);
  }

  function normalize(data) {
    const next = data && typeof data === "object" ? data : clone(fallback);
    if (!next.brand) {
      next.brand = clone(fallback.brand);
    }
    if (!next.brand.hero) {
      next.brand.hero = clone(fallback.brand.hero);
    }
    if (!next.brand.campaign) {
      next.brand.campaign = clone(fallback.brand.campaign);
    }
    if (!next.brand.contacts) {
      next.brand.contacts = clone(fallback.brand.contacts);
    }
    ["filters", "benefits", "artists", "paintings"].forEach(function (key) {
      if (!Array.isArray(next[key])) {
        next[key] = [];
      }
    });
    return next;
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

  async function init() {
    if (cache) {
      return clone(cache);
    }

    if (!pending) {
      pending = readJson(DATA_URL)
        .catch(function () {
          return clone(fallback);
        })
        .then(function (data) {
          cache = normalize(data);
          return cache;
        })
        .finally(function () {
          pending = null;
        });
    }

    await pending;
    return clone(cache);
  }

  function createBaseData() {
    return clone(cache || fallback);
  }

  window.AtelierSource = {
    DATA_URL,
    init,
    createBaseData
  };
})();
