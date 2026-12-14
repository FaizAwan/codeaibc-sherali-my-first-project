/* ===== Barcode helpers =====
   Generates unique EAN-13 codes, renders them with JsBarcode (CDN),
   and supports printing and downloading the barcode label. */
const CoffeeBarcode = (() => {
  // EAN-13 check digit: weighted sum (odd x1, even x3) mod 10
  function checkDigit(digits12) {
    let sum = 0;
    for (let i = 0; i < 12; i++) sum += Number(digits12[i]) * (i % 2 === 0 ? 1 : 3);
    return String((10 - (sum % 10)) % 10);
  }

  // Unique 13-digit barcode: "890" prefix + timestamp/random digits + check digit
  function generate() {
    let base = "890" + Date.now().toString().slice(-7) + Math.floor(Math.random() * 90 + 10);
    base = base.slice(0, 12);
    return base + checkDigit(base);
  }

  function render(svgOrImg, code, opts = {}) {
    if (typeof JsBarcode === "undefined") return;
    try {
      JsBarcode(svgOrImg, code, {
        format: "EAN13", width: opts.width || 2, height: opts.height || 60,
        fontSize: 14, margin: 6, lineColor: "#3b2314", ...opts
      });
    } catch (e) { /* invalid code — leave blank */ }
  }

  function download(code, name) {
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    render(svg, code, { width: 3, height: 80 });
    const blob = new Blob([svg.outerHTML], { type: "image/svg+xml" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "barcode-" + name.replace(/\s+/g, "-").toLowerCase() + "-" + code + ".svg";
    document.body.appendChild(a);
    a.click();
    a.remove();
  }

  return { generate, render, download };
})();