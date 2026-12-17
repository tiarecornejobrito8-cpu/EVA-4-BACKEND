/* =========================
   Constantes y estado global
   ========================= */
const STORAGE_KEYS = {
  access: "rutasur_access_token",
  refresh: "rutasur_refresh_token",
  username: "rutasur_username",
};

const ENDPOINTS = {
  clientes: "/api/clientes/",
  categorias: "/api/categorias/",
  vehiculos: "/api/vehiculos/",
  ordenes: "/api/ordenes/",
};

const FIELD_LABELS = {
  rut: "RUT",
  nombre: "Nombre",
  correo: "Correo",
  telefono: "Teléfono",
  descripcion: "Descripción",
  patente: "Patente",
  marca: "Marca",
  modelo: "Modelo",
  anio: "Año",
  propietario: "Propietario",
  folio: "Folio",
  vehiculo: "Vehículo",
  categoria: "Categoría",
  costo_total: "Costo total",
  estado: "Estado",
  diagnostico: "Diagnóstico",
};

const ESTADO_LABELS = {
  INGRESADA: "Ingresada",
  EN_REPARACION: "En reparación",
  FINALIZADA: "Finalizada",
};

const state = {
  clientes: [],
  allCategorias: [],
  categoriasVisibles: [],
  categoriaFilter: "all",
  vehiculos: [],
  ordenes: [],
  modal: {
    entity: null,
    id: null,
  },
};

/* =========================
   Utilidades
   ========================= */
const $ = (id) => document.getElementById(id);

const escapeHtml = (value) =>
  String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

const formatCLP = (value) => {
  const amount = Number(value);
  if (Number.isNaN(amount)) {
    return "$0";
  }
  return "$" + amount.toLocaleString("es-CL", { maximumFractionDigits: 0 });
};

function getCookie(name) {
  const parts = document.cookie ? document.cookie.split("; ") : [];
  for (const part of parts) {
    const index = part.indexOf("=");
    if (index > -1 && part.slice(0, index) === name) {
      return decodeURIComponent(part.slice(index + 1));
    }
  }
  return null;
}

function showAlert(message, type = "ok") {
  const alertBox = $("globalAlert");
  alertBox.className = "alert show " + (type === "err" ? "alert-err" : "alert-ok");
  $("globalAlertText").textContent = message;
}

function hideAlert() {
  $("globalAlert").className = "alert";
}

function formatApiError(data, status) {
  if (!data) {
    return "No se pudo completar la operación.";
  }
  if (typeof data === "string") {
    return data;
  }
  if (status === 401 && data.detail) {
    return "Usuario o contraseña incorrectos.";
  }
  if (typeof data.detail === "string") {
    return data.detail;
  }
  if (typeof data === "object") {
    const lines = Object.entries(data).map(([key, value]) => {
      const text = Array.isArray(value) ? value.join(" ") : value;
      if (key === "non_field_errors") {
        return text;
      }
      const label = FIELD_LABELS[key] || key;
      return `${label}: ${text}`;
    });
    if (lines.length) {
      return lines.join("\n");
    }
  }
  return "Revisa los datos ingresados e inténtalo nuevamente.";
}

/* =========================
   Sesión JWT y navegación
   ========================= */
const isAuthenticated = () => Boolean(sessionStorage.getItem(STORAGE_KEYS.access));

function saveTokens(access, refresh, username) {
  if (access) {
    sessionStorage.setItem(STORAGE_KEYS.access, access);
  }
  if (refresh) {
    sessionStorage.setItem(STORAGE_KEYS.refresh, refresh);
  }
  if (username) {
    sessionStorage.setItem(STORAGE_KEYS.username, username);
  }
}

function clearTokens() {
  sessionStorage.removeItem(STORAGE_KEYS.access);
  sessionStorage.removeItem(STORAGE_KEYS.refresh);
  sessionStorage.removeItem(STORAGE_KEYS.username);
}

function syncNavButton() {
  $("openPortalBtn").textContent = isAuthenticated() ? "Ir al panel" : "Acceso Equipo";
}

