const BASE_URL = "https://services.odata.org/V4/Northwind/Northwind.svc/";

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
    console.log("Завантажено товарів:", productsRaw.length);
    console.log("Категорій:", categoriesById.size, "| Постачальників:", suppliersById.size);
    console.log("Приклад першого товару:", productsRaw[0]);
  } catch (error) {
    console.error("Не вдалося завантажити каталог:", error);
  }
}

init();
