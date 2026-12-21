const BASE_URL = "https://services.odata.org/V4/Northwind/Northwind.svc/";

class Product {
  constructor(raw, categoriesById, suppliersById) {
    this.id = raw.ProductID;
    this.name = raw.ProductName;
    this.categoryId = raw.CategoryID;
    this.categoryName = categoriesById.get(raw.CategoryID) ?? "—";
    this.supplierName = suppliersById.get(raw.SupplierID) ?? "—";
    this.unitPrice = Number(raw.UnitPrice) || 0;
    this.unitsInStock = Number(raw.UnitsInStock) || 0;
    this.unitsOnOrder = Number(raw.UnitsOnOrder) || 0;
    this.reorderLevel = Number(raw.ReorderLevel) || 0;
    this.discontinued = Boolean(raw.Discontinued);
  }

  needsReorder() {
    return !this.discontinued && this.unitsInStock <= this.reorderLevel;
  }

  get stockValue() {
    return this.unitPrice * this.unitsInStock;
  }
}

const SORT_COMPARATORS = {
  "price-asc": (a, b) => a.unitPrice - b.unitPrice,
  "price-desc": (a, b) => b.unitPrice - a.unitPrice,
  "stock-asc": (a, b) => a.unitsInStock - b.unitsInStock,
  "stock-desc": (a, b) => b.unitsInStock - a.unitsInStock,
};

function filterProducts(products, { categoryId = "", searchQuery = "" } = {}) {
  const hasCategoryFilter = categoryId !== "" && categoryId !== null && categoryId !== undefined;
  const targetCategoryId = Number(categoryId);
  const normalizedQuery = searchQuery.trim().toLowerCase();

  return products.filter((product) => {
    const matchesCategory = !hasCategoryFilter || product.categoryId === targetCategoryId;
    const matchesSearch = !normalizedQuery || product.name.toLowerCase().includes(normalizedQuery);
    return matchesCategory && matchesSearch;
  });
}

function sortProducts(products, sortBy) {
  const comparator = SORT_COMPARATORS[sortBy];
  if (!comparator) {
    return [...products];
  }
  return [...products].sort(comparator);
}

function calculateSummary(visibleProducts) {
  return visibleProducts.reduce(
    (acc, product) => {
      acc.totalCount += 1;
      if (product.needsReorder()) {
        acc.reorderCount += 1;
      }
      acc.totalStockValue += product.stockValue;
      return acc;
    },
    { totalCount: 0, reorderCount: 0, totalStockValue: 0 }
  );
}

async function fetchAllODataPages(endpoint) {
  const results = [];
  let nextUrl = new URL(endpoint, BASE_URL).href;

  while (nextUrl) {
    const response = await fetch(nextUrl);

    if (!response.ok) {
      throw new Error(`HTTP ${response.status} (${nextUrl})`);
    }

    const data = await response.json();
    results.push(...data.value);

    const nextLink = data["@odata.nextLink"];
    nextUrl = nextLink ? new URL(nextLink, BASE_URL).href : null;
  }

  return results;
}

async function loadCatalogData() {
  const [productsRaw, categoriesRaw, suppliersRaw] = await Promise.all([
    fetchAllODataPages("Products"),
    fetchAllODataPages("Categories"),
    fetchAllODataPages("Suppliers"),
  ]);

  const categoriesById = new Map(
    categoriesRaw.map((c) => [c.CategoryID, c.CategoryName])
  );
  const suppliersById = new Map(
    suppliersRaw.map((s) => [s.SupplierID, s.CompanyName])
  );

  return { productsRaw, categoriesById, suppliersById };
}

async function init() {
  try {
    const { productsRaw, categoriesById, suppliersById } = await loadCatalogData();
    const products = productsRaw.map(
      (raw) => new Product(raw, categoriesById, suppliersById)
    );

    const summaryAll = calculateSummary(products);
    const beveragesSorted = sortProducts(
      filterProducts(products, { categoryId: "1", searchQuery: "ch" }),
      "price-desc"
    );

    console.log("Підсумок по всіх товарах:", summaryAll);
    console.log("Фільтр (категорія 1 + 'ch', за спаданням ціни):", beveragesSorted);
    console.log("Підсумок по відфільтрованих:", calculateSummary(beveragesSorted));
  } catch (error) {
    console.error("Не вдалося завантажити каталог:", error);
  }
}

init();