function showPublicSite() {
  document.body.classList.remove("portal-mode");
  $("publicSite").classList.remove("hidden");
  $("portalView").classList.add("hidden");
  syncNavButton();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function showPortal() {
  if (!isAuthenticated()) {
    openLoginModal();
    return;
  }
  document.body.classList.add("portal-mode");
  $("publicSite").classList.add("hidden");
  $("portalView").classList.remove("hidden");
  $("userChip").textContent = sessionStorage.getItem(STORAGE_KEYS.username) || "equipo";
  syncNavButton();
  window.scrollTo({ top: 0 });
}

function openLoginModal() {
  const errorBox = $("loginError");
  errorBox.className = "alert alert-err";
  errorBox.textContent = "";
  $("loginModal").classList.add("open");
  setTimeout(() => $("loginUsername").focus(), 40);
}

function closeLoginModal() {
  $("loginModal").classList.remove("open");
}

async function openLoginOrPortal() {
  if (isAuthenticated()) {
    showPortal();
    await loadAllData(false);
  } else {
    openLoginModal();
  }
}

function logout(message = "", expired = false) {
  clearTokens();
  closeModal();
  hideAlert();
  showPublicSite();
  if (expired && message) {
    openLoginModal();
    const errorBox = $("loginError");
    errorBox.textContent = message;
    errorBox.className = "alert alert-err show";
  }
}

/* =========================
   Cliente HTTP autenticado
   ========================= */
async function refreshAccessToken() {
  const refresh = sessionStorage.getItem(STORAGE_KEYS.refresh);
  if (!refresh) {
    return false;
  }
  const response = await fetch("/api/token/refresh/", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Accept": "application/json",
    },
    body: JSON.stringify({ refresh }),
  });
  if (!response.ok) {
    return false;
  }
  const data = await response.json();
  if (!data.access) {
    return false;
  }
  saveTokens(data.access, data.refresh || refresh, null);
  return true;
}

async function apiFetch(url, options = {}, retried = false) {
  const headers = {
    "Accept": "application/json",
    ...(options.headers || {}),
  };

  const accessToken = sessionStorage.getItem(STORAGE_KEYS.access);
  if (accessToken) {
    headers.Authorization = `Bearer ${accessToken}`;
  }

  if (options.body && !headers["Content-Type"]) {
    headers["Content-Type"] = "application/json";
  }

  const csrfToken = getCookie("csrftoken");
  if (csrfToken && options.method && options.method !== "GET") {
    headers["X-CSRFToken"] = csrfToken;
  }

  const response = await fetch(url, { ...options, headers });

  if (response.status === 401 && !retried) {
    const refreshed = await refreshAccessToken();
    if (refreshed) {
      return apiFetch(url, options, true);
    }
    logout("Tu sesión expiró. Vuelve a ingresar.", true);
    throw new Error("Sesión expirada");
  }

  if (response.status === 204) {
    return null;
  }

  const contentType = response.headers.get("content-type") || "";
  const data = contentType.includes("application/json")
    ? await response.json()
    : await response.text();

  if (!response.ok) {
    throw new Error(formatApiError(data, response.status));
  }

  return data;
}

/* =========================
   Carga de datos y KPIs
   ========================= */
async function setCategoriaFilter(filter) {
  state.categoriaFilter = filter;
  document.querySelectorAll(".btn-filter").forEach((button) => {
    button.classList.toggle("active", button.dataset.catFilter === filter);
  });

  const query = filter === "all" ? "" : `?activa=${filter}`;
  try {
    state.categoriasVisibles = await apiFetch(`${ENDPOINTS.categorias}${query}`);
    renderCategorias();
  } catch (error) {
    showAlert(error.message, "err");
  }
}

