// FULLPORTMATT live chat for guests (2026-11-29, SPEC §9.7). Guests see the same YouTube/X chat Matt
// sees in LSM Chat, as fading bottom-right bubbles on THEIR page only (never in OBS: the OBS Stage
// source loads stage.html, which does not include this file; on air, chat is the OBS Chat Overlay).
//   HOST page (&obspass + &push): reads Matt's Social Stream Ninja feed over SSN's websocket relay
//     (the same feed his dock/LSM Chat use) and relays each message, reduced to plain text, to the
//     room over VDO.Ninja's data channel: sendGenericData({fpmChat:{t,n,m,i}}).
//     The SSN session ID is PRIVATE and never in the repo: it is read at runtime from this browser's
//     localStorage "fpmChatFeed" (set once by opening the host URL with #ssnchat=<session>; the hash
//     is stored then wiped from the address bar). No ID stored = relay off, nothing else changes.
//   GUEST pages (lowercase "fpm…" push IDs): render relayed messages. Text only, via textContent.
//   Host view renders too only if localStorage "fpmChatHostShow" = "1" or &hostchat (LSM Chat covers Matt).
// Parse-safe (no ?. / ??).
(function () {
	"use strict";
	var params = new URLSearchParams(window.location.search);
	var me = params.get("push") || "";
	var isHost = !!params.get("obspass") && params.has("push");
	var isGuest = !isHost && /^fpm/.test(me) && !params.has("director") && !params.has("scene") && !params.has("nostageview") && !params.has("nochat");
	if (!isHost && !isGuest) return;

	var SHOW_MS = 5000, FADE_MS = 600, MAX = 8;
	var FEED_KEY = "fpmChatFeed", SHOW_KEY = "fpmChatHostShow";
	var SSN_WS = "wss://io.socialstream.ninja/extension";
	var ICON = "https://socialstream.ninja/sources/images/";

	function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
	function lsSet(k, v) { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) {} }

	// ---------- rendering (guests; host only when opted in) ----------
	var stack = null;
	function ensureStack() {
		if (stack || !document.body) return stack;
		var css = document.createElement("style");
		css.textContent =
			"#fpm-chat{position:fixed;right:14px;bottom:96px;left:14px;display:flex;flex-direction:column;align-items:flex-end;" +
			"justify-content:flex-end;gap:8px;pointer-events:none;z-index:2147483000}" +
			".fpm-chat-b{max-width:min(440px,38vw);padding:8px 14px;border-radius:14px;background:rgba(0,0,0,.55);" +
			"-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px);color:#fff;font:600 19px/1.3 -apple-system,'Helvetica Neue',system-ui,sans-serif;" +
			"text-shadow:0 1px 2px rgba(0,0,0,.6);animation:fpm-chat-in .25s ease-out;transition:opacity .6s ease;overflow-wrap:anywhere}" +
			".fpm-chat-b.out{opacity:0}" +
			".fpm-chat-b img{height:20px;width:auto;vertical-align:-3px;margin-right:6px}" +
			".fpm-chat-n{color:#ffd479;margin-right:6px}" +
			"@keyframes fpm-chat-in{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:none}}" +
			"@media (max-width:700px){.fpm-chat-b{font-size:14px;max-width:38vw}#fpm-chat{bottom:84px}}";
		document.head.appendChild(css);
		stack = document.createElement("div");
		stack.id = "fpm-chat";
		document.body.appendChild(stack);
		return stack;
	}

	function show(msg) {
		if (!msg || typeof msg !== "object") return;
		var t = typeof msg.t === "string" && /^[a-z0-9_-]{1,24}$/.test(msg.t) ? msg.t : "";
		var n = typeof msg.n === "string" ? msg.n.slice(0, 60) : "";
		var m = typeof msg.m === "string" ? msg.m.slice(0, 300) : "";
		if (!m && !n) return;
		if (!ensureStack()) return;
		var b = document.createElement("div");
		b.className = "fpm-chat-b";
		if (t) {
			var img = document.createElement("img");
			img.alt = "";
			img.onerror = function () { img.remove(); };
			img.src = ICON + t + ".png";
			b.appendChild(img);
		}
		if (n) {
			var ns = document.createElement("span");
			ns.className = "fpm-chat-n";
			ns.textContent = n; // text only: no HTML from chat ever reaches the DOM
			b.appendChild(ns);
		}
		var ms = document.createElement("span");
		ms.textContent = m;
		b.appendChild(ms);
		stack.appendChild(b);
		while (stack.children.length > MAX) stack.removeChild(stack.firstChild);
		setTimeout(function () {
			b.classList.add("out");
			setTimeout(function () { if (b.parentNode) b.parentNode.removeChild(b); }, FADE_MS);
		}, SHOW_MS);
	}

	// ---------- guest side: receive relayed messages ----------
	var seen = {};
	function fresh(key) {
		var now = Date.now();
		Object.keys(seen).forEach(function (k) { if (now - seen[k] > 30000) delete seen[k]; });
		if (seen[key]) return false;
		seen[key] = now;
		return true;
	}
	function hook() {
		if (!window.session || typeof session.gotGenericData !== "function") return false;
		if (session.__fpmChat) return true;
		session.__fpmChat = true;
		var orig = session.gotGenericData;
		session.gotGenericData = function (data) {
			try {
				if (data && data.fpmChat && !isHost) {
					var c = data.fpmChat;
					if (fresh(String(c.i || "") + "|" + c.n + "|" + c.m)) show(c);
				}
			} catch (e) {}
			return orig.apply(this, arguments);
		};
		return true;
	}
	if (isGuest) {
		var ht = setInterval(function () { if (hook()) clearInterval(ht); }, 500);
		window.fpmChat = { show: show };
		return;
	}

	// ---------- host side: SSN feed -> room ----------
	var hostShow = params.has("hostchat") || lsGet(SHOW_KEY) === "1";
	(function takeHash() {
		var h = window.location.hash || "";
		var mm = h.match(/(?:^#|&)ssnchat=([^&]*)/);
		if (!mm) return;
		var v = decodeURIComponent(mm[1] || "").trim();
		if (v === "off") lsSet(FEED_KEY, null);
		else if (/^[A-Za-z0-9_-]{4,64}$/.test(v)) lsSet(FEED_KEY, v);
		try { history.replaceState(null, "", window.location.pathname + window.location.search); } catch (e) {}
	})();

	// SSN messages can carry HTML (emotes, links). Reduce to plain text in an INERT document
	// (DOMParser never runs scripts or loads images); emote <img> become their alt text.
	function plain(s) {
		s = String(s == null ? "" : s);
		if (s.indexOf("<") === -1 && s.indexOf("&") === -1) return s.replace(/\s+/g, " ").trim();
		try {
			var doc = new DOMParser().parseFromString("<body>" + s + "</body>", "text/html");
			Array.prototype.forEach.call(doc.querySelectorAll("img"), function (im) {
				im.replaceWith(doc.createTextNode(im.getAttribute("alt") || ""));
			});
			Array.prototype.forEach.call(doc.querySelectorAll("script,style"), function (x) { x.remove(); });
			return (doc.body.textContent || "").replace(/\s+/g, " ").trim();
		} catch (e) {
			return s.replace(/<[^>]*>/g, "").replace(/\s+/g, " ").trim();
		}
	}

	function relay(p) {
		if (!p || typeof p !== "object") return;
		if (Array.isArray(p)) { p.forEach(relay); return; }
		if (p.content && typeof p.content === "object") { relay(p.content); return; }
		if (p.action || "mid" in p || "pin" in p || p.chatbotChunk || p.chatbotResponse) return; // control traffic
		var m = plain(p.chatmessage).slice(0, 300);
		var n = plain(p.chatname).slice(0, 60);
		if (!m) return; // joins/follows/etc without text
		var t = String(p.type || "").toLowerCase();
		if (!/^[a-z0-9_-]{1,24}$/.test(t)) t = "";
		var msg = { t: t, n: n, m: m, i: String(p.id || "").slice(0, 40) || String(Date.now()) + Math.random().toString(36).slice(2, 6) };
		if (!fresh(msg.i + "|" + n + "|" + m)) return;
		try { if (window.session && typeof session.sendGenericData === "function") session.sendGenericData({ fpmChat: msg }); } catch (e) {}
		if (hostShow) show(msg);
	}

	var ws = null, backoff = 1000, feed = null;
	function connect() {
		feed = lsGet(FEED_KEY);
		if (!feed) { setTimeout(connect, 10000); return; } // relay off until a feed is stored
		try { ws = new WebSocket(SSN_WS); } catch (e) { setTimeout(connect, backoff); return; }
		ws.onopen = function () {
			backoff = 1000;
			ws.send(JSON.stringify({ join: feed, out: 3, in: 4 })); // listen-only on the feed's chat channel
		};
		ws.onmessage = function (ev) {
			var d = null;
			try { d = JSON.parse(ev.data); } catch (e) { return; }
			relay(d);
		};
		ws.onerror = function () { try { ws.close(); } catch (e) {} };
		ws.onclose = function () {
			ws = null;
			setTimeout(connect, backoff);
			backoff = Math.min(backoff * 2, 30000);
		};
	}
	connect();
	window.fpmChat = {
		show: show,
		relay: relay,
		status: function () { return { feed: !!feed, connected: !!(ws && ws.readyState === 1), hostShow: hostShow }; },
		hostShow: function (on) { hostShow = !!on; lsSet(SHOW_KEY, on ? "1" : "0"); }
	};
})();
