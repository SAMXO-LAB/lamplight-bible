/* Walks through the app from the inside, in a build that is only for checking (add.mjs). run.mjs reads what it says. */
(() => {
  const began = Date.now();
  const say = (kind, text = "") => console.log(`CHECK ${kind} ${text}${kind === "shot" || kind === "done" ? "" : ` @${Math.round((Date.now() - began) / 1000)}s`}`);
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const ok = (name, good, detail = "") => say(good ? "PASS" : "FAIL", `${name}${detail === "" ? "" : ` · ${detail}`}`);
  const $ = (selector, words) => [...document.querySelectorAll(selector)].find((el) => el.getClientRects().length && (!words || words.test(el.getAttribute("aria-label") || el.textContent)));
  const until = async (test, ms = 8000) => {
    for (const end = Date.now() + ms; Date.now() < end; await wait(100)) { const found = await test(); if (found) return found; }
    return null;
  };
  const tap = async (selector, words) => {
    const el = await until(() => $(selector, words));
    if (!el) throw new Error(`nothing to tap: ${selector} ${words ?? ""}`);
    el.click();
    await wait(500);
  };
  /** Whether the app itself still answers the page: when it does not, no file of the app can be read either. */
  const answers = async (when) => {
    const from = Date.now();
    const back = await Promise.race([window.Capacitor.nativePromise("App", "getInfo", {}).then(() => true), wait(15000)]);
    ok(`the app answers ${when}`, back, `${Date.now() - from} ms`);
  };
  /** run.mjs takes the picture and then answers. What the page writes arrives there late, so that is only the second way. */
  const shot = async (name) => {
    await wait(900);
    await fetch(`http://localhost:8123/${name}`, { mode: "no-cors", signal: AbortSignal.timeout(20000) }).catch(async () => { say("shot", name); await wait(2500); });
  };
  const go = async (page) => {
    window.next.router.push(page);
    await until(() => location.pathname === page.split(/[?#]/)[0]);
    await wait(900);
  };
  const type = (el, text) => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(el, text);
    el.dispatchEvent(new Event("input", { bubbles: true }));
  };

  if (localStorage.getItem("check:done")) return; // the real taps come after this (App/Taps)
  const loads = Number(sessionStorage.getItem("check") ?? 0) + 1;
  sessionStorage.setItem("check", loads);
  if (loads > 1 && sessionStorage.getItem("check:began")) { say("FAIL", `the page loaded again at ${location.href}`); return say("done"); }
  if (loads > 4) { say("FAIL", "the app opens over and over"); return say("done"); }
  localStorage.setItem("bc:tour", "1");
  const errors = [];
  /** The app's own narrator plays what it made as a "blob:". */
  let ownVoice = 0;
  const { play } = HTMLMediaElement.prototype;
  HTMLMediaElement.prototype.play = function () { const done = play.call(this); if (this.src.startsWith("blob:")) done.then(() => ownVoice++, () => {}); return done; };
  addEventListener("error", (e) => errors.push(String(e.message || e.target?.src || e.target?.href).slice(0, 200)), true);
  addEventListener("unhandledrejection", (e) => errors.push(`promise: ${String(e.reason).slice(0, 200)}`));

  const steps = {
    async start() {
      ok("opens", await until(() => $("a[href='/bible']"), 20000), `${location.href}, loaded ${loads} time(s)`);
      const css = getComputedStyle(document.documentElement);
      say("INFO", JSON.stringify({
        agent: navigator.userAgent, origin: location.origin, linkOrigin: new URL("/bible", location.href).origin, secure: isSecureContext, caches: "caches" in window,
        speech: "speechSynthesis" in window, audioSession: navigator.audioSession?.type, navigation: "navigation" in window, width: innerWidth, height: innerHeight,
        glass: "glass" in document.documentElement.dataset, platform: window.Capacitor?.getPlatform(),
      }));
      await shot("01-home");
    },
    async tabs() {
      for (const [n, tab] of ["bible", "stories", "explore", "profile"].entries()) {
        await tap(`a[href='/${tab}']`);
        ok(`tab ${tab}`, await until(() => location.pathname === `/${tab}`));
        await shot(`0${n + 2}-${tab}`);
      }
      ok("no update row", !$("button", /updates/i));
    },
    async pages() {
      const pages = ["/bible/psalms/119", "/bible/revelation/22", "/stories/creation", "/explore/characters/moses", "/explore/maps", "/explore/timeline", "/explore/dictionary", "/explore/themes/love", "/plans/7-psalms-of-peace", "/daily", "/library", "/languages", "/help", "/about", "/privacy", "/terms"];
      const bad = [];
      for (const page of pages) {
        await go(page);
        const wide = document.documentElement.scrollWidth - innerWidth;
        if (location.pathname !== page || !document.querySelector("main")?.innerText.trim() || (wide > 0 && !(await until(() => document.documentElement.scrollWidth <= innerWidth, 3000)))) bad.push(`${page} (${wide})`);
      }
      ok(`${pages.length} more pages`, !bad.length, bad.join(", "));
    },
    async reading() {
      await go("/bible/john/3");
      const verse = await until(() => document.querySelectorAll(".verse")[15]);
      ok("John 3:16", /For God so loved/.test(verse?.innerText));
      await shot("06-chapter");
      verse.scrollIntoView({ block: "center" });
      verse.click();
      ok("verse menu", await until(() => $("[role=toolbar][aria-label^='Actions for']")));
      await shot("07-verse");
      verse.click();
      await tap("button", /Bible and language/);
      await until(() => $("[role=dialog] input"));
      await wait(1500);
      await shot("08-languages");
      type($("[role=dialog] input"), "french");
      await wait(700);
      await tap("[role=dialog] button", /French/);
      ok("French from the website", await until(() => /Dieu/.test(document.querySelectorAll(".verse")[15]?.innerText)));
      const kept = await caches.open("bc-texts").then((c) => c.keys(), (e) => e);
      ok("French is kept on the phone", kept.length > 0, String(kept.length ?? kept));
      await tap("button", /Bible and language/);
      await tap("[role=dialog] button", /King James/);
    },
    async film() {
      await go("/bible/genesis/1");
      await tap("button", /Watch Genesis 1/);
      ok("film opens", await until(() => "filmBig" in document.documentElement.dataset));
      const voices = window.speechSynthesis?.getVoices().length ?? 0;
      ok("the storyteller speaks", await until(() => (voices ? speechSynthesis.speaking : ownVoice), voices ? 12000 : 60000), voices ? `with one of the phone's ${voices} voices` : "with the app's own voice, as this phone has none");
      await answers("while the storyteller speaks");
      await wait(4000);
      await shot("09-film");
      await tap("button", /Close the film/);
      ok("film closes", !("filmBig" in document.documentElement.dataset));
      await answers("after the film");
    },
    async voices() {
      const parts = new Worker("/check-voices.mjs?from=https://www.biblecomet.com", { type: "module" });
      await new Promise((r) => {
        const late = setTimeout(() => r(say("FAIL", "the parts of a voice · no end")), 150000);
        parts.addEventListener("message", ({ data }) => (data === "done" ? (clearTimeout(late), r()) : say(data.good ? "PASS" : "FAIL", `voice part ${data.text}`)));
        parts.addEventListener("error", (e) => r(say("FAIL", `voice parts: ${e.message}`)));
      });
      parts.terminate();
      for (const lang of ["te", "mms-yor"]) {
        const worker = new Worker("/voices/worker.mjs?from=https://www.biblecomet.com", { type: "module" });
        const began = Date.now();
        let far = "nothing downloaded";
        const answer = (type, ms) => new Promise((r) => {
          setTimeout(() => r({ message: `no answer, ${far}` }), ms);
          worker.addEventListener("message", ({ data }) => { if (data.type === "progress") far = `${data.loaded} of ${data.total} bytes`; if (data.type === type || data.type === "error") r(data); });
          worker.addEventListener("error", (e) => r({ message: `worker: ${e.message}` }));
        });
        worker.postMessage({ type: "load", lang });
        const ready = await answer("ready", 90000);
        ok(`voice ${lang}`, ready.type === "ready", ready.message ?? `${Math.round((Date.now() - began) / 1000)} s`);
        if (ready.type === "ready") {
          worker.postMessage({ type: "say", id: 1, lang, text: lang === "te" ? "దేవుడు ప్రేమ" : "Ọlọ́run ni ìfẹ́" });
          const said = await answer("audio", 60000);
          ok(`voice ${lang} makes sound`, said.pcm?.length > 8000, said.message ?? `${(said.pcm.length / said.rate).toFixed(1)} s of sound`);
        }
        const kept = await caches.open("bc-voices-v1").then((c) => c.match(`https://www.biblecomet.com/voices/v1/${lang}.onnx`)).catch(() => null);
        ok(`voice ${lang} is kept`, kept);
        worker.terminate();
      }
    },
    async searching() {
      await go("/search");
      type(await until(() => $("input[name=q]")), "living water");
      $("form[role=search]").requestSubmit();
      ok("search", await until(() => $("#verses")));
      await shot("10-search");
    },
    async card() {
      await go("/verse-card?ref=PHP.4.13");
      ok("verse card", await until(() => $("main canvas") && $("button", /Save or share/)));
      await wait(1500);
      await shot("11-card");
    },
    async signIn() {
      await go("/auth/sign-in");
      ok("sign in with email only", (await until(() => $("input[type=email]"))) && !$("button", /with Google/));
      await shot("12-sign-in");
    },
    async light() {
      await go("/profile");
      await tap("button", /Theme/);
      await shot("13-themes");
      document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
      await wait(500);
    },
    /** The last one: each time, iOS puts its own notice over the app. */
    async icon() {
      for (const theme of ["midnight", "burgundy"]) {
        const said = await Promise.race([window.Capacitor.nativePromise("AppIcon", "set", { theme }).catch((e) => ({ why: e.message })), wait(15000).then(() => ({ why: "no answer" }))]);
        ok(`the icon of ${theme}`, said.changed, said.why ?? "");
        await wait(1500);
        await shot(`14-icon-${theme}`);
      }
    },
  };

  addEventListener("load", async () => {
    await until(() => window.next?.router, 20000);
    sessionStorage.setItem("check:began", "1");
    for (const [name, step] of Object.entries(steps)) {
      try { await step(); } catch (e) { say("FAIL", `${name}: ${e.message}`); await shot(`fail-${name}`); }
    }
    ok("no errors", !errors.length, errors.slice(0, 6).join(" | "));
    localStorage.setItem("check:done", "1");
    await wait(1000);
    say("done");
  });
})();
