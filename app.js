/* 혼살랩 핫딜 모아보기 — 목록 렌더링 */
(function () {
  "use strict";

  var DATA_URL = "deals.json";
  var FALLBACK_TIERS = [
    { key: "40up", label: "🔥 40%↑ 초특가 핫딜", min: 40, max: null, empty: "아직 이 구간에 등록된 초특가 핫딜이 없습니다. 40% 이상 확인된 딜만 올립니다." },
    { key: "30", label: "30%대", min: 30, max: 40, empty: "아직 30%대 딜이 없습니다. 확인 시각과 평소가 근거가 갖춰진 딜만 올립니다." },
    { key: "20", label: "20%대", min: 20, max: 30, empty: "아직 20%대 딜이 없습니다." },
    { key: "10", label: "10%대", min: 10, max: 20, empty: "아직 10%대 딜이 없습니다." }
  ];

  var state = { tiers: FALLBACK_TIERS, deals: [], active: null };

  var $panel = document.getElementById("panel");
  var $deals = document.getElementById("deals");
  var $updated = document.getElementById("updatedAt");
  var $footerUpdated = document.getElementById("footerUpdated");
  var $tabs = Array.prototype.slice.call(document.querySelectorAll(".tab"));

  /* ── helpers ─────────────────────────── */
  function el(tag, attrs, children) {
    var node = document.createElement(tag);
    if (attrs) {
      Object.keys(attrs).forEach(function (k) {
        var v = attrs[k];
        if (v === null || v === undefined || v === false) return;
        if (k === "class") node.className = v;
        else if (k === "text") node.textContent = v;
        else if (k.indexOf("data-") === 0 || k === "aria-label" || k === "aria-hidden" || k === "aria-live") node.setAttribute(k, v);
        else node.setAttribute(k, v);
      });
    }
    (children || []).forEach(function (c) {
      if (c === null || c === undefined) return;
      node.appendChild(typeof c === "string" ? document.createTextNode(c) : c);
    });
    return node;
  }

  function won(n) {
    if (typeof n !== "number" || !isFinite(n)) return "";
    return n.toLocaleString("ko-KR") + "원";
  }

  function pct(n) {
    if (typeof n !== "number" || !isFinite(n)) return "";
    return (Math.round(n * 10) / 10).toLocaleString("ko-KR") + "%";
  }

  function tierOf(deal) {
    if (deal.tier && state.tiers.some(function (t) { return t.key === deal.tier; })) return deal.tier;
    var d = Number(deal.discountPercent);
    if (!isFinite(d)) return null;
    if (d >= 40) return "40up";
    if (d >= 30) return "30";
    if (d >= 20) return "20";
    if (d >= 10) return "10";
    return null;
  }

  function tierInfo(key) {
    return state.tiers.filter(function (t) { return t.key === key; })[0] || null;
  }

  /* ── 카드 ────────────────────────────── */
  function buildCard(deal) {
    var isHot = Number(deal.discountPercent) >= 40;

    var badge = el("span", { class: "badge" + (isHot ? " badge-hot" : "") }, [
      (isHot ? "🔥 " : "") + (pct(deal.discountPercent) ? pct(deal.discountPercent) + " 할인" : (deal.badge || "핫딜"))
    ]);

    var top = el("div", { class: "card-top" }, [
      badge,
      deal.seller ? el("span", { class: "seller", text: deal.seller }) : null
    ]);

    var options = null;
    if (deal.options && deal.options.length) {
      options = el("ul", { class: "options" }, deal.options.map(function (o) {
        return el("li", { text: o });
      }));
    }

    var priceChildren = [];
    if (typeof deal.price === "number") priceChildren.push(el("span", { class: "price-now", text: won(deal.price) }));
    if (typeof deal.discountPercent === "number") priceChildren.push(el("span", { class: "price-off", text: pct(deal.discountPercent) + " ↓" }));
    if (typeof deal.normalPrice === "number") {
      priceChildren.push(el("span", {
        class: "price-was",
        text: won(deal.normalPrice),
        "aria-label": "평소가 " + won(deal.normalPrice)
      }));
    }
    if (!priceChildren.length && deal.priceText) priceChildren.push(el("span", { class: "price-now", text: deal.priceText }));

    var meta = el("dl", { class: "meta" });
    var more = el("dl", { class: "meta" });
    function row(label, value, cls, fold) {
      if (!value) return;
      (fold ? more : meta).appendChild(el("div", { class: "meta-row" }, [
        el("dt", { text: label }),
        el("dd", { class: cls || null, text: value })
      ]));
    }
    row("배송", deal.shipping, deal.shipping && deal.shipping.indexOf("무료") === 0 ? "is-ok" : null);
    row("구매 조건", deal.conditions);
    row("확인 시각", deal.checkedAt);
    row("상태", deal.stock, null, true);
    row("확인 방법", deal.checkedMethod, null, true);
    row("검증", deal.verifiedBy, null, true);
    row("링크", deal.linkType, null, true);
    // 평소가 근거와 나머지 확인 내용은 접어 두고 누르면 펼친다 (내용은 그대로)
    var proof = el("details", { class: "proof" }, [
      el("summary", { text: "평소가 근거 · 확인 방법 보기" }),
      deal.priceBasis ? el("p", { class: "price-basis", text: deal.priceBasis }) : null,
      more
    ]);

    var headline = el("div", { class: "card-lead-body" }, [
      el("h2", { text: deal.title }),
      options,
      deal.summary ? el("p", { class: "summary", text: deal.summary }) : null
    ]);

    var lead = deal.image
      ? el("div", { class: "card-lead" }, [
          el("div", { class: "card-media" }, [
            el("img", {
              src: deal.image,
              alt: deal.imageAlt || (deal.title + " 상품 사진"),
              loading: "lazy",
              decoding: "async"
            })
          ]),
          headline
        ])
      : el("div", { class: "card-lead card-lead-plain" }, [headline]);

    var cta = el("a", {
      class: "card-cta",
      href: deal.url,
      target: "_blank",
      rel: "noopener sponsored",
      "aria-label": deal.title + " 최저가·할인 보러 가기 (새 창)"
    }, [
      "최저가/할인 보러 가기",
      el("span", { class: "arrow", "aria-hidden": "true", text: "→" })
    ]);

    return el("article", { class: "card", "data-id": deal.id || deal.title }, [
      top,
      lead,
      el("div", { class: "price-block" }, priceChildren),
      meta,
      proof,
      deal.caution ? el("p", { class: "caution", text: deal.caution }) : null,
      cta,
      el("p", { class: "card-foot", text: "제휴 링크입니다 · 가격은 판매처 사정에 따라 바뀔 수 있습니다" })
    ]);
  }

  function buildEmpty(tier) {
    return el("div", { class: "empty" }, [
      el("span", { class: "empty-emoji", "aria-hidden": "true", text: "🧺" }),
      el("h2", { text: (tier ? tier.label.replace("🔥 ", "") : "이 구간") + " · 준비 중" }),
      el("p", { text: (tier && tier.empty) || "아직 등록된 딜이 없습니다." })
    ]);
  }

  function buildError(err) {
    return el("div", { class: "error" }, [
      el("strong", { text: "딜 목록을 불러오지 못했습니다. " }),
      el("span", { text: "잠시 뒤 새로고침해 주세요. (" + (err && err.message ? err.message : "알 수 없는 오류") + ")" }),
      el("br"),
      el("span", { text: "로컬에서 index.html 파일을 직접 열었다면 브라우저 보안 설정 때문에 JSON을 읽지 못합니다. " }),
      el("code", { text: "python3 -m http.server" }),
      el("span", { text: " 로 폴더를 연 뒤 접속해 주세요." })
    ]);
  }

  var $search = document.getElementById("search");
  var $searchNote = document.getElementById("searchNote");
  $search.addEventListener("input", function () {
    state.q = $search.value;
    setActive(state.active, { silentHash: true });
  });

  /* ── 탭 ──────────────────────────────── */
  function counts() {
    var map = {};
    state.tiers.forEach(function (t) { map[t.key] = 0; });
    state.deals.forEach(function (d) {
      var k = tierOf(d);
      if (k && map[k] !== undefined) map[k] += 1;
    });
    return map;
  }

  function renderCounts() {
    var map = counts();
    document.querySelectorAll(".tab-count").forEach(function (n) {
      var k = n.getAttribute("data-count");
      n.textContent = String(map[k] || 0);
    });
  }

  function setActive(key, opts) {
    if (!tierInfo(key)) key = state.tiers[0].key;
    state.active = key;

    $tabs.forEach(function (btn) {
      var on = btn.getAttribute("data-tier") === key;
      btn.classList.toggle("is-active", on);
      btn.setAttribute("aria-selected", on ? "true" : "false");
      btn.setAttribute("tabindex", on ? "0" : "-1");
    });

    var tab = document.getElementById("tab-" + key);
    if (tab) $panel.setAttribute("aria-labelledby", tab.id);

    // 검색어가 있으면 구간과 상관없이 전체에서 찾는다 (할인율 높은 순 그대로)
    var q = (state.q || "").trim().toLowerCase();
    var items = state.deals.filter(function (d) {
      if (!q) return tierOf(d) === key;
      var text = [d.title, d.summary, d.seller, (d.options || []).join(" ")].join(" ").toLowerCase();
      return q.split(/\s+/).every(function (w) { return text.indexOf(w) !== -1; });
    });
    document.body.classList.toggle("is-searching", !!q);
    $searchNote.textContent = q ? "전체 구간에서 " + items.length + "건 찾음" : "";
    $deals.textContent = "";
    if (!items.length && q) {
      $deals.appendChild(el("div", { class: "empty" }, [
        el("h2", { text: "찾는 상품이 아직 없어요" }),
        el("p", { text: "다른 낱말로 찾아보거나, 검색어를 지우고 할인율 구간별로 둘러보세요." })
      ]));
    } else if (!items.length) {
      $deals.appendChild(buildEmpty(tierInfo(key)));
    } else {
      items.forEach(function (d) { $deals.appendChild(buildCard(d)); });
    }

    if (!opts || !opts.silentHash) {
      var hash = "#" + key;
      if (location.hash !== hash) {
        history.replaceState(null, "", hash);
      }
    }
    if (opts && opts.focusPanel) $panel.focus();
  }

  $tabs.forEach(function (btn, i) {
    btn.addEventListener("click", function () {
      state.q = ""; $search.value = ""; // 탭을 누르면 검색을 끝내고 그 구간을 보여 준다
      setActive(btn.getAttribute("data-tier"));
    });
    btn.addEventListener("keydown", function (e) {
      var keys = { ArrowRight: 1, ArrowLeft: -1 };
      if (keys[e.key] !== undefined) {
        e.preventDefault();
        var next = $tabs[(i + keys[e.key] + $tabs.length) % $tabs.length];
        next.focus();
        setActive(next.getAttribute("data-tier"));
      } else if (e.key === "Home") {
        e.preventDefault(); $tabs[0].focus(); document.getElementById("tab-" + state.tiers[0].key) && setActive(state.tiers[0].key);
      } else if (e.key === "End") {
        e.preventDefault();
        var last = $tabs[$tabs.length - 1];
        last.focus();
        setActive(last.getAttribute("data-tier"));
      }
    });
  });

  /* ── 시작 ────────────────────────────── */
  function start(data) {
    if (Array.isArray(data.tiers) && data.tiers.length) state.tiers = data.tiers;
    state.deals = Array.isArray(data.deals) ? data.deals.slice() : [];

    // 할인율 높은 순, 같으면 최근 확인 순
    state.deals.sort(function (a, b) {
      return (Number(b.discountPercent) || 0) - (Number(a.discountPercent) || 0);
    });

    if (data.updatedAt) {
      $updated.textContent = "최근 확인 " + data.updatedAt;
      $footerUpdated.textContent = "최근 확인 " + data.updatedAt + ".";
    }
    if (data.disclosure) {
      var p = document.querySelector(".disclosure p");
      var sub = p && p.querySelector(".disclosure-sub");
      if (p) {
        p.textContent = data.disclosure;
        if (sub) { p.appendChild(document.createTextNode(" ")); p.appendChild(sub); }
      }
    }
    if (data.notice) {
      var fn = document.querySelector(".footer-notice");
      if (fn) fn.textContent = data.notice;
    }

    renderCounts();

    var fromHash = (location.hash || "").replace("#", "");
    var initial;
    if (tierInfo(fromHash)) {
      initial = fromHash;
    } else {
      // 첫 방문: 딜이 있는 가장 높은 구간을 보여 주고, 없으면 첫 구간
      var map = counts();
      var withDeals = state.tiers.filter(function (t) { return map[t.key] > 0; })[0];
      initial = withDeals ? withDeals.key : state.tiers[0].key;
    }
    setActive(initial, { silentHash: !tierInfo(fromHash) });

    window.addEventListener("hashchange", function () {
      var k = (location.hash || "").replace("#", "");
      if (tierInfo(k) && k !== state.active) setActive(k, { silentHash: true });
    });
  }

  function fail(err) {
    state.deals = [];
    renderCounts();
    $deals.textContent = "";
    $deals.appendChild(buildError(err));
    $updated.textContent = "목록을 불러오지 못했습니다";
  }

  if (window.fetch) {
    fetch(DATA_URL, { cache: "no-cache" })
      .then(function (res) {
        if (!res.ok) throw new Error("HTTP " + res.status);
        return res.json();
      })
      .then(start)
      .catch(fail);
  } else {
    fail(new Error("fetch 미지원 브라우저"));
  }
})();
