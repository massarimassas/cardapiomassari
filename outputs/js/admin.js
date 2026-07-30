(function () {
  const STORAGE_KEY = "massari-admin-state-v1";
  const METRICS_KEY = "massari-metrics-v1";
  const STATE_VERSION = 2;
  const config = clone(window.MASSARI_STORE_CONFIG);
  const menuData = clone(window.MASSARI_MENU);
  const dayNames = ["Domingo", "Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado"];

  let adminState = normalizeAdminState(loadAdminState());

  function clone(value) {
    return JSON.parse(JSON.stringify(value));
  }

  function loadAdminState() {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEY)) || {};
    } catch (error) {
      return {};
    }
  }

  function saveAdminState() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(adminState));
  }

  function loadMetrics() {
    try {
      return JSON.parse(localStorage.getItem(METRICS_KEY)) || defaultMetrics();
    } catch (error) {
      return defaultMetrics();
    }
  }

  function defaultMetrics() {
    return {
      views: 0,
      addToCart: 0,
      checkouts: 0,
      whatsappFallbacks: 0,
      productAdds: {}
    };
  }

  function normalizeBusinessHours(hours) {
    const normalized = {};
    for (let day = 0; day <= 6; day += 1) {
      const value = hours?.[day];
      normalized[day] = value && value.open && value.close
        ? { open: value.open, close: value.close }
        : null;
    }
    return normalized;
  }

  function normalizeAdminState(saved) {
    const migratedRadius = saved.version ? saved.delivery?.radiusKm : saved.delivery?.radiusKm === 2 ? 1.5 : saved.delivery?.radiusKm;
    return {
      version: STATE_VERSION,
      storeMode: saved.storeMode || "auto",
      delivery: {
        radiusKm: Number(migratedRadius ?? config.delivery.radiusKm),
        nearFee: Number(saved.delivery?.nearFee ?? config.delivery.nearFee),
        farFee: Number(saved.delivery?.farFee ?? config.delivery.farFee)
      },
      coverage: {
        intro: saved.coverage?.intro ?? config.coverage.intro,
        areas: Array.isArray(saved.coverage?.areas) ? saved.coverage.areas : config.coverage.areas
      },
      businessHours: normalizeBusinessHours(saved.businessHours || config.businessHours),
      products: saved.products || {},
      customProducts: Array.isArray(saved.customProducts) ? saved.customProducts : [],
      productOrder: Array.isArray(saved.productOrder) ? saved.productOrder : []
    };
  }

  function getBaseProducts() {
    return menuData.products;
  }

  function getAllProducts() {
    const products = [...getBaseProducts(), ...adminState.customProducts];
    const order = adminState.productOrder;
    if (!order.length) return products;
    return products.sort((a, b) => {
      const aIndex = order.indexOf(a.id);
      const bIndex = order.indexOf(b.id);
      if (aIndex === -1 && bIndex === -1) return 0;
      if (aIndex === -1) return 1;
      if (bIndex === -1) return -1;
      return aIndex - bIndex;
    });
  }

  function getProduct(productId) {
    return getAllProducts().find((product) => product.id === productId);
  }

  function getProductState(product) {
    const overrides = adminState.products[product.id] || {};
    return {
      ...product,
      active: overrides.active ?? product.active,
      available: overrides.available ?? product.available ?? true,
      name: overrides.name ?? product.name,
      description: overrides.description ?? product.description,
      category: overrides.category ?? product.category,
      image: overrides.image ?? product.image,
      prices: {
        ...(product.prices || {}),
        ...(overrides.prices || {})
      },
      price: Number(overrides.price ?? product.price ?? 0)
    };
  }

  function getProductStatus(product) {
    const state = getProductState(product);
    if (!state.active) return "hidden";
    if (!state.available) return "paused";
    return "available";
  }

  function createId(name) {
    const base = (name || "produto")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "");
    return `${base || "produto"}-${Date.now().toString(36)}`;
  }

  function hydrateForm() {
    document.getElementById("adminStoreMode").value = adminState.storeMode;
    document.getElementById("adminRadiusKm").value = adminState.delivery.radiusKm;
    document.getElementById("adminNearFee").value = adminState.delivery.nearFee;
    document.getElementById("adminFarFee").value = adminState.delivery.farFee;
    document.getElementById("adminCoverageIntro").value = adminState.coverage.intro;
    document.getElementById("adminCoverageAreas").value = adminState.coverage.areas.join(", ");
    renderHours();
  }

  function renderHours() {
    document.getElementById("adminHours").innerHTML = dayNames.map((day, index) => {
      const hours = adminState.businessHours[index];
      return `
        <div class="admin-hour-row" data-day="${index}">
          <label class="check-line">
            <input type="checkbox" data-hour-open ${hours ? "checked" : ""} />
            ${day}
          </label>
          <input type="time" data-hour-start value="${hours?.open || "19:00"}" ${hours ? "" : "disabled"} />
          <input type="time" data-hour-end value="${hours?.close || "23:59"}" ${hours ? "" : "disabled"} />
        </div>
      `;
    }).join("");

    document.querySelectorAll("[data-hour-open]").forEach((input) => {
      input.addEventListener("change", () => {
        const row = input.closest("[data-day]");
        row.querySelectorAll("input[type='time']").forEach((timeInput) => {
          timeInput.disabled = !input.checked;
        });
      });
    });
  }

  function renderProducts() {
    document.getElementById("adminProducts").innerHTML = getAllProducts().map((product) => {
      const state = getProductState(product);
      const isPizza = state.category === "pizzas";
      const isCustom = adminState.customProducts.some((custom) => custom.id === product.id);

      return `
        <article class="admin-product-card" data-admin-product="${product.id}" draggable="true">
          <div class="admin-drag-handle" title="Arraste para reorganizar">Mover</div>
          <div class="admin-product-media">
            ${state.image ? `<img src="${state.image}" alt="${state.name}" />` : `<span>${state.name.slice(0, 1)}</span>`}
          </div>
          <div class="admin-product-fields">
            <div class="admin-row">
              <div>
                <label>Nome</label>
                <input type="text" data-product-name value="${escapeAttribute(state.name)}" />
              </div>
              <div>
                <label>Categoria</label>
                <select data-product-category>
                  <option value="pizzas" ${state.category === "pizzas" ? "selected" : ""}>Pizza</option>
                  <option value="drinks" ${state.category === "drinks" ? "selected" : ""}>Bebida</option>
                </select>
              </div>
              <div>
                <label>Status</label>
                <select data-product-status>
                  <option value="available" ${getProductStatus(product) === "available" ? "selected" : ""}>À venda</option>
                  <option value="paused" ${getProductStatus(product) === "paused" ? "selected" : ""}>Pausado</option>
                  <option value="hidden" ${getProductStatus(product) === "hidden" ? "selected" : ""}>Oculto</option>
                </select>
              </div>
            </div>

            <label>Descrição</label>
            <textarea data-product-description rows="2">${escapeHtml(state.description || "")}</textarea>

            <div class="admin-row">
              ${isPizza ? `
                <div>
                  <label>Brotinho</label>
                  <input type="number" min="0" step="0.01" data-product-price="brotinho" value="${state.prices.brotinho || 0}" />
                </div>
                <div>
                  <label>Família</label>
                  <input type="number" min="0" step="0.01" data-product-price="familia" value="${state.prices.familia || 0}" />
                </div>
              ` : `
                <div>
                  <label>Preço</label>
                  <input type="number" min="0" step="0.01" data-product-price="unit" value="${state.price || 0}" />
                </div>
              `}
            </div>

            <div class="admin-image-tools">
              <div>
                <label>URL da foto</label>
                <input type="text" data-product-image value="${escapeAttribute(state.image || "")}" placeholder="Cole uma URL, link externo ou caminho do projeto" />
              </div>
              <label class="admin-upload">
                Enviar foto
                <input type="file" accept="image/*" data-product-upload />
              </label>
            </div>

            <div class="admin-product-actions">
              <button class="admin-action secondary" type="button" data-duplicate-product>Duplicar</button>
              <button class="admin-action danger" type="button" data-delete-product>${isCustom ? "Excluir" : "Ocultar produto"}</button>
            </div>
          </div>
        </article>
      `;
    }).join("");

    document.querySelectorAll("[data-product-upload]").forEach((input) => {
      input.addEventListener("change", () => handleImageUpload(input));
    });
    document.querySelectorAll("[data-delete-product]").forEach((button) => {
      button.addEventListener("click", () => deleteProduct(button.closest("[data-admin-product]").dataset.adminProduct));
    });
    document.querySelectorAll("[data-duplicate-product]").forEach((button) => {
      button.addEventListener("click", () => duplicateProduct(button.closest("[data-admin-product]").dataset.adminProduct));
    });
    setupProductDrag();
  }

  function escapeAttribute(value) {
    return String(value || "").replace(/"/g, "&quot;");
  }

  function escapeHtml(value) {
    return String(value || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
  }

  function handleImageUpload(input) {
    const file = input.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      const row = input.closest("[data-admin-product]");
      row.querySelector("[data-product-image]").value = reader.result;
      const media = row.querySelector(".admin-product-media");
      media.innerHTML = `<img src="${reader.result}" alt="" />`;
    };
    reader.readAsDataURL(file);
  }

  function setupProductDrag() {
    let draggedId = null;

    document.querySelectorAll("[data-admin-product]").forEach((card) => {
      card.addEventListener("dragstart", () => {
        draggedId = card.dataset.adminProduct;
        card.classList.add("is-dragging");
      });

      card.addEventListener("dragend", () => {
        draggedId = null;
        card.classList.remove("is-dragging");
        syncProductOrderFromDom();
      });

      card.addEventListener("dragover", (event) => {
        event.preventDefault();
        const target = event.currentTarget;
        if (!draggedId || target.dataset.adminProduct === draggedId) return;

        const list = document.getElementById("adminProducts");
        const dragged = list.querySelector(`[data-admin-product="${draggedId}"]`);
        const rect = target.getBoundingClientRect();
        const shouldPlaceAfter = event.clientY > rect.top + rect.height / 2;
        list.insertBefore(dragged, shouldPlaceAfter ? target.nextSibling : target);
      });
    });
  }

  function syncProductOrderFromDom() {
    adminState.productOrder = uniqueIds(Array.from(document.querySelectorAll("[data-admin-product]"))
      .map((card) => card.dataset.adminProduct));
  }

  function uniqueIds(ids) {
    return [...new Set(ids.filter(Boolean))];
  }

  function addProduct() {
    const product = {
      id: createId("novo-produto"),
      category: "pizzas",
      active: true,
      available: true,
      name: "Novo produto",
      description: "",
      image: "",
      prices: { brotinho: 0, familia: 0 },
      allowAdditions: true
    };
    const currentOrder = uniqueIds(getAllProducts().map((item) => item.id));
    adminState.customProducts.push(product);
    adminState.productOrder = uniqueIds([...currentOrder, product.id]);
    renderProducts();
  }

  function duplicateProduct(productId) {
    const source = getProductState(getProduct(productId));
    const copy = {
      ...source,
      id: createId(source.name),
      name: `${source.name} cópia`
    };
    const currentOrder = uniqueIds(getAllProducts().map((item) => item.id));
    adminState.customProducts.push(copy);
    adminState.productOrder = uniqueIds([...currentOrder, copy.id]);
    renderProducts();
  }

  function deleteProduct(productId) {
    const isCustom = adminState.customProducts.some((product) => product.id === productId);
    if (isCustom) {
      adminState.customProducts = adminState.customProducts.filter((product) => product.id !== productId);
    } else {
      adminState.products[productId] = {
        ...(adminState.products[productId] || {}),
        active: false,
        available: false
      };
    }
    adminState.productOrder = adminState.productOrder.filter((id) => id !== productId);
    renderProducts();
  }

  function collectFormState() {
    syncProductOrderFromDom();
    adminState.storeMode = document.getElementById("adminStoreMode").value;
    adminState.delivery.radiusKm = Number(document.getElementById("adminRadiusKm").value);
    adminState.delivery.nearFee = Number(document.getElementById("adminNearFee").value);
    adminState.delivery.farFee = Number(document.getElementById("adminFarFee").value);
    adminState.coverage.intro = document.getElementById("adminCoverageIntro").value.trim();
    adminState.coverage.areas = document.getElementById("adminCoverageAreas").value
      .split(",")
      .map((area) => area.trim())
      .filter(Boolean);

    document.querySelectorAll("[data-day]").forEach((row) => {
      const day = row.dataset.day;
      const isOpen = row.querySelector("[data-hour-open]").checked;
      adminState.businessHours[day] = isOpen
        ? {
            open: row.querySelector("[data-hour-start]").value,
            close: row.querySelector("[data-hour-end]").value
          }
        : null;
    });

    document.querySelectorAll("[data-admin-product]").forEach((row) => {
      const productId = row.dataset.adminProduct;
      const product = getProduct(productId);
      const isCustom = adminState.customProducts.some((custom) => custom.id === productId);
      const category = row.querySelector("[data-product-category]").value;
      const status = row.querySelector("[data-product-status]").value;
      const active = status !== "hidden";
      const available = status === "available";
      const next = {
        active,
        available,
        category,
        name: row.querySelector("[data-product-name]").value.trim(),
        description: row.querySelector("[data-product-description]").value.trim(),
        image: row.querySelector("[data-product-image]").value.trim()
      };

      if (category === "pizzas") {
        next.prices = {
          brotinho: Number(row.querySelector('[data-product-price="brotinho"]')?.value || 0),
          familia: Number(row.querySelector('[data-product-price="familia"]')?.value || 0)
        };
      } else {
        next.price = Number(row.querySelector('[data-product-price="unit"]')?.value || 0);
      }

      if (isCustom) {
        const index = adminState.customProducts.findIndex((custom) => custom.id === productId);
        adminState.customProducts[index] = {
          ...product,
          ...next
        };
      } else {
        adminState.products[productId] = {
          ...(adminState.products[productId] || {}),
          ...next
        };
      }
    });
  }

  function saveAdminConfig() {
    collectFormState();
    saveAdminState();
    alert("Alterações salvas.");
    renderProducts();
  }

  function renderMetrics() {
    const metrics = loadMetrics();
    const favoriteId = Object.entries(metrics.productAdds || {}).sort((a, b) => b[1] - a[1])[0]?.[0];
    const favorite = favoriteId ? getProduct(favoriteId)?.name : "Sem dados ainda";
    document.getElementById("metricList").innerHTML = [
      ["Visualizações neste navegador", metrics.views || 0],
      ["Itens adicionados", metrics.addToCart || 0],
      ["Pedidos enviados", metrics.checkouts || 0],
      ["Fallback WhatsApp Web", metrics.whatsappFallbacks || 0],
      ["Produto mais adicionado", favorite]
    ].map(([label, value]) => `<div class="metric"><span>${label}</span><strong>${value}</strong></div>`).join("");
  }

  function exportAdminData() {
    collectFormState();
    document.getElementById("adminDataBox").value = JSON.stringify(adminState, null, 2);
  }

  function importAdminData() {
    try {
      adminState = normalizeAdminState(JSON.parse(document.getElementById("adminDataBox").value));
      saveAdminState();
      hydrateForm();
      renderProducts();
      alert("Dados importados.");
    } catch (error) {
      alert("Não consegui importar esse JSON.");
    }
  }

  function resetAdminData() {
    if (!confirm("Limpar os ajustes salvos neste navegador?")) return;
    localStorage.removeItem(STORAGE_KEY);
    adminState = normalizeAdminState({});
    hydrateForm();
    renderProducts();
    alert("Ajustes locais removidos.");
  }

  function setupNavigation() {
    document.querySelectorAll("[data-admin-section]").forEach((button) => {
      button.addEventListener("click", () => {
        document.querySelectorAll("[data-admin-section]").forEach((nav) => nav.classList.toggle("is-active", nav === button));
        document.querySelectorAll("[data-admin-panel]").forEach((panel) => {
          panel.classList.toggle("is-active", panel.dataset.adminPanel === button.dataset.adminSection);
        });
      });
    });
  }

  function init() {
    hydrateForm();
    renderProducts();
    renderMetrics();
    setupNavigation();
    document.getElementById("saveAdminConfig").addEventListener("click", saveAdminConfig);
    document.getElementById("addProductButton").addEventListener("click", addProduct);
    document.getElementById("exportAdminData").addEventListener("click", exportAdminData);
    document.getElementById("importAdminData").addEventListener("click", importAdminData);
    document.getElementById("resetAdminData").addEventListener("click", resetAdminData);
  }

  init();
})();
