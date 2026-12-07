/* Premium Korea Export — /shop/ · MOQ 1 piece storefront
   Products and prices come from /shop/data.json — nothing is hard-coded here.
   price = retail_usd × (1 − discount_pct/100) when price_usd is left empty,
   so filling in retail_usd alone makes a piece live. */
(function () {
  "use strict";

  var WA_NUMBER = "821092457255";     // John · +82 10-9245-7255
  var DATA_URL = "/shop/data.json";

  function wa(text) { return "https://wa.me/" + WA_NUMBER + "?text=" + encodeURIComponent(text); }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function money(n) { return "$" + Number(n).toLocaleString("en-US"); }
  function thumb(src) { return /-thumb\./.test(src) ? src : src.replace(/\.(jpe?g|png|webp)$/i, "-thumb.$1"); }
  function photoTag(src, alt) {
    return '<img src="' + esc(thumb(src)) + '" data-full="' + esc(src) + '" alt="' + esc(alt) +
      '" loading="lazy" decoding="async" onerror="this.onerror=null;this.src=this.dataset.full">';
  }
  /* the price actually shown: explicit price_usd, else retail − discount */
  function priceOf(it, data) {
    if (it.price_usd) return it.price_usd;
    if (it.retail_usd) {
      var pct = it.discount_pct != null ? it.discount_pct : (data.discount_pct || 40);
      return Math.round(it.retail_usd * (100 - pct) / 100);
    }
    return null;
  }
  function discountOf(it, data) {
    var p = priceOf(it, data);
    if (!it.retail_usd || !p || it.retail_usd <= p) return 0;
    return Math.round((1 - p / it.retail_usd) * 100);
  }
  function sellable(items, data) {
    return items.filter(function (it) { return priceOf(it, data) && it.retail_usd >= (data.min_retail_usd || 0); });
  }

  /* ---------------- storefront grid ---------------- */
  function renderList(data) {
    var live = sellable(data.items || [], data);
    var cats = (data.categories || [])
      .filter(function (c) { return live.some(function (it) { return it.category === c.id; }); })
      .map(function (c) { return { id: c.id, label: c.label }; });

    var chips = document.getElementById("filters");
    var grid = document.getElementById("grid");
    var counter = document.getElementById("count");

    if (chips && cats.length > 1) {
      var all = [{ id: "All", label: "All" }].concat(cats);
      chips.innerHTML = all.map(function (c, i) {
        return '<button type="button" data-cat="' + esc(c.id) + '" aria-pressed="' + (i === 0) + '">' + esc(c.label) + "</button>";
      }).join("");
      chips.addEventListener("click", function (e) {
        var b = e.target.closest("button[data-cat]");
        if (!b) return;
        Array.prototype.forEach.call(chips.querySelectorAll("button"), function (x) {
          x.setAttribute("aria-pressed", String(x === b));
        });
        paint(b.getAttribute("data-cat"));
      });
    } else if (chips) {
      chips.innerHTML = "";
    }

    function paint(cat) {
      var list = live.filter(function (it) { return !cat || cat === "All" || it.category === cat; });
      if (counter) counter.textContent = list.length + (list.length === 1 ? " piece" : " pieces");
      if (!list.length) {
        grid.className = "";
        grid.innerHTML = '<p class="empty">No pieces in this line yet.</p>';
        return;
      }
      grid.className = "grid";
      grid.innerHTML = list.map(function (it) {
        var p = priceOf(it, data), r = it.retail_usd, d = discountOf(it, data);
        return '<a class="card" href="/shop/' + esc(it.id) + '/">' +
            '<div class="thumb">' + photoTag(it.photos[0], it.name) +
              (d ? '<span class="save">-' + d + "%</span>" : "") +
            "</div>" +
            '<span class="brandline">' + esc(it.brand || it.category) + "</span>" +
            "<h3>" + esc(it.name) + "</h3>" +
            '<p class="priceline"><s>' + money(r) + "</s><b>" + money(p) + "</b></p>" +
            '<p class="inc">MOQ 1 pc · ' + esc(data.price_includes_shipping || "shipping included") + " included</p>" +
          "</a>";
      }).join("");
    }
    paint("All");
  }

  /* ---------------- product page ---------------- */
  function renderDetail(data, id) {
    var host = document.getElementById("detail") || document.getElementById("app");
    if (!host) return;
    var it = (data.items || []).filter(function (x) { return x.id === id; })[0];
    if (!it) {
      host.innerHTML = '<p class="err">This piece is no longer listed. <a href="/shop/">See all pieces</a>.</p>';
      return;
    }
    var price = priceOf(it, data);
    var d = discountOf(it, data);
    var cat = (data.categories || []).filter(function (c) { return c.id === it.category; })[0] || {};
    document.title = it.name + " — " + (price ? money(price) : "price on request") + " | Premium Korea Export Shop";

    var main = '<div class="gmain" id="gmain"><img src="' + esc(it.photos[0]) + '" alt="' + esc(it.name) + '" decoding="async"></div>';
    var thumbs = it.photos.length > 1 ? '<div class="gthumbs">' + it.photos.map(function (p, i) {
      return '<button type="button" data-i="' + i + '" aria-current="' + (i === 0) + '" aria-label="Photo ' + (i + 1) + '">' +
        photoTag(p, "") + "</button>";
    }).join("") + "</div>" : "";
    var sizes = (it.sizes || []).map(function (s) {
      return '<button type="button" data-size="' + esc(s) + '" aria-pressed="false">' + esc(s) + "</button>";
    }).join("");
    var insured = it.requires_insurance;

    var priceBlock = price
      ? '<div class="bigprice"><s>Retail ' + money(it.retail_usd) + "</s><b>" + money(price) + "</b>" +
        (d ? "<i>" + d + "% off retail</i>" : "") + "</div>"
      : '<div class="bigprice"><b>Price on request</b></div>';

    host.className = "detail";
    host.innerHTML =
      '<div class="gallery">' + main + thumbs + "</div>" +
      '<div class="info">' +
        '<span class="brandline">' + esc(it.brand || it.category) + "</span>" +
        "<h1>" + esc(it.name) + "</h1>" +
        priceBlock +
        '<p class="moq">MOQ 1 pc — buy a single piece</p>' +
        '<p class="inc-line">Price includes ' + esc(data.price_includes_shipping || "worldwide air shipping (DHL)") + (insured ? " · insured and tracked" : "") + ".</p>" +
        (sizes ? '<p class="sizelabel">Size</p><div class="sizes" id="sizes">' + sizes + "</div>" : "") +
        '<div class="order">' +
          '<a class="btn btn-wa" id="order-btn" href="' + esc(wa(orderText(it, price, null))) + '" target="_blank" rel="noopener">Order on WhatsApp</a>' +
          '<p class="wise"><b>Pay by Wise</b> — we send the transfer details on WhatsApp. No card payments.</p>' +
        "</div>" +
        (insured ? '<p class="ship-1">Insured, tracked DHL shipping included.</p>' : '<p class="ship-1">Tracked DHL shipping included.</p>') +
        (it.requires_invoice || cat.requires_invoice ? '<p class="invoice">Original invoice/receipt required for listing — authenticity verified.</p>' : "") +
        (cat.auth_check ? '<details class="auth"><summary>How we verify authenticity</summary><p>' + esc(cat.auth_check) + "</p></details>" : "") +
        (it.note ? '<p class="shipnote">' + esc(it.note) + "</p>" : "") +
      "</div>";

    var gm = document.getElementById("gmain");
    var gt = host.querySelector(".gthumbs");
    if (gt && gm) {
      gt.addEventListener("click", function (e) {
        var b = e.target.closest("button[data-i]");
        if (!b) return;
        gm.innerHTML = '<img src="' + esc(it.photos[Number(b.getAttribute("data-i"))]) + '" alt="' + esc(it.name) + '" decoding="async">';
        Array.prototype.forEach.call(gt.querySelectorAll("button"), function (x) {
          x.setAttribute("aria-current", String(x === b));
        });
      });
    }

    var sz = document.getElementById("sizes");
    var btn = document.getElementById("order-btn");
    if (sz && btn) {
      sz.addEventListener("click", function (e) {
        var b = e.target.closest("button[data-size]");
        if (!b) return;
        var chosen = b.getAttribute("data-size");
        Array.prototype.forEach.call(sz.querySelectorAll("button"), function (x) {
          x.setAttribute("aria-pressed", String(x === b));
        });
        btn.href = wa(orderText(it, price, chosen));
        btn.textContent = "Order size " + chosen + " on WhatsApp";
      });
    }
  }

  function orderText(it, price, size) {
    return "Hello John, I want to order 1 pc from your shop: " + it.name +
      (price ? " (" + money(price) + ", shipping included)" : "") +
      ". Size: " + (size || "please advise") +
      ". My country: . Please confirm the stock and the Wise total.";
  }

  /* ---------------- boot ---------------- */
  function boot() {
    var app = document.getElementById("app");
    var id = app ? app.getAttribute("data-sku") : null;
    fetch(DATA_URL, { cache: "no-store" })
      .then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
      .then(function (data) {
        if (id) renderDetail(data, id); else renderList(data);
        var l = document.getElementById("loading");
        if (l) l.remove();
      })
      .catch(function (err) {
        var l = document.getElementById("loading");
        if (l) {
          l.className = "err";
          l.textContent = "The catalogue could not be loaded (" + err.message + "). Please message us on WhatsApp.";
        }
      });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