async function loadAllData(notify = false) {
  try {
    const [clientes, allCategorias, vehiculos, ordenes] = await Promise.all([
      apiFetch(ENDPOINTS.clientes),
      apiFetch(ENDPOINTS.categorias),
      apiFetch(ENDPOINTS.vehiculos),
      apiFetch(ENDPOINTS.ordenes),
    ]);

    state.clientes = clientes;
    state.allCategorias = allCategorias;
    state.vehiculos = vehiculos;
    state.ordenes = ordenes;

    if (state.categoriaFilter === "all") {
      state.categoriasVisibles = allCategorias;
    } else {
      state.categoriasVisibles = await apiFetch(
        `${ENDPOINTS.categorias}?activa=${state.categoriaFilter}`
      );
    }

    renderKPIs();
    renderClientes();
    renderCategorias();
    renderVehiculos();
    renderOrdenes();

    if (notify) {
      showAlert("Información actualizada.", "ok");
    }
  } catch (error) {
    if (error.message !== "Sesión expirada") {
      showAlert(error.message, "err");
    }
  }
}

function renderKPIs() {
  const activas = state.allCategorias.filter((cat) => cat.activa).length;
  const enPausa = state.allCategorias.length - activas;
  const totalMonto = state.ordenes.reduce(
    (sum, orden) => sum + (Number(orden.costo_total) || 0),
    0
  );

  $("kpiClientes").textContent = state.clientes.length;
  $("kpiCategorias").textContent = state.allCategorias.length;
  $("kpiCategoriasSub").textContent = `${activas} activas / ${enPausa} en pausa`;
  $("kpiVehiculos").textContent = state.vehiculos.length;
  $("kpiOrdenes").textContent = state.ordenes.length;
  $("kpiOrdenesSub").textContent = `Total órdenes: ${formatCLP(totalMonto)}`;
}

function getEntityLabel(entity, id) {
  const config = {
    clientes: [state.clientes, "nombre"],
    categorias: [state.allCategorias, "nombre"],
    vehiculos: [state.vehiculos, "patente"],
    ordenes: [state.ordenes, "folio"],
  };
  const [list, key] = config[entity];
  const item = list.find((entry) => entry.id === id);
  return item ? item[key] : `registro #${id}`;
}

/* =========================
   Render de tablas
   ========================= */
function renderClientes() {
  const query = ($("search-clientes").value || "").trim().toLowerCase();
  const rows = query
    ? state.clientes.filter((c) =>
        `${c.rut} ${c.nombre} ${c.correo} ${c.telefono}`.toLowerCase().includes(query)
      )
    : state.clientes;

  const tbody = $("tbody-clientes");
  if (!rows.length) {
    tbody.innerHTML = '<tr><td colspan="5" class="empty-row">No hay clientes para mostrar.</td></tr>';
    return;
  }

  tbody.innerHTML = rows
    .map((c) => `
      <tr>
        <td><strong>${escapeHtml(c.rut)}</strong></td>
        <td>${escapeHtml(c.nombre)}</td>
        <td>${escapeHtml(c.correo)}</td>
        <td>${escapeHtml(c.telefono)}</td>
        <td>
          <div class="actions-cell">
            <button class="btn btn-light btn-sm" type="button" onclick="openModal('clientes', ${c.id})">Editar</button>
            <button class="btn btn-danger btn-sm" type="button" onclick="deleteEntity('clientes', ${c.id})">Eliminar</button>
          </div>
        </td>
      </tr>
    `)
    .join("");
}

function renderCategorias() {
  const tbody = $("tbody-categorias");
  if (!state.categoriasVisibles.length) {
    tbody.innerHTML = '<tr><td colspan="4" class="empty-row">No hay categorías para este filtro.</td></tr>';
    return;
  }

  tbody.innerHTML = state.categoriasVisibles
    .map((c) => {
      const badgeClass = c.activa ? "badge-ok" : "badge-off";
      const statusText = c.activa ? "Activa" : "En pausa";
      const toggleText = c.activa ? "Pausar" : "Activar";
      return `
        <tr>
          <td><strong>${escapeHtml(c.nombre)}</strong></td>
          <td>${escapeHtml(c.descripcion)}</td>
          <td><span class="badge ${badgeClass}">${statusText}</span></td>
          <td>
            <div class="actions-cell">
              <button class="btn btn-light btn-sm" type="button" onclick="toggleCategoria(${c.id}, ${!c.activa})">${toggleText}</button>
              <button class="btn btn-light btn-sm" type="button" onclick="openModal('categorias', ${c.id})">Editar</button>
              <button class="btn btn-danger btn-sm" type="button" onclick="deleteEntity('categorias', ${c.id})">Eliminar</button>
            </div>
          </td>
        </tr>
      `;
    })
    .join("");
}

