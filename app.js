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

    console.log("Усього товарів:", products.length);
    console.log("Перший товар (екземпляр Product):", products[0]);
    console.log("Вартість залишку (stockValue):", products[0].stockValue);
    console.log("Потребує дозамовлення (needsReorder):", products[0].needsReorder());
    console.log(
      "Скільки товарів потребують дозамовлення:",
      products.filter((p) => p.needsReorder()).length
    );
  } catch (error) {
    console.error("Не вдалося завантажити каталог:", error);
  }
}

init();
