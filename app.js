/* FOUNDRY-BUILT · Image to PDF Converter — Foundry Tools (web). Uses PdfCore.
   Combine images into a multi-page PDF (one per page, fit-to-page), all in the browser. */
(function () {
  "use strict";
  const { el, download, dropzone, readFile } = RW;
  const app = document.getElementById("app");
  let items = [];

  function render() {
    const dz = el("div.rw-drop", null, "Drop images here, or click to choose. ",
      el("div.rw-note", { style: { marginTop: ".3rem" } }, "Built into a PDF locally — never uploaded."));
    dropzone(dz, addFiles, { accept: "image/*", multiple: true });
    app.replaceChildren(el("div.rw-card", null, dz,
      el("div.rw-grid.cols-2", { style: { marginTop: "1rem" } },
        el("div.rw-field", { style: { margin: 0 } }, el("label.rw-label", null, "Page size"),
          sel("size", [["a4", "A4"], ["letter", "Letter"]], "a4")),
        el("div.rw-field", { style: { margin: 0 } }, el("label.rw-label", null, "Margin (pt)"),
          el("input", { id: "margin", type: "number", value: "24", min: "0" }))),
      el("div.rw-row", { style: { marginTop: ".5rem" } },
        el("button.rw-btn", { onclick: build }, "Create PDF"),
        el("button.rw-btn.ghost", { onclick: () => { items = []; list(); } }, "Clear"))),
      el("div.rw-card", { id: "list" }));
    document.getElementById("rw-year").textContent = new Date().getFullYear();
    list();
  }
  function sel(id, opts, val) { const s = el("select", { id }); opts.forEach(([v, t]) => s.append(el("option", { value: v, selected: v === val ? "" : null }, t))); return s; }

  async function addFiles(files) {
    for (const f of files) { if (!f.type.startsWith("image/")) continue; const url = await readFile(f, "url"); const img = new Image(); await new Promise(r => { img.onload = r; img.src = url; }); items.push({ name: f.name, img }); }
    list();
  }
  function list() {
    const l = document.getElementById("list");
    if (!items.length) { l.replaceChildren(el("p.rw-note", null, "No images yet.")); return; }
    l.replaceChildren(el("p.rw-note", null, `${items.length} page(s):`), el("div", { style: { display: "flex", gap: ".5rem", flexWrap: "wrap" } },
      ...items.map((it, i) => el("div", { style: { textAlign: "center" } },
        el("img", { src: it.img.src, style: { width: "70px", height: "70px", objectFit: "cover", borderRadius: "6px", border: "1px solid var(--rw-line)" } }),
        el("div", null, el("button.rw-btn.ghost", { style: { padding: ".1rem .4rem" }, onclick: () => { items.splice(i, 1); list(); } }, "✕"))))));
  }

  // re-encode any image to JPEG bytes via canvas so PdfCore can embed (DCTDecode)
  function toJpeg(img) {
    const cv = document.createElement("canvas"); cv.width = img.naturalWidth; cv.height = img.naturalHeight;
    const ctx = cv.getContext("2d"); ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, cv.width, cv.height); ctx.drawImage(img, 0, 0);
    return { bytes: PdfCore.jpegFromDataUrl(cv.toDataURL("image/jpeg", 0.92)), w: cv.width, h: cv.height };
  }

  function build() {
    if (!items.length) return;
    const size = document.getElementById("size").value, margin = +document.getElementById("margin").value || 0;
    const doc = PdfCore.create({ size });
    const [pw, ph] = size === "letter" ? PdfCore.LETTER : PdfCore.A4;
    for (const it of items) {
      doc.addPage(size);
      const j = toJpeg(it.img);
      const availW = pw - margin * 2, availH = ph - margin * 2;
      const scale = Math.min(availW / j.w, availH / j.h);
      const w = j.w * scale, h = j.h * scale;
      doc.image(j.bytes, margin + (availW - w) / 2, margin + (availH - h) / 2, w, h, j.w, j.h);
    }
    download(new Blob([doc.save()], { type: "application/pdf" }), "images.pdf");
  }
  render();
})();
