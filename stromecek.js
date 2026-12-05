/* =====================================================================
   VÁNOČNÍ STROMEČEK S OZDOBAMI – samostatný doplněk pro kolejku
   Nic ve tvých souborech se nemění. Do kolej.html stačí přidat řádek
   (hned pod řádek s kolej.js):
       <script src="stromecek.js"></script>
   a nahrát složku "ozdoby" vedle kolej.html.
   ===================================================================== */
(function () {

  /* ---------- NASTAVENÍ ---------- */

  // Složka s obrázky (vedle kolej.html). Je v ní fotka stromu "strom.webp"
  // a pro každou ozdobu jeden soubor <n>_n.webp (vystřižená ozdoba).
  const SLOZKA = "ozdoby/";

  // Seznam ozdob: n = název souboru (bez "_n.webp"), od = jméno, co se ukáže pod ozdobou.
  // Volitelně vyska = kam na stromečku má ozdoba viset: 0 = úplně nahoře u špičky, 1 = úplně dole.
  // Volitelně bok = kam do stran: -1 = úplně doleva, 0 = doprostřed, 1 = úplně doprava.
  // Volitelně posun = { x, y }: ozdobu po umístění ještě posune (v % šířky / výšky stromečku; y kladné = níž, x kladné = doprava).
  // Volitelně mezi = ["n1", "n2"]: ozdoba visí mezi dvěma jinými (t = kde mezi nimi, 0 = u první, 1 = u druhé),
  // meritko = o kolik je menší (1 = beze změny), popisek: "vpravo" = jméno vedle ozdoby místo pod ní.
  // Bez "vyska" a "bok" se ozdoba umístí sama.
  const OZDOBY = [
    { n: "matt",     od: "Matt" },
    { n: "lucia",    od: "Lucia" },
    { n: "vanocni",  od: "Mia", vyska: 0.3, bok: -0.6 },
    { n: "annleen",  od: "Annleen" },
    { n: "lucretia", od: "Lucretia" },
    { n: "hra",      od: "Veron", vyska: 0.2 },
    { n: "evelyn",   od: "Evelyn", vyska: 0.45, posun: { x: 3, y: 4.2 } },
    { n: "shaunee",  od: "Shaunee", mezi: ["hra", "evelyn"], t: 0.47, meritko: 0.8 },
    { n: "casandra", od: "Casandra", vyska: 1 }
  ];

  // Klikací oblast na stromečku v obrázku místnosti (souřadnice stejně jako u
  // ostatních <area> v kolej.html). Tohle je jen přibližný odhad – uprav si ho.
  // Kdybys oblast raději přidala přímo do <map> v HTML, dej AUTO_OBLAST = false
  // a v HTML zavolej  onclick="hp_showTree()".
  const AUTO_OBLAST = true;
  const OBLAST = "189,183,195,195,202,221,214,247,222,290,220,313,205,321,186,317,176,304,176,274,183,241,186,208";
  // Jak nepravidelně se mají ozdoby rozmístit (0.7 – 1):
  //   nižší číslo (třeba 0.8) = působí to přirozeněji, bez řad, ale ozdoby jsou o trochu menší,
  //   vyšší číslo (třeba 0.95) = ozdoby jsou větší, ale víc se řadí vedle sebe.
  const NEPRAVIDELNOST = 0.85;
  /* ------------------------------- */

  const wrap = document.querySelector(".hp-wrap");
  if (!wrap) return;

  /* ---------- Styl ---------- */
  const st = document.createElement("style");
  st.textContent = `
#hp-tree-view{height:513.9px;display:flex;flex-direction:column;overflow-x:hidden;overflow-y:auto;padding:0 3.6px 5.4px;box-sizing:border-box}
#hp-tree-view .hp-tree-note{text-align:center;color:#aebbc8;margin:0 0 2px;flex-shrink:0}
#hp-tree-view .hp-tree-box{position:relative;width:100%;max-width:350px;aspect-ratio:1157/1360;margin:4px auto 6px;flex-shrink:0;
  border-radius:14.4px;overflow:hidden;border:2.7px solid #7aa2d6;box-sizing:border-box;
  box-shadow:0 0 4.5px rgba(122,162,214,.6),0 0 8.1px rgba(122,162,214,.35),0 8.1px 27px rgba(0,0,0,.15);background:#1a1a22}
#hp-tree-view .hp-tree-bg{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;display:block}
#hp-tree-view .hp-oz{position:absolute;translate:-50% -50%;cursor:default;transform-origin:50% 45%;transition:scale .22s ease}
#hp-tree-view .hp-oz:hover{scale:1.6;z-index:6}
#hp-tree-view .hp-oz img{display:block;width:100%;height:auto;transform-origin:50% 0;animation:hp-sway 4.5s ease-in-out infinite;
  filter:drop-shadow(0 2px 3px rgba(0,0,0,.6));-webkit-user-drag:none;user-select:none}
#hp-tree-view .hp-oz:hover img{filter:drop-shadow(0 0 7px rgba(246,220,140,.9)) drop-shadow(0 2px 3px rgba(0,0,0,.6))}
#hp-tree-view .hp-oz-name{position:absolute;top:calc(100% - 2px);left:50%;translate:-50% 0;white-space:nowrap;
  font-family:'Great Vibes','Brush Script MT','Segoe Script',cursive;font-size:calc(17px * var(--k,1));line-height:1.1;
  color:#f8e19a;letter-spacing:.3px;
  text-shadow:0 0 2px #000,0 0 3px #000,0 1px 3px #000,0 0 8px rgba(0,0,0,.9)}
#hp-tree-view .hp-oz-name.vpravo{top:50%;left:calc(100% + 4px);translate:0 -50%}
@keyframes hp-sway{0%,100%{rotate:-3.5deg}50%{rotate:3.5deg}}
@media (prefers-reduced-motion:reduce){#hp-tree-view .hp-oz img{animation:none}#hp-tree-view .hp-oz{transition:none}}
#hp-tree-view button.hp-back-btn{margin-top:4px;flex-shrink:0;position:sticky;bottom:0;z-index:30}
`;
  document.head.appendChild(st);

  /* ---------- Stránka (view) ---------- */
  const view = document.createElement("div");
  view.id = "hp-tree-view";
  view.className = "hp-hidden";
  view.innerHTML = `
    <h2>Vánoční stromeček</h2>
    <div class="hp-tree-box" id="hp-tree-box">
      <img class="hp-tree-bg" src="${SLOZKA}strom.webp" alt="Ozdobený vánoční stromeček v havraspárské společenské místnosti">
    </div>
    <button class="hp-back-btn" onclick="hp_hideViews()">Zpět do místnosti</button>`;
  const toast = document.getElementById("hp-copy-toast");
  wrap.insertBefore(view, toast || null);

  const box = view.querySelector("#hp-tree-box");
  let vykresleno = false;

  /* ---------- Rozmístění ozdob na stromečku ----------
     Strom na fotce (1157 × 1360 px) má vrchol ~ y 145 a nejširší místo ~ y 1130. Čísla popisují jeho tvar, aby
     ozdoby visely na větvích. Po vykreslení se v prohlížeči změří, jestli se
     ozdoby nebo jména nepřekrývají, a když ano, všechno se o kousek zmenší. */
  const FOTKA_W = 1157, FOTKA_H = 1360;
  const STRED = 49.7;                                         // vodorovný střed stromu (% šířky fotky)
  // tvar stromu: [výška na fotce v px, půlšířka stromu v px] – podle toho se ozdoby drží na větvích
  const TVAR = [[145, 0], [300, 90], [500, 165], [700, 225], [900, 325], [1050, 360], [1130, 362]];
  function polosirkaStromu(Y) {
    if (Y <= TVAR[0][0]) return 0;
    for (let i = 1; i < TVAR.length; i++) {
      if (Y <= TVAR[i][0]) {
        const [y0, w0] = TVAR[i - 1], [y1, w1] = TVAR[i];
        return w0 + (w1 - w0) * (Y - y0) / (y1 - y0);
      }
    }
    return TVAR[TVAR.length - 1][1];
  }

  // Pseudonáhodná čísla se stejným "semínkem" – rozmístění je nepravidelné, ale při každém načtení stejné
  function nahoda(seed) {
    return function () {
      seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // Rozloží N ozdob po CELÉ ploše stromu jako na opravdovém stromečku: přibližně rovnoměrně po větvích,
  // ale nepravidelně (žádné řady, žádné tlačení k okraji). Každá další ozdoba se vybere z několika náhodných
  // míst na stromě jako ta, která je nejdál od ostatních. Vyzkouší se stovky rozložení a vezme to nejvolnější;
  // při každém načtení vyjde stejné. velikost = šířka ozdoby v % šířky fotky.
  function rozloz(N, velikost) {
    const sirka = velikost / 100 * FOTKA_W;                  // ozdoba v pixelech fotky
    const sxp = sirka * 0.98;                                // potřebný odstup vodorovně
    const syp = sirka * 1.2 + 0.05 * FOTKA_H;                // výška ozdoby + jméno pod ní
    const Ymin = 0.19 * FOTKA_H, Ymax = 0.80 * FOTKA_H;
    const okraj = 0.28 * sirka;                               // střed ozdoby smí být kousek od okraje větví
    const hwMax = polosirkaStromu(Ymax) - okraj;
    const d = (p, q) => Math.max(Math.abs(p.x - q.x) / sxp, Math.abs(p.y - q.y) / syp);
    const kandidati = [];
    for (let seed = 1; seed <= 300; seed++) {
      const R = nahoda(seed * 7919);
      const nahodneMisto = () => {                           // náhodné místo rovnoměrně po ploše stromu
        for (;;) {
          const Y = Ymin + (Ymax - Ymin) * R();
          const hw = Math.max(0, polosirkaStromu(Y) - okraj);
          const x = (R() * 2 - 1) * hwMax;
          if (Math.abs(x) <= hw) return { x, y: Y };
        }
      };
      const v = [nahodneMisto()];
      let nejmin = Infinity;
      while (v.length < N) {
        let nej = null, nejD = -1;
        for (let t = 0; t < 25; t++) {
          const p = nahodneMisto();
          const m = Math.min(...v.map((q) => d(p, q)));
          if (m > nejD) { nejD = m; nej = p; }
        }
        v.push(nej); nejmin = Math.min(nejmin, nejD);
      }
      // kolik dvojic ozdob visí vedle sebe ve stejné výšce (to působí jako "řada")
      let rada = 0;
      for (let i = 0; i < N; i++) for (let j = i + 1; j < N; j++)
        if (Math.abs(v[i].y - v[j].y) < 0.4 * syp && Math.abs(v[i].x - v[j].x) < 2.4 * sxp) rada++;
      kandidati.push({ v, nejmin, rada });
    }
    // z dost volných rozložení se vezme to s nejméně "řadami" (a z nich to nejvolnější)
    const nejlepsiVolnost = Math.max(...kandidati.map((k) => k.nejmin));
    const dobra = kandidati.filter((k) => k.nejmin >= NEPRAVIDELNOST * nejlepsiVolnost);
    dobra.sort((a, b) => a.rada - b.rada || b.nejmin - a.nejmin);
    const nejV = dobra[0].v;
    return nejV.map((c) => ({ x: STRED + c.x / FOTKA_W * 100, y: c.y / FOTKA_H * 100 }));
  }

  // Přiřadí ozdoby k vypočteným místům: ty, které mají "vyska", dostanou nejbližší místo v dané výšce,
  // ostatní zbylá místa.
  function prirad(rozlozeni, pevne) {
    const ys = rozlozeni.map((m) => m.y), xs = rozlozeni.map((m) => m.x);
    const yMin = Math.min(...ys), yMax = Math.max(...ys);
    const xStred = STRED, xRozsah = Math.max(1, ...xs.map((x) => Math.abs(x - STRED)));
    const volna = rozlozeni.map((_, i) => i);
    const vysledek = new Array(OZDOBY.length);
    OZDOBY.forEach((o, i) => {
      const maVysku = typeof o.vyska === "number", maBok = typeof o.bok === "number";
      if (!maVysku && !maBok) return;
      const cilY = maVysku ? yMin + Math.max(0, Math.min(1, o.vyska)) * (yMax - yMin) : 0;
      const cilX = maBok ? xStred + Math.max(-1, Math.min(1, o.bok)) * xRozsah : 0;
      const cena = (m) =>
        (maVysku ? Math.abs(m.y - cilY) / Math.max(1, yMax - yMin) : 0) +
        (maBok ? Math.abs(m.x - cilX) / xRozsah : 0);
      let nej = 0;
      volna.forEach((idx, j) => { if (cena(rozlozeni[idx]) < cena(rozlozeni[volna[nej]])) nej = j; });
      vysledek[i] = rozlozeni[volna.splice(nej, 1)[0]];
    });
    OZDOBY.forEach((o, i) => { if (!vysledek[i]) vysledek[i] = rozlozeni[volna.shift()]; });
    // ruční doladění polohy (jen v konečném vykreslení, výpočet rozložení se kvůli tomu nemění)
    OZDOBY.forEach((o, i) => {
      if (!pevne || !o.posun) return;
      vysledek[i] = { x: vysledek[i].x + (o.posun.x || 0), y: vysledek[i].y + (o.posun.y || 0) };
    });
    // ozdoby "mezi" dvěma jinými: zabírají své původní místo (ostatní se nehýbou), ale visí mezi těmi dvěma
    OZDOBY.forEach((o, i) => {
      if (!pevne || !o.mezi) return;
      const a = OZDOBY.findIndex((q) => q.n === o.mezi[0]), b = OZDOBY.findIndex((q) => q.n === o.mezi[1]);
      if (a < 0 || b < 0) return;
      const t = typeof o.t === "number" ? o.t : 0.5;
      vysledek[i] = { x: vysledek[a].x + t * (vysledek[b].x - vysledek[a].x), y: vysledek[a].y + t * (vysledek[b].y - vysledek[a].y), pevne: true };
    });
    return vysledek;
  }

  // Vykreslí ozdoby; kk = měřítko písma jmen (1 = základní)
  function vykresli(rozlozeni, velikost, kk, pevne) {
    box.querySelectorAll(".hp-oz").forEach((b) => b.remove());
    const sirkaBoxu = box.getBoundingClientRect().width || 350;
    // písmo jmen se mění podle skutečné šířky stromečku (aby na úzkém telefonu nebylo moc velké)
    box.style.setProperty("--k", ((sirkaBoxu / 350) * Math.max(0.75, Math.min(1.1, velikost / 26)) * kk).toFixed(3));
    const mista = prirad(rozlozeni, pevne);
    OZDOBY.forEach((o, i) => {
      const m = mista[i];
      const dv = document.createElement("div");
      dv.className = "hp-oz";
      const mer = m.pevne && typeof o.meritko === "number" ? o.meritko : 1;
      if (m.pevne) dv.dataset.pevne = "1";
      dv.style.cssText = "left:" + m.x.toFixed(2) + "%;top:" + m.y.toFixed(2) + "%;width:" + (velikost * mer).toFixed(2) + "%";
      const im = document.createElement("img");
      im.alt = o.od ? "Ozdoba od: " + o.od : "Ozdoba";
      im.draggable = false;
      im.style.animationDelay = "-" + ((i * 0.83) % 4.5).toFixed(2) + "s";
      im.src = SLOZKA + o.n + "_n.webp";
      dv.appendChild(im);
      if (o.od) {
        const t = document.createElement("span");
        t.className = "hp-oz-name" + (pevne && o.popisek === "vpravo" ? " vpravo" : "");
        t.textContent = o.od;
        dv.appendChild(t);
      }
      box.appendChild(dv);
    });
  }

  // Změří skutečné obdélníky ozdob a jmen; vrátí true, když se nic nepřekrývá
  function bezPrekryvu() {
    const bloky = [];
    box.querySelectorAll(".hp-oz").forEach((dv) => {
      if (dv.dataset.pevne) return;                          // ručně umístěné ozdoby se nepočítají
      const r = [dv.querySelector("img").getBoundingClientRect()];
      const t = dv.querySelector(".hp-oz-name");
      if (t) r.push(t.getBoundingClientRect());
      bloky.push(r);
    });
    // obdélníky houpajících se ozdob jsou o pár pixelů větší než ozdoby samotné, proto se dotyk rohů toleruje
    const T = 3;
    const kryji = (a, b) => a.left < b.right - T && a.right > b.left + T && a.top < b.bottom - T && a.bottom > b.top + T;
    for (let i = 0; i < bloky.length; i++)
      for (let j = i + 1; j < bloky.length; j++)
        for (const a of bloky[i]) for (const b of bloky[j]) if (kryji(a, b)) return false;
    return true;
  }

  function rozmisti() {
    const N = OZDOBY.length;
    // Nejdřív se zkouší největší ozdoby. Když se něco překrývá, zmenší se nejdřív písmo jmen,
    // a teprve když to nestačí, i ozdoby. Ručně umístěné ozdoby ("mezi") se při tomhle počítání
    // berou na svém původním místě, aby se kvůli nim ostatní nehýbaly; přesunou se až nakonec.
    let zvoleno = null;
    for (let v = 30; v >= 10 && !zvoleno; v -= 0.5) {
      const rozlozeni = rozloz(N, v);
      for (const kk of [1, 0.88, 0.76]) {
        vykresli(rozlozeni, v, kk, false);
        if (bezPrekryvu()) { zvoleno = { rozlozeni, v, kk }; break; }
      }
    }
    if (!zvoleno) zvoleno = { rozlozeni: rozloz(N, 10), v: 10, kk: 0.76 };
    vykresli(zvoleno.rozlozeni, zvoleno.v, zvoleno.kk, true);
  }

  /* ---------- Zapojení do tvých ostatních stránek ---------- */
  const jinePohledy = () => Array.from(wrap.querySelectorAll('[id$="-view"]')).filter((v) => v !== view);

  // Obrázky ozdob se musí načíst dřív, než se změří, jestli se nepřekrývají
  function nactiObrazky() {
    return Promise.all(OZDOBY.map((o) => {
      const i = new Image();
      i.src = SLOZKA + o.n + "_n.webp";
      return (i.decode ? i.decode() : Promise.resolve()).catch(() => {});
    }));
  }
  function umisti() {
    if (view.classList.contains("hp-hidden")) { vykresleno = false; return; }   // stránka není vidět, změří se příště
    rozmisti();
  }

  window.hp_showTree = function () {
    jinePohledy().forEach((v) => v.classList.add("hp-hidden"));
    view.classList.remove("hp-hidden");
    if (!vykresleno) {
      vykresleno = true;
      nactiObrazky().then(() => {
        umisti();
        if (document.fonts && document.fonts.ready) document.fonts.ready.then(umisti);   // znovu po načtení písma
      });
    }
    view.scrollTop = 0;
  };

  // Když se kdekoli jinde otevře jiná stránka (třeba "Zpět do místnosti"), stromeček se schová
  const sleduj = new MutationObserver((zmeny) => {
    for (const z of zmeny) {
      const t = z.target;
      if (t !== view && !t.classList.contains("hp-hidden")) { view.classList.add("hp-hidden"); return; }
    }
  });
  jinePohledy().forEach((v) => sleduj.observe(v, { attributes: true, attributeFilter: ["class"] }));

  /* ---------- Klikací oblast na stromečku v místnosti ---------- */
  if (AUTO_OBLAST) {
    const mapa = document.querySelector('map[name="image-map"]') || document.querySelector("map");
    if (mapa && !mapa.querySelector("area[data-strom]")) {
      const a = document.createElement("area");
      a.shape = "poly";
      a.coords = OBLAST;
      a.alt = "Vánoční stromeček";
      a.title = "Vánoční stromeček";
      a.setAttribute("data-strom", "1");
      a.addEventListener("click", (e) => { e.preventDefault(); window.hp_showTree(); });
      mapa.appendChild(a);                 // na konec: ostatní oblasti mají přednost
    }
  }
})();