function renderVehiculos() {
  const query = ($("search-vehiculos").value || "").trim().toLowerCase();
  const rows = query
    ? state.vehiculos.filter((v) =>
        `${v.patente} ${v.marca} ${v.modelo} ${v.anio} ${v.propietario_nombre || ""}`
          .toLowerCase()
          .includes(query)
      )
    : state.vehiculos;

  const tbody = $("tbody-vehiculos");
  if (!rows.length) {
    tbody.innerHTML = '<tr><td colspan="6" class="empty-row">No hay vehículos para mostrar.</td></tr>';
    return;
  }

  tbody.innerHTML = rows
    .map((v) => {
      const ownerLabel = v.propietario_nombre || `Cliente #${v.propietario}`;
      return `
        <tr>
          <td><strong>${escapeHtml(v.patente)}</strong></td>
          <td>${escapeHtml(v.marca)}</td>
          <td>${escapeHtml(v.modelo)}</td>
          <td>${escapeHtml(v.anio)}</td>
          <td>${escapeHtml(ownerLabel)}</td>
          <td>
            <div class="actions-cell">
              <button class="btn btn-light btn-sm" type="button" onclick="openModal('vehiculos', ${v.id})">Editar</button>
              <button class="btn btn-danger btn-sm" type="button" onclick="deleteEntity('vehiculos', ${v.id})">Eliminar</button>
            </div>
          </td>
        </tr>
      `;
    })
    .join("");
}

function renderOrdenes() {
  const query = ($("search-ordenes").value || "").trim().toLowerCase();
  const rows = query
    ? state.ordenes.filter((o) =>
        `${o.folio} ${o.vehiculo_patente || ""} ${o.categoria_nombre || ""} ${o.diagnostico} ${o.estado}`
          .toLowerCase()
          .includes(query)
      )
    : state.ordenes;

  const tbody = $("tbody-ordenes");
  if (!rows.length) {
    tbody.innerHTML = '<tr><td colspan="7" class="empty-row">No hay órdenes para mostrar.</td></tr>';
    return;
  }

  tbody.innerHTML = rows
    .map((o) => {
      const vehiculoLabel = o.vehiculo_patente || `Vehículo #${o.vehiculo}`;
      const categoriaLabel = o.categoria_nombre || `Servicio #${o.categoria}`;
      return `
        <tr>
          <td><strong>${escapeHtml(o.folio)}</strong></td>
          <td>${escapeHtml(vehiculoLabel)}</td>
          <td>${escapeHtml(categoriaLabel)}</td>
          <td class="diag-cell">${escapeHtml(o.diagnostico)}</td>
          <td><strong>${formatCLP(o.costo_total)}</strong></td>
          <td>
            <select
              class="estado-select st-${escapeHtml(o.estado)}"
              onchange="patchOrden(${o.id}, this.value)"
            >
              <option value="INGRESADA" ${o.estado === "INGRESADA" ? "selected" : ""}>Ingresada</option>
              <option value="EN_REPARACION" ${o.estado === "EN_REPARACION" ? "selected" : ""}>En reparación</option>
              <option value="FINALIZADA" ${o.estado === "FINALIZADA" ? "selected" : ""}>Finalizada</option>
            </select>
          </td>
          <td>
            <div class="actions-cell">
              <button class="btn btn-light btn-sm" type="button" onclick="openModal('ordenes', ${o.id})">Editar</button>
              <button class="btn btn-danger btn-sm" type="button" onclick="deleteEntity('ordenes', ${o.id})">Eliminar</button>
            </div>
          </td>
        </tr>
      `;
    })
    .join("");
}

