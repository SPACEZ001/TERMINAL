/* =====================================================================
   SPACEZ TERMINAL Chart — app.js
   Version 3.2.0 (2026-11-29)

   What this file does, top to bottom:
     0. settings + connection points (price Worker on Cloudflare, Firebase Firestore sync)
     1. words in Thai and English
     2. markets, timeframes, indicators, drawing tools, Elliott degrees, presets, icons
     3. small helpers (DOM, numbers, dates, seeded random numbers, calendar buckets)
     4. saving: LocalStorage autosave + .spz export / import
     5. prices: Binance (crypto + PAXG for gold), daily closes, external API, simulator
     6. quotes for the home cards, the watchlist and the Dynamic Island
     7. the chart (TradingView Lightweight Charts v5): look, chart type, scale, indicators, legend
     8. the drawing engine (anchored to real time + price) incl. the Elliott Wave tools + guidance
     9. screens: island, top bar, chart tabs, home, watchlist, search, indicators, settings,
        object tree, tool bar, floating settings bar for drawings, menu
    10. PWA: service worker updates + install
    11. start-up
   ===================================================================== */
(function () {
  'use strict';

  /* ===================================================================
     0. SETTINGS + CONNECTION POINTS
     =================================================================== */
  const APP_VERSION = '3.9.5';
  const LS_KEY = 'spz.chart.layout.v1'; // the whole layout: drawings per market, tabs, look, indicators, preferences
  const LS_GOLD = 'spz.chart.goldoff';  // last measured gap between PAXG and spot gold

  const CFG = {
    // Binance public market data (no key). data-api / data-stream work in more countries than api.binance.com.
    BN_REST: ['https://data-api.binance.vision', 'https://api.binance.com'],
    BN_WS: ['wss://data-stream.binance.vision', 'wss://stream.binance.com:9443'],
    // spot gold price (free, no key) — used to line PAXG up with XAUUSD
    GOLD_SPOT: 'https://api.gold-api.com/price/XAU',
    // real daily closes for oil, S&P 500, Nasdaq 100, SET, USD/THB, DXY (SPACEZ TERMINAL data, updated twice a day)
    EOD_URL: 'https://spacez001.github.io/TERMINAL/data/brain_ext.json',
    // 555 US + Thai stocks: the list (light file) and about two years of daily closes (full file, only fetched for a stock chart)
    MKT_LITE: 'https://spacez001.github.io/TERMINAL/data/market_lite.json',
    MKT_FULL: 'https://spacez001.github.io/TERMINAL/data/market.json',
    // CONNECTION POINT 1 — put your price Worker address here (see cloudflare-worker/README in this folder)
    PRICE_WORKER: '',
    SIM_TICK_MS: 1000,
    API_POLL_MS: 5000,
    KLINE_POLL_MS: 4000,
    GOLD_SPOT_MS: 60000,
    EOD_REFRESH_MS: 30 * 60 * 1000
  };

  /* -------------------------------------------------------------------
     CONNECTION POINT 1 — real minute candles for oil, indices, baht (Cloudflare Worker)
     -------------------------------------------------------------------
     Gold is already live (Binance PAXG, lined up with the spot price). Oil, S&P 500,
     Nasdaq 100, SET, USD/THB and DXY show real DAILY closes from the SPACEZ TERMINAL data.
     For minute / hour candles of those markets, deploy the small Worker in
     `cloudflare-worker/spacez-chart-prices.js` (Cloudflare dashboard → Workers & Pages →
     Create → paste → Deploy) and put its address in CFG.PRICE_WORKER above, e.g.
       PRICE_WORKER: 'https://spacez-chart-prices.<your-subdomain>.workers.dev/'
     The app then asks  <worker>?s=<Yahoo symbol>&tf=<1m|5m|15m|30m|1h|4h|1d|1w|1M>
     and expects an array of { time (UNIX seconds, UTC), open, high, low, close, volume },
     oldest first. If the Worker cannot be reached the market falls back to daily closes.
     Keys / tokens for a paid data provider belong in the Worker as secrets — never here.
     ------------------------------------------------------------------- */

  /* -------------------------------------------------------------------
     CONNECTION POINT 2 — Firebase Firestore sync across devices (future)
     -------------------------------------------------------------------
     Today the layout lives in this browser (LocalStorage) and in .spz files.
     To sync between iPhone, iPad and Mac:
       1) console.firebase.google.com → new project → Firestore Database + Authentication
          (Google sign-in or anonymous).
       2) Add this block to index.html BEFORE app.js (modular SDK, no build step):

            <script type="module">
              import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js';
              import { getFirestore, doc, setDoc, getDoc } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js';
              import { getAuth, signInAnonymously } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js';
              const app = initializeApp({ apiKey: '…', authDomain: '…', projectId: '…', appId: '…' });
              const db = getFirestore(app), auth = getAuth(app);
              await signInAnonymously(auth);
              const ref = () => doc(db, 'users', auth.currentUser.uid, 'layouts', 'main');
              window.SPZ_CLOUD = {
                save: (layout) => setDoc(ref(), layout),
                load: async () => { const s = await getDoc(ref()); return s.exists() ? s.data() : null; }
              };
            </script>

          (The Firebase web config is public by design; the data is protected by the rules below.)
       3) Firestore rules:
            match /users/{userId}/{document=**} {
              allow read, write: if request.auth != null && request.auth.uid == userId;
            }
     cloudSave() / cloudLoad() below already call window.SPZ_CLOUD when it exists;
     until then they do nothing.
     ------------------------------------------------------------------- */
  let cloudTimer = 0;
  function cloudSave(layout) {
    try {
      if (window.SPZ_CLOUD && typeof window.SPZ_CLOUD.save === 'function') {
        clearTimeout(cloudTimer);
        cloudTimer = setTimeout(() => { Promise.resolve(window.SPZ_CLOUD.save(layout)).catch(() => {}); }, 1500);
      }
    } catch (e) { /* cloud sync is optional */ }
  }
  function cloudLoad() {
    try {
      if (window.SPZ_CLOUD && typeof window.SPZ_CLOUD.load === 'function') {
        return Promise.resolve(window.SPZ_CLOUD.load()).catch(() => null);
      }
    } catch (e) { /* cloud sync is optional */ }
    return Promise.resolve(null);
  }

  /* ===================================================================
     1. WORDS (Thai + English)
     =================================================================== */
  const I18N = {
    th: {
      qChart: 'กราฟสด', qWave: 'นับคลื่น', qFile: 'ไฟล์ .spz',
      savedH: 'เลย์เอาต์ที่บันทึกไว้', tipsH: 'เคล็ดลับ',
      watchH: 'รายการเฝ้าดู', watchHint: 'แตะรูปดาวในหน้าค้นหาเพื่อเพิ่มหรือเอาออก',
      watchEmpty: 'ยังไม่มีรายการ แตะปุ่มค้นหาด้านบนขวา แล้วแตะรูปดาวที่สินทรัพย์ที่อยากเฝ้าดู',
      menuH: 'เมนู', tWatch: 'เฝ้าดู', tHome: 'สำรวจ', tChart: 'กราฟ', tMenu: 'เมนู',
      searchH: 'ค้นหาสินทรัพย์', newTab: 'เปิดสินทรัพย์ในแท็บใหม่', searchPh: 'พิมพ์ชื่อ เช่น ทอง, BTC, SET', searchNone: 'ไม่พบรายการนี้',
      indH: 'อินดิเคเตอร์', indPh: 'ค้นหาอินดิเคเตอร์', setH: 'ตั้งค่ากราฟ', stLook: 'หน้าตากราฟ', stTree: 'รายการวัตถุ',
      cAll: 'ทั้งหมด', cCrypto: 'คริปโต', cMetal: 'ทองคำ · น้ำมัน', cIndex: 'ดัชนีหุ้น', cFx: 'ค่าเงิน',
      grpCrypto: 'คริปโต (ราคาสด Binance)', grpMetal: 'ทองคำ · น้ำมัน', grpIndex: 'ดัชนีหุ้น', grpFx: 'ค่าเงิน',
      loading: 'กำลังโหลด...', libFail: 'โหลดตัววาดกราฟไม่ได้ · ลองต่อเน็ตแล้วเปิดใหม่',
      srcEodShort: 'ราคาปิดรายวัน',
      islLive: 'ราคาสดจาก Binance', islGold: 'ราคาสดทองคำ (PAXG ปรับเป็นราคาสปอต)',
      islEod: 'ราคาปิดจริงรายวัน', islEodOnly: 'ตลาดนี้มีเฉพาะราคาปิดรายวัน จึงแสดงกราฟ 1D',
      islSim: 'ราคาจำลอง (ต่อแหล่งข้อมูลไม่ได้)', islApi: 'ราคาจริงจาก Worker',
      islBnDown: 'ต่อ Binance ไม่ได้ · ใช้ข้อมูลสำรอง', islBnBack: 'ราคาสด Binance กลับมาแล้ว',
      islOffline: 'ออฟไลน์อยู่ · ใช้ข้อมูลที่เก็บไว้', islOnline: 'กลับมาออนไลน์แล้ว',
      islSaved: 'บันทึกอัตโนมัติแล้ว', islExported: 'ส่งออกไฟล์ .spz แล้ว', islImported: 'นำเข้าเลย์เอาต์แล้ว · {n} เส้น',
      islBadFile: 'ไฟล์นี้ไม่ใช่เลย์เอาต์ .spz', islUpdate: 'มีเวอร์ชันใหม่ · แตะเพื่ออัปเดต', islUpdated: 'อัปเดตเป็นเวอร์ชัน {v} แล้ว',
      islHit: 'ราคาแตะเส้น {p}', islLocked: 'ล็อกกราฟแล้ว · วาดได้แม่นขึ้น', islUnlocked: 'ปลดล็อกกราฟแล้ว',
      islAutoOn: 'สเกลราคาอัตโนมัติ (A)', islAutoOff: 'ปิดออโต้ · เลื่อนกราฟขึ้นลงได้อิสระ',
      islLogOn: 'สเกลลอการิทึม (L)', islLogOff: 'สเกลปกติ',
      islDeleted: 'ลบแล้ว', islUndo: 'ย้อนกลับแล้ว', islRedo: 'ทำซ้ำแล้ว', islNothing: 'ไม่มีอะไรให้ย้อน', islNothingRedo: 'ไม่มีอะไรให้ทำซ้ำ',
      islPickFirst: 'แตะเลือกเส้นบนกราฟก่อน', islCloned: 'ทำสำเนาแล้ว', islHidden: 'ซ่อนแล้ว', islShown: 'แสดงทั้งหมดแล้ว',
      islDrLocked: 'ล็อกเส้นนี้แล้ว (เลื่อนไม่ได้)', islDrUnlocked: 'ปลดล็อกเส้นนี้แล้ว',
      islWave: 'วาง 6 จุด: เริ่ม → 1 → 2 → 3 → 4 → 5', islAbc: 'วาง 4 จุด: เริ่ม → A → B → C',
      islTri: 'วาง 6 จุด: เริ่ม → A → B → C → D → E', islWxy: 'วาง 4 จุด: เริ่ม → W → X → Y', islWxyxz: 'วาง 6 จุด: เริ่ม → W → X → Y → X → Z',
      islPath: 'แตะทีละจุด · แตะจุดเดิมซ้ำหรือกด “เสร็จ” เพื่อจบ',
      islDone: 'วาง {n} เสร็จแล้ว', islCleared: 'ลบเส้นทั้งหมดของ {s} แล้ว',
      islLatest: 'เป็นเวอร์ชันล่าสุดแล้ว', islChecking: 'กำลังตรวจหาเวอร์ชันใหม่…', islInstalled: 'ติดตั้งแอปแล้ว',
      islSwipe: 'ปัดแคปซูลซ้าย/ขวาเพื่อเปลี่ยนสินทรัพย์',
      tCursor: 'เคอร์เซอร์', tTrend: 'เส้นแนวโน้ม', tRay: 'เส้นรังสี', tXline: 'เส้นต่อขยาย', tAngle: 'มุมแนวโน้ม',
      tHline: 'เส้นแนวนอน', tHray: 'เส้นรังสีแนวนอน', tVline: 'เส้นแนวตั้ง', tCross: 'เส้นตัด',
      tChannel: 'ช่องขนาน', tFlat: 'Flat Top/Bottom', tPitch: 'Pitchfork', tSchiff: 'Schiff Pitchfork', tMschiff: 'Modified Schiff',
      tFib: 'Fib Retracement', tFibExt: 'Fib Extension (3 จุด)', tFibTime: 'Fib Time Zone',
      tEw5: 'คลื่นขับ (1-2-3-4-5)', tEwAbc: 'คลื่นปรับ (A-B-C)', tEwTri: 'สามเหลี่ยม (A-B-C-D-E)', tEwWxy: 'Double Combo (W-X-Y)', tEwWxyxz: 'Triple Combo (W-X-Y-X-Z)',
      tRect: 'กล่องโซน', tEllipse: 'วงรี', tPath: 'เส้นทางคาดการณ์', tArrow: 'ลูกศร',
      tText: 'ข้อความ', tPlabel: 'ป้ายราคา', tMarkUp: 'ลูกศรขึ้น', tMarkDn: 'ลูกศรลง',
      tLong: 'สถานะซื้อ (Long)', tShort: 'สถานะขาย (Short)', tMeasure: 'วัดราคา/เวลา',
      catElliott: 'Elliott Wave', catLines: 'เส้น', catChannels: 'ช่อง · Pitchfork', catFib: 'Fibonacci', catShapes: 'รูปร่าง · โซน', catText: 'ข้อความ · ป้าย', catMeasure: 'วัดผล · สถานะ',
      tMagnet: 'แม่เหล็ก', mag_off: 'ปิด', mag_weak: 'อ่อน (ดูดเมื่อใกล้)', mag_strong: 'แรง (ดูดทุกครั้ง)',
      tLock: 'ล็อกกราฟ / โหมดวาด', tUndo: 'ย้อนกลับ', tRedo: 'ทำซ้ำ', tDelete: 'ลบที่เลือก', tLatest: 'ไปแท่งล่าสุด', allTools: 'เครื่องมือทั้งหมด',
      hPlace: 'แตะบนกราฟเพื่อวาง {n}', hNext: 'จุดถัดไป: {l} · {i}/{n}', hPt2: 'แตะหรือลากไปจุดที่ 2', hPt3: 'แตะจุดที่ 3', hMainPane: 'วางจุดในกราฟราคา (ส่วนบน) — ในช่องอินดิเคเตอร์วางจุดไม่ได้',
      hPath: 'แตะจุดถัดไป ({i} จุดแล้ว)', done: 'เสร็จ', cancel: 'ยกเลิก', close: 'ปิด', degree: 'ดีกรี',
      tplH: 'แม่แบบตามไทม์เฟรม', tplAll: 'ทุกไทม์เฟรม', tplNote: 'แม่แบบ = ดีกรี + สี + แสดงตั้งแต่ 1m ถึงไทม์เฟรมนั้น (ไทม์เฟรมที่สูงกว่าจะซ่อนอัตโนมัติ)',
      tplPicked: 'แม่แบบ {tf} · ดีกรี {d}',
      lockChip: 'ล็อกกราฟอยู่ · แตะเพื่อปลด',
      target: 'เป้า', stop: 'ตัดขาดทุน', entry: 'เข้า', barsW: 'แท่ง', textDefault: 'ข้อความ', textPh: 'พิมพ์ป้ายกำกับ',
      treeEmpty: 'ยังไม่มีเส้นบนกราฟนี้ เลือกเครื่องมือวาด แล้วแตะบนกราฟ',
      hideAll: 'ซ่อนทั้งหมด', showAll: 'แสดงทั้งหมด', clearAll: 'ลบทั้งหมด', clearSure: 'แตะอีกครั้งเพื่อลบ', hiddenTf: 'ซ่อนในไทม์เฟรมนี้',
      autoColor: 'สีตามระดับ', customColor: 'เลือกสีเอง', priceColor: 'สีตัวเลขราคา',
      pbColor: 'สี', pbWidth: 'ความหนาเส้น', pbSize: 'ขนาดตัวอักษร', pbDash: 'รูปแบบเส้น', pbText: 'ป้ายกำกับ', pbLevels: 'ระดับ Fibonacci',
      pbExt: 'ต่อเส้นไปทางขวา', pbArrow: 'หัวลูกศร', pbGuide: 'แนวทางคลื่น', pbVis: 'แสดงในไทม์เฟรม', pbLock: 'ล็อกเส้น', pbClone: 'ทำสำเนา', pbHide: 'ซ่อน', pbDel: 'ลบ',
      presets: 'ชุดสำเร็จรูป', levelsH: 'ระดับ (ติ๊กเพื่อแสดง แก้ตัวเลขได้)', addLevel: 'เพิ่มระดับ', options: 'ตัวเลือก',
      foPrice: 'แสดงราคา', foPct: 'แสดงเป็น %', foExt: 'ต่อเส้นไปขวาสุด', foFill: 'ระบายพื้น', foRev: 'กลับด้าน',
      fpBasic: 'พื้นฐาน 0·50·61.8·100', fpFull: 'ครบทุกระดับ', fpW2: 'Wave 2 Retest', fpW4: 'Wave 4 Retest', fpGolden: 'Golden Zone',
      fpFlatB: 'Wave B of Flat', fpW5t: 'Target W5 (1=EW4 · 0=SW1)', fpExtBasic: 'ส่วนขยายพื้นฐาน', fpTpC: 'TP Wave C of ZigZag', fpW3t: 'เป้าคลื่น 3', fpW5e: 'เป้าคลื่น 5',
      visFrom: 'แสดงตั้งแต่', visTo: 'ถึง', visNote: 'ตอนนี้ดูกราฟ {tf} · เส้นจะซ่อนเองในไทม์เฟรมที่อยู่นอกช่วง',
      gMore: 'วางจุดเพิ่มเพื่อดูการวัดผล', gPin: 'ปักแนวทางไว้บนกราฟ', ewGuideAll: 'แสดงแนวทางเมื่อแตะเลือกคลื่น',
      gNote: 'แนวทางทั่วไปตามหลัก Elliott Wave (สัดส่วน Fibonacci ที่พบบ่อย) ใช้ประกอบการตัดสินใจ ไม่ใช่คำแนะนำการลงทุน',
      ewImp: 'คลื่นขับ (Impulse)', ewAbc: 'คลื่นปรับ A-B-C', ewTri: 'สามเหลี่ยม (Triangle)', ewWxy: 'Double Combo W-X-Y', ewWxyxz: 'Triple Combo W-X-Y-X-Z',
      gW2: 'คลื่น 2 ย่อตัว {p} ของคลื่น 1 (มัก 50–61.8%)', gW2rule: 'กฎ: คลื่น 2 ต้องไม่หลุดจุดเริ่มคลื่น 1',
      gW3: 'คลื่น 3 = {x} เท่าของคลื่น 1 (มัก 1.618)', gW3rule: 'กฎ: คลื่น 3 ต้องไม่ใช่คลื่นที่สั้นที่สุด',
      gW4: 'คลื่น 4 ย่อตัว {p} ของคลื่น 3 (มัก 23.6–38.2%)', gW4rule: 'กฎ: คลื่น 4 ต้องไม่ทับพื้นที่คลื่น 1 (ยกเว้น Diagonal)',
      gW5: 'คลื่น 5 = {x} เท่าของคลื่น 1 · {y} เท่าของช่วง 0→3', gAlt: 'การสลับรูปแบบ (Alternation): คลื่น 2 {a} · คลื่น 4 {b}',
      deep: 'ย่อลึก', shallow: 'ย่อตื้น',
      gB: 'B ย่อตัว {p} ของ A', gZz: 'น่าจะเป็น Zigzag (5-3-5): B มัก 38.2–78.6% · C มักเท่ากับ A',
      gFlatNear: 'ใกล้ Flat: Regular Flat ต้องการให้ B ย่อ 90% ขึ้นไปของ A',
      gFlat: 'Regular Flat (3-3-5): B ราว 90–105% ของ A · C มักจบใกล้หรือเลยปลาย A เล็กน้อย',
      gExp: 'Expanded Flat: B เกิน 100% ของ A · C มัก 123.6–161.8% ของ A',
      gTooFar: 'B เกิน 138.2% ของ A · ระวัง อาจนับผิดหรือเป็นแนวโน้มใหม่',
      gZzRule: 'กฎ Zigzag: B ต้องไม่เกินจุดเริ่มของ A', gC: 'C = {x} เท่าของ A',
      gCbeyond: 'C ทำจุดใหม่เลยปลาย A แล้ว', gCshort: 'C ยังไม่เลยปลาย A (อาจ Truncated หรือ Running Flat)',
      gTriLeg: '{a}/{b} = {x} (สามเหลี่ยมหดตัวมัก 0.618–0.786)', gTriRule: 'สามเหลี่ยมหดตัว: แต่ละคลื่นสั้นกว่าคลื่นก่อนหน้า',
      gX: 'X ย่อตัว {p} ของ W', gY: 'Y = {x} เท่าของ W (มักเท่ากัน 1.0)', gX2: 'X ที่สองย่อตัว {p} ของ Y', gZ: 'Z = {x} เท่าของ W',
      zW2: 'โซนย่อคลื่น 2 · 50–61.8%', zInvalid: 'หมดสภาพ', zW3: 'เป้าคลื่น 3 · {r}×W1', zW4: 'โซนคลื่น 4 · 23.6–38.2%', zOverlap: 'ห้ามทับคลื่น 1',
      zW5: 'เป้าคลื่น 5 · {r}', zCorr: 'โซนปรับฐานหลังจบ 5 · 38.2–61.8%', zPrev4: 'ปลายคลื่น 4 ก่อนหน้า',
      zB: 'โซน B (Zigzag) · 50–61.8%', zBflat: 'B ของ Flat · 90–100%', zBexp: 'B ของ Expanded · 123.6–138.2%', zC: 'เป้า C · {r}×A',
      zTriNext: 'โซนคลื่นถัดไป · 61.8–78.6%', zThrust: 'เป้าแรงพุ่งหลังสามเหลี่ยม', zY: 'เป้า Y · {r}×W', zZ: 'เป้า Z · {r}',
      iVol: 'วอลุ่ม (Volume)', iVolD: 'ปริมาณซื้อขายของแต่ละแท่ง',
      iAo: 'Awesome Oscillator (AO)', iAoD: 'โมเมนตัม: ค่าเฉลี่ย 5 − 34 แท่งของจุดกึ่งกลางราคา',
      iEwo: 'Elliott Wave Oscillator (EWO)', iEwoD: 'ค่าเฉลี่ย 5 − 35 แท่ง · ช่วยหาคลื่น 3 (ยอดสูงสุด) และคลื่น 5 (ไดเวอร์เจนซ์)',
      iRsi: 'RSI', iRsiD: 'แรงซื้อ-ขาย 0–100 · เหนือ 70 ซื้อมาก · ต่ำกว่า 30 ขายมาก',
      iMacd: 'MACD', iMacdD: 'ส่วนต่าง EMA เร็ว − ช้า กับเส้นสัญญาณ',
      iStoch: 'Stochastic', iStochD: 'ตำแหน่งราคาปิดในกรอบสูง-ต่ำ · 80/20',
      iSrsi: 'Stochastic RSI', iSrsiD: 'Stochastic ที่คำนวณจาก RSI · ไวกว่า RSI',
      iCci: 'CCI', iCciD: 'ระยะห่างจากค่าเฉลี่ย · ±100', iWillr: 'Williams %R', iWillrD: '0 ถึง −100 · −20/−80',
      iAdx: 'ADX / DMI', iAdxD: 'ความแรงของแนวโน้ม · เหนือ 25 แนวโน้มชัด',
      iSma1: 'SMA เส้นค่าเฉลี่ย 1', iSma2: 'SMA เส้นค่าเฉลี่ย 2', iSmaD: 'ค่าเฉลี่ยราคาปิดย้อนหลังตามจำนวนแท่ง',
      iEma: 'EMA 1', iEma2: 'EMA 2', iEmaD: 'ค่าเฉลี่ยที่ให้น้ำหนักราคาล่าสุดมากกว่า',
      iBb: 'Bollinger Bands', iBbD: 'กรอบความผันผวน: ค่าเฉลี่ย ± k เท่าของส่วนเบี่ยงเบน',
      iIchi: 'Ichimoku', iIchiD: 'Tenkan · Kijun · Senkou A/B (ล่วงหน้า) · Chikou',
      iPsar: 'Parabolic SAR', iPsarD: 'จุดหยุดตามแนวโน้ม', iVwap: 'VWAP', iVwapD: 'ราคาเฉลี่ยถ่วงปริมาณรายวัน',
      iDonch: 'Donchian Channel', iDonchD: 'กรอบสูงสุด-ต่ำสุดย้อนหลัง', iKelt: 'Keltner Channel', iKeltD: 'EMA ± ATR',
      iAtr: 'ATR', iAtrD: 'ความผันผวนเฉลี่ยต่อแท่ง', iObv: 'OBV', iObvD: 'ปริมาณสะสมตามทิศทางราคา',
      igMain: 'หลัก', igTrend: 'แนวโน้ม · บนกราฟราคา', igOsc: 'ออสซิลเลเตอร์', igVol: 'ความผันผวน · ปริมาณ',
      setType: 'รูปแบบกราฟ', setTheme: 'ธีม', setBg: 'พื้นหลัง', setGrid: 'เส้นตาราง', setCandles: 'สีแท่งราคา', setScale: 'สเกลราคา',
      ctBars: 'บาร์', ctCandles: 'แท่งเทียน', ctHollow: 'แท่งเทียนกลวง', ctHa: 'Heikin Ashi', ctLine: 'เส้น', ctStep: 'ขั้นบันได', ctArea: 'พื้นที่', ctBase: 'เส้นฐาน',
      lkBlack: 'SPACEZ Black', lkNavy: 'Navy', lkTv: 'TV Dark', lkMidnight: 'Midnight',
      bgSolid: 'สีเดียว', bgGrad: 'ไล่สี', bgColor: 'สีพื้น', bgTop: 'สีบน', bgBottom: 'สีล่าง', textColor: 'สีตัวหนังสือ',
      gridV: 'เส้นแนวตั้ง', gridH: 'เส้นแนวนอน', gridA: 'ความเข้มเส้นตาราง', upColor: 'ขึ้น', dnColor: 'ลง',
      scNormal: 'ปกติ', scAuto: 'สเกลอัตโนมัติ (A)', wmark: 'ลายน้ำชื่อสินทรัพย์', lookReset: 'คืนค่าเริ่มต้น (SPACEZ Black)',
      tfL: 'ไทม์เฟรม', tfEodNote: 'ตลาดนี้มีเฉพาะราคาปิดรายวัน · รายนาทีต้องต่อ Worker (ดู README)',
      prevClose: 'ปิดก่อนหน้า', dataDate: 'วันที่ราคา', h24: 'สูงสุด 24 ชม.', l24: 'ต่ำสุด 24 ชม.', drwL: 'เส้นวาด',
      openChart: 'เปิดกราฟ', switchMkt: 'เปลี่ยนสินทรัพย์',
      gFile: 'ไฟล์เลย์เอาต์', gView: 'การแสดงผล', gApp: 'แอป', gData: 'ข้อมูล',
      mExport: 'ส่งออกเลย์เอาต์ (.spz)', mExportD: 'บันทึกแท็บ สินทรัพย์ ไทม์เฟรม อินดิเคเตอร์ ธีม และเส้นทั้งหมดเป็นไฟล์',
      mImport: 'นำเข้าเลย์เอาต์ (.spz)', mImportD: 'เปิดไฟล์ .spz แล้วเส้นและป้ายนับคลื่นทั้งหมดกลับมาทันที',
      mLang: 'ภาษา', mLangD: 'ไทย / English', mLook: 'หน้าตากราฟ', mLookD: 'รูปแบบกราฟ ธีม พื้นหลัง เส้นตาราง สีแท่ง',
      mInstall: 'ติดตั้งเป็นแอป', mInstallD: 'เปิดแบบเต็มจอจากไอคอนบนหน้าจอโฮม',
      mInstalled: 'ติดตั้งเป็นแอปแล้ว', mInstalledD: 'กำลังเปิดแบบแอปเต็มจออยู่',
      mUpdate: 'ตรวจหาเวอร์ชันใหม่', mUpdateD: 'เวอร์ชันนี้ {v} · แอปอัปเดตเองเมื่อมีโค้ดใหม่',
      mData: 'แหล่งข้อมูลราคา',
      mDataD: 'ทองคำ: สดจาก Binance PAXG ปรับเป็นราคาสปอต · คริปโต: สดจาก Binance · น้ำมัน ดัชนี บาท DXY: ราคาปิดจริงรายวันจาก SPACEZ TERMINAL',
      mDataDW: 'ทองคำและคริปโต: สด · น้ำมัน ดัชนี บาท DXY: จาก Worker ที่ต่อไว้',
      mClear: 'ล้างข้อมูลในเครื่อง', mClearD: 'ลบเส้นที่วาดและการตั้งค่าทั้งหมดในเครื่องนี้', mClearSure: 'แตะอีกครั้งเพื่อล้างทั้งหมด',
      iosSteps: ['เปิดหน้านี้ใน Safari แล้วแตะปุ่มแชร์ (สี่เหลี่ยมมีลูกศรขึ้น)', 'เลือก “เพิ่มไปยังหน้าจอโฮม”', 'แตะ “เพิ่ม” แล้วเปิดจากไอคอน SPACEZ Chart'],
      otherSteps: ['Chrome / Edge บนคอม: กดไอคอนติดตั้งในช่องที่อยู่เว็บ หรือเมนู ⋮ → ติดตั้งแอป', 'Android: เมนู ⋮ → ติดตั้งแอป / เพิ่มลงในหน้าจอหลัก'],
      savedEmpty: 'ยังไม่มีเส้นที่วาดไว้ ลองเปิดกราฟแล้ววาดเส้นแรกได้เลย ทุกเส้นบันทึกอัตโนมัติ',
      savedItem: '{n} เส้น · แก้ล่าสุด {d}',
      tips: [
        'แตะ ƒx บนแถบด้านบนเพื่อเปิดอินดิเคเตอร์ เช่น AO, EWO, RSI, MACD',
        'แม่เหล็กมี 3 ระดับ: อ่อน · แรง · ปิด จุดที่ดูดจะโชว์ราคา H / L / O / C ให้เห็น',
        'กดล็อกกราฟ เพื่อลากเส้นหรือปรับจุด Fibonacci ได้แม่นโดยกราฟไม่เลื่อนตามนิ้ว',
        'วาดเส้นแนวนอนพร้อมป้าย เช่น Critical Level เมื่อราคาแตะ แคปซูลด้านบนจะเด้งเตือน',
        'แตะคลื่น Elliott ที่วาดไว้ แล้วกดรูปเข็มทิศ จะเห็นสัดส่วน กฎ และโซนเป้าหมายบนกราฟ',
        'กด + บนแถบแท็บเพื่อเปิดหลายสินทรัพย์พร้อมกัน และปัดแคปซูลด้านบนเพื่อสลับสินทรัพย์',
        'ติดตั้งเป็นแอป: Safari → แชร์ → เพิ่มไปยังหน้าจอโฮม'
      ],
      homeNote: 'ข้อมูลเพื่อการศึกษาเท่านั้น ไม่ใช่คำแนะนำการลงทุน · ทองคำและคริปโตเป็นราคาสด · สินทรัพย์ที่ติดป้าย EOD เป็นราคาปิดจริงรายวัน · เวอร์ชัน {v}',
      about: 'SPACEZ TERMINAL Chart เวอร์ชัน {v} · กราฟโดย TradingView Lightweight Charts™ (Apache-2.0) · ข้อมูลเพื่อการศึกษา ไม่ใช่คำแนะนำการลงทุน'
    },
    en: {
      qChart: 'Live chart', qWave: 'Count waves', qFile: '.spz files',
      savedH: 'Saved layouts', tipsH: 'Tips',
      watchH: 'Watchlist', watchHint: 'Tap the star in search to add or remove',
      watchEmpty: 'Nothing here yet. Tap search (top right) and tap the star on a market to watch it',
      menuH: 'Menu', tWatch: 'Watch', tHome: 'Explore', tChart: 'Chart', tMenu: 'Menu',
      searchH: 'Find a market', newTab: 'Open a market in a new tab', searchPh: 'Type a name, e.g. gold, BTC, SET', searchNone: 'Nothing found',
      indH: 'Indicators', indPh: 'Search indicators', setH: 'Chart settings', stLook: 'Appearance', stTree: 'Object tree',
      cAll: 'All', cCrypto: 'Crypto', cMetal: 'Gold · Oil', cIndex: 'Indices', cFx: 'Currencies',
      grpCrypto: 'Crypto (live from Binance)', grpMetal: 'Gold · Oil', grpIndex: 'Stock indices', grpFx: 'Currencies',
      loading: 'Loading...', libFail: 'The chart library could not load · connect and reopen',
      srcEodShort: 'daily close',
      islLive: 'Live prices from Binance', islGold: 'Live gold (PAXG lined up with spot)',
      islEod: 'Real daily closing prices', islEodOnly: 'This market has daily closes only, showing 1D',
      islSim: 'Simulated prices (no source reachable)', islApi: 'Real prices from the Worker',
      islBnDown: 'Binance unreachable · using backup data', islBnBack: 'Binance live prices are back',
      islOffline: 'Offline · using saved data', islOnline: 'Back online',
      islSaved: 'Saved', islExported: '.spz file exported', islImported: 'Layout imported · {n} drawings',
      islBadFile: 'This is not a .spz layout file', islUpdate: 'New version · tap to update', islUpdated: 'Updated to version {v}',
      islHit: 'Price touched {p}', islLocked: 'Chart locked · precise drawing', islUnlocked: 'Chart unlocked',
      islAutoOn: 'Auto price scale (A)', islAutoOff: 'Auto off · move the chart up and down freely',
      islLogOn: 'Logarithmic scale (L)', islLogOff: 'Normal scale',
      islDeleted: 'Deleted', islUndo: 'Undone', islRedo: 'Redone', islNothing: 'Nothing to undo', islNothingRedo: 'Nothing to redo',
      islPickFirst: 'Tap a drawing first', islCloned: 'Copied', islHidden: 'Hidden', islShown: 'All shown',
      islDrLocked: 'Drawing locked (cannot move)', islDrUnlocked: 'Drawing unlocked',
      islWave: 'Place 6 points: start → 1 → 2 → 3 → 4 → 5', islAbc: 'Place 4 points: start → A → B → C',
      islTri: 'Place 6 points: start → A → B → C → D → E', islWxy: 'Place 4 points: start → W → X → Y', islWxyxz: 'Place 6 points: start → W → X → Y → X → Z',
      islPath: 'Tap point by point · tap the last point again or press “Done” to finish',
      islDone: '{n} placed', islCleared: 'All drawings on {s} deleted',
      islLatest: 'You are on the latest version', islChecking: 'Checking for a new version…', islInstalled: 'App installed',
      islSwipe: 'Swipe the pill left / right to switch markets',
      tCursor: 'Cursor', tTrend: 'Trend line', tRay: 'Ray', tXline: 'Extended line', tAngle: 'Trend angle',
      tHline: 'Horizontal line', tHray: 'Horizontal ray', tVline: 'Vertical line', tCross: 'Cross line',
      tChannel: 'Parallel channel', tFlat: 'Flat top/bottom', tPitch: 'Pitchfork', tSchiff: 'Schiff pitchfork', tMschiff: 'Modified Schiff',
      tFib: 'Fib retracement', tFibExt: 'Trend-based Fib extension', tFibTime: 'Fib time zone',
      tEw5: 'Impulse wave (1-2-3-4-5)', tEwAbc: 'Correction wave (A-B-C)', tEwTri: 'Triangle wave (A-B-C-D-E)', tEwWxy: 'Double combo (W-X-Y)', tEwWxyxz: 'Triple combo (W-X-Y-X-Z)',
      tRect: 'Zone box', tEllipse: 'Ellipse', tPath: 'Projection path', tArrow: 'Arrow',
      tText: 'Text', tPlabel: 'Price label', tMarkUp: 'Arrow mark up', tMarkDn: 'Arrow mark down',
      tLong: 'Long position', tShort: 'Short position', tMeasure: 'Date & price range',
      catElliott: 'Elliott Wave', catLines: 'Lines', catChannels: 'Channels · pitchforks', catFib: 'Fibonacci', catShapes: 'Shapes · zones', catText: 'Text · labels', catMeasure: 'Measure · positions',
      tMagnet: 'Magnet', mag_off: 'off', mag_weak: 'weak (snaps when close)', mag_strong: 'strong (always snaps)',
      tLock: 'Lock chart / drawing mode', tUndo: 'Undo', tRedo: 'Redo', tDelete: 'Delete selected', tLatest: 'Go to latest bar', allTools: 'All tools',
      hPlace: 'Tap the chart to place: {n}', hNext: 'Next point: {l} · {i}/{n}', hPt2: 'Tap or drag to point 2', hPt3: 'Tap point 3', hMainPane: 'Place points in the price chart (top part) — not in an indicator pane',
      hPath: 'Tap the next point ({i} placed)', done: 'Done', cancel: 'Cancel', close: 'Close', degree: 'Degree',
      tplH: 'Timeframe templates', tplAll: 'All timeframes', tplNote: 'Template = degree + colour + shown from 1m up to that timeframe (higher timeframes hide it)',
      tplPicked: 'Template {tf} · degree {d}',
      lockChip: 'Chart locked · tap to unlock',
      target: 'Target', stop: 'Stop', entry: 'Entry', barsW: 'bars', textDefault: 'Text', textPh: 'Type a label',
      treeEmpty: 'No drawings on this chart yet. Pick a drawing tool and tap the chart',
      hideAll: 'Hide all', showAll: 'Show all', clearAll: 'Delete all', clearSure: 'Tap again to delete', hiddenTf: 'hidden on this timeframe',
      autoColor: 'Colour by level', customColor: 'Pick any colour', priceColor: 'Price text colour',
      pbColor: 'Colour', pbWidth: 'Line width', pbSize: 'Text size', pbDash: 'Line style', pbText: 'Label', pbLevels: 'Fibonacci levels',
      pbExt: 'Extend right', pbArrow: 'Arrow head', pbGuide: 'Wave guidance', pbVis: 'Show on timeframes', pbLock: 'Lock drawing', pbClone: 'Copy', pbHide: 'Hide', pbDel: 'Delete',
      presets: 'Presets', levelsH: 'Levels (tick to show, edit the numbers)', addLevel: 'Add level', options: 'Options',
      foPrice: 'Show prices', foPct: 'Show as %', foExt: 'Extend to the right edge', foFill: 'Fill', foRev: 'Reverse',
      fpBasic: 'Basic 0·50·61.8·100', fpFull: 'All levels', fpW2: 'Wave 2 Retest', fpW4: 'Wave 4 Retest', fpGolden: 'Golden Zone',
      fpFlatB: 'Wave B of Flat', fpW5t: 'Target W5 (1=EW4 · 0=SW1)', fpExtBasic: 'Basic extension', fpTpC: 'TP Wave C of ZigZag', fpW3t: 'Wave 3 target', fpW5e: 'Wave 5 target',
      visFrom: 'Show from', visTo: 'to', visNote: 'You are on {tf} · the drawing hides itself outside the range',
      gMore: 'Place more points to see the measurements', gPin: 'Pin the guidance on the chart', ewGuideAll: 'Show guidance when a wave is selected',
      gNote: 'General Elliott Wave guidelines (common Fibonacci relationships). Use them to support your own decisions — not investment advice.',
      ewImp: 'Impulse wave', ewAbc: 'A-B-C correction', ewTri: 'Triangle', ewWxy: 'Double combo W-X-Y', ewWxyxz: 'Triple combo W-X-Y-X-Z',
      gW2: 'Wave 2 retraced {p} of wave 1 (often 50–61.8%)', gW2rule: 'Rule: wave 2 never moves beyond the start of wave 1',
      gW3: 'Wave 3 = {x} × wave 1 (often 1.618)', gW3rule: 'Rule: wave 3 is never the shortest',
      gW4: 'Wave 4 retraced {p} of wave 3 (often 23.6–38.2%)', gW4rule: 'Rule: wave 4 does not enter wave 1 territory (diagonals excepted)',
      gW5: 'Wave 5 = {x} × wave 1 · {y} × the 0→3 move', gAlt: 'Alternation: wave 2 {a} · wave 4 {b}',
      deep: 'deep', shallow: 'shallow',
      gB: 'B retraced {p} of A', gZz: 'Looks like a zigzag (5-3-5): B usually 38.2–78.6% · C often equals A',
      gFlatNear: 'Close to a flat: a regular flat needs B at 90% of A or more',
      gFlat: 'Regular flat (3-3-5): B about 90–105% of A · C usually ends near or slightly beyond the end of A',
      gExp: 'Expanded flat: B beyond 100% of A · C usually 123.6–161.8% of A',
      gTooFar: 'B is beyond 138.2% of A · careful: the count may be wrong or a new trend may have started',
      gZzRule: 'Zigzag rule: B never moves beyond the start of A', gC: 'C = {x} × A',
      gCbeyond: 'C has moved beyond the end of A', gCshort: 'C has not passed the end of A (truncation or running flat?)',
      gTriLeg: '{a}/{b} = {x} (contracting triangles often 0.618–0.786)', gTriRule: 'Contracting triangle: each wave is shorter than the one before',
      gX: 'X retraced {p} of W', gY: 'Y = {x} × W (often equal, 1.0)', gX2: 'Second X retraced {p} of Y', gZ: 'Z = {x} × W',
      zW2: 'Wave 2 zone · 50–61.8%', zInvalid: 'Invalidation', zW3: 'Wave 3 target · {r}×W1', zW4: 'Wave 4 zone · 23.6–38.2%', zOverlap: 'No overlap with wave 1',
      zW5: 'Wave 5 target · {r}', zCorr: 'Correction zone after 5 · 38.2–61.8%', zPrev4: 'Previous wave 4',
      zB: 'B zone (zigzag) · 50–61.8%', zBflat: 'Flat B · 90–100%', zBexp: 'Expanded B · 123.6–138.2%', zC: 'C target · {r}×A',
      zTriNext: 'Next leg zone · 61.8–78.6%', zThrust: 'Post-triangle thrust target', zY: 'Y target · {r}×W', zZ: 'Z target · {r}',
      iVol: 'Volume', iVolD: 'Traded volume of each bar',
      iAo: 'Awesome Oscillator (AO)', iAoD: 'Momentum: 5 − 34 bar average of the bar midpoint',
      iEwo: 'Elliott Wave Oscillator (EWO)', iEwoD: '5 − 35 bar averages · helps spot wave 3 (peak) and wave 5 (divergence)',
      iRsi: 'RSI', iRsiD: 'Buying vs selling strength 0–100 · above 70 strong · below 30 weak',
      iMacd: 'MACD', iMacdD: 'Fast EMA − slow EMA with a signal line',
      iStoch: 'Stochastic', iStochD: 'Where the close sits in the high-low range · 80/20',
      iSrsi: 'Stochastic RSI', iSrsiD: 'Stochastic of RSI · faster than RSI',
      iCci: 'CCI', iCciD: 'Distance from the average · ±100', iWillr: 'Williams %R', iWillrD: '0 to −100 · −20/−80',
      iAdx: 'ADX / DMI', iAdxD: 'Trend strength · above 25 = clear trend',
      iSma1: 'SMA moving average 1', iSma2: 'SMA moving average 2', iSmaD: 'Average close over the last N bars',
      iEma: 'EMA 1', iEma2: 'EMA 2', iEmaD: 'Average that weights recent prices more',
      iBb: 'Bollinger Bands', iBbD: 'Volatility band: average ± k standard deviations',
      iIchi: 'Ichimoku', iIchiD: 'Tenkan · Kijun · Senkou A/B (ahead) · Chikou',
      iPsar: 'Parabolic SAR', iPsarD: 'Trailing stop points', iVwap: 'VWAP', iVwapD: 'Daily volume-weighted average price',
      iDonch: 'Donchian channel', iDonchD: 'Highest high / lowest low band', iKelt: 'Keltner channel', iKeltD: 'EMA ± ATR',
      iAtr: 'ATR', iAtrD: 'Average range per bar', iObv: 'OBV', iObvD: 'Volume added up by price direction',
      igMain: 'Main', igTrend: 'Trend · on the price', igOsc: 'Oscillators', igVol: 'Volatility · volume',
      setType: 'Chart type', setTheme: 'Theme', setBg: 'Background', setGrid: 'Grid lines', setCandles: 'Bar colours', setScale: 'Price scale',
      ctBars: 'Bars', ctCandles: 'Candles', ctHollow: 'Hollow candles', ctHa: 'Heikin Ashi', ctLine: 'Line', ctStep: 'Step line', ctArea: 'Area', ctBase: 'Baseline',
      lkBlack: 'SPACEZ Black', lkNavy: 'Navy', lkTv: 'TV Dark', lkMidnight: 'Midnight',
      bgSolid: 'Solid', bgGrad: 'Gradient', bgColor: 'Colour', bgTop: 'Top', bgBottom: 'Bottom', textColor: 'Text colour',
      gridV: 'Vertical lines', gridH: 'Horizontal lines', gridA: 'Grid strength', upColor: 'Up', dnColor: 'Down',
      scNormal: 'Normal', scAuto: 'Auto scale (A)', wmark: 'Market name watermark', lookReset: 'Reset to SPACEZ Black',
      tfL: 'Timeframe', tfEodNote: 'This market has daily closes only · minute data needs the Worker (see README)',
      prevClose: 'Previous close', dataDate: 'Price date', h24: '24h high', l24: '24h low', drwL: 'Drawings',
      openChart: 'Open chart', switchMkt: 'Switch market',
      gFile: 'Layout files', gView: 'Display', gApp: 'App', gData: 'Data',
      mExport: 'Export layout (.spz)', mExportD: 'Save tabs, markets, timeframe, indicators, theme and every drawing to a file',
      mImport: 'Import layout (.spz)', mImportD: 'Open a .spz file and all drawings and wave labels come back at once',
      mLang: 'Language', mLangD: 'ไทย / English', mLook: 'Chart appearance', mLookD: 'Chart type, theme, background, grid, bar colours',
      mInstall: 'Install as an app', mInstallD: 'Opens full screen from a home-screen icon',
      mInstalled: 'Installed as an app', mInstalledD: 'Running full screen as an app',
      mUpdate: 'Check for updates', mUpdateD: 'This is version {v} · the app updates itself when new code is uploaded',
      mData: 'Price sources',
      mDataD: 'Gold: live Binance PAXG lined up with spot · crypto: live Binance · oil, indices, baht, DXY: real daily closes from SPACEZ TERMINAL',
      mDataDW: 'Gold and crypto: live · oil, indices, baht, DXY: from your Worker',
      mClear: 'Clear data on this device', mClearD: 'Deletes every drawing and setting stored here', mClearSure: 'Tap again to clear everything',
      iosSteps: ['Open this page in Safari and tap Share (square with an up arrow)', 'Choose “Add to Home Screen”', 'Tap “Add”, then open SPACEZ Chart from the icon'],
      otherSteps: ['Chrome / Edge on a computer: click the install icon in the address bar, or menu ⋮ → Install app', 'Android: menu ⋮ → Install app / Add to Home screen'],
      savedEmpty: 'No drawings yet. Open a chart and draw your first line — everything saves automatically',
      savedItem: '{n} drawings · edited {d}',
      tips: [
        'Tap ƒx in the top bar for indicators such as AO, EWO, RSI and MACD',
        'The magnet has 3 levels: weak · strong · off. The snapped point shows its H / L / O / C price',
        'Lock the chart to drag lines or Fibonacci points precisely without the chart moving',
        'Draw a horizontal line with a label such as Critical Level; the pill at the top pops up when price touches it',
        'Tap an Elliott count, then the compass button, to see ratios, rules and target zones on the chart',
        'Press + on the tab strip to open several markets, and swipe the pill at the top to switch markets',
        'Install as an app: Safari → Share → Add to Home Screen'
      ],
      homeNote: 'For education only, not investment advice · gold and crypto are live · markets tagged EOD show real daily closes · version {v}',
      about: 'SPACEZ TERMINAL Chart version {v} · Charts by TradingView Lightweight Charts™ (Apache-2.0) · For education, not investment advice'
    }
  };
  function lang() { return ST && ST.lang === 'en' ? 'en' : 'th'; }
  function t(k, vars) {
    const L = I18N[lang()];
    let s = (k in L) ? L[k] : (k in I18N.th ? I18N.th[k] : k);
    if (vars && typeof s === 'string') {
      Object.keys(vars).forEach(v => { s = s.split('{' + v + '}').join(vars[v]); });
    }
    return s;
  }
  function tn(obj) { return obj ? (obj[lang()] || obj.en || '') : ''; }

  /* ===================================================================
     2. MARKETS, TIMEFRAMES, INDICATORS, DRAWING TOOLS, ELLIOTT DEGREES, PRESETS
     =================================================================== */
  // src: binance = live crypto · paxg = gold from Binance PAXG adjusted to spot · eod = real daily closes (TERMINAL data)
  // seed / vol / vb are only used by the simulator, which is the last fallback when a source cannot be reached.
  const SYMBOLS = [
    { id: 'XAUUSD', oa: 'XAU_USD', nm: { en: 'Gold', th: 'ทองคำ' }, full: { en: 'Gold spot / US dollar', th: 'ทองคำสปอต / ดอลลาร์' }, cat: 'metal', src: 'paxg', bn: 'PAXGUSDT', px: 'gold', yh: 'GC=F', ic: 'Au', col: '#f5b942', ring: ['#f5b942', '#fff1b8', '#b8860b'], dp: 2, ccy: 'USD', seed: 3650, vol: 0.16, vb: 9000 },
    { id: 'BTCUSDT', nm: { en: 'Bitcoin', th: 'บิตคอยน์' }, full: { en: 'Bitcoin / TetherUS', th: 'บิตคอยน์ / USDT' }, cat: 'crypto', src: 'binance', bn: 'BTCUSDT', ic: '₿', col: '#f7931a', ring: ['#f7931a', '#ffd08a', '#ff5d2f'], dp: 2, ccy: 'USDT', seed: 59305, vol: 0.55, vb: 900 },
    { id: 'ETHUSDT', nm: { en: 'Ethereum', th: 'อีเธอเรียม' }, full: { en: 'Ethereum / TetherUS', th: 'อีเธอเรียม / USDT' }, cat: 'crypto', src: 'binance', bn: 'ETHUSDT', ic: 'Ξ', col: '#8a92ff', ring: ['#8a92ff', '#d4d7ff', '#5b5fe0'], dp: 2, ccy: 'USDT', seed: 1648.35, vol: 0.7, vb: 14000 },
    { id: 'SOLUSDT', nm: { en: 'Solana', th: 'โซลานา' }, full: { en: 'Solana / TetherUS', th: 'โซลานา / USDT' }, cat: 'crypto', src: 'binance', bn: 'SOLUSDT', ic: 'S', col: '#14f195', ring: ['#14f195', '#9945ff', '#00c2ff'], dp: 2, ccy: 'USDT', seed: 70.66, vol: 0.85, vb: 90000 },
    { id: 'BNBUSDT', nm: { en: 'BNB', th: 'บีเอ็นบี' }, full: { en: 'BNB / TetherUS', th: 'BNB / USDT' }, cat: 'crypto', src: 'binance', bn: 'BNBUSDT', ic: 'B', col: '#f3ba2f', dp: 2, ccy: 'USDT', seed: 551.86, vol: 0.55, vb: 9000 },
    { id: 'XRPUSDT', nm: { en: 'XRP', th: 'เอ็กซ์อาร์พี' }, full: { en: 'XRP / TetherUS', th: 'XRP / USDT' }, cat: 'crypto', src: 'binance', bn: 'XRPUSDT', ic: 'X', col: '#d5dbe5', dp: 4, ccy: 'USDT', seed: 0.9405, vol: 0.8, vb: 4000000 },
    { id: 'DOGEUSDT', nm: { en: 'Dogecoin', th: 'โดชคอยน์' }, full: { en: 'Dogecoin / TetherUS', th: 'โดชคอยน์ / USDT' }, cat: 'crypto', src: 'binance', bn: 'DOGEUSDT', ic: 'Ð', col: '#c2a633', dp: 5, ccy: 'USDT', seed: 0.05665, vol: 0.9, vb: 20000000 },
    { id: 'USOIL', oa: 'WTICO_USD', nm: { en: 'WTI Oil', th: 'น้ำมัน WTI' }, full: { en: 'WTI crude oil', th: 'น้ำมันดิบ WTI' }, cat: 'metal', src: 'eod', px: 'oil', yh: 'CL=F', ic: 'Oil', col: '#a1887f', dp: 2, ccy: 'USD', seed: 83.08, vol: 0.32, vb: 30000 },
    { id: 'SPX500', oa: 'SPX500_USD', nm: { en: 'S&P 500', th: 'S&P 500' }, full: { en: 'S&P 500 index', th: 'ดัชนี S&P 500 สหรัฐ' }, cat: 'index', src: 'eod', px: 'spx', yh: '^GSPC', ic: '500', col: '#ef5350', dp: 2, ccy: 'USD', seed: 7297.49, vol: 0.16, vb: 150000 },
    { id: 'NAS100', oa: 'NAS100_USD', nm: { en: 'Nasdaq 100', th: 'Nasdaq 100' }, full: { en: 'Nasdaq 100 index', th: 'ดัชนี Nasdaq 100 สหรัฐ' }, cat: 'index', src: 'eod', px: 'ndx', yh: '^NDX', ic: '100', col: '#42a5f5', dp: 2, ccy: 'USD', seed: 26726.39, vol: 0.21, vb: 120000 },
    { id: 'SET', nm: { en: 'SET Index', th: 'ดัชนี SET' }, full: { en: 'Stock Exchange of Thailand index', th: 'ดัชนีตลาดหลักทรัพย์ไทย' }, cat: 'index', src: 'eod', px: 'set', yh: '^SET.BK', ic: 'SET', col: '#2f7bff', dp: 2, ccy: 'THB', seed: 1440.29, vol: 0.15, vb: 60000 },
    { id: 'USDTHB', oa: 'USD_THB', nm: { en: 'USD/THB', th: 'ดอลลาร์/บาท' }, full: { en: 'US dollar / Thai baht', th: 'ดอลลาร์สหรัฐ / บาทไทย' }, cat: 'fx', src: 'eod', px: 'usdthb', yh: 'THB=X', ic: '฿', col: '#26a69a', dp: 3, ccy: 'THB', seed: 34.02, vol: 0.07, vb: 5000 },
    { id: 'DXY', nm: { en: 'Dollar index', th: 'ดัชนีดอลลาร์' }, full: { en: 'US dollar index', th: 'ดัชนีค่าเงินดอลลาร์สหรัฐ' }, cat: 'fx', src: 'eod', px: 'dxy', yh: 'DX-Y.NYB', ic: '$', col: '#90a4ae', dp: 3, ccy: '', seed: 104.01, vol: 0.07, vb: 4000 }
  ];
  const SYM = {};
  SYMBOLS.forEach(S => { SYM[S.id] = S; });
  const CATS = [
    { k: 'all', w: 'cAll' }, { k: 'metal', w: 'cMetal' }, { k: 'crypto', w: 'cCrypto' }, { k: 'index', w: 'cIndex' }, { k: 'fx', w: 'cFx' }
  ];
  const GROUP_WORD = { crypto: 'grpCrypto', metal: 'grpMetal', index: 'grpIndex', fx: 'grpFx' };

  // n = bars asked from Binance; sim = bars the simulator builds
  const TFS = [
    { id: '1m', s: 60, bn: '1m', n: 1000, sim: 1000 },
    { id: '5m', s: 300, bn: '5m', n: 1000, sim: 864 },
    { id: '15m', s: 900, bn: '15m', n: 1000, sim: 480 },
    { id: '30m', s: 1800, bn: '30m', n: 1000, sim: 480 },
    { id: '1H', s: 3600, bn: '1h', n: 1000, sim: 1200 },
    { id: '4H', s: 14400, bn: '4h', n: 1000, sim: 900 },
    { id: '1D', s: 86400, bn: '1d', n: 1000, sim: 420 },
    { id: '1W', s: 604800, bn: '1w', n: 500, sim: 60 },
    { id: '1M', s: 2629800, bn: '1M', n: 200, sim: 14 }
  ];
  const TF = {};
  TFS.forEach(x => { TF[x.id] = x; });
  const TF_IDS = TFS.map(x => x.id);

  const UP = '#22ab94', DN = '#f23645';
  const FONT = '-apple-system, BlinkMacSystemFont, "SF Pro Text", "Helvetica Neue", "Noto Sans Thai", Thonburi, "Segoe UI", Roboto, sans-serif';
  const MONO = '"IBM Plex Mono", "SF Mono", ui-monospace, Menlo, Consolas, monospace';

  /* ---------------- indicators ----------------
     grp: main (shown first) · trend (on the price) · osc (own pane) · vol
     pane: true = own pane under the chart · outs = what each output draws */
  const IND_DEF = [
    { k: 'vol', grp: 'main', w: 'iVol', d: 'iVolD', pane: false, params: [], outs: [{ t: 'hist' }] },
    { k: 'ao', grp: 'main', w: 'iAo', d: 'iAoD', pane: true, params: [{ k: 'f', min: 2, max: 50, step: 1 }, { k: 's', min: 5, max: 200, step: 1 }], outs: [{ t: 'hist' }], lines: [0] },
    { k: 'ewo', grp: 'main', w: 'iEwo', d: 'iEwoD', pane: true, params: [{ k: 'f', min: 2, max: 50, step: 1 }, { k: 's', min: 5, max: 200, step: 1 }], outs: [{ t: 'hist' }], lines: [0] },
    { k: 'rsi', grp: 'osc', w: 'iRsi', d: 'iRsiD', pane: true, params: [{ k: 'p', min: 2, max: 100, step: 1 }], outs: [{ t: 'line', c: '#b388ff' }], lines: [70, 50, 30] },
    { k: 'macd', grp: 'osc', w: 'iMacd', d: 'iMacdD', pane: true, params: [{ k: 'f', min: 2, max: 100, step: 1 }, { k: 's', min: 3, max: 200, step: 1 }, { k: 'g', min: 2, max: 100, step: 1 }], outs: [{ t: 'hist' }, { t: 'line', c: '#2f7bff' }, { t: 'line', c: '#ff9800', w: 1 }] },
    { k: 'stoch', grp: 'osc', w: 'iStoch', d: 'iStochD', pane: true, params: [{ k: 'k', min: 2, max: 100, step: 1 }, { k: 's', min: 1, max: 20, step: 1 }, { k: 'd', min: 1, max: 20, step: 1 }], outs: [{ t: 'line', c: '#2f7bff' }, { t: 'line', c: '#ff9800', w: 1 }], lines: [80, 20] },
    { k: 'srsi', grp: 'osc', w: 'iSrsi', d: 'iSrsiD', pane: true, params: [{ k: 'r', min: 2, max: 100, step: 1 }, { k: 'k', min: 2, max: 100, step: 1 }, { k: 's', min: 1, max: 20, step: 1 }, { k: 'd', min: 1, max: 20, step: 1 }], outs: [{ t: 'line', c: '#2f7bff' }, { t: 'line', c: '#ff9800', w: 1 }], lines: [80, 20] },
    { k: 'cci', grp: 'osc', w: 'iCci', d: 'iCciD', pane: true, params: [{ k: 'p', min: 2, max: 200, step: 1 }], outs: [{ t: 'line', c: '#26c6da' }], lines: [100, 0, -100] },
    { k: 'willr', grp: 'osc', w: 'iWillr', d: 'iWillrD', pane: true, params: [{ k: 'p', min: 2, max: 200, step: 1 }], outs: [{ t: 'line', c: '#7e57c2' }], lines: [-20, -50, -80] },
    { k: 'adx', grp: 'osc', w: 'iAdx', d: 'iAdxD', pane: true, params: [{ k: 'p', min: 2, max: 100, step: 1 }], outs: [{ t: 'line', c: '#f5b942' }, { t: 'line', c: '#22ab94', w: 1 }, { t: 'line', c: '#f23645', w: 1 }], lines: [25] },
    { k: 'sma1', grp: 'trend', w: 'iSma1', d: 'iSmaD', pane: false, params: [{ k: 'p', min: 2, max: 400, step: 1 }], outs: [{ t: 'line', c: '#f5b942' }] },
    { k: 'sma2', grp: 'trend', w: 'iSma2', d: 'iSmaD', pane: false, params: [{ k: 'p', min: 2, max: 400, step: 1 }], outs: [{ t: 'line', c: '#e040fb' }] },
    { k: 'ema', grp: 'trend', w: 'iEma', d: 'iEmaD', pane: false, params: [{ k: 'p', min: 2, max: 400, step: 1 }], outs: [{ t: 'line', c: '#2f7bff' }] },
    { k: 'ema2', grp: 'trend', w: 'iEma2', d: 'iEmaD', pane: false, params: [{ k: 'p', min: 2, max: 400, step: 1 }], outs: [{ t: 'line', c: '#ff7043' }] },
    { k: 'bb', grp: 'trend', w: 'iBb', d: 'iBbD', pane: false, params: [{ k: 'p', min: 2, max: 400, step: 1 }, { k: 'm', min: 0.5, max: 5, step: 0.5 }], outs: [{ t: 'line', c: '#26c6da', w: 1 }, { t: 'line', c: 'rgba(38,198,218,.55)', w: 1, dash: true }, { t: 'line', c: '#26c6da', w: 1 }] },
    { k: 'ichi', grp: 'trend', w: 'iIchi', d: 'iIchiD', pane: false, params: [{ k: 't', min: 2, max: 100, step: 1 }, { k: 'b', min: 2, max: 200, step: 1 }, { k: 's', min: 2, max: 300, step: 1 }], outs: [{ t: 'line', c: '#2962ff', w: 1 }, { t: 'line', c: '#b71c1c', w: 1 }, { t: 'line', c: '#43a047', w: 1 }, { t: 'line', c: '#e53935', w: 1 }, { t: 'line', c: '#9e9e9e', w: 1 }], full: true },
    { k: 'psar', grp: 'trend', w: 'iPsar', d: 'iPsarD', pane: false, params: [{ k: 'a', min: 0.005, max: 0.2, step: 0.005 }, { k: 'x', min: 0.05, max: 1, step: 0.05 }], outs: [{ t: 'dots', c: '#f5b942' }] },
    { k: 'vwap', grp: 'trend', w: 'iVwap', d: 'iVwapD', pane: false, params: [], outs: [{ t: 'line', c: '#ab47bc' }] },
    { k: 'donch', grp: 'trend', w: 'iDonch', d: 'iDonchD', pane: false, params: [{ k: 'p', min: 2, max: 400, step: 1 }], outs: [{ t: 'line', c: '#26a69a', w: 1 }, { t: 'line', c: 'rgba(38,166,154,.5)', w: 1, dash: true }, { t: 'line', c: '#26a69a', w: 1 }] },
    { k: 'kelt', grp: 'trend', w: 'iKelt', d: 'iKeltD', pane: false, params: [{ k: 'p', min: 2, max: 400, step: 1 }, { k: 'm', min: 0.5, max: 5, step: 0.5 }], outs: [{ t: 'line', c: '#ff9800', w: 1 }, { t: 'line', c: 'rgba(255,152,0,.5)', w: 1, dash: true }, { t: 'line', c: '#ff9800', w: 1 }] },
    { k: 'atr', grp: 'vol', w: 'iAtr', d: 'iAtrD', pane: true, params: [{ k: 'p', min: 2, max: 200, step: 1 }], outs: [{ t: 'line', c: '#ef5350' }] },
    { k: 'obv', grp: 'vol', w: 'iObv', d: 'iObvD', pane: true, params: [], outs: [{ t: 'line', c: '#26a69a' }] }
  ];
  const IND = {};
  IND_DEF.forEach(x => { IND[x.k] = x; });
  const IND_GROUPS = [{ k: 'main', w: 'igMain' }, { k: 'trend', w: 'igTrend' }, { k: 'osc', w: 'igOsc' }, { k: 'vol', w: 'igVol' }];
  const DEF_IND = {
    vol: { on: true }, ao: { on: true, f: 5, s: 34 }, ewo: { on: false, f: 5, s: 35 },
    rsi: { on: false, p: 14 }, macd: { on: false, f: 12, s: 26, g: 9 }, stoch: { on: false, k: 14, s: 3, d: 3 },
    srsi: { on: false, r: 14, k: 14, s: 3, d: 3 }, cci: { on: false, p: 20 }, willr: { on: false, p: 14 }, adx: { on: false, p: 14 },
    sma1: { on: false, p: 20 }, sma2: { on: false, p: 50 }, ema: { on: false, p: 21 }, ema2: { on: false, p: 200 },
    bb: { on: false, p: 20, m: 2 }, ichi: { on: false, t: 9, b: 26, s: 52 }, psar: { on: false, a: 0.02, x: 0.2 },
    vwap: { on: false }, donch: { on: false, p: 20 }, kelt: { on: false, p: 20, m: 2 }, atr: { on: false, p: 14 }, obv: { on: false }
  };

  /* ---------------- drawing tools ----------------
     n = points (0 = as many as you tap) · one = placed with one tap · text = can carry a label
     fib = retr / ext · ew = Elliott pattern · presets = which label list it offers */
  const TOOLS = {
    trend: { n: 2, cat: 'lines', w: 'tTrend', text: true, ext: true },
    ray: { n: 2, cat: 'lines', w: 'tRay', text: true },
    xline: { n: 2, cat: 'lines', w: 'tXline', text: true },
    angle: { n: 2, cat: 'lines', w: 'tAngle' },
    hline: { n: 1, cat: 'lines', w: 'tHline', one: true, text: true, presets: 'hl' },
    hray: { n: 1, cat: 'lines', w: 'tHray', one: true, text: true, presets: 'hl' },
    vline: { n: 1, cat: 'lines', w: 'tVline', one: true, text: true },
    cross: { n: 1, cat: 'lines', w: 'tCross', one: true },
    channel: { n: 3, cat: 'channels', w: 'tChannel', ext: true },
    flat: { n: 3, cat: 'channels', w: 'tFlat', ext: true },
    pitchfork: { n: 3, cat: 'channels', w: 'tPitch' },
    schiff: { n: 3, cat: 'channels', w: 'tSchiff' },
    mschiff: { n: 3, cat: 'channels', w: 'tMschiff' },
    fib: { n: 2, cat: 'fib', w: 'tFib', fib: 'retr' },
    fibext: { n: 3, cat: 'fib', w: 'tFibExt', fib: 'ext' },
    fibtime: { n: 2, cat: 'fib', w: 'tFibTime' },
    ew5: { n: 6, cat: 'elliott', w: 'tEw5', ew: 'imp' },
    ewabc: { n: 4, cat: 'elliott', w: 'tEwAbc', ew: 'abc' },
    ewtri: { n: 6, cat: 'elliott', w: 'tEwTri', ew: 'tri' },
    ewwxy: { n: 4, cat: 'elliott', w: 'tEwWxy', ew: 'wxy' },
    ewwxyxz: { n: 6, cat: 'elliott', w: 'tEwWxyxz', ew: 'wxyxz' },
    rect: { n: 2, cat: 'shapes', w: 'tRect', text: true, presets: 'zone', ext: true },
    ellipse: { n: 2, cat: 'shapes', w: 'tEllipse', text: true },
    path: { n: 0, cat: 'shapes', w: 'tPath' },
    arrow: { n: 2, cat: 'shapes', w: 'tArrow', text: true },
    text: { n: 1, cat: 'text', w: 'tText', one: true, text: true, presets: 'text' },
    plabel: { n: 1, cat: 'text', w: 'tPlabel', one: true, text: true },
    markup: { n: 1, cat: 'text', w: 'tMarkUp', one: true, text: true },
    markdn: { n: 1, cat: 'text', w: 'tMarkDn', one: true, text: true },
    long: { n: 3, cat: 'measure', w: 'tLong', one: true },
    short: { n: 3, cat: 'measure', w: 'tShort', one: true },
    measure: { n: 2, cat: 'measure', w: 'tMeasure' }
  };
  const TOOLCATS = [
    { k: 'elliott', w: 'catElliott', tools: ['ew5', 'ewabc', 'ewtri', 'ewwxy', 'ewwxyxz'] },
    { k: 'lines', w: 'catLines', tools: ['trend', 'ray', 'xline', 'angle', 'hline', 'hray', 'vline', 'cross'] },
    { k: 'channels', w: 'catChannels', tools: ['channel', 'flat', 'pitchfork', 'schiff', 'mschiff'] },
    { k: 'fib', w: 'catFib', tools: ['fib', 'fibext', 'fibtime'] },
    { k: 'shapes', w: 'catShapes', tools: ['rect', 'ellipse', 'path', 'arrow'] },
    { k: 'text', w: 'catText', tools: ['text', 'plabel', 'markup', 'markdn'] },
    { k: 'measure', w: 'catMeasure', tools: ['long', 'short', 'measure'] }
  ];
  const DEF_FAV = ['ew5', 'ewabc', 'ewtri', 'ewwxy', 'ewwxyxz', 'trend', 'hray', 'hline', 'fib', 'fibext', 'rect', 'path', 'text', 'long', 'short'];
  const PALETTE = ['#ffffff', '#d1d4dc', '#787b86', '#2962ff', '#2f7bff', '#26c6da', '#22ab94', '#4caf50', '#f5b942', '#ff9800', '#f23645', '#ff5d8f', '#e040fb', '#8b5cf6', '#a1887f', '#000000'];
  function defStyle(type, deg) {
    const T = TOOLS[type] || {};
    // every line starts 1 px thin (the owner's choice); thicker is one tap away in the settings bar
    if (T.ew) return { color: (DEG[deg] || DEG.int).col, width: 1, dash: 0 };
    switch (type) {
      case 'fib': case 'fibext': return { color: 'auto', width: 1, dash: 0 };
      case 'fibtime': return { color: '#26c6da', width: 1, dash: 0 };
      case 'channel': case 'flat': return { color: '#2962ff', width: 1, dash: 0 };
      case 'pitchfork': case 'schiff': case 'mschiff': return { color: '#ff9800', width: 1, dash: 0 };
      case 'vline': return { color: '#787b86', width: 1, dash: 1 };
      case 'rect': return { color: '#2962ff', width: 1, dash: 0 };
      case 'ellipse': return { color: '#ab47bc', width: 1, dash: 0 };
      case 'path': return { color: '#f23645', width: 1, dash: 2 };
      case 'arrow': return { color: '#f23645', width: 1, dash: 0 };
      case 'text': return { color: '#ffffff', width: 1, dash: 0 };
      case 'plabel': return { color: '#2f7bff', width: 1, dash: 0 };
      case 'measure': return { color: '#2962ff', width: 1, dash: 0 };
      case 'markup': return { color: '#22ab94', width: 1, dash: 0 };
      case 'markdn': return { color: '#f23645', width: 1, dash: 0 };
      case 'long': return { color: '#22ab94', width: 1, dash: 0 };
      case 'short': return { color: '#f23645', width: 1, dash: 0 };
      case 'select': return { color: '#2f7bff', width: 1, dash: 1 };
      default: return { color: '#d1d4dc', width: 1, dash: 0 };
    }
  }

  /* ---------------- Elliott Wave degrees (Frost & Prechter notation) ---------------- */
  const ROMAN = ['i', 'ii', 'iii', 'iv', 'v'];
  const DEG = {
    sup: { nm: { th: 'ซูเปอร์ไซเคิล', en: 'Supercycle' }, num: ['I', 'II', 'III', 'IV', 'V'], lower: true, paren: true, circle: false, col: '#e040fb' },
    cyc: { nm: { th: 'ไซเคิล', en: 'Cycle' }, num: ['I', 'II', 'III', 'IV', 'V'], lower: true, paren: false, circle: false, col: '#ff9800' },
    pri: { nm: { th: 'ไพรมารี', en: 'Primary' }, num: ['1', '2', '3', '4', '5'], lower: false, paren: false, circle: true, col: '#26c6da' },
    int: { nm: { th: 'อินเทอร์มีเดียต', en: 'Intermediate' }, num: ['1', '2', '3', '4', '5'], lower: false, paren: true, circle: false, col: '#2f7bff' },
    min: { nm: { th: 'ไมเนอร์', en: 'Minor' }, num: ['1', '2', '3', '4', '5'], lower: false, paren: false, circle: false, col: '#22ab94' },
    mnt: { nm: { th: 'มินิท', en: 'Minute' }, num: ROMAN, lower: true, paren: false, circle: true, col: '#f5b942' },
    mnu: { nm: { th: 'มินิวเอต', en: 'Minuette' }, num: ROMAN, lower: true, paren: true, circle: false, col: '#f23645' },
    sub: { nm: { th: 'ซับมินิวเอต', en: 'Subminuette' }, num: ROMAN, lower: true, paren: false, circle: false, col: '#ffffff' }
  };
  const DEG_ORDER = ['sup', 'cyc', 'pri', 'int', 'min', 'mnt', 'mnu', 'sub'];
  const EW_SEQ = { ew5: '12345', ewabc: 'ABC', ewtri: 'ABCDE', ewwxy: 'WXY', ewwxyxz: 'WXYXZ' };
  function ewLabels(type, degKey) {
    const dg = DEG[degKey] || DEG.int;
    return (EW_SEQ[type] || '').split('').map(ch => {
      const s = /[1-5]/.test(ch) ? dg.num[+ch - 1] : (dg.lower ? ch.toLowerCase() : ch);
      return dg.paren ? '(' + s + ')' : s;
    });
  }
  // wave templates by timeframe (like saved TradingView templates): the count shows from 1m up to that timeframe only
  const WTPL = [
    { id: '1m', deg: 'sub' }, { id: '5m', deg: 'mnu' }, { id: '15m', deg: 'mnu' }, { id: '30m', deg: 'mnt' },
    { id: '1H', deg: 'min' }, { id: '4H', deg: 'int' }, { id: '1D', deg: 'pri' }, { id: '1W', deg: 'cyc' }, { id: '1M', deg: 'sup' }
  ];

  /* ---------------- Fibonacci ---------------- */
  const FIB_ALL = [0, 0.236, 0.382, 0.5, 0.618, 0.65, 0.786, 0.886, 0.9, 1, 1.236, 1.272, 1.382, 1.414, 1.618, 2, 2.618, 3.618, 4.236];
  const FIB_COL = {
    0: '#9aa4b5', 0.236: '#f23645', 0.382: '#ff9800', 0.5: '#4caf50', 0.618: '#089981', 0.65: '#26c6da', 0.786: '#00bcd4',
    0.886: '#5c6bc0', 0.9: '#7986cb', 1: '#9aa4b5', 1.236: '#ab47bc', 1.272: '#ba68c8', 1.382: '#ec407a', 1.414: '#f06292',
    1.618: '#2962ff', 2: '#7e57c2', 2.618: '#f23645', 3.618: '#ab47bc', 4.236: '#e91e63'
  };
  // for: retr = retracement tool, ext = trend-based extension tool
  const FIB_PRESETS = [
    { id: 'basic', for: 'retr', w: 'fpBasic', on: [0, 0.5, 0.618, 1] },
    { id: 'full', for: 'retr', w: 'fpFull', on: [0, 0.236, 0.382, 0.5, 0.618, 0.786, 1, 1.618] },
    { id: 'w2', for: 'retr', w: 'fpW2', on: [0, 0.382, 0.5, 0.618, 0.786, 1] },
    { id: 'w4', for: 'retr', w: 'fpW4', on: [0, 0.236, 0.382, 0.5, 1] },
    { id: 'golden', for: 'retr', w: 'fpGolden', on: [0, 0.5, 0.618, 0.65, 1] },
    { id: 'flatb', for: 'retr', w: 'fpFlatB', on: [0, 0.9, 1, 1.236, 1.382] },
    { id: 'w5t', for: 'retr', w: 'fpW5t', on: [0, 1, 1.272, 1.618] },
    { id: 'ebasic', for: 'ext', w: 'fpExtBasic', on: [0, 0.618, 1, 1.618] },
    { id: 'tpc', for: 'ext', w: 'fpTpC', on: [0.618, 1, 1.236, 1.618] },
    { id: 'w3t', for: 'ext', w: 'fpW3t', on: [1, 1.618, 2.618] },
    { id: 'w5e', for: 'ext', w: 'fpW5e', on: [0.618, 1, 1.618] },
    { id: 'efull', for: 'ext', w: 'fpFull', on: [0, 0.382, 0.618, 1, 1.272, 1.618, 2, 2.618] }
  ];
  const FIBTIME_N = [0, 1, 2, 3, 5, 8, 13, 21, 34, 55, 89];

  /* ---------------- label presets (from the owner's TradingView templates, duplicates merged) ---------------- */
  const HL_PRESETS = [
    { t: 'Critical Level', c: '#ffffff', pc: '#f23645' }, { t: 'KEY Level', c: '#f5b942' }, { t: 'KEY SUPPORT', c: '#22ab94' },
    { t: 'Confirm Level', c: '#26c6da' }, { t: 'Confirm Level · W1→W2', c: '#26c6da' },
    { t: 'Bullish Level', c: '#22ab94' }, { t: 'Bearish Level', c: '#f23645' },
    { t: 'W.C Invalid', c: '#f23645' }, { t: 'W.C Invalid [Triangle]', c: '#ff9800' },
    { t: 'Entry point', c: '#2f7bff' }, { t: 'Stop loss', c: '#f23645' }, { t: 'Take Profit', c: '#22ab94' }, { t: 'TARGET', c: '#f5b942' },
    { t: 'Mark', c: '#9aa4b5', pc: '#22ab94' }, { t: 'PREV. Wave 4', c: '#9aa4b5', pc: '#f23645' }, { t: 'Wave 4', c: '#a78bfa' },
    { t: 'ATH', c: '#f5b942' }, { t: 'Liquidity Sweep', c: '#26c6da' }, { t: 'Proportion Mismatch', c: '#ff9800' },
    { t: 'Equality : (A) = (C)', c: '#a78bfa' }, { t: 'B or 2', c: '#9aa4b5' },
    { t: 'ALT : (A)', c: '#9aa4b5' }, { t: 'ALT : (B)', c: '#9aa4b5' }, { t: 'ALT : (C)', c: '#9aa4b5' },
    { t: 'ALT : (W)', c: '#9aa4b5' }, { t: 'ALT : (X)', c: '#9aa4b5' }, { t: 'ALT : (X) or (B)', c: '#9aa4b5' }
  ];
  const ZONE_PRESETS = [
    { t: 'BUY ZONE', c: '#22ab94' }, { t: 'SELL ZONE', c: '#f23645' }, { t: 'PP ZONE', c: '#8b5cf6' },
    { t: 'WARNING', c: '#f5b942' }, { t: 'DANGEROUS', c: '#ff1744' }, { t: 'Demand Zone', c: '#26a69a' },
    { t: 'Supply Zone', c: '#ef5350' }, { t: 'ORDER BLOCK', c: '#2962ff' }, { t: 'EXTREME ORDER BLOCK', c: '#7c4dff' },
    { t: 'FVG', c: '#78909c' }, { t: 'INDUCEMENT', c: '#ff9800' }, { t: 'POI', c: '#00bcd4' }, { t: 'Previous Fourth', c: '#9aa4b5' }
  ];
  const TEXT_PRESETS = ['Corrective', 'Impulsive', 'Confirm', 'Invalid', 'TARGET', 'Entry point', 'Stop loss', 'Take Profit', 'ALT count', 'Wave 4', 'B or 2'];

  /* ---------------- chart looks ---------------- */
  const LOOKS = {
    black: { bgMode: 'solid', bg1: '#000000', bg2: '#000000', text: '#b2b5be', gridV: false, gridH: false, gridA: 0.08, up: '#ffffff', dn: '#ffffff', wm: true },
    navy: { bgMode: 'gradient', bg1: '#0d1f3c', bg2: '#111111', text: '#9aa4b5', gridV: true, gridH: true, gridA: 0.05, up: '#22ab94', dn: '#f23645', wm: false },
    tv: { bgMode: 'solid', bg1: '#131722', bg2: '#131722', text: '#b2b5be', gridV: true, gridH: true, gridA: 0.06, up: '#089981', dn: '#f23645', wm: true },
    midnight: { bgMode: 'gradient', bg1: '#1a1033', bg2: '#05060a', text: '#a7a3c2', gridV: false, gridH: true, gridA: 0.06, up: '#7c4dff', dn: '#ff5d8f', wm: true }
  };
  const LOOK_WORD = { black: 'lkBlack', navy: 'lkNavy', tv: 'lkTv', midnight: 'lkMidnight' };
  const CTYPES = [
    { k: 'bars', w: 'ctBars' }, { k: 'candles', w: 'ctCandles' }, { k: 'hollow', w: 'ctHollow' }, { k: 'ha', w: 'ctHa' },
    { k: 'line', w: 'ctLine' }, { k: 'step', w: 'ctStep' }, { k: 'area', w: 'ctArea' }, { k: 'baseline', w: 'ctBase' }
  ];

  /* ---------------- line icons (no emoji anywhere in the app) ---------------- */
  const ICON = {
    check: '<path d="M5 12.5l4.2 4.2L19 7"/>',
    warn: '<path d="M12 4l9 16H3z"/><path d="M12 10v4.5M12 17.6v.1"/>',
    bell: '<path d="M6 16V11a6 6 0 0112 0v5l1.5 2h-15z"/><path d="M10 20.5a2 2 0 004 0"/>',
    trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
    undo: '<path d="M9 14L4 9l5-5"/><path d="M4 9h11a5 5 0 010 10h-3"/>',
    redo: '<path d="M15 14l5-5-5-5"/><path d="M20 9H9a5 5 0 000 10h3"/>',
    magnet: '<path d="M6 4v7a6 6 0 0012 0V4"/><path d="M6 8h4M14 8h4"/>',
    lock: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 018 0v3"/>',
    unlock: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 017.6-1.8"/>',
    upd: '<circle cx="12" cy="12" r="9"/><path d="M12 16V8M8.5 11.5L12 8l3.5 3.5"/>',
    refresh: '<path d="M20 11a8 8 0 10-2.3 5.7"/><path d="M20 4v7h-7"/>',
    live: '<circle cx="12" cy="12" r="3.5" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="8"/>',
    sim: '<path d="M12 3l8 9-8 9-8-9z"/>',
    eod: '<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M9 3v4M15 3v4"/>',
    wave: '<path d="M3 17l4-8 3 5 4-9 3 6 4-4"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.1"/>',
    eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    eyeoff: '<path d="M3 3l18 18"/><path d="M10.6 5.2A10 10 0 0112 5c6.5 0 10 7 10 7a17 17 0 01-3.2 4.1M6.6 6.6C3.8 8.4 2 12 2 12s3.5 7 10 7a9.6 9.6 0 004.4-1"/>',
    star: '<path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8L3.5 9.7l5.9-.8z"/>',
    staron: '<path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8L3.5 9.7l5.9-.8z" fill="currentColor"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    close: '<path d="M6 6l12 12M18 6L6 18"/>',
    gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 00.3 1.8l.1.1a2 2 0 11-2.8 2.8l-.1-.1a1.7 1.7 0 00-1.8-.3 1.7 1.7 0 00-1 1.5V21a2 2 0 11-4 0v-.1a1.7 1.7 0 00-1.1-1.5 1.7 1.7 0 00-1.8.3l-.1.1a2 2 0 11-2.8-2.8l.1-.1a1.7 1.7 0 00.3-1.8 1.7 1.7 0 00-1.5-1H3a2 2 0 110-4h.1a1.7 1.7 0 001.5-1.1 1.7 1.7 0 00-.3-1.8l-.1-.1a2 2 0 112.8-2.8l.1.1a1.7 1.7 0 001.8.3H9a1.7 1.7 0 001-1.5V3a2 2 0 114 0v.1a1.7 1.7 0 001 1.5 1.7 1.7 0 001.8-.3l.1-.1a2 2 0 112.8 2.8l-.1.1a1.7 1.7 0 00-.3 1.8V9a1.7 1.7 0 001.5 1H21a2 2 0 110 4h-.1a1.7 1.7 0 00-1.5 1z"/>',
    search: '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>',
    grid: '<rect x="4" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5"/><path d="M16.75 13.5v6.5M13.5 16.75H20"/>',
    copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 00-1-1H5a1 1 0 00-1 1v10a1 1 0 001 1h3"/>',
    text: '<path d="M5 6V4h14v2M12 4v16M9 20h6"/>',
    width: '<path d="M4 6h16" stroke-width="1"/><path d="M4 12h16" stroke-width="2.2"/><path d="M4 18h16" stroke-width="3.6"/>',
    dash: '<path d="M3 12h3M9 12h3M15 12h3M21 12h0"/>',
    solid: '<path d="M3 12h18"/>',
    dot: '<path d="M4 12h.1M9 12h.1M14 12h.1M19 12h.1" stroke-width="2.6"/>',
    levels: '<path d="M4 5h16M4 10h16M4 14h10M4 19h16"/><circle cx="18" cy="14" r="2"/>',
    guide: '<circle cx="12" cy="12" r="9"/><path d="M15.5 8.5l-2 5-5 2 2-5z"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    chev: '<path d="M6 9l6 6 6-6"/>',
    ext: '<path d="M4 12h12M13 8l4 4-4 4M20 5v14"/>',
    cursor: '<path d="M6 3.5l12 7.2-5.4 1.3-2.6 5.5z"/>',
    layers: '<path d="M12 3l9 5-9 5-9-5z"/><path d="M3 13l9 5 9-5"/>',
    palette: '<circle cx="12" cy="12" r="9"/><circle cx="8" cy="10" r="1.2" fill="currentColor"/><circle cx="12" cy="7.5" r="1.2" fill="currentColor"/><circle cx="16" cy="10" r="1.2" fill="currentColor"/><path d="M12 21a3 3 0 010-6h2"/>',
    tabs: '<rect x="3" y="6" width="18" height="13" rx="2"/><path d="M3 10h18M8 6V3h8v3"/>',
    ruler: '<path d="M4 16L16 4l4 4L8 20z"/><path d="M8 12l2 2M11 9l2 2M14 6l2 2"/>',
    done: '<circle cx="12" cy="12" r="9"/><path d="M7.5 12.5l3 3 6-6.5"/>'
  };
  function svg(name, extra) {
    return '<svg viewBox="0 0 24 24"' + (extra ? ' ' + extra : '') + ' aria-hidden="true">' + (ICON[name] || '') + '</svg>';
  }
  // tool icons (TradingView-like), Elliott ones carry their first and last label
  function ewIcon(a, b) {
    return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2.5 19l4-7 3 4 4-8 3 5 5-5"/><text x="3.5" y="7.5" font-size="6.5" font-weight="700" fill="currentColor" stroke="none" font-family="Arial,sans-serif">' + a + '</text><text x="15.5" y="7.5" font-size="6.5" font-weight="700" fill="currentColor" stroke="none" font-family="Arial,sans-serif">' + b + '</text></svg>';
  }
  const TICON = {
    trend: '<path d="M5 19L19 5"/><circle cx="5" cy="19" r="1.8"/><circle cx="19" cy="5" r="1.8"/>',
    ray: '<path d="M5 19L21 3" /><circle cx="5" cy="19" r="1.8"/><circle cx="12" cy="12" r="1.8"/>',
    xline: '<path d="M2 22L22 2"/><circle cx="9" cy="15" r="1.8"/><circle cx="15" cy="9" r="1.8"/>',
    angle: '<path d="M4 19L19 7M4 19h16"/><path d="M11 19a7 7 0 00-1.6-4.4"/>',
    hline: '<path d="M3 12h18"/><circle cx="12" cy="12" r="1.8"/>',
    hray: '<path d="M7 12h14"/><circle cx="6" cy="12" r="1.8"/>',
    vline: '<path d="M12 3v18"/><circle cx="12" cy="12" r="1.8"/>',
    cross: '<path d="M12 3v18M3 12h18"/><circle cx="12" cy="12" r="1.8"/>',
    channel: '<path d="M3 14L16 5M8 19L21 10"/>',
    flat: '<path d="M3 17L14 8M3 6h18"/><path d="M14 8v-2" stroke-dasharray="1.5 2"/>',
    pitchfork: '<path d="M3 20l8-8M11 12l10-4M11 12l8 8M11 12l10 2"/><circle cx="3.5" cy="19.5" r="1.5"/>',
    schiff: '<path d="M4 16l7-4M11 12l10-5M11 12l10 7M11 12l10 1"/><circle cx="4" cy="16" r="1.5"/>',
    mschiff: '<path d="M6 14l5-2M11 12l10-5M11 12l10 7M11 12l10 1"/><circle cx="6" cy="14" r="1.5"/>',
    fib: '<path d="M3 5h18M3 9.5h18M3 13h18M3 19h18"/><path d="M5 19L19 5" stroke-dasharray="2 2"/>',
    fibext: '<path d="M3 19l6-12 5 6"/><path d="M12 5h9M12 9h9M12 13h9" stroke-dasharray="2 1.5"/>',
    fibtime: '<path d="M4 4v16M7 4v16M10 4v16M15 4v16M22 4v16"/>',
    rect: '<rect x="4" y="6" width="16" height="12" rx="1.5"/><circle cx="4" cy="6" r="1.4"/><circle cx="20" cy="18" r="1.4"/>',
    ellipse: '<ellipse cx="12" cy="12" rx="9" ry="6"/>',
    path: '<path d="M3 18l5-9 4 6 5-10 4 5" stroke-dasharray="1.5 2.5"/>',
    arrow: '<path d="M5 19L19 5M11 5h8v8"/>',
    text: '<path d="M5 6V4h14v2M12 4v16M9 20h6"/>',
    plabel: '<path d="M4 6h13l3 4-3 4H4z"/><path d="M8 10h6"/>',
    markup: '<path d="M12 4l6 7h-4v9h-4v-9H6z"/>',
    markdn: '<path d="M12 20l6-7h-4V4h-4v9H6z"/>',
    long: '<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M12 16V8M8.5 11.5L12 8l3.5 3.5"/>',
    short: '<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M12 8v8M8.5 12.5L12 16l3.5-3.5"/>',
    measure: '<path d="M4 20V8M4 20h12"/><path d="M8 16l10-10M14 6h4v4"/>'
  };
  function toolIcon(type) {
    if (EW_SEQ[type]) { const s = EW_SEQ[type]; return ewIcon(s[0], s[s.length - 1]); }
    return '<svg viewBox="0 0 24 24" aria-hidden="true">' + (TICON[type] || '') + '</svg>';
  }
  const CAT_ICON = { elliott: 'ew5', lines: 'trend', channels: 'channel', fib: 'fib', shapes: 'rect', text: 'text', measure: 'long' };

  /* ===================================================================
     2b. VERSION 3 ADDITIONS — words, templates, chart-type pictures, extra icons
     =================================================================== */
  Object.assign(I18N.th, {
    // top bar + dock
    shareH: 'บันทึก / แชร์ภาพกราฟ', profileH: 'โปรไฟล์', navMore: 'หน้าอื่น', favDock: 'กลับไปไว้แถบล่าง', favGrip: 'ลากแถบเครื่องมือโปรดไปวางตรงไหนก็ได้',
    // chart view
    goLatest: 'ราคาล่าสุด', islGoLatest: 'กลับมาที่ราคาล่าสุดแล้ว', cdTitle: 'เวลาที่เหลือก่อนแท่งนี้ปิด',
    setLegend: 'ข้อมูลมุมซ้ายบน', legSym: 'ชื่อสินทรัพย์ + ไทม์เฟรม', legOhlc: 'ราคาเปิด สูง ต่ำ ปิด (OHLC)', legChg: 'การเปลี่ยนแปลงของแท่ง', legVol: 'วอลุ่ม', legInd: 'ค่าอินดิเคเตอร์บนกราฟ', legSrc: 'แหล่งราคา (เช่น Binance)',
    setBgArt: 'กราฟิกพื้นหลัง', bgNone: 'ไม่มี', bgStars: 'ดาวระยิบ', bgGalaxy: 'กาแล็กซี', bgAurora: 'แสงเหนือ', bgArtNote: 'จาง ๆ ไม่รบกวนสายตา · ไม่ขยับเมื่อเปิดโหมดลดการเคลื่อนไหวของเครื่อง',
    setCount: 'เวลาปิดแท่ง', cdOn: 'แสดงเวลาที่เหลือก่อนแท่งปิด (ใต้ป้ายราคา)',
    wmark2: 'ลายน้ำชื่อสินทรัพย์ตรงกลาง', setTypeNote: 'แตะเพื่อเปลี่ยนรูปแบบกราฟ',
    attrib: 'กราฟโดย TradingView Lightweight Charts™ · tradingview.com',
    // magnet
    magH: 'แม่เหล็ก (ดูดจุดเข้าราคา)', magOffD: 'วางตรงไหนก็ได้', magWeakD: 'ดูดเมื่อวางใกล้ราคาสูง/ต่ำ/เปิด/ปิด', magStrongD: 'ดูดเข้าราคาที่ใกล้ที่สุดทุกครั้ง',
    magKey: 'กด ⌘ Command, ⌥ Option หรือ Ctrl ค้างไว้ระหว่างวาง = สลับแม่เหล็กชั่วคราว', magTemp: 'แม่เหล็กปิดชั่วคราว', magTempOn: 'แม่เหล็กเปิดชั่วคราว',
    // degree list
    degSuits: 'เหมาะกับ {tf}', degSize: 'ขนาดป้ายคลื่น', szS: 'เล็ก', szM: 'กลาง', szL: 'ใหญ่',
    ewLinesH: 'เส้นเชื่อมจุดคลื่น', lnOff: 'ไม่แสดง', lnSolid: 'เส้นทึบ', lnDash: 'เส้นประ', lnDot: 'จุดไข่ปลา', pbLines: 'เส้นเชื่อมคลื่น',
    myTplH: 'แม่แบบของฉัน', saveTpl: 'บันทึกเป็นแม่แบบ', tplNamePh: 'ชื่อแม่แบบ', tplSaved: 'บันทึกแม่แบบ “{n}” แล้ว', tplDel: 'ลบแม่แบบ', tplNone: 'ยังไม่มี — ตั้งค่าที่ชอบแล้วกด “บันทึกเป็นแม่แบบ”',
    tplCountTf: 'ป้ายนี้จะแสดงตั้งแต่ 1m ถึง {tf}', degLinkQ: 'ต่อจาก {l} ของชุดก่อน', degSame: 'ดีกรีเดียวกัน', degUp: 'ใหญ่ขึ้น 1 ขั้น', degDown: 'เล็กลง 1 ขั้น',
    // templates for tools
    pbTpl: 'แม่แบบ', tplPick: 'แม่แบบสำหรับ {n}', tplDefault: 'ค่าเริ่มต้น', tplApplied: 'ใช้แม่แบบ “{n}”',
    fillH: 'สีพื้น', fillA: 'ความเข้มพื้น', fxH: 'เอฟเฟกต์ป้าย', fxNone: 'เรียบ', fxGlow: 'เรืองแสง', fxRainbow: 'สีรุ้งวิ่ง', fxGalaxy: 'กาแล็กซี',
    // fib purposes
    fpurH: 'ใช้วัดอะไร', fpurNow: 'ตอนนี้ราคาอยู่ที่ {x} ของช่วงที่วัด', fpurHow: 'วิธีวาง: {h}',
    // price label (callout)
    hPlabel: 'แตะจุดราคา แล้วแตะตำแหน่งป้าย (ลากเส้นชี้ให้อัตโนมัติ)',
    // area select
    tSelect: 'เลือกพื้นที่', hSelect: 'ลากคลุมพื้นที่ที่ต้องการ', selN: 'เลือก {n} รายการ', selHid: '+{n} ที่ซ่อน/ไม่แสดงในไทม์เฟรมนี้',
    selDelVis: 'ลบที่เห็น ({n})', selDelAll: 'ลบทั้งหมดในพื้นที่ ({n})', selHide: 'ซ่อน', selFocus: 'แสดงเฉพาะส่วนนี้', selCancel: 'ยกเลิก',
    focusOn: 'แสดงเฉพาะส่วนที่เลือก', focusOff: 'แสดงทั้งหมดเหมือนเดิม', islSelDel: 'ลบ {n} รายการแล้ว', islFocus: 'แสดงเฉพาะส่วนที่เลือก · แตะ “แสดงทั้งหมด” เพื่อกลับ',
    selKey: 'บนคอม: กด ⌥ Option (หรือ Shift) ค้างแล้วลาก · บน Mac ใช้ลาก 3 นิ้วได้', selEmpty: 'ไม่มีเส้นในพื้นที่นี้',
    // share image
    shH: 'บันทึกภาพกราฟ', shTheme: 'ธีมภาพ', shPro: 'น่าเชื่อถือ (ดำ)', shPaper: 'สบายตา (ขาว)', shNavy: 'กรมท่าพรีเมียม', shMono: 'ขาวดำพิมพ์', shAsIs: 'เหมือนหน้าจอ',
    shWhat: 'ใส่ในภาพ', shInd: 'อินดิเคเตอร์ (เช่น AO)', shDraw: 'เส้นที่วาด', shHead: 'หัวภาพ (ชื่อ ราคา เวลา)', shRatio: 'สัดส่วน', shAuto: 'ตามจอ', shSq: '1:1', shWide: '16:9', shStory: '9:16 สตอรี่',
    shSave: 'บันทึกรูป', shShare: 'แชร์', shCopy: 'คัดลอกรูป', shMaking: 'กำลังสร้างภาพ…', shDone: 'บันทึกรูปแล้ว', shCopied: 'คัดลอกรูปแล้ว', shNote: 'สีเส้นจะปรับให้เข้ากับธีมเฉพาะในภาพนี้ หน้าวิเคราะห์ของคุณไม่เปลี่ยน', shFail: 'สร้างภาพไม่สำเร็จ ลองอีกครั้ง',
    shFoot: 'สร้างด้วย SPACEZ TERMINAL Chart · เพื่อการศึกษา ไม่ใช่คำแนะนำการลงทุน',
    // layouts
    layH: 'จัดหน้าจอหลายกราฟ', lay1: '1 กราฟ', lay2h: '2 กราฟ ซ้าย-ขวา', lay2v: '2 กราฟ บน-ล่าง', lay3: '3 กราฟ', lay4: '4 กราฟ', layNote: 'แตะกราฟเล็กเพื่อวิเคราะห์กราฟนั้น · แต่ละช่องคือแท็บกราฟของคุณ', layActive: 'กำลังวิเคราะห์',
    // profile
    pfName: 'ชื่อที่แสดง', pfNamePh: 'เช่น ครูโฟกัส', pfNote: 'ระบบบัญชีและซิงก์ข้ามเครื่องจะมาในเวอร์ชันถัดไป ตอนนี้ข้อมูลทั้งหมดอยู่ในเครื่องนี้', pfGuest: 'ผู้ใช้ในเครื่องนี้',
    pfStats: '{d} เส้นใน {m} สินทรัพย์', pfLang: 'ภาษา', pfLook: 'หน้าตากราฟ', pfFile: 'ไฟล์ .spz',
    // misc
    restoreAll: 'แสดงทั้งหมด', ewLinkHint: 'ต่อจากคลื่นชุดก่อน', stLayout: 'หลายกราฟ'
  });
  Object.assign(I18N.en, {
    shareH: 'Save / share chart picture', profileH: 'Profile', navMore: 'Other pages', favDock: 'Dock back to the bottom bar', favGrip: 'Drag the favourites bar anywhere',
    goLatest: 'Latest price', islGoLatest: 'Back to the latest price', cdTitle: 'Time left before this bar closes',
    setLegend: 'Top-left info', legSym: 'Market + timeframe', legOhlc: 'Open, high, low, close (OHLC)', legChg: 'Bar change', legVol: 'Volume', legInd: 'Indicator values on the chart', legSrc: 'Price source (e.g. Binance)',
    setBgArt: 'Background art', bgNone: 'None', bgStars: 'Twinkling stars', bgGalaxy: 'Galaxy', bgAurora: 'Aurora', bgArtNote: 'Faint, easy on the eyes · stays still when the device asks for less motion',
    setCount: 'Bar close timer', cdOn: 'Show time left before the bar closes (under the price label)',
    wmark2: 'Market name watermark in the middle', setTypeNote: 'Tap to change the chart type',
    attrib: 'Charts by TradingView Lightweight Charts™ · tradingview.com',
    magH: 'Magnet (snaps points to prices)', magOffD: 'Place anywhere', magWeakD: 'Snaps when you place near a high / low / open / close', magStrongD: 'Always snaps to the nearest price',
    magKey: 'Hold ⌘ Command, ⌥ Option or Ctrl while drawing = flip the magnet for now', magTemp: 'Magnet off for now', magTempOn: 'Magnet on for now',
    degSuits: 'suits {tf}', degSize: 'Wave label size', szS: 'Small', szM: 'Medium', szL: 'Large',
    ewLinesH: 'Lines between wave points', lnOff: 'Hidden', lnSolid: 'Solid', lnDash: 'Dashed', lnDot: 'Dotted', pbLines: 'Wave lines',
    myTplH: 'My templates', saveTpl: 'Save as template', tplNamePh: 'Template name', tplSaved: 'Template “{n}” saved', tplDel: 'Delete template', tplNone: 'None yet — set it up the way you like, then tap “Save as template”',
    tplCountTf: 'This count shows from 1m up to {tf}', degLinkQ: 'Continues from {l} of the earlier count', degSame: 'Same degree', degUp: 'One degree up', degDown: 'One degree down',
    pbTpl: 'Templates', tplPick: 'Templates for {n}', tplDefault: 'Default', tplApplied: 'Template “{n}” applied',
    fillH: 'Fill colour', fillA: 'Fill strength', fxH: 'Label effect', fxNone: 'Plain', fxGlow: 'Glow', fxRainbow: 'Running rainbow', fxGalaxy: 'Galaxy',
    fpurH: 'What it measures', fpurNow: 'Price is now at {x} of the measured move', fpurHow: 'How to place: {h}',
    hPlabel: 'Tap the price point, then tap where the label goes (a pointer line is drawn)',
    tSelect: 'Select area', hSelect: 'Drag over the area you want', selN: '{n} selected', selHid: '+{n} hidden / not shown on this timeframe',
    selDelVis: 'Delete visible ({n})', selDelAll: 'Delete all in area ({n})', selHide: 'Hide', selFocus: 'Show only this', selCancel: 'Cancel',
    focusOn: 'Showing only the selected part', focusOff: 'Show everything again', islSelDel: '{n} deleted', islFocus: 'Showing only the selected part · tap “Show all” to go back',
    selKey: 'On a computer: hold ⌥ Option (or Shift) and drag · on a Mac three-finger drag works too', selEmpty: 'Nothing drawn in this area',
    shH: 'Save chart picture', shTheme: 'Picture theme', shPro: 'Trustworthy (black)', shPaper: 'Easy (white)', shNavy: 'Premium navy', shMono: 'Print black & white', shAsIs: 'Same as screen',
    shWhat: 'Include', shInd: 'Indicators (e.g. AO)', shDraw: 'Drawings', shHead: 'Header (name, price, time)', shRatio: 'Shape', shAuto: 'Like the screen', shSq: '1:1', shWide: '16:9', shStory: '9:16 story',
    shSave: 'Save picture', shShare: 'Share', shCopy: 'Copy picture', shMaking: 'Making the picture…', shDone: 'Picture saved', shCopied: 'Picture copied', shNote: 'Line colours are adjusted to the theme in this picture only — your analysis screen does not change', shFail: 'Could not make the picture, try again',
    shFoot: 'Made with SPACEZ TERMINAL Chart · for education, not investment advice',
    layH: 'Several charts on one screen', lay1: '1 chart', lay2h: '2 charts side by side', lay2v: '2 charts stacked', lay3: '3 charts', lay4: '4 charts', layNote: 'Tap a small chart to analyse it · each box is one of your chart tabs', layActive: 'Analysing',
    pfName: 'Display name', pfNamePh: 'e.g. Teacher Focus', pfNote: 'Accounts and sync across devices come in a later version — for now everything stays on this device', pfGuest: 'User on this device',
    pfStats: '{d} drawings on {m} markets', pfLang: 'Language', pfLook: 'Chart look', pfFile: '.spz file',
    restoreAll: 'Show all', ewLinkHint: 'Continues the earlier count', stLayout: 'Layouts'
  });

  // which timeframe each Elliott degree usually suits (same idea as the wave templates)
  const DEG_TF = { sup: '1M', cyc: '1W', pri: '1D', int: '4H', min: '1H', mnt: '30m', mnu: '5m–15m', sub: '1m' };
  // label sizes (px) — kept small on purpose; a bigger degree is only a little bigger
  const EW_FS = { sm: [11, 10.5], md: [12.5, 12], lg: [14, 13.5] };
  const EW_LINES = ['off', 'solid', 'dash', 'dot'];

  /* ---------------- templates (style presets) for tools ----------------
     c = line colour · f = fill colour · fa = fill strength · tx = label · tc = label colour · w = width · ds = dash */
  const ZONE_TPL = [
    { id: 'buy', nm: 'BUY ZONE', c: '#22ab94', f: '#22ab94', fa: 0.16, tx: 'BUY ZONE' },
    { id: 'sell', nm: 'SELL ZONE', c: '#f23645', f: '#f23645', fa: 0.16, tx: 'SELL ZONE' },
    { id: 'demand', nm: 'Demand Zone', c: '#26a69a', f: '#26a69a', fa: 0.12, tx: 'Demand Zone' },
    { id: 'supply', nm: 'Supply Zone', c: '#ef5350', f: '#ef5350', fa: 0.12, tx: 'Supply Zone' },
    { id: 'ob', nm: 'ORDER BLOCK', c: '#2962ff', f: '#2962ff', fa: 0.14, tx: 'ORDER BLOCK' },
    { id: 'xob', nm: 'EXTREME OB', c: '#7c4dff', f: '#7c4dff', fa: 0.16, tx: 'EXTREME ORDER BLOCK' },
    { id: 'fvg', nm: 'FVG', c: '#78909c', f: '#78909c', fa: 0.18, tx: 'FVG', ds: 1 },
    { id: 'pp', nm: 'PP ZONE', c: '#8b5cf6', f: '#8b5cf6', fa: 0.14, tx: 'PP ZONE' },
    { id: 'poi', nm: 'POI', c: '#00bcd4', f: '#00bcd4', fa: 0.12, tx: 'POI' },
    { id: 'ind', nm: 'INDUCEMENT', c: '#ff9800', f: '#ff9800', fa: 0.12, tx: 'INDUCEMENT', ds: 1 },
    { id: 'warn', nm: 'WARNING', c: '#f5b942', f: '#f5b942', fa: 0.12, tx: 'WARNING' },
    { id: 'danger', nm: 'DANGEROUS', c: '#ff1744', f: '#ff1744', fa: 0.18, tx: 'DANGEROUS' },
    { id: 'p4', nm: 'Previous Fourth', c: '#9aa4b5', f: '#9aa4b5', fa: 0.1, tx: 'Previous Fourth', ds: 1 },
    { id: 'liq', nm: 'Liquidity', c: '#26c6da', f: '#26c6da', fa: 0.08, tx: 'Liquidity', ds: 2 },
    { id: 'plain', nm: { th: 'กรอบเปล่า', en: 'Plain box' }, c: '#d1d4dc', f: '#d1d4dc', fa: 0.06, tx: '' }
  ];
  const LINE_TPL = HL_PRESETS.map((p, i) => ({ id: 'hl' + i, nm: p.t, c: p.c, tx: p.t, tc: p.pc }));
  const TEXT_TPL = [
    { id: 'title', nm: { th: 'หัวข้อ', en: 'Title' }, c: '#ffffff', fs: 20, tx: 'Title' },
    { id: 'note', nm: { th: 'โน้ต', en: 'Note' }, c: '#d1d4dc', fs: 13, tx: 'Note' },
    { id: 'imp', nm: 'Impulsive', c: '#22ab94', fs: 13, tx: 'Impulsive' },
    { id: 'cor', nm: 'Corrective', c: '#f5b942', fs: 13, tx: 'Corrective' },
    { id: 'inv', nm: 'Invalid', c: '#f23645', fs: 13, tx: 'Invalid' },
    { id: 'alt', nm: 'ALT count', c: '#9aa4b5', fs: 13, tx: 'ALT count' },
    { id: 'tgt', nm: 'TARGET', c: '#f5b942', fs: 16, tx: 'TARGET' }
  ];
  const LABEL_TPL = [
    { id: 'glow', nm: 'Glow', c: '#2f7bff', fx: 'glow' },
    { id: 'rain', nm: 'Rainbow', c: '#8b5cf6', fx: 'rainbow' },
    { id: 'gal', nm: 'Galaxy', c: '#e040fb', fx: 'galaxy' },
    { id: 'gold', nm: 'Gold', c: '#f5b942', fx: 'glow' },
    { id: 'up', nm: 'Bullish', c: '#22ab94', fx: 'glow' },
    { id: 'dn', nm: 'Bearish', c: '#f23645', fx: 'glow' },
    { id: 'flat', nm: 'Plain', c: '#d1d4dc', fx: 'none' }
  ];
  function tplName(tp) { return typeof tp.nm === 'string' ? tp.nm : tn(tp.nm); }
  function builtinTpl(type) {
    if (type === 'rect' || type === 'ellipse') return ZONE_TPL;
    if (type === 'hline' || type === 'hray') return LINE_TPL;
    if (type === 'text') return TEXT_TPL;
    if (type === 'plabel') return LABEL_TPL;
    return [];
  }

  // what each Fibonacci preset is for (shown under the level list) — h = how to place the points
  const FIB_PURPOSE = {
    basic: { th: 'ย่อตัวพื้นฐาน 0 · 50 · 61.8 · 100', en: 'Basic pullback 0 · 50 · 61.8 · 100', h: { th: 'ลากจากต้นคลื่นไปปลายคลื่นที่จะวัดการย่อ', en: 'drag from the start to the end of the move' } },
    full: { th: 'ครบทุกระดับที่ใช้บ่อย', en: 'Every common level', h: { th: 'ลากจากต้นคลื่นไปปลายคลื่น', en: 'drag from the start to the end of the move' } },
    w2: { th: 'คลื่น 2 มักย่อ 50–61.8% ของคลื่น 1 (ลึกได้ถึง 78.6% แต่ห้ามเกิน 100%)', en: 'Wave 2 usually retraces 50–61.8% of wave 1 (up to 78.6%, never past 100%)', h: { th: 'ลากจากต้นคลื่น 1 ไปปลายคลื่น 1', en: 'drag from the start to the end of wave 1' } },
    w4: { th: 'คลื่น 4 มักย่อ 23.6–38.2% ของคลื่น 3 และห้ามทับพื้นที่คลื่น 1', en: 'Wave 4 usually retraces 23.6–38.2% of wave 3 and must not overlap wave 1', h: { th: 'ลากจากต้นคลื่น 3 ไปปลายคลื่น 3', en: 'drag from the start to the end of wave 3' } },
    golden: { th: 'โซนทองคำ 61.8–65% จุดเด้งที่คนดูเยอะ', en: 'Golden pocket 61.8–65%, a widely watched bounce area', h: { th: 'ลากจากต้นไปปลายของขาที่วัด', en: 'drag from the start to the end of the leg' } },
    flatb: { th: 'คลื่น B ของ Flat ย่อ 90–100% ของ A · เกิน 100% (123.6–138.2%) = Expanded Flat', en: 'Wave B of a flat retraces 90–100% of A · beyond 100% (123.6–138.2%) = expanded flat', h: { th: 'ลากจากต้นคลื่น A ไปปลายคลื่น A', en: 'drag from the start to the end of wave A' } },
    w5t: { th: 'เป้าคลื่น 5 เมื่อคลื่น 4 จบ: ส่วนขยาย 127.2–161.8% ของคลื่น 4', en: 'Wave 5 target once wave 4 is done: 127.2–161.8% extension of wave 4', h: { th: 'ลากจากต้นคลื่น 4 ไปปลายคลื่น 4', en: 'drag from the start to the end of wave 4' } },
    ebasic: { th: 'ส่วนขยายพื้นฐาน 61.8 · 100 · 161.8', en: 'Basic extension 61.8 · 100 · 161.8', h: { th: 'จุด 1 ต้นขา · จุด 2 ปลายขา · จุด 3 ปลายการย่อ', en: 'point 1 start of the leg · point 2 end of the leg · point 3 end of the pullback' } },
    tpc: { th: 'เป้าคลื่น C: มักเท่ากับ A (100%) · Expanded Flat มัก 161.8%', en: 'Wave C target: often equal to A (100%) · expanded flats often 161.8%', h: { th: 'จุด 1 ต้น A · จุด 2 ปลาย A · จุด 3 ปลาย B', en: 'point 1 start of A · point 2 end of A · point 3 end of B' } },
    w3t: { th: 'เป้าคลื่น 3: มักยาว 161.8% ของคลื่น 1 (บางครั้ง 261.8%)', en: 'Wave 3 target: often 161.8% of wave 1 (sometimes 261.8%)', h: { th: 'จุด 1 ต้นคลื่น 1 · จุด 2 ปลายคลื่น 1 · จุด 3 ปลายคลื่น 2', en: 'point 1 start of wave 1 · point 2 end of wave 1 · point 3 end of wave 2' } },
    w5e: { th: 'เป้าคลื่น 5: มักเท่ากับคลื่น 1 (100%) หรือ 61.8% ของคลื่น 1', en: 'Wave 5 target: often equal to wave 1 (100%) or 61.8% of it', h: { th: 'จุด 1 ต้นคลื่น 1 · จุด 2 ปลายคลื่น 1 · จุด 3 ปลายคลื่น 4', en: 'point 1 start of wave 1 · point 2 end of wave 1 · point 3 end of wave 4' } },
    w5x: { th: 'เป้าคลื่น 5 อีกแบบ: 61.8% ของระยะคลื่น 1 ถึง 3', en: 'Wave 5, other way: 61.8% of the distance from wave 1 to 3', h: { th: 'จุด 1 ต้นคลื่น 1 · จุด 2 ปลายคลื่น 3 · จุด 3 ปลายคลื่น 4', en: 'point 1 start of wave 1 · point 2 end of wave 3 · point 3 end of wave 4' } },
    yt: { th: 'เป้าคลื่น Y ใน WXY: มักเท่ากับ W (100%) หรือ 61.8% / 161.8%', en: 'Wave Y target in WXY: often equal to W (100%), or 61.8% / 161.8%', h: { th: 'จุด 1 ต้น W · จุด 2 ปลาย W · จุด 3 ปลาย X', en: 'point 1 start of W · point 2 end of W · point 3 end of X' } },
    efull: { th: 'ครบทุกระดับของส่วนขยาย', en: 'Every extension level', h: { th: 'จุด 1 ต้นขา · จุด 2 ปลายขา · จุด 3 ปลายการย่อ', en: 'point 1 start · point 2 end of the leg · point 3 end of the pullback' } }
  };
  FIB_PRESETS.push({ id: 'w5x', for: 'ext', w: 'fpW5x', on: [0.618, 1] });
  FIB_PRESETS.push({ id: 'yt', for: 'ext', w: 'fpYt', on: [0.618, 1, 1.618] });
  I18N.th.fpW5x = 'เป้าคลื่น 5 (จาก 1→3)'; I18N.en.fpW5x = 'Wave 5 (from 1→3)';
  I18N.th.fpYt = 'เป้าคลื่น Y'; I18N.en.fpYt = 'Wave Y target';
  // a short tag shown in front of each level of a fib drawn for a purpose
  const FIB_TAG = { w2: 'W2', w4: 'W4', flatb: 'B', w5t: 'W5', tpc: 'C', w3t: 'W3', w5e: 'W5', w5x: 'W5', yt: 'Y' };

  // new drawing tools of version 3 (area select is a tool so phones can use it too)
  TOOLS.select = { n: 2, cat: 'measure', w: 'tSelect', noSave: true };
  TOOLS.plabel.n = 2; TOOLS.plabel.one = false; TOOLS.plabel.fx = true;
  TOOLS.hline.fx = true; TOOLS.hray.fx = true;
  TOOLS.rect.fill = true; TOOLS.ellipse.fill = true; TOOLS.channel.fill = true; TOOLS.flat.fill = true;
  TOOLCATS.find(c => c.k === 'measure').tools.push('select');

  /* ---------------- chart type pictures (settings tiles) ---------------- */
  const CT_ICON = {
    bars: '<path d="M6 4v15M3.5 7H6M6 15h2.5M12 6v12M9.5 9H12M12 14h2.5M18 3v14M15.5 13H18M18 6h2.5"/>',
    candles: '<path d="M6 3v4M6 16v5M12 6v3M12 17v3M18 4v3M18 13v6"/><rect x="4" y="7" width="4" height="9" rx="1"/><rect x="10" y="9" width="4" height="8" rx="1" fill="currentColor"/><rect x="16" y="7" width="4" height="6" rx="1"/>',
    hollow: '<path d="M6 3v4M6 16v5M12 6v3M12 17v3M18 4v3M18 13v6"/><rect x="4" y="7" width="4" height="9" rx="1"/><rect x="10" y="9" width="4" height="8" rx="1"/><rect x="16" y="7" width="4" height="6" rx="1"/>',
    ha: '<path d="M6 5v3M6 15v4M12 4v3M12 14v4M18 3v3M18 12v4"/><rect x="4" y="8" width="4" height="7" rx="2"/><rect x="10" y="7" width="4" height="7" rx="2"/><rect x="16" y="6" width="4" height="6" rx="2"/>',
    line: '<path d="M3 17l5-6 4 3 5-8 4 4"/>',
    step: '<path d="M3 17h4v-5h5v3h4V7h5"/>',
    area: '<path d="M3 17l5-6 4 3 5-8 4 4v10H3z" fill="currentColor" fill-opacity=".22"/><path d="M3 17l5-6 4 3 5-8 4 4"/>',
    baseline: '<path d="M3 12h18" stroke-dasharray="2 2.5"/><path d="M3 15l4-5 4 4 4-9 3 6 3-2"/>'
  };

  /* ---------------- background art ---------------- */
  const BG_ART = [{ k: 'none', w: 'bgNone' }, { k: 'stars', w: 'bgStars' }, { k: 'galaxy', w: 'bgGalaxy' }, { k: 'aurora', w: 'bgAurora' }];

  /* ---------------- share picture themes ---------------- */
  const SHARE_THEMES = {
    pro: { w: 'shPro', bg1: '#000000', bg2: '#06080c', frame: '#0b0d12', text: '#9aa4b5', ink: '#ffffff', up: '#ffffff', dn: '#ffffff', light: false, accent: '#2f7bff' },
    paper: { w: 'shPaper', bg1: '#ffffff', bg2: '#f6f7f9', frame: '#eef1f5', text: '#4a5262', ink: '#0b0d12', up: '#111418', dn: '#111418', light: true, accent: '#2f5bd8' },
    navy: { w: 'shNavy', bg1: '#0d1f3c', bg2: '#05070d', frame: '#081226', text: '#9fb0cc', ink: '#ffffff', up: '#e8eef8', dn: '#e8eef8', light: false, accent: '#f5b942' },
    mono: { w: 'shMono', bg1: '#ffffff', bg2: '#ffffff', frame: '#ffffff', text: '#333333', ink: '#000000', up: '#000000', dn: '#000000', light: true, mono: true, accent: '#000000' },
    asis: { w: 'shAsIs' }
  };

  /* ---------------- extra line icons ---------------- */
  Object.assign(ICON, {
    share: '<path d="M12 3v12M7.5 7.5L12 3l4.5 4.5"/><path d="M6 11H5a1 1 0 00-1 1v7a2 2 0 002 2h12a2 2 0 002-2v-7a1 1 0 00-1-1h-1"/>',
    camera: '<path d="M4 8h3l1.6-2.4h6.8L17 8h3v11H4z"/><circle cx="12" cy="13" r="3.6"/>',
    user: '<circle cx="12" cy="8.5" r="3.8"/><path d="M4.5 20.5a7.5 7.5 0 0115 0"/>',
    target: '<circle cx="12" cy="12" r="7.5"/><circle cx="12" cy="12" r="2.6"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/>',
    latest: '<path d="M4 12h11M11 7l5 5-5 5"/><path d="M20 4v16"/>',
    select: '<path d="M4 8V5a1 1 0 011-1h3M16 4h3a1 1 0 011 1v3M20 16v3a1 1 0 01-1 1h-3M8 20H5a1 1 0 01-1-1v-3" /><path d="M10 10l6 2.5-2.6.9-.9 2.6z"/>',
    grip: '<circle cx="9" cy="7" r="1.1" fill="currentColor"/><circle cx="15" cy="7" r="1.1" fill="currentColor"/><circle cx="9" cy="12" r="1.1" fill="currentColor"/><circle cx="15" cy="12" r="1.1" fill="currentColor"/><circle cx="9" cy="17" r="1.1" fill="currentColor"/><circle cx="15" cy="17" r="1.1" fill="currentColor"/>',
    dock: '<rect x="3" y="15" width="18" height="5" rx="2"/><path d="M12 4v8M8.5 8.5L12 12l3.5-3.5"/>',
    lay1: '<rect x="3.5" y="4.5" width="17" height="15" rx="2"/>',
    lay2h: '<rect x="3.5" y="4.5" width="17" height="15" rx="2"/><path d="M12 4.5v15"/>',
    lay2v: '<rect x="3.5" y="4.5" width="17" height="15" rx="2"/><path d="M3.5 12h17"/>',
    lay3: '<rect x="3.5" y="4.5" width="17" height="15" rx="2"/><path d="M12 4.5v15M12 12h8.5"/>',
    lay4: '<rect x="3.5" y="4.5" width="17" height="15" rx="2"/><path d="M12 4.5v15M3.5 12h17"/>',
    tpl: '<rect x="4" y="4" width="7" height="7" rx="1.6"/><rect x="13" y="4" width="7" height="7" rx="3.5"/><rect x="4" y="13" width="7" height="7" rx="1.6" fill="currentColor" fill-opacity=".25"/><path d="M13 16.5h7M16.5 13v7"/>',
    sparkle: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/><path d="M19 15.5l.7 1.8 1.8.7-1.8.7-.7 1.8-.7-1.8-1.8-.7 1.8-.7z"/>',
    lines: '<path d="M3 18l5-9 4 5 5-9 4 6"/><circle cx="3" cy="18" r="1.4" fill="currentColor"/><circle cx="21" cy="11" r="1.4" fill="currentColor"/>',
    size: '<path d="M4 18L9 6l5 12M5.8 14h6.4"/><path d="M16 18l2.5-6 2.5 6M16.8 16.2h3.4"/>',
    fill: '<path d="M5 13l7-8 7 8-7 7z"/><path d="M5 13h14" /><path d="M6.5 14.5L12 20l5.5-5.5z" fill="currentColor" fill-opacity=".35" stroke="none"/>',
    globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 010 18M12 3a14 14 0 000 18"/>'
  });
  TICON.select = ICON.select;

  /* ===================================================================
     2c. VERSION 3.1 — words, more markets, grouped Fibonacci presets, label effects, time zones
     =================================================================== */
  Object.assign(I18N.th, {
    // magnet
    mag_pivot: 'จุดยอด/ก้น (ดูดทั้งย่าน)', magPivotD: 'ดูดไปจุดสูงสุดหรือต่ำสุดในย่านที่เมาส์อยู่ เหมาะกับวางป้ายคลื่น',
    // label effects
    fxMetal: 'โลหะเงา', fxGlass: 'กระจก', fxLine: 'เส้นบาง', fxRibbon: 'แถบสี', fxSheen: 'แสงพาด', fxPulse: 'ชีพจร',
    lineCol: 'สีเส้น', labelCol: 'สีป้าย · เอฟเฟกต์', sameCol: 'ใช้สีเดียวกับเส้น', luxCol: 'โทนหรู',
    // fib
    fgGen: 'ทั่วไป', fgMot: 'คลื่นแรงส่ง (Motive)', fgCor: 'คลื่นปรับฐาน (Corrective)', fgTime: 'ชุดเวลา',
    fpZzB: 'Wave B of ZigZag', fpExpB: 'Wave B of Expanded Flat', fpTriB: 'Triangle legs', fpXw: 'Wave X of WXY',
    fpCflat: 'TP Wave C of Flat', fpCexp: 'TP Wave C of Expanded Flat', fpW5ext: 'Extended W5', fpThrust: 'Triangle thrust',
    fpW5e: 'Target W5 = W1', fpW3t: 'Target W3', fpW5x: 'Target W5 (0→3)', fpYt: 'Target Wave Y',
    tzSeq: 'Fibonacci 1·2·3·5·8·13', tzRatio: 'สัดส่วนเวลา 0.382·0.618·1·1.618', tzEven: 'รอบเท่ากัน 1·2·3·4',
    foLp: 'ตำแหน่งตัวเลข', lpL: 'ซ้าย', lpC: 'กลาง', lpR: 'ขวา', foExtL: 'ต่อเส้นไปซ้ายสุด', foExtR: 'ต่อเส้นไปขวาสุด', foTrend: 'เส้นทแยง 0→100%',
    foDate: 'แสดงวันที่', tzHow: 'จุด 1 = จุดเริ่มนับ · จุด 2 = ความยาว 1 รอบ (เช่น ปลายคลื่น 1)',
    // triangle / channel
    triLines: 'เส้นกรอบ A–C · B–D',
    // measure
    msBars: '{n} แท่ง', msTo: 'ถึง {d}',
    // Elliott focus
    efTitle: 'โฟกัสคลื่นชุดนี้', efOff: 'ปิดโหมดโฟกัส', efOn: 'โหมดโฟกัส (เบลอส่วนอื่น)', efInval: 'จุดยกเลิกการนับ', efExtend: 'ถ้าเกินจุดนี้ = คลื่นยังยืดต่อ',
    efCh02: 'ช่อง 0–2 // 1', efCh24: 'ช่อง 2–4 // 3', efChAc: 'ช่อง 0–B // A', efChW: 'ช่อง 0–X // W', efTgt: 'เป้าถัดไป', efNote: 'แนวทางตามหลัก Elliott Wave เพื่อการเรียนรู้ ไม่ใช่คำแนะนำซื้อขาย',
    efR2: 'W2 ย่อ {p}', efR3: 'W3 = {x}× W1', efR4: 'W4 ย่อ {p}', efR5: 'W5 = {x}× W1', efR5b: '{x}× (0→3)', efRB: 'B ย่อ {p} ของ A', efRC: 'C = {x}× A',
    efRX: 'X ย่อ {p} ของ W', efRY: 'Y = {x}× W', efRZ: 'Z = {x}× W', efRTri: '{b}/{a} = {x}', efFocusSet: 'โฟกัสคลื่นเมื่อกดเลือก',
    // auto wave count
    awBtn: 'นับคลื่นอัตโนมัติ', awOnMsg: 'เปิดนับคลื่นอัตโนมัติ', awOffMsg: 'ปิดนับคลื่นอัตโนมัติ', awBig: 'โครงสร้างใหญ่', awSmall: 'โครงสร้างเล็ก', awBoth: 'ทั้งสองขนาด',
    awPrimary: 'การนับหลัก', awAlt: 'การนับสำรอง', awShare: 'โอกาส', awInval: 'จุดยกเลิก', awTgt: 'เป้าคลื่นถัดไป', awNext: 'คาดการณ์', awSave: 'บันทึกเป็นเส้นของฉัน',
    awSaved: 'บันทึกการนับเป็นเส้นวาดแล้ว', awNote: 'แนวทางจากระบบเพื่อการเรียนรู้ ไม่ใช่คำแนะนำซื้อขาย ตรวจสอบเองทุกครั้ง', awNone: 'ยังไม่พบการนับที่ผ่านกฎในช่วงนี้',
    awRules: 'กฎที่ผ่าน', awGuides: 'แนวทาง', awPick: 'แตะเพื่อดูการนับนี้บนกราฟ', awHide: 'ซ่อนการ์ด', awShow: 'การ์ดนับคลื่น', awBars: 'จาก {n} แท่งล่าสุด',
    aw_impDone: 'Impulse 1-2-3-4-5 จบแล้ว', aw_impW5: 'Impulse — กำลังอยู่ใน wave 5', aw_impW4: 'Impulse — จบ wave 4 รอ wave 5', aw_impW3: 'Impulse — กำลังอยู่ใน wave 3',
    aw_impW2: 'Impulse — จบ wave 2 รอ wave 3', aw_zzDone: 'Zigzag A-B-C จบแล้ว', aw_zzC: 'Zigzag — กำลังอยู่ใน wave C', aw_flatDone: 'Flat A-B-C จบแล้ว', aw_triDone: 'Triangle A-B-C-D-E จบแล้ว',
    // clock + dates
    clkH: 'นาฬิกามุมขวาล่าง', clkOff: 'ปิด', clkTime: 'เวลา', clkBoth: 'เวลา + วันที่', dfH: 'รูปแบบวันที่', dfLocal: '29 พ.ย. 26', dfIso: '2026-11-29',
    // markets
    grpStockUS: 'หุ้นสหรัฐ (ราคาปิดรายวัน)', grpStockTH: 'หุ้นไทย (ราคาปิดรายวัน)', grpWorker: 'ต้องเชื่อม Worker ราคา', cStock: 'หุ้น',
    needWorker: '{s} ต้องเชื่อม Worker ราคาก่อน (ดูวิธีใน README)', stkLoading: 'กำลังโหลดรายชื่อหุ้น…', stkMore: 'พิมพ์ชื่อหรือตัวย่อเพื่อค้นหาหุ้นอื่นอีก {n} ตัว',
    pvBtn: 'ผู้ให้บริการข้อมูล', pvNote: 'แต่ละสินทรัพย์มาจากไหน ฟรีไหม สดหรือราคาปิด · OANDA ใช้ได้เมื่อต่อ Worker + ใส่ token เท่านั้น',
    pvBn: 'Binance · ฟรี ไม่ต้องสมัคร · สด', pvBnFx: 'Binance EUR/USDT (ใกล้เคียง EUR/USD) · ฟรี · สด',
    pvPaxg: 'Binance PAXG ปรับเป็นราคาทองสปอต · ฟรี · สด', pvOa: 'OANDA {i} ผ่าน Worker ของคุณ · ฟรีด้วยบัญชีเดโม่ · สด 24/5',
    pvYh: 'Yahoo Finance ผ่าน Worker ของคุณ · ฟรี · อาจล่าช้า', pvEod: 'ราคาปิดรายวันจาก SPACEZ TERMINAL (Yahoo Finance) · ฟรี',
    pvNeed: 'ยังไม่มีข้อมูล · ต้องต่อ Worker ราคาก่อน', pvSim: 'ราคาจำลอง (ตอนนี้ต่อแหล่งข้อมูลไม่ได้)', pvCanOa: 'ต่อ OANDA ได้ผ่าน Worker',
    srcStk: 'ราคาปิดรายวัน (TERMINAL)', srcBnFx: 'Binance EUR/USDT (ใกล้เคียง EUR/USD)', wkTag: 'Worker',
    // history
    histMore: 'โหลดแท่งย้อนหลังเพิ่ม {n} แท่ง', histAll: 'โหลดครบทุกแท่งที่มีแล้ว', histLoad: 'กำลังโหลดแท่งย้อนหลัง…',
    // indicators
    indCol: 'สี', indUp: 'ขึ้น', indDn: 'ลง', indColReset: 'สีเดิม',
    // symbol wheel
    symWheel: 'เลื่อนสองนิ้วบนชื่อสินทรัพย์เพื่อเปลี่ยนทีละตัว'
  });
  Object.assign(I18N.en, {
    mag_pivot: 'pivot (snap to the swing)', magPivotD: 'Jumps to the highest high or lowest low around the pointer — handy for wave labels',
    fxMetal: 'Metal', fxGlass: 'Glass', fxLine: 'Hairline', fxRibbon: 'Ribbon', fxSheen: 'Sheen', fxPulse: 'Pulse',
    lineCol: 'Line colour', labelCol: 'Label · effect colour', sameCol: 'Same as the line', luxCol: 'Luxury tones',
    fgGen: 'General', fgMot: 'Motive waves', fgCor: 'Corrective waves', fgTime: 'Time sets',
    fpZzB: 'Wave B of ZigZag', fpExpB: 'Wave B of Expanded Flat', fpTriB: 'Triangle legs', fpXw: 'Wave X of WXY',
    fpCflat: 'TP Wave C of Flat', fpCexp: 'TP Wave C of Expanded Flat', fpW5ext: 'Extended W5', fpThrust: 'Triangle thrust',
    fpW5e: 'Target W5 = W1', fpW3t: 'Target W3', fpW5x: 'Target W5 (0→3)', fpYt: 'Target Wave Y',
    tzSeq: 'Fibonacci 1·2·3·5·8·13', tzRatio: 'Time ratios 0.382·0.618·1·1.618', tzEven: 'Equal cycles 1·2·3·4',
    foLp: 'Numbers', lpL: 'Left', lpC: 'Middle', lpR: 'Right', foExtL: 'Extend to the left edge', foExtR: 'Extend to the right edge', foTrend: 'Diagonal 0→100% line',
    foDate: 'Show dates', tzHow: 'point 1 = where counting starts · point 2 = one cycle long (e.g. the end of wave 1)',
    triLines: 'Boundary lines A–C · B–D',
    msBars: '{n} bars', msTo: 'to {d}',
    efTitle: 'Focus on this count', efOff: 'Turn focus off', efOn: 'Focus mode (dims the rest)', efInval: 'Invalidation', efExtend: 'Beyond this = the wave is still extending',
    efCh02: 'Channel 0–2 // 1', efCh24: 'Channel 2–4 // 3', efChAc: 'Channel 0–B // A', efChW: 'Channel 0–X // W', efTgt: 'Next target', efNote: 'Elliott Wave guidelines for study — not trading advice',
    efR2: 'W2 retraced {p}', efR3: 'W3 = {x}× W1', efR4: 'W4 retraced {p}', efR5: 'W5 = {x}× W1', efR5b: '{x}× (0→3)', efRB: 'B retraced {p} of A', efRC: 'C = {x}× A',
    efRX: 'X retraced {p} of W', efRY: 'Y = {x}× W', efRZ: 'Z = {x}× W', efRTri: '{b}/{a} = {x}', efFocusSet: 'Focus a count when you pick it',
    awBtn: 'Auto wave count', awOnMsg: 'Auto wave count on', awOffMsg: 'Auto wave count off', awBig: 'Large structure', awSmall: 'Small structure', awBoth: 'Both',
    awPrimary: 'Primary count', awAlt: 'Alternate', awShare: 'odds', awInval: 'Invalidation', awTgt: 'Next wave target', awNext: 'Outlook', awSave: 'Save as my drawing',
    awSaved: 'The count was saved as a drawing', awNote: 'Guidance from the system for study — not trading advice. Always check it yourself.', awNone: 'No count passes the rules here yet',
    awRules: 'Rules passed', awGuides: 'Guidelines', awPick: 'Tap to show this count on the chart', awHide: 'Hide the card', awShow: 'Wave count card', awBars: 'from the last {n} bars',
    aw_impDone: 'Impulse 1-2-3-4-5 complete', aw_impW5: 'Impulse — wave 5 in progress', aw_impW4: 'Impulse — wave 4 done, wave 5 next', aw_impW3: 'Impulse — wave 3 in progress',
    aw_impW2: 'Impulse — wave 2 done, wave 3 next', aw_zzDone: 'Zigzag A-B-C complete', aw_zzC: 'Zigzag — wave C in progress', aw_flatDone: 'Flat A-B-C complete', aw_triDone: 'Triangle A-B-C-D-E complete',
    clkH: 'Clock in the bottom-right corner', clkOff: 'Off', clkTime: 'Time', clkBoth: 'Time + date', dfH: 'Date format', dfLocal: '29 Nov 26', dfIso: '2026-11-29',
    grpStockUS: 'US stocks (daily closes)', grpStockTH: 'Thai stocks (daily closes)', grpWorker: 'Needs the price Worker', cStock: 'Stocks',
    needWorker: '{s} needs the price Worker first (see the README)', stkLoading: 'Loading the stock list…', stkMore: 'Type a name or ticker to find {n} more stocks',
    pvBtn: 'Data providers', pvNote: 'Where each market comes from, free or not, live or daily closes · OANDA works only with your Worker + token',
    pvBn: 'Binance · free, no sign-up · live', pvBnFx: 'Binance EUR/USDT (close to EUR/USD) · free · live',
    pvPaxg: 'Binance PAXG lined up with spot gold · free · live', pvOa: 'OANDA {i} through your Worker · free with a demo account · live 24/5',
    pvYh: 'Yahoo Finance through your Worker · free · may be delayed', pvEod: 'Daily closes from SPACEZ TERMINAL (Yahoo Finance) · free',
    pvNeed: 'No data yet · connect the price Worker first', pvSim: 'Simulated (no source reachable right now)', pvCanOa: 'OANDA possible via the Worker',
    srcStk: 'Daily closes (TERMINAL)', srcBnFx: 'Binance EUR/USDT (close to EUR/USD)', wkTag: 'Worker',
    histMore: 'Loaded {n} older bars', histAll: 'Every available bar is loaded', histLoad: 'Loading older bars…',
    indCol: 'Colour', indUp: 'Up', indDn: 'Down', indColReset: 'Default colours',
    symWheel: 'Two-finger scroll on the market name to step through markets'
  });

  /* ---------------- more markets ----------------
     Crypto: Binance (live). EURUSD: Binance EURUSDT (live, close to the real rate).
     src 'api' = only through the price Worker (Yahoo / OANDA). Stocks are added at run time from the TERMINAL data. */
  const MORE_SYMBOLS = [
    { id: 'EURUSD', oa: 'EUR_USD', nm: { en: 'EUR/USD', th: 'ยูโร/ดอลลาร์' }, full: { en: 'Euro / US dollar', th: 'ยูโร / ดอลลาร์สหรัฐ' }, cat: 'fx', src: 'binance', bn: 'EURUSDT', fxp: true, yh: 'EURUSD=X', ic: '€', col: '#5c8dff', dp: 5, ccy: 'USD', seed: 1.0937, vol: 0.07, vb: 900000 },
    { id: 'ADAUSDT', nm: { en: 'Cardano', th: 'คาร์ดาโน' }, full: { en: 'Cardano / TetherUS', th: 'คาร์ดาโน / USDT' }, cat: 'crypto', src: 'binance', bn: 'ADAUSDT', more: true, ic: 'A', col: '#3d7bff', dp: 4, ccy: 'USDT', seed: 0.1444, vol: 0.9, vb: 5000000 },
    { id: 'AVAXUSDT', nm: { en: 'Avalanche', th: 'อวาแลนช์' }, full: { en: 'Avalanche / TetherUS', th: 'อวาแลนช์ / USDT' }, cat: 'crypto', src: 'binance', bn: 'AVAXUSDT', more: true, ic: 'A', col: '#e84142', dp: 3, ccy: 'USDT', seed: 6.428, vol: 0.95, vb: 90000 },
    { id: 'LINKUSDT', nm: { en: 'Chainlink', th: 'เชนลิงก์' }, full: { en: 'Chainlink / TetherUS', th: 'เชนลิงก์ / USDT' }, cat: 'crypto', src: 'binance', bn: 'LINKUSDT', more: true, ic: 'L', col: '#2a5ada', dp: 3, ccy: 'USDT', seed: 9.015, vol: 0.9, vb: 90000 },
    { id: 'DOTUSDT', nm: { en: 'Polkadot', th: 'โพลคาดอท' }, full: { en: 'Polkadot / TetherUS', th: 'โพลคาดอท / USDT' }, cat: 'crypto', src: 'binance', bn: 'DOTUSDT', more: true, ic: 'D', col: '#e6007a', dp: 4, ccy: 'USDT', seed: 0.634, vol: 0.95, vb: 900000 },
    { id: 'LTCUSDT', nm: { en: 'Litecoin', th: 'ไลต์คอยน์' }, full: { en: 'Litecoin / TetherUS', th: 'ไลต์คอยน์ / USDT' }, cat: 'crypto', src: 'binance', bn: 'LTCUSDT', more: true, ic: 'Ł', col: '#a6a9aa', dp: 2, ccy: 'USDT', seed: 43.62, vol: 0.8, vb: 30000 },
    { id: 'BCHUSDT', nm: { en: 'Bitcoin Cash', th: 'บิตคอยน์แคช' }, full: { en: 'Bitcoin Cash / TetherUS', th: 'บิตคอยน์แคช / USDT' }, cat: 'crypto', src: 'binance', bn: 'BCHUSDT', more: true, ic: 'B', col: '#8dc351', dp: 2, ccy: 'USDT', seed: 209.7, vol: 0.8, vb: 9000 },
    { id: 'TRXUSDT', nm: { en: 'TRON', th: 'ทรอน' }, full: { en: 'TRON / TetherUS', th: 'ทรอน / USDT' }, cat: 'crypto', src: 'binance', bn: 'TRXUSDT', more: true, ic: 'T', col: '#ff060a', dp: 5, ccy: 'USDT', seed: 0.2997, vol: 0.6, vb: 9000000 },
    { id: 'TONUSDT', nm: { en: 'Toncoin', th: 'ทอนคอยน์' }, full: { en: 'Toncoin / TetherUS', th: 'ทอนคอยน์ / USDT' }, cat: 'crypto', src: 'binance', bn: 'TONUSDT', more: true, ic: 'T', col: '#0098ea', dp: 4, ccy: 'USDT', seed: 1.6, vol: 0.9, vb: 300000 },
    { id: 'SUIUSDT', nm: { en: 'Sui', th: 'ซุย' }, full: { en: 'Sui / TetherUS', th: 'ซุย / USDT' }, cat: 'crypto', src: 'binance', bn: 'SUIUSDT', more: true, ic: 'S', col: '#4da2ff', dp: 4, ccy: 'USDT', seed: 0.6506, vol: 1.1, vb: 900000 },
    { id: 'NEARUSDT', nm: { en: 'NEAR', th: 'เนียร์' }, full: { en: 'NEAR Protocol / TetherUS', th: 'NEAR / USDT' }, cat: 'crypto', src: 'binance', bn: 'NEARUSDT', more: true, ic: 'N', col: '#00c08b', dp: 3, ccy: 'USDT', seed: 2.924, vol: 1.0, vb: 300000 },
    { id: 'UNIUSDT', nm: { en: 'Uniswap', th: 'ยูนิสวอป' }, full: { en: 'Uniswap / TetherUS', th: 'ยูนิสวอป / USDT' }, cat: 'crypto', src: 'binance', bn: 'UNIUSDT', more: true, ic: 'U', col: '#ff007a', dp: 3, ccy: 'USDT', seed: 4.644, vol: 1.0, vb: 300000 },
    { id: 'AAVEUSDT', nm: { en: 'Aave', th: 'อาเว' }, full: { en: 'Aave / TetherUS', th: 'Aave / USDT' }, cat: 'crypto', src: 'binance', bn: 'AAVEUSDT', more: true, ic: 'A', col: '#b6509e', dp: 2, ccy: 'USDT', seed: 91.61, vol: 1.0, vb: 9000 },
    { id: 'XLMUSDT', nm: { en: 'Stellar', th: 'สเตลลาร์' }, full: { en: 'Stellar / TetherUS', th: 'สเตลลาร์ / USDT' }, cat: 'crypto', src: 'binance', bn: 'XLMUSDT', more: true, ic: 'X', col: '#c9d1d9', dp: 5, ccy: 'USDT', seed: 0.1229, vol: 0.85, vb: 9000000 },
    { id: 'HBARUSDT', nm: { en: 'Hedera', th: 'เฮเดรา' }, full: { en: 'Hedera / TetherUS', th: 'Hedera / USDT' }, cat: 'crypto', src: 'binance', bn: 'HBARUSDT', more: true, ic: 'H', col: '#8a8f98', dp: 5, ccy: 'USDT', seed: 0.05194, vol: 1.0, vb: 9000000 },
    { id: 'ATOMUSDT', nm: { en: 'Cosmos', th: 'คอสมอส' }, full: { en: 'Cosmos / TetherUS', th: 'Cosmos / USDT' }, cat: 'crypto', src: 'binance', bn: 'ATOMUSDT', more: true, ic: 'A', col: '#6f7390', dp: 3, ccy: 'USDT', seed: 1.173, vol: 1.0, vb: 300000 },
    { id: 'APTUSDT', nm: { en: 'Aptos', th: 'แอปทอส' }, full: { en: 'Aptos / TetherUS', th: 'Aptos / USDT' }, cat: 'crypto', src: 'binance', bn: 'APTUSDT', more: true, ic: 'A', col: '#2ed3b7', dp: 4, ccy: 'USDT', seed: 0.3732, vol: 1.1, vb: 900000 },
    { id: 'ARBUSDT', nm: { en: 'Arbitrum', th: 'อาร์บิทรัม' }, full: { en: 'Arbitrum / TetherUS', th: 'Arbitrum / USDT' }, cat: 'crypto', src: 'binance', bn: 'ARBUSDT', more: true, ic: 'A', col: '#28a0f0', dp: 4, ccy: 'USDT', seed: 0.1101, vol: 1.1, vb: 3000000 },
    { id: 'OPUSDT', nm: { en: 'Optimism', th: 'ออปติมิซึม' }, full: { en: 'Optimism / TetherUS', th: 'Optimism / USDT' }, cat: 'crypto', src: 'binance', bn: 'OPUSDT', more: true, ic: 'O', col: '#ff0420', dp: 4, ccy: 'USDT', seed: 0.0676, vol: 1.1, vb: 3000000 },
    { id: 'INJUSDT', nm: { en: 'Injective', th: 'อินเจคทีฟ' }, full: { en: 'Injective / TetherUS', th: 'Injective / USDT' }, cat: 'crypto', src: 'binance', bn: 'INJUSDT', more: true, ic: 'I', col: '#00a3ff', dp: 3, ccy: 'USDT', seed: 6.174, vol: 1.1, vb: 90000 },
    { id: 'FILUSDT', nm: { en: 'Filecoin', th: 'ไฟล์คอยน์' }, full: { en: 'Filecoin / TetherUS', th: 'Filecoin / USDT' }, cat: 'crypto', src: 'binance', bn: 'FILUSDT', more: true, ic: 'F', col: '#0090ff', dp: 4, ccy: 'USDT', seed: 0.5033, vol: 1.0, vb: 900000 },
    { id: 'ETCUSDT', nm: { en: 'Ethereum Classic', th: 'อีเธอเรียมคลาสสิก' }, full: { en: 'Ethereum Classic / TetherUS', th: 'ETC / USDT' }, cat: 'crypto', src: 'binance', bn: 'ETCUSDT', more: true, ic: 'E', col: '#33ca82', dp: 3, ccy: 'USDT', seed: 5.7, vol: 0.9, vb: 90000 },
    { id: 'SHIBUSDT', nm: { en: 'Shiba Inu', th: 'ชิบะ อินุ' }, full: { en: 'Shiba Inu / TetherUS', th: 'SHIB / USDT' }, cat: 'crypto', src: 'binance', bn: 'SHIBUSDT', more: true, ic: 'S', col: '#ffa409', dp: 8, ccy: 'USDT', seed: 0.00000355, vol: 1.0, vb: 9e11 },
    { id: 'PEPEUSDT', nm: { en: 'Pepe', th: 'เปเป้' }, full: { en: 'Pepe / TetherUS', th: 'PEPE / USDT' }, cat: 'crypto', src: 'binance', bn: 'PEPEUSDT', more: true, ic: 'P', col: '#4c9a2a', dp: 8, ccy: 'USDT', seed: 0.00000334, vol: 1.2, vb: 9e11 },
    // through the price Worker only (Yahoo, or OANDA once the Worker has a token)
    { id: 'XAGUSD', oa: 'XAG_USD', nm: { en: 'Silver', th: 'เงิน (Silver)' }, full: { en: 'Silver / US dollar', th: 'แร่เงิน / ดอลลาร์' }, cat: 'metal', src: 'api', yh: 'SI=F', ic: 'Ag', col: '#c0c6cf', dp: 3, ccy: 'USD', seed: 32, vol: 0.28, vb: 9000 },
    { id: 'XPTUSD', oa: 'XPT_USD', nm: { en: 'Platinum', th: 'แพลทินัม' }, full: { en: 'Platinum / US dollar', th: 'แพลทินัม / ดอลลาร์' }, cat: 'metal', src: 'api', yh: 'PL=F', ic: 'Pt', col: '#d9dee7', dp: 2, ccy: 'USD', seed: 980, vol: 0.25, vb: 3000 },
    { id: 'COPPER', oa: 'XCU_USD', nm: { en: 'Copper', th: 'ทองแดง' }, full: { en: 'Copper', th: 'ทองแดง' }, cat: 'metal', src: 'api', yh: 'HG=F', ic: 'Cu', col: '#c77b48', dp: 4, ccy: 'USD', seed: 4.5, vol: 0.25, vb: 9000 },
    { id: 'UKOIL', oa: 'BCO_USD', nm: { en: 'Brent Oil', th: 'น้ำมันเบรนท์' }, full: { en: 'Brent crude oil', th: 'น้ำมันดิบเบรนท์' }, cat: 'metal', src: 'api', yh: 'BZ=F', ic: 'Oil', col: '#8d6e63', dp: 2, ccy: 'USD', seed: 86, vol: 0.32, vb: 30000 },
    { id: 'NATGAS', oa: 'NATGAS_USD', nm: { en: 'Natural gas', th: 'ก๊าซธรรมชาติ' }, full: { en: 'Natural gas', th: 'ก๊าซธรรมชาติ' }, cat: 'metal', src: 'api', yh: 'NG=F', ic: 'Gas', col: '#4fc3f7', dp: 3, ccy: 'USD', seed: 3, vol: 0.6, vb: 30000 },
    { id: 'US30', oa: 'US30_USD', nm: { en: 'Dow Jones 30', th: 'ดาวโจนส์ 30' }, full: { en: 'Dow Jones Industrial Average', th: 'ดัชนีดาวโจนส์' }, cat: 'index', src: 'api', yh: '^DJI', ic: '30', col: '#5c6bc0', dp: 2, ccy: 'USD', seed: 44000, vol: 0.15, vb: 90000 },
    { id: 'DE40', oa: 'DE30_EUR', nm: { en: 'DAX 40', th: 'DAX 40 เยอรมนี' }, full: { en: 'Germany 40 (DAX)', th: 'ดัชนี DAX เยอรมนี' }, cat: 'index', src: 'api', yh: '^GDAXI', ic: 'DE', col: '#ffca28', dp: 2, ccy: 'EUR', seed: 23000, vol: 0.18, vb: 60000 },
    { id: 'UK100', oa: 'UK100_GBP', nm: { en: 'FTSE 100', th: 'FTSE 100 อังกฤษ' }, full: { en: 'UK 100 (FTSE)', th: 'ดัชนี FTSE 100' }, cat: 'index', src: 'api', yh: '^FTSE', ic: 'UK', col: '#26a69a', dp: 2, ccy: 'GBP', seed: 8800, vol: 0.15, vb: 60000 },
    { id: 'JP225', oa: 'JP225_USD', nm: { en: 'Nikkei 225', th: 'นิกเกอิ 225' }, full: { en: 'Japan 225 (Nikkei)', th: 'ดัชนีนิกเกอิ ญี่ปุ่น' }, cat: 'index', src: 'api', yh: '^N225', ic: 'JP', col: '#ef5350', dp: 2, ccy: 'JPY', seed: 40000, vol: 0.2, vb: 60000 },
    { id: 'HK50', oa: 'HK33_HKD', nm: { en: 'Hang Seng', th: 'ฮั่งเส็ง' }, full: { en: 'Hong Kong 50 (Hang Seng)', th: 'ดัชนีฮั่งเส็ง ฮ่องกง' }, cat: 'index', src: 'api', yh: '^HSI', ic: 'HK', col: '#ab47bc', dp: 2, ccy: 'HKD', seed: 25000, vol: 0.24, vb: 60000 },
    { id: 'GBPUSD', oa: 'GBP_USD', nm: { en: 'GBP/USD', th: 'ปอนด์/ดอลลาร์' }, full: { en: 'British pound / US dollar', th: 'ปอนด์ / ดอลลาร์สหรัฐ' }, cat: 'fx', src: 'api', yh: 'GBPUSD=X', ic: '£', col: '#7e57c2', dp: 5, ccy: 'USD', seed: 1.27, vol: 0.08, vb: 900000 },
    { id: 'USDJPY', oa: 'USD_JPY', nm: { en: 'USD/JPY', th: 'ดอลลาร์/เยน' }, full: { en: 'US dollar / Japanese yen', th: 'ดอลลาร์สหรัฐ / เยนญี่ปุ่น' }, cat: 'fx', src: 'api', yh: 'JPY=X', ic: '¥', col: '#e57373', dp: 3, ccy: 'JPY', seed: 150, vol: 0.09, vb: 900000 },
    { id: 'AUDUSD', oa: 'AUD_USD', nm: { en: 'AUD/USD', th: 'ดอลลาร์ออสซี่/ดอลลาร์' }, full: { en: 'Australian dollar / US dollar', th: 'ดอลลาร์ออสเตรเลีย / ดอลลาร์สหรัฐ' }, cat: 'fx', src: 'api', yh: 'AUDUSD=X', ic: 'A$', col: '#4db6ac', dp: 5, ccy: 'USD', seed: 0.66, vol: 0.09, vb: 900000 },
    { id: 'USDCHF', oa: 'USD_CHF', nm: { en: 'USD/CHF', th: 'ดอลลาร์/ฟรังก์' }, full: { en: 'US dollar / Swiss franc', th: 'ดอลลาร์สหรัฐ / ฟรังก์สวิส' }, cat: 'fx', src: 'api', yh: 'CHF=X', ic: 'Fr', col: '#ef5350', dp: 5, ccy: 'CHF', seed: 0.88, vol: 0.08, vb: 900000 },
    { id: 'USDCAD', oa: 'USD_CAD', nm: { en: 'USD/CAD', th: 'ดอลลาร์/ดอลลาร์แคนาดา' }, full: { en: 'US dollar / Canadian dollar', th: 'ดอลลาร์สหรัฐ / ดอลลาร์แคนาดา' }, cat: 'fx', src: 'api', yh: 'CAD=X', ic: 'C$', col: '#ff7043', dp: 5, ccy: 'CAD', seed: 1.38, vol: 0.07, vb: 900000 },
    { id: 'EURJPY', oa: 'EUR_JPY', nm: { en: 'EUR/JPY', th: 'ยูโร/เยน' }, full: { en: 'Euro / Japanese yen', th: 'ยูโร / เยนญี่ปุ่น' }, cat: 'fx', src: 'api', yh: 'EURJPY=X', ic: '€¥', col: '#9575cd', dp: 3, ccy: 'JPY', seed: 163, vol: 0.09, vb: 900000 },
    { id: 'GBPJPY', oa: 'GBP_JPY', nm: { en: 'GBP/JPY', th: 'ปอนด์/เยน' }, full: { en: 'British pound / Japanese yen', th: 'ปอนด์ / เยนญี่ปุ่น' }, cat: 'fx', src: 'api', yh: 'GBPJPY=X', ic: '£¥', col: '#ba68c8', dp: 3, ccy: 'JPY', seed: 192, vol: 0.1, vb: 900000 }
  ];
  MORE_SYMBOLS.forEach(S => { SYMBOLS.push(S); SYM[S.id] = S; });
  CATS.push({ k: 'stock', w: 'cStock' });
  GROUP_WORD.us = 'grpStockUS';
  GROUP_WORD.th = 'grpStockTH';

  /* ---------------- Fibonacci presets, grouped (general · motive · corrective · time) ---------------- */
  FIB_ALL.push(0.75, 1.25);
  FIB_ALL.sort((a, b) => a - b);
  Object.assign(FIB_COL, { 0.75: '#26a69a', 1.25: '#7e57c2' });
  const FIB_G = { basic: 'gen', full: 'gen', golden: 'gen', ebasic: 'gen', efull: 'gen', w2: 'mot', w4: 'mot', w5t: 'mot', w3t: 'mot', w5e: 'mot', w5x: 'mot', flatb: 'cor', tpc: 'cor', yt: 'cor' };
  FIB_PRESETS.forEach(p => { p.g = FIB_G[p.id] || 'gen'; });
  [
    { id: 'zzb', for: 'retr', g: 'cor', w: 'fpZzB', on: [0, 0.382, 0.5, 0.618, 0.786, 1] },
    { id: 'expb', for: 'retr', g: 'cor', w: 'fpExpB', on: [0, 1, 1.236, 1.382, 1.618] },
    { id: 'xw', for: 'retr', g: 'cor', w: 'fpXw', on: [0, 0.5, 0.618, 0.786, 1] },
    { id: 'trib', for: 'retr', g: 'cor', w: 'fpTriB', on: [0, 0.5, 0.618, 0.786, 1] },
    { id: 'w5ext', for: 'ext', g: 'mot', w: 'fpW5ext', on: [1, 1.618, 2.618] },
    { id: 'cflat', for: 'ext', g: 'cor', w: 'fpCflat', on: [1, 1.272, 1.382, 1.618] },
    { id: 'cexp', for: 'ext', g: 'cor', w: 'fpCexp', on: [1.272, 1.618, 2, 2.618] },
    { id: 'thrust', for: 'ext', g: 'cor', w: 'fpThrust', on: [0.75, 1, 1.25] },
    // time zones (the Fib time zone tool)
    { id: 'tseq', for: 'time', g: 'time', w: 'tzSeq', on: [0, 1, 2, 3, 5, 8, 13, 21, 34, 55, 89] },
    { id: 'tratio', for: 'time', g: 'time', w: 'tzRatio', on: [0, 0.382, 0.618, 1, 1.382, 1.618, 2, 2.618] },
    { id: 'teven', for: 'time', g: 'time', w: 'tzEven', on: [0, 1, 2, 3, 4, 5, 6, 7, 8] }
  ].forEach(p => FIB_PRESETS.push(p));
  // nicer order inside each group
  const FIB_ORDER = ['basic', 'golden', 'full', 'w2', 'w4', 'w5t', 'zzb', 'flatb', 'expb', 'xw', 'trib', 'ebasic', 'efull', 'w3t', 'w5e', 'w5x', 'w5ext', 'tpc', 'cflat', 'cexp', 'yt', 'thrust', 'tseq', 'tratio', 'teven'];
  FIB_PRESETS.sort((a, b) => FIB_ORDER.indexOf(a.id) - FIB_ORDER.indexOf(b.id));
  const FIB_GROUPS = [{ k: 'gen', w: 'fgGen' }, { k: 'mot', w: 'fgMot' }, { k: 'cor', w: 'fgCor' }, { k: 'time', w: 'fgTime' }];
  const TZ_ALL = [0, 0.382, 0.5, 0.618, 1, 1.272, 1.382, 1.618, 2, 2.618, 3, 4, 4.236, 5, 6, 7, 8, 13, 21, 34, 55, 89, 144];
  Object.assign(FIB_TAG, { zzb: 'B', expb: 'B', xw: 'X', w5ext: 'W5', cflat: 'C', cexp: 'C', thrust: 'T' });
  Object.assign(FIB_PURPOSE, {
    zzb: { th: 'คลื่น B ของ Zigzag มักย่อ 38.2–78.6% ของ A (บ่อยสุด 50–61.8%) และห้ามเกิน 100%', en: 'Wave B of a zigzag usually retraces 38.2–78.6% of A (most often 50–61.8%) and never more than 100%', h: { th: 'ลากจากต้นคลื่น A ไปปลายคลื่น A', en: 'drag from the start to the end of wave A' } },
    expb: { th: 'Expanded Flat: คลื่น B เกินจุดเริ่ม A ไป 123.6–138.2% (บางครั้งถึง 161.8%)', en: 'Expanded flat: wave B goes past the start of A, to 123.6–138.2% (sometimes 161.8%)', h: { th: 'ลากจากต้นคลื่น A ไปปลายคลื่น A', en: 'drag from the start to the end of wave A' } },
    xw: { th: 'คลื่น X ใน WXY มักย่อ 50–78.6% ของ W', en: 'Wave X in a WXY usually retraces 50–78.6% of W', h: { th: 'ลากจากต้นคลื่น W ไปปลายคลื่น W', en: 'drag from the start to the end of wave W' } },
    trib: { th: 'Triangle: แต่ละขามักยาว 61.8–78.6% ของขาก่อนหน้า', en: 'Triangle: each leg is often 61.8–78.6% of the leg before it', h: { th: 'ลากจากต้นไปปลายของขาก่อนหน้า', en: 'drag from the start to the end of the previous leg' } },
    w5ext: { th: 'คลื่น 5 ยืดตัว: มักยาว 1.0–1.618 เท่าของระยะ 0→3 วัดจากปลายคลื่น 4', en: 'Extended wave 5: often 1.0–1.618 times the 0→3 distance, measured from the end of wave 4', h: { th: 'จุด 1 ต้นคลื่น 1 · จุด 2 ปลายคลื่น 3 · จุด 3 ปลายคลื่น 4', en: 'point 1 start of wave 1 · point 2 end of wave 3 · point 3 end of wave 4' } },
    cflat: { th: 'Flat ปกติ: คลื่น C มักยาว 100–138.2% ของ A (เลยปลาย A ไปเล็กน้อย)', en: 'Regular flat: wave C is often 100–138.2% of A (a little past the end of A)', h: { th: 'จุด 1 ต้น A · จุด 2 ปลาย A · จุด 3 ปลาย B', en: 'point 1 start of A · point 2 end of A · point 3 end of B' } },
    cexp: { th: 'Expanded Flat: คลื่น C มักยาว 161.8% ของ A (บางครั้ง 261.8%)', en: 'Expanded flat: wave C is often 161.8% of A (sometimes 261.8%)', h: { th: 'จุด 1 ต้น A · จุด 2 ปลาย A · จุด 3 ปลาย B', en: 'point 1 start of A · point 2 end of A · point 3 end of B' } },
    thrust: { th: 'แรงพุ่งหลัง Triangle จบ: มักยาวใกล้เคียงความกว้างส่วนที่กว้างที่สุด (ขา A) 75–125%', en: 'The thrust after a triangle is often about as long as its widest part (leg A), 75–125%', h: { th: 'จุด 1 ต้น A · จุด 2 ปลาย A · จุด 3 ปลาย E', en: 'point 1 start of A · point 2 end of A · point 3 end of E' } },
    tseq: { th: 'เส้นเวลาตามเลขฟีโบนัชชี นับจากจุดเริ่ม: 1 · 2 · 3 · 5 · 8 · 13 … รอบ', en: 'Time lines on Fibonacci numbers from the start: 1 · 2 · 3 · 5 · 8 · 13 … cycles', h: { th: 'จุด 1 = จุดเริ่มนับ · จุด 2 = ความยาว 1 รอบ', en: 'point 1 = start · point 2 = one cycle long' } },
    tratio: { th: 'สัดส่วนเวลา: ช่วงเวลาถัดไปมักยาว 0.618 · 1 · 1.618 เท่าของช่วงที่วัด', en: 'Time ratios: the next swing often lasts 0.618 · 1 · 1.618 times the measured one', h: { th: 'ลากจากต้นไปปลายของคลื่นที่ใช้วัดเวลา', en: 'drag from the start to the end of the wave you measure' } },
    teven: { th: 'รอบเท่ากัน: เส้นเวลาทุก ๆ 1 รอบ ใช้หาวงจรเวลา', en: 'Equal cycles: a time line every cycle, for spotting time cycles', h: { th: 'จุด 1 = จุดเริ่ม · จุด 2 = ความยาว 1 รอบ', en: 'point 1 = start · point 2 = one cycle long' } }
  });
  TOOLS.fibtime.fib = 'time';

  /* ---------------- price label effects (version 3.1: luxury set; rainbow / galaxy retired) ---------------- */
  const FX_LIST = ['none', 'glow', 'metal', 'glass', 'line', 'ribbon', 'sheen', 'pulse'];
  const FX_OLD = { rainbow: 'sheen', galaxy: 'glass', rain: 'sheen', gal: 'glass' };
  function fxKey(k) { return FX_OLD[k] || (FX_LIST.indexOf(k) >= 0 ? k : null); }
  const LUX_COL = ['#e6c27a', '#f5d78e', '#e8a598', '#d9dee7', '#9fb4c7', '#2ecc9a', '#4a7dff', '#8b5cf6', '#e0475b', '#ffffff'];
  // the built-in price label templates get the new effects
  LABEL_TPL.forEach(tp => { if (FX_OLD[tp.fx]) tp.fx = FX_OLD[tp.fx]; });

  // line icons added in 3.1
  Object.assign(ICON, {
    autowave: '<path d="M3 17l4-8 3 5 4-9 3 6 4-4"/><circle cx="19.5" cy="4.5" r="1.6"/><path d="M19.5 1.6v1M19.5 6.4v1M16.6 4.5h1M21.4 4.5h1"/>',
    focus: '<path d="M4 9V5a1 1 0 011-1h4M15 4h4a1 1 0 011 1v4M20 15v4a1 1 0 01-1 1h-4M9 20H5a1 1 0 01-1-1v-4"/><circle cx="12" cy="12" r="2.6"/>',
    swap: '<path d="M7 4L3 8l4 4M3 8h14M17 20l4-4-4-4M21 16H7"/>',
    clock2: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
    chev: '<path d="M8 10l4 4 4-4"/>'
  });

  /* ===================================================================
     2d. VERSION 3.2 — words, gold feeds, Fibonacci how-to + auto placing, price-label words
     =================================================================== */
  Object.assign(I18N.th, {
    // projections from the owner's own counts
    awBtn2: 'ผู้ช่วยคลื่น (เป้า · ตรวจโครงสร้าง)', awMine: 'จากคลื่นที่ฉันนับ', awSys: 'ระบบนับเอง', awSysOn: 'แสดงการนับของระบบด้วย',
    awMineNone: 'ยังไม่มีคลื่นที่นับไว้บนไทม์เฟรมนี้ — วางป้ายคลื่น 1-2-3-4-5 หรือ A-B-C แล้วระบบจะคำนวณเป้าให้',
    awNow: 'ตอนนี้', awWait: 'รอคลื่น', pjCap5s: 'เพดาน W5', awPin: 'ปักหมุดเป้าไว้บนกราฟ', awPinned: 'ปักหมุดแล้ว', awShowOnChart: 'ดูบนกราฟ', awWarn: 'ผิดกฎ', awNote2: 'ข้อสังเกต',
    awInner: 'โครงสร้างภายใน', awInnerFew: '{w}: แท่งน้อยเกินไป ลองดูไทม์เฟรมย่อย', awInner5: '{w}: ข้างในมี {n} ช่วง ✓ แบบคลื่นแรงส่ง', awInner3: '{w}: ข้างในมี {n} ช่วง ✓ แบบคลื่นปรับฐาน',
    awInnerOdd5: '{w}: ข้างในมี {n} ช่วง — คลื่นแรงส่งควรแบ่งเป็น 5', awInnerOdd3: '{w}: ข้างในมี {n} ช่วง — คลื่นปรับฐานควรแบ่งเป็น 3', awInner1: '{w}: เป็นช่วงเดียว (ดูไทม์เฟรมย่อย)',
    awBroke: 'ราคาตอนนี้ {px} หลุดจุดยกเลิก {iv} แล้ว — การนับนี้ใช้ไม่ได้', awDist: 'ราคาตอนนี้ห่างจากโซนเป้า {p}', awInZone: 'ราคาอยู่ในโซนเป้าแล้ว',
    pjW2: 'โซน W2 (ย่อ 50–61.8%)', pjW3: 'เป้า W3 (1.618–2.618 × W1)', pjW4: 'โซน W4 (ย่อ 23.6–38.2%)', pjW5: 'เป้า W5 (= W1 · 0.618 × 0→3)', pjAfter: 'โซนปรับฐานหลังจบ 5 (38.2–61.8%)',
    pjB: 'โซน B (ย่อ 50–61.8% ของ A)', pjC: 'เป้า C (1.0–1.618 × A)', pjAfterC: 'โซนย้อนกลับหลังจบ C (61.8–100%)', pjX: 'โซน X (ย่อ 50–78.6% ของ W)', pjY: 'เป้า Y (0.618–1.0 × W)', pjZ: 'เป้า Z (0.618–1.0 × W)',
    pjTri: 'ขาถัดไป (61.8–78.6% ของขาก่อน)', pjThrust: 'แรงพุ่งหลัง Triangle (≈ ความกว้าง A)', pjCap5: 'เพดาน W5 = ยาวไม่เกิน W3 (W3 สั้นกว่า W1)', pjInv: 'จุดยกเลิก',
    // focus fib
    efFibPick: 'Fibonacci ของคลื่น', efFibHint: 'แตะป้ายคลื่นเพื่อดู Fibonacci ของคลื่นนั้น', efFibNone: 'คลื่นแรกไม่มีคลื่นให้เทียบ',
    // fib how-to + auto
    fibPreH: 'ชุดที่จะวาง', fibAuto: 'วางให้จากคลื่นที่นับ', fibAutoNone: 'ยังไม่มีคลื่นที่นับไว้ที่ใช้กับชุดนี้ได้', fibAutoDone: 'วาง {n} จากคลื่นที่นับแล้ว',
    fibPt: 'จุด {i}/{n}: {s}', foSnap: 'ดูดราคาเข้าจุดสูง/ต่ำของแท่ง', fibHowH: 'วิธีวาง',
    // drawing
    keepDraw: 'วาดต่อเนื่อง', keepOn: 'วาดต่อเนื่อง: เปิด (คลิกขวาหรือแตะสองนิ้ว = หยุด)', keepOff: 'วาดต่อเนื่อง: ปิด',
    triOff: 'ไม่แสดง', triShort: 'A–C · B–D พอดี', triExt: 'ต่ออีกนิด', triLinesM: 'เส้นกรอบ Triangle: {m}',
    scaleBack: 'กราฟเลื่อนหลุดจอ — พากลับมาที่ราคาแล้ว',
    // gold feeds
    goldNote: 'XAUUSD = สปอต (PAXG ปรับราคา) · XAUT = โทเคนทอง Tether · GC = ฟิวเจอร์ส COMEX · OANDA = ราคาโบรกเกอร์'
  });
  Object.assign(I18N.en, {
    awBtn2: 'Wave assistant (targets · structure check)', awMine: 'From my counts', awSys: 'System count', awSysOn: 'Also show the system\'s own count',
    awMineNone: 'No count on this timeframe yet — place a 1-2-3-4-5 or A-B-C and the targets are worked out for you',
    awNow: 'Now', awWait: 'waiting for wave', pjCap5s: 'W5 cap', awPin: 'Pin the target on the chart', awPinned: 'Pinned', awShowOnChart: 'Show on chart', awWarn: 'Rule broken', awNote2: 'Note',
    awInner: 'Inside the waves', awInnerFew: '{w}: too few bars, check a lower timeframe', awInner5: '{w}: {n} swings inside ✓ like a motive wave', awInner3: '{w}: {n} swings inside ✓ like a correction',
    awInnerOdd5: '{w}: {n} swings inside — a motive wave should split into 5', awInnerOdd3: '{w}: {n} swings inside — a correction should split into 3', awInner1: '{w}: a single swing (check a lower timeframe)',
    awBroke: 'Price {px} has broken the invalidation {iv} — this count no longer works', awDist: 'Price is {p} away from the target zone', awInZone: 'Price is inside the target zone',
    pjW2: 'W2 zone (50–61.8% retrace)', pjW3: 'W3 target (1.618–2.618 × W1)', pjW4: 'W4 zone (23.6–38.2% retrace)', pjW5: 'W5 target (= W1 · 0.618 × 0→3)', pjAfter: 'Correction after 5 (38.2–61.8%)',
    pjB: 'B zone (50–61.8% of A)', pjC: 'C target (1.0–1.618 × A)', pjAfterC: 'Retrace after C (61.8–100%)', pjX: 'X zone (50–78.6% of W)', pjY: 'Y target (0.618–1.0 × W)', pjZ: 'Z target (0.618–1.0 × W)',
    pjTri: 'Next leg (61.8–78.6% of the last)', pjThrust: 'Thrust after the triangle (≈ width of A)', pjCap5: 'W5 cap = no longer than W3 (W3 is shorter than W1)', pjInv: 'Invalidation',
    efFibPick: 'Fibonacci of wave', efFibHint: 'Tap a wave label to see its Fibonacci', efFibNone: 'The first wave has nothing to compare with',
    fibPreH: 'Set to draw', fibAuto: 'Place it from my count', fibAutoNone: 'No count yet that this set can use', fibAutoDone: '{n} placed from your count',
    fibPt: 'Point {i}/{n}: {s}', foSnap: 'Snap prices to the bar high / low', fibHowH: 'How to place',
    keepDraw: 'Keep drawing', keepOn: 'Keep drawing: on (right-click or two-finger tap = stop)', keepOff: 'Keep drawing: off',
    triOff: 'Hidden', triShort: 'A–C · B–D only', triExt: 'A little longer', triLinesM: 'Triangle lines: {m}',
    scaleBack: 'The chart had slid off screen — brought back to the price',
    goldNote: 'XAUUSD = spot (PAXG adjusted) · XAUT = Tether gold token · GC = COMEX futures · OANDA = broker price'
  });

  // ---------- more gold feeds (like the several XAUUSD charts on TradingView) ----------
  [
    { id: 'XAUTUSD', nm: { en: 'Gold · XAUT', th: 'ทองคำ · XAUT' }, full: { en: 'Tether Gold token (Binance, live)', th: 'โทเคนทอง Tether (Binance สด)' }, cat: 'metal', src: 'binance', bn: 'XAUTUSDT', ic: 'Au', col: '#e6c27a', dp: 2, ccy: 'USDT', seed: 3650, vol: 0.16, vb: 900 },
    { id: 'GC1', nm: { en: 'Gold futures', th: 'ทองฟิวเจอร์ส' }, full: { en: 'COMEX gold futures (GC)', th: 'ทองฟิวเจอร์ส COMEX (GC)' }, cat: 'metal', src: 'api', yh: 'GC=F', ic: 'GC', col: '#d4a72c', dp: 1, ccy: 'USD', seed: 3660, vol: 0.16, vb: 9000 },
    { id: 'XAUUSD_OANDA', oa: 'XAU_USD', nm: { en: 'Gold · OANDA', th: 'ทองคำ · OANDA' }, full: { en: 'Gold spot, OANDA broker price', th: 'ทองสปอต ราคาโบรกเกอร์ OANDA' }, cat: 'metal', src: 'api', yh: 'GC=F', ic: 'OA', col: '#f5b942', dp: 2, ccy: 'USD', seed: 3650, vol: 0.16, vb: 9000 }
  ].forEach(S => {
    // gold sits together at the top of the metals
    const at = SYMBOLS.findIndex(x => x.id === 'XAUUSD');
    SYMBOLS.splice(at + 1, 0, S);
    SYM[S.id] = S;
  });

  // ---------- Fibonacci: what each point of a set is, and where it comes from in an Elliott count ----------
  // k = which count it reads (imp = 1-2-3-4-5, abc, tri, wxy, any = the last waves of any count), i = the pivots used
  const FIB_MAP = {
    basic: { k: 'any', i: [-2, -1] }, golden: { k: 'any', i: [-2, -1] }, full: { k: 'any', i: [-2, -1] },
    w2: { k: 'imp', i: [0, 1] }, w4: { k: 'imp', i: [2, 3] }, w5t: { k: 'imp', i: [3, 4] },
    zzb: { k: 'abc', i: [0, 1] }, flatb: { k: 'abc', i: [0, 1] }, expb: { k: 'abc', i: [0, 1] }, xw: { k: 'wxy', i: [0, 1] }, trib: { k: 'tri', i: [-2, -1] },
    ebasic: { k: 'any', i: [-3, -2, -1] }, efull: { k: 'any', i: [-3, -2, -1] },
    w3t: { k: 'imp', i: [0, 1, 2] }, w5e: { k: 'imp', i: [0, 1, 4] }, w5x: { k: 'imp', i: [0, 3, 4] }, w5ext: { k: 'imp', i: [0, 3, 4] },
    tpc: { k: 'abc', i: [0, 1, 2] }, cflat: { k: 'abc', i: [0, 1, 2] }, cexp: { k: 'abc', i: [0, 1, 2] }, yt: { k: 'wxy', i: [0, 1, 2] }, thrust: { k: 'tri', i: [0, 1, 5] },
    tseq: { k: 'imp', i: [0, 1] }, teven: { k: 'imp', i: [0, 1] }, tratio: { k: 'any', i: [-2, -1] }
  };
  const S2 = (th, en) => ({ th, en });
  const FIB_STEPS = {
    retr: [S2('100% · ต้นคลื่นที่วัด', '100% · start of the wave you measure'), S2('0% · ปลายคลื่นที่วัด', '0% · end of the wave you measure')],
    w2: [S2('100% · ต้นคลื่น 1 (จุด 0)', '100% · start of wave 1 (point 0)'), S2('0% · ปลายคลื่น 1', '0% · end of wave 1')],
    w4: [S2('100% · ต้นคลื่น 3 (ปลายคลื่น 2)', '100% · start of wave 3 (end of wave 2)'), S2('0% · ปลายคลื่น 3', '0% · end of wave 3')],
    w5t: [S2('100% · ต้นคลื่น 4 (ปลายคลื่น 3)', '100% · start of wave 4 (end of wave 3)'), S2('0% · ปลายคลื่น 4', '0% · end of wave 4')],
    zzb: [S2('100% · ต้นคลื่น A', '100% · start of wave A'), S2('0% · ปลายคลื่น A', '0% · end of wave A')],
    xw: [S2('100% · ต้นคลื่น W', '100% · start of wave W'), S2('0% · ปลายคลื่น W', '0% · end of wave W')],
    trib: [S2('100% · ต้นขาก่อนหน้า', '100% · start of the previous leg'), S2('0% · ปลายขาก่อนหน้า', '0% · end of the previous leg')],
    ext: [S2('ต้นคลื่นที่ใช้วัด', 'start of the wave you measure'), S2('ปลายคลื่นที่ใช้วัด', 'end of the wave you measure'), S2('จุดเริ่มของคลื่นใหม่', 'where the new wave starts')],
    w3t: [S2('ต้นคลื่น 1 (จุด 0)', 'start of wave 1 (point 0)'), S2('ปลายคลื่น 1', 'end of wave 1'), S2('ปลายคลื่น 2 → เป้า W3 วัดจากตรงนี้', 'end of wave 2 → the W3 target is measured from here')],
    w5e: [S2('ต้นคลื่น 1 (จุด 0)', 'start of wave 1 (point 0)'), S2('ปลายคลื่น 1', 'end of wave 1'), S2('ปลายคลื่น 4 → เป้า W5 วัดจากตรงนี้', 'end of wave 4 → the W5 target is measured from here')],
    w5x: [S2('ต้นคลื่น 1 (จุด 0)', 'start of wave 1 (point 0)'), S2('ปลายคลื่น 3', 'end of wave 3'), S2('ปลายคลื่น 4 → เป้า W5 วัดจากตรงนี้', 'end of wave 4 → the W5 target is measured from here')],
    tpc: [S2('ต้นคลื่น A', 'start of wave A'), S2('ปลายคลื่น A', 'end of wave A'), S2('ปลายคลื่น B → เป้า C วัดจากตรงนี้', 'end of wave B → the C target is measured from here')],
    yt: [S2('ต้นคลื่น W', 'start of wave W'), S2('ปลายคลื่น W', 'end of wave W'), S2('ปลายคลื่น X → เป้า Y วัดจากตรงนี้', 'end of wave X → the Y target is measured from here')],
    thrust: [S2('ต้นขา A', 'start of leg A'), S2('ปลายขา A', 'end of leg A'), S2('ปลายขา E → แรงพุ่งวัดจากตรงนี้', 'end of leg E → the thrust is measured from here')],
    time: [S2('จุดเริ่มนับ (เช่น ต้นคลื่น 1)', 'where counting starts (e.g. the start of wave 1)'), S2('ยาว 1 รอบ (เช่น ปลายคลื่น 1)', 'one cycle long (e.g. the end of wave 1)')],
    tratio: [S2('ต้นคลื่นที่ใช้วัดเวลา', 'start of the wave you time'), S2('ปลายคลื่นที่ใช้วัดเวลา', 'end of the wave you time')]
  };
  Object.assign(FIB_STEPS, { flatb: FIB_STEPS.zzb, expb: FIB_STEPS.zzb, w5ext: FIB_STEPS.w5x, cflat: FIB_STEPS.tpc, cexp: FIB_STEPS.tpc, tseq: FIB_STEPS.time, teven: FIB_STEPS.time });
  function fibSteps(type, purpose) {
    const kind = TOOLS[type].fib;
    return FIB_STEPS[purpose] || (kind === 'ext' ? FIB_STEPS.ext : kind === 'time' ? FIB_STEPS.time : FIB_STEPS.retr);
  }

  // ---------- price label words (Invalidation, Key Level, targets …) ----------
  const PL_PRESETS = [
    { t: 'Invalidation', c: '#f23645' }, { t: 'W.C Invalid', c: '#f23645' }, { t: 'Key Level', c: '#f5b942' }, { t: 'KEY SUPPORT', c: '#22ab94' }, { t: 'KEY RESISTANCE', c: '#f23645' },
    { t: 'Target W3', c: '#26c6da' }, { t: 'Target W5', c: '#26c6da' }, { t: 'Target C', c: '#a78bfa' }, { t: 'Target Y', c: '#a78bfa' }, { t: 'End of W4?', c: '#a78bfa' }, { t: 'Top W5?', c: '#a78bfa' },
    { t: 'Entry', c: '#2f7bff' }, { t: 'TP', c: '#22ab94' }, { t: 'SL', c: '#f23645' }, { t: 'Confirm Level', c: '#26c6da' }, { t: 'Bullish Level', c: '#22ab94' }, { t: 'Bearish Level', c: '#f23645' },
    { t: 'Breakout', c: '#22ab94' }, { t: 'Retest', c: '#9aa4b5' }, { t: 'Liquidity', c: '#26c6da' }, { t: 'ATH', c: '#f5b942' }
  ];
  TOOLS.plabel.presets = 'pl';

  Object.assign(ICON, {
    loop: '<path d="M4 12a8 8 0 0113.7-5.6L20 9"/><path d="M20 4v5h-5"/><path d="M20 12a8 8 0 01-13.7 5.6L4 15"/><path d="M4 20v-5h5"/>',
    pin: '<path d="M9 4h6l-1 6 3 3H7l3-3z"/><path d="M12 13v7"/>'
  });

  /* ===================================================================
     3. HELPERS
     =================================================================== */
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const pad = n => (n < 10 ? '0' : '') + n;
  function esc(s) {
    return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }
  function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function isIOS() {
    return /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  }
  function isStandalone() {
    return (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;
  }
  function isPhone() { return window.innerWidth <= 760; }
  function fetchT(url, ms, allowCache) {
    const c = new AbortController();
    const id = setTimeout(() => c.abort(), ms || 8000);
    return fetch(url, { signal: c.signal, cache: allowCache ? 'default' : 'no-store' }).finally(() => clearTimeout(id));
  }
  function isHex(c) { return typeof c === 'string' && /^#[0-9a-f]{6}$/i.test(c); }
  function icText(hex) {
    if (!isHex(hex)) return '#111111';
    const n = parseInt(hex.slice(1), 16);
    const r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
    return (0.299 * r + 0.587 * g + 0.114 * b) / 255 > 0.6 ? '#111111' : '#ffffff';
  }
  function rgba(hex, a) {
    if (!isHex(hex)) return 'rgba(255,255,255,' + a + ')';
    const n = parseInt(hex.slice(1), 16);
    return 'rgba(' + ((n >> 16) & 255) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')';
  }

  // numbers
  function dpOf(S, v) {
    if (S && S.dp != null) return S.dp;
    const a = Math.abs(v);
    return a >= 10 ? 2 : a >= 1 ? 3 : a >= 0.1 ? 4 : a >= 0.01 ? 5 : 6;
  }
  function fmtN(v, dp) {
    if (v == null || !isFinite(v)) return '—';
    return v.toLocaleString('en-US', { minimumFractionDigits: dp, maximumFractionDigits: dp });
  }
  function fmtPx(S, v) { return fmtN(v, dpOf(S, v)); }
  function fmtPct(v) {
    if (v == null || !isFinite(v)) return '—';
    return (v >= 0 ? '+' : '−') + Math.abs(v).toFixed(2) + '%';
  }
  function fmtChg(S, v) {
    if (v == null || !isFinite(v)) return '—';
    return (v >= 0 ? '+' : '−') + fmtN(Math.abs(v), dpOf(S, v));
  }
  function fmtVol(v) {
    if (v == null || !isFinite(v)) return '—';
    const a = Math.abs(v);
    if (a >= 1e9) return (v / 1e9).toFixed(2) + 'B';
    if (a >= 1e6) return (v / 1e6).toFixed(2) + 'M';
    if (a >= 1e3) return (v / 1e3).toFixed(2) + 'K';
    return v.toFixed(a < 10 ? 2 : 0);
  }
  function fmtRatio(v) {
    if (!isFinite(v)) return '—';
    return (Math.round(v * 1000) / 1000).toString();
  }
  function fmtLv(v) { return String(Math.round(v * 1000) / 1000); }

  // dates (device's local time)
  const MON = {
    th: ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'],
    en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
  };
  function fmtDate(sec, withTime) {
    const d = new Date(sec * 1000);
    let s = ST && ST.dfmt === 'iso'
      ? d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate())
      : d.getDate() + ' ' + MON[lang()][d.getMonth()] + ' ' + d.getFullYear();
    if (withTime) s += ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes());
    return s;
  }
  function fmtAgo(ms) {
    const d = new Date(ms);
    const now = new Date();
    if (d.toDateString() === now.toDateString()) return pad(d.getHours()) + ':' + pad(d.getMinutes());
    return d.getDate() + ' ' + MON[lang()][d.getMonth()];
  }
  function fmtSpan(sec) {
    const d = Math.floor(sec / 86400), h = Math.floor((sec % 86400) / 3600), m = Math.floor((sec % 3600) / 60);
    const L = lang() === 'th' ? ['วัน', 'ชม.', 'นาที'] : ['d', 'h', 'm'];
    const out = [];
    if (d) out.push(d + (lang() === 'th' ? ' ' : '') + L[0]);
    if (h && d < 30) out.push(h + (lang() === 'th' ? ' ' : '') + L[1]);
    if (m && !d) out.push(m + (lang() === 'th' ? ' ' : '') + L[2]);
    return out.join(' ') || '0';
  }

  // seeded random numbers (the simulator gives the same history on every device and every reload)
  function hash32(str) {
    let h = 2166136261 >>> 0;
    for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
  function mix(a, b) {
    let h = (a ^ Math.imul(b | 0, 0x9E3779B1)) >>> 0;
    h ^= h >>> 16; h = Math.imul(h, 0x85ebca6b);
    h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35);
    h ^= h >>> 16;
    return h >>> 0;
  }
  function rng(seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      let x = a;
      x = Math.imul(x ^ (x >>> 15), x | 1);
      x ^= x + Math.imul(x ^ (x >>> 7), x | 61);
      return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
    };
  }
  function gauss(r) {
    let u = r();
    if (u < 1e-12) u = 1e-12;
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * r());
  }
  function gaussM() { return gauss(Math.random); }

  const measureCtx = document.createElement('canvas').getContext('2d');
  function textW(text, font) { measureCtx.font = font; return measureCtx.measureText(text).width; }

  // calendar buckets: weeks start Monday 00:00 UTC, months on the 1st (same as Binance)
  function bucketStart(tf, sec) {
    if (tf.id === '1W') { const off = 4 * 86400; return Math.floor((sec - off) / 604800) * 604800 + off; }
    if (tf.id === '1M') { const d = new Date(sec * 1000); return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1) / 1000; }
    return Math.floor(sec / tf.s) * tf.s;
  }
  function bucketNext(tf, start) {
    if (tf.id === '1M') { const d = new Date(start * 1000); return Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1) / 1000; }
    return start + (tf.id === '1W' ? 604800 : tf.s);
  }
  function bucketPrev(tf, start) {
    if (tf.id === '1M') { const d = new Date(start * 1000); return Date.UTC(d.getUTCFullYear(), d.getUTCMonth() - 1, 1) / 1000; }
    return start - (tf.id === '1W' ? 604800 : tf.s);
  }

  /* ===================================================================
     4. SAVING — LocalStorage autosave + .spz export / import
     =================================================================== */
  let ST = null;
  function defaults() {
    return {
      v: 2, symbol: 'XAUUSD', tf: '1H', lang: 'th', tab: 'home', homeCat: 'all',
      magnet: 'weak', lock: false, deg: 'int', wtpl: 'all', ewGuide: true,
      ctype: 'bars', lookId: 'black', look: clone(LOOKS.black), scale: { auto: true, mode: 0 },
      ind: clone(DEF_IND),
      watch: ['XAUUSD', 'BTCUSDT', 'ETHUSDT', 'SPX500', 'SET', 'USDTHB'],
      fav: DEF_FAV.slice(),
      ctabs: [{ s: 'XAUUSD', tf: '1H' }], cti: 0,
      drawings: {},
      dsets: dsDefaults(),
      // version 3
      ewLines: 'off', ewSize: 'sm', countdown: true, bgArt: 'none',
      leg: { sym: true, ohlc: true, chg: true, vol: true, ind: true, src: false },
      myTpl: {}, tdef: {}, favPos: null, lay: '1', profile: { name: '' },
      share: { theme: 'pro', ind: true, draw: true, head: true, ratio: 'auto' },
      focus: null,
      // version 3.1
      ewFocus: true, aw: { on: false, size: 'both', card: true }, clock: 'both', dfmt: 'local', stk: {},
      // version 3.2
      keepDraw: false, fibPre: { fib: 'basic', fibext: 'w3t', fibtime: 'tseq' },
      // version 3.3: hugging the iPhone Dynamic Island is now a choice (off: the capsule sits under the status bar)
      diHug: false,
      pvShow: false,
      savedAt: 0
    };
  }
  function loadState() {
    const d = defaults();
    let s = null;
    try { s = JSON.parse(localStorage.getItem(LS_KEY) || 'null'); } catch (e) { s = null; }
    if (s && typeof s === 'object') {
      stkMetaApply(s.stk);
      if (SYM[s.symbol]) d.symbol = s.symbol;
      if (TF[s.tf]) d.tf = s.tf;
      if (s.lang === 'en' || s.lang === 'th') d.lang = s.lang;
      if (['home', 'watch', 'chart', 'menu'].indexOf(s.tab) >= 0) d.tab = s.tab;
      if (CATS.some(c => c.k === s.homeCat)) d.homeCat = s.homeCat;
      if (s.magnet === true) d.magnet = 'weak';
      else if (s.magnet === false) d.magnet = 'off';
      else if (['off', 'weak', 'strong', 'pivot'].indexOf(s.magnet) >= 0) d.magnet = s.magnet;
      d.lock = !!s.lock;
      if (DEG[s.deg]) d.deg = s.deg;
      if (s.wtpl === 'all' || WTPL.some(w => w.id === s.wtpl)) d.wtpl = s.wtpl;
      d.ewGuide = s.ewGuide !== false;
      if (CTYPES.some(c => c.k === s.ctype)) d.ctype = s.ctype;
      if (LOOKS[s.lookId] || s.lookId === 'custom') d.lookId = s.lookId;
      d.look = cleanLook(s.look, d.lookId);
      if (s.scale && typeof s.scale === 'object') d.scale = { auto: s.scale.auto !== false, mode: [0, 1, 2].indexOf(+s.scale.mode) >= 0 ? +s.scale.mode : 0 };
      d.ind = mergeInd(s.ind);
      if (Array.isArray(s.watch)) d.watch = s.watch.filter(id => SYM[id]);
      if (Array.isArray(s.fav)) d.fav = s.fav.filter(k => TOOLS[k]);
      if (Array.isArray(s.ctabs) && s.ctabs.length) {
        d.ctabs = s.ctabs.filter(x => x && SYM[x.s] && TF[x.tf]).slice(0, 12).map(x => ({ s: x.s, tf: x.tf }));
        if (!d.ctabs.length) d.ctabs = [{ s: d.symbol, tf: d.tf }];
        d.cti = clamp(+s.cti || 0, 0, d.ctabs.length - 1);
      } else {
        d.ctabs = [{ s: d.symbol, tf: d.tf }];
        d.cti = 0;
      }
      d.symbol = d.ctabs[d.cti].s;
      d.tf = d.ctabs[d.cti].tf;
      if (s.drawings && typeof s.drawings === 'object') {
        Object.keys(s.drawings).forEach(sym => {
          if (!SYM[sym] || !Array.isArray(s.drawings[sym])) return;
          const list = s.drawings[sym].map(cleanDrawing).filter(Boolean);
          if (list.length) d.drawings[sym] = list;
        });
      }
      // version 3.5: drawing sets (the open one is in d.drawings, the others in d.dsets.store)
      d.dsets = cleanDsets(s.dsets);
      d.savedAt = +s.savedAt || 0;
      // version 3 preferences
      if (EW_LINES.indexOf(s.ewLines) >= 0) d.ewLines = s.ewLines;
      if (EW_FS[s.ewSize]) d.ewSize = s.ewSize;
      if (s.countdown === false) d.countdown = false;
      if (BG_ART.some(b => b.k === s.bgArt)) d.bgArt = s.bgArt;
      if (s.leg && typeof s.leg === 'object') Object.keys(d.leg).forEach(k => { if (typeof s.leg[k] === 'boolean') d.leg[k] = s.leg[k]; });
      d.myTpl = cleanMyTpl(s.myTpl);
      if (s.tdef && typeof s.tdef === 'object') Object.keys(s.tdef).forEach(k => { if (TOOLS[k] && typeof s.tdef[k] === 'string') d.tdef[k] = s.tdef[k].slice(0, 40); });
      if (s.favPos && isFinite(+s.favPos.x) && isFinite(+s.favPos.y)) d.favPos = { x: +s.favPos.x, y: +s.favPos.y };
      if (['1', '2h', '2v', '3', '4'].indexOf(s.lay) >= 0) d.lay = s.lay;
      if (s.profile && typeof s.profile.name === 'string') d.profile.name = s.profile.name.slice(0, 40);
      if (s.share && typeof s.share === 'object') {
        if (SHARE_THEMES[s.share.theme]) d.share.theme = s.share.theme;
        ['ind', 'draw', 'head'].forEach(k => { if (typeof s.share[k] === 'boolean') d.share[k] = s.share[k]; });
        if (['auto', 'sq', 'wide', 'story'].indexOf(s.share.ratio) >= 0) d.share.ratio = s.share.ratio;
      }
      // version 3.1 preferences
      d.ewFocus = s.ewFocus !== false;
      if (s.aw && typeof s.aw === 'object') d.aw = { on: !!s.aw.on, size: ['both', 'big', 'small'].indexOf(s.aw.size) >= 0 ? s.aw.size : 'both', card: s.aw.card !== false, sys: !!s.aw.sys, mine: s.aw.mine !== false, lead: typeof s.aw.lead === 'string' ? s.aw.lead : '', after: s.aw.after === true };
      d.keepDraw = !!s.keepDraw;
      d.diHug = s.diHug === true;
      d.pvShow = s.pvShow === true;
      if (s.fibPre && typeof s.fibPre === 'object') ['fib', 'fibext', 'fibtime'].forEach(k => { const p = FIB_PRESETS.find(x => x.id === s.fibPre[k]); if (p && p.for === TOOLS[k].fib) d.fibPre[k] = p.id; });
      if (['off', 'time', 'both'].indexOf(s.clock) >= 0) d.clock = s.clock;
      if (s.dfmt === 'iso' || s.dfmt === 'local') d.dfmt = s.dfmt;
      if (s.focus && Array.isArray(s.focus.ids)) d.focus = { sym: String(s.focus.sym || ''), ids: s.focus.ids.filter(x => typeof x === 'string').slice(0, 2000) };
    }
    ST = d;
  }
  function cleanLook(L, id) {
    const base = clone(LOOKS[id] || LOOKS.black);
    if (!L || typeof L !== 'object') return base;
    ['bg1', 'bg2', 'text', 'up', 'dn'].forEach(k => { if (isHex(L[k])) base[k] = L[k]; });
    if (L.bgMode === 'solid' || L.bgMode === 'gradient') base.bgMode = L.bgMode;
    base.gridV = L.gridV != null ? !!L.gridV : base.gridV;
    base.gridH = L.gridH != null ? !!L.gridH : base.gridH;
    if (isFinite(+L.gridA)) base.gridA = clamp(+L.gridA, 0, 0.4);
    base.wm = L.wm != null ? !!L.wm : base.wm;
    return base;
  }
  function mergeInd(src) {
    const out = clone(DEF_IND);
    if (!src || typeof src !== 'object') return out;
    IND_DEF.forEach(def => {
      const a = src[def.k];
      if (!a || typeof a !== 'object') return;
      out[def.k].on = !!a.on;
      def.params.forEach(p => {
        const v = +a[p.k];
        if (isFinite(v)) out[def.k][p.k] = clamp(v, p.min, p.max);
      });
      // version 3.1: own colours (c = one per line, cu / cd = up / down bars)
      if (Array.isArray(a.c)) { const c = a.c.slice(0, 6).map(x => (isHex(x) ? x : null)); if (c.some(Boolean)) out[def.k].c = c; }
      if (isHex(a.cu)) out[def.k].cu = a.cu;
      if (isHex(a.cd)) out[def.k].cd = a.cd;
    });
    return out;
  }
  let saveFlashAt = 0;
  function saveState(flash) {
    ST.savedAt = Date.now();
    ST.stk = stkMetaOf(Object.keys(ST.drawings).concat(ST.watch, ST.ctabs.map(x => x.s), [ST.symbol]));
    try { localStorage.setItem(LS_KEY, JSON.stringify(ST)); } catch (e) { /* storage full or blocked */ }
    cloudSave(layoutJSON(true));
    if (flash && Date.now() - saveFlashAt > 25000) {
      saveFlashAt = Date.now();
      Island.flash('check', t('islSaved'), { ms: 1200 });
    }
  }
  function validColor(c, type) { return isHex(c) || (c === 'auto' && (type === 'fib' || type === 'fibext')); }
  function defLevels(kind) {
    const p = FIB_PRESETS.find(x => x.id === (kind === 'ext' ? 'ebasic' : kind === 'time' ? 'tseq' : 'basic'));
    return (kind === 'time' ? TZ_ALL : FIB_ALL).map(v => ({ v, on: p.on.indexOf(v) >= 0 }));
  }
  function presetLevels(id, cur) {
    const p = FIB_PRESETS.find(x => x.id === id);
    if (!p) return cur;
    const vals = (p.for === 'time' ? TZ_ALL : FIB_ALL).slice();
    p.on.forEach(v => { if (vals.indexOf(v) < 0) vals.push(v); });
    (cur || []).forEach(l => { if (vals.indexOf(l.v) < 0) vals.push(l.v); });
    vals.sort((a, b) => a - b);
    return vals.map(v => ({ v, on: p.on.indexOf(v) >= 0 }));
  }
  function cleanLevels(lv, kind) {
    if (!Array.isArray(lv)) return defLevels(kind);
    const seen = {};
    const out = [];
    lv.forEach(l => {
      const v = Math.round(+(l && l.v) * 10000) / 10000;
      if (!isFinite(v) || v < -5 || v > (kind === 'time' ? 500 : 20) || seen[v]) return;
      seen[v] = 1;
      out.push({ v, on: !!l.on });
    });
    out.sort((a, b) => a.v - b.v);
    return out.length ? out : defLevels(kind);
  }
  // the owner's own templates: { toolType: [{ id, nm, st: {...style} }] }
  function cleanMyTpl(src) {
    const out = {};
    if (!src || typeof src !== 'object') return out;
    Object.keys(src).forEach(k => {
      if (!TOOLS[k] || !Array.isArray(src[k])) return;
      const list = src[k].filter(x => x && typeof x.nm === 'string' && x.st && typeof x.st === 'object').slice(0, 24).map(x => ({
        id: typeof x.id === 'string' ? x.id.slice(0, 40) : uid(), nm: x.nm.slice(0, 40), st: cleanStyle(x.st, k)
      }));
      if (list.length) out[k] = list;
    });
    return out;
  }
  function cleanStyle(st, type) {
    const o = {};
    if (validColor(st.color, type)) o.color = st.color;
    if (isFinite(+st.width)) o.width = clamp(+st.width, 0.5, 4);
    if ([0, 1, 2].indexOf(+st.dash) >= 0) o.dash = +st.dash;
    if (isHex(st.fill)) o.fill = st.fill;
    if (isFinite(+st.fa)) o.fa = clamp(+st.fa, 0, 0.8);
    if (typeof st.text === 'string') o.text = st.text.slice(0, 80);
    if (isHex(st.tcol)) o.tcol = st.tcol;
    if (isFinite(+st.fs)) o.fs = clamp(+st.fs, 9, 40);
    if (fxKey(st.fx)) o.fx = fxKey(st.fx);
    if (DEG[st.deg]) o.deg = st.deg;
    if (EW_LINES.indexOf(st.ln) >= 0) o.ln = st.ln;
    if (st.vis && TF[st.vis.min] && TF[st.vis.max]) o.vis = { min: st.vis.min, max: st.vis.max };
    if (Array.isArray(st.lv)) o.lv = cleanLevels(st.lv, (TOOLS[type] || {}).fib || 'retr');
    if (st.fo && typeof st.fo === 'object') o.fo = cleanFo(st.fo);
    if (st.tl === false) o.tl = false;
    if (typeof st.purpose === 'string' && FIB_PURPOSE[st.purpose]) o.purpose = st.purpose;
    if (st.ext) o.ext = true;
    return o;
  }
  // Fibonacci options: prices / % / extend right (ext) + left (extL) / fill / reverse / where the numbers sit (lp) /
  // the diagonal 0→100% line (trend) / dates under time lines (date)
  function cleanFo(fo) {
    fo = fo && typeof fo === 'object' ? fo : {};
    const o = { price: fo.price !== false, pct: !!fo.pct, ext: !!fo.ext, fill: fo.fill !== false, rev: !!fo.rev };
    if (fo.extL) o.extL = true;
    if (['l', 'c', 'r'].indexOf(fo.lp) >= 0) o.lp = fo.lp;
    if (fo.trend === false) o.trend = false;
    if (fo.date === false) o.date = false;
    if (fo.snap === false) o.snap = false;
    return o;
  }
  function cleanDrawing(d) {
    if (!d || typeof d !== 'object') return null;
    const type = d.type === 'impulse' ? 'ew5' : d.type === 'abc' ? 'ewabc' : d.type;
    const T = TOOLS[type];
    if (!T || !Array.isArray(d.pts)) return null;
    const pts = d.pts.map(p => ({ t: +(p && p.t), p: +(p && p.p) })).filter(p => isFinite(p.t) && isFinite(p.p));
    if (type === 'select') return null;
    if (type === 'plabel' && pts.length === 1) pts.push({ t: pts[0].t, p: pts[0].p }); // version 2 price labels had one point
    if (T.n > 0 && (T.ew ? (pts.length < 3 || pts.length > T.n) : pts.length !== T.n)) return null;
    if (T.n === 0 && (pts.length < 2 || pts.length > 60)) return null;
    const deg = DEG[d.deg] ? d.deg : 'int';
    const ds = defStyle(type, deg);
    const out = {
      id: typeof d.id === 'string' && d.id ? d.id.slice(0, 40) : uid(),
      type, pts,
      color: validColor(d.color, type) ? d.color : ds.color,
      width: clamp(+d.width || ds.width, 0.5, 4),
      dash: [0, 1, 2].indexOf(+d.dash) >= 0 ? +d.dash : ds.dash,
      hidden: !!d.hidden, locked: !!d.locked,
      created: +d.created || Date.now(), updated: +d.updated || Date.now()
    };
    if (typeof d.text === 'string' && d.text) out.text = d.text.slice(0, 80);
    if (isHex(d.tcol)) out.tcol = d.tcol;
    if (d.ext) out.ext = true;
    if (T.ew) {
      out.deg = deg;
      if (d.guide) out.guide = true;
      out.ln = EW_LINES.indexOf(d.ln) >= 0 ? d.ln : 'solid'; // counts saved before version 3 kept their lines
    }
    if (T.fill) {
      if (isHex(d.fill)) out.fill = d.fill;
      if (isFinite(+d.fa)) out.fa = clamp(+d.fa, 0, 0.8);
    }
    if (T.fx && fxKey(d.fx)) out.fx = fxKey(d.fx);
    if (type === 'ewtri' && d.tl != null) out.tl = d.tl === false || d.tl === 'off' ? 'off' : d.tl === 'ext' ? 'ext' : 'short';
    if (T.ew && d.pin) out.pin = true;
    if (type === 'ew5' && typeof d.chan === 'boolean') out.chan = d.chan;
    if (type === 'ew5' && typeof d.chs === 'string' && /^[abc]{1,2}$/.test(d.chs)) out.chs = d.chs;
    if (type === 'ew5' && d.choff === true) out.choff = true;
    if (T.fib && typeof d.purpose === 'string' && FIB_PURPOSE[d.purpose]) out.purpose = d.purpose;
    if (typeof d.tpl === 'string') out.tpl = d.tpl.slice(0, 40);
    if (T.fib) {
      out.lv = cleanLevels(d.lv, T.fib);
      out.fo = cleanFo(d.fo);
    }
    if (d.vis && TF[d.vis.min] && TF[d.vis.max]) out.vis = { min: d.vis.min, max: d.vis.max };
    if (type === 'text') out.fs = [11, 13, 16, 20, 26].indexOf(+d.fs) >= 0 ? +d.fs : 16;
    if (type === 'plabel' && [11, 13, 16].indexOf(+d.fs) >= 0) out.fs = +d.fs;
    if (type === 'path' || type === 'arrow') out.arrow = d.arrow != null ? !!d.arrow : type === 'arrow';
    return out;
  }

  // the .spz file = JSON with markets, timeframe, indicators, look and every drawing (points = real time + price)
  function layoutJSON(all) {
    return {
      format: 'spacez-chart-layout',
      version: 3,
      app: 'SPACEZ TERMINAL Chart',
      appVersion: APP_VERSION,
      exportedAt: new Date().toISOString(),
      updatedAt: ST.savedAt || Date.now(),
      coordinates: 'Each point is { t: UNIX time in seconds (UTC), p: price }. They do not depend on zoom or timeframe.',
      symbol: ST.symbol,
      timeframe: ST.tf,
      tabs: ST.ctabs,
      chartType: ST.ctype,
      look: ST.look,
      lookId: ST.lookId,
      indicators: ST.ind,
      elliottDegree: ST.deg,
      elliottTemplate: ST.wtpl,
      magnet: ST.magnet,
      favorites: ST.fav,
      myTemplates: ST.myTpl,
      waveLines: ST.ewLines,
      waveLabelSize: ST.ewSize,
      screenLayout: ST.lay,
      stocks: stkMetaOf(Object.keys(ST.drawings).concat(ST.watch, ST.ctabs.map(x => x.s), [ST.symbol])),
      drawings: ST.drawings[ST.symbol] || [],
      drawingsBySymbol: all === false ? undefined : ST.drawings,
      // version 3.5: every drawing set (the open one is drawingsBySymbol)
      drawingSets: all === false ? undefined : { cur: ST.dsets.cur, list: ST.dsets.list, store: ST.dsets.store }
    };
  }
  function exportLayout() {
    const data = JSON.stringify(layoutJSON(true), null, 2);
    const d = new Date();
    const name = 'SPACEZ-' + ST.symbol + '-' + ST.tf + '-' + d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate()) + '-' + pad(d.getHours()) + pad(d.getMinutes()) + '.spz';
    const blob = new Blob([data], { type: 'application/json' });
    if (isIOS() && navigator.canShare) {
      try {
        const file = new File([blob], name, { type: 'application/json' });
        if (navigator.canShare({ files: [file] })) {
          navigator.share({ files: [file], title: name }).then(() => Island.flash('check', t('islExported'))).catch(() => {});
          return;
        }
      } catch (e) { /* fall back to a normal download */ }
    }
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => { URL.revokeObjectURL(url); a.remove(); }, 1500);
    Island.flash('check', t('islExported'));
  }
  function importLayoutText(text) {
    let L = null;
    try { L = JSON.parse(text); } catch (e) { L = null; }
    if (!L || typeof L !== 'object' || (L.format !== 'spacez-chart-layout' && !Array.isArray(L.drawings) && !L.drawingsBySymbol)) {
      Island.flash('warn', t('islBadFile'));
      return false;
    }
    return applyLayout(L, false);
  }
  function applyLayout(L, silent) {
    let count = 0;
    stkMetaApply(L.stocks);
    const by = (L.drawingsBySymbol && typeof L.drawingsBySymbol === 'object') ? L.drawingsBySymbol : {};
    if (Array.isArray(L.drawings) && SYM[L.symbol] && !by[L.symbol]) by[L.symbol] = L.drawings;
    if (L.drawingSets && Array.isArray(L.drawingSets.list) && L.drawingSets.list.length) {
      // a file with drawing sets: they replace the sets here (the open one comes from drawingsBySymbol)
      const ds = cleanDsets(L.drawingSets);
      ST.dsets = ds;
      ST.drawings = {};
    }
    Object.keys(by).forEach(sym => {
      if (!SYM[sym] || !Array.isArray(by[sym])) return;
      const list = by[sym].map(cleanDrawing).filter(Boolean);
      ST.drawings[sym] = list;
      count += list.length;
    });
    if (Array.isArray(L.tabs) && L.tabs.length) {
      const tabs = L.tabs.filter(x => x && SYM[x.s] && TF[x.tf]).map(x => ({ s: x.s, tf: x.tf }));
      if (tabs.length) { ST.ctabs = tabs; ST.cti = 0; }
    }
    if (SYM[L.symbol]) ST.symbol = L.symbol;
    if (TF[L.timeframe]) ST.tf = L.timeframe;
    const at = ST.ctabs.findIndex(x => x.s === ST.symbol && x.tf === ST.tf);
    if (at >= 0) ST.cti = at;
    else { ST.ctabs.unshift({ s: ST.symbol, tf: ST.tf }); ST.cti = 0; }
    if (CTYPES.some(c => c.k === L.chartType)) ST.ctype = L.chartType;
    if (L.look) { ST.lookId = LOOKS[L.lookId] ? L.lookId : 'custom'; ST.look = cleanLook(L.look, LOOKS[L.lookId] ? L.lookId : 'black'); }
    if (L.indicators) ST.ind = mergeInd(L.indicators);
    if (DEG[L.elliottDegree]) ST.deg = L.elliottDegree;
    if (L.elliottTemplate === 'all' || WTPL.some(w => w.id === L.elliottTemplate)) ST.wtpl = L.elliottTemplate;
    if (['off', 'weak', 'strong', 'pivot'].indexOf(L.magnet) >= 0) ST.magnet = L.magnet;
    else if (typeof L.magnet === 'boolean') ST.magnet = L.magnet ? 'weak' : 'off';
    if (Array.isArray(L.favorites)) ST.fav = L.favorites.filter(k => TOOLS[k]);
    if (L.myTemplates) ST.myTpl = cleanMyTpl(L.myTemplates);
    if (EW_LINES.indexOf(L.waveLines) >= 0) ST.ewLines = L.waveLines;
    if (EW_FS[L.waveLabelSize]) ST.ewSize = L.waveLabelSize;
    if (['1', '2h', '2v', '3', '4'].indexOf(L.screenLayout) >= 0) ST.lay = L.screenLayout;
    D.sel = null;
    D.panel = null;
    D.undo = [];
    D.redo = [];
    saveState(false);
    renderProps();
    renderTools();
    renderCtabs();
    renderHomeFeed();
    if (chart) { applyLook(); makeMain(); buildIndicators(); }
    D.ver++;
    if (!silent) {
      Island.flash('check', t('islImported', { n: count }));
      loadedKey = '';
      setTab('chart');
    } else if (chart && ST.tab === 'chart' && ST.symbol + '|' + ST.tf !== loadedKey) {
      loadChart({ keepView: false });
    }
    updateTreeBadge();
    return true;
  }

  /* ===================================================================
     5. PRICES — Binance, gold (PAXG adjusted to spot), daily closes (EOD), external API, simulator
     =================================================================== */
  const BN = { down: false, wsOk: false, ws: null, retryTimer: 0, pollTimer: 0 };
  // Binance symbols whose 24h ticker we follow: every crypto market + PAXG for gold
  const BN_LIST = SYMBOLS.filter(S => S.src === 'binance' || S.src === 'paxg').map(S => S.bn);
  const BN_TO_ID = {};
  SYMBOLS.forEach(S => { if (S.bn) BN_TO_ID[S.bn] = S.id; });

  async function bnFetch(path, ms) {
    let lastErr = null;
    for (const host of CFG.BN_REST) {
      try {
        const r = await fetchT(host + path, ms || 7000);
        if (!r.ok) throw new Error('HTTP ' + r.status);
        return await r.json();
      } catch (e) { lastErr = e; }
    }
    throw lastErr || new Error('binance');
  }
  async function bnKlines(sym, interval, limit) {
    const a = await bnFetch('/api/v3/klines?symbol=' + sym + '&interval=' + interval + '&limit=' + limit);
    if (!Array.isArray(a)) throw new Error('bad klines');
    return a.map(k => ({ time: Math.floor(k[0] / 1000), open: +k[1], high: +k[2], low: +k[3], close: +k[4], volume: +k[5] }));
  }
  function bnKlineWS(sym, interval, onBar, onState) {
    let ws = null, closed = false, tries = 0, host = 0;
    function open() {
      if (closed) return;
      try {
        ws = new WebSocket(CFG.BN_WS[host % CFG.BN_WS.length] + '/ws/' + sym.toLowerCase() + '@kline_' + interval);
      } catch (e) {
        retry();
        return;
      }
      ws.onopen = () => { tries = 0; onState('open'); };
      ws.onmessage = ev => {
        try {
          const m = JSON.parse(ev.data);
          const k = m && m.k;
          if (!k) return;
          onBar({ time: Math.floor(k.t / 1000), open: +k.o, high: +k.h, low: +k.l, close: +k.c, volume: +k.v }, !!k.x);
        } catch (e) { /* ignore a bad message */ }
      };
      ws.onerror = () => { try { ws.close(); } catch (e) { /* already closed */ } };
      ws.onclose = () => { if (closed) return; onState('closed'); retry(); };
    }
    function retry() {
      if (closed) return;
      tries++;
      host++;
      setTimeout(open, Math.min(15000, 700 * Math.pow(2, Math.min(tries, 5))));
    }
    open();
    return { close() { closed = true; try { ws && ws.close(); } catch (e) { /* ignore */ } } };
  }
  function onBnTicker(bn, c, o, h, l) {
    const id = BN_TO_ID[bn];
    if (!id || BN.down) return;
    if (bn === 'PAXGUSDT') {
      GOLD.paxg = c;
      const f = GOLD.off;
      setQuote(id, c + f, { ref: o + f, hi: h + f, lo: l + f, src: 'live' });
      return;
    }
    setQuote(id, c, { ref: o, hi: h, lo: l, src: 'live' });
  }
  function bnTickerWS(list) {
    const streams = list.map(s => s.toLowerCase() + '@miniTicker').join('/');
    let tries = 0, host = 0;
    function open() {
      let ws;
      try {
        ws = new WebSocket(CFG.BN_WS[host % CFG.BN_WS.length] + '/stream?streams=' + streams);
      } catch (e) {
        retry();
        return;
      }
      BN.ws = ws;
      ws.onopen = () => { tries = 0; BN.wsOk = true; };
      ws.onmessage = ev => {
        try {
          const m = JSON.parse(ev.data);
          const d = m && m.data;
          if (d && d.s) onBnTicker(d.s, +d.c, +d.o, +d.h, +d.l);
        } catch (e) { /* ignore */ }
      };
      ws.onerror = () => { try { ws.close(); } catch (e) { /* ignore */ } };
      ws.onclose = () => { BN.wsOk = false; retry(); };
    }
    function retry() {
      tries++;
      host++;
      setTimeout(open, Math.min(30000, 1000 * Math.pow(2, Math.min(tries, 5))));
    }
    open();
  }
  async function bnTickers() {
    const a = await bnFetch('/api/v3/ticker/24hr?symbols=' + encodeURIComponent(JSON.stringify(BN_LIST)));
    if (!Array.isArray(a)) throw new Error('bad tickers');
    const px = a.find(x => x.symbol === 'PAXGUSDT');
    if (px) GOLD.paxg = +px.lastPrice;
    a.forEach(x => onBnTicker(x.symbol, +x.lastPrice, +x.openPrice, +x.highPrice, +x.lowPrice));
  }
  async function bnSparks() {
    const list = BN_LIST.filter(bn => { const S = SYM[BN_TO_ID[bn]]; return S && (!S.more || ST.watch.indexOf(S.id) >= 0 || ST.homeCat === 'crypto'); });
    await Promise.all(list.map(async bn => {
      try {
        const k = await bnKlines(bn, '1h', 25);
        const id = BN_TO_ID[bn];
        const q = Q[id] || (Q[id] = {});
        const f = bn === 'PAXGUSDT' ? GOLD.off : 0;
        q.spark = k.map(b => b.close + f);
      } catch (e) { /* the card keeps its last line */ }
    }));
    renderQuotes(true);
  }
  async function bnInit() {
    try {
      await bnTickers();
      BN.down = false;
    } catch (e) {
      markBinanceDown();
      return;
    }
    goldSpot();
    bnTickerWS(BN_LIST);
    bnSparks();
    setInterval(bnSparks, 10 * 60 * 1000);
    clearInterval(BN.pollTimer);
    BN.pollTimer = setInterval(() => {
      if (!BN.down && !BN.wsOk && !document.hidden) bnTickers().catch(() => {});
    }, 15000);
  }
  function markBinanceDown() {
    if (BN.down) return;
    BN.down = true;
    BN_LIST.forEach(bn => { const q = Q[BN_TO_ID[bn]]; if (q) q.src = null; });
    Island.flash('warn', t('islBnDown'), { ms: 3200 });
    eodQuotes();
    renderQuotes(true);
    clearTimeout(BN.retryTimer);
    BN.retryTimer = setTimeout(bnRetry, 60000);
  }
  async function bnRetry() {
    try {
      await bnTickers();
    } catch (e) {
      clearTimeout(BN.retryTimer);
      BN.retryTimer = setTimeout(bnRetry, 90000);
      return;
    }
    const wasDown = BN.down;
    BN.down = false;
    if (wasDown) {
      Island.flash('live', t('islBnBack'));
      if (!BN.ws) bnTickerWS(BN_LIST);
      bnSparks();
      const S = SYM[ST.symbol];
      if (chart && (S.src === 'binance' || S.src === 'paxg') && feed.kind !== 'live') loadChart({ keepView: false });
    }
  }

  /* ---------------- gold: Binance PAXG moves + spot level from gold-api.com ----------------
     PAXG is a token backed by one troy ounce of gold, so it moves with gold all day (and has
     candles for every timeframe). It trades a few dollars away from spot XAUUSD, so the app
     measures that gap against the spot price once a minute and shifts PAXG by it. */
  const GOLD = { off: 0, paxg: NaN, spot: NaN, at: 0 };
  try { const v = +localStorage.getItem(LS_GOLD); if (isFinite(v) && Math.abs(v) < 500) GOLD.off = v; } catch (e) { /* ignore */ }
  async function goldSpot() {
    try {
      const r = await fetchT(CFG.GOLD_SPOT, 7000);
      if (!r.ok) return;
      const j = await r.json();
      const sp = +j.price;
      if (!isFinite(sp) || sp <= 0) return;
      GOLD.spot = sp;
      GOLD.at = Date.now();
      if (!isFinite(GOLD.paxg) || GOLD.paxg <= 0) return;
      if (GOLD.sqAt && Date.now() - GOLD.sqAt < 3 * 3600e3) return; // 3.7: a spot level from Swissquote is in use
      const off = Math.round((sp - GOLD.paxg) * 100) / 100;
      setGoldOff(off, sp);
    } catch (e) { /* spot is optional */ }
  }
  function setGoldOff(off, sp) {
    try {
      if (Math.abs(off) > sp * 0.03) return; // something is off; keep the old gap
      const delta = off - GOLD.off;
      if (Math.abs(delta) < 0.25) return;
      GOLD.off = off;
      try { localStorage.setItem(LS_GOLD, String(off)); } catch (e) { /* ignore */ }
      const q = Q.XAUUSD;
      if (q && q.src === 'live') {
        ['px', 'ref', 'hi', 'lo'].forEach(k => { if (isFinite(q[k])) q[k] += delta; });
        if (q.spark) q.spark = q.spark.map(v => v + delta);
        renderQuotes(true);
      }
      if (chart && ST.symbol === 'XAUUSD' && feed.kind === 'live' && bars.length) {
        bars.forEach(b => { b.open += delta; b.high += delta; b.low += delta; b.close += delta; });
        refP += delta;
        pushMainData();
        pushIndicatorData();
        renderLegend();
      }
    } catch (e) { /* spot is optional */ }
  }

  /* ---------------- daily closes (EOD) from the SPACEZ TERMINAL data ----------------
     Oil, S&P 500, Nasdaq 100, SET, USD/THB and DXY: real closing prices (yfinance), refreshed
     twice a day by the TERMINAL brain-data job. Daily closes for ~3 years + weekly since 2000.
     Minute candles for these need a price Worker (CONNECTION POINT 1). */
  const EOD = { data: null, at: 0, loading: null, failed: false };
  function dayTs(str) {
    const a = String(str).split('-').map(Number);
    return Date.UTC(a[0], a[1] - 1, a[2]) / 1000;
  }
  function eodLoad(force) {
    if (EOD.data && !force && Date.now() - EOD.at < CFG.EOD_REFRESH_MS) return Promise.resolve(EOD.data);
    if (EOD.loading) return EOD.loading;
    EOD.loading = (async () => {
      const r = await fetchT(CFG.EOD_URL, 20000, true);
      if (!r.ok) throw new Error('eod ' + r.status);
      const j = await r.json();
      if (!j || !j.px) throw new Error('eod data');
      EOD.data = j.px;
      EOD.at = Date.now();
      EOD.failed = false;
      return EOD.data;
    })().catch(e => { EOD.failed = true; throw e; }).finally(() => { EOD.loading = null; });
    return EOD.loading;
  }
  function eodRows(S) {
    const a = EOD.data && EOD.data[S.px];
    if (!a || !Array.isArray(a.hist_d)) return null;
    const daily = a.hist_d.map(r => [dayTs(r[0]), +r[1]]).filter(r => isFinite(r[0]) && isFinite(r[1]));
    if (a.last && a.last[0]) {
      const lt = dayTs(a.last[0]), lp = +a.last[1];
      if (isFinite(lt) && isFinite(lp)) {
        if (!daily.length || daily[daily.length - 1][0] < lt) daily.push([lt, lp]);
        else if (daily[daily.length - 1][0] === lt) daily[daily.length - 1][1] = lp;
      }
    }
    const weekly = Array.isArray(a.hist_w) ? a.hist_w.map(r => [dayTs(r[0]), +r[1]]).filter(r => isFinite(r[0]) && isFinite(r[1])) : [];
    return { daily, weekly, last: a.last };
  }
  function eodBars(S, tf) {
    const R = eodRows(S);
    if (!R || !R.daily.length) return null;
    const out = [];
    const push = (t, c) => {
      const last = out[out.length - 1];
      if (last && last.time === t) {
        last.close = c;
        last.high = Math.max(last.high, c);
        last.low = Math.min(last.low, c);
        return;
      }
      const o = last ? last.close : c;
      out.push({ time: t, open: o, high: Math.max(o, c), low: Math.min(o, c), close: c, volume: 0 });
    };
    if (tf.id === '1D') {
      R.daily.forEach(r => push(r[0], r[1]));
      return out;
    }
    // weekly / monthly: weekly closes before the daily history starts, then daily closes
    const firstDay = R.daily[0][0];
    const rows = R.weekly.filter(r => r[0] < firstDay).concat(R.daily);
    rows.forEach(r => push(bucketStart(tf, r[0]), r[1]));
    return out;
  }
  function eodQuote(S) {
    const R = eodRows(S);
    if (!R || R.daily.length < 2) return null;
    const n = R.daily.length;
    const px = R.daily[n - 1][1], ref = R.daily[n - 2][1];
    const lastN = R.daily.slice(-22).map(r => r[1]);
    return { px, ref, hi: Math.max.apply(null, lastN), lo: Math.min.apply(null, lastN), spark: R.daily.slice(-30).map(r => r[1]), date: R.daily[n - 1][0] };
  }
  function eodQuotes() {
    if (!EOD.data) return;
    SYMBOLS.forEach(S => {
      if (srcOf(S) !== 'eod') return;
      const r = eodQuote(S);
      if (r) setQuote(S.id, r.px, { ref: r.ref, hi: r.hi, lo: r.lo, src: 'eod', spark: r.spark, date: r.date });
    });
  }
  function eodInit() {
    eodLoad().then(() => { eodQuotes(); renderQuotes(true); }).catch(() => { renderQuotes(true); });
    setInterval(() => {
      if (document.hidden) return;
      eodLoad(true).then(() => {
        eodQuotes();
        const S = SYM[ST.symbol];
        if (chart && ST.tab === 'chart' && feed.kind === 'eod' && (S.src === 'eod' || S.src === 'paxg')) loadChart({ keepView: true });
      }).catch(() => {});
    }, CFG.EOD_REFRESH_MS);
  }

  /* ---------------- external API / price Worker (CONNECTION POINT 1) ---------------- */
  const API_OK = {};
  // what the Worker uses: 'oanda' when the owner added an OANDA token to it (broker prices like TradingView's OANDA:XAUUSD), else Yahoo
  let API_SRC = '';
  const API_INFO = { checked: false, oanda: false };
  function workerUrl(S, tf) {
    if (!CFG.PRICE_WORKER || !(S.yh || S.oa)) return '';
    return CFG.PRICE_WORKER + (CFG.PRICE_WORKER.indexOf('?') >= 0 ? '&' : '?') + 's=' + encodeURIComponent(S.yh || '') + (S.oa ? '&oa=' + S.oa : '') + '&tf=' + tf.bn;
  }
  async function workerInfo() {
    if (!CFG.PRICE_WORKER || API_INFO.checked) return API_INFO;
    API_INFO.checked = true;
    try {
      const r = await fetchT(CFG.PRICE_WORKER + (CFG.PRICE_WORKER.indexOf('?') >= 0 ? '&' : '?') + 'info=1', 6000);
      const j = await r.json();
      API_INFO.oanda = !!(j && j.oanda);
    } catch (e) { API_INFO.oanda = false; }
    return API_INFO;
  }
  // gold (and the other OANDA markets) come from the Worker first when it has OANDA prices
  function preferWorker(S) { return !!(CFG.PRICE_WORKER && API_INFO.oanda && S.oa); }
  function normBar(x) {
    if (!x) return null;
    const b = Array.isArray(x)
      ? { time: +x[0], open: +x[1], high: +x[2], low: +x[3], close: +x[4], volume: +(x[5] || 0) }
      : { time: +x.time, open: +x.open, high: +x.high, low: +x.low, close: +x.close, volume: +(x.volume || 0) };
    if (b.time > 1e11) b.time = Math.floor(b.time / 1000);
    if (![b.time, b.open, b.high, b.low, b.close].every(isFinite)) return null;
    return b;
  }
  async function apiBars(url) {
    const r = await fetchT(url, 9000);
    if (!r.ok) throw new Error('api ' + r.status);
    API_SRC = (r.headers && r.headers.get('x-spz-src')) || API_SRC || 'yahoo';
    const a = await r.json();
    if (!Array.isArray(a) || !a.length) throw new Error('api empty');
    const out = a.map(normBar).filter(Boolean).sort((x, y) => x.time - y.time);
    const dedup = [];
    out.forEach(b => {
      if (dedup.length && dedup[dedup.length - 1].time === b.time) dedup[dedup.length - 1] = b;
      else dedup.push(b);
    });
    return dedup;
  }

  /* ---------------- the simulator (SIM) — only when no real source can be reached ----------------
     Deterministic: the same market gives the same history on every device and timeframe. */
  const REF_H = Date.UTC(2026, 10, 28, 0) / 3600000;
  const BACK_H = 24 * 430;
  const SIM = {};
  function simGet(S) {
    const needEnd = Math.max(Math.floor(Date.now() / 3600000) + 1, REF_H + 1);
    let s = SIM[S.id];
    if (s && s.endH >= needEnd) return s;
    const old = s;
    s = simBuild(S, needEnd + 24);
    if (old) { s.mins = old.mins; s.tick = old.tick; }
    SIM[S.id] = s;
    return s;
  }
  function simBuild(S, endH) {
    const startH = REF_H - BACK_H;
    const n = endH - startH + 1;
    const lnP = new Float64Array(n + 1);
    const H = new Float64Array(n), L = new Float64Array(n), V = new Float64Array(n), VM = new Float64Array(n);
    const base = hash32(S.id);
    const sig = S.vol / Math.sqrt(24 * 365);
    const ph = (base % 1000) / 1000 * 6.283;
    for (let i = 0; i < n; i++) {
      const h = startH + i;
      const r = rng(mix(base, h));
      const vm = Math.exp(0.38 * Math.sin(h / 170 + ph) + 0.22 * Math.sin(h / 53 + ph * 2.1)) * (1 + 0.35 * Math.max(0, Math.sin(h / 9.7 + ph)));
      const drift = sig * 0.07 * (Math.sin(h / (24 * 23) + ph) + 0.7 * Math.sin(h / (24 * 7.3) + ph * 1.7));
      const z = gauss(r);
      lnP[i + 1] = lnP[i] + drift + sig * vm * z;
      VM[i] = vm;
      H[i] = Math.abs(gauss(r));
      L[i] = Math.abs(gauss(r));
      V[i] = (0.55 + Math.abs(z) * 0.5) * (0.75 + 0.5 * r()) * vm;
    }
    const k = REF_H - startH;
    const off = Math.log(S.seed) - lnP[k];
    const P = new Float64Array(n + 1);
    for (let i = 0; i <= n; i++) P[i] = Math.exp(lnP[i] + off);
    for (let i = 0; i < n; i++) {
      const o = P[i], c = P[i + 1], w = sig * VM[i] * 0.55;
      H[i] = Math.max(o, c) * Math.exp(H[i] * w);
      L[i] = Math.min(o, c) * Math.exp(-L[i] * w);
      V[i] *= S.vb;
    }
    return { S, startH, endH, n, P, H, L, V, VM, sig, mins: new Map(), tick: null };
  }
  function simHour(s, h) {
    const i = clamp(h - s.startH, 0, s.n - 1);
    return { time: h * 3600, open: s.P[i], high: s.H[i], low: s.L[i], close: s.P[i + 1], volume: s.V[i] };
  }
  function simMinutes(s, h) {
    const cached = s.mins.get(h);
    if (cached) return cached;
    const i = clamp(h - s.startH, 0, s.n - 1);
    const o = s.P[i], c = s.P[i + 1], hi = s.H[i], lo = s.L[i];
    const r = rng(mix(hash32(s.S.id + '#m'), h));
    let iH = 1 + Math.floor(r() * 58);
    let iL = 1 + Math.floor(r() * 58);
    if (Math.abs(iH - iL) < 3) iL = iH < 30 ? iH + 12 : iH - 12;
    const lhi = Math.log(hi), llo = Math.log(lo);
    const anc = [[0, Math.log(o)], [iH, lhi], [iL, llo], [60, Math.log(c)]].sort((a, b) => a[0] - b[0]);
    const v = new Float64Array(61);
    const sm = s.sig * s.VM[i] / Math.sqrt(60);
    for (let a = 0; a < 3; a++) {
      const ja = anc[a][0], va = anc[a][1], jb = anc[a + 1][0], vb = anc[a + 1][1];
      const len = jb - ja;
      if (len <= 0) continue;
      const w = new Float64Array(len + 1);
      for (let j = 1; j <= len; j++) w[j] = w[j - 1] + gauss(r);
      for (let j = 0; j <= len; j++) {
        const f = j / len;
        v[ja + j] = va + (vb - va) * f + sm * (w[j] - w[len] * f);
      }
    }
    for (let j = 0; j <= 60; j++) v[j] = clamp(v[j], llo, lhi);
    const px = new Float64Array(61);
    for (let j = 0; j <= 60; j++) px[j] = Math.exp(v[j]);
    px[0] = o; px[60] = c; px[iH] = hi; px[iL] = lo;
    const ws = new Float64Array(60);
    let wsum = 0;
    for (let j = 0; j < 60; j++) {
      ws[j] = 0.35 + r() * 1.3 + Math.abs(v[j + 1] - v[j]) / (sm || 1) * 0.4;
      wsum += ws[j];
    }
    const out = new Array(60);
    for (let j = 0; j < 60; j++) {
      const mo = px[j], mc = px[j + 1];
      let mh = Math.max(mo, mc) * Math.exp(Math.abs(gauss(r)) * sm * 0.45);
      let ml = Math.min(mo, mc) * Math.exp(-Math.abs(gauss(r)) * sm * 0.45);
      mh = Math.min(mh, hi);
      ml = Math.max(ml, lo);
      out[j] = { time: h * 3600 + j * 60, open: mo, high: Math.max(mh, mo, mc), low: Math.min(ml, mo, mc), close: mc, volume: s.V[i] * ws[j] / wsum };
    }
    s.mins.set(h, out);
    if (s.mins.size > 420) s.mins.delete(s.mins.keys().next().value);
    return out;
  }
  function simMinute(s, m) {
    const h = Math.floor(m / 60);
    return simMinutes(s, h)[m - h * 60];
  }
  function simTick(s) {
    const nowS = Date.now() / 1000;
    const m = Math.floor(nowS / 60);
    const f = (nowS - m * 60) / 60;
    const det = simMinute(s, m);
    let tk = s.tick;
    if (!tk || tk.m !== m) tk = s.tick = { m, px: det.open, hi: det.open, lo: det.open, f: 0 };
    const target = det.open + (det.close - det.open) * f;
    const span = Math.max(det.high - det.low, det.open * 1e-6);
    let px = tk.px + (target - tk.px) * 0.45 + gaussM() * span * 0.16;
    if (f > 0.96) px = det.close;
    px = clamp(px, det.low, det.high);
    tk.px = px;
    tk.hi = Math.max(tk.hi, px);
    tk.lo = Math.min(tk.lo, px);
    tk.f = f;
    return tk;
  }
  function simLiveMinute(s, m) {
    const det = simMinute(s, m);
    let tk = s.tick;
    if (!tk || tk.m !== m) tk = simTick(s);
    return { time: m * 60, open: det.open, high: Math.max(tk.hi, det.open), low: Math.min(tk.lo, det.open), close: tk.px, volume: det.volume * Math.max(0.05, tk.f) };
  }
  function simLiveHour(s, h) {
    const nowM = Math.floor(Date.now() / 60000);
    const mins = simMinutes(s, h);
    const parts = [];
    for (let j = 0; j < 60; j++) {
      const m = h * 60 + j;
      if (m < nowM) parts.push(mins[j]);
      else if (m === nowM) { parts.push(simLiveMinute(s, m)); break; }
      else break;
    }
    return parts.length ? agg(parts, h * 3600) : null;
  }
  function agg(parts, time) {
    const b = { time, open: parts[0].open, high: -Infinity, low: Infinity, close: parts[parts.length - 1].close, volume: 0 };
    for (const p of parts) {
      if (p.high > b.high) b.high = p.high;
      if (p.low < b.low) b.low = p.low;
      b.volume += p.volume;
    }
    return b;
  }
  function simBucket(s, tf, start) {
    const nowS = Date.now() / 1000;
    const nowM = Math.floor(nowS / 60), nowH = Math.floor(nowS / 3600);
    const end = bucketNext(tf, start);
    const parts = [];
    if (tf.s < 3600) {
      for (let m = start / 60; m < end / 60 && m <= nowM; m++) parts.push(m === nowM ? simLiveMinute(s, m) : simMinute(s, m));
    } else {
      for (let h = Math.floor(start / 3600); h < end / 3600 && h <= nowH; h++) {
        if (h < s.startH) continue;
        const b = h === nowH ? simLiveHour(s, h) : simHour(s, h);
        if (b) parts.push(b);
      }
    }
    return parts.length ? agg(parts, start) : null;
  }
  function simBars(S, tf) {
    const s = simGet(S);
    const cur = bucketStart(tf, Date.now() / 1000);
    const starts = [cur];
    let b = cur;
    for (let i = 1; i < tf.sim; i++) {
      b = bucketPrev(tf, b);
      if (b < s.startH * 3600) break;
      starts.unshift(b);
    }
    const out = [];
    starts.forEach(st => {
      const bar = simBucket(s, tf, st);
      if (bar) out.push(bar);
    });
    return out;
  }
  function simQuote(S) {
    const s = simGet(S);
    const tk = simTick(s);
    const nowH = Math.floor(Date.now() / 3600000);
    let hi = tk.px, lo = tk.px;
    for (let h = nowH - 24; h < nowH; h++) {
      const b = simHour(s, h);
      if (b.high > hi) hi = b.high;
      if (b.low < lo) lo = b.low;
    }
    const lh = simLiveHour(s, nowH);
    if (lh) { hi = Math.max(hi, lh.high); lo = Math.min(lo, lh.low); }
    const ref = simHour(s, nowH - 24).open;
    const spark = [];
    for (let h = nowH - 24; h < nowH; h++) spark.push(simHour(s, h).close);
    return { px: tk.px, ref, hi, lo, spark };
  }

  /* ===================================================================
     6. QUOTES (home cards, watchlist, island)
     =================================================================== */
  const Q = {};
  // where this market's price comes from right now: live · eod · api · sim
  function srcOf(S) {
    if (preferWorker(S) && API_OK[S.id] !== false) return 'live';
    // version 3.1: markets only the price Worker serves, and stocks (daily closes from TERMINAL, intraday via the Worker)
    if (S.src === 'api') return CFG.PRICE_WORKER && API_OK[S.id] !== false ? 'live' : 'need';
    if (S.src === 'stk') return CFG.PRICE_WORKER && ST.symbol === S.id && feed.kind === 'api' ? 'api' : 'eod';
    if (S.src === 'binance') return BN.down ? 'sim' : 'live';
    if (S.src === 'paxg') {
      if (!BN.down) return 'live';
      if (EOD.data && EOD.data[S.px]) return 'eod';
      return EOD.failed ? 'sim' : 'eod';
    }
    if (CFG.PRICE_WORKER && S.yh && API_OK[S.id] !== false && ST.symbol === S.id && feed.kind === 'api') return 'api';
    if (EOD.data && EOD.data[S.px]) return 'eod';
    return EOD.failed ? 'sim' : 'eod';
  }
  // version 3.6: who provides this market's prices right now (shown in the market list when "Data providers" is on)
  function pvOf(S) {
    const src = srcOf(S);
    if (src === 'sim') return t('pvSim');
    if (src === 'need') return t('pvNeed');
    if (S.oa && preferWorker(S) && src === 'live') return t('pvOa', { i: S.oa.replace('_', '/') });
    let w = '';
    if (S.src === 'binance') w = S.id === 'EURUSD' ? t('pvBnFx') : t('pvBn');
    else if (S.src === 'paxg') w = src === 'live' ? t('pvPaxg') : t('pvEod');
    else if (src === 'api' || src === 'live') w = t('pvYh');
    else w = t('pvEod');
    return w + (S.oa && !preferWorker(S) ? ' · ' + t('pvCanOa') : '');
  }
  function srcTag(src) { return src === 'sim' ? 'SIM' : src === 'eod' ? 'EOD' : src === 'need' ? t('wkTag') : 'LIVE'; }
  function setQuote(id, px, o) {
    if (!isFinite(px)) return;
    const q = Q[id] || (Q[id] = { spark: [] });
    const prev = q.px;
    q.px = px;
    if (o) {
      if (isFinite(o.ref)) q.ref = o.ref;
      if (isFinite(o.hi)) q.hi = o.hi;
      if (isFinite(o.lo)) q.lo = o.lo;
      if (o.src) q.src = o.src;
      if (o.spark) q.spark = o.spark;
      if (o.date) q.date = o.date;
    }
    if (isFinite(q.hi) && px > q.hi) q.hi = px;
    if (isFinite(q.lo) && px < q.lo) q.lo = px;
    q.t = Date.now();
    if (prev != null && prev !== px) {
      q.dir = px > prev ? 1 : -1;
      checkAlerts(id, prev, px);
    }
    renderQuotes(false);
  }
  function simQuotesTick() {
    SYMBOLS.forEach(S => {
      if (srcOf(S) !== 'sim') return;
      const r = simQuote(S);
      setQuote(S.id, r.px, { ref: r.ref, hi: r.hi, lo: r.lo, src: 'sim', spark: r.spark });
    });
  }
  const alertSeen = {};
  function checkAlerts(id, prev, px) {
    const list = ST.drawings[id];
    if (!list) return;
    for (const d of list) {
      if ((d.type !== 'hline' && d.type !== 'hray') || d.hidden) continue;
      const lvl = d.pts[0].p;
      if ((prev < lvl && px >= lvl) || (prev > lvl && px <= lvl)) {
        if (Date.now() - (alertSeen[d.id] || 0) < 30000) continue;
        alertSeen[d.id] = Date.now();
        const S = SYM[id];
        Island.flash('bell', S.id + ' · ' + (d.text ? d.text + ' · ' : '') + t('islHit', { p: fmtPx(S, lvl) }), { ms: 4000 });
        try { if (navigator.vibrate) navigator.vibrate([30, 40, 30]); } catch (e) { /* not supported */ }
      }
    }
  }
  let quoteTimer = 0, quoteLast = 0;
  function renderQuotes(force) {
    const now = Date.now();
    if (!force && now - quoteLast < 450) {
      if (!quoteTimer) quoteTimer = setTimeout(() => { quoteTimer = 0; renderQuotes(true); }, 460 - (now - quoteLast));
      return;
    }
    quoteLast = now;
    if (ST.tab === 'home') $$('#homeCards [data-sym]').forEach(updateQuoteEl);
    if (ST.tab === 'watch') $$('#watchList [data-sym]').forEach(updateQuoteEl);
    Island.update();
    renderCtabsPx();
  }
  function qChange(S) {
    const q = Q[S.id];
    if (!q || !isFinite(q.px) || !isFinite(q.ref) || !q.ref) return { abs: NaN, pct: NaN };
    return { abs: q.px - q.ref, pct: (q.px / q.ref - 1) * 100 };
  }
  function updateQuoteEl(el) {
    const S = SYM[el.dataset.sym];
    if (!S) return;
    const q = Q[S.id] || {};
    const ch = qChange(S);
    const up = !(ch.abs < 0);
    const src = srcOf(S);
    const tag = el.querySelector('[data-q="tag"]');
    if (tag) {
      tag.textContent = srcTag(src);
      tag.className = 'mc-tag ' + src;
    }
    const pxEl = el.querySelector('[data-q="px"]');
    if (pxEl) pxEl.innerHTML = esc(fmtPx(S, q.px)) + (pxEl.dataset.ccy ? ' <small>' + esc(S.ccy) + '</small>' : '');
    const chEl = el.querySelector('[data-q="chg"]');
    if (chEl) {
      chEl.className = 'mc-chg ' + (up ? 'up' : 'dn');
      chEl.innerHTML = esc(fmtChg(S, ch.abs)) + ' <small>' + esc(fmtPct(ch.pct)) + '</small>';
    }
    const badge = el.querySelector('[data-q="badge"]');
    if (badge) {
      badge.className = up ? 'up' : 'dn';
      badge.textContent = fmtPct(ch.pct);
    }
    const sub = el.querySelector('[data-q="sub"]');
    if (sub) sub.textContent = tn(S.nm) + ' · ' + srcTag(src);
    const cv2 = el.querySelector('[data-q="spark"]');
    if (cv2) drawSpark(cv2, sparkOf(S), q.ref, up);
  }
  function sparkOf(S) {
    const q = Q[S.id];
    if (!q) return [];
    const a = (q.spark || []).slice();
    if (isFinite(q.px)) {
      if (a.length) a[a.length - 1] = q.px;
      else a.push(q.px);
    }
    return a;
  }
  function drawSpark(c2, arr, ref, up) {
    const w = c2.clientWidth, h = c2.clientHeight;
    if (!w || !h) return;
    const r = Math.min(3, window.devicePixelRatio || 1);
    if (c2.width !== Math.round(w * r) || c2.height !== Math.round(h * r)) {
      c2.width = Math.round(w * r);
      c2.height = Math.round(h * r);
    }
    const c = c2.getContext('2d');
    c.setTransform(r, 0, 0, r, 0, 0);
    c.clearRect(0, 0, w, h);
    if (!arr || arr.length < 2) return;
    let mn = Infinity, mx = -Infinity;
    arr.forEach(v => { if (v < mn) mn = v; if (v > mx) mx = v; });
    if (isFinite(ref)) { mn = Math.min(mn, ref); mx = Math.max(mx, ref); }
    if (mx === mn) { mx += 1; mn -= 1; }
    const padT = 6, padB = 4;
    const X = i => (i / (arr.length - 1)) * w;
    const Y = v => padT + (1 - (v - mn) / (mx - mn)) * (h - padT - padB);
    const col = up ? UP : DN;
    const grad = c.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, rgba(col, 0.28));
    grad.addColorStop(1, rgba(col, 0));
    c.beginPath();
    arr.forEach((v, i) => (i ? c.lineTo(X(i), Y(v)) : c.moveTo(X(i), Y(v))));
    c.lineTo(w, h);
    c.lineTo(0, h);
    c.closePath();
    c.fillStyle = grad;
    c.fill();
    if (isFinite(ref)) {
      c.setLineDash([2, 3]);
      c.strokeStyle = 'rgba(255,255,255,.28)';
      c.lineWidth = 1;
      c.beginPath();
      c.moveTo(0, Y(ref));
      c.lineTo(w, Y(ref));
      c.stroke();
      c.setLineDash([]);
    }
    c.beginPath();
    arr.forEach((v, i) => (i ? c.lineTo(X(i), Y(v)) : c.moveTo(X(i), Y(v))));
    c.strokeStyle = col;
    c.lineWidth = 1.6;
    c.lineJoin = 'round';
    c.stroke();
  }

  /* ===================================================================
     7. THE CHART (Lightweight Charts v5) — look, chart type, price scale, indicators, legend
     =================================================================== */
  let LW = null, chart = null, mainS = null, watermark = null;
  let indInst = {};      // indicator key -> { series: [...], pane }
  let OUT = {};          // indicator key -> output arrays
  let bars = [], times = [];
  let refP = 0, loadedKey = '';
  const feed = { token: 0, kind: '', ws: null, poll: 0, wsOpen: false };
  let crossIdx = null;

  function ensureLib() {
    if (window.LightweightCharts) return Promise.resolve(window.LightweightCharts);
    return new Promise((resolve, reject) => {
      const sc = document.createElement('script');
      sc.src = 'vendor/lightweight-charts.standalone.production.js';
      sc.onload = () => (window.LightweightCharts ? resolve(window.LightweightCharts) : reject(new Error('lib')));
      sc.onerror = () => reject(new Error('lib'));
      document.head.appendChild(sc);
    });
  }
  function tfSec() { return TF[ST.tf].s; }
  function scrollOpts() {
    if (ST.lock) {
      // locked: the chart stays still under the finger, but the price / time axes can still be dragged
      return {
        handleScroll: { mouseWheel: false, pressedMouseMove: false, horzTouchDrag: false, vertTouchDrag: false },
        handleScale: { axisPressedMouseMove: { time: true, price: true }, axisDoubleClickReset: { time: true, price: true }, mouseWheel: false, pinch: false }
      };
    }
    return {
      handleScroll: { mouseWheel: true, pressedMouseMove: true, horzTouchDrag: true, vertTouchDrag: true },
      handleScale: { axisPressedMouseMove: { time: true, price: true }, axisDoubleClickReset: { time: true, price: true }, mouseWheel: true, pinch: true }
    };
  }
  function createChart() {
    if (chart) return;
    LW = window.LightweightCharts;
    chart = LW.createChart($('#chart'), Object.assign({
      autoSize: true,
      layout: {
        background: { type: LW.ColorType.Solid, color: '#000000' },
        textColor: '#b2b5be',
        fontSize: 11,
        fontFamily: FONT,
        // the TradingView credit is in the Menu (About) and in Settings instead of the small logo on the chart
        attributionLogo: false,
        panes: { separatorColor: 'rgba(255,255,255,.10)', separatorHoverColor: 'rgba(47,123,255,.35)', enableResize: true }
      },
      crosshair: {
        mode: LW.CrosshairMode.Normal,
        vertLine: { color: 'rgba(200,210,230,.38)', labelBackgroundColor: '#2a3550', style: LW.LineStyle.Dashed, width: 1 },
        horzLine: { color: 'rgba(200,210,230,.38)', labelBackgroundColor: '#2a3550', style: LW.LineStyle.Dashed, width: 1 }
      },
      rightPriceScale: { borderColor: 'rgba(255,255,255,.10)' },
      timeScale: {
        borderColor: 'rgba(255,255,255,.10)',
        timeVisible: true,
        secondsVisible: false,
        rightOffset: 10,
        barSpacing: 7,
        tickMarkFormatter: (time, type) => {
          const d = new Date(time * 1000);
          if (type === 0) return String(d.getFullYear());
          if (type === 1) return MON[lang()][d.getMonth()];
          if (type === 2) return String(d.getDate());
          return pad(d.getHours()) + ':' + pad(d.getMinutes());
        }
      },
      localization: { locale: 'en-US', timeFormatter: time => fmtDate(time, tfSec() < 86400) },
      kineticScroll: { touch: true, mouse: false }
    }, scrollOpts()));
    applyLook();
    makeMain();
    chart.subscribeCrosshairMove(onCrosshair);
    buildIndicators();
    initDrawing();
    histInit();
    Clock.start();
    setInterval(syncScaleBtns, 500);
  }

  // ---- look: background, grid, text, watermark ----
  function applyLook() {
    if (!chart) return;
    const L = ST.look;
    // the chart itself is see-through: the colour / gradient is painted by its box, so the background art can sit between
    const bg = { type: LW.ColorType.Solid, color: 'rgba(0,0,0,0)' };
    const gc = rgba('#ffffff', L.gridA);
    chart.applyOptions({
      layout: { background: bg, textColor: L.text },
      grid: { vertLines: { visible: L.gridV, color: gc }, horzLines: { visible: L.gridH, color: gc } }
    });
    const wrapEl = $('#chartWrap');
    if (wrapEl) wrapEl.style.background = L.bgMode === 'gradient' ? 'linear-gradient(' + L.bg1 + ',' + L.bg2 + ')' : L.bg1;
    updateWatermark();
  }
  function updateWatermark() {
    if (!chart) return;
    try {
      if (watermark) { watermark.detach(); watermark = null; }
      if (!ST.look.wm || typeof LW.createTextWatermark !== 'function') return;
      const S = SYM[ST.symbol];
      watermark = LW.createTextWatermark(chart.panes()[0], {
        horzAlign: 'center', vertAlign: 'center',
        lines: [
          { text: S.id + ', ' + ST.tf, color: 'rgba(255,255,255,0.06)', fontSize: isPhone() ? 30 : 56, fontStyle: '700' },
          { text: tn(S.full), color: 'rgba(255,255,255,0.05)', fontSize: isPhone() ? 12 : 16 }
        ]
      });
    } catch (e) { watermark = null; }
  }

  // ---- the main price series, by chart type ----
  function isLineType() { return ['line', 'step', 'area', 'baseline'].indexOf(ST.ctype) >= 0; }
  function makeMain() {
    if (!chart) return;
    // NOTE (v3 fix): the new series is added BEFORE the old one is removed. Removing first could leave the
    // price pane empty for a moment; the library then deletes that pane and the AO pane slid into its place,
    // which squashed the price into a thin line and blew the AO up (the bug in the owner's photo).
    const old = mainS;
    const L = ST.look;
    const up = L.up, dn = L.dn;
    const mono = up.toLowerCase() === dn.toLowerCase();
    const S = SYM[ST.symbol];
    const dp = dpOf(S, refP || S.seed);
    const pf = { type: 'price', precision: dp, minMove: Math.pow(10, -dp) };
    const common = { priceFormat: pf, priceLineColor: rgba('#c8d2e6', 0.55), priceLineStyle: LW.LineStyle.Dotted };
    let s;
    switch (ST.ctype) {
      case 'bars':
        // thin, slightly softened bars: they stay light when zoomed right in (the owner found thick bars heavy)
        s = chart.addSeries(LW.BarSeries, Object.assign({ upColor: mono ? rgba(up, 0.9) : up, downColor: mono ? rgba(dn, 0.62) : dn, thinBars: true, openVisible: true }, common), 0);
        break;
      case 'hollow':
        s = chart.addSeries(LW.CandlestickSeries, Object.assign({ upColor: 'rgba(0,0,0,0)', downColor: dn, borderUpColor: up, borderDownColor: dn, wickUpColor: up, wickDownColor: dn }, common), 0);
        break;
      case 'line':
        s = chart.addSeries(LW.LineSeries, Object.assign({ color: up, lineWidth: 2 }, common), 0);
        break;
      case 'step':
        s = chart.addSeries(LW.LineSeries, Object.assign({ color: up, lineWidth: 2, lineType: LW.LineType.WithSteps }, common), 0);
        break;
      case 'area':
        s = chart.addSeries(LW.AreaSeries, Object.assign({ lineColor: up, topColor: rgba(up, 0.32), bottomColor: rgba(up, 0), lineWidth: 2 }, common), 0);
        break;
      case 'baseline':
        s = chart.addSeries(LW.BaselineSeries, Object.assign({
          baseValue: { type: 'price', price: refP || S.seed },
          topLineColor: UP, topFillColor1: rgba(UP, 0.28), topFillColor2: rgba(UP, 0.04),
          bottomLineColor: DN, bottomFillColor1: rgba(DN, 0.04), bottomFillColor2: rgba(DN, 0.28), lineWidth: 2
        }, common), 0);
        break;
      default: // candles + Heikin Ashi
        s = chart.addSeries(LW.CandlestickSeries, Object.assign(mono
          ? { upColor: up, downColor: L.bg1 === '#000000' ? '#000000' : rgba(dn, 0.15), borderUpColor: up, borderDownColor: dn, wickUpColor: up, wickDownColor: dn }
          : { upColor: up, downColor: dn, borderUpColor: up, borderDownColor: dn, wickUpColor: up, wickDownColor: dn }, common), 0);
    }
    mainS = s;
    if (old) { try { chart.removeSeries(old); } catch (e) { /* gone */ } }
    applyScale();
    if (bars.length) pushMainData();
    checkPanes();
  }
  // safety net: the price series must live in the first pane — if not, rebuild every series in order
  function checkPanes() {
    try {
      const ps = chart.panes();
      if (ps.length && ps[0].getSeries().indexOf(mainS) >= 0) return;
      Object.keys(indInst).forEach(k => indInst[k].series.forEach(x => { try { chart.removeSeries(x); } catch (e) { /* gone */ } }));
      indInst = {};
      chart.panes().slice().reverse().forEach(pn => pn.getSeries().forEach(x => { try { chart.removeSeries(x); } catch (e) { /* gone */ } }));
      mainS = null;
      makeMain();
      buildIndicators();
    } catch (e) { /* older library */ }
  }
  function haBars() {
    const out = new Array(bars.length);
    let po = NaN, pc = NaN;
    for (let i = 0; i < bars.length; i++) {
      const b = bars[i];
      const c = (b.open + b.high + b.low + b.close) / 4;
      const o = isFinite(po) ? (po + pc) / 2 : (b.open + b.close) / 2;
      out[i] = { time: b.time, open: o, high: Math.max(b.high, o, c), low: Math.min(b.low, o, c), close: c };
      po = o;
      pc = c;
    }
    return out;
  }
  function mainData() {
    if (isLineType()) return bars.map(b => ({ time: b.time, value: b.close }));
    if (ST.ctype === 'ha') return haBars();
    return bars.map(b => ({ time: b.time, open: b.open, high: b.high, low: b.low, close: b.close }));
  }
  function pushMainData() {
    if (!mainS) return;
    try { mainS.setData(mainData()); } catch (e) { /* ignore */ }
  }
  function updateMainLast() {
    const i = bars.length - 1;
    if (i < 0 || !mainS) return;
    const b = bars[i];
    let p;
    if (isLineType()) p = { time: b.time, value: b.close };
    else if (ST.ctype === 'ha') { const ha = haBars(); p = ha[i]; }
    else p = { time: b.time, open: b.open, high: b.high, low: b.low, close: b.close };
    try { mainS.update(p); } catch (e) { pushMainData(); }
  }
  function setChartType(k) {
    if (!CTYPES.some(c => c.k === k)) return;
    ST.ctype = k;
    saveState(false);
    makeMain();
    buildIndicators(); // keeps the indicator lines drawn on top of the new price series
    D.ver++;
  }

  // ---- price scale: A = auto, L = log (TradingView-style buttons in the corner) ----
  function applyScale() {
    if (!mainS) return;
    try { mainS.priceScale().applyOptions({ autoScale: ST.scale.auto, mode: ST.scale.mode, scaleMargins: { top: 0.08, bottom: ST.ind.vol.on ? 0.2 : 0.06 } }); } catch (e) { /* ignore */ }
    syncScaleBtns();
  }
  function syncScaleBtns() {
    if (!mainS) return;
    let auto = ST.scale.auto;
    try { auto = mainS.priceScale().options().autoScale; } catch (e) { /* ignore */ }
    if (auto !== ST.scale.auto) { ST.scale.auto = auto; saveState(false); }
    const box = $('#scaleBtns');
    if (!box) return;
    const a = box.querySelector('[data-sc="auto"]'), l = box.querySelector('[data-sc="log"]');
    if (a) a.classList.toggle('on', auto);
    if (l) l.classList.toggle('on', ST.scale.mode === 1);
    try {
      const pw = chart.priceScale('right').width();
      const th = chart.timeScale().height();
      box.style.width = Math.max(56, pw) + 'px';
      box.style.height = Math.max(24, th) + 'px';
    } catch (e) { /* ignore */ }
  }
  function scaleAct(k) {
    if (k === 'auto') {
      ST.scale.auto = !ST.scale.auto;
      Island.flash(ST.scale.auto ? 'check' : 'unlock', t(ST.scale.auto ? 'islAutoOn' : 'islAutoOff'), { ms: 1600 });
    } else if (k === 'log') {
      ST.scale.mode = ST.scale.mode === 1 ? 0 : 1;
      Island.flash('info', t(ST.scale.mode === 1 ? 'islLogOn' : 'islLogOff'), { ms: 1300 });
    } else if (k === 'pct') {
      ST.scale.mode = ST.scale.mode === 2 ? 0 : 2;
    }
    saveState(false);
    applyScale();
    D.ver++;
  }

  // ---- indicator maths ----
  function smaArr(src, p) {
    const out = new Float64Array(src.length).fill(NaN);
    let s = 0, cnt = 0;
    for (let i = 0; i < src.length; i++) {
      const v = src[i];
      if (!isFinite(v)) { s = 0; cnt = 0; continue; }
      s += v;
      cnt++;
      if (cnt > p) s -= src[i - p];
      if (cnt >= p) out[i] = s / p;
    }
    return out;
  }
  function emaArr(src, p) {
    const out = new Float64Array(src.length).fill(NaN);
    const k = 2 / (p + 1);
    let prev = NaN, s = 0, cnt = 0;
    for (let i = 0; i < src.length; i++) {
      const v = src[i];
      if (!isFinite(v)) continue;
      if (!isFinite(prev)) {
        s += v;
        cnt++;
        if (cnt === p) { prev = s / p; out[i] = prev; }
      } else {
        prev = prev + k * (v - prev);
        out[i] = prev;
      }
    }
    return out;
  }
  function wilder(src, p) {
    const out = new Float64Array(src.length).fill(NaN);
    let s = 0, cnt = 0, prev = NaN;
    for (let i = 0; i < src.length; i++) {
      const v = src[i];
      if (!isFinite(v)) continue;
      if (!isFinite(prev)) {
        s += v;
        cnt++;
        if (cnt === p) { prev = s / p; out[i] = prev; }
      } else {
        prev = (prev * (p - 1) + v) / p;
        out[i] = prev;
      }
    }
    return out;
  }
  function hhArr(src, p) {
    const out = new Float64Array(src.length).fill(NaN);
    for (let i = p - 1; i < src.length; i++) { let m = -Infinity; for (let j = i - p + 1; j <= i; j++) if (src[j] > m) m = src[j]; out[i] = m; }
    return out;
  }
  function llArr(src, p) {
    const out = new Float64Array(src.length).fill(NaN);
    for (let i = p - 1; i < src.length; i++) { let m = Infinity; for (let j = i - p + 1; j <= i; j++) if (src[j] < m) m = src[j]; out[i] = m; }
    return out;
  }
  function stdevArr(src, p, mean) {
    const out = new Float64Array(src.length).fill(NaN);
    for (let i = p - 1; i < src.length; i++) {
      if (!isFinite(mean[i])) continue;
      let v = 0;
      for (let j = i - p + 1; j <= i; j++) { const d = src[j] - mean[i]; v += d * d; }
      out[i] = Math.sqrt(v / p);
    }
    return out;
  }
  function rsiArr(src, p) {
    const out = new Float64Array(src.length).fill(NaN);
    let ag = 0, al = 0, n = 0, start = -1;
    for (let i = 1; i < src.length; i++) {
      if (!isFinite(src[i]) || !isFinite(src[i - 1])) continue;
      if (start < 0) start = i;
      const ch = src[i] - src[i - 1];
      const g = ch > 0 ? ch : 0, l = ch < 0 ? -ch : 0;
      n++;
      if (n <= p) {
        ag += g;
        al += l;
        if (n === p) { ag /= p; al /= p; out[i] = al === 0 ? 100 : 100 - 100 / (1 + ag / al); }
      } else {
        ag = (ag * (p - 1) + g) / p;
        al = (al * (p - 1) + l) / p;
        out[i] = al === 0 ? 100 : 100 - 100 / (1 + ag / al);
      }
    }
    return out;
  }
  function trArr(H, L, C) {
    const out = new Float64Array(C.length);
    for (let i = 0; i < C.length; i++) {
      out[i] = i === 0 ? H[i] - L[i] : Math.max(H[i] - L[i], Math.abs(H[i] - C[i - 1]), Math.abs(L[i] - C[i - 1]));
    }
    return out;
  }
  function calcInd(k, p, n) {
    const O = new Float64Array(n), H = new Float64Array(n), L = new Float64Array(n), C = new Float64Array(n), V = new Float64Array(n);
    for (let i = 0; i < n; i++) { const b = bars[i]; O[i] = b.open; H[i] = b.high; L[i] = b.low; C[i] = b.close; V[i] = b.volume || 0; }
    const nan = () => new Float64Array(n).fill(NaN);
    switch (k) {
      case 'vol': return [V];
      case 'ao': case 'ewo': {
        const src = new Float64Array(n);
        for (let i = 0; i < n; i++) src[i] = k === 'ao' ? (H[i] + L[i]) / 2 : C[i];
        const f = smaArr(src, p.f), s = smaArr(src, p.s), o = nan();
        for (let i = 0; i < n; i++) if (isFinite(f[i]) && isFinite(s[i])) o[i] = f[i] - s[i];
        return [o];
      }
      case 'rsi': return [rsiArr(C, p.p)];
      case 'macd': {
        const ef = emaArr(C, p.f), es = emaArr(C, p.s), m = nan();
        for (let i = 0; i < n; i++) if (isFinite(ef[i]) && isFinite(es[i])) m[i] = ef[i] - es[i];
        const sg = emaArr(m, p.g), h = nan();
        for (let i = 0; i < n; i++) if (isFinite(m[i]) && isFinite(sg[i])) h[i] = m[i] - sg[i];
        return [h, m, sg];
      }
      case 'stoch': {
        const hh = hhArr(H, p.k), ll = llArr(L, p.k), raw = nan();
        for (let i = 0; i < n; i++) if (isFinite(hh[i])) raw[i] = hh[i] === ll[i] ? 50 : (C[i] - ll[i]) / (hh[i] - ll[i]) * 100;
        const K = smaArr(raw, p.s);
        return [K, smaArr(K, p.d)];
      }
      case 'srsi': {
        const r = rsiArr(C, p.r), hh = nan(), ll = nan(), raw = nan();
        for (let i = 0; i < n; i++) {
          if (i < p.k - 1) continue;
          let mx = -Infinity, mn = Infinity, ok = true;
          for (let j = i - p.k + 1; j <= i; j++) { if (!isFinite(r[j])) { ok = false; break; } if (r[j] > mx) mx = r[j]; if (r[j] < mn) mn = r[j]; }
          if (!ok) continue;
          hh[i] = mx; ll[i] = mn;
          raw[i] = mx === mn ? 50 : (r[i] - mn) / (mx - mn) * 100;
        }
        const K = smaArr(raw, p.s);
        return [K, smaArr(K, p.d)];
      }
      case 'cci': {
        const tp = new Float64Array(n);
        for (let i = 0; i < n; i++) tp[i] = (H[i] + L[i] + C[i]) / 3;
        const m = smaArr(tp, p.p), o = nan();
        for (let i = p.p - 1; i < n; i++) {
          let md = 0;
          for (let j = i - p.p + 1; j <= i; j++) md += Math.abs(tp[j] - m[i]);
          md /= p.p;
          o[i] = md ? (tp[i] - m[i]) / (0.015 * md) : 0;
        }
        return [o];
      }
      case 'willr': {
        const hh = hhArr(H, p.p), ll = llArr(L, p.p), o = nan();
        for (let i = 0; i < n; i++) if (isFinite(hh[i])) o[i] = hh[i] === ll[i] ? -50 : (hh[i] - C[i]) / (hh[i] - ll[i]) * -100;
        return [o];
      }
      case 'adx': {
        const tr = trArr(H, L, C), pdm = new Float64Array(n), mdm = new Float64Array(n);
        for (let i = 1; i < n; i++) {
          const up = H[i] - H[i - 1], dn = L[i - 1] - L[i];
          pdm[i] = up > dn && up > 0 ? up : 0;
          mdm[i] = dn > up && dn > 0 ? dn : 0;
        }
        const str = wilder(tr, p.p), sp = wilder(pdm, p.p), sm = wilder(mdm, p.p);
        const pdi = nan(), mdi = nan(), dx = nan();
        for (let i = 0; i < n; i++) {
          if (!isFinite(str[i]) || !str[i]) continue;
          pdi[i] = 100 * sp[i] / str[i];
          mdi[i] = 100 * sm[i] / str[i];
          const s = pdi[i] + mdi[i];
          dx[i] = s ? 100 * Math.abs(pdi[i] - mdi[i]) / s : 0;
        }
        return [wilder(dx, p.p), pdi, mdi];
      }
      case 'atr': return [wilder(trArr(H, L, C), p.p)];
      case 'obv': {
        const o = new Float64Array(n);
        for (let i = 1; i < n; i++) o[i] = o[i - 1] + (C[i] > C[i - 1] ? V[i] : C[i] < C[i - 1] ? -V[i] : 0);
        return [o];
      }
      case 'sma1': case 'sma2': return [smaArr(C, p.p)];
      case 'ema': case 'ema2': return [emaArr(C, p.p)];
      case 'bb': {
        const m = smaArr(C, p.p), sd = stdevArr(C, p.p, m), u = nan(), l = nan();
        for (let i = 0; i < n; i++) if (isFinite(sd[i])) { u[i] = m[i] + p.m * sd[i]; l[i] = m[i] - p.m * sd[i]; }
        return [u, m, l];
      }
      case 'donch': {
        const hh = hhArr(H, p.p), ll = llArr(L, p.p), m = nan();
        for (let i = 0; i < n; i++) if (isFinite(hh[i])) m[i] = (hh[i] + ll[i]) / 2;
        return [hh, m, ll];
      }
      case 'kelt': {
        const m = emaArr(C, p.p), at = wilder(trArr(H, L, C), p.p), u = nan(), l = nan();
        for (let i = 0; i < n; i++) if (isFinite(m[i]) && isFinite(at[i])) { u[i] = m[i] + p.m * at[i]; l[i] = m[i] - p.m * at[i]; }
        return [u, m, l];
      }
      case 'vwap': {
        const o = nan();
        let day = -1, pv = 0, vv = 0;
        for (let i = 0; i < n; i++) {
          const dkey = Math.floor(bars[i].time / 86400);
          if (dkey !== day || tfSec() >= 86400) { day = dkey; pv = 0; vv = 0; }
          const tp = (H[i] + L[i] + C[i]) / 3;
          pv += tp * V[i];
          vv += V[i];
          if (vv > 0) o[i] = pv / vv;
        }
        return [o];
      }
      case 'psar': {
        const o = nan();
        if (n < 3) return [o];
        let up = C[1] >= C[0], af = p.a, ep = up ? H[0] : L[0], sar = up ? L[0] : H[0];
        for (let i = 1; i < n; i++) {
          sar = sar + af * (ep - sar);
          if (up) {
            sar = Math.min(sar, L[i - 1], i > 1 ? L[i - 2] : L[i - 1]);
            if (L[i] < sar) { up = false; sar = ep; ep = L[i]; af = p.a; }
            else if (H[i] > ep) { ep = H[i]; af = Math.min(p.x, af + p.a); }
          } else {
            sar = Math.max(sar, H[i - 1], i > 1 ? H[i - 2] : H[i - 1]);
            if (H[i] > sar) { up = true; sar = ep; ep = H[i]; af = p.a; }
            else if (L[i] < ep) { ep = L[i]; af = Math.min(p.x, af + p.a); }
          }
          o[i] = sar;
        }
        return [o];
      }
      case 'ichi': {
        const sh = p.b; // spans are drawn this many bars ahead, chikou this many behind
        const tenkan = nan(), kijun = nan();
        const h1 = hhArr(H, p.t), l1 = llArr(L, p.t), h2 = hhArr(H, p.b), l2 = llArr(L, p.b), h3 = hhArr(H, p.s), l3 = llArr(L, p.s);
        for (let i = 0; i < n; i++) {
          if (isFinite(h1[i])) tenkan[i] = (h1[i] + l1[i]) / 2;
          if (isFinite(h2[i])) kijun[i] = (h2[i] + l2[i]) / 2;
        }
        const m = n + sh;
        const spanA = new Float64Array(m).fill(NaN), spanB = new Float64Array(m).fill(NaN), chik = new Float64Array(m).fill(NaN);
        const tk = new Float64Array(m).fill(NaN), kj = new Float64Array(m).fill(NaN);
        for (let i = 0; i < n; i++) {
          tk[i] = tenkan[i];
          kj[i] = kijun[i];
          if (isFinite(tenkan[i]) && isFinite(kijun[i])) spanA[i + sh] = (tenkan[i] + kijun[i]) / 2;
          if (isFinite(h3[i])) spanB[i + sh] = (h3[i] + l3[i]) / 2;
          if (i - sh >= 0) chik[i - sh] = C[i];
        }
        return [tk, kj, spanA, spanB, chik];
      }
      default: return [];
    }
  }
  // time of index i, also beyond the last bar (Ichimoku looks ahead)
  function timeAt(i) {
    if (i < bars.length) return bars[i].time;
    const tf = TF[ST.tf];
    let tm = bars[bars.length - 1].time;
    for (let j = bars.length - 1; j < i; j++) tm = bucketNext(tf, tm);
    return tm;
  }
  // version 3.1: every indicator can have its own colours (Indicators sheet → the dots next to each one)
  function indColor(k, j) {
    const st = ST.ind[k];
    const o = IND[k] && IND[k].outs[j];
    return (st && st.c && st.c[j]) || (o && o.c) || '#9aa4b5';
  }
  function histColor(k, arr, i) {
    const v = arr[i], pv = i > 0 ? arr[i - 1] : NaN;
    const st = ST.ind[k] || {};
    const U = st.cu || '#22ab94', N = st.cd || '#f23645';
    if (k === 'ao') return (!isFinite(pv) || v >= pv) ? rgba(U, 0.66) : rgba(N, 0.62);
    if (k === 'ewo') return v >= 0 ? ((!isFinite(pv) || v >= pv) ? rgba(U, 0.95) : rgba(U, 0.5)) : ((!isFinite(pv) || v <= pv) ? rgba(N, 0.95) : rgba(N, 0.5));
    if (k === 'macd') {
      const rising = !isFinite(pv) || v >= pv;
      return v >= 0 ? (rising ? rgba(U, 0.85) : rgba(U, 0.45)) : (rising ? rgba(N, 0.45) : rgba(N, 0.85));
    }
    if (k === 'vol') { const b = bars[i]; return b && b.close >= b.open ? rgba(U, 0.3) : rgba(N, 0.3); }
    return 'rgba(154,164,181,.6)';
  }
  function buildIndicators() {
    if (!chart) return;
    Object.keys(indInst).forEach(k => {
      indInst[k].series.forEach(s => { try { chart.removeSeries(s); } catch (e) { /* gone */ } });
    });
    indInst = {};
    try {
      const ps = chart.panes();
      for (let i = ps.length - 1; i > 0; i--) if (!ps[i].getSeries().length) chart.removePane(i);
    } catch (e) { /* older library */ }
    const S = SYM[ST.symbol];
    const dp = dpOf(S, refP || S.seed);
    const pf = { type: 'price', precision: dp, minMove: Math.pow(10, -dp) };
    let pane = 1;
    IND_DEF.forEach(def => {
      const st = ST.ind[def.k];
      if (!st || !st.on) return;
      const pi = def.pane ? pane++ : 0;
      const series = [];
      def.outs.forEach((o, j) => {
        let s;
        // 0–100 style oscillators: 1 decimal; price-based ones (AO, EWO, MACD …): like the price, one more for tiny prices
        const odp = ['rsi', 'stoch', 'srsi', 'cci', 'willr', 'adx'].indexOf(def.k) >= 0 ? 1 : Math.min(8, dp <= 2 ? 2 : dp + 1);
        const fmt = def.pane
          ? (def.k === 'obv' ? { type: 'volume' } : { type: 'price', precision: odp, minMove: Math.pow(10, -odp) })
          : pf;
        if (def.k === 'vol') {
          s = chart.addSeries(LW.HistogramSeries, { priceFormat: { type: 'volume' }, priceScaleId: 'vol', lastValueVisible: false, priceLineVisible: false }, 0);
          s.priceScale().applyOptions({ scaleMargins: { top: 0.82, bottom: 0 } });
        } else if (o.t === 'hist') {
          s = chart.addSeries(LW.HistogramSeries, { priceFormat: fmt, priceLineVisible: false, lastValueVisible: j === 0 && def.pane }, pi);
        } else if (o.t === 'dots') {
          s = chart.addSeries(LW.LineSeries, { color: indColor(def.k, j), lineVisible: false, pointMarkersVisible: true, pointMarkersRadius: 1.6, priceFormat: fmt, priceLineVisible: false, lastValueVisible: false, crosshairMarkerVisible: false }, pi);
        } else {
          s = chart.addSeries(LW.LineSeries, {
            color: indColor(def.k, j), lineWidth: o.w || 2, lineStyle: o.dash ? LW.LineStyle.Dashed : LW.LineStyle.Solid,
            priceFormat: fmt, priceLineVisible: false, lastValueVisible: def.pane && j === 0, crosshairMarkerVisible: false
          }, pi);
        }
        series.push(s);
      });
      (def.lines || []).forEach(v => {
        try {
          series[0].createPriceLine({ price: v, color: v === 50 || v === 0 || v === -50 ? 'rgba(255,255,255,.12)' : 'rgba(154,164,181,.4)', lineWidth: 1, lineStyle: v === 0 ? LW.LineStyle.Solid : LW.LineStyle.Dashed, axisLabelVisible: false, title: '' });
        } catch (e) { /* ignore */ }
      });
      indInst[def.k] = { series, pane: pi };
    });
    setPaneHeights();
    applyScale();
    pushIndicatorData();
  }
  function setPaneHeights() {
    try {
      const ps = chart.panes();
      if (ps.length < 2) return;
      const sub = ps.length > 3 ? 0.22 : ps.length > 2 ? 0.27 : 0.32;
      ps.forEach((p, i) => { if (typeof p.setStretchFactor === 'function') p.setStretchFactor(i === 0 ? 1 : sub); });
    } catch (e) { /* ignore */ }
  }
  function calcIndicators() {
    OUT = {};
    const n = bars.length;
    if (!n) return;
    Object.keys(indInst).forEach(k => { OUT[k] = calcInd(k, ST.ind[k], n); });
  }
  function seriesPoints(k, j, arr) {
    const def = IND[k];
    const o = def.outs[j];
    const pts = [];
    const len = arr.length;
    for (let i = 0; i < len; i++) {
      if (!isFinite(arr[i])) continue;
      if (i >= bars.length && k !== 'ichi') break;
      const p = { time: timeAt(i), value: arr[i] };
      if (o.t === 'hist') p.color = histColor(k, arr, i);
      pts.push(p);
    }
    return pts;
  }
  function pushIndicatorData() {
    if (!chart) return;
    calcIndicators();
    Object.keys(indInst).forEach(k => {
      const outs = OUT[k] || [];
      indInst[k].series.forEach((s, j) => {
        try { s.setData(outs[j] ? seriesPoints(k, j, outs[j]) : []); } catch (e) { /* ignore */ }
      });
    });
  }
  function updateIndicatorsLast() {
    if (!bars.length) return;
    calcIndicators();
    const i = bars.length - 1, time = bars[i].time;
    Object.keys(indInst).forEach(k => {
      const def = IND[k];
      const outs = OUT[k] || [];
      if (def.full) {
        indInst[k].series.forEach((s, j) => { try { s.setData(seriesPoints(k, j, outs[j])); } catch (e) { /* ignore */ } });
        return;
      }
      indInst[k].series.forEach((s, j) => {
        const arr = outs[j];
        if (!arr || !isFinite(arr[i])) return;
        const p = { time, value: arr[i] };
        if (def.outs[j].t === 'hist') p.color = histColor(k, arr, i);
        try { s.update(p); } catch (e) { /* ignore */ }
      });
    });
  }

  // ---- data loading + live feed ----
  function stopFeed() {
    if (feed.ws) { feed.ws.close(); feed.ws = null; }
    clearInterval(feed.poll);
    feed.poll = 0;
    feed.wsOpen = false;
  }
  async function loadChart(opt) {
    opt = opt || {};
    if (!chart) return;
    let S = SYM[ST.symbol], tf = TF[ST.tf];
    const keepView = opt.keepView && (S.id + '|' + tf.id) === loadedKey;
    if (!keepView && (S.id + '|' + tf.id) !== loadedKey) resetPaneScales();
    const view = keepView ? chart.timeScale().getVisibleLogicalRange() : null;
    const my = ++feed.token;
    const newSym = loadedKey.split('|')[0] !== S.id;
    stopFeed();
    Toast.show(t('loading'));
    try {
      renderTopbar();
      let data = null, kind = 'sim';
      if (CFG.PRICE_WORKER && !API_INFO.checked) await workerInfo();
      // version 3.1: a market only the price Worker can serve, without a Worker → back to gold with a note
      if (needsWorker(S)) {
        Island.flash('info', t('needWorker', { s: S.id }), { ms: 3200 });
        ST.symbol = 'XAUUSD';
        if (ST.ctabs[ST.cti]) ST.ctabs[ST.cti].s = 'XAUUSD';
        saveState(false);
        S = SYM.XAUUSD;
      }
      // stocks: intraday from the Worker (Yahoo) when there is one, otherwise ~2 years of daily closes from TERMINAL
      if (S.src === 'stk') {
        if (CFG.PRICE_WORKER && API_OK[S.id] !== false) {
          try { data = await apiBars(workerUrl(S, tf)); kind = 'api'; API_OK[S.id] = true; } catch (e) { API_OK[S.id] = false; data = null; }
        }
        if (!data) {
          try { await stkFull(); } catch (e) { /* no closes */ }
          if (tf.s < 86400) {
            ST.tf = '1D';
            if (ST.ctabs[ST.cti]) ST.ctabs[ST.cti].tf = '1D';
            tf = TF['1D'];
            saveState(false);
            Island.flash('eod', t('islEodOnly'), { ms: 2600 });
          }
          data = stkBars(S, tf);
          if (data && data.length) kind = 'eod';
          else data = null;
        }
        if (my !== feed.token) return;
        if (!data) { Island.flash('warn', t('islOffline'), { ms: 2200 }); data = simBars(S, tf); kind = 'sim'; }
      }
      // OANDA through the Worker first (same broker prices TradingView shows as OANDA:XAUUSD …)
      if (preferWorker(S) && API_OK[S.id] !== false) {
        try { data = await apiBars(workerUrl(S, tf)); kind = 'api'; API_OK[S.id] = true; } catch (e) { API_OK[S.id] = false; data = null; }
      }
      const useBn = !data && (S.src === 'binance' || S.src === 'paxg') && !BN.down;
      if (useBn) {
        try {
          data = await bnKlines(S.bn, tf.bn, tf.n);
          kind = 'live';
          if (S.src === 'paxg') {
            const f = GOLD.off;
            data.forEach(b => { b.open += f; b.high += f; b.low += f; b.close += f; });
          }
          // version 3.1: intraday charts start with two pages of history; scrolling left loads more (histMore)
          if (tf.s < 86400 && data.length >= tf.n - 5) {
            try { const older = await bnBefore(S, tf, data[0].time, 1000); data = older.concat(data); } catch (e) { /* one page is fine */ }
          }
        } catch (e) {
          if (navigator.onLine !== false) markBinanceDown();
        }
      }
      if (!data && workerUrl(S, tf) && S.src !== 'paxg' && S.src !== 'stk' && !preferWorker(S)) { // (Yahoo only has gold FUTURES, not spot — gold never uses it)
        try {
          data = await apiBars(workerUrl(S, tf));
          kind = 'api';
          API_OK[S.id] = true;
        } catch (e) {
          API_OK[S.id] = false;
          data = null;
        }
      }
      if (!data && (S.src === 'eod' || S.src === 'paxg')) {
        try { await eodLoad(); } catch (e) { /* falls back to SIM */ }
        if (EOD.data && EOD.data[S.px]) {
          if (tf.s < 86400) {
            // only daily closes exist for this market: show the daily chart
            ST.tf = '1D';
            if (ST.ctabs[ST.cti]) ST.ctabs[ST.cti].tf = '1D';
            tf = TF['1D'];
            saveState(false);
            Island.flash('eod', t('islEodOnly'), { ms: 2600 });
          }
          data = eodBars(S, tf);
          if (data && data.length) kind = 'eod';
        }
      }
      if (my !== feed.token) return;
      if (!data || !data.length) { data = simBars(S, tf); kind = 'sim'; }
      feed.kind = kind;
      bars = data;
      times = bars.map(b => b.time);
      refP = bars.length ? bars[bars.length - 1].close : S.seed;
      const dp = dpOf(S, refP);
      chart.timeScale().applyOptions({ timeVisible: tf.s < 86400, secondsVisible: false });
      makeMain();
      buildIndicators();
      updateWatermark();
      if (view) {
        chart.timeScale().setVisibleLogicalRange(view);
      } else if (bars.length) {
        const nView = isPhone() ? 90 : 160;
        chart.timeScale().setVisibleLogicalRange({ from: Math.max(-5, bars.length - nView), to: bars.length + (isPhone() ? 8 : 14) });
      }
      loadedKey = S.id + '|' + tf.id;
      HIST.done[loadedKey] = false;
      startFeed(S, tf, kind, my);
      AW.dirty();
      if (newSym && D.tool === 'cursor' && !D.creating) {
        if (kind === 'live') Island.flash('live', S.id + ' · ' + t(S.src === 'paxg' ? 'islGold' : 'islLive'), { ms: 1900 });
        else if (kind === 'eod') Island.flash('eod', S.id + ' · ' + t('islEod'), { ms: 2200 });
        else if (kind === 'api') Island.flash('live', S.id + ' · ' + t('islApi'), { ms: 1700 });
        else Island.flash('sim', S.id + ' · ' + t('islSim'), { ms: 2000 });
      }
      if (bars.length) setQuoteFromChart(S, bars[bars.length - 1].close);
      crossIdx = null;
      renderLegend();
      renderTopbar();
      renderCtabs();
      updateTreeBadge();
      void dp;
      D.ver++;
    } catch (e) {
      if (window.console) console.warn('[SPACEZ] chart load', e);
    } finally {
      if (my === feed.token) Toast.hide();
    }
  }
  function startFeed(S, tf, kind, my) {
    if (kind === 'live') {
      const f = () => (S.src === 'paxg' ? GOLD.off : 0);
      const shift = b => { const o = f(); if (o) { b.open += o; b.high += o; b.low += o; b.close += o; } return b; };
      feed.ws = bnKlineWS(S.bn, tf.bn, bar => {
        if (my !== feed.token) return;
        applyBar(shift(bar));
      }, st => {
        if (my !== feed.token) return;
        const wasOpen = feed.wsOpen;
        feed.wsOpen = st === 'open';
        if (st === 'open' && !wasOpen && bars.length) {
          bnKlines(S.bn, tf.bn, 5).then(k => { if (my === feed.token) k.forEach(b => applyBar(shift(b))); }).catch(() => {});
        }
      });
      feed.poll = setInterval(() => {
        if (my !== feed.token || feed.wsOpen || document.hidden) return;
        bnKlines(S.bn, tf.bn, 2).then(k => { if (my === feed.token) k.forEach(b => applyBar(shift(b))); }).catch(() => {});
      }, CFG.KLINE_POLL_MS);
      if (S.src === 'paxg') {
        clearInterval(GOLD.timer);
        GOLD.timer = setInterval(() => { if (!document.hidden) goldSpot(); }, CFG.GOLD_SPOT_MS);
      }
    } else if (kind === 'api') {
      feed.poll = setInterval(() => {
        if (my !== feed.token || document.hidden) return;
        apiBars(workerUrl(S, tf) + '&p=1').then(a => { if (my === feed.token) a.slice(-2).forEach(applyBar); }).catch(() => {});
      }, API_SRC === 'oanda' ? 2500 : CFG.API_POLL_MS);
    }
  }
  let indThrottle = 0;
  function applyBar(b) {
    if (!b || !isFinite(b.close) || !mainS) return;
    const n = bars.length;
    const last = n ? bars[n - 1] : null;
    if (last && b.time < last.time) return;
    if (last && b.time === last.time) bars[n - 1] = b;
    else { bars.push(b); times.push(b.time); }
    updateMainLast();
    // long histories: the indicators are worked out at most a few times a second
    if (bars.length < 5000) updateIndicatorsLast();
    else if (!indThrottle) indThrottle = setTimeout(() => { indThrottle = 0; updateIndicatorsLast(); }, 350);
    if (crossIdx == null) renderLegend();
    const S = SYM[ST.symbol];
    if (feed.kind !== 'sim' && feed.kind !== 'eod') setQuoteFromChart(S, b.close);
  }
  function setQuoteFromChart(S, px) {
    const q = Q[S.id] || {};
    if (feed.kind === 'eod' && q.src === 'eod') return;
    setQuote(S.id, px, { src: feed.kind === 'api' ? 'live' : feed.kind, ref: q.ref, hi: q.hi, lo: q.lo });
  }
  function simLoop() {
    simQuotesTick();
    if (!chart || feed.kind !== 'sim' || !bars.length) return;
    const S = SYM[ST.symbol], tf = TF[ST.tf];
    const s = simGet(S);
    const cur = bucketStart(tf, Date.now() / 1000);
    const last = bars[bars.length - 1];
    if (cur > last.time) {
      const fin = simBucket(s, tf, last.time);
      if (fin) applyBar(fin);
      for (let b = bucketNext(tf, last.time); b < cur; b = bucketNext(tf, b)) {
        const mid = simBucket(s, tf, b);
        if (mid) applyBar(mid);
      }
    }
    const now = simBucket(s, tf, cur);
    if (now) applyBar(now);
  }

  // ---- legend (OHLC + overlay indicator values) ----
  function onCrosshair(param) {
    if (!param || param.time == null || !param.point || param.point.x < 0) {
      crossIdx = null;
    } else {
      crossIdx = idxOfTime(param.time);
    }
    renderLegend();
    D.ver++;
  }
  function idxOfTime(tm) {
    let lo = 0, hi = times.length - 1;
    if (hi < 0) return null;
    while (lo < hi) {
      const m = (lo + hi + 1) >> 1;
      if (times[m] <= tm) lo = m; else hi = m - 1;
    }
    return lo;
  }
  function legendItem(label, col, v, dp) {
    return '<span style="color:' + col + '"><i>' + esc(label) + '</i>' + esc(isFinite(v) ? fmtN(v, dp) : '—') + '</span>';
  }
  function renderLegend() {
    const el = $('#legend');
    if (!el || !bars.length) { if (el) el.innerHTML = ''; return; }
    const i = crossIdx == null ? bars.length - 1 : clamp(crossIdx, 0, bars.length - 1);
    const b = bars[i], prev = bars[i - 1];
    const S = SYM[ST.symbol];
    const base = prev ? prev.close : b.open;
    const ch = b.close - base, pct = base ? (ch / base) * 100 : 0;
    const cls = ch >= 0 ? 'up' : 'dn';
    const src = feed.kind === 'live' ? (S.src === 'paxg' ? 'Binance PAXG' : S.fxp ? 'Binance ' + S.bn : 'Binance') : feed.kind === 'api' ? (API_SRC === 'oanda' ? 'OANDA' : 'Worker') : feed.kind === 'eod' ? t('srcEodShort') : 'SIM';
    const LG = ST.leg;
    let h = '<div class="lg1">';
    if (LG.sym) h += '<b>' + esc(S.id) + '</b><em>' + esc(ST.tf) + (LG.src ? ' · ' + esc(src) : '') + '</em>';
    else if (LG.src) h += '<em>' + esc(src) + '</em>';
    if (LG.ohlc && feed.kind !== 'eod') {
      h += '<span><i>O</i><span class="' + cls + '">' + esc(fmtPx(S, b.open)) + '</span></span>' +
        '<span><i>H</i><span class="' + cls + '">' + esc(fmtPx(S, b.high)) + '</span></span>' +
        '<span><i>L</i><span class="' + cls + '">' + esc(fmtPx(S, b.low)) + '</span></span>';
    }
    if (LG.ohlc) h += '<span><i>C</i><span class="' + cls + '">' + esc(fmtPx(S, b.close)) + '</span></span>';
    if (LG.chg) h += '<span class="' + cls + '">' + esc(fmtChg(S, ch)) + ' (' + esc(fmtPct(pct)) + ')</span>';
    if (LG.vol && ST.ind.vol.on && feed.kind !== 'eod') h += '<span><i>Vol</i>' + esc(fmtVol(b.volume)) + '</span>';
    h += '</div><div class="lgi">';
    const dp = dpOf(S, b.close);
    IND_DEF.forEach(def => {
      if (!LG.ind || def.pane || def.k === 'vol' || !indInst[def.k] || !OUT[def.k]) return;
      const o = OUT[def.k];
      const name = indLabel(def.k);
      def.outs.forEach((out, j) => {
        if (def.k === 'bb' || def.k === 'donch' || def.k === 'kelt') { if (j === 1) return; }
        const lc = indColor(def.k, j);
        h += legendItem(j === 0 ? name : '', lc.indexOf('rgba') < 0 ? lc : '#9aa4b5', o[j] ? o[j][i] : NaN, dp);
      });
    });
    h += '</div>';
    el.innerHTML = h;
  }
  function indLabel(k) {
    const p = ST.ind[k];
    const def = IND[k];
    const short = { vol: 'Vol', ao: 'AO', ewo: 'EWO', rsi: 'RSI', macd: 'MACD', stoch: 'Stoch', srsi: 'Stoch RSI', cci: 'CCI', willr: '%R', adx: 'ADX', sma1: 'SMA', sma2: 'SMA', ema: 'EMA', ema2: 'EMA', bb: 'BB', ichi: 'Ichimoku', psar: 'SAR', vwap: 'VWAP', donch: 'DC', kelt: 'KC', atr: 'ATR', obv: 'OBV' }[k] || k;
    const vals = def.params.map(x => fmtLv(p[x.k]));
    return short + (vals.length ? ' ' + vals.join(' ') : '');
  }

  /* ===================================================================
     8. DRAWING ENGINE — anchored to real time (UNIX seconds) + price
     -------------------------------------------------------------------
     Every point is stored as { t, p }. On screen:
       x = position of time t on the time axis (interpolated between candles,
           extended by the timeframe length beyond the first / last candle)
       y = position of price p on the price axis (works with log and % scales too)
     so drawings stay on the same spot when you zoom, scroll or change timeframe.
     =================================================================== */
  const D = {
    tool: 'cursor', sel: null, hover: null, creating: null, drag: null, down: null,
    gesture: false, ver: 0, undo: [], redo: [], sig: '', coarse: false, tapEmpty: null, treeOpen: null,
    panel: null, snap: null, bbox: {}, lastDown: null,
    // version 3
    lbox: {}, lab: {}, mod: false, hoverPt: null, area: null, areaDrag: null, anim: false, linkUntil: 0
  };
  let wrap = null, cv = null, ctx = null, cvW = 0, cvH = 0, dpr = 1;
  // PAPER = drawing for a white page (the "easy on the eyes" picture): white halos, dark ink, light pills
  let PAPER = false;
  function inkC(c) {
    if (!PAPER || !c || c[0] !== '#' || c.length < 7) return c;
    const r = parseInt(c.slice(1, 3), 16) / 255, g = parseInt(c.slice(3, 5), 16) / 255, b = parseInt(c.slice(5, 7), 16) / 255;
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn;
    const sat = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));
    if (sat < 0.22) return l > 0.45 ? '#1d222c' : c;
    if (l > 0.55) { const k = 0.55 / l; return '#' + [r, g, b].map(v => Math.round(v * k * 255).toString(16).padStart(2, '0')).join(''); }
    return c;
  }

  function dList(sym) {
    sym = sym || ST.symbol;
    return ST.drawings[sym] || (ST.drawings[sym] = []);
  }
  function findD(id) { return dList().find(d => d.id === id) || null; }
  function visibleD(d) {
    if (d.hidden) return false;
    if (ST.focus && ST.focus.sym === ST.symbol && ST.focus.ids.indexOf(d.id) < 0) return false;
    if (!d.vis) return true;
    const i = TF_IDS.indexOf(ST.tf);
    return i >= TF_IDS.indexOf(d.vis.min) && i <= TF_IDS.indexOf(d.vis.max);
  }

  // geometry of the main price pane for this frame
  function G() {
    if (!chart || !bars.length || !mainS) return null;
    const ts = chart.timeScale();
    const xa = ts.logicalToCoordinate(0), xb = ts.logicalToCoordinate(1);
    if (xa == null || xb == null) return null;
    let ph = 0;
    try { ph = chart.paneSize(0).height; } catch (e) { ph = cvH; }
    return { x0: xa, bs: (xb - xa) || 1, w: ts.width(), h: ph || cvH };
  }
  function lOf(tm) {
    const n = times.length;
    if (!n) return 0;
    const s = tfSec();
    if (tm <= times[0]) return (tm - times[0]) / s;
    if (tm >= times[n - 1]) return n - 1 + (tm - times[n - 1]) / s;
    let lo = 0, hi = n - 1;
    while (hi - lo > 1) {
      const m = (lo + hi) >> 1;
      if (times[m] <= tm) lo = m; else hi = m;
    }
    return lo + (tm - times[lo]) / (times[hi] - times[lo]);
  }
  function tOf(l) {
    const n = times.length;
    if (!n) return 0;
    const s = tfSec();
    if (l <= 0) return times[0] + l * s;
    if (l >= n - 1) return times[n - 1] + (l - (n - 1)) * s;
    const i = Math.floor(l), f = l - i;
    return times[i] + f * (times[i + 1] - times[i]);
  }
  function Yp(p) { if (!mainS) return NaN; const y = mainS.priceToCoordinate(p); return y == null ? NaN : y; }
  function Pp(y) { if (!mainS) return NaN; const p = mainS.coordinateToPrice(y); return p == null ? NaN : p; }
  function toXY(pt, g) { return { x: g.x0 + lOf(pt.t) * g.bs, y: Yp(pt.p) }; }
  function Xt(tm, g) { return g.x0 + lOf(tm) * g.bs; }
  function roundP(p) {
    const k = Math.pow(10, dpOf(SYM[ST.symbol], p) + 3);
    return Math.round(p * k) / k;
  }
  function fromXY(x, y, g) {
    const p = Pp(y);
    return { t: Math.round(tOf((x - g.x0) / g.bs)), p: roundP(isFinite(p) ? p : refP) };
  }
  // magnet: weak = snaps when close, strong = always snaps to the nearest open / high / low / close
  // holding Cmd / Ctrl / Option flips the magnet for as long as the key is held (like TradingView)
  function magMode() {
    if (!D.mod) return ST.magnet;
    return ST.magnet === 'off' ? 'weak' : 'off';
  }
  function snap(x, y, g, mode) {
    const l = (x - g.x0) / g.bs;
    // 3.8: right of the newest candle / left of the oldest one there is nothing to stick to — the point stays where it is
    if (!bars.length || l > bars.length - 0.5 + 1.5 || l < -2) return null;
    const i = clamp(Math.round(l), 0, bars.length - 1);
    // 3.8: far above / below the candles around the pointer = free too (even on the strong magnet)
    {
      const k0 = Math.max(2, Math.round(30 / Math.max(0.5, g.bs)));
      let h0 = -Infinity, l0 = Infinity;
      for (let j = clamp(i - k0, 0, bars.length - 1); j <= clamp(i + k0, 0, bars.length - 1); j++) { if (bars[j].high > h0) h0 = bars[j].high; if (bars[j].low < l0) l0 = bars[j].low; }
      const lim = D.coarse ? 130 : 90;
      if (y < Yp(h0) - lim || y > Yp(l0) + lim) return null;
    }
    // version 3.1 "pivot": the highest high or lowest low in the area around the pointer (wave labels land on the turn)
    const ewNow = (D.creating && TOOLS[D.creating.tool] && TOOLS[D.creating.tool].ew) || (TOOLS[D.tool] && TOOLS[D.tool].ew && D.tool !== 'cursor') ||
      (D.drag && findD(D.drag.id) && TOOLS[findD(D.drag.id).type].ew && D.drag.idx >= 0);
    const md = mode || ST.magnet;
    // above the candle under the pointer → its high, below it → its low, in between → the nearer one
    const yb = Yp(bars[i].high), yw = Yp(bars[i].low);
    const side = y < yb - 2 ? 'H' : y > yw + 2 ? 'L' : '';
    if (md === 'pivot') {
      // version 3.1 "pivot": the highest high or lowest low in the area around the pointer (wave labels land on the turn)
      const k = Math.max(3, Math.round(46 / Math.max(0.5, g.bs)));
      const a = clamp(i - k, 0, bars.length - 1), b = clamp(i + k, 0, bars.length - 1);
      let hi = a, lo = a;
      for (let j = a; j <= b; j++) { if (bars[j].high > bars[hi].high) hi = j; if (bars[j].low < bars[lo].low) lo = j; }
      const yh = Yp(bars[hi].high), yl = Yp(bars[lo].low);
      const useHi = side === 'H' ? true : side === 'L' ? false : Math.abs(y - yh) <= Math.abs(y - yl);
      const j = useHi ? hi : lo;
      // version 3.4: only when the turn is reasonably close — far from it the point goes exactly where it is dropped
      if (Math.abs((useHi ? yh : yl) - y) > (D.coarse ? 90 : 64)) return null;
      return { t: bars[j].time, p: useHi ? bars[j].high : bars[j].low, k: useHi ? 'H' : 'L' };
    }
    if (ewNow) {
      // version 3.4: Elliott points take only highs / lows. strong = the candle under the pointer, always;
      // weak = only when the pointer is close to a high / low of a candle right there (dragging a point stays free)
      if (md === 'strong') {
        const useHi = side === 'H' ? true : side === 'L' ? false : Math.abs(y - yb) <= Math.abs(y - yw);
        return { t: bars[i].time, p: useHi ? bars[i].high : bars[i].low, k: useHi ? 'H' : 'L' };
      }
      const k = Math.max(1, Math.round(12 / Math.max(0.5, g.bs)));
      const thr = D.coarse ? 30 : 16;
      let best = null, bd = Infinity;
      for (let j = clamp(i - k, 0, bars.length - 1); j <= clamp(i + k, 0, bars.length - 1); j++) {
        const xj = g.x0 + j * g.bs;
        [['H', bars[j].high], ['L', bars[j].low]].forEach(([kk, pv]) => {
          if (side && kk !== side) return;
          const dv = Math.abs(Yp(pv) - y);
          if (dv > thr) return;
          const sc = dv + Math.abs(xj - x) * 0.35;
          if (sc < bd) { bd = sc; best = { t: bars[j].time, p: pv, k: kk }; }
        });
      }
      return best;
    }
    const bx = g.x0 + i * g.bs;
    const strong = (mode || ST.magnet) === 'strong';
    if (!strong && Math.abs(bx - x) > Math.max(g.bs * 1.5, 28)) return null;
    const b = bars[i];
    let best = null, bk = '', bd = Infinity;
    [['H', b.high], ['L', b.low], ['O', b.open], ['C', b.close]].forEach(([k, p]) => {
      const d = Math.abs(Yp(p) - y);
      if (d < bd) { bd = d; best = p; bk = k; }
    });
    if (!strong && bd > (D.coarse ? 46 : 26)) return null;
    return { t: b.time, p: best, k: bk };
  }
  function pointAt(x, y, g, useMag) {
    const mode = useMag ? magMode() : 'off';
    if (mode !== 'off') {
      const s = snap(x, y, g, mode);
      if (s) { D.snap = s; return { t: s.t, p: s.p }; }
    }
    D.snap = null;
    return fromXY(x, y, g);
  }
  // parallel channel (version 3.1): the second line is the first one moved by the third point's distance, worked
  // out on screen so it is truly parallel on log / % scales too
  function chDy(P) {
    const A = P[0], B = P[1], C = P[2];
    if (!C || Math.abs(B.x - A.x) < 1e-6) return C ? C.y - A.y : 0;
    return C.y - (A.y + (B.y - A.y) * (C.x - A.x) / (B.x - A.x));
  }
  // put the third point back in the middle of the second line (keeps the handle on the line)
  function chNormalize(d, g, dy) {
    const A = toXY(d.pts[0], g), B = toXY(d.pts[1], g);
    if (!isFinite(A.x) || !isFinite(B.x)) return;
    const mx = (A.x + B.x) / 2, my = (A.y + B.y) / 2 + dy;
    const p = Pp(my);
    if (!isFinite(p)) return;
    d.pts[2] = { t: Math.round(tOf((mx - g.x0) / g.bs)), p: roundP(p) };
  }
  function colorOf(d) {
    if ((d.type === 'fib' || d.type === 'fibext') && d.color === 'auto') return null;
    return inkC(d.color || defStyle(d.type, d.deg).color);
  }
  function ewDegNow() {
    if (ST.wtpl && ST.wtpl !== 'all') { const w = WTPL.find(x => x.id === ST.wtpl); if (w) return w.deg; }
    return ST.deg;
  }

  // ---- canvas ----
  function initDrawing() {
    wrap = $('#chartWrap');
    cv = $('#overlay');
    ctx = cv.getContext('2d');
    sizeOverlay();
    if (window.ResizeObserver) new ResizeObserver(() => { sizeOverlay(); syncScaleBtns(); if (ST.bgArt !== 'none') BgFx.start(); }).observe(wrap);
    else window.addEventListener('resize', sizeOverlay);
    wrap.addEventListener('pointerdown', onDown, { capture: true });
    wrap.addEventListener('pointermove', onMove, { capture: true });
    wrap.addEventListener('pointerup', onUp, { capture: true });
    wrap.addEventListener('pointercancel', onCancel, { capture: true });
    wrap.addEventListener('pointerleave', () => {
      if (D.hover && !D.drag) { D.hover = null; D.ver++; }
      if (D.hoverPt && !D.creating) { D.hoverPt = null; D.snap = null; D.ver++; }
    });
    ['mousedown', 'mousemove', 'mouseup', 'touchstart', 'touchmove', 'touchend', 'dblclick'].forEach(ev => {
      wrap.addEventListener(ev, blockChartEvent, { capture: true, passive: false });
    });
    wrap.addEventListener('wheel', onWheel, { capture: true, passive: false });
    const modKey = e => {
      const m = !!(e.metaKey || e.ctrlKey || e.altKey);
      if (m === D.mod) return;
      D.mod = m;
      if (D.creating || D.drag || (D.tool !== 'cursor' && D.hoverPt)) {
        Island.flash('magnet', t(magMode() === 'off' ? 'magTemp' : 'magTempOn'), { ms: 900 });
        D.ver++;
      }
    };
    window.addEventListener('keydown', modKey);
    window.addEventListener('keyup', modKey);
    window.addEventListener('blur', () => { D.mod = false; });
    requestAnimationFrame(frame);
  }
  function sizeOverlay() {
    if (!wrap) return;
    const r = wrap.getBoundingClientRect();
    dpr = Math.min(3, window.devicePixelRatio || 1);
    cvW = r.width;
    cvH = r.height;
    cv.width = Math.max(1, Math.round(cvW * dpr));
    cv.height = Math.max(1, Math.round(cvH * dpr));
    cv.style.width = cvW + 'px';
    cv.style.height = cvH + 'px';
    D.ver++;
  }
  let lastAnim = 0, latestShown = null;
  function frame(now) {
    requestAnimationFrame(frame);
    if (ST.tab !== 'chart' || document.hidden || !chart) return;
    const g = G();
    const sec = ST.countdown ? Math.floor(Date.now() / 1000) : 0;
    const sig = g
      ? [g.x0.toFixed(2), g.bs.toFixed(4), g.w, g.h, Yp(refP).toFixed(2), Yp(refP * 1.01).toFixed(2), D.ver, D.hover, D.sel, cvW, cvH, bars.length, crossIdx, bars.length ? bars[bars.length - 1].close : 0, sec].join('|')
      : 'none|' + D.ver + '|' + cvW;
    // animated price labels redraw about 30 times a second, everything else only when something changed
    const animDue = D.anim && now - lastAnim > 33;
    if (sig === D.sig && !animDue) return;
    D.sig = sig;
    lastAnim = now || 0;
    render(g);
    if (g) checkLatest(g);
    if (ST.aw.on && ST.aw.sys) AW.check();
    // the wave card keeps the distance to the target up to date
    if (ST.aw.on && performance.now() - (D.awAt || 0) > 1500) { D.awAt = performance.now(); renderAwCard(); }
    ScaleGuard.check();
  }
  // the "latest price" button appears when the newest candle or its price is off screen
  function checkLatest(g) {
    const n = bars.length;
    if (!n) return;
    const xl = g.x0 + (n - 1) * g.bs, yl = Yp(bars[n - 1].close);
    const off = xl > g.w + 4 || xl < 0 || !isFinite(yl) || yl < 0 || yl > g.h;
    if (off === latestShown) return;
    latestShown = off;
    const b = $('#goLatest');
    if (b) b.hidden = !off;
  }
  function goLatest() {
    if (!chart) return;
    chart.timeScale().scrollToRealTime();
    ST.scale.auto = true;
    saveState(false);
    applyScale();
    try { chart.panes().forEach(pn => pn.getSeries().forEach(sr => { try { sr.priceScale().applyOptions({ autoScale: true }); } catch (e) { /* ignore */ } })); } catch (e) { /* ignore */ }
    Island.flash('target', t('islGoLatest'), { ms: 1300 });
    D.ver++;
  }
  // two-finger scroll / mouse wheel over a price axis = stretch that pane's prices only (TradingView style);
  // over the chart itself the library zooms the time axis as before
  function paneAt(y) {
    let top = 0;
    let ps;
    try { ps = chart.panes(); } catch (e) { return null; }
    for (let i = 0; i < ps.length; i++) {
      let h = 0;
      try { h = chart.paneSize(i).height; } catch (e) { h = 0; }
      if (y >= top && y < top + h) {
        const sr = i === 0 ? mainS : ps[i].getSeries()[0];
        return sr ? { i, top, h, sr } : null;
      }
      top += h + 1;
    }
    return null;
  }
  // version 3.1: a two-finger swipe that starts on the axis stays with the axis until the fingers stop (the
  // trackpad keeps sending scroll events after the pointer has slid onto the chart — those used to pan the
  // chart away). Only the up / down part of the swipe is used, it stretches around the middle of the axis, and the
  // range can never move off the candles.
  let axisWheel = null, chartWheel = 0;
  function onWheel(e) {
    // 3.9.1: over the wave assistant / focus card / a panel the card itself scrolls
    if (onOverlayUI(e) || (e.target && e.target.closest && e.target.closest('.tgt-pop, .aw-card, .ew-card, .proppanel'))) return;
    const g = G();
    if (!g || ST.lock) return;
    const { x, y } = rel(e);
    const now = performance.now();
    let pa = null;
    // 3.9: the same the other way round — a swipe that starts on the chart stays with the chart when it slides onto the axis
    if (axisWheel && now - axisWheel.at < 260) pa = axisWheel.pa;
    else if (x > g.w && now - chartWheel > 260) pa = paneAt(y);
    if (!pa && padPan(e, g, y)) { chartWheel = now; axisWheel = null; return; }
    if (!pa) { axisWheel = null; return; }
    e.preventDefault();
    e.stopPropagation();
    axisWheel = { pa, at: now };
    if (Math.abs(e.deltaY) < Math.abs(e.deltaX)) return;
    const ps = pa.sr.priceScale();
    let r = null;
    try { r = ps.getVisibleRange(); } catch (err) { r = null; }
    if (!r || !isFinite(r.from) || !isFinite(r.to)) return;
    const dy = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY;
    const k = Math.exp(clamp(dy, -120, 120) * 0.0018);
    // 3.9.2: on a log scale the maths runs on log prices (a linear stretch could reach 0 or below → black screen)
    const X = pa.i === 0 ? psX() : PS_LIN;
    const mid = (X.f(r.from) + X.f(r.to)) / 2, half = (X.f(r.to) - X.f(r.from)) / 2 * k;
    // limits from the candles that are on screen: not thinner than 1% of their range, not wider than 40×
    let lo = Infinity, hi = -Infinity;
    if (pa.i === 0 && bars.length) {
      const vr = chart.timeScale().getVisibleLogicalRange();
      const a = vr ? clamp(Math.floor(vr.from), 0, bars.length - 1) : 0, b = vr ? clamp(Math.ceil(vr.to), 0, bars.length - 1) : bars.length - 1;
      for (let i = a; i <= b; i++) { if (bars[i].low < lo) lo = bars[i].low; if (bars[i].high > hi) hi = bars[i].high; }
    }
    let from = mid - half, to = mid + half;
    if (isFinite(lo) && hi > lo) {
      lo = X.f(lo);
      hi = X.f(hi);
      const span = hi - lo;
      const w = clamp(to - from, span * 0.01, span * (X.log ? 12 : 40));
      let c = (from + to) / 2;
      // keep at least part of the candles in view
      c = clamp(c, lo - w * 0.45, hi + w * 0.45);
      from = c - w / 2;
      to = c + w / 2;
    }
    from = X.b(from);
    to = X.b(to);
    if (!(to > from)) return;
    try { if (pa.i === 0) { if (!psSet(ps, from, to)) return; } else ps.setVisibleRange({ from, to }); } catch (err) { return; }
    if (pa.i === 0 && ST.scale.auto) { ST.scale.auto = false; saveState(false); syncScaleBtns(); }
    D.ver++;
  }
  function render(g, opts) {
    opts = opts || {};
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, cvW, cvH);
    if (!g) return;
    // the app's own labels are collected during the frame and placed at its end (tagFlush)
    TAGL.list = [];
    TAGL.q = [];
    TAGL.n = 0;
    TAGL.pri = 1;
    TAGL.top = ctTop();
    TAGL.ui = !opts.clean;
    TAGL.on = true;
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, g.w, g.h);
    ctx.clip();
    D.bbox = {};
    D.lboxPrev = D.lbox || {};
    D.lbox = {};
    D.anim = false;
    const list = dList().filter(visibleD);
    // wave labels that meet at the same turning point are stacked by degree (small degree nearest the price)
    D.lab = ewLayout(D.creating ? list.concat([D.creating.obj]) : list, g);
    const clean = !!opts.clean;
    // version 3.1 focus: a picked Elliott count stays bright, everything else dims
    const fd = !clean && D.sel ? list.find(d => d.id === D.sel) : null;
    const focus = fd && ewFocusOn(fd) ? fd : null;
    if (focus) ctx.globalAlpha = 0.28;
    if (ST.aw.sys) drawAutoWave(g);
    ctx.globalAlpha = 1;
    drawProjections(g, !!focus);
    Meas.draw(g);
    for (const d of list) {
      if (focus && d === focus) continue;
      if (focus) ctx.globalAlpha = 0.28;
      TAGL.pri = d.id === D.sel ? 3 : 1;
      drawObj(d, g, !clean && d.id === D.sel, !clean && d.id === D.hover, null);
      ctx.globalAlpha = 1;
    }
    TAGL.pri = 3;
    if (focus) {
      ewVeil(focus, g);
      drawWaveFib(focus, g);
      ewFocusDraw(focus, g);
      drawObj(focus, g, true, focus.id === D.hover, null);
      // version 3.4: the focus view has its own guide / Fibonacci — the assistant's levels stay on the normal view
    }
    if (!clean) {
      if (D.creating) drawObj(D.creating.obj, g, true, false, D.creating);
      if (D.area) drawArea(D.area, g);
      if (D.snap && (D.creating || D.drag || D.hoverPt)) drawSnapTag(g);
      else if (D.hoverPt && D.tool !== 'cursor') drawAim(D.hoverPt, g);
    }
    tagFlush(g);
    TAGL.on = false;
    ctx.restore();
    if (!opts.noPanes) drawPaneLabels(g);
    if (!clean && ST.countdown) drawCountdown(g);
    if (!clean) renderEwCard();
  }
  // where the next point would land (shown while a tool is picked and the mouse moves)
  function drawAim(pt, g) {
    const x = Xt(pt.t, g), y = Yp(pt.p);
    if (!isFinite(x) || !isFinite(y)) return;
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.arc(x, y, 3.2, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255,255,255,.75)';
    ctx.lineWidth = 1.2;
    ctx.stroke();
  }
  // time left before the newest candle closes, under the price label on the right axis
  function drawCountdown(g) {
    if (!bars.length || feed.kind === 'eod') return;
    const tf = TF[ST.tf];
    const last = bars[bars.length - 1];
    const end = bucketNext(tf, last.time);
    let left = Math.round(end - Date.now() / 1000);
    if (!isFinite(left) || left < 0 || left > tf.s * 1.05 + 86400 * 3) return;
    const y = Yp(last.close);
    if (!isFinite(y) || y < 0 || y > g.h) return;
    const d = Math.floor(left / 86400), h = Math.floor(left % 86400 / 3600), m = Math.floor(left % 3600 / 60), sc = left % 60;
    const txt = d > 0 ? d + 'd ' + pad(h) + 'h' : h > 0 ? h + ':' + pad(m) + ':' + pad(sc) : pad(m) + ':' + pad(sc);
    const x0 = g.w + 1, w = Math.max(40, cvW - g.w - 2), hh = 16;
    let ty = y + 10;
    const below = ty + hh <= g.h - 2;
    if (!below) ty = y - 10 - hh;
    ctx.setLineDash([]);
    // wipe the axis numbers right next to the price label so nothing peeks out
    ctx.fillStyle = ST.look.bg1;
    ctx.fillRect(x0, below ? y + 6 : ty, w, hh + 4);
    roundRect(x0 + 1, ty, w - 2, hh, 3);
    ctx.fillStyle = '#1c202a';
    ctx.fill();
    ctx.font = '600 10.5px ' + FONT;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#d5dbe5';
    ctx.fillText(txt, x0 + w / 2, ty + hh / 2 + 0.5);
  }
  // the dashed box of "select area"
  function drawArea(a, g) {
    const x1 = Math.min(a.x0, a.x1), x2 = Math.max(a.x0, a.x1), y1 = Math.min(a.y0, a.y1), y2 = Math.max(a.y0, a.y1);
    ctx.save();
    ctx.fillStyle = 'rgba(47,123,255,.08)';
    ctx.fillRect(x1, y1, x2 - x1, y2 - y1);
    ctx.strokeStyle = 'rgba(120,170,255,.9)';
    ctx.lineWidth = 1;
    ctx.setLineDash([5, 4]);
    ctx.strokeRect(x1 + 0.5, y1 + 0.5, x2 - x1, y2 - y1);
    ctx.restore();
  }
  // size of wave labels: small on purpose, a bigger degree is only a touch bigger
  function ewFs(deg) {
    const sz = EW_FS[ST.ewSize] || EW_FS.sm;
    return DEG_ORDER.indexOf(deg) <= 3 ? sz[0] : sz[1];
  }
  function ewLabelSize(txt, fs, circle) {
    ctx.font = '700 ' + fs + 'px ' + FONT;
    const tw = ctx.measureText(txt).width;
    if (circle) { const r = Math.max(fs * 0.72, tw / 2 + 3.5); return { w: r * 2, h: r * 2, r }; }
    return { w: tw + 4, h: fs + 3 };
  }
  // offset (px from the turning point to the middle of its label) for every wave label on screen
  function ewLayout(list, g) {
    const items = [];
    list.forEach(d => {
      if (!TOOLS[d.type] || !TOOLS[d.type].ew) return;
      const dg = DEG[d.deg] || DEG.int;
      const labs = ewLabels(d.type, d.deg);
      const fs = ewFs(d.deg);
      for (let i = 1; i < d.pts.length; i++) {
        const q = toXY(d.pts[i], g);
        if (!isFinite(q.x) || !isFinite(q.y)) continue;
        const sz = ewLabelSize(labs[i - 1] || '', fs, dg.circle);
        items.push({ key: d.id + ':' + i, x: q.x, y: q.y, up: d.pts[i].p >= d.pts[i - 1].p, h: sz.h, rank: DEG_ORDER.indexOf(d.deg), cr: d.created || 0 });
      }
    });
    const out = {};
    const used = [];
    for (let a = 0; a < items.length; a++) {
      if (used[a]) continue;
      const grp = [items[a]];
      used[a] = true;
      for (let b = a + 1; b < items.length; b++) {
        if (used[b]) continue;
        const A = items[a], B = items[b];
        if (A.up === B.up && Math.abs(A.x - B.x) <= 5 && Math.abs(A.y - B.y) <= 7) { grp.push(B); used[b] = true; }
      }
      grp.sort((p, q) => q.rank - p.rank || p.cr - q.cr);
      let off = 7;
      grp.forEach(it => { out[it.key] = off + it.h / 2; off += it.h + 3; });
    }
    return out;
  }
  function drawPaneLabels(g) {
    if (!chart) return;
    let ps;
    try { ps = chart.panes(); } catch (e) { return; }
    if (ps.length < 2) return;
    const i = crossIdx == null ? bars.length - 1 : clamp(crossIdx, 0, bars.length - 1);
    let top = 0;
    for (let pi = 0; pi < ps.length; pi++) {
      let h = 0;
      try { h = chart.paneSize(pi).height; } catch (e) { h = 0; }
      if (pi > 0) {
        const k = Object.keys(indInst).find(key => indInst[key].pane === pi);
        if (k) {
          const def = IND[k];
          const o = OUT[k] || [];
          let x = 8;
          ctx.font = '600 11px ' + FONT;
          ctx.textBaseline = 'middle';
          ctx.textAlign = 'left';
          const y = top + 13;
          const name = indLabel(k);
          ctx.fillStyle = PAPER ? '#333a46' : 'rgba(200,208,220,.85)';
          ctx.fillText(name, x, y);
          x += ctx.measureText(name).width + 8;
          def.outs.forEach((out, j) => {
            const v = o[j] ? o[j][i] : NaN;
            if (!isFinite(v)) return;
            const txt = k === 'obv' ? fmtVol(v) : fmtN(v, Math.abs(v) >= 100 ? 1 : Math.abs(v) >= 1 ? 2 : 4);
            const lc = indColor(k, j);
            ctx.fillStyle = out.t === 'hist' ? histColor(k, o[j], i) : (lc.indexOf('rgba') < 0 ? lc : '#9aa4b5');
            ctx.fillText(txt, x, y);
            x += ctx.measureText(txt).width + 8;
          });
        }
      }
      top += h + 1;
    }
  }
  function drawSnapTag(g) {
    const s = D.snap;
    const x = Xt(s.t, g), y = Yp(s.p);
    if (!isFinite(x) || !isFinite(y)) return;
    const S = SYM[ST.symbol];
    const txt = s.k + '  ' + fmtPx(S, s.p);
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.arc(x, y, 4.5, 0, Math.PI * 2);
    ctx.fillStyle = '#ccff00';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#000';
    ctx.stroke();
    const ox = x + 12 + 80 > g.w ? x - 12 : x + 12;
    pill(txt, ox, y - 16, 'rgba(204,255,0,.95)', '#0b0d12', ox < x ? 'right' : 'left');
  }

  // ---- small drawing helpers ----
  function dashOf(d) {
    const w = d.width || 1.5;
    if (d.dash === 1) return [5 + w * 2, 4 + w];
    if (d.dash === 2) return [0.1, 3 + w * 1.6];
    return [];
  }
  function stroke(d, sel, hov, col) {
    ctx.strokeStyle = col || colorOf(d) || '#9aa4b5';
    ctx.lineWidth = (d.width || 1.5) + (sel || hov ? 0.7 : 0);
    ctx.setLineDash(dashOf(d));
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
  }
  function seg(a, b) {
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  }
  function lineThrough(a, b, g, extL, extR) {
    const dx = b.x - a.x, dy = b.y - a.y;
    let k0 = 0, k1 = 1;
    if (Math.abs(dx) > 1e-9) {
      const ka = (-60 - a.x) / dx, kb = (g.w + 60 - a.x) / dx;
      if (extR) k1 = Math.max(1, Math.max(ka, kb));
      if (extL) k0 = Math.min(0, Math.min(ka, kb));
    } else if (Math.abs(dy) > 1e-9) {
      const ka = (-60 - a.y) / dy, kb = (g.h + 60 - a.y) / dy;
      if (extR) k1 = Math.max(1, Math.max(ka, kb));
      if (extL) k0 = Math.min(0, Math.min(ka, kb));
    }
    return [{ x: a.x + dx * k0, y: a.y + dy * k0 }, { x: a.x + dx * k1, y: a.y + dy * k1 }];
  }
  function arrowHead(a, b, size, col) {
    const ang = Math.atan2(b.y - a.y, b.x - a.x);
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.moveTo(b.x, b.y);
    ctx.lineTo(b.x - size * Math.cos(ang - 0.42), b.y - size * Math.sin(ang - 0.42));
    ctx.lineTo(b.x - size * Math.cos(ang + 0.42), b.y - size * Math.sin(ang + 0.42));
    ctx.closePath();
    ctx.fillStyle = col;
    ctx.fill();
  }
  function roundRect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
  function pill(text, x, y, bg, fg, align) {
    ctx.setLineDash([]);
    ctx.font = '600 11px ' + FONT;
    const w = ctx.measureText(text).width + 12, h = 18;
    const rx = align === 'right' ? x - w : align === 'center' ? x - w / 2 : x;
    roundRect(rx, y - h / 2, w, h, 5);
    ctx.fillStyle = bg;
    ctx.fill();
    ctx.fillStyle = fg;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, rx + 6, y + 0.5);
    return { x: rx, y: y - h / 2, w, h };
  }
  function haloText(text, x, y, col, align, font) {
    ctx.save();
    const w = haloText0(text, x, y, col, align, font);
    ctx.restore();
    return w;
  }
  function haloText0(text, x, y, col, align, font) {
    ctx.setLineDash([]);
    ctx.font = font || ('600 11px ' + FONT);
    ctx.textAlign = align || 'left';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 3;
    ctx.strokeStyle = PAPER ? 'rgba(255,255,255,.92)' : 'rgba(0,0,0,.85)';
    ctx.strokeText(text, x, y);
    ctx.fillStyle = col;
    ctx.fillText(text, x, y);
    return ctx.measureText(text).width;
  }
  function handleDot(x, y, col) {
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.arc(x, y, D.coarse ? 7 : 5, 0, Math.PI * 2);
    ctx.fillStyle = '#0b0d12';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = col;
    ctx.stroke();
  }
  function waveLabel(txt, x, y, up, col, circle, off, fs) {
    ctx.setLineDash([]);
    const sz = ewLabelSize(txt, fs, circle);
    const o = off || (7 + sz.h / 2);
    const cy = up ? y - o : y + o;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    if (circle) {
      ctx.beginPath();
      ctx.arc(x, cy, sz.r, 0, Math.PI * 2);
      ctx.fillStyle = PAPER ? 'rgba(255,255,255,.85)' : 'rgba(0,0,0,.7)';
      ctx.fill();
      ctx.lineWidth = 1.1;
      ctx.strokeStyle = col;
      ctx.stroke();
      ctx.fillStyle = col;
      ctx.fillText(txt, x, cy + 0.5);
    } else {
      ctx.lineWidth = 3;
      ctx.strokeStyle = PAPER ? 'rgba(255,255,255,.92)' : 'rgba(0,0,0,.88)';
      ctx.strokeText(txt, x, cy + 0.5);
      ctx.fillStyle = col;
      ctx.fillText(txt, x, cy + 0.5);
    }
    return { x: x - sz.w / 2, y: cy - sz.h / 2, w: sz.w, h: sz.h };
  }
  // a glass tag (dark, coloured edge) used by the Elliott guidance
  // 3.9.1: while a frame is drawn (TAGL.q), the app's own labels are only collected; at the end of the frame (tagFlush)
  // they are placed so none covers a wave label you put, a Fibonacci level name, a price pill or another label —
  // labels of the picked count first (pri), the rest step aside and keep a thin leader to where they belong.
  // TAGL.list = fixed boxes drawn this frame (ladder names, level names, price pills)
  const TAGL = { on: false, list: [], q: null, pri: 1, n: 0, top: 0 };
  function tag(text, x, y, col, align) {
    ctx.setLineDash([]);
    ctx.font = '600 10.5px ' + FONT;
    const w = ctx.measureText(text).width + 12, h = 17;
    const rx = align === 'right' ? x - w : align === 'center' ? x - w / 2 : x;
    if (TAGL.on && TAGL.q) {
      const box = { x: rx, y: y - h / 2, w, h };
      TAGL.q.push({ rx, y, w, h, ax: align === 'right' ? x - 4 : align === 'center' ? x : x + 4, col, pri: TAGL.pri, n: TAGL.n++, alpha: ctx.globalAlpha, box, draw: (X, Y) => tagDraw(text, X, Y, w, h, col) });
      return box;
    }
    return tagDraw(text, rx, y, w, h, col);
  }
  // a pill (fxPill look) that takes part in the same placing
  function pillQ(text, x, y, col, fx, fs) {
    if (!(TAGL.on && TAGL.q)) return fxPill(text, x, y, col, fx, 'left', fs);
    ctx.font = '700 ' + (fs || 11.5) + 'px ' + FONT;
    const w = ctx.measureText(text).width + 16, h = (fs || 11.5) + 10;
    const bx = { x, y: y - h / 2, w, h };
    TAGL.q.push({ rx: x, y, w, h, ax: x - 6, col, pri: TAGL.pri + 1, n: TAGL.n++, alpha: ctx.globalAlpha, box: bx, draw: (X, Y) => fxPill(text, X, Y, col, fx, 'left', fs) });
    return bx;
  }
  function tagFlush(g) {
    const q = TAGL.q;
    TAGL.q = null;
    if (!q || !q.length) return;
    const L = TAGL.list.slice();
    Object.keys(D.lbox || {}).forEach(k => (D.lbox[k] || []).forEach(b => L.push(b)));
    // the cards and chips over the chart hide whatever is drawn under them — keep the labels out from under them
    if (TAGL.ui && wrap) {
      const w0 = wrap.getBoundingClientRect();
      ['ewCard', 'awCard', 'awChip', 'legend', 'focusChip', 'selBar', 'propBar', 'propPanel', 'goLatest', 'lockChip', 'drawHint'].forEach(id => {
        const el = document.getElementById(id);
        if (!el || el.hidden || !el.offsetParent) return;
        const r = el.getBoundingClientRect();
        if (r.width > 2 && r.height > 2) L.push({ x: r.left - w0.left, y: r.top - w0.top, w: r.width, h: r.height });
      });
    }
    const top = TAGL.top + 2, bot = g.h - 2;
    q.sort((a, b) => b.pri - a.pri || a.n - b.n);
    q.forEach(o => {
      const w = o.w, h = o.h;
      const free = (x, yc) => yc - h / 2 >= top && yc + h / 2 <= bot && x >= 2 && x + w <= g.w - 2 &&
        !L.some(b => x < b.x + b.w + 3 && x + w > b.x - 3 && yc - h / 2 < b.y + b.h + 2 && yc + h / 2 > b.y - 2);
      let x = clamp(o.rx, 2, Math.max(2, g.w - 2 - w)), y = clamp(o.y, top + h / 2, bot - h / 2);
      if (!free(x, y)) {
        let ok = false;
        const st = h + 4, sx = [0, w * 0.55 + 6, -(w * 0.55 + 6), w + 8, -(w + 8)];
        for (let k = 0; k <= 10 && !ok; k++) {
          for (let j = 0; j < sx.length && !ok; j++) {
            for (const sg of (k ? [-1, 1] : [0])) {
              const yy = y + sg * k * st, xx = clamp(o.rx + sx[j], 2, Math.max(2, g.w - 2 - w));
              if (free(xx, yy)) { x = xx; y = yy; ok = true; break; }
            }
          }
        }
      }
      ctx.save();
      ctx.globalAlpha = o.alpha;
      if (Math.abs(x - o.rx) > 1 || Math.abs(y - o.y) > 1) {
        // thin leader from where the label belongs to the nearest edge of where it went
        const c = isHex(o.col) ? o.col : '#9aa4b5';
        const ex = clamp(o.ax, x + 6, x + w - 6), ey = Math.abs(y - o.y) > h / 2 ? (y > o.y ? y - h / 2 : y + h / 2) : y;
        ctx.setLineDash([]);
        ctx.strokeStyle = rgba(c, 0.5);
        ctx.lineWidth = 1;
        seg({ x: o.ax, y: o.y }, { x: ex, y: ey });
        ctx.beginPath();
        ctx.arc(o.ax, o.y, 1.6, 0, Math.PI * 2);
        ctx.fillStyle = rgba(c, 0.7);
        ctx.fill();
      }
      o.draw(x, y);
      ctx.restore();
      o.box.x = x;
      o.box.y = y - h / 2;
      L.push({ x, y: y - h / 2, w, h });
    });
  }
  function tagDraw(text, rx, y, w, h, col) {
    ctx.setLineDash([]);
    ctx.font = '600 10.5px ' + FONT;
    roundRect(rx, y - h / 2, w, h, 8.5);
    ctx.fillStyle = PAPER ? 'rgba(255,255,255,.94)' : 'rgba(8,10,16,.86)';
    ctx.fill();
    ctx.lineWidth = 1;
    ctx.strokeStyle = rgba(col, 0.85);
    ctx.stroke();
    ctx.fillStyle = col;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, rx + 6, y + 0.5);
    return { x: rx, y: y - h / 2, w, h };
  }
  // mix two #rrggbb colours (k = 0 → a, 1 → b)
  function mixHex(a, b, k) {
    if (!isHex(a) || !isHex(b)) return a;
    const x = parseInt(a.slice(1), 16), y = parseInt(b.slice(1), 16);
    const ch = sh => Math.round(((x >> sh) & 255) * (1 - k) + ((y >> sh) & 255) * k);
    return '#' + [16, 8, 0].map(sh => ch(sh).toString(16).padStart(2, '0')).join('');
  }
  // price pill with an effect (price labels and horizontal lines), version 3.1:
  // none · glow · metal (polished, built from the colour) · glass · line (hairline) · ribbon · sheen · pulse
  function fxPill(text, x, y, col, fx, align, fs) {
    fs = fs || 11.5;
    fx = fxKey(fx) || 'none';
    if (!isHex(col)) col = '#d1d4dc';
    ctx.setLineDash([]);
    ctx.font = '700 ' + fs + 'px ' + FONT;
    const tw = ctx.measureText(text).width;
    const h = fs + 10, tab = fx === 'ribbon' ? Math.round(h * 0.78) : 0;
    const w = tw + 16 + tab;
    const rx = align === 'right' ? x - w : align === 'center' ? x - w / 2 : x;
    const ry = y - h / 2, r = h / 2;
    const tm = performance.now() / 1000;
    const box = { x: rx, y: ry, w, h };
    const ink = (c, x0) => { ctx.fillStyle = c; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText(text, x0, y + 0.5); };
    const sweep = (period, alpha) => {
      const p = (tm % period) / period;
      if (p > 0.55) return;
      const bx = rx - 30 + (p / 0.55) * (w + 60);
      ctx.save();
      roundRect(rx, ry, w, h, r);
      ctx.clip();
      const g2 = ctx.createLinearGradient(bx - 16, ry, bx + 16, ry + h);
      g2.addColorStop(0, 'rgba(255,255,255,0)');
      g2.addColorStop(0.5, 'rgba(255,255,255,' + alpha + ')');
      g2.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g2;
      ctx.fillRect(rx, ry, w, h);
      ctx.restore();
    };
    const dark = PAPER ? '#ffffff' : 'rgba(9,11,16,.94)';
    const lightInk = PAPER ? '#111418' : '#ffffff';
    switch (fx) {
      case 'none':
        roundRect(rx, ry, w, h, r);
        ctx.fillStyle = col;
        ctx.fill();
        ink(icText(col), rx + 8);
        break;
      case 'sheen':
        D.anim = true;
        roundRect(rx, ry, w, h, r);
        ctx.fillStyle = col;
        ctx.fill();
        sweep(3.2, 0.5);
        ink(icText(col), rx + 8);
        break;
      case 'metal': {
        D.anim = true;
        const g1 = ctx.createLinearGradient(0, ry, 0, ry + h);
        g1.addColorStop(0, mixHex(col, '#ffffff', 0.62));
        g1.addColorStop(0.42, col);
        g1.addColorStop(0.58, mixHex(col, '#000000', 0.22));
        g1.addColorStop(1, mixHex(col, '#ffffff', 0.18));
        roundRect(rx, ry, w, h, r);
        ctx.fillStyle = g1;
        ctx.fill();
        ctx.lineWidth = 1;
        ctx.strokeStyle = mixHex(col, '#000000', 0.42);
        ctx.stroke();
        // a thin polished edge along the top
        ctx.save();
        roundRect(rx + 1.5, ry + 1.2, w - 3, h - 2.4, r - 1.2);
        ctx.clip();
        ctx.strokeStyle = 'rgba(255,255,255,.55)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(rx + r, ry + 1.8);
        ctx.lineTo(rx + w - r, ry + 1.8);
        ctx.stroke();
        ctx.restore();
        sweep(4.2, 0.42);
        ink(icText(col) === '#111111' ? mixHex(col, '#000000', 0.82) : '#ffffff', rx + 8);
        break;
      }
      case 'glass': {
        roundRect(rx, ry, w, h, r);
        ctx.fillStyle = PAPER ? '#ffffff' : 'rgba(12,14,20,.72)';
        ctx.fill();
        ctx.fillStyle = rgba(col, PAPER ? 0.1 : 0.16);
        ctx.fill();
        if (!PAPER) {
          ctx.save();
          roundRect(rx, ry, w, h, r);
          ctx.clip();
          const hl = ctx.createLinearGradient(0, ry, 0, ry + h * 0.6);
          hl.addColorStop(0, 'rgba(255,255,255,.2)');
          hl.addColorStop(1, 'rgba(255,255,255,0)');
          ctx.fillStyle = hl;
          ctx.fillRect(rx, ry, w, h * 0.6);
          ctx.restore();
        }
        const eg = ctx.createLinearGradient(rx, 0, rx + w, 0);
        eg.addColorStop(0, rgba(col, 0.95));
        eg.addColorStop(0.5, PAPER ? rgba(col, 0.6) : 'rgba(255,255,255,.75)');
        eg.addColorStop(1, rgba(col, 0.95));
        roundRect(rx + 0.5, ry + 0.5, w - 1, h - 1, r);
        ctx.lineWidth = 1;
        ctx.strokeStyle = eg;
        ctx.stroke();
        ink(lightInk, rx + 8);
        break;
      }
      case 'line':
        roundRect(rx + 0.5, ry + 0.5, w - 1, h - 1, r);
        ctx.fillStyle = PAPER ? 'rgba(255,255,255,.9)' : 'rgba(0,0,0,.5)';
        ctx.fill();
        ctx.lineWidth = 1;
        ctx.strokeStyle = inkC(col);
        ctx.stroke();
        ink(inkC(col), rx + 8);
        break;
      case 'ribbon': {
        roundRect(rx, ry, w, h, 5);
        ctx.fillStyle = dark;
        ctx.fill();
        ctx.save();
        roundRect(rx, ry, w, h, 5);
        ctx.clip();
        ctx.fillStyle = col;
        ctx.fillRect(rx, ry, tab, h);
        ctx.restore();
        roundRect(rx + 0.5, ry + 0.5, w - 1, h - 1, 5);
        ctx.lineWidth = 1;
        ctx.strokeStyle = rgba(col, 0.9);
        ctx.stroke();
        // a small diamond on the coloured tab
        const cx2 = rx + tab / 2, d2 = h * 0.17;
        ctx.beginPath();
        ctx.moveTo(cx2, y - d2);
        ctx.lineTo(cx2 + d2, y);
        ctx.lineTo(cx2, y + d2);
        ctx.lineTo(cx2 - d2, y);
        ctx.closePath();
        ctx.fillStyle = icText(col);
        ctx.fill();
        ink(lightInk, rx + tab + 8);
        break;
      }
      case 'pulse': {
        D.anim = true;
        const ph = (tm % 2.2) / 2.2;
        if (!PAPER) {
          const sp = 7 * ph;
          roundRect(rx - sp, ry - sp, w + sp * 2, h + sp * 2, r + sp);
          ctx.lineWidth = 1.4;
          ctx.strokeStyle = rgba(col, 0.6 * (1 - ph));
          ctx.stroke();
        }
        ctx.save();
        if (!PAPER) { ctx.shadowColor = col; ctx.shadowBlur = 9; }
        roundRect(rx, ry, w, h, r);
        ctx.fillStyle = dark;
        ctx.fill();
        ctx.restore();
        roundRect(rx + 0.5, ry + 0.5, w - 1, h - 1, r);
        ctx.lineWidth = 1.3;
        ctx.strokeStyle = col;
        ctx.stroke();
        ink(lightInk, rx + 8);
        break;
      }
      default: { // glow
        D.anim = true;
        ctx.save();
        if (!PAPER) { ctx.shadowColor = col; ctx.shadowBlur = 7 + 5 * (0.5 + 0.5 * Math.sin(tm * 2.2)); }
        roundRect(rx, ry, w, h, r);
        ctx.fillStyle = dark;
        ctx.fill();
        ctx.restore();
        roundRect(rx + 0.5, ry + 0.5, w - 1, h - 1, r);
        ctx.lineWidth = 1.3;
        ctx.strokeStyle = col;
        ctx.stroke();
        ink(lightInk, rx + 8);
      }
    }
    if (TAGL.on && TAGL.q) TAGL.list.push(box);
    return box;
  }
  // where the numbers of a Fibonacci level sit (version 3.1): l = left, c = middle, r = right
  function fibText(label, y, c, lp, xL0, xR0, fo, g) {
    ctx.font = '600 11px ' + FONT;
    const tw = ctx.measureText(label).width;
    const xL = fo.extL ? 0 : xL0, xR = fo.ext ? g.w : xR0;
    if (lp === 'c') { haloText(label, (Math.max(0, xL) + Math.min(g.w, xR)) / 2, y - 8, c, 'center'); return; }
    if (lp === 'r') {
      if (!fo.ext && xR0 + tw + 8 < g.w) haloText(label, xR0 + 6, y, c, 'left');
      else haloText(label, Math.min(g.w, xR) - 4, y - 8, c, 'right');
      return;
    }
    if (!fo.extL && xL0 - tw - 8 > 0) haloText(label, xL0 - 6, y, c, 'right');
    else haloText(label, Math.max(0, xL) + 4, y - 8, c, 'left');
  }
  // the card of the date & price range tool: change · bars + time · from → to
  function measureCard(lines, cx, y, up, c2, g) {
    const fonts = ['700 12.5px ' + FONT, '600 11px ' + FONT, '500 10px ' + FONT];
    const lh = [17, 15, 14];
    let tw = 0;
    lines.forEach((ln, i) => { ctx.font = fonts[i]; tw = Math.max(tw, ctx.measureText(ln).width + (i === 0 ? 14 : 0)); });
    const w = tw + 26, h = lh.reduce((a, v) => a + v, 0) + 14;
    let bx = clamp(cx - w / 2, 4, Math.max(4, g.w - w - 4));
    let by = up ? y - h : y;
    if (by < 4) by = y + 16;
    if (by + h > g.h - 4) by = Math.max(4, y - h - 16);
    ctx.save();
    ctx.setLineDash([]);
    ctx.shadowColor = 'rgba(0,0,0,.45)';
    ctx.shadowBlur = PAPER ? 0 : 14;
    roundRect(bx, by, w, h, 9);
    ctx.fillStyle = PAPER ? '#ffffff' : 'rgba(10,12,18,.94)';
    ctx.fill();
    ctx.restore();
    roundRect(bx + 0.5, by + 0.5, w - 1, h - 1, 9);
    ctx.lineWidth = 1;
    ctx.strokeStyle = rgba(c2, 0.55);
    ctx.stroke();
    ctx.save();
    roundRect(bx, by, w, h, 9);
    ctx.clip();
    ctx.fillStyle = c2;
    ctx.fillRect(bx, by, 3, h);
    ctx.restore();
    let ty = by + 7;
    lines.forEach((ln, i) => {
      ctx.font = fonts[i];
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      const yy = ty + lh[i] / 2;
      let tx = bx + 13;
      if (i === 0) {
        // a small up / down triangle in front of the change
        ctx.beginPath();
        if (up) { ctx.moveTo(tx, yy + 3.5); ctx.lineTo(tx + 8, yy + 3.5); ctx.lineTo(tx + 4, yy - 3.5); }
        else { ctx.moveTo(tx, yy - 3.5); ctx.lineTo(tx + 8, yy - 3.5); ctx.lineTo(tx + 4, yy + 3.5); }
        ctx.closePath();
        ctx.fillStyle = up ? (PAPER ? '#1f4fd6' : '#6ea0ff') : (PAPER ? '#c8102e' : '#ff6b77');
        ctx.fill();
        tx += 14;
        ctx.fillStyle = up ? (PAPER ? '#1f4fd6' : '#8fb5ff') : (PAPER ? '#c8102e' : '#ff8a94');
      } else ctx.fillStyle = PAPER ? (i === 1 ? '#1d222c' : '#5a6272') : (i === 1 ? '#e8edf5' : '#8c95a6');
      ctx.fillText(ln, tx, yy + 0.5);
      ty += lh[i];
    });
  }
  function fibLevels(d) {
    return (d.lv || defLevels(TOOLS[d.type].fib)).filter(l => l.on);
  }
  function fibColor(d, v) {
    const c = colorOf(d);
    return c || inkC(FIB_COL[v] || '#9aa4b5');
  }
  function fibLabel(d, v, price) {
    const S = SYM[ST.symbol];
    const tg = d.purpose && FIB_TAG[d.purpose] ? FIB_TAG[d.purpose] + ' ' : '';
    const a = tg + (d.fo && d.fo.pct ? fmtLv(v * 100) + '%' : fmtLv(v));
    return d.fo && d.fo.price === false ? a : a + ' (' + fmtPx(S, price) + ')';
  }

  // ---- draw one object ----
  function drawObj(d, g, sel, hov, cr) {
    const S = SYM[ST.symbol];
    const P = d.pts.map(p => toXY(p, g));
    if (P.some(q => !isFinite(q.x) || !isFinite(q.y))) return;
    const col = colorOf(d) || '#9aa4b5';
    stroke(d, sel, hov);
    switch (d.type) {
      case 'trend':
      case 'ray':
      case 'xline': {
        const ends = lineThrough(P[0], P[1], g, d.type === 'xline', d.type !== 'trend' || d.ext);
        seg(ends[0], ends[1]);
        if (d.text) {
          const mx = (P[0].x + P[1].x) / 2, my = (P[0].y + P[1].y) / 2;
          haloText(d.text, mx, my - 10, col, 'center', '700 12px ' + FONT);
        }
        break;
      }
      case 'angle': {
        seg(P[0], P[1]);
        const len = Math.max(40, Math.abs(P[1].x - P[0].x));
        ctx.setLineDash([3, 3]);
        seg(P[0], { x: P[0].x + len, y: P[0].y });
        const ang = Math.atan2(-(P[1].y - P[0].y), P[1].x - P[0].x);
        ctx.setLineDash([]);
        ctx.beginPath();
        ctx.arc(P[0].x, P[0].y, 26, 0, -ang, ang > 0);
        ctx.stroke();
        haloText((ang * 180 / Math.PI).toFixed(1) + '°', P[0].x + 32, P[0].y + (ang > 0 ? -10 : 10), col);
        break;
      }
      case 'hline':
      case 'hray': {
        const y = P[0].y;
        const x0 = d.type === 'hray' ? P[0].x : 0;
        ctx.beginPath();
        ctx.moveTo(x0, y);
        ctx.lineTo(g.w, y);
        ctx.stroke();
        if (d.type === 'hray') { ctx.setLineDash([]); ctx.beginPath(); ctx.arc(P[0].x, y, 2.5, 0, Math.PI * 2); ctx.fillStyle = col; ctx.fill(); }
        const ptxt = fmtPx(S, d.pts[0].p);
        if (d.fx && d.fx !== 'none') {
          const bx = fxPill(ptxt, g.w - 4, y, d.tcol || col, d.fx, 'right', 11);
          if (d.text) haloText(d.text, bx.x - 6, y, col, 'right', '600 11px ' + FONT);
        } else if (d.text) {
          const pw = haloText(ptxt, g.w - 8, y - 9, d.tcol || col, 'right', '700 11px ' + FONT);
          haloText(d.text + ' · ', g.w - 8 - pw, y - 9, col, 'right', '600 11px ' + FONT);
        } else {
          pill(ptxt, g.w - 4, y, col, icText(col), 'right');
        }
        break;
      }
      case 'vline':
      case 'cross': {
        const x = P[0].x;
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, g.h);
        ctx.stroke();
        if (d.type === 'cross') { ctx.beginPath(); ctx.moveTo(0, P[0].y); ctx.lineTo(g.w, P[0].y); ctx.stroke(); pill(fmtPx(S, d.pts[0].p), g.w - 4, P[0].y, col, icText(col), 'right'); }
        pill(fmtDate(d.pts[0].t, tfSec() < 86400), x, g.h - 12, col, icText(col), 'center');
        if (d.text) haloText(d.text, x + 6, 14, col, 'left', '700 12px ' + FONT);
        break;
      }
      case 'channel': {
        const e1 = lineThrough(P[0], P[1], g, false, !!d.ext);
        seg(e1[0], e1[1]);
        if (d.pts.length >= 3) {
          const dy = chDy(P);
          const q0 = { x: P[0].x, y: P[0].y + dy };
          const q1 = { x: P[1].x, y: P[1].y + dy };
          const e2 = lineThrough(q0, q1, g, false, !!d.ext);
          ctx.beginPath();
          ctx.moveTo(e1[0].x, e1[0].y);
          ctx.lineTo(e1[1].x, e1[1].y);
          ctx.lineTo(e2[1].x, e2[1].y);
          ctx.lineTo(e2[0].x, e2[0].y);
          ctx.closePath();
          ctx.fillStyle = rgba(d.fill || col, d.fa != null ? d.fa : 0.08);
          ctx.fill();
          seg(e2[0], e2[1]);
          const em = lineThrough({ x: P[0].x, y: P[0].y + dy / 2 }, { x: P[1].x, y: P[1].y + dy / 2 }, g, false, !!d.ext);
          ctx.setLineDash([5, 4]);
          ctx.globalAlpha = 0.6;
          ctx.lineWidth = 1;
          seg(em[0], em[1]);
          ctx.globalAlpha = 1;
        }
        break;
      }
      case 'flat': {
        const e1 = lineThrough(P[0], P[1], g, false, !!d.ext);
        seg(e1[0], e1[1]);
        if (P.length >= 3) {
          const y2 = P[2].y, xr = d.ext ? g.w : P[1].x;
          ctx.beginPath();
          ctx.moveTo(P[0].x, y2);
          ctx.lineTo(xr, y2);
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(e1[0].x, e1[0].y);
          ctx.lineTo(e1[1].x, e1[1].y);
          ctx.lineTo(e1[1].x, y2);
          ctx.lineTo(P[0].x, y2);
          ctx.closePath();
          ctx.fillStyle = rgba(d.fill || col, d.fa != null ? d.fa : 0.08);
          ctx.fill();
        }
        break;
      }
      case 'pitchfork':
      case 'schiff':
      case 'mschiff': {
        if (P.length < 3) { seg(P[0], P[1]); break; }
        const A = P[0], B = P[1], C = P[2];
        const M = { x: (B.x + C.x) / 2, y: (B.y + C.y) / 2 };
        const St = d.type === 'pitchfork' ? A : d.type === 'schiff' ? { x: A.x, y: (A.y + B.y) / 2 } : { x: (A.x + B.x) / 2, y: (A.y + B.y) / 2 };
        const dir = { x: M.x - St.x, y: M.y - St.y };
        const med = lineThrough(St, M, g, false, true);
        const up = lineThrough(B, { x: B.x + dir.x, y: B.y + dir.y }, g, false, true);
        const lo = lineThrough(C, { x: C.x + dir.x, y: C.y + dir.y }, g, false, true);
        ctx.beginPath();
        ctx.moveTo(up[0].x, up[0].y);
        ctx.lineTo(up[1].x, up[1].y);
        ctx.lineTo(lo[1].x, lo[1].y);
        ctx.lineTo(lo[0].x, lo[0].y);
        ctx.closePath();
        ctx.fillStyle = rgba(col, 0.07);
        ctx.fill();
        seg(med[0], med[1]);
        seg(up[0], up[1]);
        seg(lo[0], lo[1]);
        ctx.setLineDash([3, 3]);
        ctx.lineWidth = 1;
        seg(B, C);
        if (St !== A) seg(A, St);
        break;
      }
      case 'fib': {
        const a = d.pts[0], b = d.pts[1];
        const fo = d.fo || {};
        const xL0 = Math.min(P[0].x, P[1].x), xR0 = Math.max(P[0].x, P[1].x, xL0 + 12);
        const xL = fo.extL ? 0 : xL0, xR = fo.ext ? g.w : xR0;
        let prevY = null;
        fibLevels(d).forEach(l => {
          const pr = fo.rev ? a.p + (b.p - a.p) * l.v : b.p + (a.p - b.p) * l.v;
          const y = Yp(pr);
          const c = fibColor(d, l.v);
          if (prevY != null && fo.fill !== false) {
            ctx.fillStyle = rgba(c, 0.07);
            ctx.fillRect(xL, Math.min(prevY, y), xR - xL, Math.abs(y - prevY));
          }
          ctx.strokeStyle = c;
          ctx.lineWidth = (d.width || 1) + (sel || hov ? 0.5 : 0);
          ctx.setLineDash(dashOf(d));
          ctx.beginPath();
          ctx.moveTo(xL, y);
          ctx.lineTo(xR, y);
          ctx.stroke();
          fibText(fibLabel(d, l.v, pr), y, c, fo.lp || 'l', xL0, xR0, fo, g);
          prevY = y;
        });
        if (fo.trend !== false || sel || cr) {
          ctx.setLineDash([4, 4]);
          ctx.strokeStyle = 'rgba(200,210,230,' + (fo.trend === false ? '.25' : '.5') + ')';
          ctx.lineWidth = 1;
          seg(P[0], P[1]);
        }
        break;
      }
      case 'fibext': {
        const fo = d.fo || {};
        if (fo.trend !== false || sel || cr || P.length < 3) {
          ctx.setLineDash([4, 4]);
          ctx.strokeStyle = 'rgba(200,210,230,' + (fo.trend === false ? '.25' : '.5') + ')';
          ctx.lineWidth = 1;
          seg(P[0], P[1]);
          if (P.length >= 3) seg(P[1], P[2]);
        }
        if (P.length < 3) break;
        const p0 = d.pts[0].p, p1 = d.pts[1].p, p2 = d.pts[2].p;
        const xL0 = P[2].x, xR0 = Math.max(xL0 + 40, xL0 + Math.abs(P[1].x - P[0].x));
        const xL = fo.extL ? 0 : xL0, xR = fo.ext ? g.w : xR0;
        let prevY = null;
        fibLevels(d).forEach(l => {
          const pr = p2 + (p1 - p0) * l.v;
          const y = Yp(pr);
          const c = fibColor(d, l.v);
          if (prevY != null && fo.fill !== false) { ctx.fillStyle = rgba(c, 0.07); ctx.fillRect(xL, Math.min(prevY, y), xR - xL, Math.abs(y - prevY)); }
          ctx.strokeStyle = c;
          ctx.lineWidth = (d.width || 1) + (sel || hov ? 0.5 : 0);
          ctx.setLineDash(dashOf(d));
          ctx.beginPath();
          ctx.moveTo(xL, y);
          ctx.lineTo(xR, y);
          ctx.stroke();
          fibText(fibLabel(d, l.v, pr), y, c, fo.lp || 'r', xL0, xR0, fo, g);
          prevY = y;
        });
        break;
      }
      case 'fibtime': {
        const fo = d.fo || {};
        const l0 = lOf(d.pts[0].t), l1 = lOf(d.pts[1].t);
        ctx.setLineDash([]);
        if (fo.trend !== false || sel || cr) {
          ctx.strokeStyle = 'rgba(200,210,230,.4)';
          ctx.lineWidth = 1;
          seg(P[0], P[1]);
        }
        const intra = tfSec() < 86400;
        // numbers and dates sit at the bottom of the price pane (the legend lives at the top); crowded ones are skipped
        let lastDateX = -1e9, lastNumX = -1e9;
        fibLevels(d).forEach(l => {
          const k = l.v;
          const lx = l0 + (l1 - l0) * k;
          const x = g.x0 + lx * g.bs;
          if (x < -10 || x > g.w + 10) return;
          stroke(d, sel, hov, col);
          ctx.globalAlpha = k <= 1 ? 1 : 0.75;
          ctx.beginPath();
          ctx.moveTo(x, 0);
          ctx.lineTo(x, g.h);
          ctx.stroke();
          ctx.globalAlpha = 1;
          if (x - lastNumX > 30) { haloText(fmtLv(k), x + 3, g.h - (fo.date !== false ? 24 : 10), col, 'left'); lastNumX = x; }
          if (fo.date !== false && x - lastDateX > 96) {
            haloText(fmtDate(Math.round(tOf(lx)), intra), x + 3, g.h - 10, rgba(col, 0.85), 'left', '500 10px ' + FONT);
            lastDateX = x;
          }
        });
        break;
      }
      case 'ew5':
      case 'ewabc':
      case 'ewtri':
      case 'ewwxy':
      case 'ewwxyxz': {
        const dg = DEG[d.deg] || DEG.int;
        const labs = ewLabels(d.type, d.deg);
        const ln = d.ln || 'solid';
        if (ln !== 'off' || sel || cr || hov) {
          // hidden lines still show faintly while the count is picked, so you can see what you are editing
          ctx.save();
          if (ln === 'off') { ctx.globalAlpha = 0.32; ctx.setLineDash([3, 4]); }
          else ctx.setLineDash(ln === 'dash' ? [6, 4] : ln === 'dot' ? [0.1, 4] : []);
          ctx.beginPath();
          P.forEach((q, i) => (i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y)));
          ctx.stroke();
          ctx.restore();
          if (ln !== 'off') {
            ctx.setLineDash([]);
            ctx.beginPath();
            ctx.arc(P[0].x, P[0].y, 2.2, 0, Math.PI * 2);
            ctx.fillStyle = col;
            ctx.fill();
          }
        }
        const fs = ewFs(d.deg);
        const boxes = [];
        for (let i = 1; i < P.length; i++) {
          const up = d.pts[i].p >= d.pts[i - 1].p;
          const b = waveLabel(labs[i - 1] || '', P[i].x, P[i].y, up, col, dg.circle, D.lab[d.id + ':' + i], fs);
          b.i = i;
          boxes.push(b);
        }
        if (cr && cr.link && Date.now() < D.linkUntil) {
          ctx.setLineDash([]);
          ctx.beginPath();
          ctx.arc(P[0].x, P[0].y, 6, 0, Math.PI * 2);
          ctx.strokeStyle = '#ccff00';
          ctx.lineWidth = 1.5;
          ctx.stroke();
        }
        D.lbox[d.id] = boxes;
        const tlm = d.tl === false || d.tl === 'off' ? 'off' : d.tl === 'ext' ? 'ext' : 'short';
        if (d.type === 'ewtri' && tlm !== 'off' && P.length >= 4) {
          // short = exactly A→C and B→D · ext = carried on a little past the last point
          const last = P[P.length - 1].x;
          const xe = tlm === 'ext' ? last + Math.max(18, (last - P[0].x) * 0.18) : -Infinity;
          const along = (U, V, xx) => ({ x: xx, y: Math.abs(V.x - U.x) < 1e-6 ? V.y : U.y + (V.y - U.y) * (xx - U.x) / (V.x - U.x) });
          ctx.save();
          ctx.setLineDash([]);
          ctx.strokeStyle = rgba(isHex(col) ? col : '#9aa4b5', 0.85);
          ctx.lineWidth = Math.max(1, d.width || 1);
          seg(P[1], along(P[1], P[3], Math.max(P[3].x, xe)));
          if (P.length >= 5) seg(P[2], along(P[2], P[4], Math.max(P[4].x, xe)));
          ctx.restore();
        }
        // version 3.4: the impulse channel (0→2 with a parallel through 1; later 2→4 through 3)
        if (d.type === 'ew5' && P.length >= 3 && (d.chan || ((sel || cr) && !d.choff))) drawImpChan(d, P, g);
        if (!cr) ewRuleMarks(d, P, g, sel);
        const n = cr ? cr.committed : d.pts.length;
        if (ST.ewGuide && (sel || cr || d.guide)) drawGuide(d, n, g);
        break;
      }
      case 'rect': {
        const x = Math.min(P[0].x, P[1].x), y = Math.min(P[0].y, P[1].y);
        const w = (d.ext ? g.w : Math.max(P[0].x, P[1].x)) - x, h = Math.abs(P[1].y - P[0].y);
        ctx.fillStyle = rgba(d.fill || col, d.fa != null ? d.fa : 0.14);
        ctx.fillRect(x, y, w, h);
        ctx.strokeRect(x, y, w, h);
        if (d.text) haloText(d.text, x + 6, y + 11, d.tcol || col, 'left', '800 11px ' + FONT);
        break;
      }
      case 'select': {
        const x = Math.min(P[0].x, P[1].x), y = Math.min(P[0].y, P[1].y);
        drawArea({ x0: x, y0: y, x1: Math.max(P[0].x, P[1].x), y1: Math.max(P[0].y, P[1].y) }, g);
        break;
      }
      case 'ellipse': {
        const cx = (P[0].x + P[1].x) / 2, cy = (P[0].y + P[1].y) / 2;
        const rx = Math.max(1, Math.abs(P[1].x - P[0].x) / 2), ry = Math.max(1, Math.abs(P[1].y - P[0].y) / 2);
        ctx.beginPath();
        ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
        ctx.fillStyle = rgba(d.fill || col, d.fa != null ? d.fa : 0.08);
        ctx.fill();
        ctx.stroke();
        if (d.text) haloText(d.text, cx, cy, col, 'center', '700 12px ' + FONT);
        break;
      }
      case 'path':
      case 'arrow': {
        ctx.beginPath();
        P.forEach((q, i) => (i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y)));
        ctx.stroke();
        if (d.arrow && P.length >= 2) arrowHead(P[P.length - 2], P[P.length - 1], 9 + (d.width || 2) * 2, col);
        if (d.text && d.type === 'arrow') haloText(d.text, P[0].x, P[0].y + 14, col, 'center', '700 12px ' + FONT);
        break;
      }
      case 'text': {
        const fs = d.fs || 16;
        const txt = d.text || t('textDefault');
        ctx.setLineDash([]);
        ctx.font = '700 ' + fs + 'px ' + FONT;
        const tw = ctx.measureText(txt).width;
        const bx = P[0].x - 4, by = P[0].y - fs * 0.7, bw = tw + 8, bh = fs * 1.4;
        if (sel || hov) { ctx.strokeStyle = rgba(col, 0.6); ctx.lineWidth = 1; ctx.setLineDash([3, 3]); ctx.strokeRect(bx, by, bw, bh); ctx.setLineDash([]); }
        haloText(txt, P[0].x, P[0].y, col, 'left', '700 ' + fs + 'px ' + FONT);
        D.bbox[d.id] = { x: bx, y: by, w: bw, h: bh };
        break;
      }
      case 'plabel': {
        // callout: point 1 = the price it marks, point 2 = where the label sits (a pointer line joins them)
        const txt = d.text ? d.text + '  ' + fmtPx(S, d.pts[0].p) : fmtPx(S, d.pts[0].p);
        const A = P[0];
        let L = P[1] || P[0];
        if (Math.hypot(L.x - A.x, L.y - A.y) < 4) L = { x: A.x, y: A.y - 34 };
        const fx = d.fx || 'glow';
        ctx.font = '700 ' + (d.fs || 11.5) + 'px ' + FONT;
        const bw = ctx.measureText(txt).width + 16, bh = (d.fs || 11.5) + 10;
        // the pointer line ends at the edge of the label
        const ex = clamp(A.x, L.x - bw / 2, L.x + bw / 2), ey = clamp(A.y, L.y - bh / 2, L.y + bh / 2);
        ctx.setLineDash([]);
        ctx.strokeStyle = rgba(col, 0.85);
        ctx.lineWidth = 1;
        seg(A, { x: ex, y: ey });
        ctx.beginPath();
        ctx.arc(A.x, A.y, 3, 0, Math.PI * 2);
        ctx.fillStyle = col;
        ctx.fill();
        ctx.beginPath();
        ctx.arc(A.x, A.y, 5.5, 0, Math.PI * 2);
        ctx.strokeStyle = rgba(col, 0.35);
        ctx.stroke();
        const box = fxPill(txt, L.x, L.y, d.tcol ? inkC(d.tcol) : col, fx, 'center', d.fs || 11.5);
        D.bbox[d.id] = box;
        break;
      }
      case 'markup':
      case 'markdn': {
        const upm = d.type === 'markup';
        const x = P[0].x, y = P[0].y, s = upm ? 1 : -1;
        ctx.setLineDash([]);
        ctx.beginPath();
        ctx.moveTo(x, y + 4 * s);
        ctx.lineTo(x + 9, y + 15 * s);
        ctx.lineTo(x + 3.5, y + 15 * s);
        ctx.lineTo(x + 3.5, y + 28 * s);
        ctx.lineTo(x - 3.5, y + 28 * s);
        ctx.lineTo(x - 3.5, y + 15 * s);
        ctx.lineTo(x - 9, y + 15 * s);
        ctx.closePath();
        ctx.fillStyle = col;
        ctx.fill();
        if (d.text) haloText(d.text, x, y + 40 * s, col, 'center', '700 12px ' + FONT);
        D.bbox[d.id] = { x: x - 12, y: upm ? y : y - 46, w: 24, h: 46 };
        break;
      }
      case 'long':
      case 'short': {
        const e = d.pts[0], tp = d.pts[1], sl = d.pts[2];
        const xa = Math.min(P[0].x, P[1].x), w = Math.max(2, Math.abs(P[1].x - P[0].x));
        const ye = P[0].y, yt = P[1].y, ys = P[2].y;
        ctx.setLineDash([]);
        ctx.fillStyle = 'rgba(34,171,148,.22)';
        ctx.fillRect(xa, Math.min(ye, yt), w, Math.abs(yt - ye));
        ctx.fillStyle = 'rgba(242,54,69,.22)';
        ctx.fillRect(xa, Math.min(ye, ys), w, Math.abs(ys - ye));
        ctx.strokeStyle = sel || hov ? '#ffffff' : 'rgba(200,210,230,.8)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(xa, ye);
        ctx.lineTo(xa + w, ye);
        ctx.stroke();
        const tpPct = (tp.p / e.p - 1) * 100, slPct = (sl.p / e.p - 1) * 100;
        const rr = Math.abs(tp.p - e.p) / Math.max(1e-12, Math.abs(e.p - sl.p));
        const cx = xa + w / 2;
        pill(t('target') + ' ' + fmtPx(S, tp.p) + ' (' + fmtPct(tpPct) + ')', cx, yt + (yt < ye ? -12 : 12), UP, '#ffffff', 'center');
        pill(t('stop') + ' ' + fmtPx(S, sl.p) + ' (' + fmtPct(slPct) + ')', cx, ys + (ys > ye ? 12 : -12), DN, '#ffffff', 'center');
        pill((d.type === 'long' ? 'Long ' : 'Short ') + fmtPx(S, e.p) + ' · R:R ' + rr.toFixed(2), cx, ye, '#2a3350', '#e8edf5', 'center');
        break;
      }
      case 'measure': {
        const a = d.pts[0], b = d.pts[1];
        const upm = b.p >= a.p;
        const c2 = upm ? '#2f7bff' : '#f23645';
        const x = Math.min(P[0].x, P[1].x), y = Math.min(P[0].y, P[1].y), w = Math.abs(P[1].x - P[0].x), h = Math.abs(P[1].y - P[0].y);
        ctx.setLineDash([]);
        // the fill gets stronger towards the end of the move
        const gr = ctx.createLinearGradient(0, P[0].y, 0, P[1].y === P[0].y ? P[0].y + 1 : P[1].y);
        gr.addColorStop(0, rgba(c2, 0.04));
        gr.addColorStop(1, rgba(c2, 0.2));
        roundRect(x, y, Math.max(1, w), Math.max(1, h), 3);
        ctx.fillStyle = gr;
        ctx.fill();
        ctx.lineWidth = 1;
        ctx.strokeStyle = rgba(c2, 0.45);
        ctx.stroke();
        const cxm = x + w / 2, cym = y + h / 2;
        ctx.strokeStyle = c2;
        ctx.lineWidth = 1.3;
        if (h > 12) { seg({ x: cxm, y: P[0].y }, { x: cxm, y: P[1].y }); arrowHead({ x: cxm, y: P[0].y }, { x: cxm, y: P[1].y }, 7, c2); }
        if (w > 12) { seg({ x: P[0].x, y: cym }, { x: P[1].x, y: cym }); arrowHead({ x: P[0].x, y: cym }, { x: P[1].x, y: cym }, 7, c2); }
        const dP = b.p - a.p, pct = a.p ? dP / a.p * 100 : 0;
        const nb = Math.abs(Math.round(lOf(b.t) - lOf(a.t)));
        const intra = tfSec() < 86400;
        const t0 = Math.min(a.t, b.t), t1 = Math.max(a.t, b.t);
        measureCard([fmtChg(S, dP) + '  (' + fmtPct(pct) + ')', t('msBars', { n: nb }) + ' · ' + fmtSpan(t1 - t0), fmtDate(t0, intra) + '  →  ' + fmtDate(t1, intra)], cxm, upm ? y - 8 : y + h + 8, upm, c2, g);
        break;
      }
      default:
        break;
    }
    if (sel && !cr) handlesOf(d, P, g).forEach(h => handleDot(h.x, h.y, col === '#000000' ? '#ffffff' : col));
    if (cr) P.slice(0, cr.committed).forEach(q => handleDot(q.x, q.y, col));
  }
  function handlesOf(d, P, g) {
    switch (d.type) {
      case 'hline':
        return [{ x: clamp(P[0].x, 24, Math.max(24, g.w - 90)), y: P[0].y, i: 0 }];
      case 'hray':
      case 'cross':
        return [{ x: P[0].x, y: P[0].y, i: 0 }];
      case 'vline':
        return [{ x: P[0].x, y: g.h / 2, i: 0 }];
      case 'plabel':
        return [{ x: P[0].x, y: P[0].y, i: 0 }]; // the label itself is dragged by its body
      case 'channel': {
        if (P.length < 3) return P.map((q, i) => ({ x: q.x, y: q.y, i }));
        const dy = chDy(P);
        return [{ x: P[0].x, y: P[0].y, i: 0 }, { x: P[1].x, y: P[1].y, i: 1 }, { x: (P[0].x + P[1].x) / 2, y: (P[0].y + P[1].y) / 2 + dy, i: 2 }];
      }
      case 'text':
      case 'markup':
      case 'markdn':
        return [{ x: P[0].x, y: P[0].y, i: 0 }];
      case 'long':
      case 'short':
        return [
          { x: P[0].x, y: P[0].y, i: 0 },
          { x: P[0].x, y: P[1].y, i: 1 },
          { x: P[0].x, y: P[2].y, i: 2 },
          { x: P[1].x, y: P[0].y, i: 3 }
        ];
      case 'rect':
      case 'ellipse':
      case 'measure':
        return [
          { x: P[0].x, y: P[0].y, i: 0 }, { x: P[1].x, y: P[1].y, i: 1 },
          { x: P[1].x, y: P[0].y, i: 2 }, { x: P[0].x, y: P[1].y, i: 3 }
        ];
      default:
        return P.map((q, i) => ({ x: q.x, y: q.y, i }));
    }
  }
  function segDist(px, py, a, b) {
    const dx = b.x - a.x, dy = b.y - a.y;
    const L = dx * dx + dy * dy;
    let k = L ? ((px - a.x) * dx + (py - a.y) * dy) / L : 0;
    k = clamp(k, 0, 1);
    return Math.hypot(px - (a.x + k * dx), py - (a.y + k * dy));
  }
  function inPoly(x, y, poly) {
    let inside = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const xi = poly[i].x, yi = poly[i].y, xj = poly[j].x, yj = poly[j].y;
      if (((yi > y) !== (yj > y)) && (x < (xj - xi) * (y - yi) / ((yj - yi) || 1e-9) + xi)) inside = !inside;
    }
    return inside;
  }
  function inBox(x, y, b, tol) { return b && x >= b.x - tol && x <= b.x + b.w + tol && y >= b.y - tol && y <= b.y + b.h + tol; }
  function bodyHit(d, P, g, x, y, tol) {
    switch (d.type) {
      case 'trend': case 'ray': case 'xline': {
        const e = lineThrough(P[0], P[1], g, d.type === 'xline', d.type !== 'trend' || d.ext);
        return segDist(x, y, e[0], e[1]) <= tol;
      }
      case 'angle': return segDist(x, y, P[0], P[1]) <= tol;
      case 'hline': return Math.abs(y - P[0].y) <= tol;
      case 'hray': return Math.abs(y - P[0].y) <= tol && x >= P[0].x - tol;
      case 'vline': return Math.abs(x - P[0].x) <= tol;
      case 'cross': return Math.abs(x - P[0].x) <= tol || Math.abs(y - P[0].y) <= tol;
      case 'channel': {
        const dy = chDy(P);
        const q0 = { x: P[0].x, y: P[0].y + dy }, q1 = { x: P[1].x, y: P[1].y + dy };
        const e1 = lineThrough(P[0], P[1], g, false, !!d.ext), e2 = lineThrough(q0, q1, g, false, !!d.ext);
        if (segDist(x, y, e1[0], e1[1]) <= tol || segDist(x, y, e2[0], e2[1]) <= tol) return true;
        return inPoly(x, y, [e1[0], e1[1], e2[1], e2[0]]);
      }
      case 'flat': {
        const e1 = lineThrough(P[0], P[1], g, false, !!d.ext);
        const xr = d.ext ? g.w : P[1].x;
        return segDist(x, y, e1[0], e1[1]) <= tol || segDist(x, y, { x: P[0].x, y: P[2].y }, { x: xr, y: P[2].y }) <= tol ||
          inPoly(x, y, [e1[0], e1[1], { x: e1[1].x, y: P[2].y }, { x: P[0].x, y: P[2].y }]);
      }
      case 'pitchfork': case 'schiff': case 'mschiff': {
        const A = P[0], B = P[1], C = P[2];
        const M = { x: (B.x + C.x) / 2, y: (B.y + C.y) / 2 };
        const St = d.type === 'pitchfork' ? A : d.type === 'schiff' ? { x: A.x, y: (A.y + B.y) / 2 } : { x: (A.x + B.x) / 2, y: (A.y + B.y) / 2 };
        const dir = { x: M.x - St.x, y: M.y - St.y };
        const lines = [lineThrough(St, M, g, false, true), lineThrough(B, { x: B.x + dir.x, y: B.y + dir.y }, g, false, true), lineThrough(C, { x: C.x + dir.x, y: C.y + dir.y }, g, false, true)];
        return lines.some(l => segDist(x, y, l[0], l[1]) <= tol) || segDist(x, y, B, C) <= tol;
      }
      case 'fib': case 'fibext': {
        const lv = fibLevels(d);
        if (!lv.length) return false;
        let xL, xR, ys;
        if (d.type === 'fib') {
          xL = d.fo && d.fo.extL ? 0 : Math.min(P[0].x, P[1].x);
          xR = d.fo && d.fo.ext ? g.w : Math.max(P[0].x, P[1].x, Math.min(P[0].x, P[1].x) + 12);
          ys = lv.map(l => Yp(d.fo && d.fo.rev ? d.pts[0].p + (d.pts[1].p - d.pts[0].p) * l.v : d.pts[1].p + (d.pts[0].p - d.pts[1].p) * l.v));
        } else {
          if (P.length < 3) return false;
          xL = d.fo && d.fo.extL ? 0 : P[2].x;
          xR = d.fo && d.fo.ext ? g.w : Math.max(P[2].x + 40, P[2].x + Math.abs(P[1].x - P[0].x));
          ys = lv.map(l => Yp(d.pts[2].p + (d.pts[1].p - d.pts[0].p) * l.v));
          if (segDist(x, y, P[0], P[1]) <= tol || segDist(x, y, P[1], P[2]) <= tol) return true;
        }
        if (x < xL - tol || x > xR + tol) return false;
        return y >= Math.min.apply(null, ys) - tol && y <= Math.max.apply(null, ys) + tol;
      }
      case 'fibtime': {
        const l0 = lOf(d.pts[0].t), l1 = lOf(d.pts[1].t);
        return fibLevels(d).some(l => Math.abs(x - (g.x0 + (l0 + (l1 - l0) * l.v) * g.bs)) <= tol) || segDist(x, y, P[0], P[1]) <= tol;
      }
      case 'rect': {
        const xa = Math.min(P[0].x, P[1].x), xb = d.ext ? g.w : Math.max(P[0].x, P[1].x);
        return x >= xa - tol && x <= xb + tol && y >= Math.min(P[0].y, P[1].y) - tol && y <= Math.max(P[0].y, P[1].y) + tol;
      }
      case 'ellipse': {
        const cx = (P[0].x + P[1].x) / 2, cy = (P[0].y + P[1].y) / 2;
        const rx = Math.max(1, Math.abs(P[1].x - P[0].x) / 2) + tol, ry = Math.max(1, Math.abs(P[1].y - P[0].y) / 2) + tol;
        return ((x - cx) * (x - cx)) / (rx * rx) + ((y - cy) * (y - cy)) / (ry * ry) <= 1;
      }
      case 'measure': case 'long': case 'short': {
        const xa = Math.min(P[0].x, P[1].x), xb = Math.max(P[0].x, P[1].x);
        const ys = P.map(q => q.y);
        return x >= xa - tol && x <= xb + tol && y >= Math.min.apply(null, ys) - tol && y <= Math.max.apply(null, ys) + tol;
      }
      case 'plabel': {
        if (inBox(x, y, D.bbox[d.id], tol / 2)) return true;
        const b = D.bbox[d.id];
        return !!b && segDist(x, y, P[0], { x: b.x + b.w / 2, y: b.y + b.h / 2 }) <= tol * 0.6;
      }
      case 'text': case 'markup': case 'markdn':
        return inBox(x, y, D.bbox[d.id], tol / 2);
      case 'select': return false;
      default: {
        if (TOOLS[d.type].ew) {
          // wave labels are always tappable; the lines only when they are shown
          if ((D.lbox[d.id] || []).some(b => inBox(x, y, b, tol / 2))) return true;
          if ((d.ln || 'solid') === 'off' && d.id !== D.sel) return false;
        }
        for (let i = 1; i < P.length; i++) if (segDist(x, y, P[i - 1], P[i]) <= tol) return true;
        return false;
      }
    }
  }
  function hitTest(x, y, g) {
    const tol = D.coarse ? 16 : 8, htol = D.coarse ? 24 : 11;
    const order = dList().slice().reverse();
    if (D.sel) {
      const i = order.findIndex(d => d.id === D.sel);
      if (i > 0) order.unshift(order.splice(i, 1)[0]);
    }
    for (const d of order) {
      if (!visibleD(d)) continue;
      const P = d.pts.map(p => toXY(p, g));
      if (P.some(q => !isFinite(q.x) || !isFinite(q.y))) continue;
      if (d.id === D.sel || !d.locked) {
        for (const h of handlesOf(d, P, g)) if (Math.hypot(h.x - x, h.y - y) <= htol) return { d, idx: h.i };
        // price callout: grabbing the label moves only the label, the pointer keeps its price
        if (d.type === 'plabel' && inBox(x, y, D.bbox[d.id], tol / 2)) return { d, idx: 1 };
      }
      if (bodyHit(d, P, g, x, y, tol)) return { d, idx: -1 };
    }
    return null;
  }

  // ---- Elliott Wave guidance (rules + common Fibonacci relationships) ----
  function ewAnalyze(d, upto) {
    const n = Math.min(upto || d.pts.length, d.pts.length);
    const p = d.pts.slice(0, n).map(x => x.p);
    const rows = [], marks = [];
    const kind = TOOLS[d.type].ew;
    const S = SYM[ST.symbol];
    const fp = v => fmtPx(S, v);
    const pc = v => (v * 100).toFixed(1) + '%';
    if (n < 2) return { rows, marks, name: '' };
    const up = p[1] > p[0];
    const G1 = '#26c6da', MUTE = '#9aa4b5', GOOD = '#22ab94', WARN = '#f5b942';
    let name = '';
    if (kind === 'imp') {
      name = t('ewImp');
      const L1 = p[1] - p[0];
      if (n === 2) {
        marks.push({ k: 'zone', a: p[1] - L1 * 0.5, b: p[1] - L1 * 0.618, label: t('zW2'), col: G1 });
        marks.push({ k: 'line', a: p[1] - L1 * 0.382, label: '38.2%', col: MUTE });
        marks.push({ k: 'line', a: p[1] - L1 * 0.786, label: '78.6%', col: MUTE });
        marks.push({ k: 'bad', a: p[0], label: t('zInvalid') + ' · ' + fp(p[0]) });
      }
      if (n >= 3) {
        const r2 = (p[1] - p[2]) / L1;
        rows.push({ cls: r2 >= 0.382 && r2 <= 0.786 ? 'ok' : 'info', txt: t('gW2', { p: pc(r2) }) });
        rows.push({ cls: r2 < 1 ? 'ok' : 'bad', txt: t('gW2rule') });
        if (n === 3) {
          [[1, MUTE], [1.618, GOOD], [2.618, MUTE]].forEach(([r, c]) => marks.push({ k: 'line', a: p[2] + L1 * r, label: t('zW3', { r: fmtLv(r) }), col: c, main: r === 1.618 }));
          marks.push({ k: 'bad', a: p[0], label: t('zInvalid') + ' · ' + fp(p[0]) });
        }
      }
      if (n >= 4) {
        const e3 = Math.abs(p[3] - p[2]) / Math.abs(L1);
        rows.push({ cls: e3 >= 1 ? 'ok' : 'info', txt: t('gW3', { x: e3.toFixed(3) }) });
        if (n === 4) {
          const L3 = p[3] - p[2];
          marks.push({ k: 'zone', a: p[3] - L3 * 0.236, b: p[3] - L3 * 0.382, label: t('zW4'), col: G1 });
          marks.push({ k: 'line', a: p[3] - L3 * 0.5, label: '50%', col: MUTE });
          marks.push({ k: 'bad', a: p[1], label: t('zOverlap') + ' · ' + fp(p[1]) });
        }
      }
      if (n >= 5) {
        const L3 = p[3] - p[2];
        const r4 = (p[3] - p[4]) / L3;
        rows.push({ cls: r4 <= 0.5 ? 'ok' : 'info', txt: t('gW4', { p: pc(r4) }) });
        const overlap = up ? p[4] <= p[1] : p[4] >= p[1];
        const dk = overlap ? diaKind(p) : null;
        if (dk) { name = t(dk === 'con' ? 'ewDiaC' : 'ewDiaE'); rows.push({ cls: 'ok', txt: t(dk === 'con' ? 'gDiaC' : 'gDiaE') }); }
        else {
          rows.push({ cls: overlap ? 'bad' : 'ok', txt: t('gW4rule') });
          if (overlap) rows.push({ cls: 'info', txt: t('gDiaHow') });
        }
        const r2 = (p[1] - p[2]) / L1;
        rows.push({ cls: 'info', txt: t('gAlt', { a: t(r2 >= 0.5 ? 'deep' : 'shallow'), b: t(r4 >= 0.5 ? 'deep' : 'shallow') }) });
        if (n === 5) {
          [[0.618, MUTE], [1, GOOD], [1.618, MUTE]].forEach(([r, c]) => marks.push({ k: 'line', a: p[4] + L1 * r, label: t('zW5', { r: fmtLv(r) + '×W1' }), col: c, main: r === 1 }));
          marks.push({ k: 'line', a: p[4] + (p[3] - p[0]) * 0.618, label: t('zW5', { r: '0.618×(0→3)' }), col: WARN });
        }
      }
      if (n >= 6) {
        const A1 = Math.abs(L1), A3 = Math.abs(p[3] - p[2]), A5 = Math.abs(p[5] - p[4]);
        rows.push({ cls: 'info', txt: t('gW5', { x: (A5 / A1).toFixed(3), y: (A5 / Math.abs(p[3] - p[0])).toFixed(3) }) });
        rows.push({ cls: (A3 < A1 && A3 < A5) ? 'bad' : 'ok', txt: t('gW3rule') });
        const T05 = p[5] - p[0];
        if (ST.aw.after) marks.push({ k: 'zone', a: p[5] - T05 * 0.382, b: p[5] - T05 * 0.618, label: t('zCorr'), col: '#a78bfa' });
        marks.push({ k: 'line', a: p[4], label: t('zPrev4') + ' · ' + fp(p[4]), col: WARN });
      }
    } else if (kind === 'abc') {
      name = t('ewAbc');
      const LA = p[1] - p[0];
      if (n === 2) {
        marks.push({ k: 'zone', a: p[1] - LA * 0.5, b: p[1] - LA * 0.618, label: t('zB'), col: G1 });
        marks.push({ k: 'line', a: p[1] - LA * 0.382, label: '38.2%', col: MUTE });
        marks.push({ k: 'line', a: p[1] - LA * 0.786, label: '78.6%', col: MUTE });
        marks.push({ k: 'zone', a: p[1] - LA * 0.9, b: p[1] - LA * 1.0, label: t('zBflat'), col: WARN });
        marks.push({ k: 'zone', a: p[1] - LA * 1.236, b: p[1] - LA * 1.382, label: t('zBexp'), col: '#ff9800' });
      }
      if (n >= 3) {
        const rB = (p[1] - p[2]) / LA;
        rows.push({ cls: 'info', txt: t('gB', { p: pc(rB) }) });
        let k2;
        if (rB <= 0.786) { k2 = 'zz'; rows.push({ cls: 'ok', txt: t('gZz') }); }
        else if (rB < 0.9) { k2 = 'near'; rows.push({ cls: 'info', txt: t('gFlatNear') }); }
        else if (rB <= 1.05) { k2 = 'flat'; rows.push({ cls: 'ok', txt: t('gFlat') }); }
        else if (rB <= 1.382) { k2 = 'exp'; rows.push({ cls: 'ok', txt: t('gExp') }); }
        else { k2 = 'far'; rows.push({ cls: 'bad', txt: t('gTooFar') }); }
        if (k2 === 'zz') rows.push({ cls: rB < 1 ? 'ok' : 'bad', txt: t('gZzRule') });
        const rs = (k2 === 'exp' || k2 === 'far') ? [1, 1.236, 1.618, 2.618] : [0.618, 1, 1.236, 1.618];
        const main = k2 === 'exp' ? 1.618 : 1;
        rs.forEach(r => marks.push({ k: 'line', a: p[2] + LA * r, label: t('zC', { r: fmtLv(r) }), col: r === main ? GOOD : MUTE, main: r === main }));
        if (n >= 4) {
          const eC = Math.abs(p[3] - p[2]) / Math.abs(LA);
          rows.push({ cls: 'info', txt: t('gC', { x: eC.toFixed(3) }) });
          const beyond = up ? p[3] > p[1] : p[3] < p[1];
          rows.push({ cls: beyond ? 'ok' : 'info', txt: t(beyond ? 'gCbeyond' : 'gCshort') });
        }
      }
    } else if (kind === 'tri') {
      name = triName(p);
      const names = ['A', 'B', 'C', 'D', 'E'];
      const legs = [];
      for (let i = 1; i < n; i++) legs.push(Math.abs(p[i] - p[i - 1]));
      let contracting = true;
      for (let i = 1; i < legs.length; i++) {
        const r = legs[i] / legs[i - 1];
        if (i >= 2 && legs[i] >= legs[i - 2]) contracting = false;
        rows.push({ cls: r < 1 ? 'ok' : 'info', txt: t('gTriLeg', { a: names[i], b: names[i - 1], x: r.toFixed(3) }) });
      }
      if (legs.length >= 3) rows.push({ cls: contracting ? 'ok' : 'info', txt: t('gTriRule') });
      // 3.7: C, D or E running past the start of the wave before it breaks the contracting-triangle rule
      for (let i = 2; i < legs.length; i++) if (triBad(p, i + 1)) rows.push({ cls: 'bad', txt: t('gTriBreak', { w: names[i], v: names[i - 1] }) });
      const tk = triKind(p);
      if (tk.k === 'bar') rows.push({ cls: 'ok', txt: t('gTriBar', { l: tk.flat === 'bd' ? 'B–D' : 'A–C' }) });
      if (n < 6) {
        const prev = p[n - 1] - p[n - 2];
        marks.push({ k: 'zone', a: p[n - 1] - prev * 0.618, b: p[n - 1] - prev * 0.786, label: t('zTriNext'), col: G1 });
      }
      if ((d.tl === false || d.tl === 'off') && n >= 4) marks.push({ k: 'tline', i: 1, j: 3, label: 'A–C', col: WARN });
      if ((d.tl === false || d.tl === 'off') && n >= 5) marks.push({ k: 'tline', i: 2, j: 4, label: 'B–D', col: WARN });
      if (n === 6) marks.push({ k: 'line', a: p[5] - (p[1] - p[0]), label: t('zThrust'), col: GOOD, main: true });
    } else {
      name = t(kind === 'wxy' ? 'ewWxy' : 'ewWxyxz');
      const LW0 = p[1] - p[0];
      if (n === 2) {
        [0.382, 0.618, 0.786].forEach(r => marks.push({ k: 'line', a: p[1] - LW0 * r, label: 'X ' + fmtLv(r * 100) + '%', col: r === 0.618 ? G1 : MUTE }));
      }
      if (n >= 3) {
        const rX = (p[1] - p[2]) / LW0;
        rows.push({ cls: 'info', txt: t('gX', { p: pc(rX) }) });
        if (n === 3) [0.618, 1, 1.618].forEach(r => marks.push({ k: 'line', a: p[2] + LW0 * r, label: t('zY', { r: fmtLv(r) }), col: r === 1 ? GOOD : MUTE, main: r === 1 }));
      }
      if (n >= 4) {
        const eY = Math.abs(p[3] - p[2]) / Math.abs(LW0);
        rows.push({ cls: Math.abs(eY - 1) <= 0.15 ? 'ok' : 'info', txt: t('gY', { x: eY.toFixed(3) }) });
      }
      if (kind === 'wxyxz') {
        if (n >= 5) {
          const LY = p[3] - p[2];
          rows.push({ cls: 'info', txt: t('gX2', { p: pc((p[3] - p[4]) / LY) }) });
          if (n === 5) {
            marks.push({ k: 'line', a: p[4] + LW0, label: t('zZ', { r: '1×W' }), col: GOOD, main: true });
            marks.push({ k: 'line', a: p[4] + LY, label: t('zZ', { r: '1×Y' }), col: MUTE });
            marks.push({ k: 'line', a: p[4] + LW0 * 0.618, label: t('zZ', { r: '0.618×W' }), col: MUTE });
          }
        }
        if (n >= 6) rows.push({ cls: 'info', txt: t('gZ', { x: (Math.abs(p[5] - p[4]) / Math.abs(LW0)).toFixed(3) }) });
      }
    }
    return { rows, marks, name };
  }
  function drawGuide(d, n, g) {
    if (n < 2) return;
    const A = ewAnalyze(d, n);
    if (!A.marks.length) return;
    const last = toXY(d.pts[n - 1], g);
    const xa = clamp(last.x + 6, 0, Math.max(0, g.w - 90));
    const xb = Math.min(g.w - 2, xa + Math.max(190, g.bs * 30));
    const tags = [];
    ctx.save();
    A.marks.forEach(m => {
      if (m.k === 'tline') {
        const a = toXY(d.pts[m.i], g), b = toXY(d.pts[m.j], g);
        const e = lineThrough(a, b, g, false, true);
        ctx.strokeStyle = rgba(m.col, 0.7);
        ctx.lineWidth = 1;
        ctx.setLineDash([6, 4]);
        seg(e[0], e[1]);
        return;
      }
      const y1 = Yp(m.a);
      if (!isFinite(y1)) return;
      if (m.k === 'zone') {
        const y2 = Yp(m.b);
        ctx.fillStyle = rgba(m.col, 0.1);
        ctx.fillRect(xa, Math.min(y1, y2), xb - xa, Math.abs(y2 - y1));
        ctx.strokeStyle = rgba(m.col, 0.55);
        ctx.lineWidth = 1;
        ctx.setLineDash([4, 3]);
        seg({ x: xa, y: y1 }, { x: xb, y: y1 });
        seg({ x: xa, y: y2 }, { x: xb, y: y2 });
        tags.push({ y: (y1 + y2) / 2, text: m.label, col: m.col });
        return;
      }
      const bad = m.k === 'bad';
      const c = bad ? DN : m.col;
      ctx.strokeStyle = rgba(c, bad ? 0.85 : (m.main ? 0.9 : 0.55));
      ctx.lineWidth = m.main ? 1.4 : 1;
      ctx.setLineDash(bad ? [1, 3] : [6, 4]);
      ctx.lineCap = 'round';
      seg({ x: xa, y: y1 }, { x: xb, y: y1 });
      tags.push({ y: y1, text: m.label, col: bad ? '#ff7b86' : c });
    });
    // lay the tags out from top to bottom so none of them cover another
    const H = 17, GAP = 3;
    tags.sort((a, b) => a.y - b.y);
    tags.forEach(tg => { tg.py = tg.y; });
    for (let i = 1; i < tags.length; i++) {
      const min = tags[i - 1].py + H + GAP;
      if (tags[i].py < min) tags[i].py = min;
    }
    const maxY = g.h - H / 2 - 2;
    for (let i = tags.length - 1; i >= 0; i--) {
      const lim = i === tags.length - 1 ? maxY : tags[i + 1].py - H - GAP;
      if (tags[i].py > lim) tags[i].py = lim;
    }
    ctx.font = '600 10.5px ' + FONT;
    tags.forEach(tg => {
      const w = ctx.measureText(tg.text).width + 12;
      const tx = xb + 6 + w < g.w ? xb + 6 : xb - 4 - w;
      if (Math.abs(tg.py - tg.y) > 2) {
        ctx.setLineDash([]);
        ctx.strokeStyle = rgba(tg.col, 0.6);
        ctx.lineWidth = 1;
        seg({ x: tx < xb ? xb - 4 : xb, y: tg.y }, { x: tx < xb ? tx + w : tx, y: tg.py });
      }
      tag(tg.text, tx, tg.py, tg.col, 'left');
    });
    ctx.restore();
  }

  // ---- undo / redo ----
  function pushUndo() {
    D.undo.push({ sym: ST.symbol, json: JSON.stringify(dList()) });
    if (D.undo.length > 80) D.undo.shift();
    D.redo = [];
  }
  function popUndo() { D.undo.pop(); }
  function undo() {
    for (let i = D.undo.length - 1; i >= 0; i--) {
      if (D.undo[i].sym === ST.symbol) {
        const u = D.undo.splice(i, 1)[0];
        D.redo.push({ sym: ST.symbol, json: JSON.stringify(dList()) });
        ST.drawings[ST.symbol] = JSON.parse(u.json);
        if (D.sel && !findD(D.sel)) D.sel = null;
        changed();
        Island.flash('undo', t('islUndo'), { ms: 1100 });
        return;
      }
    }
    Island.flash('undo', t('islNothing'), { ms: 1100 });
  }
  function redo() {
    for (let i = D.redo.length - 1; i >= 0; i--) {
      if (D.redo[i].sym === ST.symbol) {
        const r = D.redo.splice(i, 1)[0];
        D.undo.push({ sym: ST.symbol, json: JSON.stringify(dList()) });
        ST.drawings[ST.symbol] = JSON.parse(r.json);
        if (D.sel && !findD(D.sel)) D.sel = null;
        changed();
        Island.flash('redo', t('islRedo'), { ms: 1100 });
        return;
      }
    }
    Island.flash('redo', t('islNothingRedo'), { ms: 1100 });
  }
  function changed() {
    D.ver++;
    if (ST.aw.on) renderAwCard();
    saveState(true);
    updateTreeBadge();
    if (!$('#sheetSet').hidden && setTabNow === 'tree') renderSettings();
    renderHomeFeed();
    renderProps();
  }

  // ---- pointer input (finger, Apple Pencil / stylus, mouse) ----
  function rel(e) {
    const r = wrap.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  }
  function takeGesture(e) {
    D.gesture = true;
    if (e.cancelable) e.preventDefault();
    e.stopPropagation();
    try { wrap.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
  }
  function releaseGesture(e) {
    D.gesture = false;
    try { if (e && wrap.hasPointerCapture(e.pointerId)) wrap.releasePointerCapture(e.pointerId); } catch (err) { /* ignore */ }
  }
  function onOverlayUI(e) {
    return !!(e.target && e.target.closest && e.target.closest('#drawHint, #lockChip, #legend, #scaleBtns, #propBar, #propPanel, #goLatest, #selBar, #focusChip, #ewCard, #awCard, #awChip'));
  }
  function blockChartEvent(e) {
    if (!D.gesture && onOverlayUI(e)) return;
    if (D.gesture) {
      e.stopPropagation();
      if (e.cancelable && e.type !== 'mouseup' && e.type !== 'touchend') e.preventDefault();
      return;
    }
    if (e.type === 'touchstart' || e.type === 'mousedown') {
      const pt = e.touches ? e.touches[0] : e;
      if (!pt) return;
      const r = wrap.getBoundingClientRect();
      const x = pt.clientX - r.left, y = pt.clientY - r.top;
      const g = G();
      if (!g || x > g.w || y > g.h) return;
      if (D.tool !== 'cursor' || D.creating || hitTest(x, y, g)) {
        e.stopPropagation();
        if (e.cancelable) e.preventDefault();
      }
    }
  }
  function onDown(e) {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if (!e.isPrimary || onOverlayUI(e)) return;
    const g = G();
    if (!g) return;
    const { x, y } = rel(e);
    if (x > g.w || y > g.h) {
      // a drawing tool is active but the tap is in an indicator pane (or on the scales): say where to tap
      if ((D.tool !== 'cursor' || D.creating) && x <= g.w && y > g.h) Island.flash('info', t('hMainPane'), { ms: 2200 });
      return;
    }
    D.coarse = e.pointerType !== 'mouse';
    D.mod = !!(e.metaKey || e.ctrlKey || e.altKey);
    closeToolPanel();
    if (D.area) closeArea();
    // ⌥ Option / Shift + drag with the pointer tool = select an area (a Mac three-finger drag counts too)
    if (D.tool === 'cursor' && !D.creating && (e.altKey || e.shiftKey) && e.pointerType === 'mouse') {
      takeGesture(e);
      D.areaDrag = { x0: x, y0: y, x1: x, y1: y };
      D.area = D.areaDrag;
      D.ver++;
      return;
    }
    if (D.tool !== 'cursor' || D.creating) {
      takeGesture(e);
      const now = Date.now();
      if (D.creating && D.creating.tool === 'path' && D.lastDown && now - D.lastDown.at < 320 && Math.hypot(x - D.lastDown.x, y - D.lastDown.y) < 10) {
        finishCreate();
        D.lastDown = null;
        return;
      }
      D.lastDown = { x, y, at: now };
      if (!D.creating) startCreate(D.tool, x, y, g);
      else nextCreatePoint(x, y, g);
      return;
    }
    const hit = hitTest(x, y, g);
    if (hit) {
      takeGesture(e);
      if (D.sel !== hit.d.id) { D.sel = hit.d.id; D.panel = null; }
      if (TOOLS[hit.d.type].ew) D.lastEw = hit.d.id;
      if (!hit.d.locked) {
        pushUndo();
        D.drag = {
          id: hit.d.id, idx: hit.idx, sx: x, sy: y,
          sl: (x - g.x0) / g.bs, sp: Pp(y),
          start: hit.d.pts.map(p => ({ l: lOf(p.t), p: p.p })), moved: false
        };
      }
      renderProps();
      D.ver++;
      return;
    }
    D.tapEmpty = { x, y, at: Date.now() };
  }
  function onMove(e) {
    if (!e.isPrimary) return;
    const g = G();
    if (!g) return;
    const { x, y } = rel(e);
    if (e.pointerType === 'mouse') D.mod = !!(e.metaKey || e.ctrlKey || e.altKey);
    if (D.areaDrag) {
      D.areaDrag.x1 = clamp(x, 0, g.w);
      D.areaDrag.y1 = clamp(y, 0, g.h);
      D.ver++;
      e.preventDefault();
      e.stopPropagation();
      return;
    }
    // a tool is picked: show where the point would land (and the magnet's snap) before the first click
    if (!D.creating && D.tool !== 'cursor' && e.pointerType === 'mouse' && !e.buttons) {
      if (x <= g.w && y <= g.h) { D.hoverPt = pointAt(x, y, g, D.tool !== 'select'); D.ver++; }
      else if (D.hoverPt) { D.hoverPt = null; D.snap = null; D.ver++; }
    }
    if (D.creating) {
      const cr = D.creating;
      if (D.down && (Math.abs(x - D.down.x) > 6 || Math.abs(y - D.down.y) > 6)) D.down.moved = true;
      if (D.down || e.pointerType === 'mouse') {
        cr.obj.pts[cr.obj.pts.length - 1] = pointAt(x, y, g, true);
        D.ver++;
      }
      if (D.gesture) { e.preventDefault(); e.stopPropagation(); }
      return;
    }
    if (D.drag) {
      dragTo(x, y, g);
      e.preventDefault();
      e.stopPropagation();
      return;
    }
    if (e.pointerType === 'mouse' && !e.buttons) {
      const hit = D.tool === 'cursor' ? hitTest(x, y, g) : null;
      const hid = hit ? hit.d.id : null;
      if (hid !== D.hover) { D.hover = hid; D.ver++; }
      wrap.style.cursor = D.tool !== 'cursor' ? 'crosshair' : hit ? (hit.idx >= 0 ? 'grab' : 'move') : '';
    }
  }
  function onUp(e) {
    if (!e.isPrimary) return;
    const g = G();
    const { x, y } = rel(e);
    if (D.areaDrag) {
      const a = D.areaDrag;
      D.areaDrag = null;
      releaseGesture(e);
      if (Math.abs(a.x1 - a.x0) < 6 || Math.abs(a.y1 - a.y0) < 6) { D.area = null; D.ver++; return; }
      openArea(a, g);
      return;
    }
    if (D.creating && D.down && g) {
      const cr = D.creating;
      if (D.down.phase === 'next' || D.down.moved) {
        const np = pointAt(x, y, g, true);
        cr.obj.pts[cr.obj.pts.length - 1] = np;
        if (cr.tool === 'path' && cr.committed >= 2) {
          const prev = toXY(cr.obj.pts[cr.obj.pts.length - 2], g), cur = toXY(np, g);
          if (Math.hypot(prev.x - cur.x, prev.y - cur.y) < 10) { finishCreate(); D.down = null; D.snap = null; releaseGesture(e); return; }
        }
        cr.committed++;
        if (cr.committed >= cr.n) finishCreate();
        else cr.obj.pts.push(Object.assign({}, np));
      }
      D.down = null;
      D.snap = null;
      updateHint();
      Island.update();
      D.ver++;
    }
    if (D.drag) {
      const d = findD(D.drag.id);
      if (D.drag.moved && d) { if (D.drag.idx >= 0) fibSnap(d); d.updated = Date.now(); changed(); }
      else if (!D.drag.noUndo) popUndo();
      // a tap on a wave label of the picked count shows that wave's Fibonacci
      if (d && !D.drag.moved && TOOLS[d.type].ew && g) {
        const bx = (D.lbox[d.id] || []).find(b => x >= b.x - 3 && x <= b.x + b.w + 3 && y >= b.y - 3 && y <= b.y + b.h + 3);
        let wi = bx && bx.i != null ? bx.i : null;
        if (wi == null) {
          // 3.9: nearest wave line under the tap
          const Q = d.pts.map(pt => toXY(pt, g));
          let best = D.coarse ? 16 : 10;
          for (let k = 1; k < Q.length; k++) { const dd = segDist(x, y, Q[k - 1], Q[k]); if (dd < best) { best = dd; wi = k; } }
        }
        if (wi != null && wi >= 1) { D.efw = { id: d.id, i: wi }; D.efwAt = performance.now(); renderEwCard(); if (D.measOn && D.efInfo && D.efInfo.m) Meas.start(D.efInfo.m); }
      }
      D.drag = null;
      D.snap = null;
      D.ver++;
    } else if (D.tapEmpty && D.tool === 'cursor' && !D.creating) {
      const te = D.tapEmpty;
      if (Math.hypot(x - te.x, y - te.y) < 8 && Date.now() - te.at < 450 && D.sel) {
        D.sel = null;
        D.panel = null;
        renderProps();
        D.ver++;
      }
    }
    D.tapEmpty = null;
    releaseGesture(e);
  }
  function onCancel(e) {
    if (D.drag) {
      const d = findD(D.drag.id);
      if (D.drag.moved && d) changed(); else if (!D.drag.noUndo) popUndo();
      D.drag = null;
    }
    D.down = null;
    D.snap = null;
    D.tapEmpty = null;
    releaseGesture(e);
    D.ver++;
  }
  function dragTo(x, y, g) {
    const dr = D.drag;
    const d = findD(dr.id);
    if (!d) return;
    if (Math.abs(x - dr.sx) > 2 || Math.abs(y - dr.sy) > 2) dr.moved = true;
    if (!dr.moved) return;
    const rr = d.type === 'long' || d.type === 'short';
    const box = d.type === 'rect' || d.type === 'ellipse' || d.type === 'measure';
    if (dr.idx < 0 || (rr && dr.idx === 0)) {
      const l = (x - g.x0) / g.bs;
      const p = Pp(y);
      if (!isFinite(p) || !isFinite(dr.sp)) return;
      const dl = l - dr.sl, dp = p - dr.sp;
      d.pts = dr.start.map(s => ({ t: Math.round(tOf(s.l + dl)), p: roundP(s.p + dp) }));
      D.snap = null;
    } else if (rr) {
      const np = pointAt(x, y, g, true);
      const e = d.pts[0];
      const isLong = d.type === 'long';
      const tiny = Math.abs(e.p) * 1e-5 || 1e-8;
      if (dr.idx === 1) d.pts[1].p = isLong ? Math.max(np.p, e.p + tiny) : Math.min(np.p, e.p - tiny);
      else if (dr.idx === 2) d.pts[2].p = isLong ? Math.min(np.p, e.p - tiny) : Math.max(np.p, e.p + tiny);
      else if (dr.idx === 3) {
        const t2 = Math.max(np.t, e.t + tfSec());
        d.pts[1].t = t2;
        d.pts[2].t = t2;
      }
    } else if (box && dr.idx >= 2) {
      const np = pointAt(x, y, g, true);
      if (dr.idx === 2) { d.pts[1].t = np.t; d.pts[0].p = np.p; }
      else { d.pts[0].t = np.t; d.pts[1].p = np.p; }
    } else if (d.type === 'vline') {
      d.pts[0].t = pointAt(x, y, g, true).t;
    } else if (d.type === 'channel' && d.pts.length >= 3) {
      if (dr.idx === 2) {
        // the second line moves up / down only; its handle stays in the middle
        const A = toXY(d.pts[0], g), B = toXY(d.pts[1], g);
        const mx = (A.x + B.x) / 2;
        const p = Pp(y);
        if (isFinite(p)) d.pts[2] = { t: Math.round(tOf((mx - g.x0) / g.bs)), p: roundP(p) };
      } else {
        // moving an end keeps the channel the same width
        const dy = chDy(d.pts.map(pt => toXY(pt, g)));
        d.pts[dr.idx] = pointAt(x, y, g, true);
        chNormalize(d, g, dy);
      }
    } else {
      d.pts[dr.idx] = pointAt(x, y, g, true);
    }
    D.ver++;
  }

  // ---- creating drawings ----
  function newDrawing(type, pts) {
    const now = Date.now();
    const T = TOOLS[type];
    const deg = ewDegNow();
    const st = defStyle(type, deg);
    const d = { id: uid(), type, pts: pts.map(p => ({ t: Math.round(p.t), p: p.p })), color: st.color, width: st.width, dash: st.dash, hidden: false, locked: false, created: now, updated: now };
    if (T.ew) {
      d.deg = deg;
      d.ln = ST.ewLines || 'off';
      if (type === 'ew5') d.chan = true;
      if (ST.wtpl && ST.wtpl !== 'all') d.vis = { min: '1m', max: ST.wtpl };
    }
    if (T.fib) {
      d.lv = defLevels(T.fib);
      d.fo = { price: true, pct: false, ext: false, fill: true, rev: false };
      const pre = ST.fibPre && ST.fibPre[type];
      if (pre && FIB_PRESETS.some(p => p.id === pre && p.for === T.fib)) { d.lv = presetLevels(pre, d.lv); d.purpose = pre; }
    }
    if (type === 'text') { d.text = t('textDefault'); d.fs = 16; }
    if (type === 'path' || type === 'arrow') d.arrow = type === 'arrow';
    if (type === 'plabel') d.fx = 'glow';
    const tp = ST.tdef[type] ? findTpl(type, ST.tdef[type]) : null;
    if (tp) applyTpl(d, tp);
    return d;
  }
  function findEwPoint(x, y, g) {
    const tol = D.coarse ? 18 : 10;
    let best = null, bd = tol;
    dList().forEach(d => {
      if (!TOOLS[d.type].ew || !visibleD(d)) return;
      d.pts.forEach((pt, i) => {
        const q = toXY(pt, g);
        const dd = Math.hypot(q.x - x, q.y - y);
        if (dd < bd) { bd = dd; best = { d, i, t: pt.t, p: pt.p }; }
      });
    });
    return best;
  }
  function startCreate(tool, x, y, g) {
    const T = TOOLS[tool];
    if (!T) return;
    D.hoverPt = null;
    let P = pointAt(x, y, g, tool !== 'select');
    let link = T.ew ? findEwPoint(x, y, g) : null;
    if (T.ew && !link) {
      // the magnet put the point exactly on a turning point of an earlier count
      const q = toXY(P, g);
      link = findEwPoint(q.x, q.y, g);
    }
    if (link) { P = { t: link.t, p: link.p }; D.snap = null; }
    if (T.one) {
      pushUndo();
      const d = newDrawing(tool, [P]);
      if (tool === 'long' || tool === 'short') d.pts = rrPoints(tool, P, g);
      dList().push(d);
      D.sel = d.id;
      const pointTools = ['hline', 'hray', 'vline', 'cross'];
      D.drag = {
        id: d.id, idx: pointTools.indexOf(tool) >= 0 ? 0 : -1, sx: x, sy: y,
        sl: (x - g.x0) / g.bs, sp: Pp(y), start: d.pts.map(p => ({ l: lOf(p.t), p: p.p })), moved: false, noUndo: true
      };
      setTool('cursor');
      changed();
      if (tool === 'text') { D.panel = 'text'; renderProps(); setTimeout(() => { const i = $('#propPanel input[data-pp="text"]'); if (i) { i.focus(); i.select(); } }, 60); }
      Island.flash('check', t('islDone', { n: t(T.w) }), { ms: 1200 });
      return;
    }
    const n = T.n || Infinity;
    const obj = newDrawing(tool, [P, Object.assign({}, P)]);
    D.creating = { tool, n, committed: 1, obj };
    if (link) {
      // continue from an earlier count: same degree by default, a chip lets you go one degree up or down
      const labs = ewLabels(link.d.type, link.d.deg);
      D.creating.link = { label: link.i > 0 ? labs[link.i - 1] : '0', deg: link.d.deg };
      obj.deg = link.d.deg;
      obj.color = link.d.color;
      if (link.d.vis) obj.vis = Object.assign({}, link.d.vis); else delete obj.vis;
      obj.ln = link.d.ln || obj.ln;
      D.linkUntil = Date.now() + 5200;
      setTimeout(() => { updateHint(); D.ver++; }, 5300);
    }
    D.down = { x, y, moved: false, phase: 'start' };
    D.sel = null;
    renderProps();
    updateHint();
    Island.update();
    D.ver++;
  }
  function nextCreatePoint(x, y, g) {
    const cr = D.creating;
    cr.obj.pts[cr.obj.pts.length - 1] = pointAt(x, y, g, true);
    D.down = { x, y, moved: false, phase: 'next' };
    D.ver++;
  }
  function finishCreate() {
    const cr = D.creating;
    if (!cr) return;
    if (cr.tool === 'select') {
      const g = G();
      const a = cr.obj.pts.map(p => toXY(p, g));
      D.creating = null;
      D.down = null;
      setTool('cursor');
      if (g && a.length === 2) openArea({ x0: a[0].x, y0: a[0].y, x1: a[1].x, y1: a[1].y }, g);
      return;
    }
    const keep = (cr.tool === 'path' || (TOOLS[cr.tool].ew && cr.committed < cr.n)) ? cr.committed : cr.n;
    if (TOOLS[cr.tool].ew && keep < 3) { cancelCreate(); return; }
    const pts = cr.obj.pts.slice(0, keep);
    if (pts.length < 2) { cancelCreate(); return; }
    pushUndo();
    const d = cr.obj;
    d.pts = pts.map(p => ({ t: Math.round(p.t), p: p.p }));
    if (d.type === 'channel' && d.pts.length >= 3) { const g = G(); if (g) chNormalize(d, g, chDy(d.pts.map(pt => toXY(pt, g)))); }
    fibSnap(d);
    d.created = d.updated = Date.now();
    dList().push(d);
    D.creating = null;
    D.down = null;
    if (TOOLS[d.type].ew) D.lastEw = d.id;
    // keep drawing: the tool stays picked for the next one (right-click / two-finger tap / Esc stops)
    if (ST.keepDraw && d.type !== 'select') {
      D.sel = null;
      changed();
      updateHint();
      Island.flash('check', t('islDone', { n: t(TOOLS[d.type].w) }), { ms: 900 });
      return;
    }
    D.sel = d.id;
    setTool('cursor');
    changed();
    Island.flash('check', t('islDone', { n: t(TOOLS[d.type].w) }), { ms: 1200 });
  }
  function cancelCreate() {
    D.creating = null;
    D.down = null;
    D.snap = null;
    updateHint();
    Island.update();
    D.ver++;
  }
  // ---- templates (style presets) ----
  function findTpl(type, id) {
    return builtinTpl(type).find(x => x.id === id) || ((ST.myTpl[type] || []).find(x => x.id === id)) || null;
  }
  function applyTpl(d, tp) {
    if (tp.st) { // the owner's own template
      const st = tp.st;
      ['color', 'width', 'dash', 'fill', 'fa', 'text', 'tcol', 'fs', 'fx', 'deg', 'ln', 'purpose', 'ext'].forEach(k => { if (st[k] != null) d[k] = st[k]; });
      if (st.vis) d.vis = Object.assign({}, st.vis);
      if (st.lv) d.lv = st.lv.map(l => ({ v: l.v, on: l.on }));
      if (st.fo) d.fo = Object.assign({}, st.fo);
    } else {
      if (tp.c) d.color = tp.c;
      if (tp.f) d.fill = tp.f;
      if (tp.fa != null) d.fa = tp.fa;
      if (tp.tx != null) { if (tp.tx) d.text = tp.tx; else delete d.text; }
      if (tp.tc) d.tcol = tp.tc; else delete d.tcol;
      if (tp.ds != null) d.dash = tp.ds;
      if (tp.fs) d.fs = tp.fs;
      if (tp.fx) d.fx = tp.fx;
    }
    d.tpl = tp.id;
    return d;
  }
  function styleOf(d) {
    const st = {};
    ['color', 'width', 'dash', 'fill', 'fa', 'text', 'tcol', 'fs', 'fx', 'deg', 'ln', 'purpose', 'ext'].forEach(k => { if (d[k] != null) st[k] = d[k]; });
    if (d.vis) st.vis = Object.assign({}, d.vis);
    if (d.lv) st.lv = d.lv.map(l => ({ v: l.v, on: l.on }));
    if (d.fo) st.fo = Object.assign({}, d.fo);
    return st;
  }

  // ---- select an area: delete / hide / show only what is inside ----
  function areaHits(a, g) {
    const t0 = tOf((Math.min(a.x0, a.x1) - g.x0) / g.bs), t1 = tOf((Math.max(a.x0, a.x1) - g.x0) / g.bs);
    const p1 = Pp(Math.min(a.y0, a.y1)), p0 = Pp(Math.max(a.y0, a.y1));
    const lo = Math.min(p0, p1), hi = Math.max(p0, p1);
    const inT = tm => tm >= t0 && tm <= t1, inP = p => p >= lo && p <= hi;
    const vis = [], hid = [];
    dList().forEach(d => {
      let hit;
      if (d.type === 'hline') hit = inP(d.pts[0].p);
      else if (d.type === 'vline') hit = inT(d.pts[0].t);
      else hit = d.pts.some(pt => inT(pt.t) && inP(pt.p));
      if (!hit) return;
      (visibleD(d) ? vis : hid).push(d);
    });
    return { vis, hid, t0, t1, lo, hi };
  }
  function openArea(a, g) {
    D.area = a;
    D.areaHit = areaHits(a, g);
    D.sel = null;
    D.panel = null;
    renderProps();
    renderSelBar();
    D.ver++;
  }
  function closeArea() {
    D.area = null;
    D.areaHit = null;
    renderSelBar();
    D.ver++;
  }
  function areaAct(k) {
    const H = D.areaHit;
    if (!H) { closeArea(); return; }
    if (k === 'cancel') { closeArea(); return; }
    if (k === 'delvis' || k === 'delall') {
      const kill = (k === 'delall' ? H.vis.concat(H.hid) : H.vis).map(d => d.id);
      if (kill.length) {
        pushUndo();
        ST.drawings[ST.symbol] = dList().filter(d => kill.indexOf(d.id) < 0);
        changed();
        Island.flash('trash', t('islSelDel', { n: kill.length }), { ms: 1500 });
      }
    } else if (k === 'hide') {
      if (H.vis.length) { pushUndo(); H.vis.forEach(d => { d.hidden = true; }); changed(); Island.flash('eyeoff', t('islHidden'), { ms: 1200 }); }
    } else if (k === 'focus') {
      ST.focus = { sym: ST.symbol, ids: H.vis.map(d => d.id) };
      saveState(false);
      // zoom to the selected part so it is ready to share
      try {
        const l0 = lOf(H.t0), l1 = lOf(H.t1), pad = Math.max(2, (l1 - l0) * 0.08);
        chart.timeScale().setVisibleLogicalRange({ from: l0 - pad, to: l1 + pad });
        const pp = (H.hi - H.lo) * 0.08;
        psSet(mainS.priceScale(), H.lo - pp, H.hi + pp);
        ST.scale.auto = false;
        syncScaleBtns();
      } catch (e) { /* ignore */ }
      renderFocusChip();
      Island.flash('select', t('islFocus'), { ms: 2400 });
    }
    closeArea();
  }
  function endFocus() {
    ST.focus = null;
    saveState(false);
    renderFocusChip();
    goLatest();
    D.ver++;
  }

  function rrPoints(type, P, g) {
    const top = Pp(0), bot = Pp(g.h);
    let risk = Math.abs((isFinite(top) ? top : P.p * 1.02) - (isFinite(bot) ? bot : P.p * 0.98)) * 0.06;
    if (!isFinite(risk) || risk <= 0) risk = Math.abs(P.p) * 0.01;
    const end = Math.round(tOf(lOf(P.t) + Math.max(8, Math.round(150 / g.bs))));
    const tp = type === 'long' ? P.p + 2 * risk : P.p - 2 * risk;
    const sl = type === 'long' ? P.p - risk : P.p + risk;
    return [{ t: P.t, p: P.p }, { t: end, p: roundP(tp) }, { t: end, p: roundP(sl) }];
  }
  function deleteSelected() {
    if (!D.sel) { Island.flash('info', t('islPickFirst'), { ms: 1500 }); return; }
    deleteDrawing(D.sel);
  }
  function deleteDrawing(id) {
    const L = dList();
    const i = L.findIndex(d => d.id === id);
    if (i < 0) return;
    pushUndo();
    L.splice(i, 1);
    if (D.sel === id) { D.sel = null; D.panel = null; }
    changed();
    Island.flash('trash', t('islDeleted'), { ms: 1200 });
  }
  function cloneDrawing(id) {
    const d = findD(id);
    if (!d) return;
    pushUndo();
    const c = JSON.parse(JSON.stringify(d));
    c.id = uid();
    c.created = c.updated = Date.now();
    const sh = tfSec() * 5;
    c.pts = c.pts.map(p => ({ t: p.t + sh, p: p.p }));
    dList().push(c);
    D.sel = c.id;
    changed();
    Island.flash('copy', t('islCloned'), { ms: 1100 });
  }

  /* ===================================================================
     9. SCREENS
     =================================================================== */
  // ---------- Dynamic Island ----------
  const Island = {
    el: null, mode: 'compact', timer: 0, sticky: null, onTap: null, lastPx: null, swipe: null, swiped: 0, pxTimer: 0,
    init() {
      this.el = $('#island');
      const mk = $('[data-isl="mark"]', this.el);
      if (mk) mk.innerHTML = islMark('c');
      this.el.addEventListener('pointerdown', e => { this.swipe = { x: e.clientX, y: e.clientY }; });
      this.el.addEventListener('pointerup', e => {
        const s = this.swipe;
        this.swipe = null;
        if (!s || this.mode === 'full') return;
        const dx = e.clientX - s.x;
        if (Math.abs(dx) > 36 && Math.abs(e.clientY - s.y) < 30) { this.swiped = Date.now(); swipeSymbol(dx < 0 ? 1 : -1); }
      });
      this.el.addEventListener('click', e => {
        if (Date.now() - this.swiped < 450) return;
        const act = e.target.closest('[data-act]');
        if (act && this.mode === 'full') {
          e.stopPropagation();
          if (act.dataset.act === 'chart') { this.close(); setTab('chart'); }
          if (act.dataset.act === 'switch') { this.close(); openSearch(false); }
          if (act.dataset.act === 'tf') { this.close(); setTab('chart'); setTimeout(() => openTFMenu(), 120); }
          return;
        }
        if (this.mode === 'msg' && this.onTap) {
          const fn = this.onTap;
          this.onTap = null;
          this.sticky = null;
          fn();
          this.compact();
          return;
        }
        if (this.mode === 'full') this.close();
        else this.open();
      });
      this.el.addEventListener('keydown', e => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); this.el.click(); }
      });
      document.addEventListener('pointerdown', e => {
        if (this.mode === 'full' && !this.el.contains(e.target)) this.close();
      }, true);
    },
    // free space between the left group (market · timeframe) and the right group (ƒx · settings · search)
    space() {
      const l = $('#tbLeft'), r = $('#tbRight');
      const le = l ? l.getBoundingClientRect().right : 0;
      const rs = r ? r.getBoundingClientRect().left : window.innerWidth;
      if (ST.tab === 'chart' && le > 0) return { center: (le + rs) / 2, avail: Math.max(96, rs - le - 14) };
      const side = Math.max(l ? l.getBoundingClientRect().width : 0, r ? r.getBoundingClientRect().width : 0);
      return { center: window.innerWidth / 2, avail: Math.max(110, window.innerWidth - 2 * (side + 22)) };
    },
    avail() { return this.space().avail; },
    fit() {
      if (!this.el) return;
      if (this.mode === 'full') {
        this.el.style.left = '50%';
        this.el.style.width = Math.min(370, window.innerWidth - 24) + 'px';
        this.el.style.height = (IslandFx.di ? 268 : 232) + 'px';
        return;
      }
      if (this.mode === 'msg') { this.el.style.left = '50%'; return; }
      // iPhone Dynamic Island mode: only a fine diamond line around the real island
      if (IslandFx.di) {
        this.el.style.left = '50%';
        this.el.style.width = '126px';
        this.el.style.height = '37px';
        return;
      }
      const W = window.innerWidth;
      const l = $('#tbLeft'), r = $('#tbRight');
      const le = l ? l.getBoundingClientRect().right : 0;
      const rs = r ? r.getBoundingClientRect().left : W;
      // room around the true middle of the screen (like the real Dynamic Island) …
      const midRoom = Math.max(0, 2 * Math.min(W / 2 - le, rs - W / 2) - 16);
      const gapRoom = Math.max(96, rs - le - 14);
      const S = SYM[ST.symbol];
      const parts = {
        logo: 18,
        brand: textW('SPACEZ', '600 13px ' + MONO) + 4,
        sep: 1,
        sym: textW(S.id, '700 12.5px ' + FONT),
        px: textW($('[data-isl="px"]', this.el).textContent, '800 13.5px ' + FONT),
        chg: textW($('[data-isl="chg"]', this.el).textContent, '700 11.5px ' + FONT),
        dot: 7
      };
      const width = keys => keys.reduce((s, k) => s + parts[k], 0) + 7 * (keys.length - 1) + 30;
      const sets = ST.tab === 'chart'
        ? [['logo', 'brand', 'sep', 'sym', 'px', 'chg', 'dot'], ['logo', 'brand', 'sep', 'px', 'chg', 'dot'], ['logo', 'brand', 'sep', 'px', 'dot'], ['logo', 'px', 'chg', 'dot'], ['logo', 'px', 'dot'], ['px']]
        : [['logo', 'brand', 'sep', 'sym', 'px', 'chg', 'dot'], ['logo', 'sym', 'px', 'chg', 'dot'], ['logo', 'px', 'chg', 'dot'], ['logo', 'px', 'dot'], ['px']];
      // … use the middle when the island fits there with its price; otherwise sit in the free gap
      let keys = null, center = W / 2, avail = midRoom;
      for (const s of sets) { if (width(s) <= midRoom) { keys = s; break; } }
      if (!keys || keys.length < 3 && gapRoom > midRoom + 30) {
        avail = gapRoom;
        center = ST.tab === 'chart' && le > 0 ? (le + rs) / 2 : W / 2;
        keys = sets[sets.length - 1];
        for (const s of sets) { if (width(s) <= avail) { keys = s; break; } }
      }
      this.el.style.left = Math.round(center) + 'px';
      const has = k => keys.indexOf(k) >= 0;
      this.el.classList.toggle('nobrand', !has('brand'));
      this.el.classList.toggle('nosym', !has('sym'));
      this.el.classList.toggle('nochg', !has('chg'));
      this.el.classList.toggle('nologo', !has('logo'));
      this.el.classList.toggle('nodot', !has('dot'));
      this.el.style.width = Math.ceil(Math.min(width(keys), Math.max(avail, 92))) + 'px';
      this.el.style.height = '40px';
    },
    update() {
      if (!this.el) return;
      const S = SYM[ST.symbol];
      const q = Q[S.id] || {};
      const ch = qChange(S);
      const src = srcOf(S);
      const ring = S.ring || [S.col, '#2f7bff', '#8b5cf6'];
      const off = navigator.onLine === false;
      this.el.style.setProperty('--r1', off ? '#5f697c' : ring[0]);
      this.el.style.setProperty('--r2', off ? '#2b3140' : ring[1]);
      this.el.style.setProperty('--r3', off ? '#5f697c' : ring[2]);
      $('[data-isl="sym"]', this.el).textContent = S.id;
      const pxEl = $('[data-isl="px"]', this.el);
      const pxText = fmtPx(S, q.px);
      if (pxEl.textContent !== pxText) {
        pxEl.textContent = pxText;
        if (this.lastPx != null && isFinite(q.px) && q.px !== this.lastPx) {
          pxEl.classList.remove('flash-up', 'flash-dn');
          void pxEl.offsetWidth;
          pxEl.classList.add(q.px > this.lastPx ? 'flash-up' : 'flash-dn');
          clearTimeout(this.pxTimer);
          this.pxTimer = setTimeout(() => pxEl.classList.remove('flash-up', 'flash-dn'), 450);
        }
        this.lastPx = q.px;
      }
      const chEl = $('[data-isl="chg"]', this.el);
      chEl.textContent = isFinite(ch.pct) ? fmtPct(ch.pct) : '';
      chEl.className = 'isl-chg ' + (ch.pct < 0 ? 'dn' : 'up');
      this.el.classList.toggle('off', off);
      this.el.dataset.src = src;
      if (this.mode === 'full') this.fillFull();
      else if (this.mode === 'compact') this.fit();
    },
    fillFull() {
      const S = SYM[ST.symbol];
      const q = Q[S.id] || {};
      const ch = qChange(S);
      const src = srcOf(S);
      const full = $('[data-isl="full"]', this.el);
      const n = (ST.drawings[S.id] || []).length;
      const key = S.id + lang() + src;
      if (full.dataset.built !== key) {
        full.dataset.built = key;
        if (IslandFx.cv) { cancelAnimationFrame(IslandFx.raf); IslandFx.cv = null; }
        const g1 = src === 'eod' ? t('prevClose') : t('h24');
        const g2 = src === 'eod' ? t('dataDate') : t('l24');
        full.innerHTML =
          '<span class="if-top">' + islMark('f') + '<span class="if-name"><b>' + esc(S.id) + '</b><small>' + esc(tn(S.full)) + '</small></span><span class="if-src" data-f="src"></span></span>' +
          '<span class="if-px"><b data-f="px"></b><span data-f="chg"></span></span>' +
          '<span class="if-grid"><span>' + esc(g1) + '<b data-f="hi"></b></span><span>' + esc(g2) + '<b data-f="lo"></b></span><span>' + esc(t('tfL')) + '<b data-f="tf"></b></span><span>' + esc(t('drwL')) + '<b data-f="n"></b></span></span>' +
          '<canvas class="if-spark" data-f="spark"></canvas>' +
          '<span class="if-act"><button type="button" class="pri" data-act="chart">' + esc(t('openChart')) + '</button><button type="button" data-act="tf">' + esc(t('tfL')) + '</button><button type="button" data-act="switch">' + esc(t('switchMkt')) + '</button></span>' +
          '<span class="if-note">' + esc(t('islSwipe')) + '</span>';
      }
      $('[data-f="src"]', full).textContent = srcTag(src);
      $('[data-f="src"]', full).className = 'if-src ' + src;
      $('[data-f="px"]', full).textContent = fmtPx(S, q.px);
      const chEl = $('[data-f="chg"]', full);
      chEl.textContent = fmtChg(S, ch.abs) + ' (' + fmtPct(ch.pct) + ')';
      chEl.className = ch.abs < 0 ? 'dn' : 'up';
      if (src === 'eod') {
        $('[data-f="hi"]', full).textContent = fmtPx(S, q.ref);
        $('[data-f="lo"]', full).textContent = q.date ? fmtDate(q.date, false) : '—';
      } else {
        $('[data-f="hi"]', full).textContent = fmtPx(S, q.hi);
        $('[data-f="lo"]', full).textContent = fmtPx(S, q.lo);
      }
      $('[data-f="tf"]', full).textContent = ST.tf;
      $('[data-f="n"]', full).textContent = String(n);
      drawSpark($('[data-f="spark"]', full), sparkOf(S), q.ref, !(ch.abs < 0));
    },
    open() {
      clearTimeout(this.timer);
      this.mode = 'full';
      this.el.classList.remove('msg', 'tap');
      this.el.classList.add('full');
      $('[data-isl="full"]', this.el).dataset.built = '';
      this.fit();
      this.fillFull();
      setTimeout(() => { if (this.mode === 'full') { this.fillFull(); IslandFx.startArt(); } }, 420);
    },
    close() {
      this.mode = 'compact';
      this.el.classList.remove('full');
      if (this.sticky) this.showMsg(this.sticky.icon, this.sticky.text, this.sticky.onTap);
      else this.compact();
    },
    compact() {
      this.mode = 'compact';
      this.el.classList.remove('msg', 'full', 'tap');
      this.onTap = null;
      this.fit();
    },
    showMsg(icon, text, onTap) {
      this.mode = 'msg';
      this.el.classList.remove('full');
      this.el.classList.add('msg');
      this.el.classList.toggle('tap', !!onTap);
      this.onTap = onTap || null;
      $('[data-isl="msgIcon"]', this.el).innerHTML = icon ? svg(icon) : '';
      $('[data-isl="msgText"]', this.el).textContent = text;
      const w = textW(text, '700 13px ' + FONT) + (icon ? 24 : 0) + 34;
      this.el.style.left = '50%';
      this.el.style.width = Math.ceil(Math.min(Math.max(w, IslandFx.di ? 200 : 150), window.innerWidth - 24)) + 'px';
      this.el.style.height = IslandFx.di ? '76px' : '40px';
    },
    // a short message in the island (opts: ms, sticky, onTap) — icon is a line-icon name
    flash(icon, text, opts) {
      opts = opts || {};
      if (!this.el) return;
      if (opts.sticky) this.sticky = { icon, text, onTap: opts.onTap };
      if (this.mode === 'full' && !opts.sticky) return;
      clearTimeout(this.timer);
      this.showMsg(icon, text, opts.onTap);
      if (opts.sticky) return;
      this.timer = setTimeout(() => {
        if (this.mode !== 'msg') return;
        if (this.sticky) this.showMsg(this.sticky.icon, this.sticky.text, this.sticky.onTap);
        else this.compact();
      }, opts.ms || 2200);
    }
  };
  // the SPACEZ mark in the island: a small planet with an orbiting moon, in the market's colours
  function islMark(k) {
    const id = 'ism' + k;
    return '<span class="isl-mark" aria-hidden="true"><svg viewBox="0 0 24 24">' +
      '<defs><radialGradient id="' + id + 'c" cx="35%" cy="32%" r="75%"><stop offset="0" stop-color="#fff"/><stop offset=".35" style="stop-color:var(--r2)"/><stop offset="1" style="stop-color:var(--r3)"/></radialGradient>' +
      '<linearGradient id="' + id + 'o" x1="0" x2="1"><stop offset="0" style="stop-color:var(--r1)" stop-opacity=".15"/><stop offset=".5" style="stop-color:var(--r1)"/><stop offset="1" style="stop-color:var(--r2)" stop-opacity=".2"/></linearGradient></defs>' +
      '<g transform="rotate(-24 12 12)"><ellipse cx="12" cy="12" rx="10.2" ry="3.6" fill="none" stroke="url(#' + id + 'o)" stroke-width="1.1"/></g>' +
      '<circle cx="12" cy="12" r="5" fill="url(#' + id + 'c)"/>' +
      '<g transform="rotate(-24 12 12)"><g transform="translate(12 12) scale(1 .353)"><g><circle cx="10.2" cy="0" r="1.5" fill="#fff"/>' +
      '<animateTransform attributeName="transform" type="rotate" from="0" to="360" dur="4.2s" repeatCount="indefinite"/></g></g></g>' +
      '</svg></span>';
  }
  function swipeSymbol(dir) {
    const list = ST.watch.indexOf(ST.symbol) >= 0 && ST.watch.length > 1 ? ST.watch : SYMBOLS.map(S => S.id);
    const i = list.indexOf(ST.symbol);
    const id = list[(i + dir + list.length) % list.length];
    openSymbol(id, null, ST.tab !== 'chart');
    Island.flash('layers', id + ' · ' + tn(SYM[id].nm), { ms: 1300 });
  }

  // ---------- toast ----------
  const Toast = {
    timer: 0,
    show(text) {
      const el = $('#toast');
      clearTimeout(this.timer);
      el.textContent = text;
      el.hidden = false;
      el.classList.add('hide');
      requestAnimationFrame(() => el.classList.remove('hide'));
    },
    hide() {
      const el = $('#toast');
      el.classList.add('hide');
      clearTimeout(this.timer);
      this.timer = setTimeout(() => { el.hidden = true; }, 320);
    }
  };

  // ---------- tabs (bottom bar) ----------
  function setTab(tab) {
    if (['home', 'watch', 'chart', 'menu'].indexOf(tab) < 0) tab = 'home';
    ST.tab = tab;
    $('#app').dataset.tab = tab;
    try { localStorage.setItem(LS_KEY, JSON.stringify(ST)); } catch (e) { /* ignore */ }
    closeTFMenu();
    closeMini();
    closeToolPanel();
    if (tab === 'home') { renderHomeFeed(); renderQuotes(true); }
    if (tab === 'watch') { renderWatch(); renderQuotes(true); }
    $('#favBar').hidden = tab !== 'chart';
    placeFavBar();
    if (tab === 'chart') {
      renderTopbar();
      renderCtabs();
      renderTools();
      ensureLib().then(() => {
        createChart();
        const key = ST.symbol + '|' + ST.tf;
        if (key !== loadedKey) loadChart({ keepView: false });
        else { sizeOverlay(); D.ver++; }
        renderTools();
        renderFocusChip();
        Layout.apply();
        BgFx.start();
        Clock.tick();
        renderAwCard();
      }).catch(() => {
        Toast.show(t('libFail'));
      });
    } else if (D.creating) cancelCreate();
    if (tab !== 'chart') { Clock.tick(); renderAwCard(); renderEwCard(); }
    setTimeout(() => Island.fit(), 30);
  }
  function openSymbol(id, tool, stay) {
    if (!SYM[id]) return;
    if (needsWorker(SYM[id])) { Island.flash('info', t('needWorker', { s: id }), { ms: 3200 }); return; }
    const changedSym = ST.symbol !== id;
    if (D.creating) cancelCreate();
    if (D.newTab) {
      D.newTab = false;
      ST.ctabs.push({ s: id, tf: ST.tf });
      ST.cti = ST.ctabs.length - 1;
    } else {
      ST.ctabs[ST.cti] = { s: id, tf: ST.tf };
    }
    ST.symbol = id;
    D.sel = null;
    D.panel = null;
    saveState(false);
    closeSheets();
    Island.update();
    renderCtabs();
    renderTopbar();
    if (changedSym) loadedKey = '';
    renderFocusChip();
    if (D.area) closeArea();
    if (!stay) setTab('chart');
    else if (ST.tab === 'chart' && chart) loadChart({ keepView: false });
    if (tool) setTimeout(() => setTool(tool), 60);
  }
  function setTF(id) {
    if (!TF[id] || id === ST.tf) { closeTFMenu(); return; }
    if (D.creating) cancelCreate();
    ST.tf = id;
    if (ST.ctabs[ST.cti]) ST.ctabs[ST.cti].tf = id;
    saveState(false);
    closeTFMenu();
    renderTopbar();
    renderCtabs();
    loadChart({ keepView: false });
    Layout.apply();
  }

  // ---------- chart tabs (several markets open at once) ----------
  function renderCtabs() {
    const el = $('#ctabs');
    if (!el) return;
    el.innerHTML = ST.ctabs.map((c, i) => {
      const S = SYM[c.s];
      return '<button type="button" class="ct' + (i === ST.cti ? ' on' : '') + '" data-ct="' + i + '">' +
        '<span class="ct-dot" style="background:' + S.col + '"></span><b>' + esc(S.id) + '</b><small>' + esc(c.tf) + '</small>' +
        '<span class="ct-px" data-ctpx="' + S.id + '"></span>' +
        (ST.ctabs.length > 1 ? '<span class="ct-x" role="button" aria-label="close" data-ctx="' + i + '">' + svg('close') + '</span>' : '') +
      '</button>';
    }).join('') + '<button type="button" class="ct-add" data-ctadd aria-label="' + esc(t('newTab')) + '">' + svg('plus') + '</button>' +
      '<button type="button" class="ct-add ct-lay" data-ctlay aria-label="' + esc(t('layH')) + '" title="' + esc(t('layH')) + '">' + svg('lay' + ST.lay) + '</button>' + dsPillHTML();
    renderCtabsPx();
  }
  function renderCtabsPx() {
    $$('#ctabs [data-ctpx]').forEach(el => {
      const S = SYM[el.dataset.ctpx];
      const q = Q[S.id] || {};
      const ch = qChange(S);
      el.textContent = isFinite(q.px) ? fmtPx(S, q.px) : '';
      el.className = 'ct-px ' + (ch.abs < 0 ? 'dn' : 'up');
    });
  }
  function switchCtab(i) {
    if (i === ST.cti || !ST.ctabs[i]) return;
    if (D.creating) cancelCreate();
    ST.cti = i;
    ST.symbol = ST.ctabs[i].s;
    ST.tf = ST.ctabs[i].tf;
    D.sel = null;
    D.panel = null;
    saveState(false);
    renderCtabs();
    renderTopbar();
    renderProps();
    renderFocusChip();
    Island.update();
    loadChart({ keepView: false });
    Layout.apply();
  }
  function closeCtab(i) {
    if (ST.ctabs.length < 2) return;
    ST.ctabs.splice(i, 1);
    if (ST.cti >= ST.ctabs.length) ST.cti = ST.ctabs.length - 1;
    else if (i < ST.cti) ST.cti--;
    const c = ST.ctabs[ST.cti];
    const changedTab = c.s !== ST.symbol || c.tf !== ST.tf;
    ST.symbol = c.s;
    ST.tf = c.tf;
    saveState(false);
    renderCtabs();
    renderTopbar();
    Island.update();
    if (changedTab) loadChart({ keepView: false });
    Layout.apply();
  }

  // ---------- top bar (market · timeframe · ƒx · settings · search around the island) ----------
  function renderTopbar() {
    const S = SYM[ST.symbol];
    const ic = $('#symIc');
    if (ic) { ic.textContent = S.ic; ic.style.background = S.col; ic.style.color = icText(S.col); }
    const nm = $('#symName');
    if (nm) nm.textContent = S.id;
    const tfn = $('#tfName');
    if (tfn) tfn.textContent = ST.tf;
    const src = $('#symSrc');
    if (src) { const k = feed.kind || srcOf(S); src.textContent = srcTag(k === 'api' ? 'live' : k); src.className = 'tb-src ' + (k === 'api' ? 'live' : k); }
    const av = $('#avatarIn');
    if (av) {
      const nm = (ST.profile.name || '').trim();
      av.innerHTML = nm ? esc(Array.from(nm)[0].toUpperCase()) : svg('user');
      av.classList.toggle('ini', !!nm);
    }
    updateTreeBadge();
  }
  // ---------- profile (local for now; accounts come later) ----------
  function openProfile() {
    openSheet('sheetProfile');
    renderProfile();
  }
  function renderProfile() {
    const nm = ST.profile.name || '';
    const nD = Object.keys(ST.drawings).reduce((a, k) => a + ST.drawings[k].length, 0);
    const nM = Object.keys(ST.drawings).filter(k => ST.drawings[k].length).length;
    let h = '<div class="pf-card"><span class="pf-av">' + (nm ? esc(Array.from(nm)[0].toUpperCase()) : svg('user')) + '</span><span class="pf-who"><b>' + esc(nm || t('pfGuest')) + '</b><small>' + esc(t('pfStats', { d: nD, m: nM })) + '</small></span></div>';
    h += '<div class="set-sec"><div class="set-h">' + esc(t('pfName')) + '</div><div class="pp-text"><input type="text" maxlength="40" data-pfname value="' + esc(nm) + '" placeholder="' + esc(t('pfNamePh')) + '"></div></div>';
    h += '<div class="set-sec"><div class="set-row"><span>' + esc(t('pfLang')) + '</span><span class="seg2"><button type="button" data-lang="th" class="' + (lang() === 'th' ? 'on' : '') + '">ไทย</button><button type="button" data-lang="en" class="' + (lang() === 'en' ? 'on' : '') + '">EN</button></span></div>' +
      '<div class="chips2"><button type="button" class="chip2" data-pfgo="look">' + svg('palette') + esc(t('pfLook')) + '</button><button type="button" class="chip2" data-pfgo="export">' + svg('share') + esc(t('mExport')) + '</button><button type="button" class="chip2" data-pfgo="import">' + svg('layers') + esc(t('mImport')) + '</button></div></div>';
    h += '<div class="pp-note">' + esc(t('pfNote')) + '</div>';
    $('#profileBody').innerHTML = h;
  }
  // ---------- "select area" actions + "show only this" chip ----------
  function renderSelBar() {
    const el = $('#selBar');
    if (!el) return;
    const H = D.areaHit;
    if (!D.area || !H) { el.hidden = true; return; }
    const nv = H.vis.length, nh = H.hid.length;
    let h = '<span class="sb-t"><b>' + esc(t('selN', { n: nv })) + '</b>' + (nh ? '<small>' + esc(t('selHid', { n: nh })) + '</small>' : '') + '</span>';
    if (!nv && !nh) h = '<span class="sb-t"><b>' + esc(t('selEmpty')) + '</b></span>';
    if (nv) h += '<button type="button" data-sa="delvis" class="danger">' + svg('trash') + esc(t('selDelVis', { n: nv })) + '</button>';
    if (nh) h += '<button type="button" data-sa="delall" class="danger">' + svg('trash') + esc(t('selDelAll', { n: nv + nh })) + '</button>';
    if (nv) h += '<button type="button" data-sa="hide">' + svg('eyeoff') + esc(t('selHide')) + '</button><button type="button" data-sa="focus" class="pri">' + svg('select') + esc(t('selFocus')) + '</button>';
    h += '<button type="button" data-sa="cancel">' + esc(t('selCancel')) + '</button>';
    el.innerHTML = h;
    el.hidden = false;
  }
  function renderFocusChip() {
    const el = $('#focusChip');
    if (!el) return;
    const on = !!(ST.focus && ST.focus.sym === ST.symbol);
    el.hidden = !on;
    if (on) el.innerHTML = svg('eye') + '<span>' + esc(t('focusOn')) + '</span><b>' + esc(t('restoreAll')) + '</b>';
  }
  function tfAllowed(S, id) {
    if (S.src !== 'eod' || CFG.PRICE_WORKER) return true;
    return TF[id].s >= 86400;
  }
  function openTFMenu() {
    const m = $('#tfMenu');
    if (!m.hidden) { closeTFMenu(); return; }
    const S = SYM[ST.symbol];
    let h = '<div class="tfm-h">' + esc(t('tfL')) + '</div><div class="tfm-grid">' + TFS.map(x => {
      const ok = tfAllowed(S, x.id);
      return '<button type="button" data-tfm="' + x.id + '" class="' + (x.id === ST.tf ? 'on' : '') + (ok ? '' : ' off') + '"' + (ok ? '' : ' disabled') + '>' + x.id + '</button>';
    }).join('') + '</div>';
    if (S.src === 'eod' && !CFG.PRICE_WORKER) h += '<div class="tfm-note">' + esc(t('tfEodNote')) + '</div>';
    m.innerHTML = h;
    const b = $('#btnTF').getBoundingClientRect();
    m.style.left = Math.max(8, Math.min(b.left, window.innerWidth - 260)) + 'px';
    m.style.top = (b.bottom + 8) + 'px';
    m.hidden = false;
  }
  function closeTFMenu() { const m = $('#tfMenu'); if (m) m.hidden = true; }

  // ---------- mini popover menu ----------
  let miniPick = null;
  function openMini(anchor, html, onPick, cls) {
    const m = $('#miniMenu');
    m.className = 'minimenu' + (cls ? ' ' + cls : '');
    m.innerHTML = html;
    m.hidden = false;
    miniPick = onPick;
    const b = anchor.getBoundingClientRect();
    const mw = m.offsetWidth, mh = m.offsetHeight;
    let left = b.left + b.width / 2 - mw / 2;
    left = Math.max(8, Math.min(left, window.innerWidth - mw - 8));
    let top = b.top - mh - 8;
    if (top < 8) top = b.bottom + 8;
    m.style.left = left + 'px';
    m.style.top = top + 'px';
  }
  function closeMini() { const m = $('#miniMenu'); if (m) m.hidden = true; miniPick = null; }

  // ---------- home ----------
  function renderChips() {
    $('#homeChips').innerHTML = CATS.map(c => '<button type="button" class="chip' + (ST.homeCat === c.k ? ' on' : '') + '" data-cat="' + c.k + '">' + esc(t(c.w)) + '</button>').join('');
  }
  function symIcon(S) {
    return '<span class="mc-ic" style="background:' + S.col + ';color:' + icText(S.col) + '">' + esc(S.ic) + '</span>';
  }
  function renderHomeCards() {
    let list;
    if (ST.homeCat === 'stock') {
      if (!STK.loaded) stkLoad().then(() => { if (ST.homeCat === 'stock') renderHomeCards(); }).catch(() => {});
      const w = ST.watch.filter(id => SYM[id] && SYM[id].src === 'stk').map(id => SYM[id]);
      list = w.concat(STK.list.filter(S => w.indexOf(S) < 0).slice(0, 16 - Math.min(8, w.length)));
    } else list = SYMBOLS.filter(S => !needsWorker(S) && (ST.homeCat === 'all' ? !S.more : S.cat === ST.homeCat));
    $('#homeCards').innerHTML = list.map(S =>
      '<button class="mcard" type="button" data-sym="' + S.id + '">' +
        '<span class="mc-h">' + symIcon(S) + '<span class="mc-n">' + esc(tn(S.nm)) + '</span><span class="mc-tag" data-q="tag"></span></span>' +
        '<span class="mc-px" data-q="px" data-ccy="1">—</span>' +
        '<span class="mc-chg" data-q="chg"></span>' +
        '<canvas class="mc-spark" data-q="spark"></canvas>' +
      '</button>').join('');
    $$('#homeCards [data-sym]').forEach(updateQuoteEl);
  }
  function renderHomeFeed() {
    const el = $('#homeFeed');
    if (!el) return;
    const rows = Object.keys(ST.drawings)
      .filter(id => SYM[id] && ST.drawings[id].length)
      .map(id => ({ id, list: ST.drawings[id], last: Math.max.apply(null, ST.drawings[id].map(d => d.updated || 0)) }))
      .sort((a, b) => b.last - a.last);
    if (!rows.length) {
      el.innerHTML = '<div class="feed-empty">' + esc(t('savedEmpty')) + '</div>';
      return;
    }
    el.innerHTML = rows.map(r => {
      const S = SYM[r.id];
      const counts = {};
      r.list.forEach(d => { counts[d.type] = (counts[d.type] || 0) + 1; });
      const what = Object.keys(counts).map(k => t(TOOLS[k].w) + ' ' + counts[k]).join(' · ');
      return '<button class="feed-item" type="button" data-sym="' + r.id + '">' +
        '<span class="feed-meta"><i style="background:' + S.col + ';color:' + icText(S.col) + '">' + esc(S.ic) + '</i>' + esc(S.id) + ' · ' + esc(t('savedItem', { n: r.list.length, d: fmtAgo(r.last) })) + '</span>' +
        '<span class="feed-t">' + esc(tn(S.nm)) + '</span>' +
        '<span class="feed-d">' + esc(what) + '</span>' +
      '</button>';
    }).join('');
  }
  const TIP_ICON = ['fx', 'magnet', 'lock', 'bell', 'wave', 'layers', 'upd'];
  function renderTips() {
    $('#homeTips').innerHTML = t('tips').map((tp, i) =>
      '<div class="feed-item"><span class="feed-meta"><i class="tip-ic">' + (TIP_ICON[i] === 'fx' ? '<b>ƒx</b>' : svg(TIP_ICON[i] || 'info')) + '</i>SPACEZ</span><span class="feed-t">' + esc(tp) + '</span></div>'
    ).join('');
    $('#homeNote').textContent = t('homeNote', { v: APP_VERSION });
  }

  // ---------- watchlist ----------
  function renderWatch() {
    const el = $('#watchList');
    const list = ST.watch.filter(id => SYM[id]);
    if (!list.length) {
      el.innerHTML = '<div class="wl-empty">' + esc(t('watchEmpty')) + '</div>';
      return;
    }
    el.innerHTML = list.map(id => {
      const S = SYM[id];
      return '<button class="wl-row" type="button" data-sym="' + id + '">' + symIcon(S) +
        '<span class="wl-n"><b>' + esc(S.id) + '</b><small data-q="sub">' + esc(tn(S.nm)) + '</small></span>' +
        '<canvas data-q="spark"></canvas>' +
        '<span class="wl-r"><b data-q="px">—</b><span data-q="badge" class="up">—</span></span>' +
      '</button>';
    }).join('');
    $$('#watchList [data-sym]').forEach(updateQuoteEl);
  }

  // ---------- sheets ----------
  function openSheet(id) {
    closeSheets(true);
    $('#scrim').hidden = false;
    $('#' + id).hidden = false;
  }
  function closeSheets(keepScrim) {
    ['sheetSearch', 'sheetInd', 'sheetSet', 'sheetShare', 'sheetProfile'].forEach(id => { $('#' + id).hidden = true; });
    if (!keepScrim) { $('#scrim').hidden = true; D.newTab = false; }
    D.treeOpen = null;
  }
  function openSearch(newTab, left) {
    D.newTab = !!newTab;
    openSheet('sheetSearch');
    // opened from the market name (top left) or a new chart tab: the list appears on the left, next to the pointer
    $('#sheetSearch').classList.toggle('left', !!left);
    if (!STK.loaded) stkLoad().then(() => { if (!$('#sheetSearch').hidden) renderSearch(); }).catch(() => {});
    $('#searchH').textContent = t(newTab ? 'newTab' : 'searchH');
    const inp = $('#searchInput');
    inp.value = '';
    renderSearch();
    if (!isPhone()) setTimeout(() => { try { inp.focus(); } catch (e) { /* ignore */ } }, 60);
  }
  function renderSearch() {
    const q = $('#searchInput').value.trim().toLowerCase();
    const match = S => !q || [S.id, S.nm.en, S.nm.th, S.full.en, S.full.th, S.cat, S.yh || '', S.sector || ''].join(' ').toLowerCase().indexOf(q) >= 0 ||
      ((q === 'ทอง' || q === 'gold' || q === 'xau') && S.id === 'XAUUSD') || ((q === 'น้ำมัน' || q === 'oil') && S.id === 'USOIL') || ((q === 'เงิน' || q === 'silver') && S.id === 'XAGUSD');
    const row = S => {
      const src = srcOf(S);
      const on = ST.watch.indexOf(S.id) >= 0;
      const need = needsWorker(S);
      return '<div class="s-row' + (need ? ' need' : '') + '" role="button" tabindex="0" data-sym="' + S.id + '">' + symIcon(S) +
        '<span class="s-n"><b>' + esc(S.id) + '</b><small>' + esc(tn(S.full)) + '</small>' + (ST.pvShow ? '<em class="s-pv">' + esc(pvOf(S)) + '</em>' : '') + '</span>' +
        '<span class="s-tag ' + src + '">' + srcTag(src) + '</span>' +
        (need ? '' : '<button type="button" class="s-star' + (on ? ' on' : '') + '" data-star="' + S.id + '" aria-label="watch">' + svg(on ? 'staron' : 'star') + '</button>') +
      '</div>';
    };
    let h = '<button type="button" class="s-pvbtn' + (ST.pvShow ? ' on' : '') + '" data-pvtog><i></i>' + esc(t('pvBtn')) + '</button>' +
      (ST.pvShow ? '<div class="s-pvnote">' + esc(t('pvNote')) + '</div>' : '');
    ['metal', 'crypto', 'index', 'fx'].forEach(gk => {
      const list = SYMBOLS.filter(S => S.cat === gk && !needsWorker(S) && match(S));
      if (!list.length) return;
      h += '<div class="s-group">' + esc(t(GROUP_WORD[gk])) + '</div>' + list.map(row).join('');
    });
    // stocks from the SPACEZ TERMINAL data (top names first; typing searches all of them)
    ['us', 'th'].forEach(gk => {
      const all = STK.list.filter(S => S.cat === gk);
      if (!all.length) return;
      const hit = all.filter(match);
      const list = q ? hit.slice(0, 60) : hit.slice(0, 14);
      if (!list.length) return;
      h += '<div class="s-group">' + esc(t(GROUP_WORD[gk])) + '</div>' + list.map(row).join('');
      if (!q && hit.length > list.length) h += '<div class="s-more">' + esc(t('stkMore', { n: hit.length - list.length })) + '</div>';
    });
    if (!STK.loaded) h += '<div class="s-more">' + esc(t('stkLoading')) + '</div>';
    const need = SYMBOLS.filter(S => needsWorker(S) && match(S));
    if (need.length) h += '<div class="s-group need">' + esc(t('grpWorker')) + '</div>' + need.map(row).join('');
    $('#searchList').innerHTML = h || '<div class="tree-empty">' + esc(t('searchNone')) + '</div>';
  }
  function toggleWatch(id) {
    const i = ST.watch.indexOf(id);
    if (i >= 0) ST.watch.splice(i, 1);
    else ST.watch.push(id);
    saveState(false);
    renderSearch();
    renderWatch();
  }

  // ---------- indicators sheet ----------
  function renderInd() {
    const q = ($('#indSearch') ? $('#indSearch').value : '').trim().toLowerCase();
    let h = '';
    IND_GROUPS.forEach(gr => {
      const list = IND_DEF.filter(def => def.grp === gr.k && (!q || (t(def.w) + ' ' + t(def.d) + ' ' + def.k).toLowerCase().indexOf(q) >= 0));
      if (!list.length) return;
      h += '<div class="s-group">' + esc(t(gr.w)) + '</div>';
      h += list.map(def => {
        const st = ST.ind[def.k];
        const hasHist = def.outs.some(o => o.t === 'hist');
        const sw = hasHist ? (st.cu || '#22ab94') : indColor(def.k, 0);
        const inputs = def.params.map(p =>
          '<input type="number" inputmode="decimal" data-ik="' + def.k + '" data-ip="' + p.k + '" value="' + st[p.k] + '" min="' + p.min + '" max="' + p.max + '" step="' + p.step + '" aria-label="' + p.k + '">'
        ).join('');
        // version 3.1: colour dots — up / down for bar-style outputs, one per line otherwise
        const dot = (attr, c, title) => '<label class="ind-c" title="' + esc(title) + '"><input type="color" ' + attr + ' value="' + (isHex(c) ? c : '#9aa4b5') + '"><i style="background:' + c + '"></i></label>';
        let cols = '';
        if (hasHist) cols += dot('data-icu="' + def.k + '"', st.cu || '#22ab94', t('indUp')) + dot('data-icd="' + def.k + '"', st.cd || '#f23645', t('indDn'));
        def.outs.forEach((o, j) => { if (o.t !== 'hist') { const c = indColor(def.k, j); cols += dot('data-icl="' + def.k + ':' + j + '"', c.indexOf('rgba') === 0 ? '#9aa4b5' : c, t('indCol') + ' ' + (j + 1)); } });
        if (st.c || st.cu || st.cd) cols += '<button type="button" class="ind-cr" data-icr="' + def.k + '" title="' + esc(t('indColReset')) + '">' + svg('undo') + '</button>';
        return '<div class="ind-row"><span class="sw" style="background:' + sw + '"></span>' +
          '<span class="nm"><b>' + esc(t(def.w)) + '</b><small>' + esc(t(def.d)) + '</small>' + (cols ? '<span class="ind-cols">' + cols + '</span>' : '') + '</span><span class="ind-in">' + inputs + '</span>' +
          '<button type="button" class="tg' + (st.on ? ' on' : '') + '" data-tg="' + def.k + '" aria-label="' + esc(t(def.w)) + '"></button></div>';
      }).join('');
    });
    $('#indList').innerHTML = h || '<div class="tree-empty">' + esc(t('searchNone')) + '</div>';
  }
  let indTimer = 0;
  function setIndParam(k, p, v) {
    const pd = IND[k] && IND[k].params.find(x => x.k === p);
    if (!pd) return;
    v = +v;
    if (!isFinite(v)) return;
    ST.ind[k][p] = clamp(v, pd.min, pd.max);
    saveState(false);
    clearTimeout(indTimer);
    indTimer = setTimeout(() => {
      if (chart && ST.ind[k].on) { pushIndicatorData(); renderLegend(); D.ver++; }
    }, 250);
  }

  // ---------- settings sheet: chart look + object tree ----------
  let setTabNow = 'look';
  function openSettings(tab) {
    setTabNow = tab || setTabNow || 'look';
    openSheet('sheetSet');
    renderSettings();
  }
  function renderSettings() {
    $$('#sheetSet [data-stab]').forEach(b => b.classList.toggle('on', b.dataset.stab === setTabNow));
    if (setTabNow === 'tree') { renderTree(); return; }
    if (setTabNow === 'layout') { $('#setBody').innerHTML = Layout.html(); return; }
    const L = ST.look;
    const chip = (attr, val, on, label) => '<button type="button" class="chip2' + (on ? ' on' : '') + '" ' + attr + '="' + val + '">' + label + '</button>';
    const tg = (key, on, label) => '<div class="set-row"><span>' + esc(label) + '</span><button type="button" class="tg' + (on ? ' on' : '') + '" data-tgl="' + key + '" aria-label="' + esc(label) + '"></button></div>';
    let h = '';
    // chart types as little pictures
    h += '<div class="set-sec"><div class="set-h">' + esc(t('setType')) + '</div><div class="ct-grid">' + CTYPES.map(c =>
      '<button type="button" class="ct-tile' + (ST.ctype === c.k ? ' on' : '') + '" data-ctype="' + c.k + '"><svg viewBox="0 0 24 24" aria-hidden="true">' + CT_ICON[c.k] + '</svg><span>' + esc(t(c.w)) + '</span></button>').join('') + '</div></div>';
    h += '<div class="set-sec"><div class="set-h">' + esc(t('setTheme')) + '</div><div class="chips2">' + Object.keys(LOOKS).map(k =>
      '<button type="button" class="chip2 lk' + (ST.lookId === k ? ' on' : '') + '" data-look="' + k + '"><i style="background:' + (LOOKS[k].bgMode === 'gradient' ? 'linear-gradient(' + LOOKS[k].bg1 + ',' + LOOKS[k].bg2 + ')' : LOOKS[k].bg1) + '"></i>' + esc(t(LOOK_WORD[k])) + '</button>').join('') + '</div></div>';
    h += '<div class="set-sec"><div class="set-h">' + esc(t('setBg')) + '</div><div class="chips2">' + chip('data-bgm', 'solid', L.bgMode === 'solid', esc(t('bgSolid'))) + chip('data-bgm', 'gradient', L.bgMode === 'gradient', esc(t('bgGrad'))) + '</div>' +
      '<div class="set-colors"><label><input type="color" data-lc="bg1" value="' + L.bg1 + '"><span>' + esc(t(L.bgMode === 'gradient' ? 'bgTop' : 'bgColor')) + '</span></label>' +
      (L.bgMode === 'gradient' ? '<label><input type="color" data-lc="bg2" value="' + L.bg2 + '"><span>' + esc(t('bgBottom')) + '</span></label>' : '') +
      '<label><input type="color" data-lc="text" value="' + L.text + '"><span>' + esc(t('textColor')) + '</span></label></div>' +
      tg('wm', L.wm, t('wmark2')) + '</div>';
    h += '<div class="set-sec"><div class="set-h">' + esc(t('setBgArt')) + '</div><div class="art-grid">' + BG_ART.filter(b => !b.hide).map(b =>
      '<button type="button" class="art-tile art-' + b.k + (ST.bgArt === b.k ? ' on' : '') + '" data-art="' + b.k + '"><i></i><span>' + esc(t(b.w)) + '</span></button>').join('') + '</div><div class="pp-note">' + esc(t('bgArtNote')) + '</div></div>';
    h += '<div class="set-sec"><div class="set-h">' + esc(t('setGrid')) + '</div>' + tg('gridV', L.gridV, t('gridV')) + tg('gridH', L.gridH, t('gridH')) +
      '<div class="set-row"><span>' + esc(t('gridA')) + '</span><input type="range" min="0" max="0.3" step="0.01" value="' + L.gridA + '" data-lr="gridA"></div></div>';
    h += '<div class="set-sec"><div class="set-h">' + esc(t('setCandles')) + '</div><div class="set-colors"><label><input type="color" data-lc="up" value="' + L.up + '"><span>' + esc(t('upColor')) + '</span></label><label><input type="color" data-lc="dn" value="' + L.dn + '"><span>' + esc(t('dnColor')) + '</span></label></div></div>';
    h += '<div class="set-sec"><div class="set-h">' + esc(t('setLegend')) + '</div>' +
      ['sym', 'ohlc', 'chg', 'vol', 'ind', 'src'].map(k => tg('leg:' + k, ST.leg[k], t('leg' + k[0].toUpperCase() + k.slice(1)))).join('') + '</div>';
    h += '<div class="set-sec"><div class="set-h">' + esc(t('setScale')) + '</div><div class="chips2">' +
      chip('data-sm', '0', ST.scale.mode === 0, esc(t('scNormal'))) + chip('data-sm', '1', ST.scale.mode === 1, 'Log') + chip('data-sm', '2', ST.scale.mode === 2, '%') + '</div>' +
      tg('auto', ST.scale.auto, t('scAuto')) + tg('countdown', ST.countdown, t('cdOn')) + '</div>';
    h += '<div class="set-sec"><div class="set-h">' + esc(t('clkH')) + '</div><div class="chips2">' +
      ['off', 'time', 'both'].map(k => chip('data-clk', k, ST.clock === k, esc(t(k === 'off' ? 'clkOff' : k === 'time' ? 'clkTime' : 'clkBoth')))).join('') + '</div>' +
      '<div class="set-h sub">' + esc(t('dfH')) + '</div><div class="chips2">' + chip('data-dfmt', 'local', ST.dfmt !== 'iso', esc(t('dfLocal'))) + chip('data-dfmt', 'iso', ST.dfmt === 'iso', esc(t('dfIso'))) + '</div></div>';
    h += '<div class="set-sec">' + tg('ewGuide', ST.ewGuide, t('ewGuideAll')) + tg('ewFocus', ST.ewFocus !== false, t('efFocusSet')) + '</div>';
    if (/iPhone/.test(navigator.userAgent) || /[?&]di=1/.test(location.search)) h += '<div class="set-sec">' + tg('diHug', !!ST.diHug, t('diHugSet')) + '<div class="pp-note">' + esc(t('diHugNote')) + '</div></div>';
    h += '<button type="button" class="set-reset" data-lreset>' + esc(t('lookReset')) + '</button>';
    h += '<a class="attrib" href="https://www.tradingview.com/" target="_blank" rel="noopener">' + esc(t('attrib')) + '</a>';
    $('#setBody').innerHTML = h;
  }
  function lookChanged(rebuildMain) {
    ST.lookId = Object.keys(LOOKS).find(k => JSON.stringify(LOOKS[k]) === JSON.stringify(ST.look)) || 'custom';
    saveState(false);
    if (chart) { applyLook(); if (rebuildMain) makeMain(); D.ver++; }
  }
  function onSettingsClick(e) {
    const st = e.target.closest('[data-stab]');
    if (st) { setTabNow = st.dataset.stab; renderSettings(); return; }
    if (setTabNow === 'tree') { onTreeClick(e); return; }
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.ctype) { setChartType(b.dataset.ctype); renderSettings(); return; }
    if (b.dataset.art) { ST.bgArt = b.dataset.art; saveState(false); BgFx.start(); renderSettings(); return; }
    if (b.dataset.lay) { Layout.set(b.dataset.lay); renderSettings(); return; }
    if (b.dataset.look) {
      ST.lookId = b.dataset.look;
      ST.look = clone(LOOKS[b.dataset.look]);
      if (b.dataset.look === 'black' && ['candles', 'hollow', 'ha'].indexOf(ST.ctype) < 0) ST.ctype = 'bars';
      saveState(false);
      if (chart) { applyLook(); makeMain(); }
      renderSettings();
      return;
    }
    if (b.dataset.bgm) { ST.look.bgMode = b.dataset.bgm; lookChanged(false); renderSettings(); return; }
    if (b.dataset.clk) { ST.clock = b.dataset.clk; saveState(false); Clock.tick(); renderSettings(); return; }
    if (b.dataset.dfmt) { ST.dfmt = b.dataset.dfmt; saveState(false); renderLegend(); D.ver++; renderSettings(); return; }
    if (b.dataset.sm != null) { ST.scale.mode = +b.dataset.sm; saveState(false); applyScale(); renderSettings(); D.ver++; return; }
    if (b.dataset.tgl) {
      const k = b.dataset.tgl;
      if (k === 'auto') { ST.scale.auto = !ST.scale.auto; saveState(false); applyScale(); }
      else if (k === 'ewGuide') { ST.ewGuide = !ST.ewGuide; saveState(false); D.ver++; }
      else if (k === 'ewFocus') { ST.ewFocus = ST.ewFocus === false; saveState(false); D.ver++; }
      else if (k === 'countdown') { ST.countdown = !ST.countdown; saveState(false); D.ver++; }
      else if (k === 'diHug') { ST.diHug = !ST.diHug; saveState(false); IslandFx.detect(); Island.fit(); }
      else if (k.indexOf('leg:') === 0) { const lk = k.slice(4); ST.leg[lk] = !ST.leg[lk]; saveState(false); renderLegend(); }
      else { ST.look[k] = !ST.look[k]; lookChanged(false); }
      renderSettings();
      return;
    }
    if (b.hasAttribute('data-lreset')) {
      ST.lookId = 'black';
      ST.look = clone(LOOKS.black);
      ST.ctype = 'bars';
      ST.scale = { auto: true, mode: 0 };
      saveState(false);
      if (chart) { applyLook(); makeMain(); }
      renderSettings();
    }
  }
  function onSettingsInput(e) {
    const c = e.target.closest('[data-lc]');
    if (c) { ST.look[c.dataset.lc] = c.value; lookChanged(c.dataset.lc === 'up' || c.dataset.lc === 'dn'); return; }
    const r = e.target.closest('[data-lr]');
    if (r) { ST.look[r.dataset.lr] = +r.value; lookChanged(false); }
  }

  // ---------- object tree ----------
  function descOf(d) {
    const S = SYM[ST.symbol];
    const p = d.pts;
    let s;
    switch (d.type) {
      case 'hline': case 'hray': case 'plabel': case 'markup': case 'markdn': case 'cross': s = fmtPx(S, p[0].p); break;
      case 'vline': s = fmtDate(p[0].t, tfSec() < 86400); break;
      case 'long': case 'short': {
        const rr = Math.abs(p[1].p - p[0].p) / Math.max(1e-12, Math.abs(p[0].p - p[2].p));
        s = t('entry') + ' ' + fmtPx(S, p[0].p) + ' · R:R ' + rr.toFixed(2);
        break;
      }
      default:
        if (TOOLS[d.type].ew) s = tn((DEG[d.deg] || DEG.int).nm) + ' · ' + fmtDate(p[0].t, tfSec() < 86400);
        else s = fmtPx(S, p[0].p) + ' → ' + fmtPx(S, p[p.length - 1].p);
    }
    if (d.text) s = d.text + ' · ' + s;
    if (d.vis) s += ' · ' + d.vis.min + '–' + d.vis.max;
    return s;
  }
  function renderTree() {
    const el = $('#setBody');
    const L = dList();
    if (!L.length) {
      el.innerHTML = '<div class="tree-empty">' + esc(t('treeEmpty')) + '</div>';
      return;
    }
    const allHidden = L.every(d => d.hidden);
    let h = L.slice().reverse().map(d => {
      const col = colorOf(d);
      const sw = col || 'conic-gradient(#f23645,#ff9800,#4caf50,#00bcd4,#2962ff,#f23645)';
      const offTf = !d.hidden && !visibleD(d);
      let row = '<div class="tree-row' + (d.id === D.sel ? ' sel' : '') + '" data-id="' + d.id + '">' +
        '<button type="button" class="cdot" data-tr="color" style="background:' + sw + '" aria-label="colour"></button>' +
        '<button type="button" class="tn" data-tr="select"><b>' + toolIcon(d.type) + esc(t(TOOLS[d.type].w)) + (d.locked ? ' ' + svg('lock') : '') + '</b><small>' + esc(descOf(d)) + (offTf ? ' · ' + esc(t('hiddenTf')) : '') + '</small></button>' +
        '<button type="button" class="tb' + (d.hidden ? ' off' : '') + '" data-tr="eye" aria-label="hide">' + svg(d.hidden ? 'eyeoff' : 'eye') + '</button>' +
        '<button type="button" class="tb" data-tr="del" aria-label="delete">' + svg('trash') + '</button>' +
      '</div>';
      if (D.treeOpen === d.id) {
        row += '<div class="palette" data-id="' + d.id + '">' + PALETTE.map(c =>
          '<button type="button" data-tr="pick" data-c="' + c + '" style="background:' + c + '" class="' + (c === d.color ? 'on' : '') + '" aria-label="' + c + '"></button>').join('') +
          (TOOLS[d.type].fib ? '<button type="button" data-tr="pick" data-c="auto" style="background:conic-gradient(#f23645,#ff9800,#4caf50,#00bcd4,#2962ff,#f23645)" class="' + (d.color === 'auto' ? 'on' : '') + '" title="' + esc(t('autoColor')) + '"></button>' : '') +
          '</div>';
      }
      return row;
    }).join('');
    h += '<div class="tree-foot"><button type="button" data-tr="hideall">' + esc(allHidden ? t('showAll') : t('hideAll')) + '</button>' +
      '<button type="button" class="danger" data-tr="clear">' + esc(t('clearAll')) + '</button></div>';
    el.innerHTML = h;
  }
  let clearArm = 0;
  function onTreeClick(e) {
    const b = e.target.closest('[data-tr]');
    if (!b) return;
    const act = b.dataset.tr;
    const holder = b.closest('[data-id]');
    const id = holder ? holder.dataset.id : null;
    const d = id ? findD(id) : null;
    if (act === 'select' && d) {
      D.sel = d.id;
      D.panel = null;
      D.ver++;
      closeSheets();
      showDrawing(d);
      renderProps();
      return;
    }
    if (act === 'color' && d) { D.treeOpen = D.treeOpen === d.id ? null : d.id; renderTree(); return; }
    if (act === 'pick' && d) { pushUndo(); d.color = b.dataset.c; d.updated = Date.now(); changed(); renderTree(); return; }
    if (act === 'eye' && d) { d.hidden = !d.hidden; d.updated = Date.now(); changed(); renderTree(); return; }
    if (act === 'del' && d) { deleteDrawing(d.id); renderTree(); return; }
    if (act === 'hideall') {
      const L = dList();
      const allHidden = L.every(x => x.hidden);
      L.forEach(x => { x.hidden = !allHidden; });
      changed();
      renderTree();
      return;
    }
    if (act === 'clear') {
      if (Date.now() - clearArm > 3000) {
        clearArm = Date.now();
        b.textContent = t('clearSure');
        return;
      }
      clearArm = 0;
      pushUndo();
      ST.drawings[ST.symbol] = [];
      D.sel = null;
      changed();
      renderTree();
      Island.flash('trash', t('islCleared', { s: ST.symbol }), { ms: 1800 });
    }
  }
  function showDrawing(d) {
    if (!chart) return;
    const ts = chart.timeScale();
    const r = ts.getVisibleLogicalRange();
    if (!r) return;
    const ls = d.pts.map(p => lOf(p.t));
    const c = ls.reduce((s, v) => s + v, 0) / ls.length;
    if (c < r.from || c > r.to) {
      const w = r.to - r.from;
      ts.setVisibleLogicalRange({ from: c - w / 2, to: c + w / 2 });
    }
  }
  function updateTreeBadge() {
    const n = dList().length;
    const b = $('#treeCount');
    if (!b) return;
    b.textContent = String(n);
    b.classList.toggle('zero', n === 0);
  }

  // ---------- tool bar (phone: favourites strip · desktop: category rail + favourites bar) ----------
  const lastOfCat = {};
  function toolBtn(k) {
    if (k === 'cursor') return '<button type="button" class="tool' + (D.tool === 'cursor' ? ' on' : '') + '" data-tool="cursor" title="' + esc(t('tCursor')) + '" aria-label="' + esc(t('tCursor')) + '">' + svg('cursor') + '</button>';
    return '<button type="button" class="tool' + (D.tool === k ? ' on' : '') + '" data-tool="' + k + '" title="' + esc(t(TOOLS[k].w)) + '" aria-label="' + esc(t(TOOLS[k].w)) + '">' + toolIcon(k) + '</button>';
  }
  function renderTools() {
    const phone = isPhone();
    const acts = () => {
      let a = '<span class="tool-sep" aria-hidden="true"></span>';
      const mg = ST.magnet;
      a += '<button type="button" class="tool tog' + (mg !== 'off' ? ' on' : '') + (mg === 'strong' || mg === 'pivot' ? ' strong' : '') + '" data-act="magnet" title="' + esc(t('tMagnet') + ': ' + t('mag_' + mg)) + '" aria-label="' + esc(t('tMagnet')) + '">' + svg('magnet') + (mg === 'strong' ? '<i class="tool-badge">S</i>' : mg === 'weak' ? '<i class="tool-badge">W</i>' : mg === 'pivot' ? '<i class="tool-badge">P</i>' : '') + '</button>';
      a += '<button type="button" class="tool tog keep' + (ST.keepDraw ? ' on' : '') + '" data-act="keep" title="' + esc(t(ST.keepDraw ? 'keepOn' : 'keepDraw')) + '" aria-label="' + esc(t('keepDraw')) + '">' + svg('loop') + '</button>';
      a += '<button type="button" class="tool tog aw' + (ST.aw.on ? ' on' : '') + '" data-act="autowave" title="' + esc(t('awBtn2')) + '" aria-label="' + esc(t('awBtn2')) + '">' + svg('autowave') + '</button>';
      a += '<button type="button" class="tool tog lock' + (ST.lock ? ' on' : '') + '" data-act="lock" title="' + esc(t('tLock')) + '" aria-label="' + esc(t('tLock')) + '">' + svg(ST.lock ? 'lock' : 'unlock') + '</button>';
      a += '<button type="button" class="tool' + (D.tool === 'select' ? ' on' : '') + '" data-tool="select" title="' + esc(t('tSelect')) + '" aria-label="' + esc(t('tSelect')) + '">' + svg('select') + '</button>';
      a += '<button type="button" class="tool" data-act="undo" title="' + esc(t('tUndo')) + '" aria-label="' + esc(t('tUndo')) + '">' + svg('undo') + '</button>';
      a += '<button type="button" class="tool" data-act="redo" title="' + esc(t('tRedo')) + '" aria-label="' + esc(t('tRedo')) + '">' + svg('redo') + '</button>';
      const allHidden = dList().length && dList().every(d => d.hidden);
      a += '<button type="button" class="tool tog' + (allHidden ? ' on' : '') + '" data-act="hideall" title="' + esc(t('hideAll')) + '" aria-label="' + esc(t('hideAll')) + '">' + svg(allHidden ? 'eyeoff' : 'eye') + '</button>';
      a += '<button type="button" class="tool' + (D.sel ? '' : ' dim') + '" data-act="del" title="' + esc(t('tDelete')) + '" aria-label="' + esc(t('tDelete')) + '">' + svg('trash') + '</button>';
      a += '<button type="button" class="tool" data-act="latest" title="' + esc(t('goLatest')) + '" aria-label="' + esc(t('goLatest')) + '">' + svg('latest') + '</button>';
      return a;
    };
    const fb = $('#favBar');
    if (phone) {
      // phones: one strip in the bottom dock — pointer, favourites, all tools, then the actions
      $('#tools').innerHTML = '';
      let h = toolBtn('cursor');
      ST.fav.forEach(k => { if (TOOLS[k] && k !== 'select') h += toolBtn(k); });
      h += '<button type="button" class="tool" data-act="all" title="' + esc(t('allTools')) + '" aria-label="' + esc(t('allTools')) + '">' + svg('grid') + '</button>';
      h += acts();
      fb.innerHTML = h;
      fb.hidden = ST.tab !== 'chart';
      placeFavBar();
    } else {
      let h = toolBtn('cursor');
      TOOLCATS.forEach(c => {
        const active = TOOLS[D.tool] && TOOLS[D.tool].cat === c.k && D.tool !== 'select';
        const k = active ? D.tool : (lastOfCat[c.k] || c.tools[0]);
        h += '<button type="button" class="tool cat' + (active ? ' on' : '') + '" data-cat="' + c.k + '" title="' + esc(t(c.w)) + '" aria-label="' + esc(t(c.w)) + '">' + toolIcon(k) + '<i class="cat-tri"></i></button>';
      });
      h += acts();
      $('#tools').innerHTML = h;
      fb.hidden = ST.tab !== 'chart';
      fb.innerHTML = '<span class="fav-l">' + svg('staron') + '</span>' + ST.fav.filter(k => TOOLS[k]).map(toolBtn).join('') +
        '<button type="button" class="tool" data-act="all" title="' + esc(t('allTools')) + '">' + svg('grid') + '</button>' +
        (ST.favPos ? '<button type="button" class="tool fav-dock" data-act="favdock" title="' + esc(t('favDock')) + '">' + svg('dock') + '</button>' : '') +
        '<span class="fav-grip" title="' + esc(t('favGrip')) + '" aria-label="' + esc(t('favGrip')) + '">' + svg('grip') + '</span>';
      placeFavBar();
    }
    const chip = $('#lockChip');
    chip.hidden = !ST.lock;
    chip.innerHTML = svg('lock') + '<span>' + esc(t('lockChip')) + '</span>';
    const gl = $('#goLatest');
    if (gl) gl.innerHTML = svg('latest') + '<span>' + esc(t('goLatest')) + '</span>';
    updateHint();
  }
  // the favourites bar can float anywhere (drag the grip) and go back to the dock
  function placeFavBar() {
    const fb = $('#favBar');
    if (!fb) return;
    const fl = !!ST.favPos && ST.tab === 'chart' && !isPhone();
    // a floating bar lives outside the dock (the dock is moved with a transform, which would carry it along)
    const home = fl ? $('#app') : $('#dock');
    if (fb.parentNode !== home) home.appendChild(fb);
    if (isPhone()) { fb.classList.remove('floating'); fb.style.left = fb.style.top = ''; return; }
    fb.classList.toggle('floating', fl);
    if (fl) {
      const w = fb.offsetWidth || 400, h = fb.offsetHeight || 44;
      fb.style.left = clamp(ST.favPos.x, 6, window.innerWidth - w - 6) + 'px';
      fb.style.top = clamp(ST.favPos.y, 60, window.innerHeight - h - 6) + 'px';
    } else { fb.style.left = ''; fb.style.top = ''; }
  }
  function favDrag(e) {
    const fb = $('#favBar');
    const grip = e.target.closest('.fav-grip') || fb;
    const gr = grip.getBoundingClientRect();
    // where on the grip the pointer is; the bar is placed so that this spot stays under the pointer
    const gx = e.clientX - gr.left, gy = e.clientY - gr.top;
    e.preventDefault();
    try { e.target.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
    let moved = false;
    const sx = e.clientX, sy = e.clientY;
    const mv = ev => {
      if (!moved && Math.hypot(ev.clientX - sx, ev.clientY - sy) < 3) return;
      if (!ST.favPos) { ST.favPos = { x: 0, y: 0 }; placeFavBar(); }
      moved = true;
      const fr = fb.getBoundingClientRect();
      const g2 = (fb.querySelector('.fav-grip') || fb).getBoundingClientRect();
      // the grip's place inside the floating bar
      const offX = g2.left - fr.left + gx, offY = g2.top - fr.top + gy;
      ST.favPos = { x: ev.clientX - offX, y: ev.clientY - offY };
      placeFavBar();
    };
    const up = () => {
      window.removeEventListener('pointermove', mv);
      window.removeEventListener('pointerup', up);
      if (moved) {
        // dropped back near the dock: dock it again
        const dk = $('#dock').getBoundingClientRect();
        if (ST.favPos && ST.favPos.y > dk.top - 30) ST.favPos = null;
        saveState(false);
        renderTools();
      }
    };
    window.addEventListener('pointermove', mv);
    window.addEventListener('pointerup', up);
  }
  function setTool(k) {
    if (D.creating && D.creating.tool !== k) cancelCreate();
    D.tool = k;
    if (k !== 'cursor') { D.sel = null; D.panel = null; if (TOOLS[k]) lastOfCat[TOOLS[k].cat] = k; }
    if (wrap) wrap.style.cursor = k === 'cursor' ? '' : 'crosshair';
    closeToolPanel();
    renderTools();
    renderProps();
    if (k !== 'cursor' || !D.creating) D.hoverPt = null;
    if (k === 'select') Island.flash('select', t('hSelect'), { ms: 2200 });
    else if (k === 'plabel') Island.flash('info', t('hPlabel'), { ms: 2600 });
    else if (k === 'ew5') Island.flash('wave', t('islWave'), { ms: 2600 });
    else if (k === 'ewabc') Island.flash('wave', t('islAbc'), { ms: 2600 });
    else if (k === 'ewtri') Island.flash('wave', t('islTri'), { ms: 2600 });
    else if (k === 'ewwxy') Island.flash('wave', t('islWxy'), { ms: 2600 });
    else if (k === 'ewwxyxz') Island.flash('wave', t('islWxyxz'), { ms: 2600 });
    else if (k === 'path') Island.flash('info', t('islPath'), { ms: 2600 });
    D.ver++;
  }
  function toolAct(a, el) {
    if (a === 'magnet') {
      const row = (k, d) => '<button type="button" data-mv="mag:' + k + '" class="' + (ST.magnet === k ? 'on' : '') + '"><b>' + esc(t('mag_' + k).split(' (')[0]) + '</b>' + esc(d) + '</button>';
      openMini(el || $('[data-act="magnet"]'), '<div class="mm-h">' + esc(t('magH')) + '</div><div class="mm-list mm-mag">' +
        row('off', t('magOffD')) + row('weak', t('magWeakD')) + row('strong', t('magStrongD')) + row('pivot', t('magPivotD')) + '</div><div class="mm-note">' + esc(t('magKey')) + '</div>', v => {
        ST.magnet = v.split(':')[1];
        saveState(false);
        Island.flash('magnet', t('tMagnet') + ': ' + t('mag_' + ST.magnet), { ms: 1500 });
        renderTools();
      });
      return;
    } else if (a === 'autowave') {
      AW.toggle();
      return;
    } else if (a === 'keep') {
      ST.keepDraw = !ST.keepDraw;
      saveState(false);
      Island.flash('loop', t(ST.keepDraw ? 'keepOn' : 'keepOff'), { ms: 2200 });
      renderTools();
      return;
    } else if (a === 'favdock') {
      ST.favPos = null;
      saveState(false);
    } else if (a === 'lock') {
      ST.lock = !ST.lock;
      saveState(false);
      if (chart) chart.applyOptions(scrollOpts());
      Island.flash(ST.lock ? 'lock' : 'unlock', t(ST.lock ? 'islLocked' : 'islUnlocked'), { ms: 1500 });
    } else if (a === 'undo') {
      if (D.creating) cancelCreate(); else undo();
    } else if (a === 'redo') {
      redo();
    } else if (a === 'hideall') {
      const L = dList();
      if (L.length) {
        const allHidden = L.every(d => d.hidden);
        L.forEach(d => { d.hidden = !allHidden; });
        if (!allHidden) D.sel = null;
        changed();
        Island.flash(allHidden ? 'eye' : 'eyeoff', t(allHidden ? 'islShown' : 'islHidden'), { ms: 1200 });
      }
    } else if (a === 'del') {
      deleteSelected();
    } else if (a === 'latest') {
      goLatest();
    } else if (a === 'all') {
      if (!$('#toolPanel').hidden) closeToolPanel(); else openToolPanel(null, el);
      return;
    }
    renderTools();
  }
  function openToolPanel(cat, anchor) {
    const tp = $('#toolPanel');
    const cats = cat ? TOOLCATS.filter(c => c.k === cat) : TOOLCATS;
    tp.innerHTML = cats.map(c => '<div class="tp-cat">' + esc(t(c.w)) + '</div>' + c.tools.map(k => {
      const fav = ST.fav.indexOf(k) >= 0;
      return '<div class="tp-row' + (D.tool === k ? ' on' : '') + '" role="button" tabindex="0" data-tool="' + k + '">' + toolIcon(k) + '<span>' + esc(t(TOOLS[k].w)) + '</span>' +
        '<button type="button" class="tp-star' + (fav ? ' on' : '') + '" data-fav="' + k + '" aria-label="favourite">' + svg(fav ? 'staron' : 'star') + '</button></div>';
    }).join('')).join('');
    tp.hidden = false;
    tp.dataset.cat = cat || 'all';
    if (!isPhone() && anchor) {
      const r = anchor.getBoundingClientRect();
      const fromFav = !!anchor.closest('#favBar');
      tp.style.left = (fromFav ? Math.max(8, Math.min(r.left, window.innerWidth - 280)) : r.right + 10) + 'px';
      tp.style.right = 'auto';
      const h = tp.offsetHeight;
      tp.style.top = (fromFav ? Math.max(8, r.top - h - 10) : Math.max(70, Math.min(r.top - 8, window.innerHeight - h - 16))) + 'px';
      tp.style.bottom = 'auto';
    } else {
      tp.style.left = '';
      tp.style.right = '';
      tp.style.top = '';
      tp.style.bottom = '';
    }
  }
  function closeToolPanel() { const tp = $('#toolPanel'); if (tp) tp.hidden = true; }
  function toggleFav(k) {
    const i = ST.fav.indexOf(k);
    if (i >= 0) ST.fav.splice(i, 1); else ST.fav.push(k);
    saveState(false);
    const tp = $('#toolPanel');
    const cat = tp.dataset.cat;
    renderTools();
    if (!tp.hidden) {
      const star = tp.querySelector('[data-fav="' + k + '"]');
      if (star) { const on = ST.fav.indexOf(k) >= 0; star.classList.toggle('on', on); star.innerHTML = svg(on ? 'staron' : 'star'); }
    }
    void cat;
  }
  function updateHint() {
    const el = $('#drawHint');
    if (!el) return;
    if (D.tool === 'cursor' && !D.creating) { el.hidden = true; return; }
    const tool = D.creating ? D.creating.tool : D.tool;
    const T = TOOLS[tool];
    if (!T) { el.hidden = true; return; }
    let text;
    const cr = D.creating;
    if (tool === 'select') text = cr ? t('hPt2') : t('hSelect');
    else if (T.fib) {
      const steps = fibSteps(tool, cr ? cr.obj.purpose : ST.fibPre[tool]);
      const k = cr ? cr.committed : 0;
      text = t('fibPt', { i: Math.min(k + 1, steps.length), n: steps.length, s: tn(steps[Math.min(k, steps.length - 1)]) });
    } else if (!cr) text = tool === 'plabel' ? t('hPlabel') : t('hPlace', { n: t(T.w) });
    else if (T.ew) {
      const labs = ewLabels(tool, cr.obj.deg);
      text = t('hNext', { l: labs[cr.committed - 1] || '', i: cr.committed + 1, n: cr.n });
    } else if (tool === 'path') text = t('hPath', { i: cr.committed });
    else if (cr.n === 3 && cr.committed === 2) text = t('hPt3');
    else text = t('hPt2');
    let h = '';
    // continuing an earlier count: pick the degree (the chips go away by themselves after 5 seconds)
    if (cr && cr.link && Date.now() < D.linkUntil) {
      const i = DEG_ORDER.indexOf(cr.obj.deg), base = DEG_ORDER.indexOf(cr.link.deg);
      h += '<span class="dh-link"><span class="dh-t">' + esc(t('degLinkQ', { l: cr.link.label })) + '</span>' +
        '<button type="button" data-h="lk:0" class="' + (i === base ? 'on' : '') + '">' + esc(t('degSame')) + '</button>' +
        (base > 0 ? '<button type="button" data-h="lk:-1" class="' + (i === base - 1 ? 'on' : '') + '">' + esc(t('degUp')) + '</button>' : '') +
        (base < DEG_ORDER.length - 1 ? '<button type="button" data-h="lk:1" class="' + (i === base + 1 ? 'on' : '') + '">' + esc(t('degDown')) + '</button>' : '') +
        '<i class="dh-timer"></i></span>';
    } else h += '<span class="dh-t">' + esc(text) + '</span>';
    if (T.ew) {
      const dk = cr ? cr.obj.deg : ewDegNow();
      const tpl = ST.wtpl !== 'all' ? ST.wtpl : '';
      h += '<button type="button" class="dg" data-h="tpl" style="color:' + DEG[dk].col + '">' + esc(ewLabels(tool, dk)[0]) + (tpl ? ' · ' + esc(tpl) : '') + svg('chev') + '</button>';
    } else if (T.fib && !cr) {
      const pre = FIB_PRESETS.find(p => p.id === ST.fibPre[tool]);
      h += '<button type="button" class="dg" data-h="fpre">' + svg('levels') + esc(pre ? t(pre.w) : t('presets')) + svg('chev') + '</button>';
      if (pre && FIB_MAP[pre.id] && fibPtsFromCount(tool, pre.id)) h += '<button type="button" class="ok" data-h="fauto">' + svg('autowave') + esc(t('fibAuto')) + '</button>';
    } else if (!cr && (builtinTpl(tool).length || (ST.myTpl[tool] || []).length)) {
      const cur = ST.tdef[tool] ? findTpl(tool, ST.tdef[tool]) : null;
      h += '<button type="button" class="dg" data-h="ttpl">' + svg('tpl') + esc(cur ? tplName(cur) : t('pbTpl')) + svg('chev') + '</button>';
    }
    if (cr && ((tool === 'path' && cr.committed >= 2) || (T.ew && cr.committed >= 3))) h += '<button type="button" class="ok" data-h="done">' + esc(t('done')) + '</button>';
    h += '<button type="button" class="x" data-h="cancel">' + esc(t('cancel')) + '</button>';
    el.innerHTML = h;
    el.hidden = false;
    if (cr && T.ew && !cr.link) Island.flash('wave', t(T.w) + ' · ' + text, { ms: 2000 });
  }
  // degree list + timeframe templates + wave line style + label size + the owner's own templates.
  // mode 'mm' = the small menu while drawing, 'pp' = the settings panel of a picked count
  function degHTML(mode, d) {
    const a = (k, v) => mode === 'mm' ? 'data-mv="' + k + ':' + v + '"' : 'data-dp="' + k + ':' + v + '"';
    const curDeg = d ? d.deg : (D.creating && TOOLS[D.creating.tool].ew ? D.creating.obj.deg : ewDegNow());
    const curTpl = d ? (d.vis && WTPL.some(w => w.id === d.vis.max && w.deg === d.deg) ? d.vis.max : (d.vis ? '' : 'all')) : ST.wtpl;
    const curLn = d ? (d.ln || 'solid') : (D.creating && D.creating.obj.ln) || ST.ewLines;
    const type = d ? d.type : (D.creating ? D.creating.tool : D.tool);
    let h = '<div class="mm-h">' + esc(t('degree')) + '</div><div class="deg-list">';
    DEG_ORDER.forEach(k => {
      const L5 = ewLabels('ew5', k), LA = ewLabels('ewabc', k);
      const tok = x => DEG[k].circle ? '<i class="dgc">' + esc(x) + '</i>' : esc(x);
      h += '<button type="button" ' + a('deg', k) + ' class="deg-row' + (curDeg === k ? ' on' : '') + '">' +
        '<span class="dg-s" style="color:' + DEG[k].col + '">' + tok(L5[0]) + ' ' + tok(L5[4]) + ' ' + tok(LA[0]) + '</span>' +
        '<span class="dg-n"><b>' + esc(tn(DEG[k].nm)) + '</b>' + (lang() === 'th' ? '<small>' + esc(DEG[k].nm.en) + '</small>' : '') + '</span>' +
        '<span class="dg-tf">' + esc(t('degSuits', { tf: DEG_TF[k] })) + '</span></button>';
    });
    h += '</div><div class="mm-h">' + esc(t('tplH')) + '</div><div class="pp-chips tf-chips">';
    h += '<button type="button" ' + a('tpl', 'all') + ' class="' + (curTpl === 'all' ? 'on' : '') + '">' + esc(t('tplAll')) + '</button>';
    WTPL.forEach(w => { h += '<button type="button" ' + a('tpl', w.id) + ' class="' + (curTpl === w.id ? 'on' : '') + '"><i style="background:' + DEG[w.deg].col + '"></i>' + esc(w.id) + '</button>'; });
    h += '</div><div class="mm-note">' + esc(t('tplNote')) + '</div>';
    h += '<div class="mm-h">' + esc(t('ewLinesH')) + '</div><div class="pp-chips">' + EW_LINES.map(k =>
      '<button type="button" ' + a('ln', k) + ' class="' + (curLn === k ? 'on' : '') + '">' + svg(k === 'off' ? 'eyeoff' : k === 'solid' ? 'solid' : k === 'dash' ? 'dash' : 'dot') + esc(t('ln' + k[0].toUpperCase() + k.slice(1))) + '</button>').join('') + '</div>';
    h += '<div class="mm-h">' + esc(t('degSize')) + '</div><div class="pp-chips">' + ['sm', 'md', 'lg'].map(k =>
      '<button type="button" ' + a('sz', k) + ' class="' + (ST.ewSize === k ? 'on' : '') + '">' + esc(t(k === 'sm' ? 'szS' : k === 'md' ? 'szM' : 'szL')) + '</button>').join('') + '</div>';
    const mine = ST.myTpl.ew5 || [];
    h += '<div class="mm-h">' + esc(t('myTplH')) + '</div><div class="pp-chips">' + (mine.length ? mine.map(x =>
      '<button type="button" ' + a('my', x.id) + '><i style="background:' + ((DEG[x.st.deg] || DEG.int).col) + '"></i>' + esc(x.nm) + '<span class="x-del" ' + a('mydel', x.id) + ' aria-label="' + esc(t('tplDel')) + '">' + svg('close') + '</span></button>').join('') : '<span class="pp-note">' + esc(t('tplNone')) + '</span>') + '</div>';
    h += '<div class="pp-text tpl-save"><input type="text" maxlength="40" data-tname placeholder="' + esc(t('tplNamePh')) + '"><button type="button" ' + a('save', type) + '>' + svg('plus') + '</button></div>';
    return h;
  }
  function tplMenuHTML() { return degHTML('mm', null); }
  // picked in the degree menu (while drawing) or in the degree panel (of a picked count)
  function degPick(v, d, nameEl) {
    const i = v.indexOf(':');
    const k = v.slice(0, i), val = v.slice(i + 1);
    const target = d || (D.creating && TOOLS[D.creating.tool].ew ? D.creating.obj : null);
    if (d) propUndo(d);
    if (k === 'deg') {
      if (!d) { ST.deg = val; ST.wtpl = 'all'; }
      if (target) {
        const old = target.deg;
        target.deg = val;
        if (!target.color || target.color === (DEG[old] || DEG.int).col) target.color = DEG[val].col;
        if (d) delete d.vis;
      }
    } else if (k === 'tpl') {
      if (!d) ST.wtpl = val;
      if (target) {
        if (val === 'all') delete target.vis;
        else { const w = WTPL.find(x => x.id === val); target.deg = w.deg; target.color = DEG[w.deg].col; target.vis = { min: '1m', max: w.id }; }
      }
    } else if (k === 'ln') {
      if (!d) ST.ewLines = val;
      if (target) target.ln = val;
    } else if (k === 'sz') {
      ST.ewSize = val;
    } else if (k === 'my') {
      const x = (ST.myTpl.ew5 || []).find(y => y.id === val);
      if (x && target) applyTpl(target, x);
      if (x && !d) { if (x.st.deg) ST.deg = x.st.deg; ST.wtpl = x.st.vis && WTPL.some(w => w.id === x.st.vis.max) ? x.st.vis.max : 'all'; if (x.st.ln) ST.ewLines = x.st.ln; }
      if (x) Island.flash('tpl', t('tplApplied', { n: x.nm }), { ms: 1400 });
    } else if (k === 'mydel') {
      ST.myTpl.ew5 = (ST.myTpl.ew5 || []).filter(y => y.id !== val);
    } else if (k === 'save') {
      const nm = ((nameEl && nameEl.value) || '').trim() || (tn(DEG[(target || {}).deg || ST.deg].nm) + (ST.wtpl !== 'all' ? ' · ' + ST.wtpl : ''));
      const st = target ? { deg: target.deg, color: target.color, ln: target.ln || ST.ewLines, vis: target.vis } : { deg: ST.deg, ln: ST.ewLines };
      if (!target && ST.wtpl !== 'all') st.vis = { min: '1m', max: ST.wtpl };
      ST.myTpl.ew5 = (ST.myTpl.ew5 || []).concat([{ id: uid(), nm: nm.slice(0, 40), st: cleanStyle(st, 'ew5') }]).slice(-24);
      Island.flash('check', t('tplSaved', { n: nm }), { ms: 1500 });
    }
    saveState(false);
    if (d) { d.updated = Date.now(); changed(); } else { updateHint(); D.ver++; }
  }
  function pickTpl(v) { degPick(v, null, $('#miniMenu [data-tname]')); }
  // templates for the other tools (zones, lines, text, price labels …) — little pictures to pick from
  function tplPreview(type, tp) {
    const st = tp.st || {};
    const c = tp.c || st.color || '#9aa4b5', f = tp.f || st.fill || c, fa = tp.fa != null ? tp.fa : (st.fa != null ? st.fa : 0.14);
    const tx = esc(((tp.tx != null ? tp.tx : st.text) || '').slice(0, 14));
    let g;
    if (type === 'rect' || type === 'ellipse') {
      g = (type === 'ellipse' ? '<ellipse cx="34" cy="18" rx="30" ry="13"' : '<rect x="4" y="5" width="60" height="26" rx="2"') + ' fill="' + rgba(f, fa) + '" stroke="' + c + '" stroke-width="1"' + ((tp.ds || st.dash) ? ' stroke-dasharray="3 2"' : '') + '/>' +
        (tx ? '<text x="8" y="14" font-size="7" font-weight="800" fill="' + (tp.tc || st.tcol || c) + '">' + tx + '</text>' : '');
    } else if (type === 'hline' || type === 'hray') {
      g = '<path d="M2 20h64" stroke="' + c + '" stroke-width="1.2"/><rect x="38" y="13" width="28" height="13" rx="6.5" fill="' + (tp.tc || c) + '"/>' + (tx ? '<text x="3" y="15" font-size="6.5" font-weight="700" fill="' + c + '">' + tx + '</text>' : '');
    } else if (type === 'text') {
      g = '<text x="34" y="23" text-anchor="middle" font-size="' + Math.min(16, (tp.fs || st.fs || 13)) + '" font-weight="700" fill="' + c + '">' + (tx || 'Aa') + '</text>';
    } else if (type === 'plabel') {
      const fx = tp.fx || st.fx || 'none';
      const edge = fx === 'rainbow' ? 'url(#tpr)' : fx === 'galaxy' ? 'url(#tpg)' : c;
      g = '<defs><linearGradient id="tpr"><stop offset="0" stop-color="#f23645"/><stop offset=".3" stop-color="#f5b942"/><stop offset=".6" stop-color="#22ab94"/><stop offset="1" stop-color="#2f7bff"/></linearGradient><linearGradient id="tpg"><stop offset="0" stop-color="#7c4dff"/><stop offset=".5" stop-color="#e040fb"/><stop offset="1" stop-color="#26c6da"/></linearGradient></defs>' +
        '<circle cx="9" cy="28" r="2.5" fill="' + c + '"/><path d="M9 28L22 18" stroke="' + c + '"/>' +
        '<rect x="20" y="9" width="44" height="16" rx="8" fill="' + (fx === 'none' ? c : '#0b0d12') + '" stroke="' + edge + '" stroke-width="1.4"/><text x="42" y="20" text-anchor="middle" font-size="8" font-weight="800" fill="' + (fx === 'none' ? icText(c) : '#fff') + '">3,650</text>';
    } else {
      g = '<rect x="6" y="8" width="20" height="20" rx="5" fill="' + c + '"/><path d="M32 14h30M32 22h22" stroke="' + c + '" stroke-width="2" stroke-linecap="round"/>';
    }
    return '<svg class="tp-pv" viewBox="0 0 68 36" aria-hidden="true">' + g + '</svg>';
  }
  function tplCardsHTML(type, attr, curId, pre) {
    pre = pre || '';
    const list = builtinTpl(type).concat(ST.myTpl[type] || []);
    let h = '<div class="tpl-grid">';
    h += '<button type="button" ' + attr + '="' + pre + '" class="tpl-card' + (!curId ? ' on' : '') + '"><span class="tp-def">' + svg('refresh') + '</span><b>' + esc(t('tplDefault')) + '</b></button>';
    list.forEach(tp => {
      const mine = !!tp.st;
      h += '<button type="button" ' + attr + '="' + pre + tp.id + '" class="tpl-card' + (curId === tp.id ? ' on' : '') + (mine ? ' mine' : '') + '">' + tplPreview(type, tp) + '<b>' + esc(tplName(tp)) + '</b>' +
        (mine && !pre ? '<span class="x-del" data-tdel="' + tp.id + '" aria-label="' + esc(t('tplDel')) + '">' + svg('close') + '</span>' : '') + '</button>';
    });
    return h + '</div>';
  }

  // ---------- floating settings bar for the selected drawing (no pop-up windows) ----------
  function pbBtn(k, inner, title, on, cls) {
    return '<button type="button" class="pb-b' + (on ? ' on' : '') + (cls ? ' ' + cls : '') + '" data-pb="' + k + '" title="' + esc(title) + '" aria-label="' + esc(title) + '">' + inner + '</button>';
  }
  function widthGlyph(w) { return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h16" stroke-width="' + (w * 1.2 + 0.4) + '"/></svg><i class="pb-n">' + fmtLv(w) + '</i>'; }
  function dashGlyph(dsh) { return svg(dsh === 1 ? 'dash' : dsh === 2 ? 'dot' : 'solid'); }
  let panelUndoKey = '';
  function renderProps() {
    const bar = $('#propBar'), pan = $('#propPanel');
    if (!bar) return;
    const d = D.sel && !D.creating && D.tool === 'cursor' ? findD(D.sel) : null;
    if (!d) { bar.hidden = true; pan.hidden = true; D.panel = null; panelUndoKey = ''; return; }
    const fresh = bar.dataset.for !== d.id; bar.dataset.for = d.id;
    const T = TOOLS[d.type];
    const col = colorOf(d);
    let h = '<span class="pb-name">' + toolIcon(d.type) + '<span>' + esc(t(T.w)) + '</span></span>';
    h += pbBtn('color', '<span class="pb-sw" style="background:' + (col || 'conic-gradient(#f23645,#ff9800,#4caf50,#00bcd4,#2962ff,#f23645)') + '"></span>', t('pbColor'), D.panel === 'color');
    if (d.type !== 'long' && d.type !== 'short') {
      if (d.type === 'text') h += pbBtn('size', '<b class="pb-t">' + (d.fs || 16) + '</b>', t('pbSize'));
      else h += pbBtn('width', widthGlyph(d.width || 1.5), t('pbWidth'));
      h += pbBtn('dash', dashGlyph(d.dash), t('pbDash'));
    }
    if (T.text) h += pbBtn('text', svg('text'), t('pbText'), D.panel === 'text' || !!d.text);
    if (T.fib) h += pbBtn('levels', svg('levels'), t('pbLevels'), D.panel === 'levels');
    if (T.ext) h += pbBtn('ext', svg('ext'), t('pbExt'), !!d.ext);
    if (d.type === 'path') h += pbBtn('arrowhead', toolIcon('arrow'), t('pbArrow'), !!d.arrow);
    if (T.ew) {
      h += '<button type="button" class="pb-b pb-deg' + (D.panel === 'deg' ? ' on' : '') + '" data-pb="deg" title="' + esc(t('degree')) + '" style="color:' + (DEG[d.deg] || DEG.int).col + '">' + esc(ewLabels(d.type, d.deg)[0]) + '</button>';
      const ln = d.ln || 'solid';
      h += pbBtn('lines', svg(ln === 'off' ? 'eyeoff' : ln === 'solid' ? 'lines' : ln === 'dash' ? 'dash' : 'dot'), t('pbLines') + ': ' + t('ln' + ln[0].toUpperCase() + ln.slice(1)), ln !== 'off');
      h += pbBtn('guide', svg('guide'), t('pbGuide'), D.panel === 'guide' || !!d.guide);
      h += pbBtn('focus', svg('focus'), t('efOn'), ST.ewFocus !== false);
      if (d.type === 'ew5') h += pbBtn('chan', svg('channel'), t('chanBtn') + ': ' + t(d.chan ? 'chanOn' : 'chanOff'), !!d.chan || D.panel === 'chan');
      if (d.type === 'ewtri') { const tm = d.tl === false || d.tl === 'off' ? 'off' : d.tl === 'ext' ? 'ext' : 'short'; h += pbBtn('tri', svg('channel'), t('triLines') + ': ' + t(tm === 'off' ? 'triOff' : tm === 'ext' ? 'triExt' : 'triShort'), tm !== 'off'); }
    } else {
      h += pbBtn('tpl', svg('tpl'), t('pbTpl'), D.panel === 'tpl');
    }
    h += pbBtn('vis', svg('clock'), t('pbVis'), D.panel === 'vis' || !!d.vis);
    h += pbBtn('lock', svg(d.locked ? 'lock' : 'unlock'), t('pbLock'), d.locked);
    h += pbBtn('clone', svg('copy'), t('pbClone'));
    h += pbBtn('hide', svg('eyeoff'), t('pbHide'));
    h += pbBtn('del', svg('trash'), t('pbDel'), false, 'danger');
    h += pbBtn('close', svg('close'), t('close'));
    bar.innerHTML = h;
    if (fresh) bar.scrollLeft = 0;
    bar.hidden = false;
    renderPropPanel(d);
  }
  function renderPropPanel(d) {
    const pan = $('#propPanel');
    if (!D.panel) { pan.hidden = true; return; }
    const T = TOOLS[d.type];
    let h = '';
    if (D.panel === 'color') {
      h += '<div class="pp-h">' + esc(t(T.fx ? 'lineCol' : 'pbColor')) + '</div><div class="pp-pal">' + PALETTE.map(c => '<button type="button" data-pc="' + c + '" style="background:' + c + '" class="' + (d.color === c ? 'on' : '') + '" aria-label="' + c + '"></button>').join('') +
        (T.fib ? '<button type="button" data-pc="auto" class="auto' + (d.color === 'auto' ? ' on' : '') + '" title="' + esc(t('autoColor')) + '"></button>' : '') +
        '<label class="pp-custom" title="' + esc(t('customColor')) + '"><input type="color" data-pci value="' + (isHex(d.color) ? d.color : '#ffffff') + '">' + svg('palette') + '</label></div>';
      if (T.fx) {
        // the label (and its effect) can follow the line colour or have its own
        const same = !d.tcol;
        h += '<div class="pp-h">' + esc(t('labelCol')) + '</div><div class="pp-chips"><button type="button" data-ptc="" class="' + (same ? 'on' : '') + '">' + esc(t('sameCol')) + '</button></div>';
        h += '<div class="pp-sub">' + esc(t('luxCol')) + '</div><div class="pp-pal lux">' + LUX_COL.map(c => '<button type="button" data-ptc="' + c + '" style="background:' + c + '" class="' + (d.tcol === c ? 'on' : '') + '" aria-label="' + c + '"></button>').join('') + '</div>';
        h += '<div class="pp-pal">' + PALETTE.map(c => '<button type="button" data-ptc="' + c + '" style="background:' + c + '" class="' + (d.tcol === c ? 'on' : '') + '" aria-label="' + c + '"></button>').join('') +
          '<label class="pp-custom" title="' + esc(t('customColor')) + '"><input type="color" data-ptci value="' + (isHex(d.tcol) ? d.tcol : (isHex(d.color) ? d.color : '#ffffff')) + '">' + svg('palette') + '</label></div>';
      }
      if (T.fill) {
        const fc = d.fill || col;
        h += '<div class="pp-h">' + esc(t('fillH')) + '</div><div class="pp-pal">' + PALETTE.map(c => '<button type="button" data-pf="' + c + '" style="background:' + c + '" class="' + (fc === c ? 'on' : '') + '" aria-label="' + c + '"></button>').join('') + '</div>' +
          '<div class="set-row"><span>' + esc(t('fillA')) + '</span><input type="range" min="0" max="0.6" step="0.02" value="' + (d.fa != null ? d.fa : (d.type === 'rect' ? 0.14 : 0.08)) + '" data-fa></div>';
      }
      if (T.fx) {
        const fx = fxKey(d.fx) || (d.type === 'plabel' ? 'glow' : 'none');
        const lc = d.tcol || (isHex(d.color) ? d.color : '#d1d4dc');
        h += '<div class="pp-h">' + esc(t('fxH')) + '</div><div class="fx-grid">' + FX_LIST.map(k =>
          '<button type="button" data-fx="' + k + '" class="fx-tile' + (fx === k ? ' on' : '') + '" style="--fc:' + lc + ';--fi:' + icText(lc) + '"><i class="fxp fx-' + k + '">1,234.5</i><span>' + esc(t('fx' + k[0].toUpperCase() + k.slice(1))) + '</span></button>').join('') + '</div>';
      }
    } else if (D.panel === 'text') {
      const presets = T.presets === 'hl' ? HL_PRESETS : T.presets === 'zone' ? ZONE_PRESETS : T.presets === 'pl' ? PL_PRESETS : TEXT_PRESETS.map(x => ({ t: x }));
      h += '<div class="pp-h">' + esc(t('pbText')) + '</div><div class="pp-text"><input type="text" maxlength="80" data-pp="text" value="' + esc(d.text || '') + '" placeholder="' + esc(t('textPh')) + '"><button type="button" data-pp="clear" aria-label="clear">' + svg('close') + '</button></div>';
      h += '<div class="pp-h">' + esc(t('presets')) + '</div><div class="pp-chips">' + presets.map(p =>
        '<button type="button" data-ptx="' + esc(p.t) + '"' + (p.c ? ' data-pcol="' + p.c + '"' : '') + (p.pc ? ' data-ppc="' + p.pc + '"' : '') + ' class="' + (d.text === p.t ? 'on' : '') + '">' + (p.c ? '<i style="background:' + p.c + '"></i>' : '') + esc(p.t) + '</button>').join('') + '</div>';
    } else if (D.panel === 'levels') {
      const kind = T.fib;
      FIB_GROUPS.forEach(gr => {
        const list = FIB_PRESETS.filter(p => p.for === kind && p.g === gr.k);
        if (!list.length) return;
        h += '<div class="pp-h fg-' + gr.k + '">' + esc(t(kind === 'time' ? 'presets' : gr.w)) + '</div><div class="pp-chips">' + list.map(p => '<button type="button" data-lvp="' + p.id + '" class="' + (d.purpose === p.id ? 'on' : '') + '">' + esc(t(p.w)) + '</button>').join('') + '</div>';
      });
      h += '<div class="pp-h">' + esc(t('levelsH')) + '</div><div class="pp-lv">' + (d.lv || []).map((l, i) =>
        '<label class="lv-row"><input type="checkbox" data-lvon="' + i + '"' + (l.on ? ' checked' : '') + '><i style="background:' + fibColor(d, l.v) + '"></i><input type="number" step="0.001" data-lvv="' + i + '" value="' + l.v + '"></label>').join('') +
        '<button type="button" class="lv-add" data-lvadd>' + svg('plus') + esc(t('addLevel')) + '</button></div>';
      {
        const steps = fibSteps(d.type, d.purpose);
        h += '<div class="pp-h">' + esc(t('fibHowH')) + '</div><ol class="fib-steps">' + steps.map(s => '<li>' + esc(tn(s)) + '</li>').join('') + '</ol>';
        if (d.purpose && FIB_MAP[d.purpose]) h += '<button type="button" class="pp-wide" data-fauto="1">' + svg('autowave') + esc(t('fibAuto')) + '</button>';
      }
      if (d.purpose && FIB_PURPOSE[d.purpose]) {
        const fp = FIB_PURPOSE[d.purpose];
        h += '<div class="pp-h">' + esc(t('fpurH')) + '</div><div class="pp-guide"><div class="g-row info">' + svg('info') + '<span>' + esc(tn(fp)) + '<br><small>' + esc(t('fpurHow', { h: tn(fp.h) })) + '</small></span></div>';
        const lastPx = bars.length ? bars[bars.length - 1].close : NaN;
        let v = NaN;
        if (kind === 'retr') v = (lastPx - d.pts[1].p) / ((d.pts[0].p - d.pts[1].p) || 1e-12);
        else if (d.pts.length >= 3) v = (lastPx - d.pts[2].p) / ((d.pts[1].p - d.pts[0].p) || 1e-12);
        if (isFinite(v)) h += '<div class="g-row ok">' + svg('target') + '<span>' + esc(t('fpurNow', { x: (v * 100).toFixed(1) + '% (' + v.toFixed(3) + ')' })) + '</span></div>';
        h += '</div>';
      }
      const fo = d.fo || {};
      const opt = (k, label, def) => '<button type="button" data-fo="' + k + '" class="' + ((fo[k] == null ? def : fo[k]) ? 'on' : '') + '">' + esc(label) + '</button>';
      if (kind === 'time') {
        h += '<div class="pp-h">' + esc(t('options')) + '</div><div class="pp-chips">' + opt('date', t('foDate'), true) + opt('trend', t('foTrend'), true) + '</div><div class="pp-note">' + esc(t('tzHow')) + '</div>';
      } else {
        const lp = fo.lp || (kind === 'ext' ? 'r' : 'l');
        h += '<div class="pp-h">' + esc(t('foLp')) + '</div><div class="pp-seg">' + ['l', 'c', 'r'].map(k => '<button type="button" data-fol="' + k + '" class="' + (lp === k ? 'on' : '') + '">' + esc(t('lp' + k.toUpperCase())) + '</button>').join('') + '</div>';
        h += '<div class="pp-h">' + esc(t('options')) + '</div><div class="pp-chips">' + opt('price', t('foPrice'), true) + opt('pct', t('foPct'), false) + opt('extL', t('foExtL'), false) + opt('ext', t('foExtR'), false) +
          opt('fill', t('foFill'), true) + opt('trend', t('foTrend'), true) + (kind === 'retr' ? opt('rev', t('foRev'), false) : '') + opt('snap', t('foSnap'), true) + '</div>';
      }
    } else if (D.panel === 'deg') {
      h += degHTML('pp', d);
    } else if (D.panel === 'tpl') {
      h += '<div class="pp-h">' + esc(t('tplPick', { n: t(T.w) })) + '</div>' + tplCardsHTML(d.type, 'data-tp', d.tpl);
      h += '<div class="mm-h">' + esc(t('saveTpl')) + '</div><div class="pp-text tpl-save"><input type="text" maxlength="40" data-tname placeholder="' + esc(t('tplNamePh')) + '"><button type="button" data-tsave aria-label="' + esc(t('saveTpl')) + '">' + svg('plus') + '</button></div>';
    } else if (D.panel === 'chan') {
      // 3.9: which impulse channels to draw
      // default = all three; "off" (d.choff) hides them even while the count is picked
      const on = k => !d.choff && (!d.chs || d.chs.indexOf(k) >= 0);
      const C = [['a', 'efCh02', '#a78bfa'], ['b', 'efCh13', '#f59e0b'], ['c', 'efCh24', '#22d3ee']];
      h += '<div class="pp-h">' + esc(t('chanPick')) + '</div><div class="pp-chips pp-chan">' +
        '<button type="button" data-chs="all" class="' + (!d.choff && !d.chs ? 'on' : '') + '">' + esc(t('chanAll')) + '</button>' +
        C.map(c => '<button type="button" data-chs="' + c[0] + '" class="' + (on(c[0]) ? 'on' : '') + '" style="--cc:' + c[2] + '"><i></i>' + esc(t(c[1])) + '</button>').join('') +
        '<button type="button" data-chs="off" class="' + (d.choff ? 'on' : '') + '">' + esc(t('chanOff')) + '</button></div>' +
        '<div class="pp-note">' + esc(t('chanNote')) + '</div>';
    } else if (D.panel === 'guide') {
      const A = ewAnalyze(d);
      h += '<div class="pp-h">' + esc(A.name) + '</div><div class="pp-guide">' + (A.rows.length ? A.rows.map(r =>
        '<div class="g-row ' + r.cls + '">' + svg(r.cls === 'ok' ? 'check' : r.cls === 'bad' ? 'warn' : 'info') + '<span>' + esc(r.txt) + '</span></div>').join('') : '<div class="pp-note">' + esc(t('gMore')) + '</div>') + '</div>';
      h += '<div class="pp-chips"><button type="button" data-gpin class="' + (d.guide ? 'on' : '') + '">' + svg('guide') + esc(t('gPin')) + '</button><button type="button" data-gall class="' + (ST.ewGuide ? 'on' : '') + '">' + esc(t('ewGuideAll')) + '</button></div>';
      h += '<div class="pp-note">' + esc(t('gNote')) + '</div>';
    } else if (D.panel === 'vis') {
      const v = d.vis || { min: TF_IDS[0], max: TF_IDS[TF_IDS.length - 1] };
      h += '<div class="pp-h">' + esc(t('visFrom')) + '</div><div class="pp-chips">' + TF_IDS.map(id => '<button type="button" data-vmin="' + id + '" class="' + (v.min === id ? 'on' : '') + '">' + id + '</button>').join('') + '</div>';
      h += '<div class="pp-h">' + esc(t('visTo')) + '</div><div class="pp-chips">' + TF_IDS.map(id => '<button type="button" data-vmax="' + id + '" class="' + (v.max === id ? 'on' : '') + '">' + id + '</button>').join('') + '</div>';
      h += '<div class="pp-chips"><button type="button" data-vall class="' + (!d.vis ? 'on' : '') + '">' + esc(t('tplAll')) + '</button></div><div class="pp-note">' + esc(t('visNote', { tf: ST.tf })) + '</div>';
    }
    const was = pan.hidden ? '' : pan.dataset.open;
    pan.innerHTML = h;
    pan.hidden = !h;
    // a panel that was just opened (or switched) starts at its top
    const now = d.id + ':' + D.panel;
    if (was !== now) pan.scrollTop = 0;
    pan.dataset.open = now;
  }
  function propUndo(d) {
    const key = d.id + ':' + D.panel;
    if (panelUndoKey !== key) { pushUndo(); panelUndoKey = key; }
  }
  function onPropBar(e) {
    const b = e.target.closest('[data-pb]');
    if (!b) return;
    const d = findD(D.sel);
    if (!d) return;
    const k = b.dataset.pb;
    const panels = ['color', 'text', 'levels', 'deg', 'guide', 'vis', 'tpl'];
    if (k === 'focus') { D.efHide = null; ST.ewFocus = ST.ewFocus === false; saveState(false); Island.flash('focus', t(ST.ewFocus ? 'efOn' : 'efOff'), { ms: 1200 }); renderProps(); D.ver++; return; }
    if (k === 'chan') { D.panel = D.panel === 'chan' ? null : 'chan'; renderProps(); return; }
    if (k === 'chanOld') {
      pushUndo();
      d.chan = !d.chan;
      d.updated = Date.now();
      changed();
      Island.flash('info', t('chanBtn') + ': ' + t(d.chan ? 'chanOn' : 'chanOff'), { ms: 1300 });
      return;
    }
    if (k === 'tri') {
      pushUndo();
      const cur = d.tl === false || d.tl === 'off' ? 'off' : d.tl === 'ext' ? 'ext' : 'short';
      d.tl = cur === 'short' ? 'ext' : cur === 'ext' ? 'off' : 'short';
      d.updated = Date.now();
      changed();
      Island.flash('info', t('triLinesM', { m: t(d.tl === 'off' ? 'triOff' : d.tl === 'ext' ? 'triExt' : 'triShort') }), { ms: 1500 });
      return;
    }
    if (k === 'lines') { pushUndo(); d.ln = EW_LINES[(EW_LINES.indexOf(d.ln || 'solid') + 1) % EW_LINES.length]; d.updated = Date.now(); changed(); Island.flash('lines', t('pbLines') + ': ' + t('ln' + d.ln[0].toUpperCase() + d.ln.slice(1)), { ms: 1100 }); return; }
    if (panels.indexOf(k) >= 0) { D.panel = D.panel === k ? null : k; panelUndoKey = ''; renderProps(); if (k === 'text' && D.panel) setTimeout(() => { const i = $('#propPanel input[data-pp="text"]'); if (i && !isPhone()) i.focus(); }, 50); return; }
    if (k === 'close') { D.sel = null; D.panel = null; renderProps(); D.ver++; return; }
    if (k === 'del') { deleteDrawing(d.id); return; }
    if (k === 'clone') { cloneDrawing(d.id); return; }
    pushUndo();
    if (k === 'width') { const ws = [0.5, 1, 1.5, 2, 3, 4]; d.width = ws[(ws.indexOf(d.width) + 1) % ws.length]; }
    else if (k === 'size') { const fs = [11, 13, 16, 20, 26]; d.fs = fs[(fs.indexOf(d.fs) + 1) % fs.length]; }
    else if (k === 'dash') d.dash = ((d.dash || 0) + 1) % 3;
    else if (k === 'ext') d.ext = !d.ext;
    else if (k === 'arrowhead') d.arrow = !d.arrow;
    else if (k === 'lock') { d.locked = !d.locked; Island.flash(d.locked ? 'lock' : 'unlock', t(d.locked ? 'islDrLocked' : 'islDrUnlocked'), { ms: 1200 }); }
    else if (k === 'hide') { d.hidden = true; D.sel = null; D.panel = null; Island.flash('eyeoff', t('islHidden'), { ms: 1200 }); }
    d.updated = Date.now();
    changed();
  }
  function onPropPanelClick(e) {
    const d = findD(D.sel);
    if (!d) return;
    const del = e.target.closest('[data-tdel]');
    if (del) {
      e.stopPropagation();
      ST.myTpl[d.type] = (ST.myTpl[d.type] || []).filter(x => x.id !== del.dataset.tdel);
      if (ST.tdef[d.type] === del.dataset.tdel) delete ST.tdef[d.type];
      saveState(false);
      renderProps();
      return;
    }
    const dp = e.target.closest('[data-dp]');
    if (dp) { e.stopPropagation(); degPick(dp.dataset.dp, d, $('#propPanel [data-tname]')); return; }
    const b = e.target.closest('button');
    if (!b) return;
    const ds = b.dataset;
    if (ds.tp != null) {
      propUndo(d);
      if (!ds.tp) { const st = defStyle(d.type, d.deg); d.color = st.color; d.width = st.width; d.dash = st.dash; ['fill', 'fa', 'tcol', 'tpl'].forEach(k => { delete d[k]; }); if (d.type === 'plabel') d.fx = 'glow'; else delete d.fx; delete ST.tdef[d.type]; }
      else { const tp = findTpl(d.type, ds.tp); if (tp) { applyTpl(d, tp); ST.tdef[d.type] = tp.id; Island.flash('tpl', t('tplApplied', { n: tplName(tp) }), { ms: 1200 }); } }
      saveState(false);
    } else if (b.hasAttribute('data-tsave')) {
      const inp = $('#propPanel [data-tname]');
      const nm = ((inp && inp.value) || '').trim() || (d.text || t(TOOLS[d.type].w));
      const tp = { id: uid(), nm: nm.slice(0, 40), st: cleanStyle(styleOf(d), d.type) };
      ST.myTpl[d.type] = (ST.myTpl[d.type] || []).concat([tp]).slice(-24);
      d.tpl = tp.id;
      ST.tdef[d.type] = tp.id;
      saveState(false);
      Island.flash('check', t('tplSaved', { n: tp.nm }), { ms: 1500 });
    } else if (ds.pf) { propUndo(d); d.fill = ds.pf; }
    else if (ds.fx) { propUndo(d); d.fx = ds.fx; }
    else if (ds.pc) { propUndo(d); d.color = ds.pc; }
    else if (ds.ptc != null) { propUndo(d); if (ds.ptc) d.tcol = ds.ptc; else delete d.tcol; }
    else if (ds.ptx != null) {
      propUndo(d);
      d.text = ds.ptx;
      if (ds.pcol) d.color = ds.pcol;
      if (ds.ppc) d.tcol = ds.ppc; else delete d.tcol;
    } else if (ds.pp === 'clear') { propUndo(d); delete d.text; }
    else if (ds.lvp) { propUndo(d); d.lv = presetLevels(ds.lvp, d.lv); d.purpose = ds.lvp; ST.fibPre[d.type] = ds.lvp; saveState(false); }
    else if (ds.fauto) { fibAutoPlace(d.type, d.purpose, d); renderPropPanel(); return; }
    else if (b.hasAttribute('data-lvadd')) {
      propUndo(d);
      const vals = (d.lv || []).map(l => l.v);
      let v = 1.5;
      while (vals.indexOf(v) >= 0) v = Math.round((v + 0.1) * 1000) / 1000;
      d.lv = (d.lv || []).concat([{ v, on: true }]).sort((a, c) => a.v - c.v);
    } else if (ds.fo) {
      propUndo(d);
      d.fo = Object.assign({ price: true, pct: false, ext: false, fill: true, rev: false }, d.fo);
      const def = ds.fo === 'trend' || ds.fo === 'date' || ds.fo === 'snap';
      d.fo[ds.fo] = !(d.fo[ds.fo] == null ? def : d.fo[ds.fo]);
    } else if (ds.fol) { propUndo(d); d.fo = Object.assign({ price: true, pct: false, ext: false, fill: true, rev: false }, d.fo); d.fo.lp = ds.fol; }
    else if (ds.deg) {
      propUndo(d);
      const old = d.deg;
      d.deg = ds.deg;
      if (!d.color || d.color === (DEG[old] || DEG.int).col) d.color = DEG[d.deg].col;
    } else if (ds.tpl) {
      propUndo(d);
      if (ds.tpl === 'all') delete d.vis;
      else {
        const w = WTPL.find(x => x.id === ds.tpl);
        d.deg = w.deg;
        d.color = DEG[w.deg].col;
        d.vis = { min: '1m', max: w.id };
      }
    } else if (b.dataset.chs) {
      propUndo(d);
      const v = b.dataset.chs;
      if (v === 'all') { d.chan = true; delete d.chs; delete d.choff; }
      else if (v === 'off') { d.chan = false; d.choff = true; delete d.chs; }
      else {
        let s = d.choff ? '' : (d.chs || 'abc');
        s = s.indexOf(v) >= 0 ? s.replace(v, '') : s + v;
        s = ['a', 'b', 'c'].filter(k => s.indexOf(k) >= 0).join('');
        if (!s) { d.chan = false; d.choff = true; delete d.chs; }
        else { d.chan = true; delete d.choff; if (s === 'abc') delete d.chs; else d.chs = s; }
      }
    } else if (b.hasAttribute('data-gpin')) { propUndo(d); d.guide = !d.guide; }
    else if (b.hasAttribute('data-gall')) { ST.ewGuide = !ST.ewGuide; saveState(false); D.ver++; renderProps(); return; }
    else if (ds.vmin || ds.vmax) {
      propUndo(d);
      const v = d.vis ? Object.assign({}, d.vis) : { min: TF_IDS[0], max: TF_IDS[TF_IDS.length - 1] };
      if (ds.vmin) v.min = ds.vmin;
      if (ds.vmax) v.max = ds.vmax;
      if (TF_IDS.indexOf(v.min) > TF_IDS.indexOf(v.max)) { if (ds.vmin) v.max = v.min; else v.min = v.max; }
      d.vis = (v.min === TF_IDS[0] && v.max === TF_IDS[TF_IDS.length - 1]) ? undefined : v;
      if (!d.vis) delete d.vis;
    } else if (b.hasAttribute('data-vall')) { propUndo(d); delete d.vis; }
    else return;
    d.updated = Date.now();
    changed();
  }
  let ppTimer = 0;
  function T2(d) { return (TOOLS[d.type] || {}).fib; }
  function onPropPanelInput(e) {
    const d = findD(D.sel);
    if (!d) return;
    const el = e.target;
    if (el.matches('[data-pp="text"]')) {
      propUndo(d);
      d.text = el.value.slice(0, 80);
      if (!d.text) delete d.text;
      d.updated = Date.now();
      D.ver++;
      clearTimeout(ppTimer);
      ppTimer = setTimeout(() => { saveState(false); renderHomeFeed(); }, 400);
      return;
    }
    if (el.matches('[data-fa]')) { propUndo(d); d.fa = +el.value; d.updated = Date.now(); D.ver++; clearTimeout(ppTimer); ppTimer = setTimeout(() => saveState(false), 400); return; }
    if (el.matches('[data-tname]')) return;
    if (el.matches('[data-ptci]')) { propUndo(d); d.tcol = el.value; d.updated = Date.now(); D.ver++; saveState(false); return; }
    if (el.matches('[data-pci]')) { propUndo(d); d.color = el.value; d.updated = Date.now(); D.ver++; saveState(false); const sw = $('#propBar .pb-sw'); if (sw) sw.style.background = el.value; return; }
    if (el.matches('[data-lvon]')) { propUndo(d); d.lv[+el.dataset.lvon].on = el.checked; d.updated = Date.now(); D.ver++; saveState(false); return; }
    if (el.matches('[data-lvv]')) {
      const v = +el.value;
      if (!isFinite(v) || v < -5 || v > (T2(d) === 'time' ? 500 : 20)) return;
      propUndo(d);
      d.lv[+el.dataset.lvv].v = Math.round(v * 10000) / 10000;
      d.updated = Date.now();
      D.ver++;
      clearTimeout(ppTimer);
      ppTimer = setTimeout(() => saveState(false), 400);
    }
  }

  // ---------- menu ----------
  const MI = {
    export: '<path d="M12 15V3M7 8l5-5 5 5"/><path d="M5 13v6a2 2 0 002 2h10a2 2 0 002-2v-6"/>',
    import: '<path d="M12 3v12M7 10l5 5 5-5"/><path d="M5 13v6a2 2 0 002 2h10a2 2 0 002-2v-6"/>',
    lang: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 010 18M12 3a14 14 0 000 18"/>',
    install: '<rect x="7" y="2" width="10" height="20" rx="2.5"/><path d="M11 18h2"/>',
    update: '<path d="M20 11a8 8 0 10-2.3 5.7"/><path d="M20 4v7h-7"/>',
    data: '<ellipse cx="12" cy="6" rx="8" ry="3"/><path d="M4 6v6c0 1.7 3.6 3 8 3s8-1.3 8-3V6M4 12v6c0 1.7 3.6 3 8 3s8-1.3 8-3v-6"/>',
    look: ICON.palette,
    clear: ICON.trash
  };
  let deferredPrompt = null, menuInstallOpen = false, menuClearArm = 0;
  function menuItem(k, title, desc, extra) {
    return '<button type="button" class="menu-item" data-m="' + k + '"><span class="mi"><svg viewBox="0 0 24 24" aria-hidden="true">' + MI[k] + '</svg></span><span class="mt"><b>' + esc(title) + '</b><small>' + esc(desc) + '</small>' + (extra || '') + '</span></button>';
  }
  function renderMenu() {
    let h = '<div class="menu-group">' + esc(t('gFile')) + '</div>';
    h += menuItem('export', t('mExport'), t('mExportD'));
    h += menuItem('import', t('mImport'), t('mImportD'));
    h += '<div class="menu-group">' + esc(t('gView')) + '</div>';
    h += '<div class="menu-item"><span class="mi"><svg viewBox="0 0 24 24" aria-hidden="true">' + MI.lang + '</svg></span><span class="mt"><b>' + esc(t('mLang')) + '</b><small>' + esc(t('mLangD')) + '</small></span>' +
      '<span class="seg2"><button type="button" data-lang="th" class="' + (lang() === 'th' ? 'on' : '') + '">ไทย</button><button type="button" data-lang="en" class="' + (lang() === 'en' ? 'on' : '') + '">EN</button></span></div>';
    h += menuItem('look', t('mLook'), t('mLookD'));
    h += '<div class="menu-group">' + esc(t('gApp')) + '</div>';
    if (isStandalone()) {
      h += menuItem('install', t('mInstalled'), t('mInstalledD'));
    } else {
      const steps = menuInstallOpen ? '<ol class="install-steps">' + (isIOS() ? t('iosSteps') : t('otherSteps')).map(s => '<li>' + esc(s) + '</li>').join('') + '</ol>' : '';
      h += menuItem('install', t('mInstall'), t('mInstallD'), steps);
    }
    h += menuItem('update', t('mUpdate'), t('mUpdateD', { v: APP_VERSION }));
    h += '<div class="menu-group">' + esc(t('gData')) + '</div>';
    h += menuItem('data', t('mData'), t(CFG.PRICE_WORKER ? 'mDataDW' : 'mDataD'));
    h += menuItem('clear', t('mClear'), Date.now() - menuClearArm < 3000 ? t('mClearSure') : t('mClearD'));
    $('#menuList').innerHTML = h;
    $('#aboutNote').innerHTML = esc(t('about', { v: APP_VERSION })) + '<br><a class="attrib" href="https://www.tradingview.com/" target="_blank" rel="noopener">' + esc(t('attrib')) + '</a>';
  }
  function onMenuClick(e) {
    const lb = e.target.closest('[data-lang]');
    if (lb) { setLang(lb.dataset.lang); return; }
    const b = e.target.closest('[data-m]');
    if (!b) return;
    const k = b.dataset.m;
    if (k === 'export') exportLayout();
    else if (k === 'import') $('#fileInput').click();
    else if (k === 'look') { setTab('chart'); setTimeout(() => openSettings('look'), 200); }
    else if (k === 'install') {
      if (isStandalone()) return;
      if (deferredPrompt) {
        deferredPrompt.prompt();
        deferredPrompt.userChoice.finally(() => { deferredPrompt = null; renderMenu(); });
      } else {
        menuInstallOpen = !menuInstallOpen;
        renderMenu();
      }
    } else if (k === 'update') checkUpdate();
    else if (k === 'clear') {
      if (Date.now() - menuClearArm > 3000) {
        menuClearArm = Date.now();
        renderMenu();
        setTimeout(renderMenu, 3100);
        return;
      }
      try { localStorage.removeItem(LS_KEY); localStorage.removeItem(LS_GOLD); } catch (err) { /* ignore */ }
      location.reload();
    }
  }
  function setLang(l) {
    ST.lang = l === 'en' ? 'en' : 'th';
    document.documentElement.lang = ST.lang;
    saveState(false);
    applyI18n();
  }
  function applyI18n() {
    $$('[data-i18n]').forEach(el => { el.textContent = t(el.dataset.i18n); });
    $$('[data-i18n-ph]').forEach(el => { el.placeholder = t(el.dataset.i18nPh); });
    $$('[data-i18n-al]').forEach(el => { el.setAttribute('aria-label', t(el.dataset.i18nAl)); el.title = t(el.dataset.i18nAl); });
    renderChips();
    renderHomeCards();
    renderHomeFeed();
    renderTips();
    renderWatch();
    renderMenu();
    renderTools();
    renderTopbar();
    renderCtabs();
    renderProps();
    if (!$('#sheetInd').hidden) renderInd();
    if (!$('#sheetSet').hidden) renderSettings();
    if (!$('#sheetSearch').hidden) renderSearch();
    renderLegend();
    updateWatermark();
    Island.update();
    D.ver++;
  }

  // ---------- wiring ----------
  function bindUI() {
    $('#tabbar').addEventListener('click', e => {
      const b = e.target.closest('[data-tab]');
      if (b) setTab(b.dataset.tab);
    });
    $('#scrHome').addEventListener('click', e => {
      const go = e.target.closest('[data-go]');
      if (go) {
        if (go.dataset.go === 'chart') setTab('chart');
        if (go.dataset.go === 'wave') openSymbol(ST.symbol, 'ew5');
        if (go.dataset.go === 'file') setTab('menu');
        return;
      }
      const chip = e.target.closest('[data-cat]');
      if (chip) {
        ST.homeCat = chip.dataset.cat;
        saveState(false);
        renderChips();
        renderHomeCards();
        return;
      }
      const card = e.target.closest('[data-sym]');
      if (card) openSymbol(card.dataset.sym);
    });
    $('#watchList').addEventListener('click', e => {
      const r = e.target.closest('[data-sym]');
      if (r) openSymbol(r.dataset.sym);
    });
    $('#btnSearch').addEventListener('click', () => openSearch(false));
    $('#btnSym').addEventListener('click', () => openSearch(false, true));
    SymWheel.init();
    $('#btnTF').addEventListener('click', e => { e.stopPropagation(); openTFMenu(); });
    $('#tfMenu').addEventListener('click', e => { const b = e.target.closest('[data-tfm]'); if (b && !b.disabled) setTF(b.dataset.tfm); });
    $('#btnInd').addEventListener('click', () => { openSheet('sheetInd'); const s = $('#indSearch'); if (s) s.value = ''; renderInd(); });
    $('#btnSet').addEventListener('click', () => openSettings(setTabNow || 'look'));
    $('#btnShare').addEventListener('click', () => Share.open());
    $('#btnProfile').addEventListener('click', openProfile);
    $('#profileBody').addEventListener('input', e => {
      const i = e.target.closest('[data-pfname]');
      if (!i) return;
      ST.profile.name = i.value.slice(0, 40);
      saveState(false);
      renderTopbar();
      const who = $('#profileBody .pf-who b');
      if (who) who.textContent = ST.profile.name || t('pfGuest');
    });
    $('#profileBody').addEventListener('click', e => {
      const lb = e.target.closest('[data-lang]');
      if (lb) { setLang(lb.dataset.lang); renderProfile(); return; }
      const go = e.target.closest('[data-pfgo]');
      if (!go) return;
      const k = go.dataset.pfgo;
      if (k === 'look') { closeSheets(); setTab('chart'); setTimeout(() => openSettings('look'), 200); }
      if (k === 'export') exportLayout();
      if (k === 'import') $('#fileInput').click();
    });
    $('#shareBody').addEventListener('click', e => Share.click(e));
    $('#goLatest').addEventListener('click', () => goLatest());
    $('#selBar').addEventListener('click', e => { const b = e.target.closest('[data-sa]'); if (b) areaAct(b.dataset.sa); });
    $('#focusChip').addEventListener('click', () => endFocus());
    $('#favBar').addEventListener('pointerdown', e => { if (e.target.closest('.fav-grip')) favDrag(e); });
    $('#layGrid').addEventListener('click', e => Layout.click(e));
    $('#searchInput').addEventListener('input', renderSearch);
    $('#searchInput').addEventListener('keydown', e => {
      if (e.key === 'Enter') { const first = $('#searchList [data-sym]'); if (first) openSymbol(first.dataset.sym); }
    });
    $('#searchList').addEventListener('click', e => {
      if (e.target.closest('[data-pvtog]')) { ST.pvShow = !ST.pvShow; saveState(false); renderSearch(); return; }
      const star = e.target.closest('[data-star]');
      if (star) { e.stopPropagation(); toggleWatch(star.dataset.star); return; }
      const r = e.target.closest('[data-sym]');
      if (r) openSymbol(r.dataset.sym);
    });
    $('#searchList').addEventListener('keydown', e => {
      if (e.key !== 'Enter') return;
      const r = e.target.closest('.s-row[data-sym]');
      if (r) openSymbol(r.dataset.sym);
    });
    $('#ctabs').addEventListener('click', e => {
      const x = e.target.closest('[data-ctx]');
      if (x) { e.stopPropagation(); closeCtab(+x.dataset.ctx); return; }
      if (e.target.closest('[data-ctadd]')) { openSearch(true, true); return; }
      if (e.target.closest('[data-ctlay]')) { openSettings('layout'); return; }
      const dsb = e.target.closest('[data-ctset]');
      if (dsb) { if (DsMenu.isOpen()) DsMenu.close(); else DsMenu.open(dsb); return; }
      const b = e.target.closest('[data-ct]');
      if (b) switchCtab(+b.dataset.ct);
    });
    $('#indSearch').addEventListener('input', renderInd);
    $('#indList').addEventListener('click', e => {
      const cr = e.target.closest('[data-icr]');
      if (cr) { const k = cr.dataset.icr; delete ST.ind[k].c; delete ST.ind[k].cu; delete ST.ind[k].cd; saveState(false); if (chart) { buildIndicators(); renderLegend(); D.ver++; } renderInd(); return; }
      const tg = e.target.closest('[data-tg]');
      if (!tg) return;
      const k = tg.dataset.tg;
      ST.ind[k].on = !ST.ind[k].on;
      saveState(false);
      tg.classList.toggle('on', ST.ind[k].on);
      if (chart) { buildIndicators(); renderLegend(); D.ver++; }
    });
    let indColTimer = 0;
    $('#indList').addEventListener('input', e => {
      const ci = e.target.closest('[data-icu], [data-icd], [data-icl]');
      if (ci) {
        const v = ci.value;
        if (ci.dataset.icu) ST.ind[ci.dataset.icu].cu = v;
        else if (ci.dataset.icd) ST.ind[ci.dataset.icd].cd = v;
        else { const [k, j] = ci.dataset.icl.split(':'); const st = ST.ind[k]; st.c = st.c || IND[k].outs.map(() => null); st.c[+j] = v; }
        const sw = ci.parentNode.querySelector('i');
        if (sw) sw.style.background = v;
        saveState(false);
        clearTimeout(indColTimer);
        indColTimer = setTimeout(() => { if (chart) { buildIndicators(); renderLegend(); D.ver++; } }, 120);
        return;
      }
      const inp = e.target.closest('[data-ik]');
      if (inp && inp.value !== '') setIndParam(inp.dataset.ik, inp.dataset.ip, inp.value);
    });
    $('#indList').addEventListener('change', e => {
      const inp = e.target.closest('[data-ik]');
      if (!inp) return;
      setIndParam(inp.dataset.ik, inp.dataset.ip, inp.value);
      inp.value = ST.ind[inp.dataset.ik][inp.dataset.ip];
    });
    $('#sheetSet').addEventListener('click', onSettingsClick);
    $('#sheetSet').addEventListener('input', onSettingsInput);
    $('#scrim').addEventListener('click', () => closeSheets());
    $$('[data-close]').forEach(b => b.addEventListener('click', () => closeSheets()));
    const toolClick = e => {
      const tb = e.target.closest('[data-tool]');
      if (tb) { setTool(D.tool === tb.dataset.tool && tb.dataset.tool !== 'cursor' ? 'cursor' : tb.dataset.tool); return; }
      const cb = e.target.closest('[data-cat]');
      if (cb) {
        const tp = $('#toolPanel');
        if (!tp.hidden && tp.dataset.cat === cb.dataset.cat) closeToolPanel(); else openToolPanel(cb.dataset.cat, cb);
        return;
      }
      const ab = e.target.closest('[data-act]');
      if (ab) toolAct(ab.dataset.act, ab);
    };
    $('#tools').addEventListener('click', toolClick);
    $('#favBar').addEventListener('click', toolClick);
    $('#toolPanel').addEventListener('click', e => {
      const fav = e.target.closest('[data-fav]');
      if (fav) { e.stopPropagation(); toggleFav(fav.dataset.fav); return; }
      const row = e.target.closest('[data-tool]');
      if (row) setTool(row.dataset.tool);
    });
    $('#chartWrap').addEventListener('contextmenu', e => {
      if (D.creating || D.tool !== 'cursor') {
        e.preventDefault();
        if (D.creating) cancelCreate();
        setTool('cursor');
        Island.flash('info', t('cancel'), { ms: 900 });
      }
    });
    $('#drawHint').addEventListener('click', e => {
      const b = e.target.closest('[data-h]');
      if (!b) return;
      const hk = b.dataset.h;
      if (hk === 'cancel') { cancelCreate(); setTool('cursor'); }
      if (hk === 'done') finishCreate();
      if (hk === 'tpl') openMini(b, tplMenuHTML(), pickTpl, 'wide');
      if (hk.indexOf('lk:') === 0 && D.creating && D.creating.link) {
        const base = DEG_ORDER.indexOf(D.creating.link.deg);
        const dk = DEG_ORDER[clamp(base + +hk.slice(3), 0, DEG_ORDER.length - 1)];
        D.creating.obj.deg = dk;
        D.creating.obj.color = DEG[dk].col;
        D.linkUntil = Date.now() + 2500;
        updateHint();
        D.ver++;
      }
      if (hk === 'fpre') {
        const tool = D.tool, kind = TOOLS[tool].fib;
        let mh = '';
        FIB_GROUPS.forEach(gr => {
          const list = FIB_PRESETS.filter(p => p.for === kind && p.g === gr.k);
          if (!list.length) return;
          mh += '<div class="mm-h">' + esc(t(kind === 'time' ? 'presets' : gr.w)) + '</div>' + list.map(p => {
            const fp = FIB_PURPOSE[p.id];
            return '<button type="button" class="mm-r fp-row' + (ST.fibPre[tool] === p.id ? ' on' : '') + '" data-mv="fp:' + p.id + '"><b>' + esc(t(p.w)) + '</b>' + (fp ? '<small>' + esc(tn(fp)) + '</small>' : '') + '</button>';
          }).join('');
        });
        openMini(b, mh, v => { ST.fibPre[tool] = v.slice(3); saveState(false); updateHint(); }, 'wide');
      }
      if (hk === 'fauto') fibAutoPlace(D.tool, ST.fibPre[D.tool]);
      if (hk === 'ttpl') {
        const tool = D.tool;
        openMini(b, '<div class="mm-h">' + esc(t('tplPick', { n: t(TOOLS[tool].w) })) + '</div>' + tplCardsHTML(tool, 'data-mv', ST.tdef[tool], 'tt:'), v => {
          const id = v.slice(3);
          if (id) ST.tdef[tool] = id; else delete ST.tdef[tool];
          saveState(false);
          updateHint();
        }, 'wide');
      }
    });
    $('#miniMenu').addEventListener('click', e => {
      const b = e.target.closest('[data-mv]');
      if (!b) return;
      const fn = miniPick;
      closeMini();
      if (fn) fn(b.dataset.mv);
    });
    $('#scaleBtns').addEventListener('click', e => { const b = e.target.closest('[data-sc]'); if (b) scaleAct(b.dataset.sc); });
    $('#lockChip').addEventListener('click', () => toolAct('lock'));
    $('#propBar').addEventListener('click', onPropBar);
    $('#propPanel').addEventListener('click', onPropPanelClick);
    $('#propPanel').addEventListener('input', onPropPanelInput);
    $('#propPanel').addEventListener('change', onPropPanelInput);
    $('#menuList').addEventListener('click', onMenuClick);
    $('#fileInput').addEventListener('change', e => {
      const f = e.target.files && e.target.files[0];
      if (!f) return;
      const rd = new FileReader();
      rd.onload = () => importLayoutText(String(rd.result || ''));
      rd.onerror = () => Island.flash('warn', t('islBadFile'));
      rd.readAsText(f);
      e.target.value = '';
    });
    document.addEventListener('pointerdown', e => {
      if (!$('#tfMenu').hidden && !e.target.closest('#tfMenu, #btnTF')) closeTFMenu();
      if (!$('#miniMenu').hidden && !e.target.closest('#miniMenu, [data-h="tpl"]')) closeMini();
      if (!$('#toolPanel').hidden && !e.target.closest('#toolPanel, [data-cat], [data-act="all"]')) closeToolPanel();
    }, true);
    document.addEventListener('keydown', e => {
      const typing = e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA');
      if (e.key === 'Escape') {
        if (D.area) { closeArea(); return; }
        if (D.creating) { cancelCreate(); setTool('cursor'); return; }
        if (!$('#miniMenu').hidden) { closeMini(); return; }
        if (!$('#toolPanel').hidden) { closeToolPanel(); return; }
        if (!$('#scrim').hidden) { closeSheets(); return; }
        if (Island.mode === 'full') { Island.close(); return; }
        if (D.panel) { D.panel = null; renderProps(); return; }
        if (D.sel) { D.sel = null; renderProps(); D.ver++; renderTools(); }
        return;
      }
      if (typing) return;
      if (e.key === 'Enter' && D.creating && (D.creating.tool === 'path' || TOOLS[D.creating.tool].ew)) { finishCreate(); return; }
      if ((e.key === 'Delete' || e.key === 'Backspace') && D.sel && ST.tab === 'chart') { e.preventDefault(); deleteSelected(); return; }
      if ((e.metaKey || e.ctrlKey) && (e.key === 'z' || e.key === 'Z') && ST.tab === 'chart') { e.preventDefault(); if (e.shiftKey) redo(); else undo(); return; }
      if ((e.metaKey || e.ctrlKey) && (e.key === 'y' || e.key === 'Y') && ST.tab === 'chart') { e.preventDefault(); redo(); }
    });
    let lastSel = null;
    setInterval(() => { if (D.sel !== lastSel) { lastSel = D.sel; if (ST.tab === 'chart') renderTools(); } }, 300);
    let wasPhone = isPhone();
    window.addEventListener('resize', () => {
      Island.fit();
      placeFavBar();
      D.ver++;
      if (isPhone() !== wasPhone) { wasPhone = isPhone(); renderTools(); closeToolPanel(); updateWatermark(); }
    });
    document.addEventListener('gesturestart', e => e.preventDefault());
    let hiddenAt = 0;
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) { hiddenAt = Date.now(); return; }
      if (hiddenAt && Date.now() - hiddenAt > 60000 && chart && ST.tab === 'chart') loadChart({ keepView: true });
      if (BN.down) bnRetry();
    });
    window.addEventListener('offline', () => { Island.flash('warn', t('islOffline'), { ms: 3000 }); Island.update(); });
    window.addEventListener('online', () => {
      Island.flash('live', t('islOnline'), { ms: 1600 });
      Island.update();
      if (BN.down) bnRetry();
      if (EOD.failed) eodLoad(true).then(eodQuotes).catch(() => {});
      if (chart && ST.tab === 'chart') loadChart({ keepView: true });
    });
    window.addEventListener('pagehide', () => { try { localStorage.setItem(LS_KEY, JSON.stringify(ST)); } catch (e) { /* ignore */ } });
    window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferredPrompt = e; renderMenu(); });
    window.addEventListener('appinstalled', () => { deferredPrompt = null; Island.flash('check', t('islInstalled')); renderMenu(); });
  }

  /* ===================================================================
     9b. VERSION 3 — background art · chart picture (share / save) · several charts on one screen
     =================================================================== */

  // ---------- faint background art behind the candles (stars · galaxy · aurora) ----------
  const BgFx = {
    cv: null, ctx: null, stars: [], raf: 0, last: 0, w: 0, h: 0, dpr: 1, kind: '',
    reduced() { try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } },
    start() {
      this.cv = this.cv || $('#bgfx');
      if (!this.cv) return;
      this.ctx = this.ctx || this.cv.getContext('2d');
      cancelAnimationFrame(this.raf);
      this.raf = 0;
      this.kind = ST.bgArt;
      this.size();
      if (this.kind === 'none') { this.ctx.clearRect(0, 0, this.cv.width, this.cv.height); return; }
      this.seed();
      this.draw(performance.now());
      if (!this.reduced()) this.loop();
    },
    size() {
      const r = $('#chartWrap').getBoundingClientRect();
      this.dpr = Math.min(2, window.devicePixelRatio || 1);
      this.w = Math.max(1, r.width);
      this.h = Math.max(1, r.height);
      this.cv.width = Math.round(this.w * this.dpr);
      this.cv.height = Math.round(this.h * this.dpr);
      this.cv.style.width = this.w + 'px';
      this.cv.style.height = this.h + 'px';
    },
    seed() {
      const rnd = mulberry(1234567);
      const n = Math.round(clamp(this.w * this.h / (this.kind === 'galaxy' ? 2600 : 4200), 40, 420));
      this.stars = [];
      for (let i = 0; i < n; i++) {
        let x = rnd() * this.w, y = rnd() * this.h;
        if (this.kind === 'galaxy' && rnd() < 0.55) {
          // a soft band across the sky
          const u = rnd();
          x = u * this.w;
          y = this.h * (0.72 - 0.42 * u) + (rnd() - 0.5) * this.h * 0.22;
        }
        const tint = rnd();
        this.stars.push({ x, y, r: 0.3 + rnd() * rnd() * 1.1, a: 0.1 + rnd() * 0.38, sp: 0.4 + rnd() * 1.6, ph: rnd() * 6.28,
          c: tint < 0.12 ? '200,215,255' : tint < 0.2 ? '255,230,190' : '255,255,255' });
      }
    },
    loop() {
      const step = now => {
        this.raf = requestAnimationFrame(step);
        if (ST.tab !== 'chart' || document.hidden || now - this.last < 50) return;
        this.last = now;
        this.draw(now);
      };
      this.raf = requestAnimationFrame(step);
    },
    draw(now) {
      const c = this.ctx, tm = now / 1000;
      c.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      c.clearRect(0, 0, this.w, this.h);
      if (this.kind === 'galaxy') {
        const g1 = c.createRadialGradient(this.w * 0.62, this.h * 0.38, 0, this.w * 0.62, this.h * 0.38, this.w * 0.55);
        g1.addColorStop(0, 'rgba(124,77,255,.10)');
        g1.addColorStop(0.5, 'rgba(38,198,218,.035)');
        g1.addColorStop(1, 'rgba(0,0,0,0)');
        c.fillStyle = g1;
        c.fillRect(0, 0, this.w, this.h);
      } else if (this.kind === 'aurora') {
        for (let k = 0; k < 3; k++) {
          const y0 = this.h * (0.16 + k * 0.09) + Math.sin(tm * 0.25 + k) * 14;
          const gr = c.createLinearGradient(0, y0 - 60, 0, y0 + 80);
          const col = k === 0 ? '34,171,148' : k === 1 ? '38,198,218' : '139,92,246';
          gr.addColorStop(0, 'rgba(' + col + ',0)');
          gr.addColorStop(0.5, 'rgba(' + col + ',.07)');
          gr.addColorStop(1, 'rgba(' + col + ',0)');
          c.fillStyle = gr;
          c.beginPath();
          c.moveTo(0, y0);
          for (let x = 0; x <= this.w + 40; x += 40) c.lineTo(x, y0 + Math.sin(x / 140 + tm * 0.4 + k * 2) * 22);
          c.lineTo(this.w, y0 + 120);
          c.lineTo(0, y0 + 120);
          c.closePath();
          c.fill();
        }
      }
      const still = this.reduced();
      for (const s of this.stars) {
        const a = still ? s.a : s.a * (0.55 + 0.45 * Math.sin(tm * s.sp + s.ph));
        c.fillStyle = 'rgba(' + s.c + ',' + a.toFixed(3) + ')';
        c.beginPath();
        c.arc(s.x, s.y, s.r, 0, 6.2832);
        c.fill();
      }
    }
  };
  function mulberry(a) {
    return function () {
      a |= 0; a = a + 0x6D2B79F5 | 0;
      let t2 = Math.imul(a ^ a >>> 15, 1 | a);
      t2 = t2 + Math.imul(t2 ^ t2 >>> 7, 61 | t2) ^ t2;
      return ((t2 ^ t2 >>> 14) >>> 0) / 4294967296;
    };
  }

  // ---------- chart picture: a framed, premium-looking image of the chart, ready to save or share ----------
  const Share = {
    busy: false, url: '', blob: null, timer: 0,
    open() {
      if (!chart || !bars.length) return;
      openSheet('sheetShare');
      this.render();
      this.make();
    },
    render() {
      const o = ST.share;
      const chip = (k, v, on, label) => '<button type="button" class="chip2' + (on ? ' on' : '') + '" data-sh="' + k + ':' + v + '">' + label + '</button>';
      let h = '<div class="sh-pv" id="shPv"><span class="sh-wait">' + esc(t('shMaking')) + '</span></div>';
      h += '<div class="set-sec"><div class="set-h">' + esc(t('shTheme')) + '</div><div class="sh-themes">' + Object.keys(SHARE_THEMES).map(k => {
        const T = SHARE_THEMES[k];
        const bg = k === 'asis' ? (ST.look.bgMode === 'gradient' ? 'linear-gradient(' + ST.look.bg1 + ',' + ST.look.bg2 + ')' : ST.look.bg1) : 'linear-gradient(' + T.bg1 + ',' + T.bg2 + ')';
        const ink = k === 'asis' ? ST.look.up : T.up;
        return '<button type="button" class="sh-th' + (o.theme === k ? ' on' : '') + '" data-sh="theme:' + k + '"><i style="background:' + bg + '"><svg viewBox="0 0 24 24"><path d="M6 6v12M4.5 9H6M6 15h1.5M12 4v14M10.5 7H12M12 13h1.5M18 8v10M16.5 11H18M18 15h1.5" stroke="' + ink + '"/></svg></i><span>' + esc(t(T.w)) + '</span></button>';
      }).join('') + '</div></div>';
      h += '<div class="set-sec"><div class="set-h">' + esc(t('shWhat')) + '</div><div class="chips2">' +
        chip('ind', !o.ind, o.ind, esc(t('shInd'))) + chip('draw', !o.draw, o.draw, esc(t('shDraw'))) + chip('head', !o.head, o.head, esc(t('shHead'))) + '</div></div>';
      h += '<div class="set-sec"><div class="set-h">' + esc(t('shRatio')) + '</div><div class="chips2">' +
        ['auto', 'wide', 'sq', 'story'].map(k => chip('ratio', k, o.ratio === k, esc(t(k === 'auto' ? 'shAuto' : k === 'wide' ? 'shWide' : k === 'sq' ? 'shSq' : 'shStory')))).join('') + '</div></div>';
      const canShare = !!(navigator.canShare && window.File);
      const canCopy = !!(navigator.clipboard && window.ClipboardItem);
      h += '<div class="sh-act"><button type="button" class="pri" data-sh="go:save">' + svg('export') + esc(t('shSave')) + '</button>' +
        (canShare ? '<button type="button" data-sh="go:share">' + svg('share') + esc(t('shShare')) + '</button>' : '') +
        (canCopy ? '<button type="button" data-sh="go:copy">' + svg('copy') + esc(t('shCopy')) + '</button>' : '') + '</div>';
      h += '<div class="pp-note">' + esc(t('shNote')) + '</div>';
      $('#shareBody').innerHTML = h;
    },
    click(e) {
      const b = e.target.closest('[data-sh]');
      if (!b) return;
      const v = b.dataset.sh, i = v.indexOf(':');
      const k = v.slice(0, i), val = v.slice(i + 1);
      if (k === 'go') { this.out(val); return; }
      if (k === 'theme' || k === 'ratio') ST.share[k] = val;
      else ST.share[k] = val === 'true';
      saveState(false);
      this.render();
      clearTimeout(this.timer);
      this.timer = setTimeout(() => this.make(), 60);
    },
    async make() {
      if (this.busy) { this.again = true; return; }
      this.busy = true;
      try {
        const cnv = await this.build(ST.share);
        await new Promise(res => cnv.toBlob(b => { this.blob = b; res(); }, 'image/png'));
        if (this.url) URL.revokeObjectURL(this.url);
        this.url = URL.createObjectURL(this.blob);
        const pv = $('#shPv');
        if (pv) pv.innerHTML = '<img alt="" src="' + this.url + '">';
      } catch (err) {
        if (window.console) console.warn('[SPACEZ] picture', err);
        const pv = $('#shPv');
        if (pv) pv.innerHTML = '<span class="sh-wait">' + esc(t('shFail')) + '</span>';
      } finally {
        this.busy = false;
        if (this.again) { this.again = false; this.make(); }
      }
    },
    fileName() {
      const d = new Date();
      return 'SPACEZ-' + ST.symbol + '-' + ST.tf + '-' + d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate()) + '-' + pad(d.getHours()) + pad(d.getMinutes()) + '.png';
    },
    async out(how) {
      if (!this.blob) { await this.make(); if (!this.blob) return; }
      const name = this.fileName();
      if (how === 'copy') {
        try { await navigator.clipboard.write([new ClipboardItem({ 'image/png': this.blob })]); Island.flash('copy', t('shCopied'), { ms: 1400 }); } catch (e) { Island.flash('warn', t('shFail'), { ms: 1600 }); }
        return;
      }
      if (how === 'share') {
        try {
          const file = new File([this.blob], name, { type: 'image/png' });
          if (navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: name }); return; }
        } catch (e) { if (e && e.name === 'AbortError') return; }
      }
      const a = document.createElement('a');
      a.href = this.url;
      a.download = name;
      document.body.appendChild(a);
      a.click();
      setTimeout(() => a.remove(), 800);
      Island.flash('check', t('shDone'), { ms: 1400 });
    },
    // the chart in the chosen theme → screenshot → drawings on top (recoloured for a light page) → framed picture
    async build(o) {
      const th = SHARE_THEMES[o.theme] || SHARE_THEMES.pro;
      const asis = o.theme === 'asis';
      const prevMain = mainS.options();
      const keys = ['upColor', 'downColor', 'borderUpColor', 'borderDownColor', 'wickUpColor', 'wickDownColor', 'color', 'lineColor', 'topColor', 'bottomColor', 'priceLineColor'];
      const keep = {};
      keys.forEach(k => { if (k in prevMain) keep[k] = prevMain[k]; });
      const raf = () => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
      if (!asis) {
        const gridC = th.light ? 'rgba(0,0,0,.06)' : 'rgba(255,255,255,.045)';
        chart.applyOptions({ layout: { background: { type: LW.ColorType.Solid, color: 'rgba(0,0,0,0)' }, textColor: th.text }, grid: { vertLines: { visible: false }, horzLines: { visible: true, color: gridC } } });
        const up = th.up, dn = th.dn, sc = {};
        if ('upColor' in keep) { sc.upColor = ST.ctype === 'hollow' ? 'rgba(0,0,0,0)' : up; sc.downColor = (ST.ctype === 'candles' || ST.ctype === 'ha') && up === dn ? th.bg1 : dn; }
        if ('borderUpColor' in keep) { sc.borderUpColor = up; sc.borderDownColor = dn; sc.wickUpColor = up; sc.wickDownColor = dn; }
        if ('color' in keep && ST.ctype !== 'baseline') sc.color = up;
        if ('lineColor' in keep) { sc.lineColor = up; sc.topColor = rgba(th.light ? '#111418' : '#ffffff', 0.18); sc.bottomColor = 'rgba(0,0,0,0)'; }
        sc.priceLineColor = th.light ? 'rgba(0,0,0,.35)' : 'rgba(255,255,255,.4)';
        mainS.applyOptions(sc);
        if (watermark) { try { watermark.applyOptions({ visible: false }); } catch (e) { /* ignore */ } }
      }
      await raf();
      let shot;
      try { shot = chart.takeScreenshot(); } finally {
        if (!asis) { mainS.applyOptions(keep); applyLook(); }
      }
      const cw = $('#chart').clientWidth, chH = $('#chart').clientHeight;
      const k = shot.width / cw;
      // the drawings, drawn again without selection marks into their own layer
      const oc = document.createElement('canvas');
      oc.width = shot.width;
      oc.height = shot.height;
      if (o.draw) {
        const sv = { ctx, dpr, cvW, cvH, lbox: D.lbox, bbox: D.bbox, lab: D.lab, anim: D.anim };
        ctx = oc.getContext('2d'); dpr = k; cvW = cw; cvH = chH;
        PAPER = !asis && !!th.light; // white page: dark ink, white halos, light pills
        try { render(G(), { clean: true, noPanes: !o.ind }); } finally {
          PAPER = false;
          ctx = sv.ctx; dpr = sv.dpr; cvW = sv.cvW; cvH = sv.cvH; D.lbox = sv.lbox; D.bbox = sv.bbox; D.lab = sv.lab; D.anim = sv.anim; D.ver++;
        }
        if (!asis && th.mono) recolour(oc, th);
      }
      // chart only = the price pane + the time axis (indicator panes cut out)
      let srcH = shot.height, cut = null;
      if (!o.ind) {
        try {
          const p0 = chart.paneSize(0).height * k, ta = chart.timeScale().height() * k;
          if (chart.panes().length > 1) { cut = { p0, ta }; srcH = p0 + ta; }
        } catch (e) { cut = null; }
      }
      const body = document.createElement('canvas');
      body.width = shot.width;
      body.height = srcH;
      const bx = body.getContext('2d');
      const paint = src => {
        if (cut) {
          bx.drawImage(src, 0, 0, src.width, cut.p0, 0, 0, src.width, cut.p0);
          bx.drawImage(src, 0, src.height - cut.ta, src.width, cut.ta, 0, cut.p0, src.width, cut.ta);
        } else bx.drawImage(src, 0, 0);
      };
      paint(shot);
      if (o.draw) paint(oc);
      return this.frame(body, o, th, asis);
    },
    // version 3.1: a calmer, more premium card — star dust + soft light on dark themes, a brand row, the market with
    // its timeframe / source pills, the price with a change pill, the last bar's O·H·L·C, the chart on a glass card,
    // and a footer with who made it, the date (2026-11-29 style) and the chart credit
    frame(body, o, th, asis) {
      const L = ST.look;
      const bg1 = asis ? L.bg1 : th.bg1, bg2 = asis ? (L.bgMode === 'gradient' ? L.bg2 : L.bg1) : th.bg2;
      const light = !asis && th.light;
      const ink = asis ? '#ffffff' : th.ink, mute = asis ? L.text : th.text, acc = asis ? '#2f7bff' : th.accent;
      const S = SYM[ST.symbol];
      const mcol = th.mono ? ink : S.col;
      const W0 = 1800;
      const ratio = o.ratio === 'wide' ? 16 / 9 : o.ratio === 'sq' ? 1 : o.ratio === 'story' ? 9 / 16 : 0;
      const pad = 60, head = o.head ? 214 : 0, foot = 84;
      const W = o.ratio === 'story' ? 1080 : W0;
      const innerW = W - pad * 2;
      let chartH = Math.round(innerW * body.height / body.width);
      let H = ratio ? Math.round(W / ratio) : chartH + head + foot + pad * 2;
      if (ratio) chartH = H - head - foot - pad * 2;
      const c = document.createElement('canvas');
      c.width = W;
      c.height = H;
      const x = c.getContext('2d');
      const gr = x.createLinearGradient(0, 0, 0, H);
      gr.addColorStop(0, bg1);
      gr.addColorStop(1, bg2);
      x.fillStyle = gr;
      x.fillRect(0, 0, W, H);
      if (!light) {
        const glow = x.createRadialGradient(W * 0.86, -H * 0.05, 0, W * 0.86, -H * 0.05, W * 0.75);
        glow.addColorStop(0, rgba(acc, 0.16));
        glow.addColorStop(1, 'rgba(0,0,0,0)');
        x.fillStyle = glow;
        x.fillRect(0, 0, W, H);
        const glow2 = x.createRadialGradient(W * 0.08, H * 1.02, 0, W * 0.08, H * 1.02, W * 0.6);
        glow2.addColorStop(0, rgba(isHex(mcol) ? mcol : acc, 0.09));
        glow2.addColorStop(1, 'rgba(0,0,0,0)');
        x.fillStyle = glow2;
        x.fillRect(0, 0, W, H);
        // a little star dust
        const rnd = mulberry(hash32(S.id + ST.tf));
        for (let i = 0; i < Math.round(W * H / 9000); i++) {
          x.globalAlpha = 0.06 + rnd() * 0.22;
          x.fillStyle = '#ffffff';
          x.beginPath();
          x.arc(rnd() * W, rnd() * H, 0.4 + rnd() * rnd() * 1.4, 0, Math.PI * 2);
          x.fill();
        }
        x.globalAlpha = 1;
      }
      const last = bars[bars.length - 1];
      const prev = bars.length > 1 ? bars[bars.length - 2].close : last.open;
      const pill2 = (txt, px, py, bg, fg, font, align, h2) => {
        x.font = font;
        const w2 = x.measureText(txt).width + 26, hh = h2 || 36;
        const rx = align === 'right' ? px - w2 : px;
        rr(x, rx, py - hh / 2, w2, hh, hh / 2);
        x.fillStyle = bg;
        x.fill();
        x.fillStyle = fg;
        x.textAlign = 'left';
        x.textBaseline = 'middle';
        x.fillText(txt, rx + 13, py + 1);
        return w2;
      };
      if (o.head) {
        // brand row: the planet mark, SPACEZ TERMINAL and a small caption
        const lx = pad + 22, ly = pad + 22;
        x.save();
        x.translate(lx, ly);
        x.rotate(-0.42);
        x.strokeStyle = rgba(isHex(mcol) ? mcol : acc, 0.9);
        x.lineWidth = 2.2;
        x.beginPath();
        x.ellipse(0, 0, 22, 7.5, 0, 0, Math.PI * 2);
        x.stroke();
        x.restore();
        const pg = x.createRadialGradient(lx - 3, ly - 4, 1, lx, ly, 11);
        pg.addColorStop(0, '#ffffff');
        pg.addColorStop(0.4, (S.ring || [S.col])[1] || S.col);
        pg.addColorStop(1, (S.ring || [S.col, S.col, S.col])[2] || S.col);
        x.fillStyle = th.mono ? ink : pg;
        x.beginPath();
        x.arc(lx, ly, 10.5, 0, Math.PI * 2);
        x.fill();
        x.fillStyle = ink;
        x.font = '600 25px ' + MONO;
        x.textBaseline = 'middle';
        x.textAlign = 'left';
        x.fillText('SPACEZ TERMINAL', pad + 56, ly + 1);
        const bw = x.measureText('SPACEZ TERMINAL').width;
        x.font = '700 14px ' + FONT;
        const cap = lang() === 'th' ? 'บทวิเคราะห์กราฟ' : 'CHART ANALYSIS';
        pill2(cap, pad + 56 + bw + 16, ly + 1, light ? 'rgba(0,0,0,.06)' : 'rgba(255,255,255,.07)', mute, '700 14px ' + FONT, 'left', 28);
        // the market
        x.fillStyle = ink;
        x.font = '800 66px ' + FONT;
        x.textAlign = 'left';
        x.fillText(S.id, pad, pad + 108);
        const idw = x.measureText(S.id).width;
        const tfw = pill2(ST.tf, pad + idw + 18, pad + 112, rgba(acc, light ? 0.1 : 0.2), light ? acc : '#ffffff', '800 20px ' + FONT, 'left', 36);
        const srcT = feed.kind === 'live' ? (S.src === 'paxg' ? 'Binance PAXG → spot' : 'Binance') : feed.kind === 'api' ? (API_SRC === 'oanda' ? 'OANDA' : 'Yahoo') : feed.kind === 'eod' ? 'EOD' : 'SIM';
        pill2(srcT, pad + idw + 18 + tfw + 10, pad + 112, light ? 'rgba(0,0,0,.05)' : 'rgba(255,255,255,.06)', mute, '600 17px ' + FONT, 'left', 36);
        x.font = '500 22px ' + FONT;
        x.fillStyle = mute;
        x.fillText(tn(S.full), pad, pad + 158);
        // the last bar
        const S2 = v => fmtPx(S, v);
        x.font = '600 18px ' + FONT;
        let ox = pad;
        [['O', last.open], ['H', last.high], ['L', last.low], ['C', last.close]].forEach(([k, v]) => {
          x.fillStyle = mute;
          x.fillText(k, ox, pad + 184);
          ox += x.measureText(k).width + 7;
          x.fillStyle = ink;
          x.fillText(S2(v), ox, pad + 184);
          ox += x.measureText(S2(v)).width + 22;
        });
        // the price + change
        x.textAlign = 'right';
        x.font = '800 70px ' + FONT;
        x.fillStyle = ink;
        x.fillText(fmtPx(S, last.close), W - pad, pad + 100);
        const ch = last.close - prev, pct = prev ? ch / prev * 100 : 0;
        const upc = th.mono ? ink : ch >= 0 ? (light ? '#0a8a6e' : UP) : DN;
        pill2(fmtChg(S, ch) + '  (' + fmtPct(pct) + ')', W - pad, pad + 152, rgba(isHex(upc) ? upc : '#888888', light ? 0.12 : 0.18), upc, '800 22px ' + FONT, 'right', 40);
        const d = new Date();
        const tz = -d.getTimezoneOffset() / 60;
        x.textAlign = 'right';
        x.font = '500 18px ' + FONT;
        x.fillStyle = mute;
        x.fillText(d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()) + ' · ' + pad2(d.getHours()) + ':' + pad2(d.getMinutes()) + ' (UTC' + (tz >= 0 ? '+' : '−') + Math.abs(tz) + ')', W - pad, pad + 184);
        // a fine line under the header
        const hl = x.createLinearGradient(pad, 0, W - pad, 0);
        hl.addColorStop(0, rgba(acc, light ? 0.5 : 0.75));
        hl.addColorStop(0.5, rgba(isHex(mcol) ? mcol : acc, light ? 0.3 : 0.45));
        hl.addColorStop(1, light ? 'rgba(0,0,0,0)' : 'rgba(255,255,255,0)');
        x.fillStyle = hl;
        x.fillRect(pad, pad + head - 16, innerW, 1.5);
      }
      // the chart on a glass card
      const cy = pad + head, ch2 = chartH;
      const sc = Math.min(innerW / body.width, ch2 / body.height);
      const dw = body.width * sc, dh = body.height * sc;
      const dx = pad + (innerW - dw) / 2, dy = cy + (ch2 - dh) / 2;
      x.save();
      x.shadowColor = light ? 'rgba(0,0,0,.12)' : 'rgba(0,0,0,.6)';
      x.shadowBlur = 40;
      x.shadowOffsetY = 12;
      rr(x, pad, cy, innerW, ch2, 24);
      x.fillStyle = light ? '#ffffff' : 'rgba(10,12,17,.92)';
      x.fill();
      x.restore();
      x.save();
      rr(x, pad, cy, innerW, ch2, 24);
      x.clip();
      x.drawImage(body, dx, dy, dw, dh);
      x.restore();
      rr(x, pad + 0.75, cy + 0.75, innerW - 1.5, ch2 - 1.5, 24);
      x.lineWidth = 1.5;
      x.strokeStyle = light ? 'rgba(0,0,0,.09)' : 'rgba(255,255,255,.09)';
      x.stroke();
      // footer
      const fy = H - pad / 2 - 18;
      x.fillStyle = acc;
      x.fillRect(pad, fy - 22, 40, 3);
      x.textBaseline = 'middle';
      x.textAlign = 'left';
      const who = ST.profile && ST.profile.name ? (lang() === 'th' ? 'วิเคราะห์โดย ' : 'Analysis by ') + ST.profile.name : '';
      x.font = '700 19px ' + FONT;
      x.fillStyle = ink;
      if (who) x.fillText(who, pad, fy);
      x.font = '500 17px ' + FONT;
      x.fillStyle = mute;
      x.fillText(t('shFoot'), pad + (who ? x.measureText(who).width + 40 : 0), fy);
      x.textAlign = 'right';
      x.font = '500 15px ' + FONT;
      x.fillText('Charts: TradingView Lightweight Charts™', W - pad, fy);
      return c;
    }
  };
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function rr(x, a, b, w, h, r) {
    x.beginPath();
    x.moveTo(a + r, b);
    x.arcTo(a + w, b, a + w, b + h, r);
    x.arcTo(a + w, b + h, a, b + h, r);
    x.arcTo(a, b + h, a, b, r);
    x.arcTo(a, b, a + w, b, r);
    x.closePath();
  }
  // the print theme: everything in shades of grey (the drawings were already made dark for the white page)
  function recolour(cv2) {
    const c = cv2.getContext('2d');
    const im = c.getImageData(0, 0, cv2.width, cv2.height);
    const p = im.data;
    for (let i = 0; i < p.length; i += 4) {
      if (!p[i + 3]) continue;
      const l = 0.3 * p[i] + 0.59 * p[i + 1] + 0.11 * p[i + 2];
      const v = l > 200 ? l : l * 0.7;
      p[i] = p[i + 1] = p[i + 2] = v;
    }
    c.putImageData(im, 0, 0);
  }

  // ---------- several charts on one screen ----------
  // Each box shows one chart tab. The interactive chart (tools, indicators, drawings) sits in the active box;
  // the other boxes are lighter charts that still show your drawings and move with the market. Tap one to analyse it.
  const LAY_N = { '1': 1, '2h': 2, '2v': 2, '3': 3, '4': 4 };
  const TF_LADDER = ['4H', '1D', '15m', '1H', '1W', '5m'];
  const Layout = {
    minis: [],
    html() {
      let h = '<div class="set-sec"><div class="set-h">' + esc(t('layH')) + '</div><div class="lay-pick">' + ['1', '2h', '2v', '3', '4'].map(k =>
        '<button type="button" class="lay-tile' + (ST.lay === k ? ' on' : '') + '" data-lay="' + k + '">' + svg('lay' + k) + '<span>' + esc(t('lay' + k)) + '</span></button>').join('') + '</div><div class="pp-note">' + esc(t('layNote')) + '</div></div>';
      return h;
    },
    set(k) {
      if (!LAY_N[k]) return;
      ST.lay = k;
      saveState(false);
      this.apply();
    },
    apply() {
      const grid = $('#layGrid');
      if (!grid || !chart) return;
      const n = LAY_N[ST.lay] || 1;
      // enough chart tabs for every box (same market, other timeframes)
      while (ST.ctabs.length < n) {
        const used = ST.ctabs.map(c => c.tf);
        const tf = TF_LADDER.find(x => used.indexOf(x) < 0 && tfAllowed(SYM[ST.symbol], x)) || '1D';
        ST.ctabs.push({ s: ST.symbol, tf });
      }
      if (n > 1 && ST.cti >= n) {
        const a = ST.ctabs.splice(ST.cti, 1)[0];
        ST.ctabs.splice(n - 1, 0, a);
        ST.cti = n - 1;
        renderCtabs();
      }
      grid.className = 'lay-grid lay-' + ST.lay;
      const wrapEl = $('#chartWrap');
      if (n === 1) {
        this.minis.forEach(m => m.destroy());
        this.minis = [];
        $$('#layGrid > .lay-slot').forEach(sl => { if (sl.contains(wrapEl)) grid.appendChild(wrapEl); sl.remove(); });
        if (wrapEl.parentNode !== grid) grid.appendChild(wrapEl);
        return;
      }
      let slots = $$('#layGrid > .lay-slot');
      while (slots.length < n) { const sl = document.createElement('div'); sl.className = 'lay-slot'; grid.appendChild(sl); slots = $$('#layGrid > .lay-slot'); }
      slots.slice(n).forEach(sl => { if (sl.contains(wrapEl)) grid.appendChild(wrapEl); sl.remove(); });
      slots = slots.slice(0, n);
      const free = this.minis.slice();
      const used = [];
      slots.forEach((sl, i) => {
        sl.dataset.k = i;
        sl.classList.toggle('active', i === ST.cti);
        if (i === ST.cti) {
          if (wrapEl.parentNode !== sl) sl.appendChild(wrapEl);
          return;
        }
        const tab = ST.ctabs[i];
        let m = free.find(x => x.slot === sl) || free.find(x => used.indexOf(x) < 0 && x.key === tab.s + '|' + tab.tf) || free.find(x => used.indexOf(x) < 0);
        if (!m) { m = new Mini(); this.minis.push(m); }
        used.push(m);
        m.place(sl, tab);
      });
      this.minis.filter(m => used.indexOf(m) < 0).forEach(m => m.destroy());
      this.minis = used;
      if (wrapEl.parentNode && wrapEl.parentNode.classList.contains('lay-slot')) {
        // keep the main wrap first in its box (the mini of that box, if any, was moved away)
        $$('.mini', wrapEl.parentNode).forEach(el => el.remove());
      }
      sizeOverlay();
      D.ver++;
    },
    click(e) {
      const sl = e.target.closest('.lay-slot');
      if (!sl || sl.classList.contains('active')) return;
      const k = +sl.dataset.k;
      if (isFinite(k) && ST.ctabs[k]) switchCtab(k);
    }
  };
  function Mini() { this.el = null; this.slot = null; this.key = ''; this.chart = null; this.series = null; this.bars = []; this.times = []; this.timer = 0; this.token = 0; this.sig = ''; this.raf = 0; }
  Mini.prototype.place = function (slot, tab) {
    if (!this.el) this.build();
    if (this.el.parentNode !== slot) slot.appendChild(this.el);
    this.slot = slot;
    const key = tab.s + '|' + tab.tf;
    this.tab = tab;
    this.style();
    if (key !== this.key) { this.key = key; this.load(); }
    this.label();
  };
  Mini.prototype.build = function () {
    this.el = document.createElement('div');
    this.el.className = 'mini';
    this.el.innerHTML = '<div class="mini-chart"></div><canvas class="mini-ov"></canvas><div class="mini-lb"></div><span class="mini-tap">' + esc(t('layActive')) + ' ›</span>';
    this.cv = this.el.querySelector('.mini-ov');
    this.ctx = this.cv.getContext('2d');
    this.chart = LW.createChart(this.el.querySelector('.mini-chart'), {
      autoSize: true,
      layout: { background: { type: LW.ColorType.Solid, color: 'rgba(0,0,0,0)' }, textColor: ST.look.text, fontSize: 10, fontFamily: FONT, attributionLogo: false },
      grid: { vertLines: { visible: false }, horzLines: { visible: false } },
      rightPriceScale: { borderColor: 'rgba(255,255,255,.08)', scaleMargins: { top: 0.1, bottom: 0.08 } },
      timeScale: { borderColor: 'rgba(255,255,255,.08)', rightOffset: 6, barSpacing: 5 },
      crosshair: { mode: LW.CrosshairMode.Normal },
      localization: { locale: 'en-US' }
    });
    const tick = () => {
      this.raf = requestAnimationFrame(tick);
      if (ST.tab !== 'chart' || document.hidden || !this.series || !this.bars.length) return;
      const ts = this.chart.timeScale();
      const a = ts.logicalToCoordinate(0), b = ts.logicalToCoordinate(1);
      const y = this.series.priceToCoordinate(this.bars[this.bars.length - 1].close);
      const sig = [a, b, y, this.bars.length, D.ver, this.el.clientWidth, this.el.clientHeight].join('|');
      if (sig === this.sig) return;
      this.sig = sig;
      this.draw();
    };
    this.raf = requestAnimationFrame(tick);
  };
  Mini.prototype.style = function () {
    const L = ST.look;
    this.el.style.background = L.bgMode === 'gradient' ? 'linear-gradient(' + L.bg1 + ',' + L.bg2 + ')' : L.bg1;
    this.chart.applyOptions({ layout: { textColor: L.text } });
    const up = L.up, dn = L.dn, mono = up.toLowerCase() === dn.toLowerCase();
    if (this.series) { try { this.chart.removeSeries(this.series); } catch (e) { /* gone */ } }
    const S = SYM[this.tab.s];
    const dp = dpOf(S, this.bars.length ? this.bars[this.bars.length - 1].close : S.seed);
    const pf = { type: 'price', precision: dp, minMove: Math.pow(10, -dp) };
    if (isLineType()) this.series = this.chart.addSeries(LW.LineSeries, { color: up, lineWidth: 1.5, priceFormat: pf, priceLineStyle: LW.LineStyle.Dotted });
    else if (ST.ctype === 'bars') this.series = this.chart.addSeries(LW.BarSeries, { upColor: mono ? rgba(up, 0.9) : up, downColor: mono ? rgba(dn, 0.62) : dn, thinBars: true, priceFormat: pf, priceLineStyle: LW.LineStyle.Dotted });
    else this.series = this.chart.addSeries(LW.CandlestickSeries, mono ? { upColor: up, downColor: L.bg1, borderUpColor: up, borderDownColor: dn, wickUpColor: up, wickDownColor: dn, priceFormat: pf } : { upColor: up, downColor: dn, borderUpColor: up, borderDownColor: dn, wickUpColor: up, wickDownColor: dn, priceFormat: pf });
    if (this.bars.length) this.push();
  };
  Mini.prototype.push = function () {
    const d = isLineType() ? this.bars.map(b => ({ time: b.time, value: b.close })) : this.bars.map(b => ({ time: b.time, open: b.open, high: b.high, low: b.low, close: b.close }));
    try { this.series.setData(d); } catch (e) { /* ignore */ }
  };
  Mini.prototype.load = async function () {
    const my = ++this.token;
    clearInterval(this.timer);
    const S = SYM[this.tab.s];
    let tf = TF[this.tab.tf];
    let data = null, kind = 'sim';
    // the box shows what the big chart had a moment ago: reuse those candles at once
    if (this.key === loadedKey && bars.length) { data = bars.slice(); kind = feed.kind; }
    try {
      if (data) { /* already have it */ } else if (preferWorker(S) && API_OK[S.id] !== false) { try { data = await apiBars(workerUrl(S, tf)); kind = 'api'; } catch (e) { data = null; } }
      if (!data && (S.src === 'binance' || S.src === 'paxg') && !BN.down) {
        try { data = await bnKlines(S.bn, tf.bn, Math.min(tf.n, 600)); kind = 'live'; if (S.src === 'paxg') data.forEach(b => { b.open += GOLD.off; b.high += GOLD.off; b.low += GOLD.off; b.close += GOLD.off; }); } catch (e) { data = null; }
      }
      if (!data && workerUrl(S, tf) && S.src !== 'paxg') { try { data = await apiBars(workerUrl(S, tf)); kind = 'api'; } catch (e) { data = null; } }
      if (!data && (S.src === 'eod' || S.src === 'paxg')) {
        try { await eodLoad(); } catch (e) { /* ignore */ }
        if (EOD.data && EOD.data[S.px]) { if (tf.s < 86400) tf = TF['1D']; data = eodBars(S, tf); kind = 'eod'; }
      }
    } catch (e) { data = null; }
    if (my !== this.token) return;
    if (!data || !data.length) { data = simBars(S, tf); kind = 'sim'; }
    this.bars = data;
    this.times = data.map(b => b.time);
    this.tf = tf.id;
    this.kind = kind;
    this.push();
    this.chart.timeScale().applyOptions({ timeVisible: tf.s < 86400 });
    this.chart.timeScale().setVisibleLogicalRange({ from: Math.max(0, data.length - 110), to: data.length + 6 });
    this.label();
    if (kind === 'live' || kind === 'api') {
      this.timer = setInterval(() => {
        if (ST.tab !== 'chart' || document.hidden || my !== this.token) return;
        const pr = kind === 'api' ? apiBars(workerUrl(S, tf) + '&p=1') : bnKlines(S.bn, tf.bn, 2).then(k => { if (S.src === 'paxg') k.forEach(b => { b.open += GOLD.off; b.high += GOLD.off; b.low += GOLD.off; b.close += GOLD.off; }); return k; });
        pr.then(a => {
          if (my !== this.token) return;
          a.slice(-2).forEach(b => {
            const n = this.bars.length, lastB = this.bars[n - 1];
            if (lastB && b.time < lastB.time) return;
            if (lastB && b.time === lastB.time) this.bars[n - 1] = b; else { this.bars.push(b); this.times.push(b.time); }
            try { this.series.update(isLineType() ? { time: b.time, value: b.close } : { time: b.time, open: b.open, high: b.high, low: b.low, close: b.close }); } catch (e) { /* ignore */ }
          });
          this.label();
        }).catch(() => {});
      }, 5000);
    }
  };
  Mini.prototype.label = function () {
    const S = SYM[this.tab.s];
    const b = this.bars[this.bars.length - 1], p = this.bars[this.bars.length - 2];
    const ch = b && p ? (b.close - p.close) / p.close * 100 : NaN;
    this.el.querySelector('.mini-lb').innerHTML = '<span class="ct-dot" style="background:' + S.col + '"></span><b>' + esc(S.id) + '</b><em>' + esc(this.tf || this.tab.tf) + '</em>' +
      (b ? '<span>' + esc(fmtPx(S, b.close)) + '</span>' + (isFinite(ch) ? '<span class="' + (ch < 0 ? 'dn' : 'up') + '">' + esc(fmtPct(ch)) + '</span>' : '') : '');
  };
  // drawings of that market, drawn by the same engine (its globals are lent to this small chart for a moment)
  Mini.prototype.draw = function () {
    const w = this.el.clientWidth, h = this.el.clientHeight;
    if (!w || !h) return;
    const r = Math.min(2, window.devicePixelRatio || 1);
    if (this.cv.width !== Math.round(w * r) || this.cv.height !== Math.round(h * r)) {
      this.cv.width = Math.round(w * r);
      this.cv.height = Math.round(h * r);
      this.cv.style.width = w + 'px';
      this.cv.style.height = h + 'px';
    }
    const sv = { chart, mainS, bars, times, refP, ctx, dpr, cvW, cvH, sym: ST.symbol, tf: ST.tf, lbox: D.lbox, bbox: D.bbox, lab: D.lab, anim: D.anim, cx: crossIdx };
    chart = this.chart; mainS = this.series; bars = this.bars; times = this.times; refP = this.bars.length ? this.bars[this.bars.length - 1].close : refP;
    ctx = this.ctx; dpr = r; cvW = w; cvH = h; ST.symbol = this.tab.s; ST.tf = this.tf || this.tab.tf; crossIdx = null;
    try { render(G(), { clean: true, noPanes: true }); } catch (e) { /* ignore */ } finally {
      chart = sv.chart; mainS = sv.mainS; bars = sv.bars; times = sv.times; refP = sv.refP;
      ctx = sv.ctx; dpr = sv.dpr; cvW = sv.cvW; cvH = sv.cvH; ST.symbol = sv.sym; ST.tf = sv.tf;
      D.lbox = sv.lbox; D.bbox = sv.bbox; D.lab = sv.lab; D.anim = sv.anim; crossIdx = sv.cx;
    }
  };
  Mini.prototype.destroy = function () {
    clearInterval(this.timer);
    cancelAnimationFrame(this.raf);
    this.token++;
    try { if (this.chart) this.chart.remove(); } catch (e) { /* ignore */ }
    if (this.el) this.el.remove();
    this.el = null;
    this.chart = null;
    this.series = null;
    this.key = '';
  };

  /* ===================================================================
     9c. VERSION 3.1 — stocks · older bars on demand · symbol wheel · corner clock ·
         island art + iPhone Dynamic Island mode · Elliott focus view · auto wave count
     =================================================================== */

  // ---------- stocks (555 US + Thai names from the SPACEZ TERMINAL data) ----------
  // The list (names, last price) comes from market_lite.json; the daily closes (about two years) from market.json,
  // which is only fetched the first time a stock chart is opened. With the price Worker a stock also gets
  // intraday candles from Yahoo (e.g. PTT.BK).
  const STK = { list: [], byId: {}, loaded: false, loading: null, full: null, fullLoading: null, cal: null };
  const STK_LS = 'spz.chart.stk';
  const STK_COL = ['#5c8dff', '#26c6da', '#22ab94', '#f5b942', '#ff7043', '#ab47bc', '#ef5350', '#8d6e63', '#7e57c2', '#00acc1'];
  function stkName(nm, id) {
    let s = String(nm || id);
    const i = s.indexOf('_');
    if (i > 0) s = s.slice(i + 1);
    return s.replace(/\s+/g, ' ').trim().slice(0, 48) || id;
  }
  function regStock(m) {
    if (!m || !m.id) return null;
    if (SYM[m.id]) return SYM[m.id].src === 'stk' ? SYM[m.id] : null; // a built-in market already uses this name
    const th = m.cat === 'th';
    const nm = stkName(m.nm, m.id);
    const S = {
      id: m.id, nm: { en: nm, th: nm },
      full: { en: nm + (th ? ' · SET Thailand' : ' · US stock'), th: nm + (th ? ' · หุ้นไทย' : ' · หุ้นสหรัฐ') },
      cat: th ? 'th' : 'us', src: 'stk', yh: m.yh || m.id, cal: th ? 'th' : 'us', ic: m.id.replace(/\..*$/, '').slice(0, 3),
      col: STK_COL[hash32(m.id) % STK_COL.length], ccy: th ? 'THB' : 'USD', seed: +m.px || 100, vol: 0.3, vb: 1e6, mc: +m.mc || 0
    };
    SYM[m.id] = S;
    STK.list.push(S);
    STK.byId[m.id] = S;
    return S;
  }
  // known stocks are registered before the saved layout is read, so drawings on a stock survive a reload
  function stkFromCache() {
    let a = null;
    try { a = JSON.parse(localStorage.getItem(STK_LS) || 'null'); } catch (e) { a = null; }
    if (!Array.isArray(a)) return;
    a.forEach(r => { if (Array.isArray(r)) regStock({ id: r[0], nm: r[1], cat: r[2], yh: r[3], mc: r[4], px: r[5] }); });
  }
  function stkLoad() {
    if (STK.loaded) return Promise.resolve(STK.list);
    if (STK.loading) return STK.loading;
    STK.loading = (async () => {
      const r = await fetchT(CFG.MKT_LITE, 20000, true);
      if (!r.ok) throw new Error('stocks ' + r.status);
      const j = await r.json();
      const s = j && j.stocks;
      if (!s) throw new Error('stocks');
      const cache = [];
      Object.keys(s).forEach(id => {
        const x = s[id];
        const cat = x.ccy === 'THB' || x.cal === 'th' ? 'th' : 'us';
        const S = regStock({ id, nm: x.name, cat, yh: x.yahoo, mc: x.mcap, px: x.price });
        if (!S) return;
        S.mc = +x.mcap || 0;
        S.sector = x.sector || '';
        cache.push([id, x.name, cat, x.yahoo, Math.round(+x.mcap || 0), +x.price || 0]);
        const px = +x.price, prev = +x.prev;
        if (isFinite(px)) {
          const q = Q[id] || (Q[id] = { spark: [] });
          q.px = px; q.ref = isFinite(prev) ? prev : px; q.src = 'eod';
          q.hi = +x.hi52 || undefined; q.lo = +x.lo52 || undefined;
          q.t = Date.now();
        }
      });
      STK.list.sort((a, b) => (b.mc || 0) - (a.mc || 0));
      try { localStorage.setItem(STK_LS, JSON.stringify(cache)); } catch (e) { /* storage full */ }
      STK.loaded = true;
      renderQuotes(true);
      return STK.list;
    })().finally(() => { STK.loading = null; });
    return STK.loading;
  }
  function stkFull() {
    if (STK.full) return Promise.resolve(STK.full);
    if (STK.fullLoading) return STK.fullLoading;
    STK.fullLoading = (async () => {
      const r = await fetchT(CFG.MKT_FULL, 40000, true);
      if (!r.ok) throw new Error('closes ' + r.status);
      const j = await r.json();
      const cal = j && j.charts && j.charts.cal;
      if (!cal || !j.stocks) throw new Error('closes');
      const split = v => (Array.isArray(v) ? v : String(v || '').split(','));
      STK.cal = { th: split(cal.th).map(dayTs), us: split(cal.us).map(dayTs) };
      STK.full = {};
      Object.keys(j.stocks).forEach(id => { const c = j.stocks[id] && j.stocks[id].c; if (c) STK.full[id] = c; });
      return STK.full;
    })().finally(() => { STK.fullLoading = null; });
    return STK.fullLoading;
  }
  function stkRows(S) {
    if (!STK.full || !STK.full[S.id] || !STK.cal) return null;
    const c = (Array.isArray(STK.full[S.id]) ? STK.full[S.id] : String(STK.full[S.id]).split(','));
    const days = STK.cal[S.cal] || STK.cal.us;
    const out = [];
    const n = Math.min(c.length, days.length);
    for (let i = 0; i < n; i++) {
      if (c[i] === '' || c[i] == null) continue;
      const v = +c[i];
      if (isFinite(v) && v > 0 && isFinite(days[i])) out.push([days[i], v]);
    }
    return out;
  }
  function stkBars(S, tf) {
    const R = stkRows(S);
    if (!R || !R.length) return null;
    const out = [];
    R.forEach(r => {
      const time = tf.id === '1D' ? r[0] : bucketStart(tf, r[0]);
      const last = out[out.length - 1];
      if (last && last.time === time) { last.close = r[1]; last.high = Math.max(last.high, r[1]); last.low = Math.min(last.low, r[1]); return; }
      const o = last ? last.close : r[1];
      out.push({ time, open: o, high: Math.max(o, r[1]), low: Math.min(o, r[1]), close: r[1], volume: 0 });
    });
    return out;
  }
  // the meta of a stock the owner uses goes into the layout file, so a .spz opens on another device too
  function stkMetaOf(ids) {
    const o = {};
    ids.forEach(id => { const S = SYM[id]; if (S && S.src === 'stk') o[id] = { nm: S.nm.en, cat: S.cat, yh: S.yh }; });
    return o;
  }
  function stkMetaApply(m) {
    if (!m || typeof m !== 'object') return;
    Object.keys(m).forEach(id => { const x = m[id]; if (x && typeof x === 'object') regStock({ id: String(id).slice(0, 16), nm: String(x.nm || id), cat: x.cat === 'th' ? 'th' : 'us', yh: String(x.yh || id).slice(0, 20) }); });
  }
  // a market that only the price Worker can serve
  function needsWorker(S) { return !!S && S.src === 'api' && !CFG.PRICE_WORKER; }

  // ---------- older candles on demand (scroll to the left = more history, like TradingView) ----------
  const HIST = { busy: false, done: {}, max: 60000 };
  function histInit() {
    try {
      chart.timeScale().subscribeVisibleLogicalRangeChange(r => {
        if (!r || HIST.busy || !bars.length) return;
        if (r.from < Math.max(120, (r.to - r.from) * 1.2)) histMore();
      });
    } catch (e) { /* older library */ }
  }
  async function bnBefore(S, tf, endSec, limit) {
    const a = await bnFetch('/api/v3/klines?symbol=' + S.bn + '&interval=' + tf.bn + '&limit=' + (limit || 1000) + '&endTime=' + (endSec * 1000 - 1), 9000);
    if (!Array.isArray(a)) throw new Error('bad klines');
    const f = S.src === 'paxg' ? GOLD.off : 0;
    return a.map(k => ({ time: Math.floor(k[0] / 1000), open: +k[1] + f, high: +k[2] + f, low: +k[3] + f, close: +k[4] + f, volume: +k[5] })).filter(b => b.time < endSec);
  }
  async function histMore() {
    const key = loadedKey;
    if (HIST.busy || HIST.done[key] || feed.kind !== 'live' || !bars.length) return;
    const S = SYM[ST.symbol], tf = TF[ST.tf];
    if (!S.bn || bars.length >= HIST.max) { HIST.done[key] = true; return; }
    HIST.busy = true;
    Toast.show(t('histLoad'));
    try {
      const older = await bnBefore(S, tf, bars[0].time, 1000);
      if (key !== loadedKey) return;
      if (!older.length) { if (await goldLong(key)) return; HIST.done[key] = true; Island.flash('info', t('histAll'), { ms: 1600 }); return; }
      prependBars(older);
    } catch (e) { /* try again on the next scroll */ } finally {
      HIST.busy = false;
      Toast.hide();
    }
  }
  function prependBars(older) {
    const ts = chart.timeScale();
    const r = ts.getVisibleLogicalRange();
    bars = older.concat(bars);
    times = bars.map(b => b.time);
    pushMainData();
    pushIndicatorData();
    if (r) ts.setVisibleLogicalRange({ from: r.from + older.length, to: r.to + older.length });
    AW.dirty();
    D.ver++;
  }

  // ---------- two-finger scroll on the market name = next / previous market ----------
  const SymWheel = {
    acc: 0, timer: 0, idx: -1, list: null, el: null,
    init() {
      const b = $('#btnSym');
      if (!b) return;
      b.addEventListener('wheel', e => this.wheel(e), { passive: false });
    },
    usable() {
      const base = SYMBOLS.filter(S => !needsWorker(S)).map(S => S.id);
      ST.watch.forEach(id => { if (base.indexOf(id) < 0 && SYM[id]) base.push(id); });
      if (base.indexOf(ST.symbol) < 0) base.unshift(ST.symbol);
      return base;
    },
    wheel(e) {
      e.preventDefault();
      e.stopPropagation();
      if (!this.list) { this.list = this.usable(); this.idx = this.list.indexOf(ST.symbol); }
      const d = Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
      this.acc += e.deltaMode === 1 ? d * 16 : d;
      const step = 42;
      let moved = false;
      while (Math.abs(this.acc) >= step) {
        const dir = this.acc > 0 ? 1 : -1;
        this.acc -= dir * step;
        this.idx = (this.idx + dir + this.list.length) % this.list.length;
        moved = true;
      }
      if (moved) this.show();
      clearTimeout(this.timer);
      this.timer = setTimeout(() => this.commit(), 650);
    },
    show() {
      if (!this.el) {
        this.el = document.createElement('div');
        this.el.className = 'symwheel';
        this.el.setAttribute('aria-hidden', 'true');
        $('#app').appendChild(this.el);
      }
      const L = this.list, n = L.length;
      let h = '';
      for (let k = -2; k <= 2; k++) {
        const S = SYM[L[(this.idx + k + n * 4) % n]];
        if (!S) continue;
        h += '<div class="sw-row' + (k === 0 ? ' on' : '') + '" style="--k:' + Math.abs(k) + '"><i style="background:' + S.col + ';color:' + icText(S.col) + '">' + esc(S.ic) + '</i><b>' + esc(S.id) + '</b><small>' + esc(tn(S.nm)) + '</small></div>';
      }
      this.el.innerHTML = h + '<div class="sw-note">' + esc((this.idx + 1) + ' / ' + n) + '</div>';
      const r = $('#btnSym').getBoundingClientRect();
      this.el.style.left = Math.round(r.left) + 'px';
      this.el.style.top = Math.round(r.bottom + 8) + 'px';
      this.el.classList.add('on');
    },
    commit() {
      const id = this.list && this.list[this.idx];
      this.list = null;
      this.acc = 0;
      if (this.el) this.el.classList.remove('on');
      if (id && id !== ST.symbol) openSymbol(id, null, ST.tab !== 'chart');
    }
  };

  // ---------- the clock in the bottom-right corner of the chart (time + date, 2026-11-29 style) ----------
  const Clock = {
    el: null, timer: 0,
    start() {
      if (!this.el) {
        this.el = document.createElement('div');
        this.el.id = 'chartClock';
        this.el.className = 'chart-clock';
        $('#chartWrap').appendChild(this.el);
      }
      clearInterval(this.timer);
      this.tick();
      this.timer = setInterval(() => this.tick(), 1000);
    },
    tick() {
      if (!this.el) return;
      try { if (chart) $('#chartWrap').style.setProperty('--psw', chart.priceScale('right').width() + 'px'); } catch (e) { /* ignore */ }
      const on = ST.clock !== 'off' && ST.tab === 'chart' && !!chart;
      this.el.hidden = !on;
      if (!on) return;
      const d = new Date();
      const tz = -d.getTimezoneOffset() / 60;
      const tm = pad(d.getHours()) + ':' + pad(d.getMinutes()) + ':' + pad(d.getSeconds());
      const ds = d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
      const tzs = 'UTC' + (tz >= 0 ? '+' : '−') + Math.abs(tz);
      this.el.innerHTML = '<b>' + tm + '</b>' + (ST.clock === 'both' ? '<span>' + ds + '</span>' : '') + '<i>' + tzs + '</i>';
      // sits on the time axis, just left of the price-scale corner
      try {
        const pw = chart.priceScale('right').width();
        const th = chart.timeScale().height();
        this.el.style.right = (pw + 6) + 'px';
        this.el.style.height = Math.max(18, th - 6) + 'px';
        this.el.style.bottom = '3px';
      } catch (e) { /* ignore */ }
    }
  };

  // ---------- the island: stars inside when it opens · iPhone Dynamic Island mode ----------
  const IslandFx = {
    cv: null, raf: 0, stars: [], di: false,
    // iPhone 14 Pro and newer (incl. iPhone 15 / 16 / 17) opened from the Home Screen: our island hugs the real one
    detect() {
      let top = 0;
      try {
        const p = document.createElement('div');
        p.style.cssText = 'position:fixed;top:0;left:0;height:0;padding-top:env(safe-area-inset-top);visibility:hidden;pointer-events:none';
        document.body.appendChild(p);
        top = p.getBoundingClientRect().height;
        p.remove();
      } catch (e) { top = 0; }
      const force = /[?&]di=1/.test(location.search);
      const iphone = /iPhone/.test(navigator.userAgent);
      // version 3.3: off unless chosen in Settings — touches on the real island go to iOS, not to the page, so a capsule
      // hugging it was hard to tap; by default the capsule sits under the status bar like other apps
      this.di = force || (!!ST.diHug && iphone && isStandalone() && top >= 51 && window.innerWidth <= 500);
      const app = $('#app');
      app.classList.toggle('di', this.di);
      if (this.di) {
        const st = force && top < 51 ? 59 : top;
        // the real island is about 126 × 37 pt, centred in the status bar
        const it = Math.max(6, st / 2 - 18.5 + (st >= 62 ? 1.2 : 0));
        app.style.setProperty('--di-top', it.toFixed(1) + 'px');
        // test mode on a computer (?di=1): pretend there is an iPhone status bar so the layout matches the phone
        if (force && top < 51) app.style.setProperty('--safe-t', '59px');
      }
    },
    startArt() {
      const full = Island.el && $('[data-isl="full"]', Island.el);
      if (!full) return;
      let cv = $('.if-art', full);
      if (!cv) {
        cv = document.createElement('canvas');
        cv.className = 'if-art';
        cv.setAttribute('aria-hidden', 'true');
        full.insertBefore(cv, full.firstChild);
      }
      this.cv = cv;
      cancelAnimationFrame(this.raf);
      const r = Island.el.getBoundingClientRect();
      const w = Math.max(200, r.width), h = Math.max(120, r.height);
      const dpr2 = Math.min(2, window.devicePixelRatio || 1);
      cv.width = Math.round(w * dpr2);
      cv.height = Math.round(h * dpr2);
      cv.style.width = w + 'px';
      cv.style.height = h + 'px';
      const rnd = mulberry(hash32(ST.symbol) || 7);
      this.stars = [];
      const n = Math.round(w * h / 900);
      for (let i = 0; i < n; i++) this.stars.push({ x: rnd() * w, y: rnd() * h, r: 0.3 + rnd() * rnd() * 1.05, a: 0.14 + rnd() * 0.5, sp: 0.5 + rnd() * 1.8, ph: rnd() * 6.28 });
      const c = cv.getContext('2d');
      const still = BgFx.reduced();
      const draw = now => {
        const tm = now / 1000;
        c.setTransform(dpr2, 0, 0, dpr2, 0, 0);
        c.clearRect(0, 0, w, h);
        const cs = getComputedStyle(Island.el);
        const r1 = (cs.getPropertyValue('--r1') || '#8b5cf6').trim(), r2 = (cs.getPropertyValue('--r2') || '#2f7bff').trim();
        // a soft nebula in the market's colours, slowly drifting
        const nx = w * (0.72 + 0.06 * Math.sin(tm * 0.2)), ny = h * 0.18;
        const g1 = c.createRadialGradient(nx, ny, 0, nx, ny, w * 0.62);
        g1.addColorStop(0, rgba(isHex(r1) ? r1 : '#8b5cf6', 0.2));
        g1.addColorStop(0.55, rgba(isHex(r2) ? r2 : '#2f7bff', 0.05));
        g1.addColorStop(1, 'rgba(0,0,0,0)');
        c.fillStyle = g1;
        c.fillRect(0, 0, w, h);
        const g2 = c.createRadialGradient(w * 0.08, h * 0.95, 0, w * 0.08, h * 0.95, w * 0.5);
        g2.addColorStop(0, 'rgba(70,90,180,.12)');
        g2.addColorStop(1, 'rgba(0,0,0,0)');
        c.fillStyle = g2;
        c.fillRect(0, 0, w, h);
        for (const s of this.stars) {
          const a = still ? s.a : s.a * (0.45 + 0.55 * Math.sin(tm * s.sp + s.ph));
          c.fillStyle = 'rgba(255,255,255,' + Math.max(0, a).toFixed(3) + ')';
          c.beginPath();
          c.arc(s.x, s.y, s.r, 0, 6.2832);
          c.fill();
        }
        // one shooting star every few seconds
        const ph = (tm % 7.5) / 7.5;
        if (!still && ph < 0.12) {
          const k = ph / 0.12;
          const sx = w * (0.15 + 0.7 * k), sy = h * (0.12 + 0.25 * k);
          const gr = c.createLinearGradient(sx - 46, sy - 16, sx, sy);
          gr.addColorStop(0, 'rgba(255,255,255,0)');
          gr.addColorStop(1, 'rgba(255,255,255,' + (0.7 * (1 - k)).toFixed(2) + ')');
          c.strokeStyle = gr;
          c.lineWidth = 1.2;
          c.beginPath();
          c.moveTo(sx - 46, sy - 16);
          c.lineTo(sx, sy);
          c.stroke();
        }
      };
      const loop = now => {
        if (Island.mode !== 'full') { this.raf = 0; return; }
        this.raf = requestAnimationFrame(loop);
        if (document.hidden) return;
        draw(now);
      };
      draw(performance.now());
      if (!still) this.raf = requestAnimationFrame(loop);
    }
  };

  // ---------- Elliott focus: pick a count → the rest dims, its ratios / channels / invalidation show ----------
  function ewFocusOn(d) {
    return !!d && ST.ewFocus !== false && D.efHide !== d.id && TOOLS[d.type] && TOOLS[d.type].ew && D.tool === 'cursor' && !D.creating;
  }
  // x range the spotlight keeps bright (the count + room for its targets)
  function ewSpan(d, g) {
    const xs = d.pts.map(p => Xt(p.t, g));
    const x0 = Math.min.apply(null, xs), x1 = Math.max.apply(null, xs);
    const span = Math.max(40, x1 - x0);
    return { x0, x1, span, l: x0 - Math.max(18, g.bs * 3), r: Math.min(g.w + 40, x1 + Math.max(200, span * 0.55)) };
  }
  function ewVeil(d, g) {
    const s = ewSpan(d, g);
    // 3.9.1: a long, eased fade (it used to be a 26 px edge that looked like a cut)
    const rgb = PAPER ? '255,255,255' : '3,5,9', A = PAPER ? 0.55 : 0.5;
    const soft = clamp(g.w * 0.1, 70, 150);
    const ease = [0, 0.06, 0.2, 0.42, 0.66, 0.86, 1];
    const fade = (x0, x1) => {
      const gg = ctx.createLinearGradient(x0, 0, x1, 0);
      ease.forEach((k, j) => gg.addColorStop(j / (ease.length - 1), 'rgba(' + rgb + ',' + (A * k).toFixed(3) + ')'));
      return gg;
    };
    ctx.save();
    ctx.setLineDash([]);
    // left of the count
    if (s.l > 0) {
      ctx.fillStyle = 'rgba(' + rgb + ',' + A + ')';
      ctx.fillRect(0, 0, Math.max(0, s.l - soft), g.h);
      ctx.fillStyle = fade(s.l, s.l - soft);
      ctx.fillRect(s.l - soft, 0, soft, g.h);
    }
    if (s.r < g.w) {
      ctx.fillStyle = fade(s.r, s.r + soft);
      ctx.fillRect(s.r, 0, soft, g.h);
      ctx.fillStyle = 'rgba(' + rgb + ',' + A + ')';
      ctx.fillRect(s.r + soft, 0, g.w - s.r - soft, g.h);
    }
    ctx.restore();
  }
  // the facts the focus view writes on the chart
  function ewFocusFacts(d) {
    const p = d.pts.map(x => x.p);
    const n = p.length;
    const kind = TOOLS[d.type].ew;
    const L = i => Math.abs(p[i] - p[i - 1]);
    const pc = v => (v * 100).toFixed(1) + '%';
    const x3 = v => v.toFixed(2);
    const tags = [], chans = [];
    let inval = null, ext = null;
    const good = (v, a, b) => v >= a && v <= b;
    if (kind === 'imp') {
      if (n >= 3) { const r = L(2) / L(1); tags.push({ i: 2, txt: t('efR2', { p: pc(r) }), ok: good(r, 0.382, 0.786) }); }
      if (n >= 4) { const r = L(3) / L(1); tags.push({ i: 3, txt: t('efR3', { x: x3(r) }), ok: r >= 1.0 && (Math.abs(r - 1.618) < 0.25 || Math.abs(r - 2.618) < 0.35 || r > 1.3) }); }
      if (n >= 5) { const r = L(4) / L(3); tags.push({ i: 4, txt: t('efR4', { p: pc(r) }), ok: good(r, 0.2, 0.5) }); }
      if (n >= 6) {
        const r = L(5) / L(1), r2 = L(5) / Math.abs(p[3] - p[0]);
        tags.push({ i: 5, txt: t('efR5', { x: x3(r) }) + ' · ' + t('efR5b', { x: x3(r2) }), ok: Math.abs(r - 1) < 0.2 || Math.abs(r2 - 0.618) < 0.1 || Math.abs(r - 0.618) < 0.1 });
      }
      if (n <= 3) inval = { p: p[0], i: 0 };
      else if (n <= 5) inval = { p: p[1], i: 1 };
      else ext = { p: p[5], i: 5 };
      // (the impulse channels are drawn with the count itself since version 3.4 — drawImpChan)
    } else if (kind === 'abc') {
      if (n >= 3) { const r = L(2) / L(1); tags.push({ i: 2, txt: t('efRB', { p: pc(r) }), ok: r <= 0.9 ? good(r, 0.382, 0.786) : good(r, 0.9, 1.382) }); }
      if (n >= 4) { const r = L(3) / L(1); tags.push({ i: 3, txt: t('efRC', { x: x3(r) }), ok: Math.abs(r - 1) < 0.15 || Math.abs(r - 1.618) < 0.2 || Math.abs(r - 0.618) < 0.08 }); }
      if (n === 3 && L(2) / L(1) < 1) inval = { p: p[0], i: 0 };
      if (n >= 4) ext = { p: p[3], i: 3 };
      if (n >= 3) chans.push({ a: 0, b: 2, c: 1, w: 'efChAc' });
    } else if (kind === 'tri') {
      const nm = ['', 'A', 'B', 'C', 'D', 'E'];
      for (let i = 2; i < n; i++) { const r = L(i) / L(i - 1); tags.push({ i, txt: t('efRTri', { b: nm[i], a: nm[i - 1], x: r.toFixed(2) }), ok: good(r, 0.5, 0.886) }); }
      if (n >= 3 && n < 6) inval = { p: p[n - 2], i: n - 2 };
    } else {
      const nm = kind === 'wxy' ? ['', 'W', 'X', 'Y'] : ['', 'W', 'X', 'Y', 'X', 'Z'];
      if (n >= 3) { const r = L(2) / L(1); tags.push({ i: 2, txt: t('efRX', { p: pc(r) }), ok: good(r, 0.382, 0.9) }); }
      if (n >= 4) { const r = L(3) / L(1); tags.push({ i: 3, txt: t('efRY', { x: x3(r) }), ok: Math.abs(r - 1) < 0.2 || Math.abs(r - 0.618) < 0.1 || Math.abs(r - 1.618) < 0.2 }); }
      if (n >= 6) { const r = L(5) / L(1); tags.push({ i: 5, txt: t('efRZ', { x: x3(r) }), ok: Math.abs(r - 1) < 0.2 || Math.abs(r - 0.618) < 0.1 }); }
      if (n >= 3) chans.push({ a: 0, b: 2, c: 1, w: 'efChW' });
      void nm;
    }
    return { tags, chans, inval, ext };
  }
  function ewFocusDraw(d, g) {
    const F = ewFocusFacts(d);
    const P = d.pts.map(pt => toXY(pt, g));
    const s = ewSpan(d, g);
    const col = colorOf(d) || '#9aa4b5';
    const S = SYM[ST.symbol];
    ctx.save();
    // channels: base line through two turning points + a parallel through the one in between (kept short)
    F.chans.forEach(ch => {
      const A = P[ch.a], B = P[ch.b], C = P[ch.c];
      if (!A || !B || !C || Math.abs(B.x - A.x) < 2) return;
      const k = (B.y - A.y) / (B.x - A.x);
      const xEnd = Math.min(g.w - 2, s.x1 + Math.max(120, s.span * 0.45));
      const y1 = x => A.y + k * (x - A.x);
      const dy = C.y - y1(C.x);
      ctx.strokeStyle = rgba(PAPER ? '#5b46c8' : '#a78bfa', 0.85);
      ctx.lineWidth = 1.1;
      ctx.setLineDash([7, 5]);
      seg({ x: A.x, y: A.y }, { x: xEnd, y: y1(xEnd) });
      seg({ x: C.x, y: C.y }, { x: xEnd, y: y1(xEnd) + dy });
      ctx.setLineDash([]);
      // the name sits on whichever end of the parallel line is on screen
      let ty = y1(xEnd) + dy + (dy < 0 ? -12 : 12), tx = xEnd - 2;
      if (ty < 12 || ty > g.h - 12) { tx = C.x + 60; ty = y1(tx) + dy + (dy < 0 ? -12 : 12); }
      tag(t(ch.w), tx, clamp(ty, 12, g.h - 12), PAPER ? '#5b46c8' : '#c4b5fd', 'right');
    });
    // invalidation (red) / "still extending" (amber) level
    const lvl = (o, bad) => {
      if (!o) return;
      const y = Yp(o.p);
      if (!isFinite(y)) return;
      const x0 = P[o.i] ? P[o.i].x : s.x0;
      const xe = Math.min(g.w - 2, s.r);
      const c2 = bad ? DN : '#f5b942';
      ctx.strokeStyle = rgba(c2, 0.9);
      ctx.lineWidth = 1.2;
      ctx.setLineDash([2, 4]);
      seg({ x: x0, y }, { x: xe, y });
      ctx.setLineDash([]);
      ctx.beginPath();
      ctx.arc(x0, y, 3, 0, Math.PI * 2);
      ctx.fillStyle = c2;
      ctx.fill();
      tag((bad ? t('efInval') : t('efExtend')) + ' · ' + fmtPx(S, o.p), xe - 2, y + (bad ? 12 : -12), bad ? '#ff7b86' : '#f5b942', 'right');
    };
    lvl(F.inval, true);
    lvl(F.ext, false);
    // ratio tags just beyond each wave label
    const fs = ewFs(d.deg);
    F.tags.forEach(tg => {
      const q = P[tg.i];
      if (!q) return;
      const up = d.pts[tg.i].p >= d.pts[tg.i - 1].p;
      const off = (D.lab[d.id + ':' + tg.i] || (7 + fs / 2)) + fs / 2 + 14;
      const y = up ? q.y - off : q.y + off;
      tag(tg.txt, q.x, clamp(y, 10, g.h - 10), tg.ok ? (PAPER ? '#0a8a6e' : '#5eead4') : '#f5b942', 'center');
    });
    ctx.restore();
    void col;
  }
  // the small card over the chart (desktop) with the same facts in words
  function renderEwCard() {
    let el = $('#ewCard');
    const d = D.sel ? findD(D.sel) : null;
    const on = ST.tab === 'chart' && ewFocusOn(d) && !isPhone();
    if (!on) { if (el) el.hidden = true; return; }
    if (!el) {
      el = document.createElement('div');
      el.id = 'ewCard';
      el.className = 'ew-card';
      $('#chartWrap').appendChild(el);
      el.addEventListener('click', e => {
        const b = e.target.closest('[data-ef]');
        if (!b) return;
        if (b.dataset.ef === 'off') { D.efHide = D.sel; D.measOn = false; Meas.m = null; }
        else if (b.dataset.ef === 'after') { ST.aw.after = !ST.aw.after; saveState(false); if (typeof renderAwCard === 'function') renderAwCard(); }
        else if (b.dataset.ef === 'meas') { const m = D.efInfo && D.efInfo.m; if (m) { D.measOn = true; Meas.start(m); } }
        else if (b.dataset.ef.indexOf('w:') === 0 && D.sel) { D.efw = { id: D.sel, i: +b.dataset.ef.slice(2) }; D.efwAt = performance.now(); }
        renderEwCard();
        if (b.dataset.ef.indexOf('w:') === 0) { Meas.m = null; if (D.measOn && D.efInfo && D.efInfo.m) Meas.start(D.efInfo.m); }
        D.ver++;
      });
    }
    const A = ewAnalyze(d);
    const F = ewFocusFacts(d);
    const S = SYM[ST.symbol];
    const dg = DEG[d.deg] || DEG.int;
    let h = '<div class="ewc-h">' + svg('focus') + '<span><b>' + esc(A.name) + '</b><small>' + esc(tn(dg.nm)) + ' · ' + esc(ewLabels(d.type, d.deg).slice(0, d.pts.length - 1).join(' ')) + '</small></span>' +
      '<button type="button" data-ef="off" title="' + esc(t('efOff')) + '">' + svg('close') + '</button></div>';
    // which wave's Fibonacci is drawn (tap a wave label on the chart does the same)
    const wv = efWaveOf(d), labs = ewLabels(d.type, d.deg);
    const opts = [];
    for (let i = 1; i < d.pts.length; i++) if (waveFib(d, i)) opts.push(i);
    if (opts.length) h += '<div class="ewc-fib"><span>' + esc(t('efFibPick')) + '</span>' + opts.map(i => '<button type="button" data-ef="w:' + i + '" class="' + (wv === i ? 'on' : '') + '">' + esc(labs[i - 1] || String(i)) + '</button>').join('') + '</div>';
    h += efInfoHTML(d, wv);
    if (F.tags.length) h += '<div class="ewc-chips">' + F.tags.map(tg => '<span class="' + (tg.ok ? 'ok' : 'wa') + '">' + esc(tg.txt) + '</span>').join('') + '</div>';
    if (F.inval) h += '<div class="ewc-row bad">' + svg('warn') + '<span>' + esc(t('efInval')) + '</span><b>' + esc(fmtPx(S, F.inval.p)) + '</b></div>';
    if (F.ext) h += '<div class="ewc-row wa">' + svg('info') + '<span>' + esc(t('efExtend')) + '</span><b>' + esc(fmtPx(S, F.ext.p)) + '</b></div>';
    const main = A.marks.filter(m => m.main || m.k === 'zone').slice(0, 2);
    main.forEach(m => {
      const v = m.k === 'zone' ? fmtPx(S, Math.min(m.a, m.b)) + ' – ' + fmtPx(S, Math.max(m.a, m.b)) : fmtPx(S, m.a);
      h += '<div class="ewc-row ok">' + svg('target') + '<span>' + esc(m.label) + '</span><b>' + esc(v) + '</b></div>';
    });
    h += '<button type="button" class="aw-after' + (ST.aw.after ? ' on' : '') + '" data-ef="after"><i></i>' + esc(t('afterBtn')) + '</button>';
    h += '<div class="ewc-note">' + esc(t('efNote')) + '</div>';
    if (el.innerHTML !== h) el.innerHTML = h;
    el.hidden = false;
  }

  // ---------- auto wave count (large + small structure) ----------
  // Ported from the SPACEZ TERMINAL Auto Wave Count (part-76): swings (ZigZag on highs / lows, size from the market's
  // own volatility) → every Elliott template that could explain the latest swings is tested against the hard rules
  // (a broken rule throws the count away) → the survivors are scored on the usual guidelines → the best three per size.
  const AW = {
    res: null, key: '', timer: 0, lastRun: 0, pick: { big: 0, small: 0 },
    dirty() { clearTimeout(this.timer); if (ST && ST.aw && ST.aw.on) this.timer = setTimeout(() => this.run(), 250); },
    toggle() {
      ST.aw.on = !ST.aw.on;
      saveState(false);
      Island.flash('autowave', t(ST.aw.on ? 'awOnMsg' : 'awOffMsg'), { ms: 1400 });
      if (ST.aw.on && ST.aw.sys) this.run(); else this.res = null;
      renderTools();
      this.card();
      D.ver++;
    },
    check() {
      if (!ST.aw.on || !bars.length) return;
      const k = loadedKey + '|' + bars.length + '|' + bars[0].time;
      const now = Date.now();
      if (k !== this.key || now - this.lastRun > 6000) this.run();
    },
    run() {
      if (!ST.aw.on || !bars.length) { this.res = null; this.card(); return; }
      this.key = loadedKey + '|' + bars.length + '|' + bars[0].time;
      this.lastRun = Date.now();
      const out = {};
      [['big', 1500, 34], ['small', 320, 8]].forEach(([k, win, mult]) => {
        const from = Math.max(0, bars.length - win);
        out[k] = awAnalyse(from, mult);
      });
      this.res = out;
      ['big', 'small'].forEach(k => { if (!out[k].list[this.pick[k]]) this.pick[k] = 0; });
      this.card();
      D.ver++;
    },
    card() { renderAwCard(); }
  };
  function awStdev(a) { let m = 0, i; for (i = 0; i < a.length; i++) m += a[i]; m /= a.length; let v = 0; for (i = 0; i < a.length; i++) v += (a[i] - m) * (a[i] - m); return Math.sqrt(v / Math.max(1, a.length - 1)); }
  function awZigzag(from, th) {
    const piv = [];
    const H = i => bars[i].high, Lo = i => bars[i].low;
    let dir = 0, ext = from, hi = from, lo = from;
    for (let i = from + 1; i < bars.length; i++) {
      if (dir === 0) {
        if (H(i) > H(hi)) hi = i;
        if (Lo(i) < Lo(lo)) lo = i;
        if (hi > lo && H(hi) >= Lo(lo) * (1 + th)) { piv.push({ i: lo, p: Lo(lo) }); dir = 1; ext = hi; }
        else if (lo > hi && Lo(lo) <= H(hi) * (1 - th)) { piv.push({ i: hi, p: H(hi) }); dir = -1; ext = lo; }
        continue;
      }
      if (dir === 1) {
        if (H(i) >= H(ext)) ext = i;
        else if (Lo(i) <= H(ext) * (1 - th)) { piv.push({ i: ext, p: H(ext) }); dir = -1; ext = i; }
      } else {
        if (Lo(i) <= Lo(ext)) ext = i;
        else if (H(i) >= Lo(ext) * (1 + th)) { piv.push({ i: ext, p: Lo(ext) }); dir = 1; ext = i; }
      }
    }
    if (dir !== 0) piv.push({ i: ext, p: dir === 1 ? H(ext) : Lo(ext), live: true });
    return piv;
  }
  function awClose(x, tg, tol) { return Math.max(0, 1 - Math.abs(x - tg) / tol); }
  function awLegs(P) { const o = []; for (let k = 1; k < P.length; k++) o.push(Math.abs(P[k].p - P[k - 1].p)); return o; }
  // each template: pivots used, labels, test → null (a rule is broken) or the reading
  const AW_TPL = [
    { id: 'impDone', n: 6, type: 'ew5', test(P, d) {
      const w = awLegs(P), g = [];
      if (d * (P[2].p - P[0].p) <= 0 || (w[2] < w[0] && w[2] < w[4]) || d * (P[4].p - P[1].p) <= 0 || d * (P[3].p - P[1].p) <= 0) return null;
      if (d * (P[5].p - P[3].p) <= 0 && w[4] < w[0] * 0.3) return null;
      const r2 = w[1] / w[0], r3 = w[2] / w[0], r4 = w[3] / w[2], r5a = w[4] / w[0], r5b = w[4] / Math.abs(P[3].p - P[0].p);
      let s = 40 + 10 * awClose(r2, 0.59, 0.3) + 14 * Math.max(awClose(r3, 1.618, 0.45), awClose(r3, 2.618, 0.6)) + 10 * awClose(r4, 0.382, 0.22) + 10 * Math.max(awClose(r5a, 1, 0.3), awClose(r5b, 0.618, 0.2));
      if (Math.abs(r2 - r4) > 0.15) { s += 5; g.push('Alternation W2 ' + Math.round(r2 * 100) + '% / W4 ' + Math.round(r4 * 100) + '%'); }
      if (w[2] >= w[0] && w[2] >= w[4]) { s += 5; g.push(lang() === 'th' ? 'Wave 3 ยาวที่สุด' : 'Wave 3 is the longest'); }
      const E = P[5].p, len = E - P[0].p;
      return { s, g, rules: 3, inval: { p: E, ext: true }, tg: ST.aw.after ? [{ a: E - len * 0.382, b: E - len * 0.618, w: lang() === 'th' ? 'โซนปรับฐาน 38.2–61.8%' : 'Correction 38.2–61.8%' }] : [] };
    } },
    { id: 'impW4', n: 5, type: 'ew5', test(P, d) {
      const w = awLegs(P), g = [];
      if (d * (P[2].p - P[0].p) <= 0 || d * (P[3].p - P[1].p) <= 0 || d * (P[4].p - P[1].p) <= 0 || w[2] < w[0] * 0.9) return null;
      const r2 = w[1] / w[0], r3 = w[2] / w[0], r4 = w[3] / w[2];
      let s = 38 + 10 * awClose(r2, 0.59, 0.3) + 14 * Math.max(awClose(r3, 1.618, 0.45), awClose(r3, 2.618, 0.6)) + 10 * awClose(r4, 0.382, 0.22);
      if (Math.abs(r2 - r4) > 0.15) { s += 5; g.push('Alternation'); }
      const b = P[4].p, t1 = b + d * w[0], t2 = b + d * 0.618 * Math.abs(P[3].p - P[0].p);
      return { s, g, rules: 3, inval: { p: P[1].p }, tg: [{ a: t1, b: t2, w: 'W5 = W1 · 0.618×(0→3)' }] };
    } },
    { id: 'impW3', n: 4, type: 'ew5', live: true, test(P, d) {
      const w = awLegs(P), g = [];
      if (d * (P[2].p - P[0].p) <= 0 || d * (P[3].p - P[1].p) <= 0) return null;
      const r2 = w[1] / w[0], r3 = w[2] / w[0];
      const s = 34 + 12 * awClose(r2, 0.59, 0.3) + (r3 < 1.618 ? 8 : 4);
      const b = P[2].p;
      return { s, g, rules: 2, inval: { p: P[0].p }, tg: [{ a: b + d * 1.618 * w[0], b: b + d * 2.618 * w[0], w: 'W3 = 1.618–2.618 × W1' }] };
    } },
    { id: 'impW2', n: 3, type: 'ew5', test(P, d) {
      const w = awLegs(P);
      if (d * (P[2].p - P[0].p) <= 0) return null;
      const r2 = w[1] / w[0];
      const s = 30 + 14 * awClose(r2, 0.59, 0.25);
      const b = P[2].p;
      return { s, g: [], rules: 1, inval: { p: P[0].p }, tg: [{ a: b + d * w[0], b: b + d * 1.618 * w[0], w: 'W3 ≥ 1.0–1.618 × W1' }] };
    } },
    { id: 'zzDone', n: 4, type: 'ewabc', corr: true, test(P, d) {
      const w = awLegs(P);
      if (d * (P[2].p - P[0].p) <= 0 || d * (P[3].p - P[1].p) <= 0) return null;
      const rb = w[1] / w[0], rc = w[2] / w[0];
      if (rb > 0.9) return null;
      const s = 36 + 10 * awClose(rb, 0.55, 0.3) + 14 * Math.max(awClose(rc, 1, 0.25), awClose(rc, 1.618, 0.35), awClose(rc, 0.618, 0.15) * 0.7);
      const C = P[3].p, len = P[0].p - C;
      return { s, g: ['C = ' + rc.toFixed(2) + ' × A'], rules: 2, inval: { p: C, ext: true }, tg: [{ a: C + len * 0.618, b: C + len, w: lang() === 'th' ? 'ย้อนกลับ 61.8–100%' : 'Retrace 61.8–100%' }] };
    } },
    { id: 'zzC', n: 3, type: 'ewabc', corr: true, test(P, d) {
      const w = awLegs(P);
      if (d * (P[2].p - P[0].p) <= 0) return null;
      const rb = w[1] / w[0];
      if (rb > 0.9) return null;
      const s = 30 + 12 * awClose(rb, 0.55, 0.3);
      const B = P[2].p;
      return { s, g: ['B ' + Math.round(rb * 100) + '% A'], rules: 1, inval: { p: P[0].p }, tg: [{ a: B + d * w[0], b: B + d * 1.618 * w[0], w: 'C = 1.0–1.618 × A' }] };
    } },
    { id: 'flatDone', n: 4, type: 'ewabc', corr: true, test(P) {
      const w = awLegs(P);
      const rb = w[1] / w[0], rc = w[2] / w[0];
      if (rb < 0.9 || rb > 1.45 || rc < 0.85) return null;
      const s = 32 + 10 * awClose(rb, 1.0, 0.25) + 10 * Math.max(awClose(rc, 1, 0.2), awClose(rc, 1.618, 0.3));
      const C = P[3].p, len = P[2].p - C;
      return { s, g: ['B ' + Math.round(rb * 100) + '% A' + (rb > 1 ? ' (Expanded)' : '')], rules: 1, inval: { p: C, ext: true }, tg: [{ a: C + len * 0.618, b: C + len, w: lang() === 'th' ? 'ย้อนกลับ 61.8–100%' : 'Retrace 61.8–100%' }] };
    } },
    { id: 'triDone', n: 6, type: 'ewtri', corr: true, test(P) {
      const w = awLegs(P);
      // contracting: every leg shorter than the one before it, and each turn inside the previous one
      for (let k = 1; k < 5; k++) if (w[k] >= w[k - 1] * 0.98) return null;
      const avg = (w[1] / w[0] + w[2] / w[1] + w[3] / w[2] + w[4] / w[3]) / 4;
      const s = 28 + 14 * awClose(avg, 0.7, 0.2);
      const E = P[5].p, A = P[1].p - P[0].p;
      return { s, g: ['avg leg ' + avg.toFixed(2)], rules: 1, inval: { p: P[3].p }, tg: [{ a: E + A * 0.75, b: E + A * 1.25, w: lang() === 'th' ? 'แรงพุ่ง ≈ ความกว้าง A' : 'Thrust ≈ width of A' }] };
    } }
  ];
  function awAnalyse(from, mult) {
    const c = [];
    for (let i = Math.max(1, from); i < bars.length; i++) c.push(Math.log(bars[i].close / bars[i - 1].close));
    const vol = c.length > 5 ? awStdev(c) : 0.01;
    const th = clamp(vol * Math.sqrt(mult) * 1.15, 0.0015, 0.45);
    const piv = awZigzag(from, th);
    const trend = bars[bars.length - 1].close > bars[Math.max(0, bars.length - 200)].close ? 1 : -1;
    const list = [];
    AW_TPL.forEach(tp => {
      if (piv.length < tp.n) return;
      const P = piv.slice(piv.length - tp.n);
      if (tp.live && !P[P.length - 1].live) return;
      const d = P[1].p > P[0].p ? 1 : -1;
      const r = tp.test(P, d);
      if (!r) return;
      if ((tp.corr && d !== trend) || (!tp.corr && d === trend)) r.s += 6;
      r.id = tp.id; r.type = tp.type; r.P = P; r.d = d;
      list.push(r);
    });
    list.sort((a, b) => b.s - a.s);
    const top = list.slice(0, 3);
    const sum = top.reduce((a, r) => a + Math.max(1, r.s - 20), 0) || 1;
    top.forEach(r => { r.share = Math.round(100 * Math.max(1, r.s - 20) / sum); });
    return { list: top, th, piv: piv.length, from };
  }
  // the counts drawn on the chart (thin, see-through; not saved until the owner says so)
  function drawAutoWave(g) {
    if (!ST.aw.on || !AW.res) return;
    const S = SYM[ST.symbol];
    [['big', 'int', '#c4b5fd'], ['small', 'min', '#7dd3fc']].forEach(([k, deg, col0]) => {
      if (ST.aw.size !== 'both' && ST.aw.size !== k) return;
      const R = AW.res[k];
      const r = R && R.list[AW.pick[k]];
      if (!r) return;
      const col = PAPER ? (k === 'big' ? '#5b46c8' : '#0b6fa8') : col0;
      const pts = r.P.map(x => ({ t: bars[x.i] ? bars[x.i].time : 0, p: x.p }));
      const Q2 = pts.map(p => toXY(p, g));
      if (Q2.some(q => !isFinite(q.x) || !isFinite(q.y))) return;
      ctx.save();
      ctx.strokeStyle = rgba(col, 0.75);
      ctx.lineWidth = k === 'big' ? 1.4 : 1;
      ctx.setLineDash(k === 'big' ? [] : [4, 3]);
      ctx.beginPath();
      Q2.forEach((q, i) => (i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y)));
      ctx.stroke();
      ctx.setLineDash([]);
      const labs = ewLabels(r.type, deg);
      const fs = ewFs(deg);
      for (let i = 1; i < Q2.length; i++) {
        const up = pts[i].p >= pts[i - 1].p;
        const off = 7 + fs / 2 + (k === 'small' ? 0 : fs + 6);
        let lb = labs[i - 1] || '';
        if (r.P[i].live && i === Q2.length - 1) lb += '?';
        waveLabel(lb, Q2[i].x, Q2[i].y, up, col, (DEG[deg] || DEG.int).circle, off, fs);
      }
      // next-wave target zone, ahead of the last swing
      const last = Q2[Q2.length - 1];
      const span = Math.max(60, last.x - Q2[0].x);
      const xa = Math.min(g.w - 30, last.x + 8), xb = Math.min(g.w - 2, last.x + Math.max(110, span * 0.4));
      (r.tg || []).forEach(z => {
        const ya = Yp(z.a), yb = Yp(z.b);
        if (!isFinite(ya) || !isFinite(yb)) return;
        ctx.fillStyle = rgba(col, 0.1);
        ctx.fillRect(xa, Math.min(ya, yb), xb - xa, Math.abs(yb - ya));
        ctx.strokeStyle = rgba(col, 0.55);
        ctx.lineWidth = 1;
        ctx.setLineDash([4, 3]);
        ctx.strokeRect(xa + 0.5, Math.min(ya, yb) + 0.5, xb - xa, Math.abs(yb - ya));
        ctx.setLineDash([]);
        tag(z.w, xb - 2, Math.min(ya, yb) - 11, col, 'right');
      });
      if (r.inval) {
        const y = Yp(r.inval.p);
        if (isFinite(y)) {
          const c2 = r.inval.ext ? '#f5b942' : DN;
          ctx.strokeStyle = rgba(c2, 0.8);
          ctx.setLineDash([2, 4]);
          seg({ x: Q2[0].x, y }, { x: xb, y });
          ctx.setLineDash([]);
          tag((r.inval.ext ? t('efExtend') : t('awInval')) + ' ' + fmtPx(S, r.inval.p), xb - 2, y + 12, r.inval.ext ? '#f5b942' : '#ff7b86', 'right');
        }
      }
      ctx.restore();
    });
  }
  let awCardKey = '';
  function renderAwCard() {
    let el = $('#awCard');
    const on = ST.tab === 'chart' && ST.aw.on && ST.aw.card !== false;
    let chip = $('#awChip');
    if (!chip && ST.aw.on) {
      chip = document.createElement('button');
      chip.type = 'button';
      chip.id = 'awChip';
      chip.className = 'aw-chip';
      chip.addEventListener('click', () => { ST.aw.card = true; saveState(false); renderAwCard(); });
      $('#chartWrap').appendChild(chip);
    }
    if (chip) {
      chip.innerHTML = svg('autowave') + '<span>' + esc(t('awShow')) + '</span>';
      chip.hidden = !(ST.tab === 'chart' && ST.aw.on && ST.aw.card === false);
    }
    const cw = $('#chartWrap');
    if (cw) cw.classList.toggle('aw-open', on);
    if (!on) { if (el) el.hidden = true; return; }
    if (!el) {
      el = document.createElement('div');
      el.id = 'awCard';
      el.className = 'aw-card';
      $('#chartWrap').appendChild(el);
      el.addEventListener('click', onAwCard);
    }
    const S = SYM[ST.symbol];
    const R = AW.res;
    const sz = ST.aw.size;
    let h = '<div class="awc-h">' + svg('autowave') + '<b>' + esc(t('awBtn3')) + '</b>' +
      '<button type="button" data-aw="hide" title="' + esc(t('awHide')) + '">' + svg('chev') + '</button>' +
      '<button type="button" data-aw="off" title="' + esc(t('awOffMsg')) + '">' + svg('close') + '</button></div>';
    // version 3.2: first what the owner's own counts point to, then (if wanted) the system's own count
    // version 3.3: the main count's levels, then the check of the whole structure (every degree)
    const T3 = stBuild();
    h += leadCardHTML(T3, stLead(T3)) + treeHTML(T3);
    h += '<button type="button" class="awc-sys' + (ST.aw.sys ? ' on' : '') + '" data-aw="sys">' + svg(ST.aw.sys ? 'check' : 'plus') + esc(t('awSysOn')) + '</button>';
    h += awRangeHTML();
    if (ST.aw.sys) h += '<div class="awc-seg">' + [['both', t('awBoth')], ['big', t('awBig')], ['small', t('awSmall')]].map(([k, w]) => '<button type="button" data-aw="size:' + k + '" class="' + (sz === k ? 'on' : '') + '">' + esc(w) + '</button>').join('') + '</div>';
    ['big', 'small'].forEach(k => {
      if (!ST.aw.sys) return;
      if (sz !== 'both' && sz !== k) return;
      const L = R && R[k] ? R[k].list : [];
      h += '<div class="awc-sec"><div class="awc-t"><i class="' + k + '"></i>' + esc(t(k === 'big' ? 'awBig' : 'awSmall')) + '</div>';
      if (!L.length) h += '<div class="awc-none">' + esc(t('awNone')) + '</div>';
      L.forEach((r, i) => {
        const z = r.tg && r.tg[0];
        h += '<button type="button" class="awc-row' + (AW.pick[k] === i ? ' on' : '') + '" data-aw="pick:' + k + ':' + i + '">' +
          '<span class="awc-n"><b>' + esc(t('aw_' + r.id)) + '</b><small>' + esc(t(i ? 'awAlt' : 'awPrimary')) + ' · ' + esc(t('awShare')) + ' ' + r.share + '%</small></span>' +
          '<span class="awc-bar"><i style="width:' + r.share + '%"></i></span>' +
          (AW.pick[k] === i ? '<span class="awc-d">' +
            (r.inval ? '<em class="' + (r.inval.ext ? 'wa' : 'bad') + '">' + esc(r.inval.ext ? t('efExtend') : t('awInval')) + ' <b>' + esc(fmtPx(S, r.inval.p)) + '</b></em>' : '') +
            (z ? '<em class="ok">' + esc(t('awTgt')) + ' <b>' + esc(fmtPx(S, Math.min(z.a, z.b)) + ' – ' + fmtPx(S, Math.max(z.a, z.b))) + '</b></em>' : '') +
            (r.g && r.g.length ? '<em>' + esc(r.g.join(' · ')) + '</em>' : '') + '</span>' : '') +
        '</button>';
      });
      if (L.length) h += '<button type="button" class="awc-save" data-aw="save:' + k + '">' + svg('plus') + esc(t('awSave')) + '</button>';
      h += '</div>';
    });
    h += '<div class="awc-note">' + esc(t('awNote')) + '</div>';
    if (el.innerHTML !== h) el.innerHTML = h;
    el.hidden = false;
  }
  function onAwCard(e) {
    const b = e.target.closest('[data-aw]');
    if (!b) return;
    e.stopPropagation();
    const v = b.dataset.aw.split(':');
    if (v[0] === 'off') { AW.toggle(); return; }
    if (v[0] === 'hide') { ST.aw.card = false; saveState(false); renderAwCard(); return; }
    if (v[0] === 'size') { ST.aw.size = v[1]; saveState(false); }
    else if (v[0] === 'sys') { ST.aw.sys = !ST.aw.sys; saveState(false); if (ST.aw.sys) AW.run(); }
    else if (v[0] === 'lead') {
      const T3 = stBuild(), ids = T3.roots.map(n => n.id), cur = stLead(T3);
      if (!ST.aw.lead) ST.aw.lead = ids.length > 1 ? ids[(ids.indexOf(cur ? cur.id : '') + 1) % ids.length] : '';
      else { const i = ids.indexOf(ST.aw.lead); ST.aw.lead = i < 0 || i + 1 >= ids.length ? '' : ids[i + 1]; }
      if (ST.aw.lead && cur && ST.aw.lead === cur.id && ids.length > 1) ST.aw.lead = ids[(ids.indexOf(cur.id) + 1) % ids.length];
      saveState(false);
    }
    else if (v[0] === 'after') { ST.aw.after = !ST.aw.after; saveState(false); renderEwCard(); }
    else if (v[0] === 'pin') { const d = findD(v[1]); if (d) { pushUndo(); d.pin = !d.pin; if (!d.pin) delete d.pin; d.updated = Date.now(); changed(); } }
    else if (v[0] === 'show') { const d = findD(v[1]); if (d) { D.sel = d.id; D.lastEw = d.id; D.panel = null; renderProps(); } }
    else if (v[0] === 'pick') AW.pick[v[1]] = +v[2];
    else if (v[0] === 'rng') awRangeAct(v[1]);
    else if (v[0] === 'save') {
      const r = AW.res && AW.res[v[1]] && AW.res[v[1]].list[AW.pick[v[1]]];
      if (r) {
        pushUndo();
        const deg = v[1] === 'big' ? 'int' : 'min';
        const d = newDrawing(r.type, r.P.map(x => ({ t: bars[x.i].time, p: x.p })));
        d.deg = deg;
        d.color = DEG[deg].col;
        d.ln = 'solid';
        delete d.vis;
        dList().push(d);
        D.sel = d.id;
        changed();
        Island.flash('check', t('awSaved'), { ms: 1600 });
      }
    }
    renderAwCard();
    D.ver++;
  }

  /* ===================================================================
     9d. VERSION 3.2 — targets from the owner's own counts (zones, invalidation, rule warnings, the swings inside each
         wave, pins) · Fibonacci of a picked wave in focus mode · Fibonacci placed from a count / snapped to highs-lows ·
         the price scale can never be left off the candles
     =================================================================== */
  function lastPx() { return bars.length ? bars[bars.length - 1].close : NaN; }
  function barAt(tm) {
    // the bar that starts at (or just before) this time
    let lo = 0, hi = times.length - 1;
    if (hi < 0) return -1;
    if (tm <= times[0]) return 0;
    if (tm >= times[hi]) return hi;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (times[m] <= tm) lo = m; else hi = m; }
    return lo;
  }

  // ---------- what comes next for one of the owner's counts ----------
  function pjFacts(d) {
    const p = d.pts.map(x => x.p), n = p.length;
    const kind = TOOLS[d.type].ew;
    const dir = p[1] >= p[0] ? 1 : -1;
    const L = i => Math.abs(p[i] - p[i - 1]);
    const zones = [], lines = [];
    let inval = null, brkUp = dir === -1; // brkUp: the count breaks when price goes ABOVE the invalidation
    const Z = (a, b, w, main) => zones.push({ a, b, w, main: !!main });
    if (kind === 'imp') {
      if (n === 2) { Z(p[1] - dir * 0.5 * L(1), p[1] - dir * 0.618 * L(1), 'pjW2', 1); inval = p[0]; }
      else if (n === 3) { Z(p[2] + dir * 1.618 * L(1), p[2] + dir * 2.618 * L(1), 'pjW3', 1); inval = p[0]; }
      else if (n === 4) { Z(p[3] - dir * 0.236 * L(3), p[3] - dir * 0.382 * L(3), 'pjW4', 1); inval = p[1]; }
      else if (n === 5) {
        Z(p[4] + dir * L(1), p[4] + dir * 0.618 * Math.abs(p[3] - p[0]), 'pjW5', 1);
        if (L(3) < L(1)) lines.push({ p: p[4] + dir * L(3), w: 'pjCap5' });
        inval = p[1];
      } else if (n >= 6) { const len = p[5] - p[0]; Z(p[5] - len * 0.382, p[5] - len * 0.618, 'pjAfter', 1); }
    } else if (kind === 'abc') {
      if (n === 2) { Z(p[1] - dir * 0.5 * L(1), p[1] - dir * 0.618 * L(1), 'pjB', 1); inval = p[0]; }
      else if (n === 3) { Z(p[2] + dir * L(1), p[2] + dir * 1.618 * L(1), 'pjC', 1); if (L(2) < L(1)) inval = p[0]; }
      else if (n >= 4) { const len = p[0] - p[3]; Z(p[3] + len * 0.618, p[3] + len, 'pjAfterC', 1); }
    } else if (kind === 'tri') {
      if (n >= 2 && n < 6) {
        const nd = p[n - 1] >= p[n - 2] ? -1 : 1; // the next leg turns back
        Z(p[n - 1] + nd * 0.618 * L(n - 1), p[n - 1] + nd * 0.786 * L(n - 1), 'pjTri', 1);
        if (n >= 3) { inval = p[n - 2]; brkUp = nd === 1; }
      } else if (n >= 6) {
        const td = p[1] >= p[0] ? -1 : 1; // the thrust goes the way leg B went
        Z(p[5] + td * 0.75 * L(1), p[5] + td * 1.25 * L(1), 'pjThrust', 1);
      }
    } else {
      // W-X-Y (and W-X-Y-X-Z)
      if (n === 2) Z(p[1] - dir * 0.5 * L(1), p[1] - dir * 0.786 * L(1), 'pjX', 1);
      else if (n === 3) Z(p[2] + dir * 0.618 * L(1), p[2] + dir * L(1), 'pjY', 1);
      else if (n === 4 && d.type === 'ewwxyxz') Z(p[3] - dir * 0.5 * L(3), p[3] - dir * 0.786 * L(3), 'pjX', 1);
      else if (n === 5) Z(p[4] + dir * 0.618 * L(1), p[4] + dir * L(1), 'pjZ', 1);
      else { const len = p[0] - p[n - 1]; Z(p[n - 1] + len * 0.618, p[n - 1] + len, 'pjAfterC', 1); }
    }
    const A = ewAnalyze(d);
    const warn = A.rows.filter(r => r.cls === 'bad').map(r => r.txt);
    const px = lastPx();
    const broke = inval != null && isFinite(px) && (brkUp ? px > inval : px < inval);
    const z = zones.find(q => q.main) || zones[0];
    let dist = null, inZone = false;
    if (z && isFinite(px)) {
      const lo = Math.min(z.a, z.b), hi = Math.max(z.a, z.b);
      if (px >= lo && px <= hi) inZone = true;
      else dist = Math.min(Math.abs(px - lo), Math.abs(px - hi)) / px * 100;
    }
    const labs = ewLabels(d.type, d.deg);
    return { kind, n, zones, lines, inval, broke, warn, inZone, dist, name: A.name, next: labs[n - 1] || '', labs };
  }
  // the swings inside each wave of a count (a sub-wave = a move of at least ~18% of the wave)
  function innerLegs(ia, ib, pa, pb) {
    const dir = pb >= pa ? 1 : -1;
    const R = Math.abs(pb - pa) * 0.18;
    let legs = 1, cur = dir, ext = pa;
    for (let i = ia + 1; i <= ib; i++) {
      const hi = bars[i].high, lo = bars[i].low;
      if (cur === 1) { if (hi > ext) ext = hi; else if (ext - lo >= R) { legs++; cur = -1; ext = lo; } }
      else { if (lo < ext) ext = lo; else if (hi - ext >= R) { legs++; cur = 1; ext = hi; } }
    }
    return legs;
  }
  function innerCheck(d) {
    const kind = TOOLS[d.type].ew;
    const labs = ewLabels(d.type, d.deg);
    const out = [];
    for (let i = 1; i < d.pts.length; i++) {
      const a = d.pts[i - 1], b = d.pts[i];
      const ia = barAt(Math.min(a.t, b.t)), ib = barAt(Math.max(a.t, b.t));
      const w = labs[i - 1] || String(i);
      // what kind of wave this is: 5 = motive, 3 = corrective, 0 = could be either (wave A)
      const exp = kind === 'imp' ? (i % 2 ? 5 : 3) : kind === 'abc' ? (i === 1 ? 0 : i === 2 ? 3 : 5) : 3;
      if (ia < 0 || ib - ia < 6) { out.push({ cls: 'info', txt: t('awInnerFew', { w }) }); continue; }
      const n = innerLegs(ia, ib, a.p, b.p);
      if (n <= 1) out.push({ cls: 'info', txt: t('awInner1', { w }) });
      else if (exp === 5) out.push(n >= 5 ? { cls: 'ok', txt: t('awInner5', { w, n }) } : { cls: 'wa', txt: t('awInnerOdd5', { w, n }) });
      else if (exp === 3) out.push(n === 3 ? { cls: 'ok', txt: t('awInner3', { w, n }) } : n >= 5 ? { cls: 'wa', txt: t('awInnerOdd3', { w, n }) } : { cls: 'info', txt: t('awInner3', { w, n }) });
      else out.push({ cls: 'ok', txt: (n >= 5 ? t('awInner5', { w, n }) : t('awInner3', { w, n })) });
    }
    return out;
  }
  function myCounts() {
    return dList().filter(d => TOOLS[d.type] && TOOLS[d.type].ew && visibleD(d) && d.pts.length >= 2).sort((a, b) => (b.updated || 0) - (a.updated || 0));
  }
  // the target zone(s) of a count, drawn ahead of its last point
  function drawProjection(d, g) {
    const nd = stBuild().nodes.find(n => n.id === d.id);
    if (nd) drawTargets([nd], g);
  }
  function drawProjection32(d, g) {
    const F = pjFacts(d);
    if (!F.zones.length && F.inval == null) return;
    const S = SYM[ST.symbol];
    const P = d.pts.map(pt => toXY(pt, g));
    const last = P[P.length - 1];
    if (!isFinite(last.x)) return;
    const span = Math.max(60, last.x - P[0].x);
    const col0 = colorOf(d);
    const col = isHex(col0) ? col0 : '#a78bfa';
    const xa = Math.min(g.w - 40, last.x + 10), xb = Math.min(g.w - 2, last.x + Math.max(130, span * 0.45));
    ctx.save();
    ctx.setLineDash([]);
    F.zones.forEach(z => {
      const ya = Yp(z.a), yb = Yp(z.b);
      if (!isFinite(ya) || !isFinite(yb)) return;
      const y0 = Math.min(ya, yb), h = Math.max(2, Math.abs(yb - ya));
      const gr = ctx.createLinearGradient(xa, 0, xb, 0);
      gr.addColorStop(0, rgba(col, 0.04));
      gr.addColorStop(1, rgba(col, 0.2));
      ctx.fillStyle = gr;
      roundRect(xa, y0, xb - xa, h, 4);
      ctx.fill();
      ctx.strokeStyle = rgba(col, 0.75);
      ctx.lineWidth = 1;
      ctx.setLineDash([5, 4]);
      ctx.stroke();
      ctx.setLineDash([]);
      // the middle of the zone
      ctx.strokeStyle = rgba(col, 0.5);
      seg({ x: xa, y: y0 + h / 2 }, { x: xb, y: y0 + h / 2 });
      tag(t(z.w), xb - 2, y0 - 11, inkC(col), 'right');
      tag(fmtPx(S, Math.max(z.a, z.b)) + ' – ' + fmtPx(S, Math.min(z.a, z.b)), xb - 2, y0 + h + 11, inkC(col), 'right');
    });
    F.lines.forEach(l => {
      const y = Yp(l.p);
      if (!isFinite(y)) return;
      ctx.strokeStyle = 'rgba(245,185,66,.85)';
      ctx.setLineDash([3, 3]);
      seg({ x: xa, y }, { x: xb, y });
      ctx.setLineDash([]);
      tag(t(l.w + 's'), xb - 2, y - 11, '#f5b942', 'right');
    });
    if (F.inval != null) {
      const y = Yp(F.inval);
      if (isFinite(y)) {
        ctx.strokeStyle = rgba(DN, 0.9);
        ctx.setLineDash([2, 4]);
        seg({ x: last.x, y }, { x: xb, y });
        ctx.setLineDash([]);
        tag(t('pjInv') + ' ' + fmtPx(S, F.inval), xb - 2, y + 12, F.broke ? '#ff4d5e' : '#ff7b86', 'right');
      }
    }
    // a small pin mark when the count is pinned
    if (d.pin) {
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(xa + 6, (Yp(F.zones[0] ? F.zones[0].a : F.inval) || 0) - 4, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
  // version 3.3: only the main count (assistant on) + pinned counts, one clean set of bands; in focus mode only the
  // picked count shows its levels (drawn by render after the focus veil)
  function drawProjections(g, dim) {
    if (dim) return;
    const T = stBuild();
    const list = T.nodes.filter(n => n.d.pin && visibleD(n.d));
    const lead = ST.aw.on ? stLead(T) : null;
    if (lead && list.indexOf(lead) < 0 && visibleD(lead.d)) list.unshift(lead);
    if (list.length) drawTargets(list, g);
  }
  function mineCardHTML() {
    const S = SYM[ST.symbol];
    const list = myCounts().slice(0, 4);
    let h = '<div class="awc-sec mine"><div class="awc-t"><i class="mine"></i>' + esc(t('awMine')) + '</div>';
    if (!list.length) return h + '<div class="awc-none">' + esc(t('awMineNone')) + '</div></div>';
    list.forEach(d => {
      const F = pjFacts(d);
      const dg = DEG[d.deg] || DEG.int;
      const z = F.zones.find(q => q.main) || F.zones[0];
      h += '<div class="awm"><div class="awm-h"><i style="background:' + dg.col + '"></i><b>' + esc(F.name) + '</b><small>' + esc(tn(dg.nm)) + ' · ' + esc(F.labs.slice(0, F.n - 1).join(' ')) + '</small></div>';
      if (F.next) h += '<div class="awm-s">' + esc(t('awNow')) + ': ' + esc(t('awWait')) + ' <b>' + esc(F.next) + '</b></div>';
      if (z) {
        h += '<div class="awm-z"><span>' + esc(t(z.w)) + '</span><b>' + esc(fmtPx(S, Math.max(z.a, z.b)) + ' – ' + fmtPx(S, Math.min(z.a, z.b))) + '</b>' +
          (F.inZone ? '<em class="ok">' + esc(t('awInZone')) + '</em>' : F.dist != null ? '<em>' + esc(t('awDist', { p: F.dist.toFixed(2) + '%' })) + '</em>' : '') + '</div>';
      }
      if (F.inval != null) h += '<div class="awm-r ' + (F.broke ? 'bad' : 'iv') + '">' + svg('warn') + '<span>' + esc(F.broke ? t('awBroke', { px: fmtPx(S, lastPx()), iv: fmtPx(S, F.inval) }) : t('pjInv') + ' ' + fmtPx(S, F.inval)) + '</span></div>';
      F.lines.forEach(l => { h += '<div class="awm-r wa">' + svg('info') + '<span>' + esc(t(l.w)) + ' · ' + esc(fmtPx(S, l.p)) + '</span></div>'; });
      F.warn.forEach(w => { h += '<div class="awm-r bad">' + svg('warn') + '<span>' + esc(t('awWarn')) + ': ' + esc(w) + '</span></div>'; });
      const inner = innerCheck(d);
      if (inner.length) h += '<div class="awm-in"><div class="awm-it">' + esc(t('awInner')) + '</div>' + inner.map(r => '<span class="' + r.cls + '">' + esc(r.txt) + '</span>').join('') + '</div>';
      h += '<div class="awm-b"><button type="button" data-aw="pin:' + d.id + '" class="' + (d.pin ? 'on' : '') + '">' + svg('pin') + esc(d.pin ? t('awPinned') : t('awPin')) + '</button>' +
        '<button type="button" data-aw="show:' + d.id + '">' + svg('focus') + esc(t('awShowOnChart')) + '</button></div></div>';
    });
    return h + '</div>';
  }

  // ---------- focus mode: the Fibonacci of one wave of the picked count ----------
  function efWaveOf(d) {
    const n = d.pts.length;
    const w = D.efw && D.efw.id === d.id ? D.efw.i : n - 1;
    return clamp(w, 1, n - 1);
  }
  function waveFib(d, i) {
    const p = d.pts.map(x => x.p);
    const kind = TOOLS[d.type].ew;
    const R = [0, 0.236, 0.382, 0.5, 0.618, 0.786, 1];
    if (i < 2 && !(kind === 'imp' && i === 1)) return null;
    if (kind === 'imp') {
      if (i === 1) return null;
      if (i % 2 === 0) return { k: 'r', a: i - 2, b: i - 1, lv: R };
      if (i === 3) return { k: 'e', ra: 0, rb: 1, base: 2, lv: [1, 1.618, 2.618], ref: 'W1' };
      // wave 5: lengths of wave 1 and of the whole 0→3 move (when wave 3 is long, wave 5 is measured against both)
      return { k: 'e', ra: 0, rb: 1, base: 4, lv: [0.618, 1, 1.618], ref: 'W1', ex: { ra: 0, rb: 3, lv: [0.618, 1], ref: '(0→3)' } };
    }
    if (kind === 'abc') {
      if (i === 2) {
        // B of a flat goes back 90 % or more of A (an expanded flat beyond 100 %) — show those levels too
        const rB = p.length > 2 ? Math.abs(p[2] - p[1]) / (Math.abs(p[1] - p[0]) || 1) : 0;
        return { k: 'r', a: 0, b: 1, lv: rB > 0.82 ? [0, 0.382, 0.5, 0.618, 0.786, 0.9, 1, 1.236, 1.382] : R };
      }
      return { k: 'e', ra: 0, rb: 1, base: 2, lv: [0.618, 1, 1.272, 1.618], ref: 'A' };
    }
    if (kind === 'tri') return { k: 'r', a: i - 2, b: i - 1, lv: [0, 0.5, 0.618, 0.786, 1] };
    if (i % 2 === 0) return { k: 'r', a: i - 2, b: i - 1, lv: R };
    return { k: 'e', ra: 0, rb: 1, base: i - 1, lv: [0.618, 1, 1.618], ref: 'W' };
    void p;
  }
  function drawWaveFib(d, g) {
    const i = efWaveOf(d);
    if (D.efw && D.efw.id === d.id) waveGlow(d, i, g);
    const F = waveFib(d, i);
    if (!F) return;
    const S = SYM[ST.symbol];
    const P = d.pts.map(pt => toXY(pt, g));
    const p = d.pts.map(x => x.p);
    const labs = ewLabels(d.type, d.deg);
    ctx.save();
    ctx.setLineDash([]);
    let x0, x1, levels, actual, actualTxt;
    // version 3.4: the levels run only across the wave itself (from where it starts to where it ends)
    if (F.k === 'r') {
      const a = p[F.a], b = p[F.b];
      x0 = P[F.b].x;
      x1 = Math.min(g.w - 4, Math.max(P[i].x, x0 + 70));
      levels = F.lv.map(v => ({ v, pr: b + (a - b) * v, txt: (v * 100).toFixed(1).replace('.0', '') + '%' }));
      actual = Math.abs(p[i] - b) / Math.abs(a - b);
      actualTxt = (labs[i - 1] || '') + ' = ' + (actual * 100).toFixed(1) + '%';
    } else {
      const ref = p[F.rb] - p[F.ra], base = p[F.base];
      x0 = P[F.base].x;
      x1 = Math.min(g.w - 4, Math.max(P[i].x, x0 + 70));
      levels = F.lv.map(v => ({ v, pr: base + ref * v, txt: (v * 100).toFixed(1).replace('.0', '') + '% ' + F.ref }));
      actual = Math.abs(p[i] - base) / Math.abs(ref);
      actualTxt = (labs[i - 1] || '') + ' = ' + actual.toFixed(2) + '× ' + F.ref;
      if (F.ex && p.length > F.ex.rb) {
        const r2 = p[F.ex.rb] - p[F.ex.ra];
        F.ex.lv.forEach(v => levels.push({ v, ex: true, pr: base + r2 * v, txt: (v * 100).toFixed(1).replace('.0', '') + '% ' + F.ex.ref }));
        actualTxt += ' · ' + (Math.abs(p[i] - base) / Math.abs(r2)).toFixed(2) + '× ' + F.ex.ref;
      }
    }
    // the golden pocket (50–61.8%) softly filled
    const gp = levels.filter(l => l.v === 0.5 || l.v === 0.618);
    if (gp.length === 2) {
      const ya = Yp(gp[0].pr), yb = Yp(gp[1].pr);
      // 3.9.1: soft at both ends instead of a hard box
      const gp2 = ctx.createLinearGradient(x0, 0, x1, 0), gc = PAPER ? '200,150,20' : '245,185,66', ga = PAPER ? 0.1 : 0.09;
      gp2.addColorStop(0, 'rgba(' + gc + ',0)');
      gp2.addColorStop(0.18, 'rgba(' + gc + ',' + ga + ')');
      gp2.addColorStop(0.82, 'rgba(' + gc + ',' + ga + ')');
      gp2.addColorStop(1, 'rgba(' + gc + ',0)');
      ctx.fillStyle = gp2;
      ctx.fillRect(x0, Math.min(ya, yb), x1 - x0, Math.abs(yb - ya));
    }
    // labels sit just above their line at the wave's start, inside the wave's span (nothing spills past its end and
    // the guide's tags at the wave's end stay clear),
    // pushed apart when two levels are close
    const ly = [];
    levels.forEach(l => {
      const y = Yp(l.pr);
      if (!isFinite(y)) return;
      const c = l.ex ? '#c4b5fd' : (FIB_COL[l.v] || '#9aa4b5');
      const edge = !l.ex && (l.v === 0 || l.v === 1);
      ctx.strokeStyle = rgba(inkC(c), edge ? 0.95 : 0.7);
      ctx.lineWidth = edge ? 1.2 : 1;
      ctx.setLineDash(edge ? [] : l.ex ? [2, 3] : [6, 4]);
      seg({ x: x0, y }, { x: x1, y });
      ctx.setLineDash([]);
      ly.push({ y, want: y - 7, l, c });
    });
    // version 3.5: in a small wave the levels sit close together — keep the labels that matter most (0 / 100 %, then
    // 50 / 61.8 %, then the rest) and drop the ones that would touch; a narrow wave shows the % without the price
    const pri = l => (!l.ex && (l.v === 0 || l.v === 1)) ? 4 : (l.v === 0.618 || l.v === 0.5) ? 3 : l.ex ? 2 : 1;
    const keep = [];
    ly.slice().sort((u, v) => pri(v.l) - pri(u.l)).forEach(o => { if (keep.every(k => Math.abs(k.want - o.want) >= 12)) keep.push(o); });
    const withPx = x1 - x0 >= 120;
    // 3.9.1: a level name that would sit on a wave label (or the price line at the top) moves to the other end of its
    // line; level names are fixed — the app's own labels step around them
    const obst = [];
    [D.lboxPrev || {}, D.lbox || {}].forEach(m => Object.keys(m).forEach(k => (m[k] || []).forEach(b => obst.push(b))));
    const lgEl = document.getElementById('legend');
    if (lgEl && lgEl.offsetParent && wrap) { const r = lgEl.getBoundingClientRect(), w0 = wrap.getBoundingClientRect(); obst.push({ x: r.left - w0.left, y: r.top - w0.top, w: r.width, h: r.height }); }
    const hitB = (x, y, w, h) => obst.some(b => x < b.x + b.w + 2 && x + w > b.x - 2 && y < b.y + b.h + 1 && y + h > b.y - 1);
    keep.forEach(o => {
      const txt = o.l.txt + (withPx ? '  ' + fmtPx(S, o.l.pr) : '');
      ctx.font = '600 10px ' + FONT;
      const tw = ctx.measureText(txt).width;
      let x = x0 + 4, al = 'left', bx = x0 + 2;
      if (hitB(x0 + 2, o.want - 7, tw + 4, 14) && !hitB(x1 - 6 - tw, o.want - 7, tw + 4, 14)) { x = x1 - 4; al = 'right'; bx = x1 - 6 - tw; }
      haloText(txt, x, o.want, inkC(o.c), al, '600 10px ' + FONT);
      const box = { x: bx, y: o.want - 7, w: tw + 4, h: 14 };
      obst.push(box);
      if (TAGL.on && TAGL.q) TAGL.list.push(box);
    });
    // the measured wave as a thin diagonal
    ctx.strokeStyle = 'rgba(200,210,230,.45)';
    ctx.setLineDash([3, 4]);
    if (F.k === 'r') seg(P[F.a], P[F.b]); else seg(P[F.ra], P[F.rb]);
    ctx.setLineDash([]);
    // where the wave really ended
    const q = P[i];
    ctx.beginPath();
    ctx.arc(q.x, q.y, 4, 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = colorOf(d) || '#a78bfa';
    ctx.stroke();
    pillQ(actualTxt, q.x + 10, q.y, isHex(colorOf(d)) ? colorOf(d) : '#a78bfa', 'glass', 10.5);
    ctx.restore();
  }

  // ---------- Fibonacci from a count, and prices snapped to the bar highs / lows ----------
  function countFor(kind) {
    const want = { imp: ['ew5'], abc: ['ewabc'], tri: ['ewtri'], wxy: ['ewwxy', 'ewwxyxz'], any: ['ew5', 'ewabc', 'ewtri', 'ewwxy', 'ewwxyxz'] }[kind] || [];
    const list = dList().filter(d => want.indexOf(d.type) >= 0 && visibleD(d));
    if (D.lastEw) { const d = list.find(x => x.id === D.lastEw); if (d) return d; }
    list.sort((a, b) => (b.updated || 0) - (a.updated || 0));
    return list[0] || null;
  }
  function fibPtsFromCount(type, purpose) {
    const m = FIB_MAP[purpose];
    if (!m) return null;
    const d = countFor(m.k);
    if (!d) return null;
    const n = d.pts.length;
    const idx = m.i.map(i => (i < 0 ? n + i : i));
    if (idx.some(i => i < 0 || i >= n)) return null;
    if (TOOLS[type].fib !== 'time' && idx.length !== (TOOLS[type].fib === 'ext' ? 3 : 2)) return null;
    return { pts: idx.map(i => ({ t: d.pts[i].t, p: d.pts[i].p })), src: d };
  }
  function fibAutoPlace(type, purpose, d) {
    const r = fibPtsFromCount(type, purpose);
    if (!r) { Island.flash('info', t('fibAutoNone'), { ms: 2400 }); return false; }
    pushUndo();
    if (d) {
      d.pts = r.pts;
      d.updated = Date.now();
    } else {
      d = newDrawing(type, r.pts);
      d.purpose = purpose;
      d.lv = presetLevels(purpose, defLevels(TOOLS[type].fib));
      dList().push(d);
    }
    D.sel = d.id;
    setTool('cursor');
    changed();
    Island.flash('check', t('fibAutoDone', { n: t((FIB_PRESETS.find(p => p.id === purpose) || {}).w || TOOLS[type].w) }), { ms: 1800 });
    return true;
  }
  // keep where the points were put in time, move their prices onto the swing high / low of those bars
  function fibSnap(d) {
    const T = TOOLS[d.type];
    if (!T || !T.fib || T.fib === 'time' || (d.fo && d.fo.snap === false) || !bars.length) return;
    const up = d.pts[1].p >= d.pts[0].p;
    d.pts.forEach((pt, k) => {
      // the candle nearest to where the point was put (it lands on that candle's middle)
      const l = lOf(pt.t);
      if (!isFinite(l) || l < -0.5 || l > bars.length - 0.5) return;
      const b = bars[clamp(Math.round(l), 0, bars.length - 1)];
      const wantHigh = (k % 2 === 1) === up; // 0: start, 1: end, 2: start of the next move
      pt.t = b.time;
      pt.p = wantHigh ? b.high : b.low;
    });
  }

  // ---------- the price scale can never be left off the candles ----------
  const ScaleGuard = {
    at: 0,
    check() {
      const now = performance.now();
      if (now - this.at < 600 || !chart || !bars.length || ST.scale.auto) return;
      this.at = now;
      let r = null, vr = null;
      try { r = mainS.priceScale().getVisibleRange(); vr = chart.timeScale().getVisibleLogicalRange(); } catch (e) { return; }
      if (!r || !vr) return;
      const a = clamp(Math.floor(vr.from), 0, bars.length - 1), b = clamp(Math.ceil(vr.to), 0, bars.length - 1);
      let lo = Infinity, hi = -Infinity;
      for (let i = a; i <= b; i++) { if (bars[i].low < lo) lo = bars[i].low; if (bars[i].high > hi) hi = bars[i].high; }
      if (!isFinite(lo)) return;
      // nothing of the candles on screen any more → back to auto scale
      if (r.to < lo || r.from > hi) {
        ST.scale.auto = true;
        applyScale();
        syncScaleBtns();
        saveState(false);
        Island.flash('info', t('scaleBack'), { ms: 1800 });
      }
    }
  };
  // a new market / timeframe always starts with every pane on auto scale (a stretched scale from the last market
  // made the new chart look empty)
  function resetPaneScales() {
    try {
      ST.scale.auto = true;
      applyScale();
      Object.keys(indInst).forEach(k => ((indInst[k] && indInst[k].series) || []).forEach(s => { try { s.priceScale().applyOptions({ autoScale: true }); } catch (e) { /* ignore */ } }));
      syncScaleBtns();
    } catch (e) { /* ignore */ }
  }

  /* ===================================================================
     9e. VERSION 3.3 — the whole structure the owner counted, every degree, checked inside every wave
         (a smaller count that sits inside a wave of a bigger count is that wave's inside) · only the main count
         projects on the chart: wave-4 support, invalidation, wave-5 target — the labels never overlap
     =================================================================== */
  Object.assign(I18N.th, {
    awBtn3: 'ผู้ช่วยคลื่น', stH: 'ตรวจโครงสร้างทั้งหมด', stSumOk: 'ผ่าน {n}', stSumWa: 'ควรดู {n}', stSumBad: 'ผิด {n}',
    stNone: 'ยังไม่มีคลื่นที่นับไว้ — วางป้ายคลื่นชุดใหญ่ก่อน แล้ววางชุดเล็กข้างในแต่ละคลื่น ระบบจะตรวจทั้งต้นไม้ให้',
    stHow: 'ชุดเล็กที่อยู่ในช่วงเวลาของคลื่นใดของชุดใหญ่ = โครงสร้างข้างในของคลื่นนั้น',
    stNeed5: '{w} ต้องเป็นคลื่นแรงส่ง 5 ช่วง แต่นับเป็น {k}',
    stNeed3: '{w} ต้องเป็นคลื่นปรับฐาน (3 ช่วง หรือชุดซ้อน) แต่นับเป็น 5 ช่วง',
    stNoTri: '{w} เป็น Triangle ไม่ได้ (Triangle อยู่ได้แค่คลื่น 4, B, X หรือตัวสุดท้ายของชุดซ้อน)',
    stDir: 'ทิศของชุดนี้สวนกับคลื่น {w} ของชุดใหญ่',
    stShort: 'ข้างในยังนับไม่ครบ ({l}) แต่ชุดใหญ่วาง {w} จบไปแล้ว — {w} อาจยังไม่จบ',
    stEndOff: 'ปลายชุดนี้ไม่ตรงจุด {w} ของชุดใหญ่',
    stStartOff: 'จุดเริ่มชุดนี้ไม่ตรงจุดเริ่มของคลื่น {w}',
    stDegSame: 'ดีกรีเดียวกับชุดที่ครอบอยู่ — ชุดข้างในควรใช้ดีกรีเล็กลง',
    stDegUp: 'ดีกรีใหญ่กว่าชุดที่ครอบอยู่ — สลับดีกรีหรือเปล่า',
    stZzA: 'A นับเป็น 5 ช่วง (ซิกแซก) แต่ B ย้อน {p} — ซิกแซก B ไม่ควรเกิน ~78.6% (ถ้าเป็นฟแลต A ต้องเป็น 3 ช่วง)',
    stFlatA: 'A นับเป็น 3 ช่วง (ฟแลต) แต่ B ย้อนแค่ {p} — ฟแลต B ควรย้อน 90% ขึ้นไป (ถ้าเป็นซิกแซก A ต้องเป็น 5 ช่วง)',
    stRule: 'ผิด · {r}', stForm: '{w} กำลังเกิด', stFormIn: '{w} กำลังเกิด · ข้างในนับได้ {l} → รอ {n}',
    stFormDone: 'ข้างใน {w} ครบแล้ว ({l}) — {w} อาจจบแล้ว',
    stNoIn: 'ยังไม่ได้นับข้างใน', stGuess: 'จากราคา', stLegs: '~{n} ช่วง',
    kZz: 'ซิกแซก', kFlat: 'ฟแลต', kExp: 'ฟแลตขยาย', kImp: 'คลื่นแรงส่ง', kAbc: 'ปรับฐาน A-B-C', kWxy: 'ปรับฐานซ้อน', kTri: 'Triangle', k5: '5 ช่วง', k3: 'ABC',
    ldH: 'ชุดหลัก', ldNext: 'เปลี่ยนชุด', ldAuto: 'อัตโนมัติ', ldNow: 'ตอนนี้', ldDone: 'ครบชุดแล้ว — ดูโซนพักตัว',
    tTgt: 'เป้า {w}', tEst: 'เป้า {w} (ถ้า {v} จบในโซน)', tSup: 'แนวรับ {w}', tRes: 'แนวต้าน {w}', tSupZ: 'โซนแนวรับ {w}', tResZ: 'โซนแนวต้าน {w}',
    tZone: 'โซน {w}', tInv: 'จุดยกเลิก', tCap: 'เพดาน {w}', tAfter: 'โซนพักตัวหลังจบ {w}', tBack: 'โซนย้อนกลับหลังจบ {w}', tPrev4: 'ปลาย {w} (เป้าพักตัวที่พบบ่อย)',
    tBext: 'ถ้าเกิน {w} = {w} ยังไม่จบ',
    yW2: 'ย่อ 50–61.8% ของ {a}', yW3: '1.618–2.618 × {a}', yW4: 'ย่อ 23.6–38.2% ของ {a}', yW5: '= {a} · 0.618 × ({s}→{b})',
    yInv1: 'ราคาต่ำกว่าจุดเริ่ม {a} = การนับผิด', yInv1d: 'ราคาสูงกว่าจุดเริ่ม {a} = การนับผิด',
    yOver: 'คลื่น 4 ห้ามซ้อนเข้าเขต {a}', yHold: 'ต้องยืนได้ — หลุด = {w} ยังไม่จบ', yCap: '{a} สั้นกว่า {b} → {w} ยาวไม่เกิน {a}',
    yC: '1.0–1.618 × A', yB: 'ย่อ 50–61.8% ของ A', yX: 'ย่อ 50–78.6% ของ W', yY: '0.618–1.0 × W', yAfter: 'ย่อ 38.2–61.8% ของทั้งชุด', yBack: 'ย้อน 61.8–100% ของทั้งชุด',
    yTri: '61.8–78.6% ของขาก่อน', yThr: '≈ ความกว้าง A ของ Triangle', yTriInv: 'ขาถัดไปห้ามเกินจุดเริ่มขาก่อน',
    sHold: 'ราคายังยืนอยู่', sLost: 'ราคาหลุดแล้ว — {w} อาจยังไม่จบ', sPlan: '{w} ที่วางไว้ {px}', sPlanIn: 'อยู่ในโซน', sPlanOut: 'อยู่นอกโซน', sPlanCap: 'เกินเพดาน = ผิดกฎ',
    sMaybe: '{w} อาจยังไม่จบ — ข้างในนับได้แค่ {l}', sInner: 'ข้างใน {w}: นับได้ {l} → รอ {n}',
    tAlt: 'ถ้า {w} ยืด', yAlt: '{r} × (0→{c})', yW5e3: '0.618–1.0 × {a} · {c} ยืดแล้ว → {w} มักใกล้เคียง {a}',
    yW5e1: '0.618–1.0 × {c} · {a} ยืด → {w} มักสั้นกว่า {c}',
    chanBtn: 'ช่อง 0–2 // 1', chanOn: 'แสดง', chanOff: 'ซ่อน', chBrk: 'เบรกช่อง', chNoBrk: 'ยังไม่เบรกช่อง',
    diHugSet: 'ครอบ Dynamic Island (iPhone แอปหน้าจอโฮม)', diHugNote: 'ปิดไว้ (แนะนำ): แคปซูลอยู่ใต้แถบเวลา/แบต กดง่ายเหมือนแอปทั่วไป'
  });
  Object.assign(I18N.en, {
    awBtn3: 'Wave assistant', stH: 'Whole-structure check', stSumOk: '{n} fine', stSumWa: '{n} to look at', stSumBad: '{n} wrong',
    stNone: 'No counts yet — label the big count first, then a smaller count inside each wave, and the whole tree is checked',
    stHow: 'A smaller count that sits in the time of one wave of a bigger count = that wave\'s inside',
    stNeed5: '{w} must be a 5-wave motive move, but it is counted as {k}',
    stNeed3: '{w} must be corrective (3 waves or a combination), but it is counted as 5 waves',
    stNoTri: '{w} cannot be a triangle (only wave 4, B, X or the last part of a combination)',
    stDir: 'this count runs against wave {w} of the bigger count',
    stShort: 'the inside is not finished ({l}) but the bigger count already ends {w} — {w} may not be over',
    stEndOff: 'this count does not end on {w} of the bigger count',
    stStartOff: 'this count does not start where wave {w} starts',
    stDegSame: 'same degree as the count around it — the inside should use a smaller degree',
    stDegUp: 'bigger degree than the count around it — are the degrees swapped?',
    stZzA: 'A is counted as 5 waves (zigzag) but B retraced {p} — a zigzag B rarely goes past ~78.6% (in a flat, A is 3 waves)',
    stFlatA: 'A is counted as 3 waves (flat) but B retraced only {p} — a flat B retraces 90% or more (in a zigzag, A is 5 waves)',
    stRule: 'Broken · {r}', stForm: '{w} is forming', stFormIn: '{w} is forming · inside: {l} → next {n}',
    stFormDone: 'the inside of {w} is complete ({l}) — {w} may be over',
    stNoIn: 'not counted inside', stGuess: 'from price', stLegs: '~{n} swings',
    kZz: 'zigzag', kFlat: 'flat', kExp: 'expanded flat', kImp: 'impulse', kAbc: 'A-B-C correction', kWxy: 'combination', kTri: 'triangle', k5: '5 waves', k3: 'ABC',
    ldH: 'Main count', ldNext: 'Switch', ldAuto: 'auto', ldNow: 'Now', ldDone: 'Pattern complete — see the pull-back zone',
    tTgt: '{w} target', tEst: '{w} target (if {v} ends in its zone)', tSup: '{w} support', tRes: '{w} resistance', tSupZ: '{w} support zone', tResZ: '{w} resistance zone',
    tZone: '{w} zone', tInv: 'Invalidation', tCap: '{w} cap', tAfter: 'Pull-back after {w}', tBack: 'Retrace after {w}', tPrev4: 'End of {w} (usual pull-back target)',
    tBext: 'beyond {w} = {w} not over',
    yW2: '50–61.8% of {a}', yW3: '1.618–2.618 × {a}', yW4: '23.6–38.2% of {a}', yW5: '= {a} · 0.618 × ({s}→{b})',
    yInv1: 'below the start of {a} = the count is wrong', yInv1d: 'above the start of {a} = the count is wrong',
    yOver: 'wave 4 may not enter the {a} area', yHold: 'must hold — a break means {w} is not over', yCap: '{a} shorter than {b} → {w} no longer than {a}',
    yC: '1.0–1.618 × A', yB: '50–61.8% of A', yX: '50–78.6% of W', yY: '0.618–1.0 × W', yAfter: '38.2–61.8% of the whole pattern', yBack: '61.8–100% of the whole pattern',
    yTri: '61.8–78.6% of the last leg', yThr: '≈ the width of triangle leg A', yTriInv: 'the next leg may not pass the last leg\'s start',
    sHold: 'price holds', sLost: 'price has broken it — {w} may not be over', sPlan: 'your planned {w} {px}', sPlanIn: 'inside the zone', sPlanOut: 'outside the zone', sPlanCap: 'beyond the cap = breaks a rule',
    sMaybe: '{w} may not be over — inside only {l} is counted', sInner: 'inside {w}: {l} → next {n}',
    tAlt: 'if {w} extends', yAlt: '{r} × (0→{c})', yW5e3: '0.618–1.0 × {a} · {c} extended → {w} tends to be close to {a}',
    yW5e1: '0.618–1.0 × {c} · {a} extended → {w} tends to be shorter than {c}',
    chanBtn: 'Channel 0–2 // 1', chanOn: 'shown', chanOff: 'hidden', chBrk: 'broke out', chNoBrk: 'not broken out yet',
    diHugSet: 'Hug the Dynamic Island (iPhone Home Screen app)', diHugNote: 'Off (recommended): the capsule sits under the status bar and is easy to tap'
  });

  const EW_KIND_OF = { ew5: 'M', ewabc: 'C', ewwxy: 'C', ewwxyxz: 'C', ewtri: 'T' };
  function ewFull(d) { return (EW_SEQ[d.type] || '').length + 1; }
  // points placed after the last candle are the owner's plan (where she expects the waves to go), not finished waves
  function nRealOf(d) {
    if (!times.length) return d.pts.length;
    const lim = times[times.length - 1] + tfSec() * 0.5;
    let n = 0;
    for (let i = 0; i < d.pts.length; i++) { if (d.pts[i].t <= lim) n = i + 1; else break; }
    return n;
  }
  function allCounts() {
    return dList().filter(d => TOOLS[d.type] && TOOLS[d.type].ew && !d.hidden && d.pts && d.pts.length >= 2);
  }
  function degRank(d) { const i = DEG_ORDER.indexOf(d.deg); return i < 0 ? 3 : i; }
  function abcShape(p) {
    // from how far B went back: zz = zigzag, flat, exp = expanded flat, '' = not sure yet
    if (p.length < 3) return '';
    const r = Math.abs(p[2] - p[1]) / (Math.abs(p[1] - p[0]) || 1);
    return r <= 0.786 ? 'zz' : r < 0.9 ? '' : r <= 1.05 ? 'flat' : 'exp';
  }
  function kindName(nd) {
    if (nd.d.type === 'ew5' && nd.d.pts.length >= 5) {
      const p = nd.d.pts.map(x => x.p), up = p[1] >= p[0];
      const dk = (up ? p[4] <= p[1] : p[4] >= p[1]) ? diaKind(p) : null;
      if (dk) return t(dk === 'con' ? 'ewDiaC' : 'ewDiaE');
    }
    if (nd.kind === 'M') return t('kImp');
    if (nd.kind === 'T') return t('kTri');
    if (nd.d.type === 'ewabc') { const s = abcShape(nd.d.pts.map(x => x.p)); return s === 'zz' ? t('kZz') : s === 'flat' ? t('kFlat') : s === 'exp' ? t('kExp') : t('kAbc'); }
    return t('kWxy');
  }
  function labRange(nd, upto) {
    const k = Math.max(1, Math.min(upto == null ? nd.n - 1 : upto, nd.labs.length));
    return nd.labs.slice(0, k).join('–');
  }

  // ---------- the tree of counts ----------
  let stCache = { key: '', res: null };
  function stKey(list) {
    return ST.symbol + '|' + ST.tf + '|' + ST.lang + '|' + bars.length + '|' + (bars.length ? bars[bars.length - 1].time : 0) + '|' +
      list.map(d => d.id + ':' + d.type + ':' + d.deg + ':' + d.pts.map(q => q.t + ',' + q.p).join(';')).join('|');
  }
  function stBuild() {
    const list = allCounts();
    const key = stKey(list);
    if (stCache.key === key && stCache.res) return stCache.res;
    const bt = tfSec() * 2.5;
    const N = list.map(d => {
      const ts = d.pts.map(q => q.t);
      return {
        d, id: d.id, kind: EW_KIND_OF[d.type] || 'C', rank: degRank(d), t0: Math.min.apply(null, ts), t1: Math.max.apply(null, ts),
        n: d.pts.length, full: ewFull(d), nR: nRealOf(d), labs: ewLabels(d.type, d.deg), kids: {}, parent: null, seg: 0, msgs: [], guess: []
      };
    });
    // the parent of a count = the count with the shortest wave whose time holds the whole of it
    N.forEach(c => {
      let best = null;
      const spanC = c.t1 - c.t0;
      N.forEach(p => {
        if (p === c) return;
        const spanP = p.t1 - p.t0;
        if (!(spanC < spanP * 0.985)) return;
        const segs = p.n - 1 + (p.n < p.full ? 1 : 0); // waves 1 … n-1, + the wave forming after the last point
        for (let i = 1; i <= segs; i++) {
          const a = p.d.pts[i - 1].t, b = i < p.n ? p.d.pts[i].t : Infinity;
          const tl = Math.max(bt, (isFinite(b) ? b - a : spanP) * 0.04);
          if (!isFinite(b) && Math.abs(c.d.pts[0].t - a) > Math.max(tl, spanP * 0.05)) continue; // the forming wave: must start at its start
          // inside the wave (with a little slack) and most of it really overlaps the wave — a count that only touches the
          // wave's end belongs to the next wave
          const ov = Math.min(c.t1, b) - Math.max(c.t0, a);
          if (c.t0 >= a - tl && c.t1 <= b + tl && (spanC <= 0 || ov >= spanC * 0.6)) {
            const w = isFinite(b) ? b - a : 1e15;
            if (!best || w < best.w) best = { p, i, w };
            break;
          }
        }
      });
      if (best) {
        c.parent = best.p;
        c.seg = best.i;
        (best.p.kids[best.i] = best.p.kids[best.i] || []).push(c);
      }
    });
    N.forEach(nd => Object.keys(nd.kids).forEach(k => nd.kids[k].sort((a, b) => a.t0 - b.t0 || a.rank - b.rank)));
    N.forEach(nd => stCheck(nd));
    const roots = N.filter(nd => !nd.parent).sort((a, b) => a.rank - b.rank || b.t1 - a.t1);
    const sum = { ok: 0, wa: 0, bad: 0 };
    N.forEach(nd => {
      const w = stWorst(nd.msgs);
      sum[w === 'bad' ? 'bad' : w === 'wa' ? 'wa' : 'ok']++;
    });
    const res = { nodes: N, roots, sum };
    stCache = { key, res };
    return res;
  }
  function stWorst(msgs) {
    let w = 'ok';
    msgs.forEach(m => { if (m.cls === 'bad') w = 'bad'; else if (m.cls === 'wa' && w !== 'bad') w = 'wa'; });
    return w;
  }
  // what wave i of a count has to look like inside: M = motive (5), C = corrective (3 / combination), A = either
  function stExpect(p, i) {
    const k = TOOLS[p.d.type].ew;
    if (k === 'imp') return { need: i % 2 ? 'M' : 'C', tri: i === 4 };
    if (k === 'abc') {
      if (i === 1) { const s = abcShape(p.d.pts.map(x => x.p)); return { need: s === 'zz' ? 'M' : (s === 'flat' || s === 'exp') ? 'C' : 'A', tri: false, a: true }; }
      return i === 2 ? { need: 'C', tri: true } : { need: 'M', tri: false };
    }
    if (k === 'tri') return { need: 'C', tri: i === 5 };
    // W-X-Y(-X-Z): W never a triangle, X can be, the last one can be
    const last = p.full - 1;
    return { need: 'C', tri: i % 2 === 0 || i === last };
  }
  function stCheck(c) {
    const add = (cls, txt) => c.msgs.push({ cls, txt });
    // its own rules
    try { ewAnalyze(c.d).rows.filter(r => r.cls === 'bad').forEach(r => add('bad', t('stRule', { r: r.txt }))); } catch (e) { /* ignore */ }
    const p = c.parent;
    if (p) {
      const i = c.seg;
      const w = p.labs[i - 1] || String(i);
      const E = stExpect(p, i);
      const knd = c.kind;
      const kname = knd === 'M' ? t('k5') : knd === 'T' ? t('kTri') : t('k3');
      if (E.a) {
        // wave A of a correction: 5 = zigzag, 3 = flat — and B has to agree
        const sh = abcShape(p.d.pts.map(x => x.p));
        const rB = p.n >= 3 ? Math.abs(p.d.pts[2].p - p.d.pts[1].p) / (Math.abs(p.d.pts[1].p - p.d.pts[0].p) || 1) : null;
        if (knd === 'T') add('bad', t('stNoTri', { w }));
        else if (knd === 'M' && (sh === 'flat' || sh === 'exp')) add('wa', t('stZzA', { p: (rB * 100).toFixed(1) + '%' }));
        else if (knd !== 'M' && sh === 'zz') add('wa', t('stFlatA', { p: (rB * 100).toFixed(1) + '%' }));
      } else if (E.need === 'M') {
        if (knd !== 'M') add('bad', t('stNeed5', { w, k: kname }));
      } else {
        if (knd === 'M') add('bad', t('stNeed3', { w }));
        else if (knd === 'T' && !E.tri) add('bad', t('stNoTri', { w }));
      }
      // direction: the first leg of the inside goes the way the wave goes
      const pp = p.d.pts;
      let segDir;
      if (i < p.n) segDir = Math.sign(pp[i].p - pp[i - 1].p);
      else segDir = -Math.sign(pp[p.n - 1].p - pp[p.n - 2].p);
      const cDir = Math.sign(c.d.pts[1].p - c.d.pts[0].p);
      if (knd !== 'T' && segDir && cDir && segDir !== cDir) add('bad', t('stDir', { w }));
      // start and end on the bigger count's points
      const tl = Math.max(tfSec() * 2.5, (i < p.n ? Math.abs(pp[i].t - pp[i - 1].t) : (c.t1 - c.t0)) * 0.04);
      const segLen = i < p.n ? Math.abs(pp[i].p - pp[i - 1].p) : Math.abs(c.d.pts[c.n - 1].p - c.d.pts[0].p);
      const tolP = Math.max(segLen * 0.04, Math.abs(pp[i - 1].p) * 0.0015);
      const s0 = c.d.pts[0];
      if (Math.abs(s0.t - pp[i - 1].t) > tl || Math.abs(s0.p - pp[i - 1].p) > tolP) add('wa', t('stStartOff', { w }));
      const forming = i >= p.n || i >= p.nR; // the wave after the last finished point of the bigger count
      if (!forming) {
        const e = c.d.pts[c.n - 1];
        if (c.n < c.full) add('wa', t('stShort', { l: labRange(c), w }));
        else if (Math.abs(e.t - pp[i].t) > tl || Math.abs(e.p - pp[i].p) > tolP) add('wa', t('stEndOff', { w }));
      }
      // degrees
      if (c.rank === p.rank) add('wa', t('stDegSame'));
      else if (c.rank < p.rank) add('wa', t('stDegUp'));
    }
    // waves of this count that nobody counted inside: a rough guess from the price swings
    const segs = c.nR;
    for (let i = 1; i < segs; i++) {
      if (c.kids[i]) continue;
      const a = c.d.pts[i - 1], b = c.d.pts[i];
      if (!times.length || a.t < times[0]) { c.guess.push({ w: c.labs[i - 1], n: 0 }); continue; }
      const ia = barAt(Math.min(a.t, b.t)), ib = barAt(Math.max(a.t, b.t));
      // a guess above 9 swings means the points do not sit on the price (or the wave needs a smaller timeframe)
      const g = ib - ia >= 8 ? innerLegs(ia, ib, a.p, b.p) : 0;
      c.guess.push({ w: c.labs[i - 1], n: g > 1 && g <= 9 ? g : 0 });
    }
  }

  // ---------- the main count: the top-level count that holds the newest finished point (or the one picked) ----------
  function stLead(T) {
    T = T || stBuild();
    if (ST.aw.lead) { const n = T.nodes.find(x => x.id === ST.aw.lead); if (n) return n; }
    if (!T.roots.length) return null;
    let best = null;
    const tol = tfSec() * 2;
    T.roots.forEach(n => {
      const lr = n.d.pts[Math.max(0, n.nR - 1)].t;
      if (!best || lr > best.lr + tol || (Math.abs(lr - best.lr) <= tol && n.rank < best.n.rank)) best = { n, lr };
    });
    return best ? best.n : null;
  }
  // the levels that matter next for a count: role = tgt / est / sup / res / inv / cap / after
  function targetsOf(nd) { return targetsAll(nd).filter(it => it.role !== 'after' || ST.aw.after); }
  function targetsAll(nd) {
    const d = nd.d, p = d.pts.map(x => x.p), n = nd.nR, lb = nd.labs, kind = TOOLS[d.type].ew;
    const out = [];
    if (n < 2) return out;
    const dir = p[1] >= p[0] ? 1 : -1, up = dir === 1;
    const L = i => Math.abs(p[i] - p[i - 1]);
    const Z = (role, a, b, name, why, si, w) => out.push({ k: 'zone', role, a, b, name, why, si, w });
    const Ln = (role, v, name, why, si, w, brk) => out.push({ k: 'line', role, p: v, name, why, si, w, brk });
    const s0 = '0';
    // version 3.4: the wave-5 target follows the guideline for whichever wave extended —
    // wave 3 long → wave 5 near wave 1 (0.618–1.0 × wave 1) · wave 1 long → 0.618–1.0 × wave 3 · neither → wave 5 may extend
    const w5Of = (base, est, si) => {
      const L1 = L(1), L3 = L(3), A03 = Math.abs(p[3] - p[0]);
      const nm = est ? t('tEst', { w: lb[4], v: lb[3] }) : t('tTgt', { w: lb[4] });
      // 3.7: a fifth wave that stops before the end of wave 3 is a truncation (rare) — flag it and show the usual minimum
      const trunc = hi => (dir === 1 ? hi <= p[3] : hi >= p[3]);
      const mark = far => { if (trunc(far)) Ln('alt', p[3], t('tMin5', { w: lb[4], c: lb[2] }), t('yMin5', { w: lb[4], c: lb[2] }), 3, lb[4]); };
      const M = (ia, ib, rs) => { const it = out[out.length - 1]; if (it) it.m = { id: d.id, ia, ib, base: { p: base, i: si }, rs, k: 'e' }; };
      if (L3 >= 1.618 * L1) {
        Z(est ? 'est' : 'tgt', base + dir * 0.618 * L1, base + dir * L1, nm, t('yW5e3', { a: lb[0], c: lb[2], w: lb[4] }) + (trunc(base + dir * L1) ? ' · ' + t('yTrunc', { c: lb[2] }) : ''), si, lb[4]);
        M(0, 1, [0.618, 1]);
        mark(base + dir * L1);
        Ln('alt', base + dir * 0.618 * A03, t('tAlt', { w: lb[4] }), t('yAlt', { r: '0.618', c: lb[2] }), si, lb[4]);
        M(0, 3, [0.618]);
      } else if (L1 >= 1.618 * L3) {
        Z(est ? 'est' : 'tgt', base + dir * 0.618 * L3, base + dir * L3, nm, t('yW5e1', { a: lb[0], c: lb[2], w: lb[4] }) + (trunc(base + dir * L3) ? ' · ' + t('yTrunc', { c: lb[2] }) : ''), si, lb[4]);
        M(2, 3, [0.618, 1]);
        mark(base + dir * L3);
      } else {
        Z(est ? 'est' : 'tgt', base + dir * L1, base + dir * 0.618 * A03, nm, t('yW5', { a: lb[0], s: s0, b: lb[2] }), si, lb[4]);
        M(0, 1, [1]);
        Ln('alt', base + dir * A03, t('tAlt', { w: lb[4] }), t('yAlt', { r: '1.0', c: lb[2] }), si, lb[4]);
        M(0, 3, [1]);
      }
    };
    if (kind === 'imp') {
      if (n === 2) {
        Z(up ? 'sup' : 'res', p[1] - dir * 0.5 * L(1), p[1] - dir * 0.618 * L(1), t(up ? 'tSupZ' : 'tResZ', { w: lb[1] }), t('yW2', { a: lb[0] }), 1, lb[1]);
        Ln('inv', p[0], t('tInv'), t(up ? 'yInv1' : 'yInv1d', { a: lb[0] }), 0, '', -dir);
      } else if (n === 3) {
        Z('tgt', p[2] + dir * 1.618 * L(1), p[2] + dir * 2.618 * L(1), t('tTgt', { w: lb[2] }), t('yW3', { a: lb[0] }), 2, lb[2]);
        out[out.length - 1].m = { id: d.id, ia: 0, ib: 1, base: { p: p[2], i: 2 }, rs: [1.618, 2.618], k: 'e' };
        Ln('inv', p[0], t('tInv'), t(up ? 'yInv1' : 'yInv1d', { a: lb[0] }), 0, '', -dir);
      } else if (n === 4) {
        const L3 = L(3), m4 = p[3] - dir * 0.309 * L3;
        Z(up ? 'sup' : 'res', p[3] - dir * 0.236 * L3, p[3] - dir * 0.382 * L3, t(up ? 'tSupZ' : 'tResZ', { w: lb[3] }), t('yW4', { a: lb[2] }), 3, lb[3]);
        Ln('inv', p[1], t('tInv'), t('yOver', { a: lb[0] }), 1, '', -dir);
        w5Of(m4, true, 3);
      } else if (n === 5) {
        Ln(up ? 'sup' : 'res', p[4], t(up ? 'tSup' : 'tRes', { w: lb[3] }), t('yHold', { w: lb[3] }), 4, lb[3]);
        Ln('inv', p[1], t('tInv'), t('yOver', { a: lb[0] }), 1, '', -dir);
        w5Of(p[4], false, 4);
        if (L(3) < L(1)) Ln('cap', p[4] + dir * L(3), t('tCap', { w: lb[4] }), t('yCap', { a: lb[2], b: lb[0], w: lb[4] }), 4, lb[4]);
      } else {
        const len = p[5] - p[0];
        Z('after', p[5] - len * 0.382, p[5] - len * 0.618, t('tAfter', { w: lb[4] }), t('yAfter'), 5);
        Ln('tgt', p[4], t('tPrev4', { w: lb[3] }), '', 4);
      }
    } else if (kind === 'abc') {
      if (n === 2) Z(up ? 'sup' : 'res', p[1] - dir * 0.5 * L(1), p[1] - dir * 0.618 * L(1), t('tZone', { w: lb[1] }), t('yB'), 1, lb[1]);
      else if (n === 3) {
        Z('tgt', p[2] + dir * L(1), p[2] + dir * 1.618 * L(1), t('tTgt', { w: lb[2] }), t('yC'), 2, lb[2]);
        Ln('inv', p[2], t('tBext', { w: lb[1] }), '', 2, '', -dir);
      } else {
        const len = p[0] - p[3];
        Z('after', p[3] + len * 0.618, p[3] + len, t('tBack', { w: lb[2] }), t('yBack'), 3);
      }
    } else if (kind === 'tri') {
      if (n < 6) {
        const nd2 = p[n - 1] >= p[n - 2] ? -1 : 1;
        Z('tgt', p[n - 1] + nd2 * 0.618 * L(n - 1), p[n - 1] + nd2 * 0.786 * L(n - 1), t('tZone', { w: lb[n - 1] }), t('yTri'), n - 1, lb[n - 1]);
        if (n >= 3) Ln('inv', p[n - 2], t('tInv'), t('yTriInv'), n - 2, '', nd2);
      } else {
        const td = p[1] >= p[0] ? -1 : 1;
        Z('tgt', p[5] + td * 0.75 * L(1), p[5] + td * 1.25 * L(1), t('pjThrust'), t('yThr'), 5);
      }
    } else {
      const last = nd.full;
      if (n === 2) Z(up ? 'sup' : 'res', p[1] - dir * 0.5 * L(1), p[1] - dir * 0.786 * L(1), t('tZone', { w: lb[1] }), t('yX'), 1, lb[1]);
      else if (n === 3) Z('tgt', p[2] + dir * 0.618 * L(1), p[2] + dir * L(1), t('tTgt', { w: lb[2] }), t('yY'), 2, lb[2]);
      else if (n === 4 && last === 6) Z(up ? 'sup' : 'res', p[3] - dir * 0.5 * L(3), p[3] - dir * 0.786 * L(3), t('tZone', { w: lb[3] }), t('yX'), 3, lb[3]);
      else if (n === 5 && last === 6) Z('tgt', p[4] + dir * 0.618 * L(1), p[4] + dir * L(1), t('tTgt', { w: lb[4] }), t('yY'), 4, lb[4]);
      else { const len = p[0] - p[n - 1]; Z('after', p[n - 1] + len * 0.618, p[n - 1] + len, t('tBack', { w: lb[n - 2] }), t('yBack'), n - 1); }
    }
    return out;
  }
  // how the live price stands against one level
  function tStatus(nd, it) {
    const px = lastPx();
    if (!isFinite(px)) return null;
    const up = nd.d.pts[1].p >= nd.d.pts[0].p;
    if (it.k === 'zone') {
      const lo = Math.min(it.a, it.b), hi = Math.max(it.a, it.b);
      if (px >= lo && px <= hi) return { cls: 'ok', txt: t('awInZone') };
      if (it.role === 'tgt' || it.role === 'est' || it.role === 'after') return { cls: '', txt: t('awDist', { p: (Math.min(Math.abs(px - lo), Math.abs(px - hi)) / px * 100).toFixed(2) + '%' }) };
      return null;
    }
    if (it.role === 'inv') {
      // brk = +1: broken when the price goes above it, -1: below it
      const bad = it.brk === 1 ? px > it.p : it.brk === -1 ? px < it.p : false;
      return bad ? { cls: 'bad', txt: t('awBroke', { px: fmtPx(SYM[ST.symbol], px), iv: fmtPx(SYM[ST.symbol], it.p) }) } : null;
    }
    if (it.role === 'sup') return px >= it.p ? { cls: 'ok', txt: t('sHold') } : { cls: 'bad', txt: t('sLost', { w: it.w || '' }) };
    if (it.role === 'res') return px <= it.p ? { cls: 'ok', txt: t('sHold') } : { cls: 'bad', txt: t('sLost', { w: it.w || '' }) };
    return null;
  }

  // ---------- on the chart (version 3.4): a compact ladder just after the newest candle — every level is a short bar of
  // the same width, the names sit in one column to its right, pushed apart so they never overlap ----------
  const ROLE_COL = { tgt: '#f5b942', est: '#e6c27a', alt: '#e6c27a', sup: '#26c6da', res: '#26c6da', inv: '#ff5c6c', cap: '#fb923c', after: '#a78bfa' };
  const TGT_HITS = [];
  function drawTargets(nodes, g) {
    const S = SYM[ST.symbol];
    if (!bars.length) return;
    const phone = g.w < 600;
    const WMAX = phone ? 58 : 118, LW = phone ? 150 : 205;
    const lastX = Xt(bars[bars.length - 1].time, g);
    const items = [];
    nodes.forEach(nd => {
      const P = nd.d.pts.map(pt => toXY(pt, g));
      const lr = P[Math.max(0, nd.nR - 1)];
      let xa = Math.max(isFinite(lr.x) ? lr.x : -1e9, isFinite(lastX) ? lastX : -1e9) + 16;
      if (!isFinite(xa) || xa < 8) xa = g.w * 0.6;
      // the ladder always starts after the newest candle; when the space there is short it gets narrower, and when
      // even that is too little the names go to its left instead of its right
      const room = g.w - 4 - xa;
      let W, left = false;
      if (room >= LW + 44) W = Math.min(WMAX, room - LW);
      else { W = Math.max(30, Math.min(WMAX, room)); if (xa + W > g.w - 4) xa = g.w - 4 - W; left = true; }
      const xb = xa + W;
      targetsOf(nd).forEach(it => {
        const col = inkC(ROLE_COL[it.role] || '#c4b5fd');
        let y, y0, y1;
        if (it.k === 'zone') { y0 = Yp(Math.max(it.a, it.b)); y1 = Yp(Math.min(it.a, it.b)); if (!isFinite(y0) || !isFinite(y1)) return; y = (y0 + y1) / 2; }
        else { y = Yp(it.p); if (!isFinite(y)) return; }
        const sx = it.si != null && P[it.si] && isFinite(P[it.si].x) ? P[it.si].x : xa;
        items.push({ it, nd, col, y, y0, y1, xa, xb, sx, left });
      });
    });
    TGT_HITS.length = 0;
    if (!items.length) return;
    const tagWas = TAGL.on;
    TAGL.on = false;
    ctx.save();
    ctx.setLineDash([]);
    items.forEach(o => {
      const { it, col } = o;
      if (it.k === 'zone') TGT_HITS.push({ x1: o.xa, x2: o.xb, y1: Math.min(o.y0, o.y1) - 3, y2: Math.max(o.y0, o.y1) + 3, it, nd: o.nd, col });
      else TGT_HITS.push({ x1: o.xa, x2: o.xb, y1: o.y - 5, y2: o.y + 5, it, nd: o.nd, col });
      if (it.k === 'zone') {
        const top = Math.min(o.y0, o.y1), h = Math.max(5, Math.abs(o.y1 - o.y0));
        if (top > g.h || top + h < 0) return;
        const gr = ctx.createLinearGradient(o.xa, 0, o.xb, 0);
        gr.addColorStop(0, rgba(col, it.role === 'est' ? 0.06 : 0.1));
        gr.addColorStop(1, rgba(col, it.role === 'est' ? 0.14 : 0.26));
        roundRect(o.xa, top, o.xb - o.xa, h, Math.min(5, h / 2));
        ctx.fillStyle = gr;
        ctx.fill();
        ctx.lineWidth = 1;
        ctx.strokeStyle = rgba(col, it.role === 'est' ? 0.45 : 0.8);
        if (it.role === 'est') ctx.setLineDash([4, 3]);
        ctx.stroke();
        ctx.setLineDash([]);
      } else {
        if (o.y < -2 || o.y > g.h + 2) return;
        // a faint dotted thread back to the wave point it comes from, when that point is not too far away
        if (o.sx < o.xa - 6 && o.sx > o.xa - g.w * 0.45 && (it.role === 'sup' || it.role === 'res' || it.role === 'inv')) {
          ctx.strokeStyle = rgba(col, 0.3);
          ctx.lineWidth = 1;
          ctx.setLineDash([1.5, 4]);
          seg({ x: o.sx, y: o.y }, { x: o.xa, y: o.y });
          ctx.setLineDash([]);
          ctx.beginPath();
          ctx.arc(o.sx, o.y, 2.4, 0, Math.PI * 2);
          ctx.fillStyle = col;
          ctx.fill();
        }
        ctx.strokeStyle = rgba(col, 0.9);
        ctx.lineWidth = it.role === 'sup' || it.role === 'res' ? 1.6 : 1.2;
        ctx.setLineDash(it.role === 'inv' ? [3, 3] : it.role === 'cap' || it.role === 'alt' ? [6, 4] : []);
        seg({ x: o.xa, y: o.y }, { x: o.xb, y: o.y });
        ctx.setLineDash([]);
      }
    });
    // one column of names right of the ladder (21 px apart, kept inside the pane; the top rows hold the legend)
    const LH = 21, top0 = (g.w < 600 ? 46 : 30) + ctTop(), bot0 = g.h - 12;
    const labs = items.map(o => {
      const txt = o.it.name + '  ' + (o.it.k === 'zone' ? fmtPx(S, Math.min(o.it.a, o.it.b)) + ' – ' + fmtPx(S, Math.max(o.it.a, o.it.b)) : fmtPx(S, o.it.p));
      return { o, txt, want: o.y, y: o.y };
    }).sort((a, b) => a.want - b.want);
    for (let k = 0; k < labs.length; k++) labs[k].y = Math.max(labs[k].want, k ? labs[k - 1].y + LH : top0);
    if (labs.length && labs[labs.length - 1].y > bot0) {
      labs[labs.length - 1].y = bot0;
      for (let k = labs.length - 2; k >= 0; k--) labs[k].y = Math.min(labs[k].y, labs[k + 1].y - LH);
    }
    labs.forEach(l => {
      const { o } = l;
      const txt = (o.y < 0 ? '↑ ' : o.y > g.h ? '↓ ' : '') + l.txt;
      const xl = o.left ? o.xa - 10 : o.xb + 10;
      ctx.strokeStyle = rgba(o.col, 0.55);
      ctx.lineWidth = 1;
      seg({ x: o.left ? o.xa : o.xb, y: clamp(l.want, 0, g.h) }, { x: xl, y: l.y });
      tag(txt, xl, l.y, o.col, o.left ? 'right' : 'left');
      ctx.font = '600 10.5px ' + FONT;
      const tw = ctx.measureText(txt).width + 12;
      TGT_HITS.push({ x1: o.left ? xl - tw : xl, x2: o.left ? xl : xl + tw, y1: l.y - 9, y2: l.y + 9, it: o.it, nd: o.nd, col: o.col, lab: 1 });
      TAGL.list.push({ x: o.left ? xl - tw : xl, y: l.y - 9, w: tw, h: 18 });
    });
    TAGL.on = tagWas;
    ctx.restore();
  }
  // ---------- version 3.4: the impulse channel — base line 0→2 with a parallel through 1 (wave 3 normally breaks out of
  // it); once wave 4 is in, 2→4 with a parallel through 3 (wave 5 tends to end near it) ----------
  function drawImpChan(d, P, g) {
    const c0 = inkC(PAPER ? '#5b46c8' : '#a78bfa');
    const up = d.pts[1].p >= d.pts[0].p;
    const lastX = bars.length ? Xt(bars[bars.length - 1].time, g) : g.w;
    const one = (ia, ib, ic, xEnd, name, brkFrom, brkTo, o) => {
      const c = o && o.c ? inkC(o.c) : c0;
      const bu = o && o.below ? !up : up;
      const A = P[ia], B = P[ib], C = P[ic];
      if (!A || !B || !C || Math.abs(B.x - A.x) < 2) return;
      const k = (B.y - A.y) / (B.x - A.x);
      const yb = x => A.y + k * (x - A.x);
      const dy = C.y - yb(C.x);
      xEnd = Math.min(g.w - 2, Math.max(xEnd, B.x + 20));
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(A.x, yb(A.x));
      ctx.lineTo(xEnd, yb(xEnd));
      ctx.lineTo(xEnd, yb(xEnd) + dy);
      ctx.lineTo(A.x, yb(A.x) + dy);
      ctx.closePath();
      ctx.fillStyle = rgba(c, 0.045);
      ctx.fill();
      ctx.strokeStyle = rgba(c, 0.8);
      ctx.lineWidth = 1;
      ctx.setLineDash([7, 5]);
      seg({ x: A.x, y: yb(A.x) }, { x: xEnd, y: yb(xEnd) });
      seg({ x: A.x, y: yb(A.x) + dy }, { x: xEnd, y: yb(xEnd) + dy });
      ctx.setLineDash([]);
      // 3.9: the name sits on the parallel line just after the wave point it runs through
      const lx = Math.min(xEnd - 4, C.x + 14);
      tag(t(name), lx, clamp(yb(lx) + dy + (dy < 0 ? -12 : 12), 12, g.h - 12), c, 'left');
      // did the price close outside the parallel line? (for 0–2 // 1: wave 3 breaking out = strength)
      if (brkFrom != null && bars.length) {
        const ia2 = barAt(brkFrom), ib2 = brkTo != null ? barAt(brkTo) : bars.length - 1;
        let hit = -1;
        for (let j = ia2 + 1; j <= ib2; j++) {
          const xj = g.x0 + j * g.bs;
          if (xj < A.x) continue;
          const yc = Yp(bars[j].close), yl = yb(xj) + dy;
          if (bu ? yc < yl - 1 : yc > yl + 1) { hit = j; break; }
        }
        if (hit >= 0) {
          const xj = g.x0 + hit * g.bs, yl = yb(xj) + dy;
          if (xj > -10 && xj < g.w + 10) {
            ctx.beginPath();
            ctx.moveTo(xj, yl - 5); ctx.lineTo(xj + 5, yl); ctx.lineTo(xj, yl + 5); ctx.lineTo(xj - 5, yl); ctx.closePath();
            const bc = o && o.bc ? o.bc : '#2dd4bf';
            ctx.fillStyle = bc;
            ctx.fill();
            tag(t(o && o.brk ? o.brk : 'chBrk'), xj + 9, yl + (bu ? -13 : 13), bc, 'left');
          }
        } else if (P.length === (o && o.wait ? o.wait : 3)) {
          tag(t(o && o.nobrk ? o.nobrk : 'chNoBrk'), Math.min(g.w - 4, lastX + 8), clamp(yb(lastX) + dy + (bu ? -13 : 13), 12, g.h - 12), c, 'left');
        }
      }
      ctx.restore();
    };
    // 0–2 // 1: from wave 0 to a little past wave 3 (or past the newest candle while wave 3 is forming)
    const want = k => !d.chs || d.chs.indexOf(k) >= 0;
    const end02 = P[3] ? P[3].x + Math.max(20, (P[3].x - P[2].x) * 0.25) : Math.max(P[2].x, lastX) + 40;
    if (want('a')) one(0, 2, 1, end02, 'efCh02', d.pts[2].t, d.pts[3] ? d.pts[3].t : null, { c: PAPER ? '#5b46c8' : '#a78bfa' });
    // 3.8: 1–3 // 2 — from the end of wave 1 to the end of wave 3, the parallel through the end of wave 2;
    // a close through the lower line (upper line in a fall) is the usual sign that wave 4 is under way
    if (P.length >= 4 && want('b')) {
      const end13 = P[4] ? P[4].x + Math.max(20, (P[4].x - P[3].x) * 0.35) : Math.max(P[3].x, lastX) + 40;
      one(1, 3, 2, end13, 'efCh13', d.pts[3].t, d.pts[4] ? d.pts[4].t : null, { c: '#f59e0b', below: true, brk: 'chBrk13', nobrk: 'chNoBrk13', wait: 4, bc: '#fbbf24' });
    }
    if (P.length >= 5 && want('c')) {
      const span = P[4].x - P[0].x;
      const end24 = P[5] ? P[5].x + Math.max(20, (P[5].x - P[4].x) * 0.25) : Math.max(P[4].x, lastX) + Math.max(60, span * 0.3);
      one(2, 4, 3, end24, 'efCh24', null, null, { c: '#22d3ee' });
    }
  }

  // ---------- the card ----------
  function leadCardHTML(T, lead) {
    const S = SYM[ST.symbol];
    if (!lead) return '';
    const dg = DEG[lead.d.deg] || DEG.int;
    const real = lead.nR;
    let h = '<div class="awl">';
    h += '<div class="awl-h"><i style="background:' + dg.col + '"></i><div class="awl-t"><small>' + esc(t('ldH')) + (ST.aw.lead ? '' : ' · ' + esc(t('ldAuto'))) + '</small>' +
      '<b>' + esc(labRange(lead, real - 1)) + '</b><em>' + esc(kindName(lead)) + ' · ' + esc(tn(dg.nm)) + '</em></div>' +
      (T.roots.length > 1 || ST.aw.lead ? '<button type="button" data-aw="lead:next">' + svg('swap') + esc(t('ldNext')) + '</button>' : '') + '</div>';
    // what is happening now
    const nextW = lead.labs[real - 1];
    const fk = lead.kids[real] && lead.kids[real][lead.kids[real].length - 1];
    let now;
    if (real >= lead.full) now = t('ldDone');
    else if (fk && fk.nR >= fk.full) now = t('stFormDone', { w: nextW, l: labRange(fk) });
    else now = t('stForm', { w: nextW });
    h += '<div class="awl-now"><span>' + esc(t('ldNow')) + '</span>' + esc(now) + '</div>';
    // was the last finished wave really finished? (its inside count)
    const lk = real >= 2 && lead.kids[real - 1] ? lead.kids[real - 1][lead.kids[real - 1].length - 1] : null;
    if (lk && lk.n < lk.full) h += '<div class="awm-r wa">' + svg('info') + '<span>' + esc(t('sMaybe', { w: lead.labs[real - 2], l: labRange(lk) })) + '</span></div>';
    targetsOf(lead).forEach(it => {
      const st = tStatus(lead, it);
      const val = it.k === 'zone' ? fmtPx(S, Math.max(it.a, it.b)) + ' – ' + fmtPx(S, Math.min(it.a, it.b)) : fmtPx(S, it.p);
      h += '<div class="awl-k ' + it.role + '"><i></i><div><span>' + esc(it.name) + '</span><b>' + esc(val) + '</b>' +
        (it.why ? '<small>' + esc(it.why) + '</small>' : '') + (st ? '<em class="' + st.cls + '">' + esc(st.txt) + '</em>' : '') + '</div></div>';
    });
    // the owner's own planned point for the next wave, checked against the zone
    if (lead.n > real) {
      const pp = lead.d.pts[real].p;
      const tg = targetsOf(lead).find(it => it.k === 'zone' && (it.role === 'tgt' || it.role === 'sup' || it.role === 'res' || it.role === 'est'));
      const cap = targetsOf(lead).find(it => it.role === 'cap');
      let s = '', cls = '';
      if (tg) { const lo = Math.min(tg.a, tg.b), hi = Math.max(tg.a, tg.b); s = pp >= lo && pp <= hi ? t('sPlanIn') : t('sPlanOut'); cls = pp >= lo && pp <= hi ? 'ok' : 'wa'; }
      if (cap && (lead.d.pts[1].p >= lead.d.pts[0].p ? pp > cap.p : pp < cap.p)) { s = t('sPlanCap'); cls = 'bad'; }
      h += '<div class="awm-r ' + (cls || 'iv') + '">' + svg('target') + '<span>' + esc(t('sPlan', { w: nextW, px: fmtPx(S, pp) })) + (s ? ' · ' + esc(s) : '') + '</span></div>';
    }
    // the inside of the wave forming now: what it waits for
    if (fk && fk.nR < fk.full) {
      const ft = targetsOf(fk).find(it => it.role === 'tgt' || it.k === 'zone');
      if (ft) h += '<div class="awm-r iv">' + svg('layers') + '<span>' + esc(t('sInner', { w: nextW, l: labRange(fk, fk.nR - 1), n: fk.labs[fk.nR - 1] || '' })) + ' · ' + esc(ft.name) + ' ' +
        esc(ft.k === 'zone' ? fmtPx(S, Math.max(ft.a, ft.b)) + ' – ' + fmtPx(S, Math.min(ft.a, ft.b)) : fmtPx(S, ft.p)) + '</span></div>';
    }
    h += '<div class="awm-b"><button type="button" data-aw="pin:' + lead.id + '" class="' + (lead.d.pin ? 'on' : '') + '">' + svg('pin') + esc(lead.d.pin ? t('awPinned') : t('awPin')) + '</button>' +
      '<button type="button" data-aw="show:' + lead.id + '">' + svg('focus') + esc(t('awShowOnChart')) + '</button></div>' +
      '<button type="button" class="aw-after' + (ST.aw.after ? ' on' : '') + '" data-aw="after"><i></i>' + esc(t('afterBtn')) + '</button>';
    return h + '</div>';
  }
  function treeRows(nd, depth, wave, pcol) {
    const dg = DEG[nd.d.deg] || DEG.int;
    const w = stWorst(nd.msgs);
    let h = '<button type="button" class="st-r ' + w + '" style="--dp:' + depth + '" data-aw="show:' + nd.id + '">' +
      '<i class="st-ic">' + svg(w === 'bad' ? 'close' : w === 'wa' ? 'info' : 'check') + '</i>' +
      (wave ? '<b class="st-w" style="color:' + pcol + '">' + esc(wave) + '</b><em>=</em>' : '') +
      '<span class="st-n" style="color:' + dg.col + '">' + esc(labRange(nd)) + '</span>' +
      '<small>' + esc(kindName(nd)) + ' · ' + esc(tn(dg.nm)) + '</small></button>';
    nd.msgs.filter(m => m.cls !== 'ok').forEach(m => { h += '<div class="st-m ' + m.cls + '" style="--dp:' + depth + '">' + esc(m.txt) + '</div>'; });
    if (depth > 5) return h;
    const segs = nd.n - 1 + (nd.n < nd.full ? 1 : 0);
    for (let i = 1; i <= segs; i++) (nd.kids[i] || []).forEach(k => { h += treeRows(k, depth + 1, nd.labs[i - 1] || '', dg.col); });
    // the waves nobody counted inside — only for the top count and for counts that are partly counted inside
    if (nd.guess.length && (depth === 0 || Object.keys(nd.kids).length)) {
      h += '<div class="st-g" style="--dp:' + (depth + 1) + '"><span>' + esc(t('stNoIn')) + '</span>' +
        nd.guess.map(q => '<b style="color:' + dg.col + '">' + esc(q.w) + '</b>' + (q.n ? '<em>' + esc(t('stLegs', { n: q.n })) + '</em>' : '')).join(' ') +
        (nd.guess.some(q => q.n) ? '<small>(' + esc(t('stGuess')) + ')</small>' : '') + '</div>';
    }
    return h;
  }
  function treeHTML(T) {
    let h = '<div class="st"><div class="st-h"><b>' + esc(t('stH')) + '</b>';
    if (!T.nodes.length) return h + '</div><div class="awc-none">' + esc(t('stNone')) + '</div></div>';
    h += '<span class="ok">' + svg('check') + esc(t('stSumOk', { n: T.sum.ok })) + '</span>' +
      (T.sum.wa ? '<span class="wa">' + svg('info') + esc(t('stSumWa', { n: T.sum.wa })) + '</span>' : '') +
      (T.sum.bad ? '<span class="bad">' + svg('close') + esc(t('stSumBad', { n: T.sum.bad })) + '</span>' : '') + '</div>';
    T.roots.forEach(r => { h += treeRows(r, 0, '', ''); });
    return h + '<div class="st-how">' + esc(t('stHow')) + '</div></div>';
  }

  /* ===================================================================
     9f. VERSION 3.5 — drawing sets ("layouts" in the owner's words): each set keeps its own drawings for every market,
         e.g. "OANDA 1" and "OANDA 2" on the same gold chart. ST.drawings is always the open set; the others wait in
         ST.dsets.store, so every other part of the app keeps working on ST.drawings unchanged.
     =================================================================== */
  Object.assign(I18N.th, {
    dsH: 'ชุดวาด (Layout)', dsNote: 'แต่ละชุดเก็บเส้นวาดแยกกัน ทุกสินทรัพย์ · สลับไปมาได้ตลอด',
    dsDefault: 'Layout {n}', dsCount: '{n} เส้น', dsAdd: 'ชุดใหม่ (ว่าง)', dsDup: 'คัดลอกชุดนี้', dsRen: 'เปลี่ยนชื่อ',
    dsDel: 'ลบชุด', dsDelSure: 'แตะอีกครั้งเพื่อลบ', dsLast: 'ต้องมีอย่างน้อย 1 ชุด', dsOpen: 'เปิดชุดวาด: {n}',
    dsMade: 'สร้างชุดใหม่แล้ว: {n}', dsGone: 'ลบชุดแล้ว: {n}', dsNamePh: 'ชื่อชุด เช่น OANDA 1'
  });
  Object.assign(I18N.en, {
    dsH: 'Drawing layouts', dsNote: 'Each layout keeps its own drawings for every market · switch any time',
    dsDefault: 'Layout {n}', dsCount: '{n} drawings', dsAdd: 'New layout (empty)', dsDup: 'Copy this layout', dsRen: 'Rename',
    dsDel: 'Delete layout', dsDelSure: 'Tap again to delete', dsLast: 'At least one layout is needed', dsOpen: 'Layout open: {n}',
    dsMade: 'New layout: {n}', dsGone: 'Layout deleted: {n}', dsNamePh: 'Name, e.g. OANDA 1'
  });

  Object.assign(ICON, {
    pencil: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M14 6l4 4"/>'
  });
  function dsDefaults() { return { cur: 'd1', list: [{ id: 'd1', name: '' }], store: {} }; }
  function cleanDrawSet(by) {
    const out = {};
    if (!by || typeof by !== 'object') return out;
    Object.keys(by).forEach(sym => {
      if (!SYM[sym] || !Array.isArray(by[sym])) return;
      const list = by[sym].map(cleanDrawing).filter(Boolean);
      if (list.length) out[sym] = list;
    });
    return out;
  }
  function cleanDsets(s) {
    const d = dsDefaults();
    if (!s || typeof s !== 'object' || !Array.isArray(s.list) || !s.list.length) return d;
    const seen = {};
    d.list = s.list.filter(x => x && typeof x.id === 'string' && /^[a-z0-9]{1,24}$/i.test(x.id) && !seen[x.id] && (seen[x.id] = 1))
      .slice(0, 30).map(x => ({ id: x.id, name: typeof x.name === 'string' ? x.name.slice(0, 32) : '' }));
    if (!d.list.length) return dsDefaults();
    d.cur = d.list.some(x => x.id === s.cur) ? s.cur : d.list[0].id;
    d.store = {};
    if (s.store && typeof s.store === 'object') d.list.forEach(x => { if (x.id !== d.cur && s.store[x.id]) d.store[x.id] = cleanDrawSet(s.store[x.id]); });
    return d;
  }
  function dsName(x, i) { return (x && x.name) || t('dsDefault', { n: (i == null ? ST.dsets.list.indexOf(x) : i) + 1 }); }
  function dsCur() { return ST.dsets.list.find(x => x.id === ST.dsets.cur) || ST.dsets.list[0]; }
  function dsCount(by) { return Object.keys(by || {}).reduce((a, k) => a + (Array.isArray(by[k]) ? by[k].length : 0), 0); }
  function dsAfterSwap(msg) {
    D.sel = null;
    D.panel = null;
    D.undo = [];
    D.redo = [];
    D.efw = null;
    ST.focus = null;
    saveState(false);
    renderCtabs();
    renderProps();
    if (typeof renderFocusChip === 'function') renderFocusChip();
    updateTreeBadge();
    D.ver++;
    if (msg) Island.flash('check', msg, { ms: 1600 });
  }
  function dsSwitch(id) {
    if (id === ST.dsets.cur || !ST.dsets.list.some(x => x.id === id)) return;
    if (D.creating) cancelCreate();
    ST.dsets.store[ST.dsets.cur] = ST.drawings;
    ST.drawings = ST.dsets.store[id] || {};
    delete ST.dsets.store[id];
    ST.dsets.cur = id;
    dsAfterSwap(t('dsOpen', { n: dsName(dsCur()) }));
  }
  function dsAdd(copy) {
    if (ST.dsets.list.length >= 30) return;
    if (D.creating) cancelCreate();
    const id = 'd' + Date.now().toString(36);
    const name = t('dsDefault', { n: ST.dsets.list.length + 1 });
    ST.dsets.list.push({ id, name: copy ? (dsName(dsCur()) + ' (2)').slice(0, 32) : name });
    ST.dsets.store[ST.dsets.cur] = ST.drawings;
    ST.drawings = copy ? JSON.parse(JSON.stringify(ST.drawings)) : {};
    ST.dsets.cur = id;
    dsAfterSwap(t('dsMade', { n: dsName(dsCur()) }));
  }
  function dsRename(id, name) {
    const x = ST.dsets.list.find(q => q.id === id);
    if (!x) return;
    x.name = String(name || '').trim().slice(0, 32);
    saveState(false);
    renderCtabs();
  }
  function dsDelete(id) {
    const i = ST.dsets.list.findIndex(q => q.id === id);
    if (i < 0) return;
    if (ST.dsets.list.length < 2) { Island.flash('warn', t('dsLast'), { ms: 1500 }); return; }
    const nm = dsName(ST.dsets.list[i], i);
    if (id === ST.dsets.cur) {
      const other = ST.dsets.list[i === 0 ? 1 : i - 1];
      ST.drawings = ST.dsets.store[other.id] || {};
      delete ST.dsets.store[other.id];
      ST.dsets.cur = other.id;
    } else delete ST.dsets.store[id];
    ST.dsets.list.splice(i, 1);
    dsAfterSwap(t('dsGone', { n: nm }));
  }

  // ---------- the menu under the pill in the chart tab row ----------
  const DsMenu = {
    el: null, delArm: '', editing: '',
    open(anchor) {
      if (!this.el) {
        this.el = document.createElement('div');
        this.el.id = 'dsMenu';
        this.el.className = 'dsm';
        document.body.appendChild(this.el);
        this.el.addEventListener('click', e => this.click(e));
        this.el.addEventListener('keydown', e => {
          const inp = e.target.closest('[data-dsname]');
          if (!inp) return;
          if (e.key === 'Enter') { dsRename(inp.dataset.dsname, inp.value); this.editing = ''; this.render(); }
          if (e.key === 'Escape') { this.editing = ''; this.render(); }
        });
        this.el.addEventListener('focusout', e => {
          const inp = e.target.closest('[data-dsname]');
          if (inp && this.editing === inp.dataset.dsname) { dsRename(inp.dataset.dsname, inp.value); this.editing = ''; setTimeout(() => this.render(), 0); }
        });
        document.addEventListener('pointerdown', e => {
          if (!this.el.classList.contains('show')) return;
          if (e.target.closest('#dsMenu') || e.target.closest('[data-ctset]')) return;
          this.close();
        }, true);
      }
      this.anchor = anchor;
      this.delArm = '';
      this.editing = '';
      this.render();
      this.el.classList.add('show');
      this.place();
    },
    close() { if (this.el) this.el.classList.remove('show'); this.delArm = ''; this.editing = ''; },
    isOpen() { return !!(this.el && this.el.classList.contains('show')); },
    place() {
      // the tab row is redrawn after every change, so find the pill again
      const a = document.querySelector('[data-ctset]') || this.anchor;
      const r = a && a.getBoundingClientRect();
      if (!r || (!r.width && !r.height)) return;
      const w = Math.min(300, window.innerWidth - 16);
      this.el.style.width = w + 'px';
      this.el.style.left = clamp(r.left, 8, window.innerWidth - w - 8) + 'px';
      this.el.style.top = (r.bottom + 6) + 'px';
    },
    render() {
      const L = ST.dsets.list;
      let h = '<div class="dsm-h">' + svg('layers') + '<b>' + esc(t('dsH')) + '</b></div><div class="dsm-n">' + esc(t('dsNote')) + '</div>';
      L.forEach((x, i) => {
        const on = x.id === ST.dsets.cur;
        const n = dsCount(on ? ST.drawings : ST.dsets.store[x.id]);
        if (this.editing === x.id) {
          h += '<div class="dsm-r edit"><input type="text" maxlength="32" data-dsname="' + x.id + '" value="' + esc(x.name || dsName(x, i)) + '" placeholder="' + esc(t('dsNamePh')) + '"></div>';
          return;
        }
        h += '<div class="dsm-r' + (on ? ' on' : '') + '"><button type="button" class="dsm-pick" data-ds="pick:' + x.id + '"><i></i><b>' + esc(dsName(x, i)) + '</b><small>' + esc(t('dsCount', { n })) + '</small></button>' +
          '<button type="button" class="dsm-ic" data-ds="ren:' + x.id + '" title="' + esc(t('dsRen')) + '" aria-label="' + esc(t('dsRen')) + '">' + svg('pencil') + '</button>' +
          (L.length > 1 ? '<button type="button" class="dsm-ic del' + (this.delArm === x.id ? ' arm' : '') + '" data-ds="del:' + x.id + '" title="' + esc(t('dsDel')) + '" aria-label="' + esc(t('dsDel')) + '">' +
            (this.delArm === x.id ? '<span>' + esc(t('dsDelSure')) + '</span>' : svg('trash')) + '</button>' : '') + '</div>';
      });
      h += '<div class="dsm-b"><button type="button" data-ds="add">' + svg('plus') + esc(t('dsAdd')) + '</button><button type="button" data-ds="dup">' + svg('copy') + esc(t('dsDup')) + '</button></div>';
      this.el.innerHTML = h;
      const inp = this.el.querySelector('[data-dsname]');
      if (inp) setTimeout(() => { inp.focus(); inp.select(); }, 20);
    },
    click(e) {
      const b = e.target.closest('[data-ds]');
      if (!b) return;
      const v = b.dataset.ds.split(':');
      if (v[0] === 'pick') { dsSwitch(v[1]); this.close(); return; }
      setTimeout(() => this.place(), 0);
      if (v[0] === 'ren') { this.editing = v[1]; this.delArm = ''; this.render(); return; }
      if (v[0] === 'del') {
        if (this.delArm !== v[1]) { this.delArm = v[1]; this.render(); return; }
        dsDelete(v[1]);
        this.delArm = '';
        this.render();
        return;
      }
      if (v[0] === 'add' || v[0] === 'dup') { dsAdd(v[0] === 'dup'); this.editing = ST.dsets.cur; this.render(); this.place(); }
    }
  };
  function dsPillHTML() {
    const x = dsCur();
    return '<button type="button" class="ct-set' + (ST.dsets.list.length > 1 ? ' many' : '') + '" data-ctset title="' + esc(t('dsH')) + '">' + svg('layers') +
      '<b>' + esc(dsName(x)) + '</b>' + svg('chev') + '</button>';
  }

  /* ===================================================================
     9g. VERSION 3.7 — spot gold from Swissquote (through the TERMINAL data file), tap a target to see what it is,
         the picked wave glows on the chart, triangle rule checks, a nicer Dynamic Island opening (CSS)
     =================================================================== */
  Object.assign(I18N.th, {
    gTriBreak: 'คลื่น {w} ไปเลยจุดเริ่มของคลื่น {v} — ผิดกฎสามเหลี่ยมหดตัว (ถ้าไม่ใช่สามเหลี่ยมขยาย)',
    tMin5: 'ขั้นต่ำปกติของ {w}: เกินยอด {c}', yMin5: 'คลื่น 5 ส่วนใหญ่จบเลยจุดจบคลื่น 3 · ถ้าไม่เกิน = คลื่น 5 สั้น (truncation) เกิดไม่บ่อย',
    yTrunc: 'โซนนี้ยังไม่ถึงยอด {c} — ถ้าจบตรงนี้ = คลื่น 5 สั้น (truncation) ซึ่งเกิดไม่บ่อย',
    tpOf: 'ของคลื่น {w} · ในชุด {s}', tpWhy: 'คิดจาก', tpRange: 'ช่วงราคา', tpLevel: 'ระดับราคา', tpNow: 'ราคาตอนนี้ห่าง {p}',
    tpRole: { tgt: 'เป้าหมาย', est: 'เป้าหมายโดยประมาณ', sup: 'แนวรับ', res: 'แนวต้าน', inv: 'จุดยกเลิกการนับ', cap: 'เพดานของคลื่น', alt: 'ทางเลือกถ้าคลื่นยืด', after: 'หลังจบชุดนี้' },
    tpInv: 'ถ้าราคาไปถึงเส้นนี้ การนับคลื่นชุดนี้ผิดกฎ ต้องนับใหม่', tpClose: 'ปิด', gSq: 'ราคาทองสปอตเทียบกับ Swissquote แล้ว'
  });
  Object.assign(I18N.en, {
    gTriBreak: 'Wave {w} ran past the start of wave {v} — breaks the contracting-triangle rule (unless it is an expanding triangle)',
    tMin5: 'Usual minimum for {w}: beyond the end of {c}', yMin5: 'Wave 5 nearly always ends beyond the end of wave 3 · if not = a truncated fifth (rare)',
    yTrunc: 'this zone is short of the end of {c} — ending here = a truncated fifth, which is rare',
    tpOf: 'for wave {w} · count {s}', tpWhy: 'Worked out from', tpRange: 'Price range', tpLevel: 'Price level', tpNow: 'Price is {p} away',
    tpRole: { tgt: 'Target', est: 'Estimated target', sup: 'Support', res: 'Resistance', inv: 'Count invalidation', cap: 'Wave cap', alt: 'If the wave extends', after: 'After this set' },
    tpInv: 'If price reaches this line the count breaks a rule and has to be redone', tpClose: 'Close', gSq: 'Spot gold lined up with Swissquote'
  });

  // ---------- spot gold: the TERMINAL data job stores Swissquote's XAU/USD mid every 30 min (data/market_lite.json →
  // xau_spot). The gap PAXG − spot hardly moves, so: gap = spot at that minute − PAXG at that same minute. ----------
  GOLD.sqAt = 0;
  async function goldSq() {
    try {
      const r = await fetchT(CFG.MKT_LITE + '?x=' + Math.floor(Date.now() / 600000), 12000);
      if (!r.ok) return;
      const j = await r.json();
      const x = j && j.xau_spot;
      if (!x || !isFinite(+x.mid) || !isFinite(+x.t) || Date.now() - x.t > 4 * 86400e3) return;
      const k = await fetchT('https://api.binance.com/api/v3/klines?symbol=PAXGUSDT&interval=1m&limit=1&startTime=' + (Math.floor(x.t / 60000) * 60000), 8000);
      if (!k.ok) return;
      const a = await k.json();
      const pax = a && a[0] ? +a[0][4] : NaN;
      if (!isFinite(pax) || pax <= 0) return;
      GOLD.sqAt = Date.now();
      GOLD.sq = { mid: +x.mid, t: +x.t, pax };
      setGoldOff(Math.round((x.mid - pax) * 100) / 100, +x.mid);
    } catch (e) { /* optional — gold-api.com stays as the fallback */ }
  }
  setTimeout(goldSq, 1500);
  setInterval(() => { if (!document.hidden) goldSq(); }, 30 * 60000);

  // ---------- the picked wave glows: a light runs along it, then it stays softly lit ----------
  function waveGlow(d, i, g) {
    const P = d.pts.map(pt => toXY(pt, g));
    const A = P[i - 1], B = P[i];
    if (!A || !B || !isFinite(A.x) || !isFinite(B.x)) return;
    const col = inkC(d.color || '#a78bfa');
    const el = performance.now() - (D.efwAt || 0), T = 1300;
    const k = clamp(el / T, 0, 1), e = 1 - Math.pow(1 - k, 3);
    const live = el < 6000;
    const at = q => ({ x: A.x + (B.x - A.x) * q, y: A.y + (B.y - A.y) * q });
    ctx.save();
    ctx.setLineDash([]);
    ctx.lineCap = 'round';
    // 3.8.3: soft band under the wave — breathes for a few seconds, then stays still
    const br = live && k >= 1 ? 0.16 + 0.1 * (0.5 + 0.5 * Math.sin((el - T) / 260)) : 0.18;
    ctx.strokeStyle = rgba(col, br);
    ctx.lineWidth = 14;
    seg(A, B);
    if (el < T + 900) {
      // a comet: bright head, tail fading out behind it
      const H = at(e), Tq = at(Math.max(0, e - 0.35));
      const gr = ctx.createLinearGradient(Tq.x, Tq.y, H.x, H.y);
      gr.addColorStop(0, rgba(col, 0));
      gr.addColorStop(1, rgba(col, 0.95));
      ctx.shadowColor = col;
      ctx.shadowBlur = 22;
      ctx.strokeStyle = gr;
      ctx.lineWidth = 5;
      seg(Tq, H);
      ctx.strokeStyle = rgba(col, 0.55);
      ctx.lineWidth = 2.2;
      seg(A, H);
      ctx.shadowBlur = 26;
      ctx.beginPath();
      ctx.arc(H.x, H.y, 5.5, 0, Math.PI * 2);
      ctx.fillStyle = '#fff';
      ctx.fill();
      ctx.shadowBlur = 0;
      if (k < 1) for (let s = 0; s < 5; s++) {
        const an = (el / 90 + s * 1.26) % (Math.PI * 2), r = 6 + ((el / 6 + s * 17) % 14);
        ctx.fillStyle = rgba(col, 0.7 * (1 - r / 20));
        ctx.beginPath();
        ctx.arc(H.x + Math.cos(an) * r, H.y + Math.sin(an) * r, 1.4, 0, Math.PI * 2);
        ctx.fill();
      }
      if (k >= 1) [0, 260].forEach(dl => {
        const r = clamp((el - T - dl) / 640, 0, 1);
        if (r <= 0) return;
        ctx.strokeStyle = rgba(col, 0.85 * (1 - r));
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(B.x, B.y, 7 + r * 30, 0, Math.PI * 2);
        ctx.stroke();
      });
    }
    // the wave's name in a chip at its end
    const lb = ewLabels(d.type, d.deg)[i - 1] || '';
    if (lb && k >= 0.6) {
      ctx.globalAlpha = clamp((k - 0.6) / 0.4, 0, 1);
      tag(lb, B.x + 12, B.y - 16, col, 'left');
      ctx.globalAlpha = 1;
    }
    if (live) requestAnimationFrame(() => { D.ver++; });
    ctx.restore();
  }

  // ---------- tap a target / support / invalidation label (or its zone) on the chart → what it is ----------
  const TgtPop = {
    el: null,
    show(h, cx, cy) {
      if (!this.el) {
        this.el = document.createElement('div');
        this.el.className = 'tgt-pop';
        document.body.appendChild(this.el);
        this.el.addEventListener('click', e => { if (e.target.closest('[data-tpx]')) this.hide(); });
        document.addEventListener('pointerdown', e => { if (this.el.classList.contains('show') && !e.target.closest('.tgt-pop')) this.hide(); }, true);
      }
      const S = SYM[ST.symbol], it = h.it, nd = h.nd;
      const R = t('tpRole');
      const val = it.k === 'zone' ? fmtPx(S, Math.min(it.a, it.b)) + ' – ' + fmtPx(S, Math.max(it.a, it.b)) : fmtPx(S, it.p);
      const px = Q[S.id] && Q[S.id].px, mid = it.k === 'zone' ? (it.a + it.b) / 2 : it.p;
      const away = isFinite(px) && px ? Math.abs(mid - px) / px * 100 : NaN;
      const setName = nd && nd.labs ? nd.labs.slice(0, Math.max(1, nd.nR - 1)).join('–') : '';
      this.el.style.setProperty('--tc', h.col);
      this.el.innerHTML = '<div class="tp-h"><i></i><b>' + esc((R && R[it.role]) || it.name) + '</b><button type="button" data-tpx aria-label="' + esc(t('tpClose')) + '">' + svg('close') + '</button></div>' +
        '<div class="tp-n">' + esc(it.name) + '</div>' +
        '<div class="tp-v"><small>' + esc(t(it.k === 'zone' ? 'tpRange' : 'tpLevel')) + '</small><b>' + esc(val) + '</b></div>' +
        (it.w || setName ? '<div class="tp-o">' + esc(t('tpOf', { w: it.w || '—', s: setName || '—' })) + '</div>' : '') +
        (it.why ? '<div class="tp-y"><small>' + esc(t('tpWhy')) + '</small>' + esc(it.why) + '</div>' : '') +
        (it.role === 'inv' ? '<div class="tp-y warn">' + esc(t('tpInv')) + '</div>' : '') +
        (isFinite(away) ? '<div class="tp-a">' + esc(t('tpNow', { p: away.toFixed(2) + '%' })) + '</div>' : '');
      const w = Math.min(290, window.innerWidth - 16);
      this.el.style.width = w + 'px';
      this.el.classList.add('show');
      const hh = this.el.offsetHeight;
      this.el.style.left = clamp(cx - w - 12 > 8 ? cx - w - 12 : cx + 12, 8, window.innerWidth - w - 8) + 'px';
      this.el.style.top = clamp(cy - hh / 2, 8, window.innerHeight - hh - 8) + 'px';
    },
    hide() { if (this.el) this.el.classList.remove('show'); }
  };
  document.addEventListener('pointerdown', e => {
    if (ST.tab !== 'chart' || D.creating || D.tool !== 'cursor' || !TGT_HITS.length || e.button > 0) return;
    const c = document.getElementById('overlay');
    if (!c || !e.target.closest('#chartWrap') || e.target.closest('.aw-card,.ew-card,.aw-chip,button')) return;
    const r = c.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
    // labels first (they are on top), then the zones / lines
    const hit = TGT_HITS.filter(h => h.lab).concat(TGT_HITS.filter(h => !h.lab)).find(h => x >= h.x1 && x <= h.x2 && y >= h.y1 && y <= h.y2);
    if (!hit) return;
    e.stopPropagation();
    e.preventDefault();
    TgtPop.show(hit, e.clientX, e.clientY);
  }, true);

  /* ===================================================================
     9h. VERSION 3.8 — focus-card infographic (the picked wave in a small drawing + its zones, rules, inner code,
         diagonal / extension check), "how it is measured" animation, channel 1–3 // 2, free trackpad panning
     =================================================================== */
  Object.assign(I18N.th, {
    efCh13: 'ช่อง 1–3 // 2', chBrk13: 'เบรกช่อง 1–3 → คลื่น 4 เริ่ม', chNoBrk13: 'ยังไม่เบรกช่อง 1–3',
    afterBtn: 'แสดงโซนปรับฐานหลังจบชุด', igH: 'กำลังดูคลื่น {w}', igNow: 'ตอนนี้ {w} = {v}', igCode: 'รหัสคลื่นย่อย', igCodeOk: 'ตรงแบบ {k}',
    igCodeNo: 'ยังไม่ได้นับข้างใน — ใส่ลาเบลคลื่นย่อยเพื่อเช็กรหัส', igCodeBad: 'คลื่น {w} ข้างในควรเป็น {e} แต่นับเป็น {g}', igExt: 'คลื่น {w} ขยาย ({x}× {r})', igNoExt: 'ยังไม่มีคลื่นไหนขยายชัด',
    igDiaL: 'คลื่น 4 ทับเขตคลื่น 1 + ข้างใน 5-3-5-3-5 → ไดอะกอนอลนำ (Leading) — พบในคลื่น 1 หรือ A',
    igDiaE: 'คลื่น 4 ทับเขตคลื่น 1 + ข้างใน 3-3-3-3-3 → ไดอะกอนอลปลาย (Ending) — พบในคลื่น 5 หรือ C',
    igDiaQ: 'คลื่น 4 ทับเขตคลื่น 1 → เป็นอิมพัลส์ไม่ได้ · ถ้าเป็นไดอะกอนอล ข้างในต้องเป็น 5-3-5-3-5 (นำ) หรือ 3-3-3-3-3 (ปลาย)',
    igDiaX: 'คลื่น 4 ทับเขตคลื่น 1 และรหัสข้างในไม่ตรงทั้งอิมพัลส์และไดอะกอนอล — ลองนับใหม่',
    igMeas: 'ดูวิธีวัด', igK: { imp: 'อิมพัลส์', zz: 'ซิกแซก', fl: 'แฟลต', tri: 'สามเหลี่ยม', wxy: 'ดับเบิลทรี (W-X-Y)', wxyxz: 'ทริปเปิลทรี (W-X-Y-X-Z)', dia: 'ไดอะกอนอล' },
    ig: {
      i1: ['คลื่นแรกของเทรนด์', 'ข้างในเป็น 5 คลื่น (หรือไดอะกอนอลนำ 5-3-5-3-5)'],
      i2: ['ย่อ 50–61.8% ของคลื่น 1', 'ห้ามต่ำกว่าจุดเริ่มคลื่น 1'],
      i3: ['เป้า 1.618–2.618 × คลื่น 1 (วัดจากจุดจบคลื่น 2)', 'ห้ามเป็นคลื่นที่สั้นที่สุดใน 1-3-5 · มักเบรกช่อง 0–2 // 1'],
      i4: ['แนวรับ 23.6–38.2% ของคลื่น 3', 'ห้ามลงทับเขตคลื่น 1 (ยกเว้นไดอะกอนอล) · เบรกช่อง 1–3 // 2 = สัญญาณคลื่น 4 เริ่ม'],
      i5: ['เป้าเทียบคลื่น 1 (0.618 / 1.0 ×) หรือ 0.618 × ช่วง 0→3', 'ปกติจบเลยยอดคลื่น 3 · มักไปแตะเส้นบนช่อง 2–4 // 3'],
      a1: ['คลื่นแรกของการปรับฐาน', 'ซิกแซก = 5 คลื่นย่อย · แฟลต = 3 คลื่นย่อย'],
      a2: ['ซิกแซก: ย่อ 50–78.6% ของ A · แฟลต: ย่อ 90% ขึ้นไป', 'ซิกแซก: B ห้ามเลยจุดเริ่ม A'],
      a3: ['เป้า 0.618 / 1.0 / 1.618 × A (วัดจากจุดจบ B)', 'ข้างในเป็น 5 คลื่นเสมอ'],
      t: ['แต่ละคลื่นมักยาว 0.618–0.786 × คลื่นก่อนหน้า', 'สามเหลี่ยมหดตัว: ห้ามเลยจุดเริ่มของคลื่นก่อนหน้า · ข้างในทุกคลื่นเป็น 3'],
      w: ['ข้างในเป็นการปรับฐาน 3 คลื่น', 'X ย่อ 38.2–78.6% · Y มักยาวใกล้ W']
    }
  });
  Object.assign(I18N.en, {
    efCh13: 'Channel 1–3 // 2', chBrk13: 'broke 1–3 → wave 4 started', chNoBrk13: '1–3 not broken yet',
    afterBtn: 'Show the correction zone after the set', igH: 'Looking at wave {w}', igNow: 'Now {w} = {v}', igCode: 'Inner code', igCodeOk: 'fits {k}',
    igCodeNo: 'Not counted inside — label the sub-waves to check the code', igCodeBad: 'Wave {w} should be {e} inside but is counted as {g}', igExt: 'Wave {w} extended ({x}× {r})', igNoExt: 'No clear extension yet',
    igDiaL: 'Wave 4 overlaps wave 1 + inside 5-3-5-3-5 → leading diagonal — in wave 1 or A',
    igDiaE: 'Wave 4 overlaps wave 1 + inside 3-3-3-3-3 → ending diagonal — in wave 5 or C',
    igDiaQ: 'Wave 4 overlaps wave 1 → cannot be an impulse · a diagonal needs 5-3-5-3-5 (leading) or 3-3-3-3-3 (ending) inside',
    igDiaX: 'Wave 4 overlaps wave 1 and the inner code fits neither an impulse nor a diagonal — recount',
    igMeas: 'How it is measured', igK: { imp: 'impulse', zz: 'zigzag', fl: 'flat', tri: 'triangle', wxy: 'double three (W-X-Y)', wxyxz: 'triple three (W-X-Y-X-Z)', dia: 'diagonal' },
    ig: {
      i1: ['First wave of the trend', '5 waves inside (or a leading diagonal 5-3-5-3-5)'],
      i2: ['Retraces 50–61.8% of wave 1', 'Never below the start of wave 1'],
      i3: ['Target 1.618–2.618 × wave 1 (from the end of wave 2)', 'Never the shortest of 1-3-5 · usually breaks channel 0–2 // 1'],
      i4: ['Support 23.6–38.2% of wave 3', 'No overlap with wave 1 (except diagonals) · a break of 1–3 // 2 = wave 4 has begun'],
      i5: ['Target vs wave 1 (0.618 / 1.0 ×) or 0.618 × the 0→3 move', 'Usually ends beyond wave 3 · often reaches the top line of 2–4 // 3'],
      a1: ['First wave of the correction', 'Zigzag = 5 waves inside · flat = 3'],
      a2: ['Zigzag: 50–78.6% of A · flat: 90% or more', 'Zigzag: B never beyond the start of A'],
      a3: ['Target 0.618 / 1.0 / 1.618 × A (from the end of B)', 'Always 5 waves inside'],
      t: ['Each wave is often 0.618–0.786 × the one before', 'Contracting: never beyond the start of the wave before · every wave is a 3'],
      w: ['A three-wave correction inside', 'X retraces 38.2–78.6% · Y is often close to W']
    }
  });

  // ---------- 3.8.1: wave 4 in wave-1 territory → which diagonal the lengths point to
  // contracting: 1 > 3 > 5 and 2 > 4 · expanding: 1 < 3 < 5 and 2 < 4 (while wave 5 is not drawn yet: waves 1–4 only)
  function diaKind(p) {
    const A = k => Math.abs(p[k] - p[k - 1]);
    if (p.length < 5) return null;
    const five = p.length >= 6;
    if (A(3) < A(1) && A(4) < A(2) && (!five || A(5) < A(3))) return 'con';
    if (A(3) > A(1) && A(4) > A(2) && (!five || A(5) > A(3))) return 'exp';
    return null;
  }
  Object.assign(I18N.th, {
    ewDiaC: 'ไดอะกอนอลหดตัว (Contracting)', ewDiaE: 'ไดอะกอนอลขยาย (Expanding)',
    gDiaC: 'ไดอะกอนอลหดตัว: คลื่น 4 ทับเขตคลื่น 1 ได้ · 1 > 3 > 5 และ 2 > 4', gDiaE: 'ไดอะกอนอลขยาย: คลื่น 4 ทับเขตคลื่น 1 ได้ · 1 < 3 < 5 และ 2 < 4',
    gDiaHow: 'ถ้าจะเป็นไดอะกอนอล ความยาวต้องเรียงแบบหดตัว (1 > 3 > 5, 2 > 4) หรือขยาย (1 < 3 < 5, 2 < 4)'
  });
  Object.assign(I18N.en, {
    ewDiaC: 'Contracting diagonal', ewDiaE: 'Expanding diagonal',
    gDiaC: 'Contracting diagonal: wave 4 may overlap wave 1 · 1 > 3 > 5 and 2 > 4', gDiaE: 'Expanding diagonal: wave 4 may overlap wave 1 · 1 < 3 < 5 and 2 < 4',
    gDiaHow: 'For a diagonal the lengths must shrink (1 > 3 > 5, 2 > 4) or grow (1 < 3 < 5, 2 < 4)'
  });

  // ---------- inner code of a count from the sub-counts the user drew ----------
  function innerCode(d) {
    let nd = null;
    try { nd = stBuild().nodes.find(x => x.id === d.id); } catch (e) { nd = null; }
    const n = d.pts.length - 1, code = [];
    for (let k = 1; k <= n; k++) {
      const ch = nd && nd.kids && nd.kids[k] && nd.kids[k][0];
      code.push(ch ? (TOOLS[ch.d.type].ew === 'imp' ? '5' : '3') : '?');
    }
    return code;
  }
  // 3.8.4: the small drawing takes the shape of the pattern the points actually make (and faces the same way)
  const IG_SHAPE = {
    imp: [[0, 0], [1, 3], [2, 1.8], [3, 6], [4, 4.4], [5, 7.4]],
    ext1: [[0, 0], [1.6, 5.6], [2.2, 4.2], [3.1, 6.4], [3.7, 5.8], [4.5, 6.9]],
    ext5: [[0, 0], [0.8, 2], [1.3, 1.3], [2.2, 3.8], [2.7, 3], [4.6, 7.6]],
    diaC: [[0, 0], [1.4, 5], [2.1, 2.4], [3.2, 6.2], [3.8, 4.4], [4.6, 6.8]],
    diaE: [[0, 3], [0.8, 4.2], [1.4, 2.6], [2.6, 5.6], [3.4, 2.9], [5, 7.6]],
    zz: [[0, 6], [1.4, 1.8], [2.4, 4.2], [4, -0.6]],
    fr: [[0, 6], [1.4, 2.2], [2.8, 5.9], [4.2, 2]],
    fe: [[0, 6], [1.4, 2.4], [2.8, 7], [4.4, 0.6]],
    frun: [[0, 6], [1.4, 2.4], [2.8, 7], [4.2, 3.6]],
    tc: [[0, 6], [1, 1], [2, 5], [3, 2], [4, 4.2], [5, 2.8]],
    te: [[0, 3.4], [1, 2.6], [2, 4.4], [3, 1.6], [4, 5.4], [5, 0.4]],
    trun: [[0, 5], [1, 1.2], [2, 6.4], [3, 2.4], [4, 5], [5, 3.2]],
    wxy: [[0, 6], [1.3, 2.6], [2.3, 4.4], [3.8, 0.4]],
    wxyxz: [[0, 6], [1, 3], [1.8, 4.6], [2.9, 1.6], [3.7, 3], [5, -0.6]]
  };
  Object.assign(I18N.th, { igLook: 'กำลังดู', igSt: { imp: 'อิมพัลส์', ext1: 'อิมพัลส์ · คลื่น {a} ขยาย', ext3: 'อิมพัลส์ · คลื่น {c} ขยาย', ext5: 'อิมพัลส์ · คลื่น {e} ขยาย', diaC: 'ไดอะกอนอลหดตัว', diaE: 'ไดอะกอนอลขยาย', zz: 'ซิกแซก', fr: 'แฟลตปกติ (Regular)', fe: 'แฟลตขยาย (Expanded)', frun: 'แฟลตวิ่ง (Running)', fb: 'แฟลต · B เลยจุดเริ่ม A', tc: 'สามเหลี่ยมหดตัว', te: 'สามเหลี่ยมขยาย', trun: 'สามเหลี่ยมวิ่ง (Running)', wxy: 'ดับเบิลทรี W-X-Y', wxyxz: 'ทริปเปิลทรี W-X-Y-X-Z' } });
  Object.assign(I18N.en, { igLook: 'Looking at', igSt: { imp: 'impulse', ext1: 'impulse · wave {a} extended', ext3: 'impulse · wave {c} extended', ext5: 'impulse · wave {e} extended', diaC: 'contracting diagonal', diaE: 'expanding diagonal', zz: 'zigzag', fr: 'regular flat', fe: 'expanded flat', frun: 'running flat', fb: 'flat · B beyond the start of A', tc: 'contracting triangle', te: 'expanding triangle', trun: 'running triangle', wxy: 'double three W-X-Y', wxyxz: 'triple three W-X-Y-X-Z' } });
  // which pattern the points make: returns [template key, name key]
  function igPattern(kind, p) {
    const n = p.length, L = k => Math.abs(p[k] - p[k - 1]);
    if (kind === 'imp') {
      const up = p[1] >= p[0];
      if (n >= 5 && (up ? p[4] <= p[1] : p[4] >= p[1])) { const dk = diaKind(p); if (dk) return dk === 'con' ? ['diaC', 'diaC'] : ['diaE', 'diaE']; }
      if (n >= 4) {
        const l1 = L(1), l3 = L(3), l5 = n >= 6 ? L(5) : 0;
        if (l1 >= 1.618 * Math.max(l3, l5)) return ['ext1', 'ext1'];
        if (n >= 6 && l5 >= 1.618 * Math.max(l1, l3)) return ['ext5', 'ext5'];
        if (l3 >= 1.618 * Math.max(l1, l5)) return ['imp', 'ext3'];
      }
      return ['imp', 'imp'];
    }
    if (kind === 'abc') {
      if (n < 3) return ['zz', ''];
      const rB = L(2) / (L(1) || 1);
      if (rB < 0.9) return ['zz', 'zz'];
      if (rB <= 1.05) return ['fr', 'fr'];
      if (n < 4) return ['fe', 'fb'];
      const sA = p[1] >= p[0] ? 1 : -1;
      return sA * (p[3] - p[1]) > 0 ? ['fe', 'fe'] : ['frun', 'frun'];
    }
    if (kind === 'tri') {
      if (n < 3) return ['tc', ''];
      if (L(2) > L(1)) return n >= 4 && L(3) > L(2) ? ['te', 'te'] : ['trun', 'trun'];
      return ['tc', 'tc'];
    }
    return [kind === 'wxyxz' ? 'wxyxz' : 'wxy', kind === 'wxyxz' ? 'wxyxz' : 'wxy'];
  }
  function igSvg(d, kind, i, n, labs, up, col, tkey) {
    const sh = IG_SHAPE[tkey] || IG_SHAPE.imp, fullN = sh.length;
    const mx = Math.max(...sh.map(q => q[0])), ys = sh.map(q => q[1]), y0 = Math.min(...ys), y1 = Math.max(...ys);
    const W = 240, H = 104, px = 18, pt = 18, pb = 22;
    const flip = kind === 'imp' ? !up : up;
    const X = q => px + q[0] / mx * (W - px * 2);
    const Y = q => { const v = flip ? y1 + y0 - q[1] : q[1]; return H - pb - (v - y0) / (y1 - y0 || 1) * (H - pt - pb); };
    const f = v => v.toFixed(1);
    const uid = 'ig' + String(d.id).replace(/[^a-z0-9]/gi, '') + i;
    const pts = sh.map(q => [X(q), Y(q)]);
    const a = pts[i - 1], b = pts[i];
    let s = '<svg class="ig-svg" viewBox="0 0 ' + W + ' ' + H + '" aria-hidden="true"><defs>' +
      '<linearGradient id="' + uid + 'a" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + col + '" stop-opacity=".26"/><stop offset="1" stop-color="' + col + '" stop-opacity="0"/></linearGradient>' +
      (a && b ? '<linearGradient id="' + uid + 'g" gradientUnits="userSpaceOnUse" x1="' + f(a[0]) + '" y1="' + f(a[1]) + '" x2="' + f(b[0]) + '" y2="' + f(b[1]) + '"><stop offset="0" stop-color="' + col + '" stop-opacity=".35"/><stop offset="1" stop-color="#fff"/></linearGradient>' : '') +
      '<filter id="' + uid + 'f" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="2.6"/></filter></defs>';
    // faint guide lines
    for (let k = 1; k <= 3; k++) s += '<line class="gl" x1="' + px + '" x2="' + (W - px) + '" y1="' + f(pt + (H - pt - pb) * k / 4) + '" y2="' + f(pt + (H - pt - pb) * k / 4) + '"/>';
    // soft area under the whole shape
    s += '<path class="ar" fill="url(#' + uid + 'a)" d="M' + f(pts[0][0]) + ' ' + (H - 4) + ' L' + pts.map(q => f(q[0]) + ' ' + f(q[1])).join(' L') + ' L' + f(pts[fullN - 1][0]) + ' ' + (H - 4) + 'Z"/>';
    // the waves: drawn ones solid, the ones still to come dashed
    const done = Math.max(1, Math.min(n - 1, fullN - 1));
    s += '<polyline class="dn" points="' + pts.slice(0, done + 1).map(q => f(q[0]) + ',' + f(q[1])).join(' ') + '"/>';
    if (done < fullN - 1) s += '<polyline class="fu" points="' + pts.slice(done).map(q => f(q[0]) + ',' + f(q[1])).join(' ') + '"/>';
    if (a && b) {
      const ln = 'x1="' + f(a[0]) + '" y1="' + f(a[1]) + '" x2="' + f(b[0]) + '" y2="' + f(b[1]) + '"';
      s += '<line class="hb" ' + ln + ' stroke="' + col + '" filter="url(#' + uid + 'f)"/>' +
        '<line class="hc" ' + ln + ' stroke="url(#' + uid + 'g)"/>' +
        // a light travels along the picked wave, again and again
        '<circle r="5" fill="' + col + '" opacity=".5" filter="url(#' + uid + 'f)"><animateMotion dur="1.9s" repeatCount="indefinite" calcMode="spline" keyTimes="0;1" keySplines=".45 0 .2 1" path="M' + f(a[0]) + ' ' + f(a[1]) + ' L' + f(b[0]) + ' ' + f(b[1]) + '"/><animate attributeName="opacity" values="0;.6;.6;0" keyTimes="0;.12;.85;1" dur="1.9s" repeatCount="indefinite"/></circle>' +
        '<circle r="2.4" fill="#fff"><animateMotion dur="1.9s" repeatCount="indefinite" calcMode="spline" keyTimes="0;1" keySplines=".45 0 .2 1" path="M' + f(a[0]) + ' ' + f(a[1]) + ' L' + f(b[0]) + ' ' + f(b[1]) + '"/><animate attributeName="opacity" values="0;1;1;0" keyTimes="0;.12;.85;1" dur="1.9s" repeatCount="indefinite"/></circle>' +
        '<circle class="halo" cx="' + f(b[0]) + '" cy="' + f(b[1]) + '" r="4" stroke="' + col + '"/>';
    }
    for (let k = 0; k < fullN; k++) {
      const q = pts[k], lb = k ? labs[k - 1] : '';
      const prev = pts[k - 1], next = pts[k + 1];
      const peak = (prev ? q[1] <= prev[1] : true) && (next ? q[1] <= next[1] : true);
      const cls = k === i ? 'on' : k < n ? '' : 'fu';
      s += '<circle cx="' + f(q[0]) + '" cy="' + f(q[1]) + '" r="' + (k === i ? 3.4 : 2.2) + '" class="pt ' + cls + '"' + (k === i ? ' fill="' + col + '"' : '') + '/>';
      if (lb) s += '<text x="' + f(q[0]) + '" y="' + f(q[1] + (peak ? -7 : 14)) + '" class="' + cls + '"' + (k === i ? ' fill="' + col + '"' : '') + '>' + esc(lb) + '</text>';
    }
    return s + '</svg>';
  }
  function efInfoHTML(d, i) {
    const kind = TOOLS[d.type].ew;
    const S = SYM[ST.symbol];
    const p = d.pts.map(x => x.p), n = p.length;
    const labs = ewLabels(d.type, d.deg);
    const up = p[1] >= p[0], dir = up ? 1 : -1;
    const L = k => Math.abs(p[k] - p[k - 1]);
    const fp = v => fmtPx(S, v);
    const col = inkC(d.color || '#a78bfa');
    D.efInfo = { id: d.id, i, m: null };
    // ---- the small drawing (shape of the pattern the points make) ----
    const pat = igPattern(kind, p);
    const svgs = igSvg(d, kind, i, n, labs, up, col, pat[0]);
    const stName = pat[1] ? t('igSt')[pat[1]].replace('{a}', labs[0] || '').replace('{c}', labs[2] || '').replace('{e}', labs[4] || '') : '';
    // ---- facts for the picked wave ----
    const rows = [];
    const R = (cls, txt, v) => rows.push('<div class="ig-r ' + cls + '"><span>' + esc(txt) + '</span>' + (v ? '<b>' + esc(v) + '</b>' : '') + '</div>');
    const G = t('ig');
    let tip = null, m = null;
    if (kind === 'imp') {
      tip = G['i' + i];
      if (i === 2) { R('z', t('tSupZ', { w: labs[1] }), fp(p[1] - dir * 0.5 * L(1)) + ' – ' + fp(p[1] - dir * 0.618 * L(1))); R('x', t('tInv'), fp(p[0])); if (n > 2) R('n', t('igNow', { w: labs[1], v: (L(2) / L(1) * 100).toFixed(1) + '%' })); m = { id: d.id, ia: 0, ib: 1, base: { p: p[1], i: 1 }, rs: [0.5, 0.618], k: 'r' }; }
      else if (i === 3) { R('t', t('tTgt', { w: labs[2] }), fp(p[2] + dir * 1.618 * L(1)) + ' – ' + fp(p[2] + dir * 2.618 * L(1))); if (n > 3) R('n', t('igNow', { w: labs[2], v: (L(3) / L(1)).toFixed(2) + '× ' + labs[0] })); m = { id: d.id, ia: 0, ib: 1, base: { p: p[2], i: 2 }, rs: [1.618, 2.618], k: 'e' }; }
      else if (i === 4) { R('z', t(up ? 'tSupZ' : 'tResZ', { w: labs[3] }), fp(p[3] - dir * 0.236 * L(3)) + ' – ' + fp(p[3] - dir * 0.382 * L(3))); R('x', t('tInv'), fp(p[1])); if (n > 4) R('n', t('igNow', { w: labs[3], v: (L(4) / L(3) * 100).toFixed(1) + '%' })); m = { id: d.id, ia: 2, ib: 3, base: { p: p[3], i: 3 }, rs: [0.236, 0.382], k: 'r' }; }
      else if (i === 5) {
        const ext3 = L(3) >= 1.618 * L(1);
        R('t', t('tTgt', { w: labs[4] }), ext3 ? fp(p[4] + dir * 0.618 * L(1)) + ' – ' + fp(p[4] + dir * L(1)) : fp(p[4] + dir * L(1)));
        R('t', t('tAlt', { w: labs[4] }), fp(p[4] + dir * 0.618 * Math.abs(p[3] - p[0])));
        R('x', t('tMin5', { w: labs[4], c: labs[2] }), fp(p[3]));
        if (n > 5) R('n', t('igNow', { w: labs[4], v: (L(5) / L(1)).toFixed(2) + '× ' + labs[0] }));
        m = { id: d.id, ia: 0, ib: 1, base: { p: p[4], i: 4 }, rs: ext3 ? [0.618, 1] : [1], k: 'e' };
      } else R('n', t('igNow', { w: labs[0], v: fp(p[1]) }));
    } else if (kind === 'abc') {
      tip = G['a' + i];
      if (i === 2) { R('z', t('tZone', { w: labs[1] }), fp(p[1] - dir * 0.5 * L(1)) + ' – ' + fp(p[1] - dir * 0.786 * L(1))); R('x', t('tInv'), fp(p[0])); if (n > 2) R('n', t('igNow', { w: labs[1], v: (L(2) / L(1) * 100).toFixed(1) + '%' })); m = { id: d.id, ia: 0, ib: 1, base: { p: p[1], i: 1 }, rs: [0.5, 0.618, 0.786], k: 'r' }; }
      else if (i === 3) { R('t', t('tTgt', { w: labs[2] }), fp(p[2] + dir * 0.618 * L(1)) + ' · ' + fp(p[2] + dir * L(1)) + ' · ' + fp(p[2] + dir * 1.618 * L(1))); if (n > 3) R('n', t('igNow', { w: labs[2], v: (L(3) / L(1)).toFixed(2) + '× ' + labs[0] })); m = { id: d.id, ia: 0, ib: 1, base: { p: p[2], i: 2 }, rs: [0.618, 1, 1.618], k: 'e' }; }
    } else if (kind === 'tri') {
      tip = G.t;
      if (i >= 2) {
        const pd = p[i - 1] - p[i - 2];
        R('z', t('tZone', { w: labs[i - 1] }), fp(p[i - 1] - pd * 0.618) + ' – ' + fp(p[i - 1] - pd * 0.786));
        if (i >= 3) R('x', t('tInv'), fp(p[i - 2]));
        R('n', t('igNow', { w: labs[i - 1], v: (L(i) / L(i - 1) * 100).toFixed(1) + '%' }));
        m = { id: d.id, ia: i - 2, ib: i - 1, base: { p: p[i - 1], i: i - 1 }, rs: [0.618, 0.786], k: 'r' };
      }
    } else {
      tip = G.w;
      if (i % 2 === 0) {
        // X: a pull-back of the W (or Y) before it
        const pd = p[i - 1] - p[i - 2];
        R('z', t('tZone', { w: labs[i - 1] }), fp(p[i - 1] - pd * 0.382) + ' – ' + fp(p[i - 1] - pd * 0.786));
        if (n > i) R('n', t('igNow', { w: labs[i - 1], v: (L(i) / L(i - 1) * 100).toFixed(1) + '%' }));
        m = { id: d.id, ia: i - 2, ib: i - 1, base: { p: p[i - 1], i: i - 1 }, rs: [0.382, 0.618, 0.786], k: 'r' };
      } else if (i >= 3) {
        // Y (or Z): often about as long as W
        R('t', t('tTgt', { w: labs[i - 1] }), fp(p[i - 1] + dir * 0.618 * L(1)) + ' · ' + fp(p[i - 1] + dir * L(1)) + ' · ' + fp(p[i - 1] + dir * 1.618 * L(1)));
        if (n > i) R('n', t('igNow', { w: labs[i - 1], v: (L(i) / L(1)).toFixed(2) + '× ' + labs[0] }));
        m = { id: d.id, ia: 0, ib: 1, base: { p: p[i - 1], i: i - 1 }, rs: [0.618, 1, 1.618], k: 'e' };
      } else R('n', t('igNow', { w: labs[0], v: fp(p[1]) }));
    }
    D.efInfo.m = m;
    // ---- inner code, diagonal, extension ----
    const code = innerCode(d), cs = code.join('-');
    const K = t('igK');
    let codeRow = '';
    const want = kind === 'imp' ? ['5-3-5-3-5'] : kind === 'abc' ? ['5-3-5', '3-3-5'] : kind === 'tri' ? ['3-3-3-3-3'] : kind === 'wxy' ? ['3-3-3'] : ['3-3-3-3-3'];
    const known = code.filter(c => c !== '?').length;
    const overlap = kind === 'imp' && n >= 5 && (up ? p[4] <= p[1] : p[4] >= p[1]);
    if (overlap) {
      const okL = /^(5|\?)-(3|\?)-(5|\?)-(3|\?)/.test(cs) && code[0] === '5' && code[1] === '3' && code[2] === '5';
      const okE = code.slice(0, 3).every(c => c === '3');
      const dk = diaKind(p);
      codeRow = '<div class="ig-r ' + (dk ? 'e' : 'x') + '"><span>' + esc(dk ? t(dk === 'con' ? 'gDiaC' : 'gDiaE') : t('gDiaHow')) + '</span></div>' +
        '<div class="ig-r ' + (okL || okE ? 'w' : known ? 'x' : 'w') + '"><span>' + esc(okL ? t('igDiaL') : okE ? t('igDiaE') : known ? t('igDiaX') : t('igDiaQ')) + '</span></div>';
    }
    if (!known) codeRow += '<div class="ig-r n"><span>' + esc(t('igCode')) + ': ' + esc(cs) + ' · ' + esc(t('igCodeNo')) + '</span></div>';
    else {
      const full = want.map(w => w.split('-').slice(0, code.length).join('-'));
      const fit = full.findIndex(w => w.split('-').every((c, k) => code[k] === '?' || code[k] === c));
      const fitName = kind === 'abc' ? (fit === 0 ? K.zz : K.fl) : kind === 'imp' ? K.imp : K[kind] || K.wxy;
      if (fit >= 0 && !overlap) codeRow += '<div class="ig-r ok"><span>' + esc(t('igCode')) + ': <b>' + esc(cs) + '</b> · ' + esc(t('igCodeOk', { k: fitName })) + '</span></div>';
      else if (fit < 0) {
        const w0 = full[0].split('-');
        const k = code.findIndex((c, j) => c !== '?' && c !== w0[j]);
        codeRow += '<div class="ig-r x"><span>' + esc(t('igCode')) + ': <b>' + esc(cs) + '</b> · ' + esc(t('igCodeBad', { w: labs[k] || '', e: w0[k], g: code[k] })) + '</span></div>';
      } else codeRow += '<div class="ig-r n"><span>' + esc(t('igCode')) + ': <b>' + esc(cs) + '</b></span></div>';
    }
    let ext = '';
    if (kind === 'imp' && n >= 4) {
      const Ls = [L(1), L(3)].concat(n >= 6 ? [L(5)] : []), names = [labs[0], labs[2], labs[4]];
      const big = Ls.indexOf(Math.max(...Ls)), others = Ls.filter((v, k) => k !== big), ref = Math.max(...others);
      ext = '<div class="ig-r ' + (Ls[big] >= 1.618 * ref ? 'e' : 'n') + '"><span>' + esc(Ls[big] >= 1.618 * ref ? t('igExt', { w: names[big], x: (Ls[big] / Math.min(...others)).toFixed(2), r: names[Ls.indexOf(Math.min(...others))] }) : t('igNoExt')) + '</span></div>';
    }
    return '<div class="ig" style="--ic:' + col + '"><div class="ig-h"><span class="ig-lk">' + esc(t('igLook')) + '</span><span class="ig-wv">' + esc(labs[i - 1] || '') + '</span>' +
      (stName ? '<span class="ig-st">' + esc(stName) + '</span>' : '') +
      (m ? '<button type="button" data-ef="meas" class="' + (D.measOn ? 'on' : '') + '">' + svg('target') + esc(t('igMeas')) + '</button>' : '') + '</div>' + svgs +
      (tip ? '<div class="ig-tip"><span>' + esc(tip[0]) + '</span><small>' + esc(tip[1]) + '</small></div>' : '') +
      rows.join('') + codeRow + ext + '</div>';
  }

  // ---------- "how it is measured": the leg is drawn, copied to where the projection starts, then the ratios tick off ----------
  const Meas = {
    m: null, at: 0,
    start(m) { this.m = m; this.at = performance.now(); D.ver++; },
    draw(g) {
      const m = this.m;
      if (!m) return;
      const el = performance.now() - this.at;
      if (el > 7600) { this.m = null; return; }
      const d = findD(m.id);
      if (!d || !d.pts[m.ib]) { this.m = null; return; }
      requestAnimationFrame(() => { D.ver++; });
      const S = SYM[ST.symbol];
      const A = toXY(d.pts[m.ia], g), B = toXY(d.pts[m.ib], g);
      const bp = d.pts[m.base.i] || d.pts[d.pts.length - 1];
      const O = { x: toXY(bp, g).x, y: Yp(m.base.p) };
      if (![A.x, A.y, B.x, B.y, O.x, O.y].every(isFinite)) return;
      const col = '#fbbf24', fade = el > 6600 ? 1 - (el - 6600) / 1000 : 1;
      const e3 = k => 1 - Math.pow(1 - clamp(k, 0, 1), 3);
      ctx.save();
      ctx.globalAlpha = fade;
      ctx.setLineDash([]);
      ctx.lineCap = 'round';
      const arrow = (P, Q, w, c, dash) => {
        ctx.strokeStyle = c; ctx.lineWidth = w; ctx.setLineDash(dash || []);
        seg(P, Q); ctx.setLineDash([]);
        const an = Math.atan2(Q.y - P.y, Q.x - P.x);
        ctx.beginPath(); ctx.moveTo(Q.x, Q.y); ctx.lineTo(Q.x - 9 * Math.cos(an - 0.45), Q.y - 9 * Math.sin(an - 0.45)); ctx.lineTo(Q.x - 9 * Math.cos(an + 0.45), Q.y - 9 * Math.sin(an + 0.45)); ctx.closePath(); ctx.fillStyle = c; ctx.fill();
      };
      const lenTxt = fmtPx(S, Math.abs(d.pts[m.ib].p - d.pts[m.ia].p));
      // 1) the leg that is measured
      const k1 = e3(el / 900);
      ctx.shadowColor = col; ctx.shadowBlur = 14;
      arrow(A, { x: A.x + (B.x - A.x) * k1, y: A.y + (B.y - A.y) * k1 }, 3, col);
      ctx.shadowBlur = 0;
      const lbs = ewLabels(d.type, d.deg);
      tag(t('igLeg', { a: m.ia ? lbs[m.ia - 1] : '0', b: lbs[m.ib - 1], v: lenTxt }), (A.x + B.x) / 2 + 8, (A.y + B.y) / 2, col, 'left');
      if (m.k === 'e') {
        // 2) a copy slides to the start of the projection, 3) the ratios tick off along it
        const k2 = e3((el - 900) / 900);
        if (el > 900) {
          const dx = (O.x - A.x) * k2, dy = (O.y - A.y) * k2;
          arrow({ x: A.x + dx, y: A.y + dy }, { x: B.x + dx, y: B.y + dy }, 2, rgba(col, 0.55), [6, 5]);
        }
        if (el > 1800) {
          m.rs.forEach((r, j) => {
            const kj = e3((el - 1800 - j * 500) / 600);
            if (kj <= 0) return;
            const pr = m.base.p + (d.pts[m.ib].p - d.pts[m.ia].p) * r;
            const Q = { x: O.x + (B.x - A.x) * r * kj, y: O.y + (Yp(pr) - O.y) * kj };
            arrow(O, Q, 2.4, j === m.rs.length - 1 ? '#f472b6' : col);
            if (kj >= 1) tag(r + ' × = ' + fmtPx(S, pr), Q.x + 8, Q.y, j === m.rs.length - 1 ? '#f472b6' : col, 'left');
          });
        }
      } else {
        // retracement: levels drop back from the end of the leg
        m.rs.forEach((r, j) => {
          const kj = e3((el - 900 - j * 450) / 550);
          if (kj <= 0) return;
          const pr = d.pts[m.ib].p - (d.pts[m.ib].p - d.pts[m.ia].p) * r, y = Yp(pr);
          ctx.strokeStyle = col; ctx.lineWidth = 1.6; ctx.setLineDash([5, 4]);
          seg({ x: B.x, y }, { x: B.x + 140 * kj, y });
          ctx.setLineDash([]);
          if (kj >= 1) tag((r * 100).toFixed(1).replace('.0', '') + '% = ' + fmtPx(S, pr), B.x + 146, y, col, 'left');
        });
      }
      ctx.restore();
    }
  };
  Object.assign(I18N.th, { igLeg: 'วัดช่วง {a}→{b} = {v}' });
  Object.assign(I18N.en, { igLeg: 'measure {a}→{b} = {v}' });

  // ---------- trackpad: two fingers move the chart freely; pinch (ctrl + wheel) still zooms ----------
  function padPan(e, g, y) {
    if (e.ctrlKey || e.metaKey || e.deltaMode !== 0 || !chart || !mainS) return false;
    const pad = Math.abs(e.deltaX) > 0.5 || Math.abs(e.deltaY) % 1 !== 0 || Math.abs(e.deltaY) < 30;
    if (!pad) return false; // a mouse wheel keeps zooming as before
    e.preventDefault();
    e.stopPropagation();
    try {
      const ts = chart.timeScale(), vr = ts.getVisibleLogicalRange();
      if (vr && Math.abs(e.deltaX) > 0) { const sh = e.deltaX / Math.max(0.5, g.bs); ts.setVisibleLogicalRange({ from: vr.from + sh, to: vr.to + sh }); }
      if (Math.abs(e.deltaY) > 0 && y <= g.h) {
        const ps = mainS.priceScale(), r = ps.getVisibleRange();
        if (r && isFinite(r.from) && isFinite(r.to)) {
          const per = (r.to - r.from) / Math.max(80, g.h), sh = e.deltaY * per; // the chart follows the fingers (natural scrolling)
          ps.setVisibleRange({ from: r.from - sh, to: r.to - sh });
          if (ST.scale.auto) { ST.scale.auto = false; saveState(false); syncScaleBtns(); }
        }
      }
    } catch (err) { /* ignore */ }
    D.ver++;
    return true;
  }

  // the target pop-up gets the same "how it is measured" button when the target carries its measurement
  const _tpShow = TgtPop.show.bind(TgtPop);
  TgtPop.show = function (h, cx, cy) {
    _tpShow(h, cx, cy);
    if (h.it && h.it.m) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'tp-m';
      b.innerHTML = svg('target') + esc(t('igMeas'));
      b.addEventListener('click', () => { Meas.start(h.it.m); this.hide(); });
      this.el.appendChild(b);
    }
  };

  // ---------- 3.8.2: the focus card always starts right of the wave assistant card (measured, whatever its size) ----------
  function placeEwCard() {
    const el = document.getElementById('ewCard'), wrapEl = document.getElementById('chartWrap');
    if (!el || el.hidden || !wrapEl) return;
    const aw = document.getElementById('awCard');
    const W = wrapEl.getBoundingClientRect();
    if (aw && !aw.hidden && aw.offsetWidth && getComputedStyle(aw).display !== 'none') {
      const r = aw.getBoundingClientRect();
      const left = r.right - W.left + 12;
      if (left + el.offsetWidth <= W.width - 64) { el.style.left = left + 'px'; el.style.right = 'auto'; }
      else { el.style.left = 'auto'; el.style.right = '64px'; }
    } else { el.style.left = ''; el.style.right = ''; }
  }
  const _rec = renderEwCard;
  renderEwCard = function () { if (D.efHide && D.sel !== D.efHide) D.efHide = null; _rec(); placeEwCard(); };
  // 3.8.3: earlier versions switched focus mode off for good with the card's ✕ — switch it back on once
  // (runs after boot has loaded the saved state)
  window.addEventListener('load', () => setTimeout(() => {
    try { if (!localStorage.getItem('spz.chart.mig383')) { localStorage.setItem('spz.chart.mig383', '1'); if (ST.ewFocus === false) { ST.ewFocus = true; saveState(false); D.ver++; } } } catch (e) { /* ignore */ }
  }, 400));
  const _rac = renderAwCard;
  renderAwCard = function () { _rac(); placeEwCard(); };
  window.addEventListener('resize', () => setTimeout(placeEwCard, 60));
  setInterval(placeEwCard, 1500);

  /* ===================================================================
     9i. VERSION 3.9 — messages in the Dynamic Island, broken rules in red on the chart, the extended wave named on the
         chart, impulse channels you can pick, gold daily history back to 2000, copy / paste drawings between layouts
     =================================================================== */
  Object.assign(I18N.th, {
    chanPick: 'ช่องที่จะแสดง', chanAll: 'ทั้งหมด', chanNote: 'แต่ละช่องมีสีของตัวเอง · กดซ้ำเพื่อซ่อน/แสดงทีละช่อง',
    ewTriR: 'สามเหลี่ยมวิ่ง (Running)', ewTriE: 'สามเหลี่ยมขยาย (Expanding)', ewTriC: 'สามเหลี่ยมหดตัว (Contracting)', chanBtn: 'ช่องคลื่น (Channel)',
    rkDir: '{w} ไปทางเดียวกับ {v} — คลื่นต้องสลับทิศ', rkTri: '{w} เลยปลายคลื่น {v} — ผิดกฎสามเหลี่ยม', rkW2: '{w} เลยจุดเริ่มคลื่น {v} — ผิดกฎ', rkW3: '{w} สั้นที่สุด — ผิดกฎ',
    rkW4: '{w} ทับเขตคลื่น {v}',
    goldLong: 'ทองก่อน ก.ย. 2020: ราคาฟิวเจอร์ส (Yahoo GC=F) ปรับระดับให้ต่อกัน', goldLongN: 'โหลดทองย้อนหลังถึงปี {y} แล้ว',
    cpH: 'คัดลอก / วาง', cpAll: 'คัดลอกเส้นทั้งหมดของ {s}', cpSel: 'คัดลอกเส้นที่เลือก', cpPaste: 'วาง {n} เส้น (จาก {s} · {l})',
    cpDone: 'คัดลอกแล้ว {n} เส้น · เปิด layout หรือสินทรัพย์ที่ต้องการแล้วกด "วาง"', cpPasted: 'วางแล้ว {n} เส้น', cpNone: 'ยังไม่มีเส้นให้คัดลอก'
  });
  Object.assign(I18N.en, {
    chanPick: 'Channels to show', chanAll: 'All', chanNote: 'Each channel has its own colour · tap again to hide / show it',
    ewTriR: 'Running triangle', ewTriE: 'Expanding triangle', ewTriC: 'Contracting triangle', chanBtn: 'Wave channels',
    rkDir: '{w} goes the same way as {v} — waves must alternate', rkTri: '{w} went beyond the end of {v} — breaks the triangle rule', rkW2: '{w} passed the start of wave {v} — rule broken', rkW3: '{w} is the shortest — rule broken',
    rkW4: '{w} overlaps wave {v}',
    goldLong: 'Gold before Sep 2020: futures prices (Yahoo GC=F) lined up with the chart', goldLongN: 'Gold history loaded back to {y}',
    cpH: 'Copy / paste', cpAll: 'Copy all drawings of {s}', cpSel: 'Copy the selected drawing', cpPaste: 'Paste {n} drawings (from {s} · {l})',
    cpDone: 'Copied {n} drawings · open the layout or market you want, then "Paste"', cpPasted: 'Pasted {n} drawings', cpNone: 'Nothing to copy yet'
  });

  // ---------- loading notes go to the Dynamic Island instead of the strip at the bottom ----------
  // (the old strip stays only for the rare case the island is not built yet, e.g. the chart library failed to load)
  const _tsh = Toast.show.bind(Toast), _thd = Toast.hide.bind(Toast), _fl = Island.flash.bind(Island);
  Island.n = 0;
  Island.flash = function (icon, text, opts) { this.n++; return _fl(icon, text, opts); };
  Toast.show = function (text) {
    if (!Island.el) { this.old = true; return _tsh(text); }
    Island.flash('refresh', text, { ms: 9000 });
    this.n = Island.n;
  };
  Toast.hide = function () {
    if (this.old) { this.old = false; _thd(); }
    // close only our own note — not a newer message that replaced it
    if (this.n && this.n === Island.n && Island.mode === 'msg') {
      clearTimeout(Island.timer);
      if (Island.sticky) Island.showMsg(Island.sticky.icon, Island.sticky.text, Island.sticky.onTap); else Island.compact();
    }
    this.n = 0;
  };

  // ---------- two-finger pan on the chart: the screen can no longer slide off the candles (that was the black screen —
  // a fast swipe moved the view far past the oldest candle while older ones were still loading) ----------
  padPan = function (e, g, y) {
    if (e.ctrlKey || e.metaKey || e.deltaMode !== 0 || !chart || !mainS) return false;
    const pad = Math.abs(e.deltaX) > 0.5 || Math.abs(e.deltaY) % 1 !== 0 || Math.abs(e.deltaY) < 30;
    if (!pad) return false; // a mouse wheel keeps zooming as before
    e.preventDefault();
    e.stopPropagation();
    try {
      const ts = chart.timeScale(), vr = ts.getVisibleLogicalRange(), n = bars.length;
      if (vr && n && Math.abs(e.deltaX) > 0) {
        const span = vr.to - vr.from, sh = e.deltaX / Math.max(0.5, g.bs);
        // oldest side: a little empty room (more while older candles can still load); newest side: the last candle
        // stays in the left three quarters of the screen
        const lo = -span * (HIST.done[loadedKey] ? 0.12 : 0.3), hi = n - 1 - span * 0.25;
        let from = vr.from + sh;
        if (sh < 0) from = Math.max(from, Math.min(vr.from, lo));
        else from = Math.min(from, Math.max(vr.from, hi));
        if (from !== vr.from) ts.setVisibleLogicalRange({ from, to: from + span });
        if (from < Math.max(120, span * 1.2)) histMore();
      }
      if (Math.abs(e.deltaY) > 0 && y <= g.h) {
        const ps = mainS.priceScale(), r = ps.getVisibleRange(), v2 = ts.getVisibleLogicalRange();
        if (r && isFinite(r.from) && isFinite(r.to)) {
          // 3.9.2: log prices on a log scale; the range goes in the way the chart library expects it (psSet)
          const X = psX(), A = X.f(r.from), B = X.f(r.to);
          const w = B - A, per = w / Math.max(80, g.h), sh = e.deltaY * per; // the chart follows the fingers
          let c = (A + B) / 2 - sh;
          let blo = Infinity, bhi = -Infinity;
          if (v2 && n) {
            const a = clamp(Math.floor(v2.from), 0, n - 1), b = clamp(Math.ceil(v2.to), 0, n - 1);
            for (let i = a; i <= b; i++) { if (bars[i].low < blo) blo = bars[i].low; if (bars[i].high > bhi) bhi = bars[i].high; }
          }
          // up / down: part of the candles on screen always stays in view
          if (isFinite(blo) && bhi > blo) c = clamp(c, X.f(blo) - w * 0.42, X.f(bhi) + w * 0.42);
          psSet(ps, X.b(c - w / 2), X.b(c + w / 2));
          if (ST.scale.auto) { ST.scale.auto = false; saveState(false); syncScaleBtns(); }
        }
      }
    } catch (err) { /* ignore */ }
    D.ver++;
    return true;
  };

  // ---------- broken rules in red, right on the chart ----------
  function ewRuleMarks(d, P, g, sel) {
    const T = TOOLS[d.type];
    if (!T || !T.ew || P.length < 3) return;
    const p = d.pts.map(x => x.p), n = p.length, labs = ewLabels(d.type, d.deg);
    const L = k => Math.abs(p[k] - p[k - 1]), nm = k => (k ? labs[k - 1] : '0');
    const bad = [];
    for (let k = 2; k < n; k++) if (Math.sign(p[k] - p[k - 1]) === Math.sign(p[k - 1] - p[k - 2]) && p[k] !== p[k - 1]) bad.push([k, t('rkDir', { w: nm(k), v: nm(k - 1) })]);
    const kind = T.ew, up = p[1] >= p[0];
    if (kind === 'tri') for (let k = 3; k < n; k++) if (triBad(p, k)) bad.push([k, t('rkTri', { w: nm(k), v: nm(k - 2) })]);
    if (kind === 'imp') {
      if (n >= 3 && (up ? p[2] <= p[0] : p[2] >= p[0])) bad.push([2, t('rkW2', { w: nm(2), v: nm(1) })]);
      if (n >= 5 && (up ? p[4] <= p[1] : p[4] >= p[1]) && !diaKind(p)) bad.push([4, t('rkW4', { w: nm(4), v: nm(1) })]);
      if (n >= 6 && L(3) < L(1) && L(3) < L(5)) bad.push([3, t('rkW3', { w: nm(3) })]);
    }
    if (!bad.length) return;
    ctx.save();
    ctx.setLineDash([]);
    ctx.lineCap = 'round';
    const seen = {};
    bad.forEach(([k, txt]) => {
      const A = P[k - 1], B = P[k];
      if (!A || !B) return;
      ctx.strokeStyle = 'rgba(255,82,96,.85)';
      ctx.lineWidth = 3;
      ctx.shadowColor = 'rgba(255,82,96,.8)';
      ctx.shadowBlur = 10;
      seg(A, B);
      ctx.shadowBlur = 0;
      if (seen[k]) return;
      seen[k] = 1;
      // the full sentence while the count is picked, otherwise just "!"
      const below = p[k] < p[k - 1];
      tag(sel ? '! ' + txt : '!', B.x + (sel ? 10 : 6), B.y + (below ? 18 : -18), '#ff5260', 'left');
    });
    ctx.restore();
  }

  // ---------- the extended wave of an impulse, named next to its label ----------
  function extTag(d, P) {
    if (d.type !== 'ew5' || d.pts.length < 4) return;
    const p = d.pts.map(x => x.p), labs = ewLabels(d.type, d.deg), L = k => Math.abs(p[k] - p[k - 1]);
    const ks = [1, 3].concat(p.length >= 6 ? [5] : []), Ls = ks.map(L);
    const big = Ls.indexOf(Math.max(...Ls)), rest = Ls.filter((v, j) => j !== big);
    if (!rest.length || Ls[big] < 1.618 * Math.max(...rest)) return;
    const k = ks[big], B = P[k];
    if (!B) return;
    // same wording and numbers as the focus card (compared with the shortest of the other motive waves)
    const mn = Math.min(...rest), r = ks[Ls.indexOf(mn)];
    const up = p[k] >= p[k - 1], bx = D.lbox && D.lbox[d.id] && D.lbox[d.id][k - 1];
    const y0 = bx ? (up ? bx.y - 26 : bx.y + bx.h + 26) : B.y + (up ? -44 : 44);
    tag(t('igExt', { w: labs[k - 1], x: (Ls[big] / mn).toFixed(2), r: labs[r - 1] }), B.x, y0, PAPER ? '#5b46c8' : '#c4b5fd', 'center');
  }
  const _ewrm = ewRuleMarks;
  ewRuleMarks = function (d, P, g, sel) { _ewrm(d, P, g, sel); if (sel || d.chan) extTag(d, P); };

  // ---------- gold before Binance PAXG (Sep 2020): a long daily history kept with the TERMINAL data ----------
  const GLONG = { rows: null, busy: false };
  async function goldLong(key) {
    const S = SYM[ST.symbol], tf = TF[ST.tf];
    if (!S || S.src !== 'paxg' || ['1D', '1W', '1M'].indexOf(tf.id) < 0 || HIST['gl' + key]) return false;
    HIST['gl' + key] = true;
    try {
      if (!GLONG.rows) {
        const r = await fetchT(CFG.MKT_LITE.replace('market_lite.json', 'xau_hist_1d.json'), 15000);
        if (!r.ok) return false;
        const j = await r.json();
        GLONG.rows = Array.isArray(j.rows) ? j.rows : [];
      }
      if (key !== loadedKey || !bars.length) return false;
      const first = bars[0];
      // daily rows before the first candle; level them so the old close meets the first chart open
      const day = GLONG.rows.filter(r => r[0] < first.time);
      if (!day.length) return false;
      // same day in both → match closes; otherwise the last old close meets the first chart open
      const same = GLONG.rows.find(r => r[0] === first.time), prev = day[day.length - 1];
      // only when the old file really meets the chart (Binance gold starts Sep 2020; the file runs to Oct 2020)
      if (first.time - prev[0] > 35 * 86400) return false;
      const k = same && same[4] > 0 ? first.close / same[4] : prev[4] > 0 ? first.open / prev[4] : 1;
      let out = day.map(r => ({ time: r[0], open: r[1] * k, high: r[2] * k, low: r[3] * k, close: r[4] * k, volume: 0 }));
      if (tf.id !== '1D') {
        // weeks start on Monday, months on the 1st (UTC), like Binance
        const keyOf = tm => {
          const dt = new Date(tm * 1000);
          if (tf.id === '1M') return Date.UTC(dt.getUTCFullYear(), dt.getUTCMonth(), 1) / 1000;
          const wd = (dt.getUTCDay() + 6) % 7;
          return Date.UTC(dt.getUTCFullYear(), dt.getUTCMonth(), dt.getUTCDate() - wd) / 1000;
        };
        const agg = [];
        out.forEach(b => {
          const t0 = keyOf(b.time), a = agg[agg.length - 1];
          if (a && a.time === t0) { a.high = Math.max(a.high, b.high); a.low = Math.min(a.low, b.low); a.close = b.close; }
          else agg.push({ time: t0, open: b.open, high: b.high, low: b.low, close: b.close, volume: 0 });
        });
        out = agg.filter(b => b.time < first.time);
      }
      if (!out.length) return false;
      prependBars(out);
      HIST.done[key] = true;
      Island.flash('info', t('goldLongN', { y: new Date(out[0].time * 1000).getUTCFullYear() }) + ' · ' + t('goldLong'), { ms: 3600 });
      return true;
    } catch (e) { return false; }
  }

  // ---------- copy / paste drawings (between layouts, or onto another market) ----------
  const CLIP_KEY = 'spz.chart.clip';
  function clipGet() { try { const c = JSON.parse(localStorage.getItem(CLIP_KEY) || 'null'); return c && Array.isArray(c.items) ? c : null; } catch (e) { return null; } }
  function clipCopy(items) {
    if (!items.length) { Island.flash('warn', t('cpNone'), { ms: 1500 }); return; }
    const c = { sym: ST.symbol, lay: dsName(dsCur()), at: Date.now(), items: JSON.parse(JSON.stringify(items)) };
    try { localStorage.setItem(CLIP_KEY, JSON.stringify(c)); } catch (e) { /* too big — keep it in memory */ }
    CLIP_MEM = c;
    Island.flash('copy', t('cpDone', { n: items.length }), { ms: 2600 });
  }
  let CLIP_MEM = null;
  function clipPaste() {
    const c = clipGet() || CLIP_MEM;
    if (!c || !c.items.length) return;
    pushUndo();
    const list = dList();
    const stamp = Date.now().toString(36);
    c.items.forEach((x, j) => {
      const y = cleanDrawing(JSON.parse(JSON.stringify(x)));
      if (!y) return;
      y.id = 'p' + stamp + j;
      y.updated = Date.now();
      list.push(y);
    });
    changed();
    D.ver++;
    Island.flash('check', t('cpPasted', { n: c.items.length }), { ms: 1800 });
  }
  // the copy / paste rows live at the bottom of the layout menu
  const _dsr = DsMenu.render.bind(DsMenu);
  DsMenu.render = function () {
    _dsr();
    const c = clipGet() || CLIP_MEM, sel = D.sel && findD(D.sel);
    const box = document.createElement('div');
    box.className = 'dsm-cp';
    box.innerHTML = '<div class="dsm-n">' + esc(t('cpH')) + '</div>' +
      '<button type="button" data-cp="all">' + svg('copy') + esc(t('cpAll', { s: ST.symbol })) + '</button>' +
      (sel ? '<button type="button" data-cp="sel">' + svg('copy') + esc(t('cpSel')) + '</button>' : '') +
      (c && c.items.length ? '<button type="button" data-cp="paste" class="go">' + svg('plus') + esc(t('cpPaste', { n: c.items.length, s: c.sym, l: c.lay })) + '</button>' : '');
    this.el.appendChild(box);
  };
  document.addEventListener('click', e => {
    const b = e.target.closest('#dsMenu [data-cp]');
    if (!b) return;
    const v = b.dataset.cp;
    if (v === 'all') clipCopy(dList().slice());
    else if (v === 'sel') { const d = D.sel && findD(D.sel); if (d) clipCopy([d]); }
    else if (v === 'paste') { clipPaste(); DsMenu.close(); return; }
    DsMenu.render();
  });
  // test hook (like the other SPZ_CHART helpers)
  let tHook = 0;
  const tIv = setInterval(() => {
    if (window.SPZ_CHART) { SPZ_CHART.goldLong = () => goldLong(loadedKey); SPZ_CHART.clip = () => clipGet() || CLIP_MEM; clearInterval(tIv); }
    else if (++tHook > 150) clearInterval(tIv);
  }, 200);

  /* ===================================================================
     9j. VERSION 3.9.1 — scrolling (cards scroll, the chart never goes black, two fingers on the time axis zoom),
         triangle names (barrier) + points in time order, labels that never pile up, a dock that folds away to the
         bottom-right corner, the chart running up under the top bar, a calmer Dynamic Island
     =================================================================== */
  Object.assign(I18N.th, {
    ewTriB: 'สามเหลี่ยมแบริเออร์ (Barrier)', gTriBar: 'เส้น {l} แทบแบนราบ → สามเหลี่ยมแบริเออร์ (Barrier)',
    rkTime: '{w} อยู่ก่อน {v} — คลื่นต้องเรียงจากซ้ายไปขวาตามเวลา',
    dockMin: 'ย่อแถบเมนู · ให้กราฟเต็มจอ', dockShow: 'แสดงแถบเมนู'
  });
  Object.assign(I18N.en, {
    ewTriB: 'Barrier triangle', gTriBar: 'The {l} line is almost flat → barrier triangle',
    rkTime: '{w} comes before {v} — waves must run left to right in time',
    dockMin: 'Fold the dock · full chart', dockShow: 'Show the dock'
  });
  if (I18N.th.igSt) I18N.th.igSt.tb = 'สามเหลี่ยมแบริเออร์ (Barrier)';
  if (I18N.en.igSt) I18N.en.igSt.tb = 'barrier triangle';

  // ---------- triangles: one place decides the kind and the rule ----------
  // running = B goes beyond the start of A · expanding = every leg longer · barrier = B–D (or A–C) almost level
  function triKind(p) {
    const n = p.length, L = k => Math.abs(p[k] - p[k - 1]);
    const r = { k: 'con', flat: null, tol: 0 };
    if (n < 3) return r;
    r.tol = 0.08 * (L(1) || 1);
    if (L(2) > L(1)) { r.k = n >= 4 && L(3) > L(2) ? 'exp' : 'run'; return r; }
    if (n >= 5 && Math.abs(p[4] - p[2]) <= r.tol) { r.k = 'bar'; r.flat = 'bd'; }
    else if (n >= 4 && Math.abs(p[3] - p[1]) <= r.tol) { r.k = 'bar'; r.flat = 'ac'; }
    return r;
  }
  function triName(p) {
    const k = triKind(p).k;
    if (k === 'exp') return t('ewTriE');
    if (k === 'run') return t('ewTriR');
    if (k === 'bar') return t('ewTriB');
    return p.length >= 4 ? t('ewTriC') : t('ewTri');
  }
  // leg k (3 = C, 4 = D, 5 = E) went beyond the end of leg k − 2 (= the start of leg k − 1)
  function triBad(p, k) {
    const tk = triKind(p), L = j => Math.abs(p[j] - p[j - 1]);
    if (tk.k === 'exp' || k < 3 || k >= p.length) return false;
    // 3.9.5: strict — the moment a leg goes past the end of the leg two before it, it breaks the rule (a barrier's
    // "almost level" room used to let C / D run several percent past before anything was said)
    return L(k) > L(k - 1) * (1 + 1e-9);
  }
  IG_SHAPE.tb = [[0, 6], [1, 1], [2, 4.6], [3, 2], [4, 4.6], [5, 3]];
  const _igp = igPattern;
  igPattern = function (kind, p) {
    if (kind === 'tri' && p.length >= 4 && triKind(p).k === 'bar') return ['tb', 'tb'];
    return _igp(kind, p);
  };

  // ---------- rule marks: the triangle check above + points that go back in time ----------
  const _rm391 = ewRuleMarks;
  ewRuleMarks = function (d, P, g, sel) {
    _rm391(d, P, g, sel);
    const T = TOOLS[d.type];
    if (!T || !T.ew || P.length < 2) return;
    const labs = ewLabels(d.type, d.deg), nm = k => (k ? labs[k - 1] : '0');
    for (let k = 1; k < d.pts.length; k++) {
      if (!(d.pts[k].t < d.pts[k - 1].t)) continue;
      const A = P[k - 1], B = P[k];
      if (!A || !B) continue;
      ctx.save();
      ctx.setLineDash([]);
      ctx.strokeStyle = 'rgba(255,82,96,.9)';
      ctx.lineWidth = 3;
      ctx.shadowColor = 'rgba(255,82,96,.8)';
      ctx.shadowBlur = 10;
      seg(A, B);
      ctx.restore();
      tag(sel ? '! ' + t('rkTime', { w: nm(k), v: nm(k - 1) }) : '!', B.x + 8, B.y - 18, '#ff5260', 'left');
    }
  };
  const _ewa391 = ewAnalyze;
  ewAnalyze = function (d, upto) {
    const A = _ewa391(d, upto);
    try {
      if (A && A.rows && TOOLS[d.type] && TOOLS[d.type].ew) {
        const n = Math.min(upto || d.pts.length, d.pts.length), labs = ewLabels(d.type, d.deg);
        for (let k = n - 1; k >= 1; k--) if (d.pts[k].t < d.pts[k - 1].t) A.rows.unshift({ cls: 'bad', txt: t('rkTime', { w: labs[k - 1], v: k > 1 ? labs[k - 2] : '0' }) });
      }
    } catch (e) { /* ignore */ }
    return A;
  };

  // ---------- two fingers on the time axis: up / down zooms the time (TradingView), left / right moves it ----------
  const _pp391 = padPan;
  padPan = function (e, g, y) {
    if (e.ctrlKey || e.metaKey || e.deltaMode !== 0 || !chart || !mainS || !bars.length) return _pp391(e, g, y);
    let tsH = 28;
    try { tsH = chart.timeScale().height() || 28; } catch (err) { /* ignore */ }
    const onAxis = y >= cvH - tsH - 2;
    const pad = Math.abs(e.deltaX) > 0.5 || Math.abs(e.deltaY) % 1 !== 0 || Math.abs(e.deltaY) < 30;
    if (!onAxis || !pad || Math.abs(e.deltaY) < Math.abs(e.deltaX)) return _pp391(e, g, y);
    e.preventDefault();
    e.stopPropagation();
    try {
      const ts = chart.timeScale(), vr = ts.getVisibleLogicalRange(), n = bars.length;
      if (vr) {
        const span = vr.to - vr.from, k = Math.exp(clamp(e.deltaY, -60, 60) * 0.006);
        const ns = clamp(span * k, 12, Math.max(80, n * 1.4));
        const x = rel(e).x, la = vr.from + clamp(x / Math.max(1, g.w), 0, 1) * span;
        let from = la - (la - vr.from) * (ns / span);
        // never zoom the candles off the screen
        from = clamp(from, -ns * (HIST.done[loadedKey] ? 0.12 : 0.3), n - 1 - ns * 0.25);
        ts.setVisibleLogicalRange({ from, to: from + ns });
        if (from < Math.max(120, ns * 1.2)) histMore();
      }
    } catch (err) { /* ignore */ }
    D.ver++;
    return true;
  };

  // ---------- the chart never goes black: when the candles move out of the price window (a pan sideways with the
  // scale held, a stretch on the price axis …) the window quietly follows them — no reset, no message ----------
  ScaleGuard.check = function () {
    if (!chart || !bars.length || !mainS || ST.scale.auto) return;
    const now = performance.now();
    if (now - this.at < 30) return;
    this.at = now;
    let r = null, vr = null;
    try { r = mainS.priceScale().getVisibleRange(); vr = chart.timeScale().getVisibleLogicalRange(); } catch (e) { return; }
    if (!vr) return;
    if (!r || !isFinite(r.from) || !isFinite(r.to) || !(r.to > r.from)) { ST.scale.auto = true; applyScale(); syncScaleBtns(); saveState(false); return; }
    const n = bars.length;
    if (vr.to < 0 || vr.from > n - 1) return;
    const a = clamp(Math.floor(vr.from), 0, n - 1), b = clamp(Math.ceil(vr.to), 0, n - 1);
    let lo = Infinity, hi = -Infinity;
    for (let i = a; i <= b; i++) { if (bars[i].low < lo) lo = bars[i].low; if (bars[i].high > hi) hi = bars[i].high; }
    if (!isFinite(lo) || !(hi >= lo)) return;
    const X = psX(), A = X.f(r.from), B = X.f(r.to);
    const w = B - A, c = (A + B) / 2, c2 = clamp(c, X.f(lo) - w * 0.42, X.f(hi) + w * 0.42);
    if (Math.abs(c2 - c) > w * 0.001) {
      try { psSet(mainS.priceScale(), X.b(c2 - w / 2), X.b(c2 + w / 2)); } catch (e) { return; }
      D.ver++;
    }
  };

  // ---------- the chart runs up under the top bar (one chart on screen): the room the top bar and the tab row take
  // over the chart, so labels / the price scale keep clear of it ----------
  const CTT = { at: 0, v: 0 };
  function ctTop() {
    const now = performance.now();
    if (now - CTT.at < 300) return CTT.v;
    CTT.at = now;
    const w = document.getElementById('chartWrap'), tabs = document.getElementById('ctabs');
    if (!w || !tabs || !ST || ST.tab !== 'chart') { CTT.v = 0; return 0; }
    const v = Math.round(tabs.getBoundingClientRect().bottom - w.getBoundingClientRect().top);
    CTT.v = v > 4 ? v : 0;
    return CTT.v;
  }
  const _as391 = applyScale;
  applyScale = function () {
    _as391();
    try {
      CTT.at = 0;
      const top = ctTop(), h = (document.getElementById('chartWrap') || {}).clientHeight || 0;
      if (mainS && top && h > 200) mainS.priceScale().applyOptions({ scaleMargins: { top: clamp((top + 16) / h, 0.08, 0.3), bottom: ST.ind.vol.on ? 0.2 : 0.06 } });
    } catch (e) { /* ignore */ }
  };
  function layoutSync() {
    const app = document.getElementById('app'), lg = document.getElementById('layGrid');
    if (!app) return;
    app.classList.add('ctfull');
    app.classList.toggle('ctmulti', !!(lg && /\blay-(2h|2v|3|4)\b/.test(lg.className)));
    CTT.at = 0;
    const wrapEl = document.getElementById('chartWrap');
    if (wrapEl) wrapEl.style.setProperty('--ct-top', ctTop() + 'px');
  }

  // ---------- the dock folds away into one round button in the bottom-right corner ----------
  const DOCK_KEY = 'spz.chart.dockMin';
  function dockSet(on) {
    const app = document.getElementById('app');
    if (!app) return;
    app.classList.toggle('dockmin', on);
    try { localStorage.setItem(DOCK_KEY, on ? '1' : '0'); } catch (e) { /* private window */ }
    setTimeout(() => { layoutSync(); try { applyScale(); } catch (e) { /* ignore */ } D.ver++; }, 80);
  }
  function ui391() {
    const app = document.getElementById('app'), dock = document.getElementById('dock');
    if (!app || !dock || document.getElementById('dockMinB')) return;
    const b = document.createElement('button');
    b.type = 'button';
    b.id = 'dockMinB';
    b.className = 'dock-min-b';
    b.dataset.i18nAl = 'dockMin';
    b.setAttribute('aria-label', t('dockMin'));
    b.title = t('dockMin');
    b.innerHTML = svg('chev');
    dock.appendChild(b);
    const f = document.createElement('button');
    f.type = 'button';
    f.id = 'dockFab';
    f.className = 'dock-fab';
    f.dataset.i18nAl = 'dockShow';
    f.setAttribute('aria-label', t('dockShow'));
    f.title = t('dockShow');
    f.innerHTML = svg('grid');
    app.appendChild(f);
    b.addEventListener('click', () => dockSet(true));
    f.addEventListener('click', () => dockSet(false));
    let on = false;
    try { on = localStorage.getItem(DOCK_KEY) === '1'; } catch (e) { on = false; }
    app.classList.toggle('dockmin', on);
    layoutSync();
    const lg = document.getElementById('layGrid');
    if (lg && window.MutationObserver) new MutationObserver(() => { layoutSync(); try { applyScale(); } catch (e) { /* ignore */ } }).observe(lg, { attributes: true, attributeFilter: ['class'] });
    if (app && window.MutationObserver) new MutationObserver(() => setTimeout(() => { layoutSync(); try { applyScale(); } catch (e) { /* ignore */ } }, 60)).observe(app, { attributes: true, attributeFilter: ['data-tab'] });
    const wrapEl = document.getElementById('chartWrap');
    if (wrapEl && window.ResizeObserver) {
      let rt = 0;
      new ResizeObserver(() => { clearTimeout(rt); rt = setTimeout(() => { layoutSync(); try { applyScale(); } catch (e) { /* ignore */ } D.ver++; }, 120); }).observe(wrapEl);
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ui391);
  else ui391();

  // the labels keep out from under the cards — when a card appears, moves or changes size, draw once more so the
  // labels see where it is now
  function cardSig(id) {
    const el = document.getElementById(id);
    return el && !el.hidden && el.offsetParent ? el.offsetLeft + ':' + el.offsetTop + ':' + el.offsetWidth + ':' + el.offsetHeight : '';
  }
  const _rec391 = renderEwCard;
  renderEwCard = function () {
    const was = cardSig('ewCard');
    _rec391.apply(this, arguments);
    if (cardSig('ewCard') !== was) D.ver++;
  };
  const _rac391 = renderAwCard;
  renderAwCard = function () {
    const was = cardSig('awCard');
    _rac391.apply(this, arguments);
    if (cardSig('awCard') !== was) D.ver++;
  };

  /* ===================================================================
     9k. VERSION 3.9.2 — log scale that never goes black (and never switches "A" on by itself), the dock floats over
         a full-height chart and folds into a corner button with an animation, the wave assistant can count a part of
         the chart you pick, thin scrollbars, a clean island edge, new background art (aurora retired)
     =================================================================== */
  Object.assign(I18N.th, {
    dockHint: 'แถบเมนูย่ออยู่ตรงนี้ · กดเพื่อเปิดกลับ', dockMinL: 'ย่อแถบเมนู', dockShowL: 'แสดงแถบเมนู',
    awrH: 'ช่วงที่ให้ระบบนับ', awrAuto: 'อัตโนมัติ · คลื่นล่าสุด', awrSel: '{a} → {b} · {n} แท่ง', awrNow: 'แท่งล่าสุด',
    awrPickBtn: 'เลือกช่วงเอง', awrPicking: 'ยกเลิกการเลือก', awrClear: 'กลับเป็นอัตโนมัติ',
    awrPick1: 'แตะจุดเริ่มของช่วงบนกราฟ', awrPick2: 'แตะจุดจบ · หรือแตะตรงนี้ = ถึงแท่งล่าสุด', awrSet: 'ระบบนับเฉพาะช่วงที่เลือกแล้ว',
    awrShort: 'ช่วงสั้นเกินไป · เลือกให้ยาวกว่า 12 แท่ง', awrBand: 'ช่วงที่ระบบนับ',
    bgNebula: 'เนบิวลา', bgDusk: 'ไล่สีนุ่ม'
  });
  Object.assign(I18N.en, {
    dockHint: 'The dock is folded here · tap to bring it back', dockMinL: 'Fold the dock', dockShowL: 'Show the dock',
    awrH: 'Part the system counts', awrAuto: 'Automatic · latest waves', awrSel: '{a} → {b} · {n} bars', awrNow: 'latest bar',
    awrPickBtn: 'Pick a part', awrPicking: 'Cancel picking', awrClear: 'Back to automatic',
    awrPick1: 'Tap where the part starts', awrPick2: 'Tap where it ends · or tap here = up to the latest bar', awrSet: 'The system now counts only the part you picked',
    awrShort: 'Too short · pick more than 12 bars', awrBand: 'Part the system counts',
    bgNebula: 'Nebula', bgDusk: 'Soft glow'
  });

  // ---------- price scale ranges on a log scale ----------
  // The chart library's priceScale().getVisibleRange() gives prices, but setVisibleRange() takes the scale's own
  // inner numbers — on a log scale those are log10(price + 10^-L) + L. Passing prices there made a range of
  // 10^3000 (the black screen), and switching the log scale off then turned "A" (auto scale) on by itself.
  const PS_LIN = { log: false, f: v => v, b: v => v };
  const PS_LOG = { log: true, f: v => Math.log(Math.max(v, 1e-9)), b: v => Math.exp(v) };
  function psX() { return ST.scale.mode === 1 ? PS_LOG : PS_LIN; }
  const PSL = { L: 4 };
  function psSet(ps, from, to) {
    if (!(to > from) || !isFinite(from) || !isFinite(to)) return false;
    if (ST.scale.mode !== 1) { ps.setVisibleRange({ from, to }); return true; }
    if (!(from > 0)) from = to * 1e-3;
    const tol = (to - from) * 0.02 + 1e-9;
    const tryL = L => {
      const k = Math.pow(10, -L);
      ps.setVisibleRange({ from: Math.log10(from + k) + L, to: Math.log10(to + k) + L });
      const r = ps.getVisibleRange();
      return !!(r && isFinite(r.from) && isFinite(r.to) && Math.abs(r.from - from) <= tol && Math.abs(r.to - to) <= tol);
    };
    if (tryL(PSL.L)) return true;
    for (let L = 4; L <= 16; L++) if (L !== PSL.L && tryL(L)) { PSL.L = L; return true; }
    ps.setVisibleRange({ from: Math.log10(from + 1e-4) + 4, to: Math.log10(to + 1e-4) + 4 });
    return false;
  }

  // ---------- the dock floats over the chart; folding it flies it into the corner button (and back) ----------
  function dockMorph(from, to, done) {
    if (BgFx.reduced() || !from || !to || !from.width || !to.width || !document.body.animate) { done(); return; }
    const gh = document.createElement('div');
    gh.className = 'dock-ghost';
    document.body.appendChild(gh);
    const box = r => ({ left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px', borderRadius: Math.min(r.height / 2, 26) + 'px' });
    const a = gh.animate([Object.assign(box(from), { opacity: 1 }), Object.assign(box(to), { opacity: 0.95 })],
      { duration: 460, easing: 'cubic-bezier(.32,.9,.24,1)', fill: 'forwards' });
    a.onfinish = () => { gh.remove(); done(); };
    a.oncancel = a.onfinish;
  }
  function dockHint() {
    let h = document.getElementById('dockHint');
    if (!h) {
      h = document.createElement('div');
      h.id = 'dockHint';
      h.className = 'dock-hint';
      document.getElementById('app').appendChild(h);
    }
    h.textContent = t('dockHint');
    h.classList.remove('show');
    void h.offsetWidth;
    h.classList.add('show');
    clearTimeout(dockHint.tm);
    dockHint.tm = setTimeout(() => h.classList.remove('show'), 2600);
  }
  function dockLabels() {
    const b = document.getElementById('dockMinB'), f = document.getElementById('dockFab');
    if (b) { b.removeAttribute('title'); delete b.dataset.i18nAl; b.setAttribute('aria-label', t('dockMinL')); b.dataset.label = t('dockMinL'); }
    if (f) { f.removeAttribute('title'); delete f.dataset.i18nAl; f.setAttribute('aria-label', t('dockShowL')); f.dataset.label = t('dockShowL'); }
  }
  dockSet = function (on) {
    const app = document.getElementById('app'), dock = document.getElementById('dock'), fab = document.getElementById('dockFab');
    if (!app || !dock || !fab) return;
    dockLabels();
    if (on === app.classList.contains('dockmin')) return;
    try { localStorage.setItem(DOCK_KEY, on ? '1' : '0'); } catch (e) { /* private window */ }
    const after = () => { layoutSync(); try { applyScale(); } catch (e) { /* ignore */ } D.ver++; };
    if (on) {
      const r0 = dock.getBoundingClientRect();
      app.classList.add('dockmin');
      fab.style.visibility = 'hidden';
      const r1 = fab.getBoundingClientRect();
      dockMorph(r0, r1, () => { fab.style.visibility = ''; fab.classList.remove('pop'); void fab.offsetWidth; fab.classList.add('pop'); dockHint(); });
    } else {
      const r0 = fab.getBoundingClientRect();
      const hint = document.getElementById('dockHint');
      if (hint) hint.classList.remove('show');
      app.classList.remove('dockmin');
      dock.style.visibility = 'hidden';
      const r1 = dock.getBoundingClientRect();
      dockMorph(r0, r1, () => { dock.style.visibility = ''; dock.classList.remove('dock-in'); void dock.offsetWidth; dock.classList.add('dock-in'); setTimeout(() => dock.classList.remove('dock-in'), 600); });
    }
    setTimeout(after, 80);
  };

  // ---------- the wave assistant counts the part of the chart you pick ----------
  const AWR_KEY = 'spz.chart.awRange';
  let AWR = {};
  try { AWR = JSON.parse(localStorage.getItem(AWR_KEY) || '{}') || {}; } catch (e) { AWR = {}; }
  const AWP = { on: false, t0: null, hx: null };
  const awRngKey = () => ST.symbol + '|' + ST.tf;
  function awIdx(tm) {
    const n = times.length;
    if (!n) return 0;
    let lo = 0, hi = n - 1;
    while (lo < hi) { const m = (lo + hi + 1) >> 1; if (times[m] <= tm) lo = m; else hi = m - 1; }
    return lo;
  }
  function awRng() {
    const r = AWR[awRngKey()];
    if (!r || !bars.length) return null;
    const i0 = awIdx(r.t0), i1 = r.t1 === 'now' ? bars.length - 1 : awIdx(r.t1);
    if (i1 - i0 < 12) return null;
    return { i0, i1, t0: r.t0, t1: r.t1 };
  }
  function awRngSave(v) {
    if (v) AWR[awRngKey()] = v; else delete AWR[awRngKey()];
    try { localStorage.setItem(AWR_KEY, JSON.stringify(AWR)); } catch (e) { /* private window */ }
  }
  const _awRun392 = AW.run;
  AW.run = function () {
    const R = ST.aw.on && bars.length ? awRng() : null;
    if (!R) return _awRun392.call(this);
    this.key = loadedKey + '|' + bars.length + '|' + bars[0].time;
    this.lastRun = Date.now();
    const full = bars, out = {};
    try {
      // the engine reads up to the last bar it is given: hand it the bars up to the end of the part
      bars = full.slice(0, R.i1 + 1);
      [['big', 1500, 34], ['small', 320, 8]].forEach(([k, win, mult]) => { out[k] = awAnalyse(Math.max(R.i0, bars.length - win), mult); });
    } finally { bars = full; }
    this.res = out;
    ['big', 'small'].forEach(k => { if (!out[k].list[this.pick[k]]) this.pick[k] = 0; });
    this.card();
    D.ver++;
  };
  function awDay(tm) { return fmtDate(tm, TF[ST.tf] && TF[ST.tf].s < 86400); }
  function awRangeHTML() {
    if (!ST.aw.sys && !AWP.on) return '';
    const R = awRng();
    const txt = R ? t('awrSel', { a: awDay(R.t0), b: R.t1 === 'now' ? t('awrNow') : awDay(R.t1), n: R.i1 - R.i0 + 1 }) : t('awrAuto');
    return '<div class="awc-rng' + (R ? ' set' : '') + (AWP.on ? ' picking' : '') + '"><div class="awr-t">' + svg('ruler') + '<span><b>' + esc(t('awrH')) + '</b><small>' + esc(txt) + '</small></span></div>' +
      '<div class="awr-b"><button type="button" data-aw="rng:pick" class="' + (AWP.on ? 'on' : '') + '">' + svg(AWP.on ? 'close' : 'target') + esc(t(AWP.on ? 'awrPicking' : 'awrPickBtn')) + '</button>' +
      (R && !AWP.on ? '<button type="button" data-aw="rng:clear">' + svg('refresh') + esc(t('awrClear')) + '</button>' : '') + '</div></div>';
  }
  function awPickEnd(t1) {
    if (AWP.t0 == null) return;
    let a = AWP.t0, b = t1 === 'now' ? bars[bars.length - 1].time : t1;
    if (b < a) { const c = a; a = b; b = c; }
    AWP.on = false;
    AWP.t0 = null;
    Island.sticky = null;
    if (awIdx(b) - awIdx(a) < 12) { Island.flash('warn', t('awrShort'), { ms: 2200 }); renderAwCard(); D.ver++; return; }
    awRngSave({ t0: a, t1: (t1 === 'now' || b >= bars[bars.length - 1].time) ? 'now' : b });
    if (!ST.aw.sys) { ST.aw.sys = true; saveState(false); }
    AW.run();
    Island.flash('check', t('awrSet'), { ms: 2000 });
    renderAwCard();
    D.ver++;
  }
  function awPickCancel() {
    AWP.on = false;
    AWP.t0 = null;
    Island.sticky = null;
    Island.compact();
    renderAwCard();
    D.ver++;
  }
  function awRangeAct(k) {
    if (k === 'pick') {
      if (AWP.on) { awPickCancel(); return; }
      AWP.on = true;
      AWP.t0 = null;
      if (!ST.aw.sys) { ST.aw.sys = true; saveState(false); }
      Island.flash('target', t('awrPick1'), { sticky: true, onTap: awPickCancel });
    } else if (k === 'clear') {
      awRngSave(null);
      AW.run();
    }
  }
  // picking: the two taps go to the picker, not to the chart / drawings
  function awPickXY(e) {
    const w = document.getElementById('chartWrap');
    if (!w || !e.target || !e.target.closest || !w.contains(e.target) || onOverlayUI(e)) return null;
    const p = e.touches ? e.touches[0] : e;
    const r = w.getBoundingClientRect(), g = G();
    if (!p || !g) return null;
    const x = p.clientX - r.left, y = p.clientY - r.top;
    if (x < 0 || x > g.w || y < 0 || y > g.h) return null;
    return { x, i: clamp(Math.round((x - g.x0) / g.bs), 0, bars.length - 1) };
  }
  ['pointerdown', 'mousedown', 'touchstart'].forEach(ev => document.addEventListener(ev, e => {
    if (!AWP.on || !bars.length) return;
    const q = awPickXY(e);
    if (!q) return;
    e.stopPropagation();
    if (e.cancelable) e.preventDefault();
    if (ev !== 'pointerdown') return;
    const tm = bars[q.i].time;
    if (AWP.t0 == null) {
      AWP.t0 = tm;
      Island.flash('target', t('awrPick2'), { sticky: true, onTap: () => awPickEnd('now') });
      D.ver++;
    } else awPickEnd(tm);
  }, { capture: true, passive: false }));
  document.addEventListener('pointermove', e => {
    if (!AWP.on) return;
    const q = awPickXY(e);
    AWP.hx = q ? q.i : null;
    D.ver++;
  }, true);
  // the picked part on the chart: a soft band with its name; while picking, a guide line under the finger
  function awBand(g, i0, i1, live) {
    const x0 = g.x0 + i0 * g.bs, x1 = g.x0 + i1 * g.bs;
    if (x1 < -20 || x0 > g.w + 20) return;
    const a = Math.min(x0, x1), b = Math.max(x0, x1), soft = Math.min(28, (b - a) / 3);
    ctx.save();
    ctx.setLineDash([]);
    const gr = ctx.createLinearGradient(a, 0, b, 0), c = PAPER ? '11,111,168' : '125,211,252', al = live ? 0.1 : 0.06;
    gr.addColorStop(0, 'rgba(' + c + ',0)');
    gr.addColorStop(Math.min(0.45, soft / Math.max(1, b - a)), 'rgba(' + c + ',' + al + ')');
    gr.addColorStop(Math.max(0.55, 1 - soft / Math.max(1, b - a)), 'rgba(' + c + ',' + al + ')');
    gr.addColorStop(1, 'rgba(' + c + ',0)');
    ctx.fillStyle = gr;
    ctx.fillRect(a, 0, b - a, g.h);
    ctx.strokeStyle = 'rgba(' + c + ',.55)';
    ctx.lineWidth = 1;
    ctx.setLineDash([3, 4]);
    seg({ x: a, y: 0 }, { x: a, y: g.h });
    seg({ x: b, y: 0 }, { x: b, y: g.h });
    ctx.setLineDash([]);
    tag(t('awrBand'), a + 6, ctTop() + 22, PAPER ? '#0b6fa8' : '#7dd3fc', 'left');
    ctx.restore();
  }
  const _daw392 = drawAutoWave;
  drawAutoWave = function (g) {
    _daw392(g);
    if (!ST.aw.on) return;
    if (AWP.on) {
      if (AWP.t0 != null && AWP.hx != null) awBand(g, awIdx(AWP.t0), AWP.hx, true);
      else if (AWP.hx != null) {
        const x = g.x0 + AWP.hx * g.bs;
        ctx.save();
        ctx.strokeStyle = PAPER ? 'rgba(11,111,168,.7)' : 'rgba(125,211,252,.75)';
        ctx.lineWidth = 1;
        ctx.setLineDash([4, 4]);
        seg({ x, y: 0 }, { x, y: g.h });
        ctx.restore();
      }
      return;
    }
    const R = awRng();
    if (R) awBand(g, R.i0, R.i1, false);
  };
  // a new market / timeframe has its own picked part
  let awLastKey = '';
  setInterval(() => {
    if (!ST || !ST.aw || !ST.aw.on) return;
    const k = awRngKey();
    if (k !== awLastKey) { awLastKey = k; if (AWP.on) awPickCancel(); }
  }, 800);

  // ---------- background art: aurora retired, two calmer ones ----------
  (() => {
    const i = BG_ART.findIndex(b => b.k === 'aurora');
    if (i >= 0) BG_ART[i].hide = true;
    BG_ART.push({ k: 'nebula', w: 'bgNebula' }, { k: 'dusk', w: 'bgDusk' });
  })();
  const _bgStart392 = BgFx.start.bind(BgFx);
  BgFx.start = function () {
    if (ST.bgArt === 'aurora') { ST.bgArt = 'nebula'; saveState(false); }
    _bgStart392();
    if (this.kind === 'dusk') this.stars = [];
    if (this.kind === 'nebula') this.stars = this.stars.filter((s, j) => j % 2 === 0);
  };
  const _bgDraw392 = BgFx.draw;
  BgFx.draw = function (now) {
    if (this.kind !== 'nebula' && this.kind !== 'dusk') return _bgDraw392.call(this, now);
    const c = this.ctx, tm = now / 1000, W = this.w, H = this.h, still = this.reduced();
    c.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    c.clearRect(0, 0, W, H);
    const blob = (x, y, r, col, a) => {
      const g1 = c.createRadialGradient(x, y, 0, x, y, r);
      g1.addColorStop(0, 'rgba(' + col + ',' + a + ')');
      g1.addColorStop(0.45, 'rgba(' + col + ',' + (a * 0.45).toFixed(3) + ')');
      g1.addColorStop(1, 'rgba(' + col + ',0)');
      c.fillStyle = g1;
      c.fillRect(0, 0, W, H);
    };
    const s = still ? 0 : tm;
    if (this.kind === 'nebula') {
      // slow drifting clouds of deep blue, violet and teal (periods of a minute or more)
      blob(W * (0.68 + 0.06 * Math.sin(s / 47)), H * (0.32 + 0.05 * Math.cos(s / 61)), Math.max(W, H) * 0.55, '76,60,190', 0.13);
      blob(W * (0.24 + 0.05 * Math.cos(s / 53)), H * (0.7 + 0.05 * Math.sin(s / 71)), Math.max(W, H) * 0.5, '20,110,160', 0.11);
      blob(W * (0.5 + 0.08 * Math.sin(s / 89)), H * (0.5 + 0.06 * Math.sin(s / 43)), Math.max(W, H) * 0.35, '170,60,170', 0.055);
    } else {
      // one soft glow rising from the bottom and a faint cool light from the top right
      blob(W * 0.5, H * 1.08, Math.max(W, H) * 0.75, '47,90,220', 0.18 + (still ? 0 : 0.02 * Math.sin(s / 9)));
      blob(W * 0.92, H * -0.1, Math.max(W, H) * 0.5, '40,170,200', 0.08);
    }
    for (const st of this.stars) {
      const a = still ? st.a : st.a * (0.55 + 0.45 * Math.sin(tm * st.sp + st.ph));
      c.fillStyle = 'rgba(' + st.c + ',' + (a * 0.8).toFixed(3) + ')';
      c.beginPath();
      c.arc(st.x, st.y, st.r, 0, 6.2832);
      c.fill();
    }
  };
  setTimeout(() => { try { dockLabels(); if (ST.bgArt === 'aurora') BgFx.start(); } catch (e) { /* ignore */ } }, 600);

  // switching the log scale on / off with the scale held: the chart library keeps the old inner numbers (a price
  // range read as log numbers = black screen), so the range is carried over by hand
  const _sa392 = scaleAct;
  scaleAct = function (k) {
    let keep = null;
    if ((k === 'log' || k === 'pct') && !ST.scale.auto && mainS) { try { keep = mainS.priceScale().getVisibleRange(); } catch (e) { keep = null; } }
    _sa392(k);
    if (keep && !ST.scale.auto && isFinite(keep.from) && isFinite(keep.to) && keep.to > keep.from && ST.scale.mode !== 2) {
      try { psSet(mainS.priceScale(), Math.max(keep.from, ST.scale.mode === 1 ? keep.to * 1e-3 : -Infinity), keep.to); } catch (e) { /* ignore */ }
      syncScaleBtns();
      D.ver++;
    }
  };

  /* ===================================================================
     9l. VERSION 3.9.3 — a spoken / sound warning when a wave count breaks a rule (Thai and English, the computer's own
         voice or your own MP3 files), a red pulse in the Dynamic Island; the log scale switch in Settings keeps the view
     =================================================================== */
  Object.assign(I18N.th, {
    rvH: 'เสียงเตือนเมื่อคลื่นผิดกฎ', rvOn: 'เปิดเสียงเตือน', rvSrc: 'เสียงที่ใช้', rvTts: 'เสียงอ่านของเครื่อง', rvMp3: 'ไฟล์เสียงของฉัน (MP3)',
    rvLang: 'ภาษาของเสียง', rvLangAuto: 'ตามภาษาแอป', rvLangBoth: 'ไทย + English', rvVol: 'ความดัง', rvVol1: 'เบา', rvVol2: 'กลาง', rvVol3: 'ดัง',
    rvFileTh: 'ไฟล์ภาษาไทย', rvFileEn: 'ไฟล์ภาษาอังกฤษ', rvNoFile: 'ยังไม่มีไฟล์', rvPick: 'เลือกไฟล์', rvDel: 'ลบ',
    rvTestTh: 'ทดลองฟัง ไทย', rvTestEn: 'Test English',
    rvNote: 'ดังเมื่อวาดเสร็จหรือลากจุดแล้วเกิดการผิดกฎใหม่ (ไม่ดังซ้ำกับของเดิม) · ไฟล์ MP3 เก็บไว้ในเครื่องนี้เท่านั้น · ถ้ายังไม่ใส่ไฟล์ จะใช้เสียงอ่านของเครื่องแทน',
    rvSaved: 'บันทึกไฟล์เสียงแล้ว', rvBig: 'ไฟล์ใหญ่เกินไป (เกิน 3 MB)', rvAlert: 'ผิดกฎ · {w}',
    rvSay: 'ระวัง โครงสร้างคลื่นผิดกฎ', rvSayDir: 'คลื่น {w} ไปทางเดียวกับคลื่น {v}', rvSayTri: 'คลื่น {w} เลยปลายคลื่น {v} ผิดกฎสามเหลี่ยม',
    rvSayW2: 'คลื่น {w} เลยจุดเริ่มคลื่น {v}', rvSayW3: 'คลื่น {w} สั้นที่สุด', rvSayW4: 'คลื่น {w} ทับเขตคลื่น {v}', rvSayTime: 'คลื่น {w} อยู่ก่อนคลื่น {v} ตามเวลา'
  });
  Object.assign(I18N.en, {
    rvH: 'Sound when a count breaks a rule', rvOn: 'Warning sound on', rvSrc: 'Voice', rvTts: "The computer's voice", rvMp3: 'My own sound files (MP3)',
    rvLang: 'Language of the voice', rvLangAuto: 'Same as the app', rvLangBoth: 'Thai + English', rvVol: 'Volume', rvVol1: 'Soft', rvVol2: 'Medium', rvVol3: 'Loud',
    rvFileTh: 'Thai file', rvFileEn: 'English file', rvNoFile: 'no file yet', rvPick: 'Choose file', rvDel: 'Remove',
    rvTestTh: 'ทดลองฟัง ไทย', rvTestEn: 'Test English',
    rvNote: 'Plays when you finish a drawing or move a point and a new rule breaks (not again for the same one) · MP3 files stay on this device only · without a file the computer reads it out instead',
    rvSaved: 'Sound file saved', rvBig: 'File too large (over 3 MB)', rvAlert: 'Rule broken · {w}',
    rvSay: 'Warning. The wave structure breaks a rule.', rvSayDir: 'Wave {w} goes the same way as wave {v}.', rvSayTri: 'Wave {w} went beyond the end of wave {v}. Triangle rule broken.',
    rvSayW2: 'Wave {w} went beyond the start of wave {v}.', rvSayW3: 'Wave {w} is the shortest.', rvSayW4: 'Wave {w} overlaps wave {v}.', rvSayTime: 'Wave {w} comes before wave {v} in time.'
  });

  // ---------- settings (this device only) ----------
  const RV_KEY = 'spz.chart.ruleVoice';
  const RV = { on: true, src: 'tts', lang: 'auto', vol: 0.8 };
  try { Object.assign(RV, JSON.parse(localStorage.getItem(RV_KEY) || '{}') || {}); } catch (e) { /* defaults */ }
  const rvSave = () => { try { localStorage.setItem(RV_KEY, JSON.stringify(RV)); } catch (e) { /* private window */ } };

  // own MP3 files live in IndexedDB (too big for localStorage)
  const RVDB = {
    db: null, names: { th: '', en: '' }, urls: { th: '', en: '' },
    open() {
      if (this.db) return Promise.resolve(this.db);
      return new Promise((res, rej) => {
        let rq;
        try { rq = indexedDB.open('spz-chart-audio', 1); } catch (e) { rej(e); return; }
        rq.onupgradeneeded = () => rq.result.createObjectStore('clips');
        rq.onsuccess = () => { this.db = rq.result; res(this.db); };
        rq.onerror = () => rej(rq.error);
      });
    },
    async get(k) {
      const db = await this.open();
      return new Promise(res => { const r = db.transaction('clips').objectStore('clips').get(k); r.onsuccess = () => res(r.result || null); r.onerror = () => res(null); });
    },
    async put(k, v) {
      const db = await this.open();
      return new Promise((res, rej) => { const tx = db.transaction('clips', 'readwrite'); tx.objectStore('clips').put(v, k); tx.oncomplete = res; tx.onerror = () => rej(tx.error); });
    },
    async del(k) {
      const db = await this.open();
      return new Promise(res => { const tx = db.transaction('clips', 'readwrite'); tx.objectStore('clips').delete(k); tx.oncomplete = res; tx.onerror = res; });
    },
    async load() {
      for (const k of ['th', 'en']) {
        try {
          const v = await this.get(k);
          if (this.urls[k]) URL.revokeObjectURL(this.urls[k]);
          this.urls[k] = v && v.blob ? URL.createObjectURL(v.blob) : '';
          this.names[k] = v ? v.name || 'mp3' : '';
        } catch (e) { this.urls[k] = ''; this.names[k] = ''; }
      }
    }
  };
  RVDB.load().catch(() => {});

  // ---------- the sound itself ----------
  function rvChime(vol) {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      const ac = rvChime.ac || (rvChime.ac = new AC());
      if (ac.state === 'suspended') ac.resume();
      const t0 = ac.currentTime + 0.02;
      [[880, 0], [660, 0.16]].forEach(([f, d]) => {
        const o = ac.createOscillator(), g = ac.createGain();
        o.type = 'sine';
        o.frequency.value = f;
        g.gain.setValueAtTime(0.0001, t0 + d);
        g.gain.exponentialRampToValueAtTime(0.22 * vol, t0 + d + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + d + 0.32);
        o.connect(g).connect(ac.destination);
        o.start(t0 + d);
        o.stop(t0 + d + 0.35);
      });
    } catch (e) { /* no sound device */ }
  }
  function rvVoice(lg) {
    const vs = (window.speechSynthesis && speechSynthesis.getVoices()) || [];
    const m = vs.filter(v => (v.lang || '').toLowerCase().indexOf(lg) === 0);
    if (!m.length) return null;
    const pref = lg === 'th' ? /kanya|premwadee|narisa|google/i : /samantha|google us|ava|allison|karen|daniel/i;
    return m.find(v => pref.test(v.name)) || m.find(v => v.localService) || m[0];
  }
  if (window.speechSynthesis) { try { speechSynthesis.getVoices(); speechSynthesis.addEventListener('voiceschanged', () => speechSynthesis.getVoices()); } catch (e) { /* ignore */ } }
  function rvSpeak(text, lg) {
    return new Promise(res => {
      if (!window.speechSynthesis || !text) { res(); return; }
      try {
        const u = new SpeechSynthesisUtterance(text);
        const v = rvVoice(lg);
        if (v) u.voice = v;
        u.lang = v ? v.lang : (lg === 'th' ? 'th-TH' : 'en-US');
        u.volume = RV.vol;
        u.rate = lg === 'th' ? 1 : 1.02;
        u.onend = u.onerror = () => res();
        speechSynthesis.speak(u);
        setTimeout(res, 9000);
      } catch (e) { res(); }
    });
  }
  function rvPlayFile(lg) {
    return new Promise(res => {
      const url = RVDB.urls[lg];
      if (!url) { res(false); return; }
      try {
        const a = new Audio(url);
        a.volume = RV.vol;
        a.onended = a.onerror = () => res(true);
        a.play().catch(() => res(false));
        setTimeout(() => res(true), 15000);
      } catch (e) { res(false); }
    });
  }
  // a label as it is said: "(iii)" → "3", "ⓒ" → "C"
  function rvLab(s) {
    let x = String(s || '').replace(/[()[\]{}]/g, '').trim();
    const c = x.charCodeAt(0);
    if (c >= 0x24b6 && c <= 0x24cf) x = String.fromCharCode(65 + c - 0x24b6);
    else if (c >= 0x24d0 && c <= 0x24e9) x = String.fromCharCode(65 + c - 0x24d0);
    else if (c >= 0x2460 && c <= 0x2473) x = String(c - 0x2460 + 1);
    const R = { i: 1, ii: 2, iii: 3, iv: 4, v: 5 };
    if (R[x.toLowerCase()]) x = String(R[x.toLowerCase()]);
    return x.toUpperCase();
  }
  function rvLangs() {
    if (RV.lang === 'both') return ['th', 'en'];
    if (RV.lang === 'th' || RV.lang === 'en') return [RV.lang];
    return [lang()];
  }
  function rvSayText(item, lg) {
    const L = I18N[lg];
    const fill = s => String(s || '').replace(/\{(\w+)\}/g, (m, k) => item[k] != null ? item[k] : m);
    return fill(L.rvSay) + ' ' + fill(L[item.say] || '');
  }
  let rvBusy = false;
  async function rvPlay(item, force) {
    if ((!RV.on && !force) || rvBusy) return;
    rvBusy = true;
    try {
      rvChime(RV.vol);
      await new Promise(r => setTimeout(r, 420));
      for (const lg of rvLangs()) {
        const played = RV.src === 'mp3' ? await rvPlayFile(lg) : false;
        if (!played) await rvSpeak(rvSayText(item, lg), lg);
      }
    } finally { rvBusy = false; }
  }

  // ---------- which rules a count breaks (the same checks the red marks use) ----------
  function ruleList(d) {
    const T = TOOLS[d.type];
    if (!T || !T.ew || !d.pts || d.pts.length < 2) return [];
    const p = d.pts.map(x => x.p), n = p.length, labs = ewLabels(d.type, d.deg);
    const L = k => Math.abs(p[k] - p[k - 1]), nm = k => (k ? labs[k - 1] : '0');
    const out = [], add = (code, k, w, v, say) => out.push({ code, k, w: rvLab(w), v: rvLab(v), lw: w, lv: v, say });
    for (let k = 1; k < n; k++) if (d.pts[k].t < d.pts[k - 1].t) add('time', k, nm(k), nm(k - 1), 'rvSayTime');
    for (let k = 2; k < n; k++) if (Math.sign(p[k] - p[k - 1]) === Math.sign(p[k - 1] - p[k - 2]) && p[k] !== p[k - 1]) add('dir', k, nm(k), nm(k - 1), 'rvSayDir');
    const up = p[1] >= p[0];
    if (T.ew === 'tri') for (let k = 3; k < n; k++) if (triBad(p, k)) add('tri', k, nm(k), nm(k - 2), 'rvSayTri');
    if (T.ew === 'imp') {
      if (n >= 3 && (up ? p[2] <= p[0] : p[2] >= p[0])) add('w2', 2, nm(2), nm(1), 'rvSayW2');
      if (n >= 5 && (up ? p[4] <= p[1] : p[4] >= p[1]) && !diaKind(p)) add('w4', 4, nm(4), nm(1), 'rvSayW4');
      if (n >= 6 && L(3) < L(1) && L(3) < L(5)) add('w3', 3, nm(3), '', 'rvSayW3');
    }
    return out;
  }
  // watch: after a drawing is finished or a point is let go, a rule that was not broken before → warn once
  const RW = { key: '', map: {}, at: 0, wait: false };
  function ruleWatch() {
    if (D.drag || D.creating) { RW.wait = true; return; }
    const key = loadedKey + '|' + (ST.dsets && ST.dsets.cur != null ? ST.dsets.cur : '');
    let list;
    try { list = dList(); } catch (e) { return; }
    const fresh = key !== RW.key;
    if (fresh) { RW.key = key; RW.map = {}; }
    let hit = null;
    list.forEach(d => {
      if (!TOOLS[d.type] || !TOOLS[d.type].ew) return;
      const items = ruleList(d), sig = items.map(x => x.code + x.k);
      const old = RW.map[d.id];
      if (!fresh && old && RW.wait) {
        const nw = items.find(x => old.indexOf(x.code + x.k) < 0);
        if (nw && !hit) hit = { d, item: nw };
      } else if (!fresh && !old && RW.wait && items.length && !hit) hit = { d, item: items[0] };
      RW.map[d.id] = sig;
    });
    RW.wait = false;
    if (hit && performance.now() - RW.at > 2500) {
      RW.at = performance.now();
      const txt = t('rvAlert', { w: rvSayText(hit.item, lang()).replace(t('rvSay'), '').trim() || hit.item.code });
      Island.flash('warn', txt, { ms: 4600 });
      const isl = document.getElementById('island');
      if (isl) { isl.classList.remove('alert'); void isl.offsetWidth; isl.classList.add('alert'); clearTimeout(ruleWatch.tm); ruleWatch.tm = setTimeout(() => isl.classList.remove('alert'), 3200); }
      rvPlay(hit.item);
    }
  }
  const _render393 = render;
  render = function (g, opts) {
    _render393(g, opts);
    if (!opts || !opts.clean) { try { ruleWatch(); } catch (e) { /* ignore */ } }
  };

  // ---------- the settings section ----------
  function rvHTML() {
    const chip = (v, on, label) => '<button type="button" class="chip2' + (on ? ' on' : '') + '" data-rv="' + v + '">' + esc(label) + '</button>';
    let h = '<div class="set-sec rv-sec"><div class="set-h">' + esc(t('rvH')) + '</div>';
    h += '<div class="set-row"><span>' + esc(t('rvOn')) + '</span><button type="button" class="tg' + (RV.on ? ' on' : '') + '" data-rv="on" aria-label="' + esc(t('rvOn')) + '"></button></div>';
    h += '<div class="rv-l">' + esc(t('rvSrc')) + '</div><div class="chips2">' + chip('src:tts', RV.src === 'tts', t('rvTts')) + chip('src:mp3', RV.src === 'mp3', t('rvMp3')) + '</div>';
    if (RV.src === 'mp3') {
      [['th', 'rvFileTh'], ['en', 'rvFileEn']].forEach(([k, w]) => {
        h += '<div class="rv-file"><span><b>' + esc(t(w)) + '</b><small>' + esc(RVDB.names[k] || t('rvNoFile')) + '</small></span>' +
          '<button type="button" data-rv="pick:' + k + '">' + svg('plus') + esc(t('rvPick')) + '</button>' +
          (RVDB.names[k] ? '<button type="button" data-rv="del:' + k + '">' + svg('trash') + esc(t('rvDel')) + '</button>' : '') +
          '<input type="file" accept="audio/mpeg,audio/mp3,audio/*" hidden data-rvf="' + k + '"></div>';
      });
    }
    h += '<div class="rv-l">' + esc(t('rvLang')) + '</div><div class="chips2">' + chip('lang:auto', RV.lang === 'auto', t('rvLangAuto')) + chip('lang:th', RV.lang === 'th', 'ไทย') + chip('lang:en', RV.lang === 'en', 'English') + chip('lang:both', RV.lang === 'both', t('rvLangBoth')) + '</div>';
    h += '<div class="rv-l">' + esc(t('rvVol')) + '</div><div class="chips2">' + chip('vol:0.4', RV.vol < 0.55, t('rvVol1')) + chip('vol:0.8', RV.vol >= 0.55 && RV.vol < 0.95, t('rvVol2')) + chip('vol:1', RV.vol >= 0.95, t('rvVol3')) + '</div>';
    h += '<div class="rv-test"><button type="button" data-rv="test:th">' + svg('bell') + esc(t('rvTestTh')) + '</button><button type="button" data-rv="test:en">' + svg('bell') + esc(t('rvTestEn')) + '</button></div>';
    h += '<div class="pp-note">' + esc(t('rvNote')) + '</div></div>';
    return h;
  }
  const _rs393 = renderSettings;
  renderSettings = function () {
    _rs393.apply(this, arguments);
    if (setTabNow === 'tree' || setTabNow === 'layout') return;
    const b = document.getElementById('setBody');
    if (b && !b.querySelector('.rv-sec')) b.insertAdjacentHTML('beforeend', rvHTML());
  };
  function rvRepaint() {
    const old = document.querySelector('#setBody .rv-sec');
    if (old) old.outerHTML = rvHTML();
  }
  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('#setBody [data-rv]');
    if (!b) return;
    e.stopPropagation();
    const [k, v] = b.dataset.rv.split(':');
    if (k === 'on') RV.on = !RV.on;
    else if (k === 'src') RV.src = v;
    else if (k === 'lang') RV.lang = v;
    else if (k === 'vol') RV.vol = +v;
    else if (k === 'pick') { const f = document.querySelector('#setBody [data-rvf="' + v + '"]'); if (f) f.click(); return; }
    else if (k === 'del') { RVDB.del(v).then(() => RVDB.load()).then(rvRepaint); return; }
    else if (k === 'test') {
      const keep = RV.lang;
      RV.lang = v;
      const sample = { code: 'tri', k: 5, w: 'E', v: 'C', say: 'rvSayTri', clip: 'tri_e' };
      rvPlay(sample, true).finally(() => { RV.lang = keep; });
      return;
    }
    rvSave();
    rvRepaint();
  }, true);
  document.addEventListener('change', e => {
    const f = e.target.closest && e.target.closest('#setBody [data-rvf]');
    if (!f || !f.files || !f.files[0]) return;
    const file = f.files[0], k = f.dataset.rvf;
    if (file.size > 3 * 1024 * 1024) { Island.flash('warn', t('rvBig'), { ms: 2200 }); return; }
    RVDB.put(k, { name: file.name, blob: file }).then(() => RVDB.load()).then(() => { Island.flash('check', t('rvSaved'), { ms: 1600 }); rvRepaint(); })
      .catch(() => Island.flash('warn', t('rvBig'), { ms: 2200 }));
  }, true);

  // ---------- switching the price scale type in Settings keeps the view too (not only the L button) ----------
  let lastMode393 = null;
  const _as393 = applyScale;
  applyScale = function () {
    let keep = null;
    if (mainS && lastMode393 != null && lastMode393 !== ST.scale.mode && !ST.scale.auto) { try { keep = mainS.priceScale().getVisibleRange(); } catch (e) { keep = null; } }
    _as393.apply(this, arguments);
    lastMode393 = ST.scale.mode;
    if (keep && isFinite(keep.from) && isFinite(keep.to) && keep.to > keep.from && ST.scale.mode !== 2) {
      try { psSet(mainS.priceScale(), Math.max(keep.from, ST.scale.mode === 1 ? keep.to * 1e-3 : -Infinity), keep.to); } catch (e) { /* ignore */ }
    }
  };

  /* ===================================================================
     9m. VERSION 3.9.4 — the owner's own voice pack (voice/<code>-en.mp3, voice/<code>-th.mp3, made with ElevenLabs):
         each broken rule plays its own clip; four more checks (wave 3 past wave 1, diagonal wave 4, diagonal shape,
         expanding triangle) and the A-B-C checks feed the sound too
     =================================================================== */
  Object.assign(I18N.th, { rvPack: 'เสียงอนิเมะของ SPACEZ' });
  Object.assign(I18N.en, { rvPack: 'SPACEZ anime voice' });
  // clips that exist in voice/ (both languages)
  const VPACK = ['any', 'time', 'dir', 'imp_w2', 'imp_w3_short', 'imp_w3_end', 'imp_w4', 'dia_w4', 'dia_shape',
    'abc_b_far', 'abc_c_short', 'tri_c', 'tri_d', 'tri_e', 'tri_exp'];
  // the pack is the default until the owner picks something else
  try { const sv = JSON.parse(localStorage.getItem(RV_KEY) || '{}') || {}; if (!sv.src) RV.src = 'pack'; } catch (e) { RV.src = 'pack'; }

  ruleList = function (d) {
    const T = TOOLS[d.type];
    if (!T || !T.ew || !d.pts || d.pts.length < 2) return [];
    const p = d.pts.map(x => x.p), n = p.length, labs = ewLabels(d.type, d.deg);
    const L = k => Math.abs(p[k] - p[k - 1]), nm = k => (k ? labs[k - 1] : '0');
    const out = [], add = (code, k, w, v, say, clip) => out.push({ code, k, w: rvLab(w), v: rvLab(v), lw: w, lv: v, say, clip: clip || code });
    for (let k = 1; k < n; k++) if (d.pts[k].t < d.pts[k - 1].t) add('time', k, nm(k), nm(k - 1), 'rvSayTime');
    for (let k = 2; k < n; k++) if (Math.sign(p[k] - p[k - 1]) === Math.sign(p[k - 1] - p[k - 2]) && p[k] !== p[k - 1]) add('dir', k, nm(k), nm(k - 1), 'rvSayDir');
    const up = p[1] >= p[0], past = (a, b) => (up ? a > b : a < b);
    if (T.ew === 'tri') {
      const tk = triKind(p);
      for (let k = 3; k < n; k++) if (triBad(p, k)) add('tri', k, nm(k), nm(k - 2), 'rvSayTri', ['', '', '', 'tri_c', 'tri_d', 'tri_e'][k]);
      if (tk.k === 'exp') for (let k = 3; k < n; k++) if (L(k) <= L(k - 1)) { add('triexp', k, nm(k), nm(k - 1), 'rvSayTri', 'tri_exp'); break; }
    }
    if (T.ew === 'imp') {
      if (n >= 3 && (up ? p[2] <= p[0] : p[2] >= p[0])) add('w2', 2, nm(2), nm(1), 'rvSayW2', 'imp_w2');
      if (n >= 4 && !past(p[3], p[1])) add('w3end', 3, nm(3), nm(1), 'rvSayW2', 'imp_w3_end');
      const over = n >= 5 && (up ? p[4] <= p[1] : p[4] >= p[1]), dk = n >= 5 ? diaKind(p) : null;
      if (over && !dk) add('w4', 4, nm(4), nm(1), 'rvSayW4', n >= 6 ? 'dia_shape' : 'imp_w4');
      if (over && dk && !past(p[4], p[2])) add('diaw4', 4, nm(4), nm(2), 'rvSayW4', 'dia_w4');
      if (n >= 6 && L(3) < L(1) && L(3) < L(5)) add('w3', 3, nm(3), '', 'rvSayW3', 'imp_w3_short');
    }
    if (T.ew === 'abc' && n >= 3) {
      if (L(2) > L(1) * 1.382) add('bfar', 2, nm(2), nm(1), 'rvSayW2', 'abc_b_far');
      if (n >= 4 && !past(p[3], p[1])) add('cshort', 3, nm(3), nm(1), 'rvSayW2', 'abc_c_short');
    }
    return out;
  };

  function packPlay(clip, lg) {
    return new Promise(res => {
      const name = VPACK.indexOf(clip) >= 0 ? clip : 'any';
      try {
        const a = new Audio('voice/' + name + '-' + lg + '.mp3');
        a.volume = RV.vol;
        a.onended = () => res(true);
        a.onerror = () => res(false);
        a.play().catch(() => res(false));
        setTimeout(() => res(true), 12000);
      } catch (e) { res(false); }
    });
  }
  let rvBusy394 = false;
  rvPlay = async function (item, force) {
    if ((!RV.on && !force) || rvBusy394) return;
    rvBusy394 = true;
    try {
      if (RV.src !== 'pack') rvChime(RV.vol);
      if (RV.src !== 'pack') await new Promise(r => setTimeout(r, 420));
      for (const lg of rvLangs()) {
        let played = false;
        if (RV.src === 'pack') played = await packPlay(item.clip || item.code, lg);
        else if (RV.src === 'mp3') played = await rvPlayFile(lg);
        if (!played) await rvSpeak(rvSayText(item, lg), lg);
      }
    } finally { rvBusy394 = false; }
  };
  // the voice chooser gets the pack as the first choice
  const _rvh394 = rvHTML;
  rvHTML = function () {
    const h = _rvh394();
    const pack = '<button type="button" class="chip2' + (RV.src === 'pack' ? ' on' : '') + '" data-rv="src:pack">' + esc(t('rvPack')) + '</button>';
    return h.replace('<button type="button" class="chip2' + (RV.src === 'tts' ? ' on' : '') + '" data-rv="src:tts">', pack + '$&');
  };

  /* ===================================================================
     10. PWA — service worker updates
     =================================================================== */
  let swReg = null;
  function initSW() {
    if (!('serviceWorker' in navigator) || location.protocol === 'file:') return;
    const hadController = !!navigator.serviceWorker.controller;
    let reloading = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (!hadController || reloading) return;
      reloading = true;
      try { sessionStorage.setItem('spz.chart.updated', '1'); } catch (e) { /* ignore */ }
      location.reload();
    });
    navigator.serviceWorker.register('sw.js').then(reg => {
      swReg = reg;
      const ask = w => {
        // in the background: update quietly; otherwise ask in the island
        // 3.8.1: apply at once unless something is being drawn right now (then ask in the island as before)
        if (document.hidden || !(D.creating || D.drag)) { w.postMessage({ type: 'SKIP_WAITING' }); return; }
        Island.flash('upd', t('islUpdate'), { sticky: true, onTap: () => w.postMessage({ type: 'SKIP_WAITING' }) });
      };
      if (reg.waiting && navigator.serviceWorker.controller) ask(reg.waiting);
      reg.addEventListener('updatefound', () => {
        const w = reg.installing;
        if (!w) return;
        w.addEventListener('statechange', () => {
          if (w.state === 'installed' && navigator.serviceWorker.controller) ask(w);
        });
      });
      setInterval(() => { reg.update().catch(() => {}); }, 30 * 60 * 1000);
      document.addEventListener('visibilitychange', () => {
        if (!document.hidden) reg.update().catch(() => {});
        else if (reg.waiting) reg.waiting.postMessage({ type: 'SKIP_WAITING' });
      });
    }).catch(() => { /* no offline mode in this browser */ });
    try {
      if (sessionStorage.getItem('spz.chart.updated')) {
        sessionStorage.removeItem('spz.chart.updated');
        setTimeout(() => Island.flash('check', t('islUpdated', { v: APP_VERSION }), { ms: 2400 }), 900);
      }
    } catch (e) { /* ignore */ }
  }
  function checkUpdate() {
    if (!swReg) { Island.flash('check', t('islLatest'), { ms: 1600 }); return; }
    Island.flash('refresh', t('islChecking'), { ms: 1400 });
    swReg.update().then(() => {
      setTimeout(() => {
        if (swReg.waiting || swReg.installing) return;
        Island.flash('check', t('islLatest'), { ms: 1600 });
      }, 1600);
    }).catch(() => Island.flash('warn', t('islOffline'), { ms: 1600 }));
  }

  /* ===================================================================
     11. START-UP
     =================================================================== */
  function boot() {
    stkFromCache();
    loadState();
    document.documentElement.lang = ST.lang;
    const h = (location.hash || '').replace('#', '');
    if (['home', 'watch', 'chart', 'menu'].indexOf(h) >= 0) ST.tab = h;
    Island.init();
    IslandFx.detect();
    bindUI();
    applyI18n();
    simQuotesTick();
    setInterval(simLoop, CFG.SIM_TICK_MS);
    setTab(h === 'wave' ? 'chart' : ST.tab);
    if (h === 'wave') setTimeout(() => setTool('ew5'), 400);
    Island.update();
    initSW();
    eodInit();
    bnInit();
    // the stock list (names + last prices) loads quietly for the watchlist and search
    setTimeout(() => { stkLoad().catch(() => {}); }, 1500);
    window.addEventListener('resize', () => { const was = IslandFx.di; IslandFx.detect(); if (was !== IslandFx.di) Island.fit(); });
    cloudLoad().then(L => { if (L && (+L.updatedAt || 0) > (ST.savedAt || 0)) applyLayout(L, true); });
    // a small handle for testing in the browser console
    window.SPZ_CHART = {
      version: APP_VERSION,
      state: () => ST,
      bars: () => bars,
      feed: () => ({ kind: feed.kind, wsOpen: feed.wsOpen }),
      drawings: () => dList(),
      quote: id => Q[id || ST.symbol],
      gold: () => ({ off: GOLD.off, spot: GOLD.spot, paxg: GOLD.paxg }),
      setTool, openSymbol, exportLayout, importLayoutText, undo, redo, setTF,
      select: id => { D.sel = id; D.panel = null; renderProps(); D.ver++; },
      analyze: id => { const d = findD(id); return d ? ewAnalyze(d) : null; },
      geo: () => G(),
      chart: () => chart, main: () => mainS,
      dbg: () => ({ snap: D.snap, lab: D.lab, lbox: D.lbox, sel: D.sel, area: D.area, hit: D.areaHit && { v: D.areaHit.vis.length, h: D.areaHit.hid.length }, anim: D.anim, tool: D.tool }),
      layout: () => Layout, share: () => Share, ljson: () => layoutJSON(true),
      aw: () => AW, awRun: () => { AW.run(); return AW.res; }, stocks: () => STK, focus: id => { const d = findD(id); return d ? ewFocusFacts(d) : null; },
      island: () => ({ di: IslandFx.di, mode: Island.mode }), hist: () => HIST,
      snapAt: (x, y, mode) => { const g = G(); return g ? snap(x, y, g, mode) : null; },
      pj: id => { const d = findD(id); return d ? Object.assign(pjFacts(d), { inner: innerCheck(d) }) : null; },
      fibFrom: (type, purpose) => fibPtsFromCount(type, purpose),
      st: () => { const T = stBuild(); const L = stLead(T); const f = n => ({ id: n.id, type: n.d.type, deg: n.d.deg, labs: labRange(n), seg: n.seg, msgs: n.msgs, guess: n.guess, kids: Object.keys(n.kids).reduce((o, k) => { o[k] = n.kids[k].map(f); return o; }, {}) });
        return { sum: T.sum, roots: T.roots.map(f), lead: L ? { id: L.id, tg: targetsOf(L).map(x => ({ role: x.role, name: x.name, a: x.a, b: x.b, p: x.p })) } : null }; },
      tgHits: () => TGT_HITS.map(h => ({ x1: h.x1, x2: h.x2, y1: h.y1, y2: h.y2, lab: !!h.lab, role: h.it.role })),
      xy: (tm, p) => { const g = G(); return g ? toXY({ t: tm, p }, g) : null; }
    };
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
