(function () {
  "use strict";
  var root = document.documentElement;

  // Theme toggle
  document.getElementById("themeBtn").addEventListener("click", function () {
    var next = root.getAttribute("data-theme") === "light" ? "dark" : "light";
    root.setAttribute("data-theme", next);
    try { localStorage.setItem("msk-theme", next); } catch (e) {}
  });

  // Toast
  var toastEl = document.getElementById("toast"), toastTimer;
  function toast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add("is-on");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove("is-on"); }, 2200);
  }

  // Share: native share sheet on phones, copy link elsewhere
  document.getElementById("shareBtn").addEventListener("click", function () {
    var data = { title: document.title, text: "Maish Saidel-Keesing: all my links in one place", url: location.href };
    if (navigator.share) { navigator.share(data).catch(function () {}); return; }
    if (navigator.clipboard) {
      navigator.clipboard.writeText(location.href).then(function () { toast("Link copied"); }, function () { toast(location.href); });
    } else { toast(location.href); }
  });

  document.getElementById("year").textContent = new Date().getFullYear();

  // Latest posts and talks come from data/feed.json, built by scripts/update-feeds.mjs
  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  function fmtDate(iso) {
    var d = new Date(iso);
    return isNaN(d) ? "" : d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  }
  function link(href, cls) {
    var a = el("a", cls);
    a.href = href; a.target = "_blank"; a.rel = "noopener";
    return a;
  }

  function renderPosts(posts) {
    var ul = document.getElementById("posts");
    ul.textContent = "";
    posts.slice(0, 3).forEach(function (p) {
      var li = el("li"), a = link(p.url, "post");
      a.dataset.track = "post";
      a.append(el("span", "post__date", fmtDate(p.date)), el("h3", "post__title", p.title));
      if (p.description) a.append(el("p", "post__desc", p.description));
      li.append(a); ul.append(li);
    });
  }

  function renderTalks(talks) {
    var ul = document.getElementById("talks");
    ul.textContent = "";
    talks.slice(0, 3).forEach(function (v) {
      var li = el("li"), a = link(v.url, "video");
      a.dataset.track = "talk";
      var thumb = el("div", "video__thumb"), img = el("img");
      img.src = v.thumbnail; img.alt = ""; img.loading = "lazy"; img.width = 480; img.height = 270;
      var play = el("span", "video__play");
      play.innerHTML = '<svg aria-hidden="true"><use href="#i-play"/></svg>';
      thumb.append(img, play);
      var info = el("div", "video__info");
      if (v.event) info.append(el("span", "video__event", v.event));
      info.append(el("p", "video__title", v.title));
      a.append(thumb, info);
      li.append(a); ul.append(li);
    });
  }

  function hide(id) { var s = document.getElementById(id); if (s) s.closest(".section").hidden = true; }

  fetch("data/feed.json", { cache: "no-cache" })
    .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(function (data) {
      (data.posts && data.posts.length) ? renderPosts(data.posts) : hide("posts");
      (data.talks && data.talks.length) ? renderTalks(data.talks) : hide("talks");
    })
    .catch(function () { hide("posts"); hide("talks"); });
})();
