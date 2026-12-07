/* Premium Korea Export — /shop/ single-piece storefront
   All products and prices come from /shop/data.json. */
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
  function discountOf(item, data) {
    if (!item.retail_usd || item.retail_usd <= item.price_usd) return 0;
    return Math.round((1 - item.price_usd / item.retail_usd) * 100);
  }

  /* ---------------- product grid ---------------- */
  function renderList(data) {
    var items = data.items || [];
    /* only brands that actually have a piece in stock are shown */
    var cats = (data.categories || [])
      .filter(function (c) { return items.some(function (it) { return it.category === c.id; }); })
      .map(function (c) { return { id: c.id, label: c.label }; });
    var chips = document.getElementById("filters");
    var grid = document.getElementById("grid");
    var counter = document.getElementById("count");

    if (chips) {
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
    }

    function paint(cat) {
      var list = items.filter(function (it) { return cat === "All" || it.category === cat; });
      if (counter) counter.textContent = list.length + (list.length === 1 ? " piece" : " pieces");
      if (!list.length) {
        grid.className = "";
        grid.innerHTML = '<p class="empty">No pieces in this line yet.</p>';
        return;
      }
      grid.className = "grid";
      grid.innerHTML = list.map(function (it) {
        var d = discountOf(it, data);
        return '<a class="card" href="/shop/' + esc(it.id) + '/">' +
            '<div class="thumb">' + photoTag(it.photos[0], it.name) +
              (d ? '<span class="save">-' + d + "%</span>" : "") +
            "</div>" +
            '<span class="brandline">' + esc(it.brand || it.category) + "</span>" +
            "<h3>" + esc(it.name) + "</h3>" +
            '<p class="priceline">' +
              (it.retail_usd ? "<s>" + money(it.retail_usd) + "</s>" : "") +
              "<b>" + money(it.price_usd) + "</b>" +
            "</p>" +
          "</a>";
      }).join("");
    }
    paint("All");
  }

  /* ---------------- product page ---------------- */
  function renderDetail(data, id) {
    var host = document.getElementById("detail") || document.getElementById("app");
    if (!host) return;
    var items = data.items || [];
    var it = items.filter(function (x) { return x.id === id; })[0];
    if (!it) {
      host.innerHTML = '<p class="err">This piece is no longer listed. <a href="/shop/">See all pieces</a>.</p>';
      return;
    }
    var d = discountOf(it, data);
    var cat = (data.categories || []).filter(function (c) { return c.id === it.category; })[0] || {};
    var auth = cat.auth_check || "";
    document.title = it.name + " — " + money(it.price_usd) + " | Premium Korea Export Shop";

    var main = '<div class="gmain" id="gmain">' +
      '<img src="' + esc(it.photos[0]) + '" alt="' + esc(it.name) + '" decoding="async">' + "</div>";
    var thumbs = it.photos.length > 1 ? '<div class="gthumbs">' + it.photos.map(function (p, i) {
      return '<button type="button" data-i="' + i + '" aria-current="' + (i === 0) + '" aria-label="Photo ' + (i + 1) + '">' +
        photoTag(p, "") + "</button>";
    }).join("") + "</div>" : "";

    var sizes = (it.sizes || []).map(function (s) {
      return '<button type="button" data-size="' + esc(s) + '" aria-pressed="false">' + esc(s) + "</button>";
    }).join("");

    host.className = "detail";
    host.innerHTML =
      '<div class="gallery">' + main + thumbs + "</div>" +
      '<div class="info">' +
        '<span class="brandline">' + esc(it.brand || it.category) + "</span>" +
        "<h1>" + esc(it.name) + "</h1>" +
        '<div class="bigprice">' +
          (it.retail_usd ? "<s>Retail " + money(it.retail_usd) + "</s>" : "") +
          "<b>" + money(it.price_usd) + "</b>" +
          (d ? "<i>" + d + "% off retail</i>" : "") +
        "</div>" +
        (sizes ? '<p class="sizelabel">Size</p><div class="sizes" id="sizes">' + sizes + "</div>" : "") +
        '<div class="order">' +
          '<a class="btn btn-wa" id="order-btn" href="' + esc(wa(orderText(it, null))) + '" target="_blank" rel="noopener">Order on WhatsApp</a>' +
          '<p class="wise"><b>Pay by Wise</b> — we send the transfer details on WhatsApp after confirming size and shipping.</p>' +
          '<p class="ship-1">Shipping by DHL worldwide. No card payments.</p>' +
        '</div>' +
        (it.requires_invoice ? '<p class="invoice">Original invoice/receipt required for listing — authenticity verified.</p>' : "") +
        (auth ? '<details class="auth"><summary>How we verify authenticity</summary><p>' + esc(auth) + '</p></details>' : "") +
        (it.note ? '<p class="shipnote">' + esc(it.note) + "</p>" : "") +
      "</div>";

    /* gallery */
    var gm = document.getElementById("gmain");
    var gt = host.querySelector(".gthumbs");
    if (gt && gm) {
      gt.addEventListener("click", function (e) {
        var b = e.target.closest("button[data-i]");
        if (!b) return;
        var p = it.photos[Number(b.getAttribute("data-i"))];
        gm.innerHTML = '<img src="' + esc(p) + '" alt="' + esc(it.name) + '" decoding="async">';
        Array.prototype.forEach.call(gt.querySelectorAll("button"), function (x) {
          x.setAttribute("aria-current", String(x === b));
        });
      });
    }

    /* size -> order message */
    var sz = document.getElementById("sizes");
    var btn = document.getElementById("order-btn");
    var chosen = null;
    if (sz && btn) {
      sz.addEventListener("click", function (e) {
        var b = e.target.closest("button[data-size]");
        if (!b) return;
        chosen = b.getAttribute("data-size");
        Array.prototype.forEach.call(sz.querySelectorAll("button"), function (x) {
          x.setAttribute("aria-pressed", String(x === b));
        });
        btn.href = wa(orderText(it, chosen));
        btn.textContent = "Order size " + chosen + " on WhatsApp";
      });
    }
  }

  function orderText(it, size) {
    return "Hello John, I want to order 1 piece from your shop: " + it.name +
      " (" + money(it.price_usd) + "). Size: " + (size || "please advise") +
      ". My country: . Please confirm the stock, the DHL shipping cost and the Wise total.";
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
