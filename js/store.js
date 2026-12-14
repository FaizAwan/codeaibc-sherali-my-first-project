/* ===== Data store =====
   Synchronous in-memory store persisted to localStorage. All page modules
   use this small API: list / find / add / update / remove / setSettings. */

// Pages registry must exist before any pages/*.js script runs (app.js loads last)
window.Pages = window.Pages || {};

const Store = (() => {
  const KEY = "gcbms_v1";
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

  function seed() {
    const now = new Date();
    const day = (n) => new Date(now.getTime() - n * 86400000).toISOString();
    const products = [
      { id: "p9", name: "Spanish Latte", sku: "BEV-009", barcode: "8900001000097", category: "Beverages", costPrice: 300, sellPrice: 400, stock: 50, minStock: 10, mfgDate: day(0).slice(0,10), expiryDate: day(-0).slice(0,10), description: "Rich espresso blended with condensed milk.", variations: "Hot, Iced", image: "https://i.pinimg.com/1200x/56/6b/1f/566b1f516f4b3f506b4c441ea353f1a6.jpg" },
      { id: "p10", name: "Black Americano", sku: "BEV-010", barcode: "8900001000103", category: "Beverages", costPrice: 250, sellPrice: 350, stock: 50, minStock: 10, mfgDate: day(0).slice(0,10), expiryDate: day(-0).slice(0,10), description: "A bold and smooth espresso diluted with hot water, delivering a rich coffee aroma, deep flavor, and a clean, refreshing finish. Served black, with no milk or sugar.", variations: "Hot, Iced", image: "https://i.pinimg.com/736x/61/a3/b5/61a3b50d987e73f48002a6fd6d104770.jpg" },
      { id: "p11", name: "Hazelnut Velvet", sku: "BEV-011", barcode: "8900001000110", category: "Beverages", costPrice: 300, sellPrice: 400, stock: 50, minStock: 10, mfgDate: day(0).slice(0,10), expiryDate: day(-0).slice(0,10), description: "A rich and creamy coffee blended with the smooth, nutty sweetness of hazelnut, topped with a velvety layer of frothy goodness. Every sip is a perfect blend of warmth, sweetness, and indulgence.", variations: "Hot, Iced", image: "https://i.pinimg.com/736x/cc/af/49/ccaf49d9884d8c1b9df275e9cd0c4896.jpg" }
    ];
    const ingredients = [
      { id: "i1", name: "Flour", unit: "kg", stock: 40, minStock: 10, costPerUnit: 60, expiryDate: day(-120).slice(0,10) },
      { id: "i2", name: "Sugar", unit: "kg", stock: 25, minStock: 8, costPerUnit: 55, expiryDate: day(-200).slice(0,10) },
      { id: "i3", name: "Butter", unit: "kg", stock: 6, minStock: 5, costPerUnit: 480, expiryDate: day(-10).slice(0,10) },
      { id: "i4", name: "Milk", unit: "ltr", stock: 30, minStock: 10, costPerUnit: 60, expiryDate: day(-3).slice(0,10) },
      { id: "i5", name: "Dark Chocolate", unit: "kg", stock: 4, minStock: 3, costPerUnit: 700, expiryDate: day(-90).slice(0,10) },
      { id: "i6", name: "Eggs", unit: "pcs", stock: 180, minStock: 60, costPerUnit: 8, expiryDate: day(-14).slice(0,10) }
    ];
    const suppliers = [
      { id: "s1", name: "Fresh Mill Co.", contact: "Rahul Mehta", phone: "9810000001", email: "sales@freshmill.test", address: "Industrial Area, Block 4" },
      { id: "s2", name: "Dairy Valley", contact: "Anita Rao", phone: "9810000002", email: "orders@dairyvalley.test", address: "Dairy Road 12" },
      { id: "s3", name: "Choco Import House", contact: "Vikram Singh", phone: "9810000003", email: "vikram@chocoimport.test", address: "Port Zone 7" }
    ];
    // Recipes removed: they referenced products that no longer exist
    const recipes = [];
    const customers = [
      { id: "c1", name: "Priya Sharma", phone: "9876500001", email: "priya@mail.test", address: "12 Lake View", birthday: "1990-01-01", points: 240, outstanding: 0 },
      { id: "c2", name: "Arjun Patel", phone: "9876500002", email: "arjun@mail.test", address: "5 Market Lane", birthday: "1985-03-12", points: 80, outstanding: 350 },
      { id: "c3", name: "Meera Iyer", phone: "9876500003", email: "meera@mail.test", address: "88 Park Street", birthday: "1995-07-22", points: 15, outstanding: 0 }
    ];
    const orders = [
      { id: "o1", number: "ORD-1001", type: "Custom Cake", customerId: "c1", customerName: "Priya Sharma", phone: "9876500001", description: "2-tier chocolate cake, 'Happy Birthday Aanya'", instructions: "Less sugar, no nuts", deliveryDate: day(-1).slice(0,10), deliveryTime: "18:00", total: 2400, advance: 1000, status: "Preparing", createdAt: day(1), channel: "Walk-in" },
      { id: "o2", number: "ORD-1002", type: "Online", customerId: "c2", customerName: "Arjun Patel", phone: "9876500002", description: "Bread x3, Croissant x6", instructions: "", deliveryDate: day(0).slice(0,10), deliveryTime: "10:00", total: 690, advance: 0, status: "Pending", createdAt: day(0), channel: "Online" }
    ];
    const sales = [];
    const productionBatches = [];
    const stockMoves = [];
    const expenses = [
      { id: "e1", date: day(0).slice(0,10), category: "Rent", amount: 4500, note: "Shop rent" },
      { id: "e2", date: day(1).slice(0,10), category: "Electricity", amount: 1200, note: "Monthly bill" },
      { id: "e3", date: day(2).slice(0,10), category: "Wages", amount: 3000, note: "Helper salary" }
    ];
    let n = 0;
    for (let d = 0; d < 60; d++) {
      const count = 2 + Math.floor(Math.random() * 5);
      for (let k = 0; k < count; k++) {
        const p = products[Math.floor(Math.random() * products.length)];
        const qty = 1 + Math.floor(Math.random() * 4);
        const total = p.sellPrice * qty;
        sales.push({ id: "s" + (++n), invoice: "INV-" + String(2000 + n), date: day(d), items: [{ productId: p.id, name: p.name, price: p.sellPrice, qty, subtotal: total }], subtotal: total, discount: 0, tax: 0, total, paid: total, due: 0, method: ["Cash","Card","Bank Transfer"][k % 3], customerId: null, returned: false });
      }
    }
    return {
      products, ingredients, suppliers, recipes, customers, orders, sales,
      productionBatches, stockMoves, expenses, purchases: [],
      settings: { currency: "Rs ", taxRate: 5, shopName: "Shaikhs Bakery" },
      loyaltyRate: 100
    };
  }

  let data = load();
  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) return JSON.parse(raw);
    } catch (e) { /* ignore corrupt data */ }
    const s = seed();
    localStorage.setItem(KEY, JSON.stringify(s));
    return s;
  }
  function save() { localStorage.setItem(KEY, JSON.stringify(data)); }

  return {
    uid,
    all: () => data,
    get: (col) => data[col],
    list: (col) => data[col] || [],
    find: (col, id) => (data[col] || []).find((x) => x.id === id),
    add(col, item) {
      item.id = item.id || uid();
      data[col].push(item); save();
      return item;
    },
    update(col, id, patch) {
      const i = data[col].findIndex((x) => x.id === id);
      if (i >= 0) {
        data[col][i] = { ...data[col][i], ...patch }; save();
        return data[col][i];
      }
      return null;
    },
    remove(col, id) {
      data[col] = data[col].filter((x) => x.id !== id); save();
    },
    setSettings(patch) {
      data.settings = { ...data.settings, ...patch }; save();
    },
    reset() { data = seed(); save(); },
    save
  };
})();