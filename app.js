let allProducts = [];
let hasLoadedData = false;

const elements = {
  summaryTotal: document.getElementById("summary-total"),
  summaryReorder: document.getElementById("summary-reorder"),
  summaryValue: document.getElementById("summary-value"),
  searchInput: document.getElementById("search-input"),
  categorySelect: document.getElementById("category-select"),
  sortSelect: document.getElementById("sort-select"),
  loadingState: document.getElementById("loading-state"),
  errorState: document.getElementById("error-state"),
  errorMessage: document.getElementById("error-message"),
  retryBtn: document.getElementById("retry-btn"),
  emptyState: document.getElementById("empty-state"),
  tableSection: document.getElementById("table-section"),
  tableBody: document.getElementById("products-tbody"),
};

function setViewState(state, message = "") {
  elements.loadingState.hidden = state !== "loading";
  elements.errorState.hidden = state !== "error";
  elements.emptyState.hidden = state !== "empty";
  elements.tableSection.hidden = state !== "table";

  const controlsDisabled = state === "loading" || state === "error";
  elements.searchInput.disabled = controlsDisabled;
  elements.categorySelect.disabled = controlsDisabled;
  elements.sortSelect.disabled = controlsDisabled;

  if (state === "error") {
    elements.errorMessage.textContent = message || "Не вдалося завантажити дані.";
  }
}

function renderCategoryOptions(categoriesById) {
  elements.categorySelect.innerHTML = '<option value="">Усі категорії</option>';

  const sortedCategories = [...categoriesById.entries()].sort((a, b) =>
    a[1].localeCompare(b[1])
  );

  for (const [id, name] of sortedCategories) {
    const option = document.createElement("option");
    option.value = String(id);
    option.textContent = name;
    elements.categorySelect.appendChild(option);
  }
}

function renderSummary(summary) {
  elements.summaryTotal.textContent = String(summary.totalCount);
  elements.summaryReorder.textContent = String(summary.reorderCount);
  elements.summaryValue.textContent = `$${summary.totalStockValue.toFixed(2)}`;
}

function createCell(label, text, isNumeric = false) {
  const td = document.createElement("td");
  td.dataset.label = label;
  td.textContent = text;
  if (isNumeric) {
    td.classList.add("col-num");
  }
  return td;
}

function getProductStatus(product) {
  if (product.needsReorder()) {
    return { text: "Потребує дозамовлення", className: "badge--reorder" };
  }
  if (product.discontinued) {
    return { text: "Знято з продажу", className: "badge--discontinued" };
  }
  return { text: "У нормі", className: "badge--ok" };
}

function renderTable(products) {
  elements.tableBody.innerHTML = "";
  const fragment = document.createDocumentFragment();

  for (const product of products) {
    const tr = document.createElement("tr");
    if (product.needsReorder()) {
      tr.classList.add("product-row--reorder");
    } else if (product.discontinued) {
      tr.classList.add("product-row--discontinued");
    }

    tr.appendChild(createCell("Назва", product.name));
    tr.appendChild(createCell("Категорія", product.categoryName));
    tr.appendChild(createCell("Постачальник", product.supplierName));
    tr.appendChild(createCell("Ціна", `$${product.unitPrice.toFixed(2)}`, true));
    tr.appendChild(createCell("Залишок", String(product.unitsInStock), true));

    const statusTd = document.createElement("td");
    statusTd.dataset.label = "Статус";
    const badge = document.createElement("span");
    const status = getProductStatus(product);
    badge.className = `badge ${status.className}`;
    badge.textContent = status.text;
    statusTd.appendChild(badge);
    tr.appendChild(statusTd);

    fragment.appendChild(tr);
  }

  elements.tableBody.appendChild(fragment);
}

function updateView() {
  if (!hasLoadedData) {
    return;
  }

  const filtered = filterProducts(allProducts, {
    categoryId: elements.categorySelect.value,
    searchQuery: elements.searchInput.value,
  });
  const sorted = sortProducts(filtered, elements.sortSelect.value);
  const summary = calculateSummary(sorted);

  renderSummary(summary);

  if (sorted.length === 0) {
    elements.tableBody.innerHTML = "";
    setViewState("empty");
    return;
  }

  renderTable(sorted);
  setViewState("table");
}

async function init() {
  hasLoadedData = false;
  setViewState("loading");

  try {
    const { productsRaw, categoriesById, suppliersById } = await loadCatalogData();
    allProducts = productsRaw.map(
      (raw) => new Product(raw, categoriesById, suppliersById)
    );
    hasLoadedData = true;

    renderCategoryOptions(categoriesById);
    updateView();
  } catch (error) {
    hasLoadedData = false;
    renderSummary({ totalCount: 0, reorderCount: 0, totalStockValue: 0 });
    setViewState("error", `Не вдалося завантажити дані: ${error.message}`);
  }
}

elements.searchInput.addEventListener("input", updateView);
elements.categorySelect.addEventListener("change", updateView);
elements.sortSelect.addEventListener("change", updateView);
elements.retryBtn.addEventListener("click", init);

init();