/* =========================
   Acciones rápidas CRUD
   ========================= */
async function toggleCategoria(id, newValue) {
  try {
    await apiFetch(`${ENDPOINTS.categorias}${id}/`, {
      method: "PATCH",
      body: JSON.stringify({ activa: newValue }),
    });
    await loadAllData(false);
    const label = newValue ? "Activa" : "En pausa";
    showAlert(`Categoría marcada como ${label}.`, "ok");
  } catch (error) {
    showAlert(error.message, "err");
  }
}

async function patchOrden(id, newStatus) {
  try {
    await apiFetch(`${ENDPOINTS.ordenes}${id}/`, {
      method: "PATCH",
      body: JSON.stringify({ estado: newStatus }),
    });
    await loadAllData(false);
    const statusLabel = ESTADO_LABELS[newStatus] || newStatus;
    showAlert(`Estado actualizado a ${statusLabel}.`, "ok");
  } catch (error) {
    showAlert(error.message, "err");
    await loadAllData(false);
  }
}

async function deleteEntity(entity, id) {
  const label = getEntityLabel(entity, id);
  if (!confirm(`¿Seguro que deseas eliminar "${label}"?`)) {
    return;
  }
  try {
    await apiFetch(`${ENDPOINTS[entity]}${id}/`, {
      method: "DELETE",
    });
    await loadAllData(false);
    showAlert(`"${label}" eliminado correctamente.`, "ok");
  } catch (error) {
    showAlert(error.message, "err");
  }
}

/* =========================
   Modales y formularios
   ========================= */
