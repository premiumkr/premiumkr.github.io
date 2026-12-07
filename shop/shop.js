/* Premium Korea Export — /shop/ single-piece shop
   Everything on the page comes from /shop/data.json. Change a price there, commit, done. */
(function () {
  "use strict";

  var WA_NUMBER = "821092457255";              // sales WhatsApp · +82 10-9245-7255
  var WISE_URL = "https://wise.com/send-money/";
  var DATA_URL = "/shop/data.json";
  var CATALOG_URL = "/";

  function wa(text) { return "https://wa.me/" + WA_NUMBER + "?text=" + encodeURIComponent(text); }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function money(n) { return "USD " + Number(n).toLocaleString("en-US"); }
  function off(sku) {
    if (!sku.retail_ref_usd || sku.retail_ref_usd <= sku.price_usd) return 0;
    return Math.round((1 - sku.price_usd / sku.retail_ref_usd) * 100);
  }
  function stockLine(sku) {
    if (sku.stock == null) return "Ask us for the current quantity";
    return sku.stock.toLocaleString("en-US") + " in stock";
  }
  function photo(sku, i) { return sku.photos && sku.photos[i] ? sku.photos[i] : ""; }
  /* cards use the 600px -thumb file; if a new photo has no thumb yet the full file is loaded instead */
  function thumbSrc(src) { return /-thumb\./.test(src) ? src : src.replace(/\.(jpe?g|png|webp)$/i, "-thumb.$1"); }
  function imgTag(src, alt) {
    return '<img src="' + esc(thumbSrc(src)) + '" data-full="' + esc(src) + '" alt="' + esc(alt) +
      '" loading="lazy" decoding="async" onerror="this.onerror=null;this.src=this.dataset.full">';
  }

  /* ---------------- list ---------------- */
  function renderList(items) {
    var host = document.getElementById("shop-grid");
    if (!host) return;
    var cats = ["All"];
    items.forEach(function (s) {
      if (cats.indexOf(s.category) === -1) cats.push(s.category);
    });

    var chips = document.getElementById("shop-chips");
    if (chips) {
      chips.innerHTML = cats.map(function (c, i) {
        return '<button class="chip" type="button" data-cat="' + esc(c) + '" aria-pressed="' + (i === 0) + '">' + esc(c) + "</button>";
      }).join("");
      chips.addEventListener("click", function (e) {
        var b = e.target.closest(".chip");
        if (!b) return;
        Array.prototype.forEach.call(chips.querySelectorAll(".chip"), function (x) {
          x.setAttribute("aria-pressed", String(x === b));
        });
        paint(b.getAttribute("data-cat"));
      });
    }

    var counter = document.getElementById("shop-count");

    function paint(cat) {
      var list = items.filter(function (s) { return cat === "All" || s.category === cat; });
      if (counter) counter.textContent = list.length + (list.length === 1 ? " item" : " items");
      if (!list.length) {
        host.innerHTML = '<p class="loading">Nothing in this category yet — message us on WhatsApp and we will show you what is in stock.</p>';
        return;
      }
      host.innerHTML = list.map(function (s) {
        var d = off(s);
        var meta = s.retail_ref_usd
          ? "Local retail ~" + money(s.retail_ref_usd)
          : (s.sizes && s.sizes.length ? s.sizes.length + " sizes" : stockLine(s));
        return '<a class="card" href="/shop/' + esc(s.id) + '/">' +
            '<div class="card-img">' + imgTag(photo(s, 0), s.name) +
              '<span class="tag">' + (s.condition === "pre-owned" ? "Pre-owned" : "Brand new") + "</span>" +
            "</div>" +
            '<div class="card-body">' +
              '<span class="card-brand">' + esc(s.brand || s.category) + "</span>" +
              "<h3>" + esc(s.name) + "</h3>" +
              '<p class="card-meta">' + esc(meta) + (d ? ' · <b style="color:#0d6b3f">' + d + "% below retail</b>" : "") + "</p>" +
              '<div class="card-foot">' +
                '<span class="price">' + money(s.price_usd) + '</span><span class="unit">/ piece</span>' +
                '<span class="stock">' + esc(stockLine(s)) + "</span>" +
              "</div>" +
            "</div>" +
          "</a>";
      }).join("");
    }
    paint("All");
  }

  /* ---------------- detail ---------------- */
  function renderDetail(items, id) {
    var host = document.getElementById("shop-detail") || document.getElementById("app");
    if (!host) return;
    var s = items.filter(function (x) { return x.id === id; })[0];
    if (!s) {
      host.innerHTML = '<div class="err">We could not find that item. <a href="/shop/">Back to the shop</a>.</div>';
      return;
    }
    document.title = s.name + " — " + money(s.price_usd) + " | Premium Korea Export Shop";

    var d = off(s);
    var orderMsg = "Hello John, I want to order 1 piece of the " + s.name + " (" + money(s.price_usd) + ") from your shop. " +
      "Size: . Country: . Please confirm the stock, the DHL/EMS shipping cost to me and the Wise total.";

    var sizeBlock = "";
    if (s.sizes && s.sizes.length) {
      var isEu = s.sizes[0].indexOf("EU") === 0;
      sizeBlock = '<div class="size-block"><h3>' + (isEu ? "Sizes" : "Options") + "</h3>" +
        '<div class="sizes">' + s.sizes.map(function (z) { return '<span class="size">' + esc(z) + "</span>"; }).join("") + "</div>" +
        '<p class="size-hint">Tell us the size with your order — we confirm that exact piece before you pay.</p></div>';
    } else {
      sizeBlock = '<div class="size-block"><h3>Sizes</h3>' +
        '<p class="size-hint">Men\'s and women\'s sizes — message us with the size you need and we send a photo of that piece.</p></div>';
    }

    var gallery = s.photos.map(function (p, i) {
      return '<img src="' + esc(p) + '" alt="' + esc(s.name) + " — photo " + (i + 1) + '" loading="' + (i ? "lazy" : "eager") + '" decoding="async">';
    });
    var thumbs = s.photos.map(function (p, i) {
      return '<button type="button" data-i="' + i + '" aria-current="' + (i === 0) + '" aria-label="Photo ' + (i + 1) + '">' +
        imgTag(p, "") + "</button>";
    }).join("");

    host.innerHTML =
      '<div class="gallery">' +
        '<div class="gallery-main" id="gal-main">' + (gallery[0] || "") + "</div>" +
        '<div class="gallery-thumbs" id="gal-thumbs">' + thumbs + "</div>" +
      "</div>" +
      "<div>" +
        '<span class="detail-brand">' + esc((s.brand ? s.brand + " · " : "") + s.category) + "</span>" +
        "<h1>" + esc(s.name) + "</h1>" +
        '<div class="pill-row">' +
          '<span class="pill ok">' + (s.condition === "pre-owned" ? "Pre-owned" : "Brand new") + "</span>" +
          (d ? '<span class="pill">Well below local retail</span>' : "") +
          '<span class="pill' + (s.stock == null ? " warn" : "") + '">' + esc(stockLine(s)) + "</span>" +
        "</div>" +
        '<div class="price-row"><span class="big">' + money(s.price_usd) + "</span>" +
          '<span class="per">/ piece' + (s.retail_ref_usd ? " · local retail ~" + money(s.retail_ref_usd) : "") + "</span></div>" +
        '<p class="draft">' + esc(s.note) + "</p>" +
        sizeBlock +
        '<div class="order-box" id="order">' +
          "<h2>Order 1 piece — pay by Wise</h2>" +
          '<p class="sub">One piece, ordered directly with us. No card, no online checkout, no middleman.</p>' +
          '<ol class="order-list">' +
            "<li><b>Message us on WhatsApp</b> with the item, your size and your country.</li>" +
            "<li><b>We confirm</b> the piece is in stock, the DHL/EMS cost to your door and your exact total, then send our Wise transfer details.</li>" +
            "<li><b>You pay by Wise</b>, we ship from Seoul with tracking and send you the tracking number.</li>" +
          "</ol>" +
          '<div class="order-actions">' +
            '<a class="btn btn-wa" href="' + esc(wa(orderMsg)) + '" target="_blank" rel="noopener">💬 Order 1 piece on WhatsApp</a>' +
            '<a class="btn btn-wise" href="' + WISE_URL + '" target="_blank" rel="noopener">Pay by Wise ↗</a>' +
          "</div>" +
          '<p class="order-foot">Payment by Wise transfer only — we do not take card payments. Shipping is quoted separately after we know your address.</p>' +
        "</div>" +
      "</div>";

    host.className = "detail";

    var main = document.getElementById("gal-main");
    var th = document.getElementById("gal-thumbs");
    if (th && main) {
      th.addEventListener("click", function (e) {
        var b = e.target.closest("button[data-i]");
        if (!b) return;
        var i = Number(b.getAttribute("data-i"));
        main.innerHTML = gallery[i] || "";
        Array.prototype.forEach.call(th.querySelectorAll("button"), function (x) {
          x.setAttribute("aria-current", String(x === b));
        });
      });
    }

    /* the specs + shipping block below the gallery */
    var specHost = document.getElementById("shop-spec");
    if (specHost) {
      var lines = String(s.specs || "").split("\n").filter(Boolean);
      specHost.innerHTML =
        '<section class="specs"><h2>Details</h2><ul>' +
          lines.map(function (l) { return "<li>" + esc(l) + "</li>"; }).join("") +
        "</ul></section>" +
        '<div class="ship-box">' +
          '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 7h11v9H3z"/><path d="M14 10h4l3 3v3h-7z"/><circle cx="7" cy="18" r="1.6"/><circle cx="17.5" cy="18" r="1.6"/></svg>' +
          "<div><b>Ships from " + esc(s.ship_from || "Seoul, Korea") + "</b><br>" +
          "Shipping worldwide by DHL/EMS — shipping quoted separately. Every parcel gets a tracking number.</div>" +
        "</div>" +
        '<p style="margin:0 0 34px"><a class="btn btn-outline" href="/shop/">← Back to all items</a></p>';
    }

    /* breadcrumb title */
    var crumb = document.getElementById("crumb-name");
    if (crumb) crumb.textContent = s.name;
  }

  /* ---------------- boot ---------------- */
  function boot() {
    var app = document.getElementById("app");
    var id = app ? app.getAttribute("data-sku") : null;
    fetch(DATA_URL, { cache: "no-store" })
      .then(function (r) {
        if (!r.ok) throw new Error("HTTP " + r.status);
        return r.json();
      })
      .then(function (items) {
        if (!Array.isArray(items)) throw new Error("data.json is not a list");
        if (id) renderDetail(items, id);
        else renderList(items);
        var loader = document.getElementById("shop-loading");
        if (loader) loader.remove();
      })
      .catch(function (err) {
        var loader = document.getElementById("shop-loading");
        if (loader) {
          loader.className = "err";
          loader.textContent = "The price list could not be loaded (" + err.message + "). Please message us on WhatsApp.";
        }
      });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
