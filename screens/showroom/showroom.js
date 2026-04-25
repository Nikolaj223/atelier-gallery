(async function () {
  const UI = window.AtelierUI;
  const Vault = window.AtelierVault;
  const Session = window.AtelierSession;
  const Flash = window.AtelierFlash;

  const elements = {
    brandName: document.getElementById("brandName"),
    brandTagline: document.getElementById("brandTagline"),
    sessionBadge: document.getElementById("sessionBadge"),
    backofficeLink: document.getElementById("backofficeLink"),
    signOutButton: document.getElementById("signOutButton"),
    heroEyebrow: document.getElementById("heroEyebrow"),
    heroTitle: document.getElementById("heroTitle"),
    heroText: document.getElementById("heroText"),
    heroActionPrimary: document.getElementById("heroActionPrimary"),
    heroActionSecondary: document.getElementById("heroActionSecondary"),
    heroPaintingMain: document.getElementById("heroPaintingMain"),
    heroPaintingSide: document.getElementById("heroPaintingSide"),
    campaignLabel: document.getElementById("campaignLabel"),
    campaignTitle: document.getElementById("campaignTitle"),
    campaignText: document.getElementById("campaignText"),
    miniMetrics: document.getElementById("miniMetrics"),
    benefitRow: document.getElementById("benefitRow"),
    paintingSearch: document.getElementById("paintingSearch"),
    styleFilter: document.getElementById("styleFilter"),
    stockFilter: document.getElementById("stockFilter"),
    sortFilter: document.getElementById("sortFilter"),
    catalogGrid: document.getElementById("catalogGrid"),
    loginPanel: document.getElementById("loginPanel"),
    registerPanel: document.getElementById("registerPanel"),
    authPanels: document.getElementById("authPanels"),
    buyerCard: document.getElementById("buyerCard"),
    orderGate: document.getElementById("orderGate"),
    orderForm: document.getElementById("orderForm"),
    paintingSelect: document.getElementById("paintingSelect"),
    syncMarker: document.getElementById("syncMarker"),
    cabinetGuest: document.getElementById("cabinetGuest"),
    cabinetBuyer: document.getElementById("cabinetBuyer"),
    profileCard: document.getElementById("profileCard"),
    orderCounter: document.getElementById("orderCounter"),
    buyerOrders: document.getElementById("buyerOrders"),
    artistGrid: document.getElementById("artistGrid"),
    footerBrand: document.getElementById("footerBrand"),
    footerSummary: document.getElementById("footerSummary"),
    footerAddress: document.getElementById("footerAddress"),
    footerPhone: document.getElementById("footerPhone"),
    footerEmail: document.getElementById("footerEmail"),
    footerHours: document.getElementById("footerHours"),
    footerTelegram: document.getElementById("footerTelegram"),
    footerWhatsapp: document.getElementById("footerWhatsapp"),
    footerVk: document.getElementById("footerVk"),
    detailDialog: document.getElementById("detailDialog"),
    detailClose: document.getElementById("detailClose"),
    detailCard: document.getElementById("detailCard")
  };

  let state = await Vault.init();

  function refreshState() {
    state = Vault.snapshot();
  }

  async function reloadState() {
    state = await Vault.init();
    return state;
  }

  function publicPaintings() {
    return state.gallery.paintings.slice();
  }

  function availablePaintings() {
    return state.gallery.paintings.filter(function (painting) {
      return painting.status === "available";
    });
  }

  function paintHero() {
    const featured = state.gallery.paintings.filter(function (painting) {
      return painting.featured;
    });
    const primary = featured[0] || state.gallery.paintings[0];
    const secondary = featured[1] || state.gallery.paintings[1] || primary;

    elements.heroPaintingMain.src = primary ? primary.image : "";
    elements.heroPaintingMain.alt = primary ? primary.title : "";
    elements.heroPaintingSide.src = secondary ? secondary.image : "";
    elements.heroPaintingSide.alt = secondary ? secondary.title : "";
  }

  function renderBrand() {
    const brand = state.gallery.brand;
    const contacts = brand.contacts || {};
    const messengers = contacts.messengers || {};
    const phoneHref = String(contacts.phone || "").replace(/[^\d+]/g, "");
    document.title = brand.name + " · Галерея картин";
    elements.brandName.textContent = brand.name;
    elements.brandTagline.textContent = brand.tagline;
    elements.heroEyebrow.textContent = brand.hero.eyebrow;
    elements.heroTitle.textContent = brand.hero.title;
    elements.heroText.textContent = brand.hero.text;
    elements.heroActionPrimary.textContent = brand.hero.primaryAction;
    elements.heroActionSecondary.textContent = brand.hero.secondaryAction;
    elements.campaignLabel.textContent = brand.campaign.label;
    elements.campaignTitle.textContent = brand.campaign.title;
    elements.campaignText.textContent = brand.campaign.text;
    elements.footerBrand.textContent = brand.name;
    elements.footerSummary.textContent = brand.tagline;
    elements.footerAddress.textContent = contacts.address || "";
    elements.footerPhone.textContent = contacts.phone || "";
    elements.footerPhone.href = phoneHref ? "tel:" + phoneHref : "#";
    elements.footerEmail.textContent = contacts.email || "";
    elements.footerEmail.href = contacts.email ? "mailto:" + contacts.email : "#";
    elements.footerHours.textContent = contacts.hours || "";
    elements.footerTelegram.textContent =
      (messengers.telegram && messengers.telegram.label ? messengers.telegram.label : "Telegram") +
      " · " +
      (messengers.telegram && messengers.telegram.value ? messengers.telegram.value : "");
    elements.footerTelegram.href = messengers.telegram && messengers.telegram.url ? messengers.telegram.url : "#";
    elements.footerWhatsapp.textContent =
      (messengers.whatsapp && messengers.whatsapp.label ? messengers.whatsapp.label : "WhatsApp") +
      " · " +
      (messengers.whatsapp && messengers.whatsapp.value ? messengers.whatsapp.value : "");
    elements.footerWhatsapp.href = messengers.whatsapp && messengers.whatsapp.url ? messengers.whatsapp.url : "#";
    elements.footerVk.textContent =
      (messengers.vk && messengers.vk.label ? messengers.vk.label : "VK") +
      " · " +
      (messengers.vk && messengers.vk.value ? messengers.vk.value : "");
    elements.footerVk.href = messengers.vk && messengers.vk.url ? messengers.vk.url : "#";
    paintHero();

    const available = availablePaintings().length;
    const reserved = state.gallery.paintings.filter(function (painting) {
      return painting.status === "reserved";
    }).length;
    const artists = state.gallery.artists.length;

    elements.miniMetrics.innerHTML =
      '<div class="metric-chip"><strong>' +
      available +
      '</strong><span>доступных работ</span></div>' +
      '<div class="metric-chip"><strong>' +
      artists +
      '</strong><span>автора в подборке</span></div>' +
      '<div class="metric-chip"><strong>' +
      reserved +
      '</strong><span>работы в резерве</span></div>';
  }

  function renderBenefits() {
    elements.benefitRow.innerHTML = state.gallery.benefits
      .map(function (benefit) {
        return (
          '<article class="advantage-card"><h3>' +
          UI.escapeHtml(benefit.title) +
          "</h3><p>" +
          UI.escapeHtml(benefit.text) +
          "</p></article>"
        );
      })
      .join("");
  }

  function renderArtists() {
    elements.artistGrid.innerHTML = state.gallery.artists
      .map(function (artist) {
        return (
          '<article class="artist-card"><h3>' +
          UI.escapeHtml(artist.name) +
          '</h3><p><strong>' +
          UI.escapeHtml(artist.role) +
          "</strong></p><p>" +
          UI.escapeHtml(artist.text) +
          "</p></article>"
        );
      })
      .join("");
  }

  function fillStyleFilter() {
    elements.styleFilter.innerHTML = state.gallery.filters
      .map(function (filter) {
        return '<option value="' + UI.escapeHtml(filter.id) + '">' + UI.escapeHtml(filter.name) + "</option>";
      })
      .join("");
  }

  function fillPaintingSelect() {
    const choices = availablePaintings();
    elements.paintingSelect.innerHTML = choices.length
      ? choices
          .map(function (painting) {
            return (
              '<option value="' +
              UI.escapeHtml(painting.id) +
              '">' +
              UI.escapeHtml(painting.title + " · " + painting.artist + " · " + UI.formatMoney(painting.price)) +
              "</option>"
            );
          })
          .join("")
      : '<option value="">Сейчас нет доступных работ</option>';

    elements.paintingSelect.disabled = !choices.length;
  }

  function filteredCatalog() {
    const query = elements.paintingSearch.value.trim().toLowerCase();
    const style = elements.styleFilter.value;
    const stock = elements.stockFilter.value;
    const sort = elements.sortFilter.value;

    return publicPaintings()
      .filter(function (painting) {
        const searchable = [
          painting.title,
          painting.artist,
          painting.medium,
          painting.summary,
          painting.size
        ]
          .join(" ")
          .toLowerCase();

        const matchesQuery = !query || searchable.includes(query);
        const matchesStyle = style === "all" || painting.style === style;
        const matchesStock = stock === "all" || painting.status === stock;
        return matchesQuery && matchesStyle && matchesStock;
      })
      .sort(function (left, right) {
        if (sort === "price-asc") {
          return left.price - right.price;
        }
        if (sort === "price-desc") {
          return right.price - left.price;
        }
        if (sort === "title") {
          return left.title.localeCompare(right.title, "ru");
        }
        return Number(right.featured) - Number(left.featured) || left.title.localeCompare(right.title, "ru");
      });
  }

  function styleName(styleId) {
    const filter = state.gallery.filters.find(function (entry) {
      return entry.id === styleId;
    });
    return filter ? filter.name : "Коллекция";
  }

  function renderCatalog() {
    const paintings = filteredCatalog();

    if (!paintings.length) {
      elements.catalogGrid.innerHTML =
        '<div class="empty-box" style="grid-column:1/-1;">По текущим фильтрам работ не найдено.</div>';
      return;
    }

    elements.catalogGrid.innerHTML = paintings
      .map(function (painting) {
        const action =
          painting.status === "available"
            ? '<button class="action action-primary" type="button" data-reserve="' +
              UI.escapeHtml(painting.id) +
              '">Оставить заявку</button>'
            : '<button class="action action-muted" type="button" disabled>' +
              UI.escapeHtml(UI.statusLabel("painting", painting.status)) +
              "</button>";

        return (
          '<article class="painting-card"><div class="painting-media"><img src="' +
          UI.escapeHtml(painting.image) +
          '" alt="' +
          UI.escapeHtml(painting.title) +
          '"></div><div class="painting-body"><div class="painting-meta"><span class="label-pill">' +
          UI.escapeHtml(styleName(painting.style)) +
          '</span><span class="' +
          UI.statusClass("painting", painting.status) +
          '">' +
          UI.escapeHtml(UI.statusLabel("painting", painting.status)) +
          '</span></div><h3>' +
          UI.escapeHtml(painting.title) +
          '</h3><p>' +
          UI.escapeHtml(painting.summary) +
          '</p><div class="painting-price">' +
          UI.escapeHtml(UI.formatMoney(painting.price)) +
          '</div><div class="painting-extra"><span>' +
          UI.escapeHtml(painting.artist + " · " + painting.year) +
          "</span><span>" +
          UI.escapeHtml(painting.size + " · " + painting.medium) +
          '</span></div><div class="inline-actions"><button class="action action-outline" type="button" data-open-detail="' +
          UI.escapeHtml(painting.id) +
          '">Подробнее</button>' +
          action +
          "</div></div></article>"
        );
      })
      .join("");
  }

  function renderBuyerArea() {
    const account = Session.currentAccount();
    const isBuyer = Boolean(account && account.role === "buyer");
    const isAdmin = Boolean(account && account.role === "admin");

    elements.sessionBadge.hidden = !account;
    elements.signOutButton.hidden = !account;
    elements.backofficeLink.hidden = !isAdmin;
    elements.authPanels.hidden = Boolean(account);
    elements.buyerCard.hidden = !account;
    elements.orderForm.hidden = !isBuyer;
    elements.orderGate.hidden = isBuyer;
    elements.cabinetBuyer.hidden = !isBuyer;
    elements.cabinetGuest.hidden = isBuyer;

    if (!account) {
      elements.sessionBadge.textContent = "";
      elements.buyerCard.innerHTML = "";
      elements.cabinetGuest.textContent = "Войдите или зарегистрируйтесь, чтобы увидеть свои заказы.";
      return;
    }

    elements.sessionBadge.textContent = account.name;
    elements.buyerCard.innerHTML =
      '<strong>' +
      UI.escapeHtml(account.name) +
      '</strong><span>' +
      UI.escapeHtml(account.email) +
      "</span><p>" +
      UI.escapeHtml((account.city ? account.city + " · " : "") + account.phone) +
      "</p>";

    if (isBuyer) {
      elements.orderForm.elements.phone.value = account.phone || "";
      elements.orderForm.elements.city.value = account.city || "";
      renderCabinet(account);
    } else {
      elements.orderGate.innerHTML = "<strong>Вы вошли как администратор</strong><span>Откройте панель управления из верхнего меню.</span>";
      elements.cabinetGuest.textContent = "Для администратора доступна отдельная панель управления.";
    }
  }

  function renderCabinet(account) {
    const orders = state.orders
      .filter(function (order) {
        return order.customerUserId === account.id;
      })
      .sort(function (left, right) {
        return (right.createdAt || "").localeCompare(left.createdAt || "");
      });

    elements.profileCard.innerHTML =
      '<strong>' +
      UI.escapeHtml(account.name) +
      '</strong><span>' +
      UI.escapeHtml(account.city || "Город не указан") +
      '</span><p>' +
      UI.escapeHtml(account.phone + " · " + account.email) +
      "</p>";
    elements.orderCounter.textContent = orders.length + " заказов";

    elements.buyerOrders.innerHTML = orders.length
      ? orders
          .map(function (order) {
            const painting = UI.getPainting(state.gallery, order.paintingId);
            return (
              '<article class="order-item"><h3>' +
              UI.escapeHtml(painting ? painting.title : "Картина удалена") +
              '</h3><p>' +
              UI.escapeHtml(painting ? painting.artist : "Без автора") +
              '</p><div class="pill-line"><span class="' +
              UI.statusClass("order", order.status) +
              '">' +
              UI.escapeHtml(UI.statusLabel("order", order.status)) +
              '</span><span class="label-pill">' +
              UI.escapeHtml(UI.formatShortDate(order.createdAt)) +
              '</span></div><div class="meta-line">' +
              UI.escapeHtml(order.city + (order.note ? " · " + order.note : "")) +
              "</div></article>"
            );
          })
          .join("")
      : '<div class="empty-box">У вас пока нет оформленных заявок.</div>';
  }

  function openPaintingDetail(id) {
    const painting = UI.getPainting(state.gallery, id);
    if (!painting) {
      return;
    }

    elements.detailCard.innerHTML =
      '<img src="' +
      UI.escapeHtml(painting.image) +
      '" alt="' +
      UI.escapeHtml(painting.title) +
      '"><div class="detail-copy"><div class="pill-line"><span class="label-pill">' +
      UI.escapeHtml(styleName(painting.style)) +
      '</span><span class="' +
      UI.statusClass("painting", painting.status) +
      '">' +
      UI.escapeHtml(UI.statusLabel("painting", painting.status)) +
      '</span></div><h2>' +
      UI.escapeHtml(painting.title) +
      '</h2><p><strong>' +
      UI.escapeHtml(painting.artist + " · " + painting.year) +
      '</strong></p><div class="painting-price">' +
      UI.escapeHtml(UI.formatMoney(painting.price)) +
      '</div><p>' +
      UI.escapeHtml(painting.description) +
      '</p><div class="meta-line">' +
      UI.escapeHtml(painting.size + " · " + painting.medium) +
      "</div></div>";

    if (typeof elements.detailDialog.showModal === "function") {
      elements.detailDialog.showModal();
    } else {
      elements.detailDialog.setAttribute("open", "open");
    }
  }

  function setSyncMarker() {
    elements.syncMarker.textContent = "Заявка принята";
  }

  function renderAll() {
    refreshState();
    renderBrand();
    renderBenefits();
    renderArtists();
    fillPaintingSelect();
    renderCatalog();
    renderBuyerArea();
  }

  async function reloadAndRender() {
    await reloadState();
    renderAll();
  }

  function bindTabs() {
    document.querySelectorAll("[data-auth-screen]").forEach(function (button) {
      button.addEventListener("click", function () {
        const target = button.getAttribute("data-auth-screen");
        document.querySelectorAll("[data-auth-screen]").forEach(function (entry) {
          entry.classList.toggle("is-active", entry === button);
        });
        elements.loginPanel.hidden = target !== "login";
        elements.registerPanel.hidden = target !== "register";
      });
    });
  }

  function bindEvents() {
    bindTabs();

    elements.loginPanel.addEventListener("submit", function (event) {
      event.preventDefault();
      const data = UI.readForm(event.currentTarget);
      const result = Session.signIn(data.email, data.password);
      if (!result.ok) {
        Flash.show(result.message, "error");
        return;
      }

      event.currentTarget.reset();
      if (result.account.role === "admin") {
        Flash.show("Открываем панель управления.", "success");
        window.setTimeout(function () {
          window.location.href = "./backoffice.html";
        }, 360);
        return;
      }

      renderAll();
      Flash.show("Добро пожаловать.", "success");
    });

    elements.registerPanel.addEventListener("submit", async function (event) {
      event.preventDefault();
      const result = await Session.registerBuyer(UI.readForm(event.currentTarget));
      refreshState();
      if (!result.ok) {
        Flash.show(result.message || "Не удалось создать кабинет.", "error");
        return;
      }

      event.currentTarget.reset();
      renderAll();
      Flash.show("Кабинет создан.", "success");
    });

    elements.signOutButton.addEventListener("click", function () {
      Session.signOut();
      renderAll();
      Flash.show("Вы вышли из кабинета.");
    });

    elements.orderForm.addEventListener("submit", async function (event) {
      event.preventDefault();
      const account = Session.currentAccount();
      if (!account || account.role !== "buyer") {
        Flash.show("Для заказа нужен кабинет покупателя.", "warning");
        return;
      }

      const data = UI.readForm(event.currentTarget);
      const result = await Vault.createOrder({
        id: UI.createId("order"),
        paintingId: data.paintingId,
        customerUserId: account.id,
        customerName: account.name,
        phone: data.phone,
        city: data.city,
        note: data.note,
        status: "new",
        createdAt: new Date().toISOString()
      });

      refreshState();

      if (!result.ok) {
        Flash.show(result.message || "Не удалось отправить заявку.", "error");
        return;
      }

      setSyncMarker();
      renderAll();
      Flash.show("Заявка отправлена.", "success");
    });

    [elements.paintingSearch, elements.styleFilter, elements.stockFilter, elements.sortFilter].forEach(function (control) {
      control.addEventListener("input", renderCatalog);
      control.addEventListener("change", renderCatalog);
    });

    elements.catalogGrid.addEventListener("click", function (event) {
      const detailButton = event.target.closest("[data-open-detail]");
      if (detailButton) {
        openPaintingDetail(detailButton.getAttribute("data-open-detail"));
        return;
      }

      const reserveButton = event.target.closest("[data-reserve]");
      if (reserveButton) {
        const paintingId = reserveButton.getAttribute("data-reserve");
        const painting = UI.getPainting(state.gallery, paintingId);
        if (!painting || painting.status !== "available") {
          Flash.show("Эта работа уже недоступна.", "warning");
          return;
        }
        elements.paintingSelect.value = paintingId;
        document.getElementById("reserve").scrollIntoView({ behavior: "smooth", block: "start" });
      }
    });

    elements.detailClose.addEventListener("click", function () {
      elements.detailDialog.close();
    });

    elements.detailDialog.addEventListener("click", function (event) {
      if (event.target === elements.detailDialog) {
        elements.detailDialog.close();
      }
    });

    window.addEventListener("storage", function (event) {
      if (event.key === Vault.STORAGE_KEY) {
        reloadAndRender();
      }
    });

    window.addEventListener("focus", function () {
      reloadAndRender();
    });

    document.addEventListener("visibilitychange", function () {
      if (document.visibilityState === "visible") {
        reloadAndRender();
      }
    });
  }

  fillStyleFilter();
  renderAll();
  bindEvents();
})();