function openModal(entity, id = null) {
  state.modal = { entity, id };

  const errorBox = $("modalError");
  errorBox.className = "alert alert-err";
  errorBox.textContent = "";

  const titles = {
    clientes: id ? "Editar cliente" : "Nuevo cliente",
    categorias: id ? "Editar categoría" : "Nueva categoría",
    vehiculos: id ? "Editar vehículo" : "Nuevo vehículo",
    ordenes: id ? "Editar orden de trabajo" : "Nueva orden de trabajo",
  };
  $("modalTitle").textContent = titles[entity];

  const collections = {
    clientes: state.clientes,
    categorias: state.allCategorias,
    vehiculos: state.vehiculos,
    ordenes: state.ordenes,
  };
  const item = id ? collections[entity].find((entry) => entry.id === id) : null;
  const fields = $("modalFields");

  if (entity === "clientes") {
    fields.innerHTML = `
      <div class="form-group">
        <label for="f_rut">RUT</label>
        <input id="f_rut" class="form-control" placeholder="12345678-9" value="${escapeHtml(item?.rut)}" />
        <span class="form-hint">Sin puntos ni espacios, con guion.</span>
      </div>
      <div class="form-group">
        <label for="f_nombre">Nombre o razón social</label>
        <input id="f_nombre" class="form-control" value="${escapeHtml(item?.nombre)}" />
      </div>
      <div class="form-group">
        <label for="f_correo">Correo electrónico</label>
        <input id="f_correo" class="form-control" type="email" value="${escapeHtml(item?.correo)}" />
      </div>
      <div class="form-group">
        <label for="f_telefono">Teléfono</label>
        <input id="f_telefono" class="form-control" placeholder="+56912345678" value="${escapeHtml(item?.telefono)}" />
      </div>
    `;
  } else if (entity === "categorias") {
    const checked = (item ? item.activa : true) ? "checked" : "";
    fields.innerHTML = `
      <div class="form-group">
        <label for="f_nombre">Nombre del servicio</label>
        <input id="f_nombre" class="form-control" value="${escapeHtml(item?.nombre)}" />
      </div>
      <div class="form-group">
        <label for="f_descripcion">Descripción</label>
        <textarea id="f_descripcion" class="form-control">${escapeHtml(item?.descripcion)}</textarea>
      </div>
      <div class="form-group">
        <label class="checkbox-row">
          <input id="f_activa" type="checkbox" ${checked} />
          Disponible en taller
        </label>
      </div>
    `;
  } else if (entity === "vehiculos") {
    const ownerOptions = state.clientes
      .map((c) => {
        const selected = item && Number(item.propietario) === c.id ? "selected" : "";
        return `<option value="${c.id}" ${selected}>${escapeHtml(c.nombre)} (${escapeHtml(c.rut)})</option>`;
      })
      .join("");

    fields.innerHTML = `
      <div class="form-group">
        <label for="f_patente">Patente</label>
        <input id="f_patente" class="form-control" placeholder="ABCD12" value="${escapeHtml(item?.patente)}" />
        <span class="form-hint">Se guardará en mayúsculas (mínimo 6 caracteres).</span>
      </div>
      <div class="form-group">
        <label for="f_marca">Marca</label>
        <input id="f_marca" class="form-control" value="${escapeHtml(item?.marca)}" />
      </div>
      <div class="form-group">
        <label for="f_modelo">Modelo</label>
        <input id="f_modelo" class="form-control" value="${escapeHtml(item?.modelo)}" />
      </div>
      <div class="form-group">
        <label for="f_anio">Año</label>
        <input id="f_anio" class="form-control" type="number" step="1" value="${escapeHtml(item?.anio ?? 2024)}" />
      </div>
      <div class="form-group">
        <label for="f_propietario">Propietario</label>
        <select id="f_propietario" class="form-control">${ownerOptions}</select>
      </div>
    `;
  } else {
    const vehiculoOptions = state.vehiculos
      .map((v) => {
        const selected = item && Number(item.vehiculo) === v.id ? "selected" : "";
        return `<option value="${v.id}" ${selected}>${escapeHtml(v.patente)} — ${escapeHtml(v.marca)} ${escapeHtml(v.modelo)}</option>`;
      })
      .join("");

    const categoriaOptions = state.allCategorias
      .map((c) => {
        const selected = item && Number(item.categoria) === c.id ? "selected" : "";
        const suffix = c.activa ? "" : " (En pausa)";
        return `<option value="${c.id}" ${selected}>${escapeHtml(c.nombre)}${suffix}</option>`;
      })
      .join("");

    fields.innerHTML = `
      <div class="form-group">
        <label for="f_folio">Folio</label>
        <input id="f_folio" class="form-control" placeholder="OT-1007" value="${escapeHtml(item?.folio)}" />
      </div>
      <div class="form-group">
        <label for="f_vehiculo">Vehículo</label>
        <select id="f_vehiculo" class="form-control">${vehiculoOptions}</select>
      </div>
      <div class="form-group">
        <label for="f_categoria">Servicio</label>
        <select id="f_categoria" class="form-control">${categoriaOptions}</select>
      </div>
      <div class="form-group">
        <label for="f_costo_total">Costo total (CLP)</label>
        <input id="f_costo_total" class="form-control" type="number" step="0.01" placeholder="85000.00" value="${escapeHtml(item?.costo_total)}" />
      </div>
      <div class="form-group">
        <label for="f_estado">Estado</label>
        <select id="f_estado" class="form-control">
          <option value="INGRESADA" ${item?.estado === "INGRESADA" ? "selected" : ""}>Ingresada</option>
          <option value="EN_REPARACION" ${item?.estado === "EN_REPARACION" ? "selected" : ""}>En reparación</option>
          <option value="FINALIZADA" ${item?.estado === "FINALIZADA" ? "selected" : ""}>Finalizada</option>
        </select>
      </div>
      <div class="form-group">
        <label for="f_diagnostico">Diagnóstico</label>
        <textarea id="f_diagnostico" class="form-control">${escapeHtml(item?.diagnostico)}</textarea>
        <span class="form-hint">Describe el trabajo (mínimo 15 caracteres para finalizar).</span>
      </div>
    `;
  }

  $("modalBackdrop").classList.add("open");
}

function closeModal() {
  $("modalBackdrop").classList.remove("open");
}

