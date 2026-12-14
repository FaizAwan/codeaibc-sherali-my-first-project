/* ===== Data store =====
   Synchronous in-memory store persisted to localStorage, mirrored to Supabase
   when js/config.js has credentials (see js/db.js). All existing page modules
   use this API unchanged. */
window.Pages = window.Pages || {};

const Store = (() => {
  const KEY = "gcbms_v1";
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

  function seed() {
    const now = new Date();
    const day = (n) => new Date(now.getTime() - n * 86400000).toISOString();
    const products = [
      { id: "p1", name: "Chocolate Truffle Cake", sku: "CAKE-001", barcode: "8900001000011", category: "Cakes", costPrice: 600, sellPrice: 1100, stock: 12, minStock: 4, mfgDate: day(1).slice(0,10), expiryDate: day(-4).slice(0,10), description: "Rich dark chocolate layers with truffle cream.", variations: "1 kg, 500 g", image: "" },
      { id: "p2", name: "Sourdough Loaf", sku: "BRD-002", barcode: "8900001000028", category: "Bread", costPrice: 80, sellPrice: 180, stock: 25, minStock: 10, mfgDate: day(0).slice(0,10), expiryDate: day(-2).slice(0,10), description: "Naturally leavened country loaf.", variations: "Regular", image: "" },
      { id: "p3", name: "Butter Croissant", sku: "PST-003", barcode: "8900001000035", category: "Pastries", costPrice: 35, sellPrice: 90, stock: 40, minStock: 15, mfgDate: day(0).slice(0,10), expiryDate: day(-1).slice(0,10), description: "Flaky, buttery laminated dough.", variations: "Plain, Almond", image: "" },
      { id: "p4", name: "Glazed Donut", sku: "DNT-004", barcode: "8900001000042", category: "Donuts", costPrice: 18, sellPrice: 55, stock: 6, minStock: 12, mfgDate: day(0).slice(0,10), expiryDate: day(-1).slice(0,10), description: "Soft donut with sugar glaze.", variations: "Vanilla, Strawberry", image: "" },
      { id: "p5", name: "Choco Chip Cookies (6pc)", sku: "CKE-005", barcode: "8900001000059", category: "Cookies", costPrice: 60, sellPrice: 150, stock: 30, minStock: 8, mfgDate: day(2).slice(0,10), expiryDate: day(-20).slice(0,10), description: "Crisp edges, chewy centre.", variations: "6 pc, 12 pc", image: "" },
      { id: "p6", name: "Vanilla Cupcake", sku: "CUP-006", barcode: "8900001000066", category: "Cupcakes", costPrice: 25, sellPrice: 70, stock: 18, minStock: 10, mfgDate: day(0).slice(0,10), expiryDate: day(-1).slice(0,10), description: "Vanilla sponge with buttercream.", variations: "Single", image: "" },
      { id: "p7", name: "Masala Chai", sku: "BEV-007", barcode: "8900001000073", category: "Beverages", costPrice: 15, sellPrice: 40, stock: 50, minStock: 10, mfgDate: day(0).slice(0,10), expiryDate: day(-0).slice(0,10), description: "Spiced milk tea.", variations: "Small, Large", image: "" },
      { id: "p8", name: "Cheese Puff Snack", sku: "SNK-008", barcode: "8900001000080", category: "Snacks", costPrice: 20, sellPrice: 45, stock: 3, minStock: 10, mfgDate: day(3).slice(0,10), expiryDate: day(-10).slice(0,10), description: "Crispy baked cheese puffs.", variations: "Regular", image: "" }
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
    const recipes = [
      { id: "r1", productId: "p2", yield: 10, items: [{ ingredientId: "i1", qty: 5 }, { ingredientId: "i4", qty: 2 }, { ingredientId: "i2", qty: 0.3 }] },
      { id: "r2", productId: "p1", yield: 5, items: [{ ingredientId: "i1", qty: 1 }, { ingredientId: "i5", qty: 0.6 }, { ingredientId: "i3", qty: 0.4 }, { ingredientId: "i6", qty: 6 }, { ingredientId: "i2", qty: 0.5 }] },
      { id: "r3", productId: "p3", yield: 20, items: [{ ingredientId: "i1", qty: 2 }, { ingredientId: "i3", qty: 1.2 }, { ingredientId: "i4", qty: 0.5 }] }
    ];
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
      settings: { currency: "₹", taxRate: 5, shopName: "Shaikhs Bakery" },
      site: {
        announcement: "Fresh batches every morning — order before 10 am for same-day delivery!",
        offer: "Buy 6 cupcakes, get 2 free — this week only",
        about: "Shaikhs Bakery has been baking fresh bread, cakes and snacks with love since day one. We use quality ingredients, traditional recipes and not a single shortcut.",
        phone: "+91 98765 43210", address: "12 Baker Street, Hyderabad", hours: "Mon–Sun, 7 am – 10 pm",
        instagram: "https://instagram.com", facebook: "https://facebook.com", whatsapp: "https://wa.me/919876543210"
      },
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

  // Mirror writes to Supabase (fire-and-forget; local always succeeds first)
  function mirror(op, col, item) { if (Db.enabled()) Db.push(op, col, item); }

  // On start: if Supabase is configured, refresh local cache from the database
  if (Db.enabled()) {
    Db.pull().then((remote) => {
      if (!remote) return;
      Db.COLLECTIONS.forEach((col) => { if (remote[col]) data[col] = remote[col]; });
      if (remote.settings) data.settings = { ...data.settings, ...remote.settings };
      if (remote.settings && remote.settings.site) {
        data.site = typeof remote.settings.site === "string"
          ? JSON.parse(remote.settings.site) : remote.settings.site;
      }
      save();
      if (window.App && App.go) App.go();
    });
  }

  return {
    uid,
    all: () => data,
    get: (col) => data[col],
    list: (col) => data[col] || [],
    find: (col, id) => (data[col] || []).find((x) => x.id === id),
    add(col, item) {
      item.id = item.id || uid();
      data[col].push(item); save();
      if (Db.enabled() && Db.COLLECTIONS.includes(col)) mirror("upsert", col, item);
      return item;
    },
    update(col, id, patch) {
      const i = data[col].findIndex((x) => x.id === id);
      if (i >= 0) {
        data[col][i] = { ...data[col][i], ...patch }; save();
        if (Db.enabled() && Db.COLLECTIONS.includes(col)) mirror("upsert", col, data[col][i]);
        return data[col][i];
      }
      return null;
    },
    remove(col, id) {
      const item = data[col].find((x) => x.id === id);
      data[col] = data[col].filter((x) => x.id !== id); save();
      if (Db.enabled() && Db.COLLECTIONS.includes(col) && item) mirror("remove", col, item);
    },
    setSettings(patch) {
      data.settings = { ...data.settings, ...patch }; save();
      if (Db.enabled()) Db.pushSettings(data.settings);
    },
    setSite(patch) {
      data.site = { ...data.site, ...patch }; save();
      if (Db.enabled()) Db.pushSettings({ site: JSON.stringify(data.site) });
    },
    reset() { data = seed(); save(); },
    save
  };
})();