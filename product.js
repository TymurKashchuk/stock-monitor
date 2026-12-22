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