function buildPayload(entity) {
  if (entity === "clientes") {
    return {
      rut: $("f_rut").value.trim(),
      nombre: $("f_nombre").value.trim(),
      correo: $("f_correo").value.trim(),
      telefono: $("f_telefono").value.trim(),
    };
  }

  if (entity === "categorias") {
    return {
      nombre: $("f_nombre").value.trim(),
      descripcion: $("f_descripcion").value.trim(),
      activa: $("f_activa").checked,
    };
  }

  if (entity === "vehiculos") {
    const anioRaw = $("f_anio").value;
    return {
      patente: $("f_patente").value.trim(),
      marca: $("f_marca").value.trim(),
      modelo: $("f_modelo").value.trim(),
      anio: anioRaw === "" ? null : Number(anioRaw),
      propietario: Number($("f_propietario").value),
    };
  }

  const costoRaw = $("f_costo_total").value;
  return {
    folio: $("f_folio").value.trim(),
    vehiculo: Number($("f_vehiculo").value),
    categoria: Number($("f_categoria").value),
    costo_total: costoRaw === "" ? "" : Number(costoRaw).toFixed(2),
    estado: $("f_estado").value,
    diagnostico: $("f_diagnostico").value.trim(),
  };
}

/* =========================
   Eventos e inicialización
   ========================= */
$("loginModal").addEventListener("click", (event) => {
  if (event.target.id === "loginModal") {
    closeLoginModal();
  }
});

$("modalBackdrop").addEventListener("click", (event) => {
  if (event.target.id === "modalBackdrop") {
    closeModal();
  }
});

$("loginForm").addEventListener("submit", async (event) => {
  event.preventDefault();
  const errorBox = $("loginError");
  errorBox.className = "alert alert-err";

  const username = $("loginUsername").value.trim();
  const password = $("loginPassword").value;

  if (!username || !password) {
    errorBox.textContent = "Ingresa tu usuario y contraseña.";
    errorBox.className = "alert alert-err show";
    return;
  }

  try {
    const response = await fetch("/api/token/", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Accept": "application/json",
      },
      body: JSON.stringify({ username, password }),
    });

    const data = await response.json();
    if (!response.ok) {
      errorBox.textContent = formatApiError(data, response.status);
      errorBox.className = "alert alert-err show";
      return;
    }

    saveTokens(data.access, data.refresh, username);
    $("loginPassword").value = "";
    closeLoginModal();
    showPortal();
    await loadAllData(false);
    showAlert(`Bienvenido, ${username}.`, "ok");
  } catch {
    errorBox.textContent = "No fue posible iniciar sesión. Verifica que el servidor esté encendido.";
    errorBox.className = "alert alert-err show";
  }
});

$("logoutBtn").addEventListener("click", () => logout());

document.querySelectorAll(".tab-btn").forEach((button) => {
  button.addEventListener("click", () => {
    const targetTab = button.dataset.tab;
    document.querySelectorAll(".tab-btn").forEach((tabButton) => {
      tabButton.classList.toggle("active", tabButton === button);
    });
    ["ordenes", "vehiculos", "clientes", "categorias"].forEach((tabName) => {
      $(`tab-${tabName}`).classList.toggle("hidden", tabName !== targetTab);
    });
  });
});

$("entityForm").addEventListener("submit", async (event) => {
  event.preventDefault();
  const { entity, id } = state.modal;
  const errorBox = $("modalError");
  errorBox.className = "alert alert-err";

  const payload = buildPayload(entity);
  const url = id ? `${ENDPOINTS[entity]}${id}/` : ENDPOINTS[entity];
  const method = id ? "PUT" : "POST";

  try {
    await apiFetch(url, {
      method,
      body: JSON.stringify(payload),
    });
    closeModal();
    await loadAllData(false);
    const message = id
      ? "Cambios guardados correctamente."
      : "Registro creado correctamente.";
    showAlert(message, "ok");
  } catch (error) {
    errorBox.textContent = error.message;
    errorBox.className = "alert alert-err show";
  }
});

(async () => {
  syncNavButton();
  if (isAuthenticated()) {
    showPortal();
    await loadAllData(false);
  } else {
    showPublicSite();
  }
})();