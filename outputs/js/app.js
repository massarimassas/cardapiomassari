(function () {
  const STORAGE_KEY = "massari-admin-state-v1";
  const METRICS_KEY = "massari-metrics-v1";
  const STATE_VERSION = 2;
  const config = clone(window.MASSARI_STORE_CONFIG);
  const menuData = clone(window.MASSARI_MENU);

  const dataStore = {
    load() {
      try {
        return JSON.parse(localStorage.getItem(STORAGE_KEY)) || {};
      } catch (error) {
        return {};
      }
    },
    save(value) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(value));
    }
  };

  const metricsStore = {
    load() {
      try {
        return JSON.parse(localStorage.getItem(METRICS_KEY)) || defaultMetrics();
      } catch (error) {
        return defaultMetrics();
      }
    },
    save(value) {
      localStorage.setItem(METRICS_KEY, JSON.stringify(value));
    },
    track(name, payload = {}) {
      const metrics = this.load();
      metrics[name] = (metrics[name] || 0) + 1;
      if (payload.productId) {
        metrics.productAdds[payload.productId] = (metrics.productAdds[payload.productId] || 0) + 1;
      }
      this.save(metrics);
    }
  };

  let adminState = normalizeAdminState(dataStore.load());
  let cart = [];
  let currentCategory = "pizzas";
  let storeIsOpen = false;
  let deliveryQuote = {
    status: "empty",
    fee: null,
    distanceKm: null,
    address: ""
  };
  let deliveryTimer;
  let originCoordsPromise;

  const formatMoney = (value) =>
    value.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

  function clone(value) {
    return JSON.parse(JSON.stringify(value));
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

  function getProduct(productId) {
    return getAllProducts().find((product) => product.id === productId);
  }

  function getAllProducts() {
    const products = [...menuData.products, ...adminState.customProducts];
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

  function getVisibleProducts(category = currentCategory) {
    return getAllProducts()
      .map(getProductState)
      .filter((product) => product.category === category && product.active);
  }

  function getSubtotal() {
    return cart.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
  }

  function getOrderTotal() {
    const subtotal = getSubtotal();
    return subtotal + (subtotal > 0 ? deliveryQuote.fee || 0 : 0);
  }

  function formatKm(value) {
    return `${value.toLocaleString("pt-BR", { maximumFractionDigits: 1 })} km`;
  }

  function setupStaticContent() {
    document.getElementById("coverageIntro").textContent = adminState.coverage.intro;
    document.getElementById("coverageList").textContent = adminState.coverage.areas.join(", ");
    document.getElementById("hoursText").textContent = formatBusinessHours(adminState.businessHours);
    document.getElementById("payment").innerHTML = config.paymentMethods
      .map((method) => `<option value="${method}">${method}</option>`)
      .join("");
  }

  function formatBusinessHours(hours) {
    const dayNames = ["Domingo", "Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado"];
    return dayNames.map((day, index) => {
      const value = hours[index];
      return value ? `${day}: ${value.open} às ${value.close}` : `${day}: fechada`;
    }).join(". ");
  }

  function renderMenu() {
    const menu = document.getElementById("menu");
    const products = getVisibleProducts();

    if (!products.length) {
      menu.innerHTML = `<div class="empty">Nenhum item disponível nesta categoria no momento.</div>`;
      return;
    }

    menu.innerHTML = products.map((product) => renderProductCard(product)).join("");

    menu.querySelectorAll("select[data-size]").forEach((select) => {
      select.addEventListener("change", () => updateCardPrice(select.dataset.productId));
    });

    menu.querySelectorAll("[data-add]").forEach((button) => {
      button.addEventListener("click", () => addToCart(button.dataset.add));
    });

    updateStoreStatus();
  }

  function renderProductCard(product) {
    const isPizza = product.category === "pizzas";
    const price = isPizza ? product.prices.brotinho : product.price;
    const media = product.image
      ? `<img class="item-photo" src="${product.image}" alt="${product.name}" loading="lazy" />`
      : `<div class="item-photo placeholder" aria-hidden="true">${product.name.slice(0, 1)}</div>`;

    return `
      <article class="item">
        ${media}
        <div class="item-body">
          <div class="item-top">
            <div>
              <h3>${product.name}</h3>
              <p>${product.description}</p>
            </div>
            <span class="price" id="price-${product.id}">${formatMoney(price)}</span>
          </div>
          ${isPizza ? renderPizzaControls(product) : renderSimpleControls(product)}
        </div>
      </article>
    `;
  }

  function renderPizzaControls(product) {
    const buttonText = product.available ? "Adicionar" : "Indisponível";
    return `
      <div class="select-wrap">
        <label for="size-${product.id}">Tamanho</label>
        <select id="size-${product.id}" data-size data-product-id="${product.id}">
          <option value="brotinho">Brotinho 18 cm - ${formatMoney(product.prices.brotinho)}</option>
          <option value="familia">Família 35 cm - ${formatMoney(product.prices.familia)}</option>
        </select>
      </div>
      <div class="controls">
        <span></span>
        <button class="add-btn" type="button" data-add="${product.id}" data-available="${product.available}">${buttonText}</button>
      </div>
    `;
  }

  function renderSimpleControls(product) {
    const buttonText = product.available ? "Adicionar" : "Indisponível";
    return `
      <div class="controls">
        <span></span>
        <button class="add-btn" type="button" data-add="${product.id}" data-available="${product.available}">${buttonText}</button>
      </div>
    `;
  }

  function updateCardPrice(productId) {
    const product = getProductState(getProduct(productId));
    const selectedSize = document.getElementById(`size-${productId}`)?.value;
    const price = selectedSize ? product.prices[selectedSize] : product.price;
    document.getElementById(`price-${productId}`).textContent = formatMoney(Number(price));
  }

  function addToCart(productId) {
    if (!storeIsOpen) {
      alert("A Massari está fora do horário de funcionamento. Você pode navegar pelo cardápio, mas os pedidos ficam indisponíveis agora.");
      return;
    }

    const product = getProductState(getProduct(productId));
    if (!product.available) {
      alert("Esse item está temporariamente indisponível.");
      return;
    }

    const selectedSize = document.getElementById(`size-${productId}`)?.value || null;
    const additions = [];
    const selectedAdditions = additions.map((addition) => addition.id);
    const basePrice = selectedSize ? Number(product.prices[selectedSize]) : Number(product.price);
    const additionsTotal = additions.reduce((sum, addition) => sum + addition.price, 0);
    const unitPrice = basePrice + additionsTotal;
    const key = [product.id, selectedSize || "unit", selectedAdditions.sort().join(",")].join("|");
    const existing = cart.find((item) => item.key === key);

    if (existing) {
      existing.quantity += 1;
    } else {
      cart.push({
        key,
        productId: product.id,
        name: product.name,
        category: product.category,
        size: selectedSize,
        additions,
        basePrice,
        quantity: 1,
        unitPrice
      });
    }

    metricsStore.track("addToCart", { productId: product.id });
    renderCart();
  }

  function calculateCartItemUnitPrice(item) {
    const additionsTotal = item.additions.reduce((sum, addition) => sum + addition.price, 0);
    return Number(item.basePrice ?? item.unitPrice - additionsTotal) + additionsTotal;
  }

  function renderCart() {
    const cartItems = document.getElementById("cartItems");
    const count = cart.reduce((sum, item) => sum + item.quantity, 0);
    const subtotal = getSubtotal();
    const total = getOrderTotal();

    document.getElementById("cartCount").textContent = count;
    document.getElementById("subtotal").textContent = formatMoney(subtotal);
    document.getElementById("deliveryFee").textContent = deliveryQuote.fee === null
      ? ["loading", "typing"].includes(deliveryQuote.status) ? "Calculando..." : "Informe o endereço"
      : formatMoney(deliveryQuote.fee);
    document.getElementById("total").textContent = formatMoney(total);
    document.getElementById("mobileCartSummary").textContent = `Seu pedido: ${formatMoney(total)}`;
    document.getElementById("mobileCartBar").hidden = count === 0;

    if (cart.length === 0) {
      cartItems.innerHTML = `<div class="empty">Selecione um item para montar o pedido.</div>`;
    } else {
      cartItems.innerHTML = cart.map((item, index) => renderCartLine(item, index)).join("");
    }

    cartItems.querySelectorAll("[data-minus]").forEach((button) => {
      button.addEventListener("click", () => changeQuantity(Number(button.dataset.minus), -1));
    });

    cartItems.querySelectorAll("[data-plus]").forEach((button) => {
      button.addEventListener("click", () => changeQuantity(Number(button.dataset.plus), 1));
    });

    cartItems.querySelectorAll("[data-cart-addition]").forEach((input) => {
      input.addEventListener("change", () => updateCartItemAdditions(Number(input.dataset.cartAddition)));
    });

    renderUpsell();
  }

  function updateCartItemAdditions(index) {
    const item = cart[index];
    const selectedIds = Array.from(document.querySelectorAll(`[data-cart-addition="${index}"]:checked`))
      .map((input) => input.value);

    item.additions = selectedIds
      .map((id) => menuData.additions.find((addition) => addition.id === id))
      .filter(Boolean);
    item.unitPrice = calculateCartItemUnitPrice(item);
    item.key = [item.productId, item.size || "unit", selectedIds.sort().join(",")].join("|");

    renderCart();
  }

  function renderCartLine(item, index) {
    const sizeText = item.size ? window.MASSARI_MENU.sizes[item.size] : "Unidade";
    const additionsText = item.additions.length
      ? `<small>Adicionais: ${item.additions.map((addition) => addition.name).join(", ")}</small>`
      : "";
    const additionsEditor = item.category === "pizzas"
      ? `
        <div class="cart-additions" aria-label="Editar adicionais">
          ${menuData.additions.map((addition) => `
            <label class="check-line">
              <input
                type="checkbox"
                value="${addition.id}"
                data-cart-addition="${index}"
                ${item.additions.some((selected) => selected.id === addition.id) ? "checked" : ""}
              />
              ${addition.name} + ${formatMoney(addition.price)}
            </label>
          `).join("")}
        </div>
      `
      : "";

    return `
      <div class="cart-line">
        <div>
          <strong>${item.name}</strong><br />
          <span>${sizeText} - ${formatMoney(item.unitPrice)}</span>
          ${additionsText}
          ${additionsEditor}
        </div>
        <div class="qty">
          <span>${formatMoney(item.unitPrice * item.quantity)}</span>
          <div class="qty-actions" aria-label="Quantidade">
            <button class="icon-btn" type="button" data-minus="${index}" aria-label="Diminuir">-</button>
            <strong>${item.quantity}</strong>
            <button class="icon-btn" type="button" data-plus="${index}" aria-label="Aumentar">+</button>
          </div>
        </div>
      </div>
    `;
  }

  function renderUpsell() {
    const upsellBox = document.getElementById("upsellBox");
    const hasFamilyPizza = cart.some((item) => item.size === "familia");
    const hasDrink = cart.some((item) => item.category === "drinks");
    const drink = getVisibleProducts("drinks")[0];

    if (!hasFamilyPizza || hasDrink || !drink) {
      upsellBox.hidden = true;
      upsellBox.innerHTML = "";
      return;
    }

    upsellBox.hidden = false;
    upsellBox.innerHTML = `
      <strong>Combo inteligente</strong>
      <span>Adicionar ${drink.name} por ${formatMoney(drink.price)}?</span>
      <button type="button" data-upsell="${drink.id}">Adicionar bebida</button>
    `;
    upsellBox.querySelector("[data-upsell]").addEventListener("click", () => addToCart(drink.id));
  }

  function changeQuantity(index, amount) {
    cart[index].quantity += amount;
    if (cart[index].quantity <= 0) {
      cart.splice(index, 1);
    }
    renderCart();
  }

  function buildMessage() {
    const name = document.getElementById("customerName").value.trim();
    const address = document.getElementById("deliveryAddress").value.trim();
    const payment = document.getElementById("payment").value;
    const notes = document.getElementById("notes").value.trim();
    const subtotal = getSubtotal();
    const total = getOrderTotal();
    const lines = cart.map((item) => {
      const size = item.size ? ` (${window.MASSARI_MENU.sizes[item.size]})` : "";
      const additions = item.additions.length ? ` + ${item.additions.map((addition) => addition.name).join(", ")}` : "";
      return `- ${item.quantity}x ${item.name}${size}${additions} - ${formatMoney(item.unitPrice * item.quantity)}`;
    });

    return [
      "Olá, Massari! Quero fazer um pedido:",
      "",
      ...lines,
      "",
      `Subtotal: ${formatMoney(subtotal)}`,
      `Entrega: ${formatMoney(deliveryQuote.fee)}${deliveryQuote.distanceKm ? ` (${formatKm(deliveryQuote.distanceKm)})` : ""}`,
      `Total: ${formatMoney(total)}`,
      name ? `Nome: ${name}` : "",
      address ? `Endereço: ${address}` : "",
      `Pagamento: ${payment}`,
      notes ? `Observações: ${notes}` : ""
    ].filter(Boolean).join("\n");
  }

  function normalizeAddress(address) {
    const hasCity = /rio de janeiro|rj/i.test(address);
    return hasCity ? `${address}, Brasil` : `${address}, Rio de Janeiro, RJ, Brasil`;
  }

  async function geocodeAddress(address) {
    const url = new URL("https://nominatim.openstreetmap.org/search");
    url.searchParams.set("format", "json");
    url.searchParams.set("limit", "1");
    url.searchParams.set("countrycodes", "br");
    url.searchParams.set("accept-language", "pt-BR");
    url.searchParams.set("q", normalizeAddress(address));

    const response = await fetch(url.toString());
    if (!response.ok) {
      throw new Error("Não foi possível consultar o endereço.");
    }

    const data = await response.json();
    if (!data.length) {
      throw new Error("Endereço não encontrado.");
    }

    return {
      lat: Number(data[0].lat),
      lon: Number(data[0].lon)
    };
  }

  function getOriginCoords() {
    if (!originCoordsPromise) {
      originCoordsPromise = geocodeAddress(config.restaurantAddress);
    }
    return originCoordsPromise;
  }

  function calculateDistanceKm(from, to) {
    const earthRadiusKm = 6371;
    const toRadians = (degrees) => degrees * Math.PI / 180;
    const dLat = toRadians(to.lat - from.lat);
    const dLon = toRadians(to.lon - from.lon);
    const lat1 = toRadians(from.lat);
    const lat2 = toRadians(to.lat);
    const a = Math.sin(dLat / 2) ** 2 +
      Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) ** 2;
    return earthRadiusKm * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  }

  function setDeliveryStatus(message, status = "") {
    const deliveryStatus = document.getElementById("deliveryStatus");
    deliveryStatus.textContent = message;
    deliveryStatus.classList.toggle("is-ready", status === "ready");
    deliveryStatus.classList.toggle("is-error", status === "error");
  }

  async function calculateDeliveryFee() {
    clearTimeout(deliveryTimer);
    const address = document.getElementById("deliveryAddress").value.trim();

    if (address.length < 8) {
      deliveryQuote = { status: "empty", fee: null, distanceKm: null, address: "" };
      setDeliveryStatus("Informe o endereço para calcular a taxa de entrega.");
      renderCart();
      return;
    }

    deliveryQuote = { status: "loading", fee: null, distanceKm: null, address };
    setDeliveryStatus("Calculando taxa de entrega...");
    renderCart();

    try {
      const [origin, destination] = await Promise.all([
        getOriginCoords(),
        geocodeAddress(address)
      ]);
      const distanceKm = calculateDistanceKm(origin, destination);
      const fee = distanceKm <= adminState.delivery.radiusKm ? adminState.delivery.nearFee : adminState.delivery.farFee;

      deliveryQuote = { status: "ready", fee, distanceKm, address };
      setDeliveryStatus(`Entrega calculada: ${formatKm(distanceKm)} da Massari. Taxa de ${formatMoney(fee)}.`, "ready");
    } catch (error) {
      deliveryQuote = { status: "error", fee: null, distanceKm: null, address };
      setDeliveryStatus("Não consegui localizar esse endereço. Confira rua, número e bairro para calcular a entrega.", "error");
    }

    renderCart();
  }

  function scheduleDeliveryCalculation() {
    clearTimeout(deliveryTimer);
    const address = document.getElementById("deliveryAddress").value.trim();
    deliveryQuote = address.length < 8
      ? { status: "empty", fee: null, distanceKm: null, address: "" }
      : { status: "typing", fee: null, distanceKm: null, address };
    setDeliveryStatus(address.length < 8
      ? "Informe o endereço para calcular a taxa de entrega."
      : "Aguardando endereço completo para calcular a entrega...");
    renderCart();
    deliveryTimer = setTimeout(calculateDeliveryFee, 900);
  }

  function parseTimeToMinutes(time) {
    const [hours, minutes] = time.split(":").map(Number);
    return hours * 60 + minutes;
  }

  function getStoreState(date = new Date()) {
    if (adminState.storeMode === "open") {
      return { isOpen: true, label: "Aberto agora" };
    }
    if (adminState.storeMode === "closed") {
      return { isOpen: false, label: "Fechado temporariamente" };
    }

    const todayHours = adminState.businessHours[date.getDay()];
    if (!todayHours) {
      return { isOpen: false, label: "Fechado agora" };
    }

    const now = date.getHours() * 60 + date.getMinutes();
    const open = parseTimeToMinutes(todayHours.open);
    const close = parseTimeToMinutes(todayHours.close);
    const isOpen = close > open ? now >= open && now < close : now >= open || now < close;

    return {
      isOpen,
      label: isOpen ? `Aberto agora, até ${todayHours.close}` : `Fechado agora, abre às ${todayHours.open}`
    };
  }

  function updateStoreStatus() {
    const state = getStoreState();
    storeIsOpen = state.isOpen;

    document.getElementById("storeStatusHero").textContent = state.label;
    document.getElementById("storeStatusCart").textContent = state.label;
    document.getElementById("storeStatusHero").classList.toggle("is-closed", !storeIsOpen);
    document.getElementById("checkoutBtn").disabled = !storeIsOpen;
    document.getElementById("checkoutBtn").textContent = storeIsOpen ? "Finalizar no WhatsApp" : "Pedido indisponível agora";

    document.querySelectorAll(".add-btn").forEach((button) => {
      const available = button.dataset.available === "true";
      button.disabled = !storeIsOpen || !available;
      button.textContent = !storeIsOpen ? "Fechado" : available ? "Adicionar" : "Indisponível";
    });
  }

  function checkout() {
    if (!storeIsOpen) {
      alert("A Massari está fora do horário de funcionamento. Volte no horário de atendimento para finalizar o pedido.");
      return;
    }
    if (!cart.length) {
      alert("Adicione pelo menos um item ao pedido.");
      return;
    }
    if (!document.getElementById("deliveryAddress").value.trim()) {
      alert("Informe o endereço de entrega para calcular a taxa.");
      return;
    }
    if (deliveryQuote.status !== "ready") {
      alert("Aguarde o cálculo da taxa de entrega ou confira o endereço informado.");
      calculateDeliveryFee();
      return;
    }

    metricsStore.track("checkouts");
    const message = encodeURIComponent(buildMessage());
    const appUrl = `whatsapp://send?phone=${config.whatsappNumber}&text=${message}`;
    const webUrl = `https://api.whatsapp.com/send?phone=${config.whatsappNumber}&text=${message}`;
    const fallbackLink = document.getElementById("fallbackLink");

    fallbackLink.href = webUrl;
    fallbackLink.classList.remove("is-visible");
    window.location.href = appUrl;

    setTimeout(() => {
      fallbackLink.classList.add("is-visible");
      metricsStore.track("whatsappFallbacks");
    }, 1500);
  }

  function clearCart() {
    cart = [];
    deliveryQuote = { status: "empty", fee: null, distanceKm: null, address: "" };
    document.getElementById("deliveryAddress").value = "";
    setDeliveryStatus("Informe o endereço para calcular a taxa de entrega.");
    renderCart();
  }

  function setupTabs() {
    document.querySelectorAll("[data-category]").forEach((button) => {
      button.addEventListener("click", () => {
        currentCategory = button.dataset.category;
        document.querySelectorAll("[data-category]").forEach((tab) => tab.classList.toggle("is-active", tab === button));
        const subtitle = document.getElementById("menuSubtitle");
        if (subtitle) {
          subtitle.textContent = currentCategory === "pizzas"
            ? "Brotinho 18 cm e Família 35 cm"
            : "Bebidas para acompanhar";
        }
        renderMenu();
      });
    });
  }

  function setupEvents() {
    document.getElementById("checkoutBtn").addEventListener("click", checkout);
    document.getElementById("clearBtn").addEventListener("click", clearCart);
    document.getElementById("deliveryAddress").addEventListener("input", scheduleDeliveryCalculation);
    document.getElementById("deliveryAddress").addEventListener("blur", calculateDeliveryFee);
    document.getElementById("mobileCartButton").addEventListener("click", () => document.getElementById("cart").scrollIntoView());
    document.getElementById("fallbackLink").addEventListener("click", () => metricsStore.track("whatsappFallbacks"));
  }

  function init() {
    metricsStore.track("views");
    setupStaticContent();
    setupTabs();
    setupEvents();
    renderMenu();
    renderCart();
    updateStoreStatus();
    setInterval(updateStoreStatus, 60000);
  }

  init();
})();

