(async function () {
  const UI = window.AtelierUI;
  const Vault = window.AtelierVault;
  const Session = window.AtelierSession;
  const Flash = window.AtelierFlash;
  const DEFAULT_PAINTING_IMAGE = "./studio/media/paintings/sand-echo.svg";
  const MAX_IMAGE_SIZE = 8 * 1024 * 1024;
  const UPLOAD_TIMEOUT_MS = 15000;

  const elements = {
    consoleLogin: document.getElementById("consoleLogin"),
    consoleLoginForm: document.getElementById("consoleLoginForm"),
    consoleApp: document.getElementById("consoleApp"),
    consoleNav: document.getElementById("consoleNav"),
    consoleSignOut: document.getElementById("consoleSignOut"),
    consoleAdminName: document.getElementById("consoleAdminName"),
    overviewStats: document.getElementById("overviewStats"),
    freshOrders: document.getElementById("freshOrders"),
    trackedPaintings: document.getElementById("trackedPaintings"),
    paintingForm: document.getElementById("paintingForm"),
    paintingStyleSelect: document.getElementById("paintingStyleSelect"),
    paintingImageFile: document.getElementById("paintingImageFile"),
    paintingReset: document.getElementById("paintingReset"),
    paintingAdminList: document.getElementById("paintingAdminList"),
    orderAdminList: document.getElementById("orderAdminList"),
    buyerAdminList: document.getElementById("buyerAdminList")
  };

  let state = await Vault.init();

  function refreshState() {
    state = Vault.snapshot();
  }

  function activeAdmin() {
    const account = Session.currentAccount();
    return account && account.role === "admin" ? account : null;
  }

  function activatePanel(name) {
    elements.consoleNav.querySelectorAll("[data-panel]").forEach(function (button) {
      button.classList.toggle("is-active", button.getAttribute("data-panel") === name);
    });
    document.querySelectorAll(".console-panel").forEach(function (panel) {
      panel.classList.toggle("is-active", panel.getAttribute("data-panel") === name);
    });
  }

  function updateAccess() {
    const admin = activeAdmin();
    elements.consoleLogin.hidden = Boolean(admin);
    elements.consoleApp.hidden = !admin;

    if (admin) {
      elements.consoleAdminName.textContent = admin.name;
      activatePanel("overview");
      renderAll();
      window.scrollTo({ top: 0, behavior: "auto" });
      return;
    }

    elements.consoleAdminName.textContent = "";
  }

  function fillStyleSelect() {
    elements.paintingStyleSelect.innerHTML = state.gallery.filters
      .filter(function (filter) {
        return filter.id !== "all";
      })
      .map(function (filter) {
        return '<option value="' + UI.escapeHtml(filter.id) + '">' + UI.escapeHtml(filter.name) + "</option>";
      })
      .join("");
  }

  function resetPaintingForm() {
    elements.paintingForm.reset();
    elements.paintingForm.elements.id.value = "";
    elements.paintingForm.elements.image.value = DEFAULT_PAINTING_IMAGE;
    elements.paintingImageFile.value = "";
    elements.paintingForm.elements.year.value = String(new Date().getFullYear());
    elements.paintingForm.elements.status.value = "available";
  }

  function renderOverview() {
    const available = state.gallery.paintings.filter(function (painting) {
      return painting.status === "available";
    }).length;
    const reserved = state.gallery.paintings.filter(function (painting) {
      return painting.status === "reserved";
    }).length;
    const sold = state.gallery.paintings.filter(function (painting) {
      return painting.status === "sold";
    }).length;
    const fresh = state.orders.filter(function (order) {
      return order.status === "new";
    }).length;

    elements.overviewStats.innerHTML =
      '<article class="stats-card"><span>Доступно</span><strong>' +
      available +
      '</strong></article><article class="stats-card"><span>В резерве</span><strong>' +
      reserved +
      '</strong></article><article class="stats-card"><span>Продано</span><strong>' +
      sold +
      '</strong></article><article class="stats-card"><span>Новые заявки</span><strong>' +
      fresh +
      "</strong></article>";

    const orders = state.orders
      .slice()
      .sort(function (left, right) {
        return (right.createdAt || "").localeCompare(left.createdAt || "");
      })
      .slice(0, 4);

    elements.freshOrders.innerHTML = orders.length
      ? orders
          .map(function (order) {
            const painting = UI.getPainting(state.gallery, order.paintingId);
            return (
              '<article class="console-item"><h3>' +
              UI.escapeHtml(order.customerName) +
              '</h3><p>' +
              UI.escapeHtml(painting ? painting.title : "Картина удалена") +
              '</p><div class="pill-line"><span class="' +
              UI.statusClass("order", order.status) +
              '">' +
              UI.escapeHtml(UI.statusLabel("order", order.status)) +
              '</span><span class="label-pill">' +
              UI.escapeHtml(UI.formatShortDate(order.createdAt)) +
              "</span></div></article>"
            );
          })
          .join("")
      : '<div class="empty-box">Новых заявок пока нет.</div>';

    const tracked = state.gallery.paintings
      .filter(function (painting) {
        return painting.status !== "available" || painting.featured;
      })
      .slice(0, 4);

    elements.trackedPaintings.innerHTML = tracked.length
      ? tracked
          .map(function (painting) {
            return (
              '<article class="console-item"><h3>' +
              UI.escapeHtml(painting.title) +
              '</h3><p>' +
              UI.escapeHtml(painting.artist) +
              '</p><div class="pill-line"><span class="' +
              UI.statusClass("painting", painting.status) +
              '">' +
              UI.escapeHtml(UI.statusLabel("painting", painting.status)) +
              '</span><span class="label-pill">' +
              UI.escapeHtml(UI.formatMoney(painting.price)) +
              "</span></div></article>"
            );
          })
          .join("")
      : '<div class="empty-box">Все картины сейчас доступны.</div>';
  }

  function fillPaintingForm(painting) {
    if (!painting) {
      return;
    }

    elements.paintingForm.elements.id.value = painting.id;
    elements.paintingForm.elements.title.value = painting.title;
    elements.paintingForm.elements.artist.value = painting.artist;
    elements.paintingForm.elements.style.value = painting.style;
    elements.paintingForm.elements.year.value = painting.year;
    elements.paintingForm.elements.size.value = painting.size;
    elements.paintingForm.elements.price.value = painting.price;
    elements.paintingForm.elements.medium.value = painting.medium;
    elements.paintingForm.elements.status.value = painting.status;
    elements.paintingForm.elements.image.value = painting.image;
    elements.paintingImageFile.value = "";
    elements.paintingForm.elements.summary.value = painting.summary;
    elements.paintingForm.elements.description.value = painting.description;
    elements.paintingForm.elements.featured.checked = Boolean(painting.featured);
  }

  function readFileAsDataUrl(file) {
    return new Promise(function (resolve, reject) {
      const reader = new FileReader();
      reader.onload = function () {
        resolve(String(reader.result || ""));
      };
      reader.onerror = function () {
        reject(new Error("Не удалось прочитать файл."));
      };
      reader.readAsDataURL(file);
    });
  }

  async function uploadPaintingImage(file) {
    if (!file) {
      return { ok: false, message: "Файл изображения не выбран." };
    }

    if (file.size > MAX_IMAGE_SIZE) {
      return { ok: false, message: "Файл слишком большой. Выберите изображение до 8 МБ." };
    }

    const dataUrl = await readFileAsDataUrl(file);
    const base64 = dataUrl.includes(",") ? dataUrl.split(",")[1] : "";
    if (!base64) {
      return { ok: false, message: "Не удалось подготовить изображение к загрузке." };
    }

    try {
      const response = await window.fetch("./api/upload-image", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json"
        },
        body: JSON.stringify({
          name: file.name,
          mimeType: file.type,
          contentBase64: base64
        })
      });

      const payload = await response.json().catch(function () {
        return {};
      });

      if (!response.ok || !payload.path) {
        return {
          ok: false,
          message: payload.message || "Не удалось загрузить изображение."
        };
      }

      return {
        ok: true,
        path: payload.path
      };
    } catch (error) {
      return {
        ok: false,
        message: "Сервер не принял изображение."
      };
    }
  }

  async function uploadPaintingImageSafe(file) {
    if (!file) {
      return { ok: false, message: "Файл изображения не выбран." };
    }

    if (file.size > MAX_IMAGE_SIZE) {
      return { ok: false, message: "Файл слишком большой. Выберите изображение до 8 МБ." };
    }

    const dataUrl = await readFileAsDataUrl(file);
    const base64 = dataUrl.includes(",") ? dataUrl.split(",")[1] : "";
    if (!base64) {
      return { ok: false, message: "Не удалось подготовить изображение к загрузке." };
    }

    const controller = typeof window.AbortController === "function" ? new window.AbortController() : null;
    const timeoutId = controller
      ? window.setTimeout(function () {
          controller.abort();
        }, UPLOAD_TIMEOUT_MS)
      : 0;

    try {
      const response = await window.fetch("./api/upload-image", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json"
        },
        signal: controller ? controller.signal : undefined,
        body: JSON.stringify({
          name: file.name,
          mimeType: file.type,
          contentBase64: base64
        })
      });

      const payload = await response.json().catch(function () {
        return {};
      });

      if (!response.ok || !payload.path) {
        let message = payload.message || "Не удалось загрузить изображение.";
        if (response.status === 404) {
          message = "На сервере не включена загрузка файлов. Перезапустите сайт через boot.ps1.";
        }

        return {
          ok: false,
          message: message
        };
      }

      return {
        ok: true,
        path: payload.path
      };
    } catch (error) {
      if (error && error.name === "AbortError") {
        return {
          ok: false,
          message: "Сервер слишком долго отвечает. Перезапустите сайт через boot.ps1 и попробуйте снова."
        };
      }

      return {
        ok: false,
        message: "Сервер не принял изображение. Проверьте, что сайт запущен через boot.ps1."
      };
    } finally {
      if (timeoutId) {
        window.clearTimeout(timeoutId);
      }
    }
  }

  function renderPaintings() {
    const paintings = state.gallery.paintings
      .slice()
      .sort(function (left, right) {
        return Number(right.featured) - Number(left.featured) || left.title.localeCompare(right.title, "ru");
      });

    elements.paintingAdminList.innerHTML = paintings.length
      ? paintings
          .map(function (painting) {
            return (
              '<article class="console-item"><h3>' +
              UI.escapeHtml(painting.title) +
              '</h3><p>' +
              UI.escapeHtml(painting.artist + " · " + painting.size + " · " + UI.formatMoney(painting.price)) +
              '</p><div class="pill-line"><span class="' +
              UI.statusClass("painting", painting.status) +
              '">' +
              UI.escapeHtml(UI.statusLabel("painting", painting.status)) +
              '</span>' +
              (painting.featured ? '<span class="label-pill">избранная</span>' : "") +
              '</div><div class="row-actions"><button class="action action-outline" type="button" data-action="edit-painting" data-id="' +
              UI.escapeHtml(painting.id) +
              '">Редактировать</button><button class="action action-muted" type="button" data-action="cycle-painting" data-id="' +
              UI.escapeHtml(painting.id) +
              '">Сменить статус</button><button class="action action-primary" type="button" data-action="toggle-featured" data-id="' +
              UI.escapeHtml(painting.id) +
              '">' +
              (painting.featured ? "Убрать из начала" : "В начало каталога") +
              '</button><button class="action action-muted" type="button" data-action="delete-painting" data-id="' +
              UI.escapeHtml(painting.id) +
              '">Удалить</button></div></article>'
            );
          })
          .join("")
      : '<div class="empty-box">Каталог пока пуст.</div>';
  }

  function renderOrders() {
    const orders = state.orders
      .slice()
      .sort(function (left, right) {
        return (right.createdAt || "").localeCompare(left.createdAt || "");
      });

    elements.orderAdminList.innerHTML = orders.length
      ? orders
          .map(function (order) {
            const painting = UI.getPainting(state.gallery, order.paintingId);
            return (
              '<article class="console-item"><h3>' +
              UI.escapeHtml(order.customerName) +
              '</h3><p>' +
              UI.escapeHtml((painting ? painting.title : "Картина удалена") + " · " + order.city) +
              '</p><div class="pill-line"><span class="' +
              UI.statusClass("order", order.status) +
              '">' +
              UI.escapeHtml(UI.statusLabel("order", order.status)) +
              '</span><span class="label-pill">' +
              UI.escapeHtml(UI.formatShortDate(order.createdAt)) +
              '</span></div><p>' +
              UI.escapeHtml(order.phone + (order.note ? " · " + order.note : "")) +
              '</p><div class="row-actions"><button class="action action-primary" type="button" data-action="confirm-order" data-id="' +
              UI.escapeHtml(order.id) +
              '">Подтвердить</button><button class="action action-outline" type="button" data-action="deliver-order" data-id="' +
              UI.escapeHtml(order.id) +
              '">Завершить</button><button class="action action-muted" type="button" data-action="cancel-order" data-id="' +
              UI.escapeHtml(order.id) +
              '">Отменить</button><button class="action action-muted" type="button" data-action="delete-order" data-id="' +
              UI.escapeHtml(order.id) +
              '">Удалить</button></div></article>'
            );
          })
          .join("")
      : '<div class="empty-box">Заказов пока нет.</div>';
  }

  function renderBuyers() {
    elements.buyerAdminList.innerHTML = state.accounts
      .map(function (account) {
        const orderCount = state.orders.filter(function (order) {
          return order.customerUserId === account.id;
        }).length;
        const deleteButton =
          account.role === "admin"
            ? ""
            : '<button class="action action-muted" type="button" data-action="delete-buyer" data-id="' +
              UI.escapeHtml(account.id) +
              '">Удалить</button>';

        return (
          '<article class="console-item"><h3>' +
          UI.escapeHtml(account.name) +
          '</h3><p>' +
          UI.escapeHtml(account.email + " · " + account.phone) +
          '</p><div class="pill-line"><span class="label-pill">' +
          UI.escapeHtml(account.role === "admin" ? "администратор" : "покупатель") +
          '</span><span class="label-pill">' +
          UI.escapeHtml(String(orderCount) + " заказов") +
          '</span></div><p>' +
          UI.escapeHtml(account.city || "Город не указан") +
          '</p><div class="row-actions">' +
          deleteButton +
          "</div></article>"
        );
      })
      .join("");
  }

  function renderAll() {
    refreshState();
    fillStyleSelect();
    renderOverview();
    renderPaintings();
    renderOrders();
    renderBuyers();
  }

  async function showSaveResult(result, successMessage) {
    refreshState();
    if (!result.ok) {
      Flash.show(result.message || "Не удалось сохранить изменения.", "error");
      return;
    }

    renderAll();
    Flash.show(successMessage, "success");
  }

  function nextPaintingStatus(current) {
    if (current === "available") {
      return "reserved";
    }
    if (current === "reserved") {
      return "sold";
    }
    return "available";
  }

  async function handleAction(action, id) {
    const painting = UI.getPainting(state.gallery, id);
    const order = UI.getOrderById(state.orders, id);

    if (action === "edit-painting" && painting) {
      fillPaintingForm(painting);
      activatePanel("works");
      return;
    }

    if (action === "cycle-painting" && painting) {
      await showSaveResult(
        await Vault.upsertPainting(Object.assign({}, painting, { status: nextPaintingStatus(painting.status) })),
        "Статус картины обновлён."
      );
      return;
    }

    if (action === "toggle-featured" && painting) {
      await showSaveResult(
        await Vault.upsertPainting(Object.assign({}, painting, { featured: !painting.featured })),
        painting.featured ? "Картина убрана из начала каталога." : "Картина поднята в начало каталога."
      );
      return;
    }

    if (action === "delete-painting" && painting) {
      if (!window.confirm("Удалить картину из каталога?")) {
        return;
      }
      await showSaveResult(await Vault.removePainting(id), "Картина удалена.");
      resetPaintingForm();
      return;
    }

    if (action === "confirm-order" && order) {
      await showSaveResult(await Vault.setOrderStatus(id, "confirmed"), "Заказ подтверждён.");
      return;
    }

    if (action === "deliver-order" && order) {
      await showSaveResult(await Vault.setOrderStatus(id, "delivered"), "Заказ завершён.");
      return;
    }

    if (action === "cancel-order" && order) {
      await showSaveResult(await Vault.setOrderStatus(id, "cancelled"), "Заказ отменён.");
      return;
    }

    if (action === "delete-order" && order) {
      if (!window.confirm("Удалить заказ?")) {
        return;
      }
      await showSaveResult(await Vault.removeOrder(id), "Заказ удалён.");
      return;
    }

    if (action === "delete-buyer") {
      if (!window.confirm("Удалить покупателя?")) {
        return;
      }
      await showSaveResult(await Vault.removeAccount(id), "Покупатель удалён.");
    }
  }

  function bindEvents() {
    elements.consoleLoginForm.addEventListener("submit", function (event) {
      event.preventDefault();
      const data = UI.readForm(event.currentTarget);
      const result = Session.signIn(data.email, data.password, "admin");

      if (!result.ok) {
        Flash.show("Неверные данные администратора.", "error");
        return;
      }

      event.currentTarget.reset();
      updateAccess();
      Flash.show("Панель открыта.", "success");
    });

    elements.consoleSignOut.addEventListener("click", function () {
      Session.signOut();
      updateAccess();
      Flash.show("Вы вышли из панели.");
    });

    elements.consoleNav.addEventListener("click", function (event) {
      const button = event.target.closest("[data-panel]");
      if (!button) {
        return;
      }
      activatePanel(button.getAttribute("data-panel"));
    });

    elements.paintingReset.addEventListener("click", resetPaintingForm);

    elements.paintingForm.addEventListener("submit", async function (event) {
      event.preventDefault();
      const data = UI.readForm(event.currentTarget);
      const existing = data.id ? UI.getPainting(state.gallery, data.id) : null;
      let imagePath = data.image || (existing ? existing.image : DEFAULT_PAINTING_IMAGE);
      const selectedFile = elements.paintingImageFile.files && elements.paintingImageFile.files[0];

      if (selectedFile) {
        const uploadResult = await uploadPaintingImageSafe(selectedFile);
        if (!uploadResult.ok) {
          Flash.show(uploadResult.message || "Не удалось загрузить изображение.", "error");
          return;
        }
        imagePath = uploadResult.path;
      }

      const result = await Vault.upsertPainting({
        id: data.id || UI.createId("painting"),
        title: data.title,
        artist: data.artist,
        style: data.style,
        year: Number(data.year || new Date().getFullYear()),
        size: data.size,
        price: Number(data.price || 0),
        medium: data.medium,
        status: data.status,
        image: imagePath,
        summary: data.summary,
        description: data.description,
        featured: Boolean(event.currentTarget.elements.featured.checked)
      });

      await showSaveResult(result, existing ? "Картина обновлена." : "Картина добавлена.");
      resetPaintingForm();
    });

    document.addEventListener("click", function (event) {
      const button = event.target.closest("[data-action]");
      if (!button) {
        return;
      }
      handleAction(button.getAttribute("data-action"), button.getAttribute("data-id"));
    });
  }

  fillStyleSelect();
  resetPaintingForm();
  updateAccess();
  bindEvents();
})();
