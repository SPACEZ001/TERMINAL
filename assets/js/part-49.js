
(function(){
  'use strict';
  function L(){ return document.documentElement.lang === 'th' ? 'th' : 'en'; }
  function T(o){ return o ? (o[L()] || o.en) : ''; }
  function esc(s){ return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;'); }
  function isNum(v){ return typeof v === 'number' && isFinite(v); }

  var PR_LOGO = 'data:image/png;base64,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';
  window.__SPZ_PR_LOGO = PR_LOGO;  /* exposed so the Asset Analysis Log's own report generator can reuse the same site logo without duplicating this base64 blob */

  var UI = {
    eb:{en:'Admin Only',th:'เฉพาะแอดมิน'},
    h:{en:'Print Report',th:'พิมพ์รายงาน'},
    lede:{en:'Generate a professional, printable market summary straight from the live data already on this site — no limit on how many times you make one. Use it to print, or screenshot for sharing.',
          th:'สร้างรายงานสรุปตลาดแบบมืออาชีพ พร้อมพิมพ์ ตรงจากข้อมูลสดในเว็บนี้เลย ทำได้ไม่จำกัดจำนวนครั้ง ใช้พิมพ์ออกมา หรือแคปหน้าจอไปแชร์ก็ได้',
          },
    modeLbl:{en:'Report scope',th:'ขอบเขตรายงาน'},
    modeFull:{en:'Full report (everything)',th:'เต็มรูปแบบ (ทั้งหมด)'},
    modeSelect:{en:'Select stocks',th:'เลือกหุ้นเอง'},
    pickLbl:{en:'Choose which tickers to include',th:'เลือกหุ้นที่ต้องการใส่ในรายงาน'},
    searchPh:{en:'Search ticker or company name…',th:'ค้นหาชื่อหุ้นหรือสัญลักษณ์…'},
    noMatch:{en:'No tickers match your search.',th:'ไม่พบหุ้นที่ตรงกับคำค้นหา'},
    selAll:{en:'Select all',th:'เลือกทั้งหมด'},
    clearAll:{en:'Clear',th:'ล้างที่เลือก'},
    printBtn:{en:'Print Report',th:'พิมพ์รายงาน'},
    /* Round S: reuses the same html2canvas -> Cloudinary -> LINE broadcast
       pipeline that Institutional Briefing uses (part-57.js), extracted
       there as window.__SPZ_sendReportImageToLine so it works against this
       page's own [data-pr="sheet"] preview instead of that page's overlay. */
    lineBtn:{en:'Send to LINE',th:'ส่งเข้า LINE'},
    hint:{en:'Press print, then choose "Save as PDF" (or your printer) in the dialog that opens.',
          th:'กดพิมพ์ แล้วเลือก "บันทึกเป็น PDF" (หรือเครื่องพิมพ์ของคุณ) ในหน้าต่างที่เปิดขึ้นมา'},
    brand:{en:'SPACEZ TERMINAL',th:'SPACEZ TERMINAL'},
    title:{en:'Market Summary Report',th:'รายงานสรุปภาพรวมตลาด'},
    sub:{en:'',th:''},
    generated:{en:'Generated',th:'สร้างเมื่อ'},
    asof:{en:'Data as of',th:'ข้อมูล ณ'},
    serial:{en:'Report ID',th:'รหัสรายงาน'},
    tapeH:{en:'Market Snapshot',th:'ภาพรวมตลาด'},
    chartSpy:{en:'S&P 500 (SPY) — 1-Year Trend',th:'S&P 500 (SPY) — แนวโน้ม 1 ปี'},
    regBreadth:{en:'% Above 200D MA',th:'% เหนือเส้นค่าเฉลี่ย 200 วัน'},
    regCurve:{en:'10Y-3M Curve',th:'ส่วนต่างผลตอบแทน 10ปี-3เดือน'},
    reg10y:{en:'US 10Y Yield',th:'ผลตอบแทนพันธบัตรสหรัฐ 10 ปี'},
    flowH:{en:'Sector Fund Flow (1-Month)',th:'เงินทุนไหลเข้า-ออกรายกลุ่มอุตสาหกรรม (1 เดือน)'},
    flowNote:{en:'Sectors ranked by 1-month price momentum — a rough read of where money has been rotating into, and out of.',
              th:'จัดอันดับกลุ่มอุตสาหกรรมตามโมเมนตัมราคาช่วง 1 เดือน — ใช้ดูคร่าวๆ ว่าเงินไหลเข้ากลุ่มไหน ไหลออกจากกลุ่มไหน'},
    ddHeading:{en:'— Stock Outlook',th:'— ภาพรวมและแนวโน้มหุ้น'},
    dd1m:{en:'1M',th:'1 เดือน'},
    dd3m:{en:'3M',th:'3 เดือน'},
    ddAboveMA:{en:'trading above its 200-day average',th:'ราคาอยู่เหนือเส้นค่าเฉลี่ย 200 วัน'},
    ddBelowMA:{en:'trading below its 200-day average',th:'ราคาอยู่ต่ำกว่าเส้นค่าเฉลี่ย 200 วัน'},
    ddSector:{en:'Sector',th:'กลุ่มอุตสาหกรรม'},
    ddInflow:{en:'seeing inflow, up',th:'มีเงินไหลเข้า ขึ้น'},
    ddOutflow:{en:'seeing outflow, down',th:'มีเงินไหลออก ลง'},
    ddNoData:{en:'Not enough live data yet to build an outlook for this ticker.',th:'ข้อมูลสดยังไม่พอสำหรับสรุปภาพรวมหุ้นตัวนี้'},
    picksH:{en:'Highlighted Opportunities',th:'หุ้นเด่นประจำรายงาน'},
    dirH:{en:'Fundamentals Reference',th:'ข้อมูลอ้างอิงพื้นฐานบริษัท'},
    colTk:{en:'Ticker',th:'สัญลักษณ์'},
    colNm:{en:'Name',th:'ชื่อบริษัท'},
    colPx:{en:'Price',th:'ราคา'},
    colChg:{en:'Chg',th:'เปลี่ยนแปลง'},
    colScore:{en:'Score',th:'คะแนน'},
    colWhy:{en:'Why it stands out',th:'จุดเด่น'},
    colPe:{en:'P/E',th:'P/E'},
    colDiv:{en:'Div Yld',th:'ปันผล'},
    colRoe:{en:'ROE',th:'ROE'},
    colDe:{en:'D/E',th:'D/E'},
    colMg:{en:'Net Mgn',th:'มาร์จิ้น'},
    colPb:{en:'P/B',th:'P/B'},
    catValue:{en:'Value',th:'คุณค่า'},
    catGrowth:{en:'Growth',th:'เติบโต'},
    catDividend:{en:'Dividend',th:'ปันผล'},
    none:{en:'No tickers selected — pick at least one above, or switch to Full report.',
          th:'ยังไม่ได้เลือกหุ้นเลย — เลือกอย่างน้อยหนึ่งตัวด้านบน หรือสลับไปโหมดเต็มรูปแบบ'},
    disclaimer:{en:'Educational content generated automatically from this site’s own live data and scoring model. Not a recommendation, solicitation, or investment advice. Figures may be delayed or incomplete versus the primary source — verify before acting. © SPACEZ TERMINAL.',
      th:'เอกสารนี้สร้างขึ้นอัตโนมัติจากข้อมูลสดและโมเดลให้คะแนนของเว็บนี้ เพื่อการศึกษาเท่านั้น ไม่ใช่คำแนะนำหรือการชักชวนลงทุน ตัวเลขอาจล่าช้าหรือไม่ครบถ้วนเทียบกับแหล่งข้อมูลจริง โปรดตรวจสอบก่อนตัดสินใจ © SPACEZ TERMINAL'},
    qrToggleLbl:{en:'Include final page: QR code & contact links',th:'ใส่หน้าสุดท้าย: QR Code และช่องทางติดต่อ'},
    qrHeading:{en:'Visit Us Online',th:'เยี่ยมชมเว็บไซต์ของเรา'},
    qrSub:{en:'Scan the code below to open the live terminal',th:'สแกนโค้ดด้านล่างเพื่อเปิดเว็บเทอร์มินัลแบบสด'},
    qrCaption:{en:'Scan to visit',th:'สแกนเพื่อเข้าชม'},
    qrConnect:{en:'Connect With Us',th:'ช่องทางติดต่อ'},
    fxH:{en:'Global Currency Rates (vs. USD)',th:'อัตราแลกเปลี่ยนเงินตราโลก (เทียบดอลลาร์สหรัฐ)'},
    fxNote:{en:'1 USD = shown rate, in each currency; colored figure is the 1-day change.',
            th:'1 ดอลลาร์สหรัฐ = อัตราที่แสดง ในแต่ละสกุลเงิน ตัวเลขสีคือการเปลี่ยนแปลงในรอบ 1 วัน'},
    techH:{en:'Technical Chart — Price vs. Moving Averages',th:'กราฟเทคนิค — ราคาเทียบเส้นค่าเฉลี่ยเคลื่อนที่'},
    techPrice:{en:'Price',th:'ราคา'},
    techSma50:{en:'50-Day MA',th:'ค่าเฉลี่ย 50 วัน'},
    techSma200:{en:'200-Day MA',th:'ค่าเฉลี่ย 200 วัน'},

    /* ---- Round 10: report-type selector + Gold Analysis Report ---- */
    typeLbl:{en:'Report',th:'รายงาน'},
    typeMarket:{en:'Market Summary',th:'สรุปภาพรวมตลาด'},
    typeGold:{en:'Gold Analysis',th:'วิเคราะห์ทองคำ'},
    goldTitle:{en:'Gold Market Analysis Report',th:'รายงานวิเคราะห์ตลาดทองคำ'},
    goldSub:{en:'',th:''},
    goldPriceH:{en:'Gold — Price & Momentum',th:'ทองคำ — ราคาและโมเมนตัม'},
    goldPriceNote:{en:'The headline price is gold futures (GC=F), quoted in US dollars per troy ounce — it tracks the spot gold price you see on charts. The momentum figures below (RSI, moving averages, 52-week range) come from the SPDR Gold Shares ETF (GLD), which is priced at roughly one-tenth of an ounce per share, so its dollar price is far lower.',
                   th:'ราคาหลักคือทองคำฟิวเจอร์ส (GC=F) หน่วยดอลลาร์ต่อทรอยออนซ์ ซึ่งใกล้เคียงราคาทองสปอตที่เห็นตามกราฟ ส่วนตัวชี้วัดโมเมนตัมด้านล่าง (RSI, เส้นค่าเฉลี่ย, กรอบ 52 สัปดาห์) มาจากกองทุน SPDR Gold Shares (GLD) ซึ่งหนึ่งหน่วยมีทองประมาณหนึ่งในสิบออนซ์ ราคาเป็นดอลลาร์จึงต่ำกว่ามาก'},
    goldMacroH:{en:'Macro Backdrop — Rates & the Dollar',th:'ภาพเศรษฐกิจมหภาค — ดอกเบี้ยและดอลลาร์'},
    goldMacroNote:{en:'Gold pays no coupon, so it competes directly with yield-bearing assets and the dollar. These four series are the ones that matter most.',
                   th:'ทองคำไม่มีดอกเบี้ยจ่าย จึงแข่งขันโดยตรงกับสินทรัพย์ที่มีผลตอบแทนและกับดอลลาร์ สี่ตัวชี้วัดนี้คือตัวที่สำคัญที่สุด'},
    goldFlowH:{en:'Where the Money Is Flowing — Risk vs. Safe-Haven',th:'เงินทุนกำลังไหลไปทางไหน — สินทรัพย์เสี่ยง vs ปลอดภัย'},
    goldFlowNote:{en:'1-month momentum across the safe-haven group gold sits in, and the risk-asset group money leaves when it moves toward gold. Same asset-flow data used by the Capital Flow page.',
                  th:'โมเมนตัม 1 เดือนของกลุ่มสินทรัพย์ปลอดภัยที่ทองคำอยู่ เทียบกับกลุ่มสินทรัพย์เสี่ยงที่เงินมักไหลออกเมื่อไหลเข้าทองคำ ใช้ข้อมูลชุดเดียวกับหน้ากระแสเงินทุน'},
    goldForecastH:{en:'Outlook & What Could Change It',th:'มุมมองไปข้างหน้า และอะไรจะเปลี่ยนมัน'},
    goldForecastLede:{en:'Built live from the drivers below, not a fixed script — the read updates automatically as these numbers move.',
                       th:'ประเมินสดจากตัวชี้วัดด้านล่าง ไม่ใช่บทที่เขียนตายตัว — มุมมองนี้จะเปลี่ยนไปเองเมื่อตัวเลขเหล่านี้เปลี่ยน'},
    goldVerdictUp:{en:'Constructive for gold',th:'เอื้อต่อทองคำ'},
    goldVerdictDown:{en:'Facing headwinds',th:'เจอแรงกดดัน'},
    goldVerdictMixed:{en:'Two-sided, no clear lean',th:'สองด้าน ยังไม่ชัดเจน'},
    goldCbH:{en:'Central Banks & the Institutional View',th:'ธนาคารกลางและมุมมองนักลงทุนสถาบัน'},
    goldCbStructural:{en:'Central banks — led in recent years by emerging-market reserve managers such as China, India, Poland and Turkey — have been steady net buyers of gold, diversifying reserves away from any single currency. That is a slow-moving, structural source of demand that sits underneath day-to-day investor positioning, not a substitute for it.',
                       th:'ธนาคารกลางหลายแห่ง — โดยเฉพาะประเทศตลาดเกิดใหม่อย่างจีน อินเดีย โปแลนด์ และตุรกี — เป็นผู้ซื้อทองคำสุทธิต่อเนื่องในช่วงหลายปีที่ผ่านมา เพื่อกระจายทุนสำรองออกจากสกุลเงินใดสกุลเงินหนึ่ง นี่คือแรงซื้อเชิงโครงสร้างที่เคลื่อนไหวช้า ซ้อนอยู่ใต้การซื้อขายของนักลงทุนรายวัน ไม่ใช่ตัวแทนของมัน'},
    goldRateHikeLbl:{en:'If the policy path is still tightening:',th:'ถ้าแนวทางนโยบายยังคงตึงตัว:'},
    goldRateHikeNote:{en:'Gold pays no interest, so when real yields rise the opportunity cost of holding it goes up — and a stronger dollar makes it pricier for foreign buyers too. The exception: if hikes are racing to catch up with inflation and real yields stay negative, gold can hold up or even rise anyway.',
                       th:'ทองคำไม่มีดอกเบี้ยจ่าย เมื่อดอกเบี้ยที่แท้จริงสูงขึ้น ต้นทุนค่าเสียโอกาสจากการถือทองก็สูงขึ้นตาม และดอลลาร์ที่แข็งค่ายังทำให้ทองแพงขึ้นสำหรับผู้ซื้อต่างประเทศด้วย ข้อยกเว้นคือถ้าขึ้นดอกเบี้ยเพื่อไล่ตามเงินเฟ้อที่สูงมาก จนดอกเบี้ยที่แท้จริงยังติดลบอยู่ ทองคำก็อาจทรงตัวหรือขึ้นได้เหมือนกัน'},
    goldRateCutLbl:{en:'If the policy path is turning toward easing:',th:'ถ้าแนวทางนโยบายกำลังหันไปผ่อนคลาย:'},
    goldRateCutNote:{en:'Lower real yields shrink the opportunity cost of holding a non-yielding asset, and a weaker dollar makes gold cheaper for foreign buyers. Cuts often arrive alongside growth worries too, which adds safe-haven demand on top.',
                      th:'ดอกเบี้ยที่แท้จริงต่ำลงทำให้ต้นทุนค่าเสียโอกาสของการถือสินทรัพย์ที่ไม่มีดอกเบี้ยลดลง และดอลลาร์ที่อ่อนค่าทำให้ทองคำถูกลงสำหรับผู้ซื้อต่างประเทศ การลดดอกเบี้ยมักมาพร้อมความกังวลเรื่องเศรษฐกิจด้วย ซึ่งยิ่งเพิ่มแรงซื้อสินทรัพย์ปลอดภัย'},
    goldRiskH:{en:'Key Risks to This Read',th:'ความเสี่ยงต่อมุมมองนี้'},
    goldRisk1:{en:'A spiking VIX can also force leveraged holders to sell gold to raise cash for margin calls — a liquidity event that looks identical to safe-haven buying in the data until it reverses.',
               th:'VIX ที่พุ่งขึ้นแรงอาจทำให้ผู้ถือสถานะที่ใช้เลเวอเรจต้องขายทองคำเพื่อหาเงินสดมาวางหลักประกัน ซึ่งหน้าตาในข้อมูลจะดูเหมือนแรงซื้อสินทรัพย์ปลอดภัย จนกว่ามันจะกลับทิศ'},
    goldRisk2:{en:'This report has no live inflation print — real yields are inferred from the direction of nominal yields alone, which can mislead if inflation expectations move sharply.',
               th:'รายงานนี้ไม่มีตัวเลขเงินเฟ้อสดแบบเรียลไทม์ — ดอกเบี้ยที่แท้จริงจึงประเมินจากทิศทางของดอกเบี้ยตัวเงิน (nominal) เพียงอย่างเดียว ซึ่งอาจคลาดเคลื่อนได้ถ้าคาดการณ์เงินเฟ้อเปลี่ยนแรง'},
    goldRisk3:{en:'A single-month reading can reverse quickly. Weigh this against your own time horizon, and re-check every figure at its primary source before acting on it.',
               th:'ตัวเลขรอบเดือนเดียวพลิกกลับได้เร็ว ให้ชั่งน้ำหนักกับกรอบเวลาลงทุนของตัวเอง และตรวจทานทุกตัวเลขจากแหล่งต้นทางก่อนตัดสินใจจริง'},
    cycleH:{en:'Where We Are in the Market Cycle',th:'ตอนนี้ตลาดอยู่ตรงไหนของวัฏจักร'},
    cycleNote:{en:'A live read from breadth, the yield curve and cyclical-vs-defensive leadership — not a forecast, and it can flip within a quarter.',
               th:'ประเมินสดจากความกว้างของตลาด เส้นอัตราผลตอบแทน และการนำของหุ้นวัฏจักรเทียบหุ้นตั้งรับ — ไม่ใช่การพยากรณ์ และพลิกได้ภายในไตรมาสเดียว'},
    cycleLead:{en:'Historically leads in this phase',th:'กลุ่มที่มักนำตลาดในช่วงนี้'},
    cycleLag:{en:'Historically lags in this phase',th:'กลุ่มที่มักตามหลังในช่วงนี้'},
    glossaryH:{en:'Key Terms, Explained',th:'คำศัพท์สำคัญ อธิบายง่ายๆ'},
    glossaryNote:{en:'New to this? Start here — plain-language definitions of the figures used throughout this report.',
                  th:'เพิ่งเริ่มอ่าน? เริ่มตรงนี้ก่อน — คำอธิบายง่ายๆ ของตัวเลขที่ใช้ตลอดทั้งรายงานนี้'},

    /* ---- Round 11: real Gold / DXY technical charts + quant read ---- */
    goldRelH:{en:'Gold vs. other markets — what moves it',th:'ทองคำเทียบกับตลาดอื่น — อะไรที่ทำให้ราคาขยับ'},
    goldRelNote:{en:'Both lines are rescaled to start at 100, so you can see which one rose or fell more. "Correlation" ranges from -1 (move opposite) to +1 (move together); it is measured on daily moves over the period shown.',th:'ทุกเส้นถูกปรับให้เริ่มที่ 100 เพื่อดูว่าตัวไหนขึ้นหรือลงมากกว่ากัน ส่วน "ความสัมพันธ์" มีค่า -1 (สวนทางกัน) ถึง +1 (ไปทางเดียวกัน) คำนวณจากการเคลื่อนไหวรายวันในช่วงที่แสดง'},
    goldRelCorr:{en:'Correlation',th:'ความสัมพันธ์'},
    goldRelGold:{en:'Gold',th:'ทองคำ'},
    goldRelDxy:{en:'Gold vs. US Dollar (DXY)',th:'ทองคำ vs ดอลลาร์สหรัฐ (DXY)'},
    goldRelDxyX:{en:'Gold is priced in dollars. When the dollar gets stronger, gold becomes more expensive for people holding other currencies, so demand often cools and gold tends to fall — and the reverse when the dollar weakens.',th:'ทองคำซื้อขายเป็นดอลลาร์ เมื่อดอลลาร์แข็งค่า ทองจะแพงขึ้นสำหรับคนที่ถือสกุลเงินอื่น ความต้องการมักลดลงและราคาทองมักลง ส่วนเมื่อดอลลาร์อ่อนค่า ทองมักขึ้น'},
    goldRelTnx:{en:'Gold vs. US 10-year yield',th:'ทองคำ vs ผลตอบแทนพันธบัตรสหรัฐ 10 ปี'},
    goldRelTnxX:{en:'Gold pays no interest. When bond yields rise, safe bonds pay more, so holding gold looks less attractive and gold tends to fall; when yields drop, gold looks better.',th:'ทองคำไม่จ่ายดอกเบี้ย เมื่อผลตอบแทนพันธบัตรสูงขึ้น การถือพันธบัตรได้ดอกเบี้ยมากขึ้น ทองจึงน่าสนใจน้อยลงและราคามักลง แต่ถ้าผลตอบแทนลดลง ทองมักได้เปรียบ'},
    goldRelSpx:{en:'Gold vs. S&P 500',th:'ทองคำ vs ดัชนี S&P 500'},
    goldRelSpxX:{en:'The S&P 500 shows risk appetite. Money often flows to stocks when people are confident and to gold when they are worried, but both can rise together when markets are flooded with cash. A low correlation means gold is a useful diversifier.',th:'S&P 500 สะท้อนความกล้าเสี่ยง เงินมักไหลเข้าหุ้นเมื่อมั่นใจ และเข้าทองเมื่อกังวล แต่ทั้งคู่ก็ขึ้นพร้อมกันได้เมื่อมีเงินในระบบมาก ถ้าความสัมพันธ์ต่ำ แปลว่าทองช่วยกระจายความเสี่ยงได้ดี'},
    goldRelTip:{en:'Gold vs. inflation-protected bonds (TIP)',th:'ทองคำ vs พันธบัตรป้องกันเงินเฟ้อ (TIP)'},
    goldRelTipX:{en:'TIP rises when investors want protection from inflation or when real yields fall. Gold often moves with it, because both are used to protect purchasing power.',th:'TIP ขึ้นเมื่อนักลงทุนต้องการป้องกันเงินเฟ้อหรือเมื่อผลตอบแทนที่แท้จริงลดลง ทองมักเคลื่อนไหวไปทางเดียวกัน เพราะทั้งคู่ใช้รักษากำลังซื้อ'},
    goldChartGoldH:{en:'Gold (Futures, GC=F) — Price vs. Moving Averages',
                    th:'ทองคำ (ฟิวเจอร์ส GC=F) — ราคาเทียบเส้นค่าเฉลี่ยเคลื่อนที่'},
    goldChartDxyH:{en:'US Dollar Index (DXY) — Price vs. Moving Averages',
                   th:'ดัชนีค่าเงินดอลลาร์ (DXY) — ราคาเทียบเส้นค่าเฉลี่ยเคลื่อนที่'},
    goldChartLoading:{en:'Fetching live daily price history for this chart… if this message is still here in a printed/downloaded report, the data source did not respond in time — try generating the report again.',
                       th:'กำลังดึงข้อมูลราคารายวันสดสำหรับกราฟนี้… ถ้าข้อความนี้ยังค้างอยู่ในรายงานที่พิมพ์หรือดาวน์โหลด แปลว่าแหล่งข้อมูลตอบสนองไม่ทันเวลา ลองสร้างรายงานใหม่อีกครั้ง'},
    goldChartUnavailable:{en:'Live chart data is unavailable right now (the public data relay may be temporarily rate-limited) — try again in a moment.',
                          th:'ยังดึงข้อมูลกราฟสดไม่ได้ในตอนนี้ (relay ข้อมูลสาธารณะอาจถูกจำกัดจำนวนครั้งชั่วคราว) — ลองใหม่อีกครั้งในอีกสักครู่'},
    goldQuantH:{en:'Quantitative Read — Volatility, Correlation & Relative Strength',
                th:'มุมมองเชิงปริมาณ — ความผันผวน สหสัมพันธ์ และความแข็งแกร่งเชิงเปรียบเทียบ'},
    goldQuantNote:{en:'Computed live from the same fetched daily price history as the charts above — not pulled from any third-party analytics service.',
                   th:'คำนวณสดจากข้อมูลราคารายวันชุดเดียวกับกราฟด้านบน ไม่ได้ดึงจากบริการวิเคราะห์ภายนอกใดๆ'},
    goldQuantUnavailable:{en:'Quantitative metrics need the live price history above to load first — refresh the report in a moment.',
                          th:'ตัวชี้วัดเชิงปริมาณต้องรอให้ข้อมูลราคาสดด้านบนโหลดเสร็จก่อน — ลองรีเฟรชรายงานอีกครั้งในอีกสักครู่'},
    goldCorrIntact:{en:'The negative correlation is intact — DXY strength is still acting as a headwind for gold and DXY weakness as a tailwind, the textbook inverse relationship.',
                    th:'สหสัมพันธ์ติดลบยังคงอยู่ — DXY แข็งค่ายังกดดันทองคำ และ DXY อ่อนค่ายังหนุนทองคำ ตรงตามความสัมพันธ์สวนทางแบบตำรา'},
    goldCorrBroken:{en:'Gold and DXY have been moving together recently, breaking from their usual inverse relationship — often a sign both are being bid as safe havens at once, or that another driver (real yields, central-bank buying) currently dominates.',
                    th:'ทองคำกับ DXY เคลื่อนไหวไปทางเดียวกันในช่วงนี้ ต่างจากความสัมพันธ์สวนทางตามปกติ — มักเป็นสัญญาณว่าทั้งคู่ถูกซื้อเป็นสินทรัพย์ปลอดภัยพร้อมกัน หรือมีตัวแปรอื่น (ดอกเบี้ยที่แท้จริง แรงซื้อธนาคารกลาง) ครอบงำอยู่ในตอนนี้'},
    goldCorrMuted:{en:'The Gold–DXY relationship is muted right now — correlation is close to zero, so the dollar is not the dominant driver of gold at the moment.',
                   th:'ความสัมพันธ์ทองคำ–DXY อ่อนลงในตอนนี้ — สหสัมพันธ์ใกล้ศูนย์ แปลว่าดอลลาร์ไม่ใช่ตัวแปรหลักของทองคำในช่วงนี้'},

    /* ---- Round 12: Investment Idea Report -- a third report type, built
       entirely from signals this site already computes live (Stock Picks
       ranking + its "why" reasoning, the Market Cycle phase model, the
       Bubble Radar composite score, and the real per-stock fundamentals
       already sitting in window.__SPZ_DIR -- P/E, dividend yield, ROE,
       D/E, net margin, P/B). No figure on this report is invented for it;
       everything traces back to a page or a dataset already on the site.
       Round 13: renamed per the user's request (just wanted a title that
       says "which stocks to invest in"), reframed around long-term
       buy-and-hold reasoning with real supporting numbers shown under
       every pick, added a "when not to sell" section separating genuine
       invalidation triggers from common unfounded fears, and added an
       honestly-framed "highest market-priced growth" watchlist in place
       of a literal "future unicorn" list -- this site has no data on
       company size or listing age, so it can't identify company stage;
       what it CAN show honestly is which already-public Growth names the
       market is pricing at the richest earnings multiple right now. ---- */
    typeIdea:{en:'Alpha Picks',th:'หุ้นอัลฟ่า'},
    ideaTitle:{en:'Alpha Selection Report',th:'รายงานคัดสรรหุ้นอัลฟ่า'},
    ideaSub:{en:'Long-Term Picks Built From This Site’s Own Live Signals',
             th:'หุ้นสำหรับถือระยะยาว สร้างจากสัญญาณสดของเว็บนี้เอง'},
    ideaTopH:{en:'Top-Ranked Long-Term Pick',th:'หุ้นเด่นอันดับ 1 สำหรับถือระยะยาว'},
    ideaTopLede:{en:'The highest-scoring name right now from this site’s own Stock Picks ranking model — momentum, trend, RSI and sector flow, equally weighted. A rank, not a guarantee: it can change tomorrow as the inputs move, and every name here can still lose money.',
                 th:'หุ้นที่ได้คะแนนสูงสุดตอนนี้จากโมเดลจัดอันดับ Stock Picks ของเว็บนี้เอง ให้น้ำหนักเท่ากันกับโมเมนตัม เทรนด์ RSI และกระแสเงินกลุ่มอุตสาหกรรม เป็นแค่อันดับ ไม่ใช่การการันตี พรุ่งนี้อันดับเปลี่ยนได้ตามข้อมูลที่เปลี่ยนไป และหุ้นทุกตัวในรายงานนี้ยังขาดทุนได้เสมอ'},
    ideaWhyLbl:{en:'Why it ranks here',th:'เหตุผลที่ติดอันดับ'},
    ideaHoldLbl:{en:'The case for holding long-term',th:'เหตุผลที่ควรถือระยะยาว'},
    ideaMetricsLbl:{en:'Supporting numbers — judge it yourself',th:'ตัวเลขพื้นฐานประกอบ — ไว้ตัดสินใจด้วยตัวเอง'},
    ideaNoPick:{en:'Ranking engine not ready yet — open Stock Picks once, then come back and regenerate this report.',
                th:'เครื่องมือจัดอันดับยังไม่พร้อม ลองเปิดหน้า Stock Picks ก่อนหนึ่งครั้ง แล้วค่อยกลับมาสร้างรายงานนี้ใหม่'},
    ideaOthersH:{en:'5–6 More Long-Term Candidates',th:'อีก 5–6 ตัวเลือกสำหรับถือระยะยาว'},
    /* ---- "when not to sell" ---- */
    ideaDontSellH:{en:'When Not To Sell',th:'เมื่อไหร่ไม่ควรขาย'},
    ideaDontSellLede:{en:'The hardest part of holding long-term is not buying — it’s sitting still. These two lists separate the noise that scares people into selling too early from the real signals that mean the original reason for buying no longer holds.',
                       th:'ส่วนที่ยากที่สุดของการถือระยะยาวไม่ใช่การซื้อ แต่คือการนิ่งได้ รายการทั้งสองนี้แยกความกังวลที่มักทำให้คนขายเร็วเกินไป ออกจากสัญญาณจริงที่แปลว่าเหตุผลเดิมที่ซื้อมาใช้ไม่ได้อีกต่อไป'},
    ideaFearsLbl:{en:'Common fears that usually aren’t a reason to sell',th:'ความกังวลทั่วไปที่มักไม่ใช่เหตุผลให้ขาย'},
    ideaFear1:{en:'A single red day, or a stretch of a few red days in a row — normal noise, not a trend.',
               th:'ราคาแดงวันเดียวหรือแดงต่อกันหลายวัน — เป็นความผันผวนปกติ ไม่ใช่แนวโน้ม'},
    ideaFear2:{en:'Scary headlines or political news with no direct link to this company’s own numbers.',
               th:'ข่าวการเมืองหรือข่าวน่ากลัวที่ไม่ได้เกี่ยวข้องโดยตรงกับตัวเลขของบริษัทนี้'},
    ideaFear3:{en:'A broad market pullback that drags this stock down along with almost everything else.',
               th:'ตลาดโดยรวมปรับฐาน แล้วลากหุ้นตัวนี้ลงไปด้วยพร้อมกับหุ้นเกือบทุกตัว'},
    ideaFear4:{en:'One weaker-than-expected quarter, if the multi-year trend and the fundamentals below are still intact.',
               th:'ผลประกอบการรายไตรมาสแย่กว่าคาดเพียงครั้งเดียว หากแนวโน้มระยะยาวและปัจจัยพื้นฐานด้านล่างยังคงแข็งแรงอยู่'},
    ideaTriggersLbl:{en:'Genuine signs the original thesis may be invalidated',th:'สัญญาณจริงที่บ่งบอกว่าเหตุผลเดิมอาจใช้ไม่ได้แล้ว'},
    ideaTrigger1:{en:'Price sustainably breaks below its 200-day moving average while its own sector is also losing money flow — not just one bad week.',
                  th:'ราคาหลุดต่ำกว่าเส้นค่าเฉลี่ย 200 วันอย่างต่อเนื่อง พร้อมกับกลุ่มอุตสาหกรรมของหุ้นตัวนี้มีเงินไหลออกด้วย — ไม่ใช่แค่แย่ไปสัปดาห์เดียว'},
    ideaTrigger2:{en:'The company’s own fundamentals visibly worsen: margins compress, debt-to-equity climbs sharply, or ROE falls a lot from where it sits today.',
                  th:'ปัจจัยพื้นฐานของบริษัทแย่ลงชัดเจน เช่น มาร์จิ้นบีบแคบลง หนี้สินต่อทุนพุ่งขึ้นแรง หรือ ROE ลดลงมากจากระดับปัจจุบัน'},
    ideaTrigger3:{en:'It drops out of this site’s top-ranked names for a sustained stretch, not just a single daily refresh.',
                  th:'หลุดออกจากรายชื่อหุ้นเด่นของเว็บนี้ต่อเนื่องเป็นช่วงเวลาหนึ่ง ไม่ใช่แค่รอบอัปเดตเดียว'},
    ideaTrigger4:{en:'The original reason it was picked (dividend income, or a growth story) changes materially, and the new reality no longer fits your own goal for holding it.',
                  th:'เหตุผลเดิมที่เลือกหุ้นตัวนี้ (รายได้จากปันผล หรือเรื่องราวการเติบโต) เปลี่ยนไปอย่างมีนัยสำคัญ จนไม่ตรงกับเป้าหมายการถือของคุณอีกต่อไป'},
    ideaPlaybookH:{en:'If the Cycle Shifts: A Rotation Playbook',th:'ถ้าวัฏจักรเปลี่ยน: แนวทางการหมุนเงินลงทุน'},
    ideaPlaybookLede:{en:'What has historically led and lagged in each phase of the market cycle — this is not a prediction of which phase comes next, just a reference to check against if conditions change. Today’s phase (from the same read used above) is marked.',
                       th:'กลุ่มที่มักนำและมักตามหลังในแต่ละช่วงของวัฏจักรตลาดตามข้อมูลในอดีต ไม่ใช่การทำนายว่าช่วงถัดไปจะเป็นช่วงไหน แค่เป็นข้อมูลอ้างอิงไว้เช็คหากสถานการณ์เปลี่ยน ช่วงปัจจุบัน (จากมุมมองเดียวกับด้านบน) ทำเครื่องหมายไว้ให้แล้ว'},
    ideaPlaybookNow:{en:'Today’s phase',th:'ช่วงปัจจุบัน'},
    ideaBubbleH:{en:'Risk Backdrop — Bubble Radar Score',th:'บรรยากาศความเสี่ยง — คะแนนเรดาร์ฟองสบู่'},
    ideaBubbleLede:{en:'How stretched valuations look right now by this site’s own blended signal (see the Bubble Radar page for full detail on what feeds it). A high score does not time a top — it only means more historical warning signs are lit at once.',
                    th:'ตลาดตอนนี้ "ตึง" แค่ไหนตามคะแนนรวมของเว็บนี้เอง (ดูรายละเอียดเต็มที่หน้าเรดาร์ฟองสบู่) คะแนนสูงไม่ได้แปลว่าตลาดกำลังจะกลับตัว แค่แปลว่ามีสัญญาณเตือนในอดีตติดสว่างพร้อมกันมากขึ้นเท่านั้น'},
    ideaBubbleNoData:{en:'Bubble Radar score not available yet — open the Bubble Radar page once to warm up the data, then regenerate this report.',
                       th:'ยังไม่มีคะแนนเรดาร์ฟองสบู่ ลองเปิดหน้าเรดาร์ฟองสบู่ก่อนหนึ่งครั้งเพื่อให้ข้อมูลพร้อม แล้วค่อยสร้างรายงานนี้ใหม่'},
    ideaTierRangeCol:{en:'Score range',th:'ช่วงคะแนน'},
    ideaTierLevelCol:{en:'Level',th:'ระดับ'},
    ideaTierMeansCol:{en:'What it means',th:'ความหมาย'},
    /* same four bands and wording as the live Bubble Radar page's own tier
       table (SCALE_TIERS / tierLow / tierMod / tierHigh / tierVHigh) --
       duplicated here on purpose since this print module is a separate
       scope, kept word-for-word so the two never disagree. */
    ideaTierLow:{en:'Most signals sit within normal historical ranges.',th:'สัญญาณส่วนใหญ่อยู่ในช่วงปกติของประวัติศาสตร์'},
    ideaTierMod:{en:'Some signals are stretched — common mid-cycle in a long bull run, and can stay here for years.',
                 th:'สัญญาณบางตัวเริ่มตึง — พบได้ทั่วไปในช่วงกลางวัฏจักรตลาดกระทิงยาว และอยู่ระดับนี้ได้นานเป็นปี'},
    ideaTierHigh:{en:'Most signals are stretched together — similar readings showed up before 2000 and 2007–08, but also years ahead of those peaks.',
                  th:'สัญญาณส่วนใหญ่ตึงพร้อมกัน — เคยเกิดขึ้นก่อนปี 2000 และ 2007–08 แต่ก็เคยเกิดล่วงหน้าหลายปีก่อนจุดพีคเหล่านั้นด้วยเช่นกัน'},
    ideaTierVHigh:{en:'Nearly every signal is at a historical extreme at once — rare, and has coincided with major market tops, though what followed took anywhere from months to a couple of years to unfold.',
                   th:'แทบทุกสัญญาณอยู่ในระดับสุดขั้วทางประวัติศาสตร์พร้อมกัน — เกิดขึ้นไม่บ่อย และมักเกิดพร้อมจุดสูงสุดสำคัญของตลาด แม้สิ่งที่ตามมาจะใช้เวลาตั้งแต่ไม่กี่เดือนถึงสองสามปีกว่าจะเห็นผล'},
    ideaEmergingH:{en:'Emerging Growth Watchlist',th:'หุ้นเติบโตแฝงที่น่าจับตา'},
    ideaEmergingLede:{en:'This site has no data on a company’s size or how new its listing is, so it can’t point directly at "the next unicorn". What it can show honestly: among the Growth names already on this site, these are the ones the market is currently pricing at the richest earnings multiple (P/E) — meaning investors are paying the most upfront for future growth that hasn’t shown up in profit yet. That is exactly the profile of a stock with the most room to run if the growth arrives — and the furthest to fall if it doesn’t.',
                      th:'เว็บนี้ไม่มีข้อมูลขนาดบริษัทหรือว่าหุ้นเพิ่งเข้าตลาดมานานแค่ไหน จึงไม่สามารถชี้ตัว "ยูนิคอร์นตัวต่อไป" ได้ตรงๆ สิ่งที่บอกได้อย่างตรงไปตรงมาคือ ในกลุ่มหุ้นเติบโตที่มีอยู่ในเว็บนี้ นี่คือหุ้นที่ตลาดตีมูลค่า (P/E) แพงที่สุดในตอนนี้ ซึ่งหมายความว่านักลงทุนยอมจ่ายล่วงหน้ามากที่สุดสำหรับการเติบโตในอนาคตที่ยังไม่เกิดเป็นกำไรจริง เป็นโปรไฟล์แบบเดียวกับหุ้นที่มีโอกาสวิ่งแรงถ้าการเติบโตมาถึงจริง — และก็ร่วงแรงที่สุดถ้ามันไม่มาถึง'},
    ideaEmergingNoData:{en:'Not enough live fundamental data to build this list right now.',
                         th:'ข้อมูลพื้นฐานสดยังไม่พอสำหรับสร้างรายการนี้ในตอนนี้'},

    /* ---- Round F: Announcement report ---- */
    typeAnnouncement:{en:'Announcement',th:'ประกาศ'},
    annTitle:{en:'Official Announcement',th:'ประกาศจากทีมงาน'},
    annSub:{en:'SPACEZ TERMINAL — Site Notice',th:'SPACEZ TERMINAL — แจ้งให้ทราบ'},
    annTopicLbl:{en:'Topic',th:'หัวข้อประกาศ'},
    annTopicPh:{en:'— Choose a topic —',th:'— เลือกหัวข้อ —'},
    annTopicOtherPh:{en:'Type the topic…',th:'พิมพ์หัวข้อเอง…'},
    annMsgLbl:{en:'Message',th:'ข้อความ'},
    annMsgPh:{en:'Write the announcement text…',th:'พิมพ์เนื้อหาประกาศ…'},
    annFmtHint:{en:'Tip: a blank line starts a new paragraph. Start a line with "- " for a bullet, or "# " for a heading.',
                th:'เคล็ดลับ: เว้นบรรทัดว่าง = ขึ้นย่อหน้าใหม่ · ขึ้นต้นบรรทัดด้วย "- " = หัวข้อย่อยแบบจุด · ขึ้นต้นด้วย "# " = หัวข้อ'},
    annImgLbl:{en:'Attach image(s) / charts (optional)',th:'แนบรูปภาพ / กราฟ (ไม่บังคับ)'},
    annImgHint:{en:'Up to 6 images. Shown full-width in the printed report, in the order added.',
                th:'แนบได้สูงสุด 6 รูป จะแสดงเต็มความกว้างในรายงาน เรียงตามลำดับที่แนบ'},
    annImgRemove:{en:'Remove',th:'ลบ'},
    annEmpty:{en:'Choose a topic and write a message on the left to build the announcement.',
              th:'เลือกหัวข้อและพิมพ์ข้อความทางด้านซ้ายเพื่อสร้างประกาศ'},
    annTplFieldsLbl:{en:'Fill in the details below and let it write the announcement for you.',
                     th:'กรอกรายละเอียดด้านล่าง แล้วให้ระบบช่วยร่างข้อความประกาศให้'},
    annGenerateBtn:{en:'Generate announcement text',th:'สร้างข้อความประกาศอัตโนมัติ'},

    /* ---- Round F: Bubble report ---- */
    typeBubble:{en:'Bubble Report',th:'รายงานฟองสบู่'},
    typeBrief:{en:'Institutional Outlook Brief',th:'บรีฟภาพรวมเชิงสถาบัน'},
    bubbleRepTitle:{en:'Market Bubble / Valuation Risk Report',th:'รายงานความเสี่ยงฟองสบู่ตลาด'},
    bubbleRepSub:{en:'Composite Read Across 5 Live Signals — Not a Timing Signal',th:'สรุปจาก 5 สัญญาณสดของตลาด — ไม่ใช่สัญญาณจับจังหวะซื้อขาย'},
    bubbleRepScoreH:{en:'Bubble Score',th:'คะแนนฟองสบู่'},
    bubbleRepScoreLede:{en:'The average risk reading across the 5 signals below, each scaled 0–100% against its own historical range. A higher score means more of these signals are stretched at once — not a prediction of when, or whether, prices fall.',
                        th:'ค่าเฉลี่ยความเสี่ยงจาก 5 สัญญาณด้านล่าง แต่ละตัวปรับสเกล 0–100% เทียบกับช่วงในอดีตของตัวมันเอง คะแนนยิ่งสูงแปลว่าสัญญาณเหล่านี้ตึงพร้อมกันมากขึ้น ไม่ใช่การทำนายว่าจะร่วงเมื่อไหร่หรือจะร่วงหรือไม่'},
    bubbleRepNoData:{en:'Not enough live data to compute a score right now.',th:'ข้อมูลสดยังไม่พอสำหรับคำนวณคะแนนตอนนี้'},
    bubbleRepIndH:{en:'What It’s Measured From',th:'วัดจากอะไรบ้าง'},
    bubbleRepIndLede:{en:'Five independent signals, each with its own history of showing up before past market stress — none of them, alone or together, is a guaranteed trigger.',
                      th:'5 สัญญาณอิสระต่อกัน แต่ละตัวเคยปรากฏก่อนช่วงตลาดตึงเครียดในอดีต — ไม่มีตัวไหน ไม่ว่าจะดูเดี่ยวหรือรวมกัน ที่ยืนยันได้ว่าจะเกิดขึ้นแน่นอน'},
    colIndicator:{en:'Signal',th:'สัญญาณ'},
    colIndValue:{en:'Current reading',th:'ค่าปัจจุบัน'},
    colIndRisk:{en:'Risk',th:'ความเสี่ยง'},
    colIndMeans:{en:'What it means',th:'ความหมาย'},
    bubbleRepHiLoH:{en:'Today’s High / Low',th:'สูงสุด/ต่ำสุดวันนี้'},
    bubbleRepHiLoLede:{en:'How the score has moved so far today, intraday.',th:'คะแนนเคลื่อนไหวอย่างไรบ้างในวันนี้'},
    bubbleRepHiLoNoData:{en:'Not enough readings captured yet today to chart a high/low.',th:'ยังมีข้อมูลระหว่างวันไม่พอสำหรับกราฟสูงสุด/ต่ำสุด'},
    bubbleRepHigh:{en:'High',th:'สูงสุด'},
    bubbleRepLow:{en:'Low',th:'ต่ำสุด'},
    bubbleRepNow:{en:'Now',th:'ตอนนี้'},
    bubbleRepTierH:{en:'Score Scale',th:'มาตรวัดคะแนน'},
    bubbleRepBurstH:{en:'If a Bubble Like This Bursts',th:'ถ้าฟองสบู่แบบนี้แตก'},
    bubbleRepBurstLede:{en:'This is the historical rotation pattern from past unwinds (2000, 2008, 2022), not a prediction of this specific outcome or its timing. Names below are common real-world examples of each group, not recommendations.',
                        th:'นี่คือรูปแบบการหมุนเงินในอดีตจากการปรับฐานที่ผ่านมา (ปี 2000, 2008, 2022) ไม่ใช่การทำนายว่าจะเกิดผลแบบนี้แน่นอนหรือเมื่อไหร่ ชื่อหุ้นด้านล่างเป็นตัวอย่างที่พบได้จริงของแต่ละกลุ่ม ไม่ใช่คำแนะนำให้ซื้อ'},
    bubbleRepSoldFirstH:{en:'Usually sold first',th:'มักถูกขายก่อน'},
    bubbleRepSoldFirstD:{en:'Richly-valued growth, high-multiple tech, and stocks bought heavily on margin — the same names that led the rally tend to fall the hardest, since their price depended most on optimism continuing.',
                         th:'หุ้นเติบโตที่ตีมูลค่าแพง หุ้นเทคมัลติเปิลสูง และหุ้นที่ซื้อด้วยมาร์จิ้นจำนวนมาก — มักเป็นหุ้นกลุ่มเดียวกับที่นำตลาดขึ้น และมักร่วงแรงที่สุดด้วย เพราะราคาพึ่งพาความหวังที่จะโตต่อเนื่องมากที่สุด'},
    bubbleRepSoldFirstEx:{en:'Example: high-P/E "story" tech, speculative small caps',th:'ตัวอย่าง: หุ้นเทค "เรื่องเล่า" P/E สูง, หุ้นเล็กเก็งกำไร'},
    bubbleRepDefH:{en:'Historically falls less',th:'ในอดีตลงน้อยกว่า'},
    bubbleRepDefD:{en:'Defensive sectors — utilities, healthcare, consumer staples — sell products people need regardless of the economy, so their earnings (and prices) tend to hold up better in a downturn.',
                   th:'กลุ่มป้องกันความเสี่ยง เช่น สาธารณูปโภค สุขภาพ สินค้าอุปโภคบริโภคจำเป็น ขายสินค้าที่คนต้องใช้ไม่ว่าเศรษฐกิจจะเป็นอย่างไร กำไร (และราคาหุ้น) จึงมักทรงตัวได้ดีกว่าช่วงตลาดขาลง'},
    bubbleRepDefEx:{en:'Example sectors: Utilities (XLU), Healthcare (XLV), Consumer Staples (XLP)',th:'ตัวอย่างกลุ่ม: สาธารณูปโภค (XLU), สุขภาพ (XLV), สินค้าจำเป็น (XLP)'},
    bubbleRepSafeH:{en:'Traditional safe havens',th:'สินทรัพย์ปลอดภัยดั้งเดิม'},
    bubbleRepSafeD:{en:'Cash, high-quality government bonds and gold have historically attracted money leaving riskier assets during a sharp unwind — gold in particular has no earnings to disappoint, since it isn’t priced off any company’s results.',
                    th:'เงินสด พันธบัตรรัฐบาลคุณภาพสูง และทองคำ มักเป็นที่พักเงินที่ไหลออกจากสินทรัพย์เสี่ยงในอดีตช่วงตลาดปรับฐานแรง โดยเฉพาะทองคำที่ไม่มีกำไรบริษัทให้ผิดหวัง เพราะไม่ได้ตั้งราคาจากผลประกอบการของบริษัทใดเลย'},
    bubbleRepSafeEx:{en:'Example: gold (GLD), long-term US Treasuries (TLT)',th:'ตัวอย่าง: ทองคำ (GLD), พันธบัตรรัฐบาลสหรัฐฯ ระยะยาว (TLT)'},
    bubbleRepTrendNote:{en:'Where the cycle sits right now, for context alongside the score above:',
                        th:'วัฏจักรตลาดตอนนี้อยู่ช่วงไหน เพื่อประกอบการอ่านคะแนนด้านบน:'},

    /* Round AB: this page had no server gate AND no client-side
       window.__SPZ_TIER() check at all -- the Market Cycle phase and
       Gold verdict classifications ran straight from the live snapshot
       in the browser. The classification rule is now computed server-
       side (see line-qr-worker.js's computeCyclePhaseId/computeGoldVerdict);
       every report type requires the same shared admin key before it will
       render, same as the other admin tools. */
    adminOnly: { en:'This menu is not open for your account. Ask the admin if you need to see it.', th:'เมนูนี้ยังไม่ได้เปิดให้บัญชีของคุณ ถ้าต้องการดู แจ้งแอดมินได้เลย' },
    keyLede: { en:'This report\'s market-cycle and gold-verdict calls are now computed on the server, not in the page you downloaded — enter the same admin key used on Connected Users / Announcements / the Classroom to generate reports.',
               th:'การตัดสินวัฏจักรตลาดและมุมมองทองคำของรายงานนี้ถูกคำนวณบนเซิร์ฟเวอร์แล้ว ไม่ได้คำนวณในหน้าเว็บที่ดาวน์โหลดมาอีกต่อไป — ใส่รหัสแอดมินเดียวกับที่ใช้ในหน้า Connected Users / ประกาศ / ห้องเรียน เพื่อสร้างรายงาน' },
    keyPh: { en:'Admin key', th:'รหัสแอดมิน' },
    keySubmit: { en:'Unlock', th:'ปลดล็อก' },
    keyErrBad: { en:'Incorrect key — try again.', th:'รหัสไม่ถูกต้อง ลองใหม่อีกครั้ง' },
    keyErrNet: { en:'Could not reach the server — try again.', th:'เชื่อมต่อเซิร์ฟเวอร์ไม่สำเร็จ ลองใหม่อีกครั้ง' },
    analysisLoading: { en:'Preparing report…', th:'กำลังเตรียมรายงาน…' },
    retry: { en:'Try again', th:'ลองใหม่' }
  };

  // Round AB: same Worker, same sessionStorage key as Connected Users /
  // Announcements / the Classroom / Control Grid / Quiet Value Scanner --
  // one admin key unlocks all of them.
  var WORKER_BASE = 'https://spacez-line-link.spacezblack.workers.dev';
  var ADMIN_KEY_STORAGE = 'spz_admin_users_key';

  function getAdminKey(){
    try {
      var k = sessionStorage.getItem(ADMIN_KEY_STORAGE) || '';
      if(!k && window.__SPZ_TIER && window.__SPZ_TIER() === 'editor') k = sessionStorage.getItem('spz_editor_code') || '';
      if(!k && window.__SPZ_READKEY) k = window.__SPZ_READKEY();
      return k;
    } catch(e){ return ''; }
  }
  function setAdminKey(k){
    try { sessionStorage.setItem(ADMIN_KEY_STORAGE, k); } catch(e){}
  }
  function clearAdminKey(){
    try { sessionStorage.removeItem(ADMIN_KEY_STORAGE); } catch(e){}
  }

  // analysisCache: null until fetched, then { cyclePhaseId, goldVerdict, goldRateNote }.
  // Every report type gates on this (not just Gold/Market Summary) -- simplest
  // and most consistent with the rest of the page already being labelled
  // "Admin Only", and she already unlocks this same key once per session for
  // the other admin tools anyway.
  var analysisCache = null;
  var analysisLoading = false;
  var analysisErr = null; // null | 'bad' | 'net'

  function fetchPrintReportAnalysis(){
    var key = getAdminKey();
    if(!key) return;
    analysisLoading = true; analysisErr = null;
    renderReport();
    fetch(WORKER_BASE + '/api/printreport/analysis', { headers:{ 'X-Admin-Key': key } })
      .then(function(r){
        if(r.status === 401){ clearAdminKey(); analysisErr = 'bad'; analysisCache = null; analysisLoading = false; renderReport(); return null; }
        if(!r.ok) throw new Error('bad_status');
        return r.json();
      })
      .then(function(data){
        if(!data) return;
        analysisCache = { cyclePhaseId: data.cyclePhaseId || 'mid', goldVerdict: data.goldVerdict || 'mixed', goldRateNote: data.goldRateNote || null };
        analysisLoading = false;
        renderReport();
      })
      .catch(function(){ analysisErr = 'net'; analysisLoading = false; renderReport(); });
  }

  function analysisKeyGateHTML(){
    return '<div class="ewv-keygate">' +
      '<div class="ewv-keygate-icon">' + PR_ICO.key + '</div>' +
      '<p class="ewv-keygate-lede">' + esc(T(UI.keyLede)) + '</p>' +
      '<input type="password" class="ewv-key-input" data-pr-key="input" autocomplete="off" spellcheck="false" placeholder="' + esc(T(UI.keyPh)) + '">' +
      '<button type="button" class="ewv-key-btn" data-pr-key="submit">' + esc(T(UI.keySubmit)) + '</button>' +
      (analysisErr === 'bad' ? '<div class="ewv-key-err">' + esc(T(UI.keyErrBad)) + '</div>' : '') +
    '</div>';
  }

  function analysisNetErrorHTML(){
    return '<div class="ewv-content-err">' +
      '<p>' + esc(T(UI.keyErrNet)) + '</p>' +
      '<button type="button" class="ewv-key-btn" data-pr-key="retry">' + esc(T(UI.retry)) + '</button>' +
    '</div>';
  }

  function submitAnalysisKey(host){
    var input = host && host.querySelector('[data-pr-key="input"]');
    var key = input ? input.value.trim() : '';
    if(!key) return;
    setAdminKey(key);
    fetchPrintReportAnalysis();
  }

  function wireAnalysisGate(host){
    if(!host) return;
    var input = host.querySelector('[data-pr-key="input"]');
    if(input) input.addEventListener('keydown', function(ev){ if(ev.key === 'Enter') submitAnalysisKey(host); });
    var submit = host.querySelector('[data-pr-key="submit"]');
    if(submit) submit.addEventListener('click', function(){ submitAnalysisKey(host); });
    var retry = host.querySelector('[data-pr-key="retry"]');
    if(retry) retry.addEventListener('click', fetchPrintReportAnalysis);
  }

  var sec = null;
  var mode = 'full';               /* 'full' | 'select' */
  var reportType = 'market';       /* 'market' | 'gold' | 'idea' | 'announcement' | 'bubble' -- which report to generate */
  var picked = {};                 /* ticker -> true, used only in 'select' mode */
  var pickQuery = '';              /* live filter text for the ticker search box */
  var styleId = 'formal';          /* fixed -- Round 8: user asked to drop the classic/technical style choices and keep formal only */
  var includeQrPage = true;        /* Round 8: optional final QR/contact page, on by default, user-toggleable */

  /* ---- Round F: Announcement report -- a predefined topic list (chosen from
     a dropdown, with a free-typed "other" escape hatch, same pattern as the
     Journal editor's asset picker), a free-text message and up to 6 attached
     images. Nothing here is persisted anywhere -- like every other report
     type, it only exists for the current print/preview session. */
  var ANNOUNCEMENT_TOPICS = [
    { id:'maintenance', en:'Scheduled maintenance / downtime', th:'ปิดปรับปรุงระบบตามกำหนด' },
    { id:'newfeature',  en:'New feature launch',               th:'เปิดตัวฟีเจอร์ใหม่' },
    { id:'membership',  en:'Membership / pricing update',      th:'ปรับปรุงแพ็กเกจ / ราคาสมาชิก' },
    { id:'riskwarn',    en:'Market risk warning',               th:'เตือนความเสี่ยงตลาด' },
    { id:'holiday',     en:'Market holiday notice',              th:'แจ้งวันหยุดตลาด' },
    { id:'datasource',  en:'Data source change',                th:'เปลี่ยน / ปรับปรุงแหล่งข้อมูล' },
    { id:'bugfix',      en:'Bug fix notice',                     th:'แจ้งแก้ไขข้อบกพร่อง' },
    { id:'event',       en:'Event / livestream announcement',    th:'ประกาศกิจกรรม / ไลฟ์สด' },
    { id:'partnership', en:'Partnership / collaboration',        th:'ความร่วมมือ / พาร์ทเนอร์' },
    { id:'policy',      en:'Policy / terms update',              th:'ปรับปรุงนโยบาย / ข้อกำหนด' },
    { id:'security',    en:'Security notice',                    th:'แจ้งเตือนด้านความปลอดภัย' },
    { id:'newasset',    en:'New market / asset added',           th:'เพิ่มตลาด / สินทรัพย์ใหม่' },
    { id:'promo',       en:'Promotion / discount',               th:'โปรโมชั่น / ส่วนลด' },
    { id:'apology',     en:'Service disruption apology',         th:'ขออภัยเรื่องระบบขัดข้อง' },
    { id:'milestone',   en:'Milestone / thank-you note',         th:'ครบรอบ / ขอบคุณผู้ติดตาม' },
    { id:'general',     en:'General announcement',               th:'ประกาศทั่วไป' },
    { id:'other',       en:'Other (type your own)',              th:'อื่นๆ (พิมพ์เอง)' }
  ];
  var annTopic = '';               /* '' = none chosen yet, else one of ANNOUNCEMENT_TOPICS' ids */
  var annTopicOther = '';          /* free-typed topic text, only used when annTopic === 'other' */
  var annMessage = '';             /* free-text announcement body */
  var annImages = [];              /* data URLs, in attach order, max ANN_MAX_IMAGES */
  var ANN_MAX_IMAGES = 6;

  /* ---- Round J: topic-specific drill-down fields that auto-generate the
     announcement body. Only the highest-value topics get a template; every
     other topic still works exactly as before (free-typed message only).
     annFieldData is keyed by topic id so switching topics and back keeps
     whatever was typed. Nothing here is persisted -- same lifetime as the
     rest of the report builder's state. */
  var ANNOUNCEMENT_TEMPLATES = {
    membership: {
      fields: [
        { key:'packageName',   type:'text', label:{en:'Package / plan name',th:'ชื่อแพ็กเกจ'}, ph:{en:'e.g. Full Access',th:'เช่น Full Access'} },
        { key:'oldPrice',      type:'text', label:{en:'Old price',th:'ราคาเดิม'}, ph:{en:'e.g. 999',th:'เช่น 999'} },
        { key:'newPrice',      type:'text', label:{en:'New price',th:'ราคาใหม่'}, ph:{en:'e.g. 1,299',th:'เช่น 1,299'} },
        { key:'effectiveDate', type:'text', label:{en:'Effective date',th:'มีผลตั้งแต่วันที่'}, ph:{en:'e.g. 1 Oct 2026',th:'เช่น 1 ต.ค. 2569'} },
        { key:'reason',        type:'text', label:{en:'Reason (optional)',th:'เหตุผล (ไม่บังคับ)'}, ph:{en:'e.g. new features added',th:'เช่น เพิ่มฟีเจอร์ใหม่'} }
      ]
    },
    maintenance: {
      fields: [
        { key:'startTime', type:'text', label:{en:'Start date & time',th:'เริ่มวันที่ / เวลา'}, ph:{en:'e.g. 28 Sep 2026, 02:00',th:'เช่น 28 ก.ย. 2569 02:00 น.'} },
        { key:'endTime',   type:'text', label:{en:'Expected end',th:'คาดว่าจะเสร็จ'}, ph:{en:'e.g. 04:00 (same day)',th:'เช่น 04:00 น. วันเดียวกัน'} },
        { key:'scope',     type:'text', label:{en:'What will be affected',th:'ส่วนที่ได้รับผลกระทบ'}, ph:{en:'e.g. login, live price feed',th:'เช่น การเข้าสู่ระบบ, ราคาสด'} }
      ]
    },
    newfeature: {
      fields: [
        { key:'featureName', type:'text',     label:{en:'Feature name',th:'ชื่อฟีเจอร์'}, ph:{} },
        { key:'summary',     type:'textarea', label:{en:'What it does',th:'ทำอะไรได้บ้าง'}, ph:{} },
        { key:'where',       type:'text',     label:{en:'Where to find it',th:'ใช้งานได้ที่ไหน'}, ph:{} }
      ]
    },
    event: {
      fields: [
        { key:'eventName', type:'text', label:{en:'Event name',th:'ชื่องาน'}, ph:{} },
        { key:'dateTime',  type:'text', label:{en:'Date & time',th:'วันและเวลา'}, ph:{} },
        { key:'where',     type:'text', label:{en:'Where (link / platform)',th:'ช่องทาง / ลิงก์'}, ph:{} }
      ]
    }
  };
  var annFieldData = {};            /* topicId -> { fieldKey: value } */

  function annGenerateText(){
    var tpl = ANNOUNCEMENT_TEMPLATES[annTopic];
    if(!tpl) return annMessage;
    var v = annFieldData[annTopic] || {};
    var g = function(k){ return (v[k] || '').trim(); };
    var lang = L();
    var out = '';
    if(annTopic === 'membership'){
      var pkg = g('packageName');
      var pkgName = pkg || (lang === 'th' ? 'แพ็กเกจสมาชิก' : 'the membership plan');
      var oldP = g('oldPrice'), newP = g('newPrice'), eff = g('effectiveDate'), reason = g('reason');
      if(lang === 'th'){
        out = 'ทีมงานขอแจ้งปรับราคา "' + pkgName + '"' +
          (oldP && newP ? ' จากเดิม ' + oldP + ' บาท เป็น ' + newP + ' บาท' : (newP ? ' เป็นราคาใหม่ ' + newP + ' บาท' : '')) +
          (eff ? ' โดยมีผลตั้งแต่วันที่ ' + eff : '') + '\n\n' +
          (reason ? 'เหตุผลของการปรับครั้งนี้: ' + reason + '\n\n' : '') +
          'สมาชิกที่ชำระเงินไว้ก่อนวันที่มีผลจะไม่ได้รับผลกระทบจากการปรับราคานี้ ขอบคุณทุกท่านที่ติดตามและสนับสนุนกันมาโดยตลอด';
      } else {
        out = 'We would like to inform you of a price update for "' + pkgName + '"' +
          (oldP && newP ? ', from ' + oldP + ' to ' + newP : (newP ? ' to ' + newP : '')) +
          (eff ? ', effective ' + eff : '') + '.\n\n' +
          (reason ? 'Reason for this update: ' + reason + '.\n\n' : '') +
          'Members who have already paid before the effective date will not be affected by this change. Thank you for your continued support.';
      }
    } else if(annTopic === 'maintenance'){
      var start = g('startTime'), end = g('endTime'), scope = g('scope');
      if(lang === 'th'){
        out = 'ระบบจะปิดปรับปรุงชั่วคราว' + (start ? ' เริ่มตั้งแต่ ' + start : '') + (end ? ' และคาดว่าจะแล้วเสร็จภายใน ' + end : '') + '\n\n' +
          (scope ? 'ในช่วงเวลาดังกล่าว ท่านอาจไม่สามารถใช้งาน: ' + scope + '\n\n' : '') +
          'ขออภัยในความไม่สะดวกที่อาจเกิดขึ้น และขอบคุณที่ให้ความเข้าใจ';
      } else {
        out = 'The system will undergo scheduled maintenance' + (start ? ' starting ' + start : '') + (end ? ', expected to finish by ' + end : '') + '.\n\n' +
          (scope ? 'During this time, the following may be unavailable: ' + scope + '.\n\n' : '') +
          'We apologize for any inconvenience and appreciate your understanding.';
      }
    } else if(annTopic === 'newfeature'){
      var fname = g('featureName'), summary = g('summary'), where = g('where');
      if(lang === 'th'){
        out = (fname ? 'ขอแนะนำฟีเจอร์ใหม่: "' + fname + '"\n\n' : 'ขอแนะนำฟีเจอร์ใหม่\n\n') +
          (summary ? summary + '\n\n' : '') +
          (where ? 'สามารถเริ่มใช้งานได้ที่: ' + where : '');
      } else {
        out = (fname ? 'Introducing a new feature: "' + fname + '"\n\n' : 'Introducing a new feature\n\n') +
          (summary ? summary + '\n\n' : '') +
          (where ? 'You can start using it here: ' + where : '');
      }
    } else if(annTopic === 'event'){
      var ename = g('eventName'), dt = g('dateTime'), ewhere = g('where');
      if(lang === 'th'){
        out = (ename ? 'ขอเชิญร่วมกิจกรรม "' + ename + '"' : 'ขอเชิญร่วมกิจกรรมพิเศษ') +
          (dt ? ' ในวันที่ ' + dt : '') + '\n\n' +
          (ewhere ? 'ช่องทางเข้าร่วม: ' + ewhere : '');
      } else {
        out = (ename ? 'You’re invited to "' + ename + '"' : 'You’re invited to a special event') +
          (dt ? ' on ' + dt : '') + '.\n\n' +
          (ewhere ? 'Join here: ' + ewhere : '');
      }
    }
    return out.trim();
  }

  /* ---- Round 10: shared beginner glossary -- exposed on window so the
     separate Compare Stocks report module (its own scope, its own i18n
     system) can render the exact same term list without duplicating the
     copy. Kept short and print-friendly; the full essay-length versions
     of these definitions already live in the on-site Learn glossary. ---- */
  if(!window.__SPZ_GLOSSARY){
    window.__SPZ_GLOSSARY = [
      { en:{t:'P/E — Price to Earnings', d:'Share price divided by profit per share. A rough answer to "how many years of today\'s profit am I paying for". Only meaningful compared with other companies in the same industry.'},
        th:{t:'P/E — ราคาต่อกำไร', d:'ราคาหุ้นหารด้วยกำไรต่อหุ้น บอกคร่าวๆ ว่า "จ่ายเงินซื้อกำไรล่วงหน้ากี่ปี" มีความหมายก็ต่อเมื่อเทียบกับบริษัทในอุตสาหกรรมเดียวกัน'} },
      { en:{t:'ROE — Return on Equity', d:'Net profit divided by shareholders\' equity. Shows how efficiently a company turns the money shareholders put in into profit — higher is generally better, but check debt levels too.'},
        th:{t:'ROE — ผลตอบแทนต่อส่วนของผู้ถือหุ้น', d:'กำไรสุทธิหารด้วยส่วนของผู้ถือหุ้น บอกว่าบริษัทใช้เงินทุนของผู้ถือหุ้นสร้างกำไรได้มีประสิทธิภาพแค่ไหน ยิ่งสูงยิ่งดี แต่ควรดูระดับหนี้ประกอบด้วย'} },
      { en:{t:'D/E — Debt to Equity', d:'Total debt divided by shareholders\' equity. Below 1.0x is generally conservative; above 2.0x means the business leans heavily on borrowed money and is more fragile in downturns.'},
        th:{t:'D/E — หนี้สินต่อทุน', d:'หนี้สินรวมหารด้วยส่วนของผู้ถือหุ้น ต่ำกว่า 1.0 เท่า ถือว่าระมัดระวัง สูงกว่า 2.0 เท่า แปลว่าธุรกิจพึ่งพาเงินกู้มาก และเปราะบางกว่าในช่วงเศรษฐกิจไม่ดี'} },
      { en:{t:'P/B — Price to Book', d:'Share price divided by book (accounting) value per share. Below 1.0x can mean the market thinks the assets are overstated or troubled; well above 1.0x is normal for profitable, asset-light businesses.'},
        th:{t:'P/B — ราคาต่อมูลค่าทางบัญชี', d:'ราคาหุ้นหารด้วยมูลค่าทางบัญชีต่อหุ้น ต่ำกว่า 1.0 เท่า อาจแปลว่าตลาดมองว่าสินทรัพย์ตีมูลค่าสูงเกินจริงหรือมีปัญหา ส่วนธุรกิจที่กำไรดีและใช้สินทรัพย์น้อยมักมีค่านี้สูงกว่า 1.0 เท่าเป็นปกติ'} },
      { en:{t:'RSI — Relative Strength Index', d:'A 0–100 momentum gauge. Above 70 is usually read as overbought, below 30 as oversold — a stretch warning, not a guaranteed reversal.'},
        th:{t:'RSI — ดัชนีความแข็งแกร่งสัมพัทธ์', d:'มาตรวัดโมเมนตัมตั้งแต่ 0–100 เกิน 70 มักตีความว่าซื้อมากเกินไป ต่ำกว่า 30 คือขายมากเกินไป เป็นสัญญาณเตือนว่าตึงเกินไป ไม่ใช่การยืนยันว่าจะกลับตัวแน่นอน'} },
      { en:{t:'Moving Average (MA50 / MA200)', d:'The average price over the last 50 or 200 trading days, smoothing out daily noise. Price above its 200-day average is the textbook definition of an uptrend; a 50-day average crossing above the 200-day is called a "golden cross".'},
        th:{t:'เส้นค่าเฉลี่ยเคลื่อนที่ (MA50 / MA200)', d:'ราคาเฉลี่ยของ 50 หรือ 200 วันทำการล่าสุด ช่วยกรองความผันผวนรายวันออก ราคาที่อยู่เหนือเส้น 200 วันถือเป็นขาขึ้นตามตำรา ส่วนเส้น 50 วันตัดขึ้นเหนือเส้น 200 วันเรียกว่า "โกลเด้นครอส"'} },
      { en:{t:'DXY — US Dollar Index', d:'Measures the dollar against a basket of major currencies. Gold and DXY usually move opposite each other, since gold is priced in dollars worldwide.'},
        th:{t:'DXY — ดัชนีค่าเงินดอลลาร์', d:'วัดค่าเงินดอลลาร์เทียบกับตะกร้าสกุลเงินหลัก ทองคำกับ DXY มักเคลื่อนไหวสวนทางกัน เพราะทองคำตั้งราคาเป็นดอลลาร์ทั่วโลก'} },
      { en:{t:'Real Yield vs. Nominal Yield', d:'The nominal yield is the interest rate printed on a bond. The real yield subtracts expected inflation from it. Gold competes with the real yield, since gold pays no interest at all.'},
        th:{t:'ดอกเบี้ยที่แท้จริง เทียบ ดอกเบี้ยตัวเงิน', d:'ดอกเบี้ยตัวเงินคืออัตราที่ระบุบนพันธบัตร ส่วนดอกเบี้ยที่แท้จริงคือดอกเบี้ยตัวเงินหักด้วยเงินเฟ้อที่คาดการณ์ไว้ ทองคำแข่งขันกับดอกเบี้ยที่แท้จริงโดยตรง เพราะทองคำไม่มีดอกเบี้ยจ่ายเลย'} },
      { en:{t:'Yield Curve (10Y–3M)', d:'The gap between the 10-year and 3-month US Treasury yields. A positive gap is normal; a negative (inverted) gap has historically preceded most US recessions, often by a year or more.'},
        th:{t:'เส้นอัตราผลตอบแทน (10ปี−3เดือน)', d:'ส่วนต่างระหว่างผลตอบแทนพันธบัตรสหรัฐอายุ 10 ปี กับ 3 เดือน ปกติจะเป็นบวก ถ้าติดลบ (กลับหัว) ในอดีตมักเกิดก่อนภาวะถดถอยของสหรัฐฯ ล่วงหน้าเป็นปีหรือมากกว่านั้น'} },
      { en:{t:'VIX & Safe-Haven Demand', d:'The VIX tracks expected S&P 500 volatility and is nicknamed the "fear gauge". When it rises sharply, investors often rotate into safe havens — gold, the dollar, long government bonds — at the expense of riskier assets.'},
        th:{t:'VIX และแรงซื้อสินทรัพย์ปลอดภัย', d:'VIX วัดความผันผวนที่คาดการณ์ไว้ของ S&P 500 มีชื่อเล่นว่า "ดัชนีความกลัว" เมื่อ VIX พุ่งขึ้นแรง นักลงทุนมักย้ายเงินเข้าสินทรัพย์ปลอดภัย เช่น ทองคำ ดอลลาร์ พันธบัตรรัฐบาลระยะยาว โดยแลกกับสินทรัพย์เสี่ยง'} }
    ];
  }

  var PR_SITE_URL = 'https://terminal.spacezblack.workers.dev/';
  var PR_IG_URL = 'https://www.instagram.com/spczterminal';
  var PR_FB_URL = 'https://www.facebook.com/share/1GBykHfZ1V/?mibextid=wwXIfr';
  var PR_IG_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.3" cy="6.7" r="1.1" fill="currentColor" stroke="none"/></svg>';
  var PR_FB_ICON = '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M14.5 8.5H17V5h-2.5C11.6 5 10 6.6 10 9.2V11H8v3.5h2V21h3.5v-6.5H16l.6-3.5h-3.1V9.4c0-.6.3-.9 1-.9z"/></svg>';

  function allStocks(){
    var dir = window.__SPZ_DIR || {};
    var cats = [['value', UI.catValue], ['growth', UI.catGrowth], ['dividend', UI.catDividend]];
    var out = [];
    for(var i = 0; i < cats.length; i++){
      var list = dir[cats[i][0]] || [];
      for(var j = 0; j < list.length; j++) out.push({ cat:cats[i][0], catLabel:cats[i][1], s:list[j] });
    }
    return out;
  }

  function liveRow(ticker){
    try {
      var snap = window.__SPZ_LIVE && window.__SPZ_LIVE.snapshot && window.__SPZ_LIVE.snapshot();
      var r = snap && snap.stocks && snap.stocks[ticker];
      if(r && isNum(r.price)) return { price:r.price, chg:isNum(r.chg_pct) ? r.chg_pct : null };
    } catch(e){}
    return null;
  }

  function fmtPx(v){
    if(!isNum(v)) return '—';
    var d = v >= 1000 ? 0 : 2;
    return v.toLocaleString('en-US', { minimumFractionDigits:d, maximumFractionDigits:d });
  }
  function fmtChg(v){
    if(!isNum(v)) return '—';
    return (v >= 0 ? '+' : '') + v.toFixed(2) + '%';
  }
  function chgCls(v){ return isNum(v) ? (v >= 0 ? 'pr-up' : 'pr-down') : ''; }

  /* ---- Round 8: real charts + fund-flow + regime, all read live from the
     same window.__SPZ_LIVE snapshot every other screen already uses (which
     carries the full data/market.json, including 2yrs of daily closes per
     ticker under snap.charts.cal[row.cal] + snap.stocks[tk].c, and the
     sector/asset flow + regime blocks). No invented numbers. ---- */
  function stockDailySeries(snap, tk, lookback){
    if(!snap || !snap.stocks || !snap.charts || !snap.charts.cal) return null;
    var row = snap.stocks[tk];
    if(!row || !row.c || !row.cal || !snap.charts.cal[row.cal]) return null;
    var days = snap.charts.cal[row.cal].split(',');
    var raw = row.c.split(',');
    var dates = [], vals = [];
    for(var i = 0; i < raw.length && i < days.length; i++){
      if(raw[i] === '') continue;
      var v = parseFloat(raw[i]);
      if(!(v > 0)) continue;
      dates.push(days[i]); vals.push(v);
    }
    if(lookback && dates.length > lookback){
      dates = dates.slice(dates.length - lookback);
      vals = vals.slice(vals.length - lookback);
    }
    return dates.length >= 2 ? { dates:dates, vals:vals } : null;
  }

  function sparkChartSVG(vals, opts){
    opts = opts || {};
    var w = opts.w || 640, h = opts.h || 108, pad = 3;
    if(!vals || vals.length < 2) return '';
    var min = Math.min.apply(null, vals), max = Math.max.apply(null, vals);
    if(min === max){ min -= 1; max += 1; }
    var n = vals.length;
    var pts = [];
    for(var i = 0; i < n; i++){
      var x = pad + (i / (n - 1)) * (w - pad * 2);
      var y = pad + (1 - (vals[i] - min) / (max - min)) * (h - pad * 2);
      pts.push(x.toFixed(1) + ',' + y.toFixed(1));
    }
    var lineD = 'M' + pts.join(' L');
    var areaD = lineD + ' L' + (w - pad).toFixed(1) + ',' + (h - pad).toFixed(1) +
      ' L' + pad.toFixed(1) + ',' + (h - pad).toFixed(1) + ' Z';
    var up = vals[vals.length - 1] >= vals[0];
    var color = opts.autoColor ? (up ? '#0a7f45' : '#c81e4a') : (opts.color || '#161616');
    var fill = opts.autoColor ? (up ? 'rgba(10,127,69,.08)' : 'rgba(200,30,74,.08)') : (opts.fill || 'rgba(22,22,22,.05)');
    return '<svg viewBox="0 0 ' + w + ' ' + h + '" width="100%" height="' + h + '" preserveAspectRatio="none" class="pr-chart-svg">' +
      '<path d="' + areaD + '" fill="' + fill + '" stroke="none"></path>' +
      '<path d="' + lineD + '" fill="none" stroke="' + color + '" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"></path>' +
      '</svg>';
  }

  function chartBlockHTML(label, series, opts){
    if(!series) return '';
    var svg = sparkChartSVG(series.vals, opts);
    if(!svg) return '';
    var first = series.vals[0], last = series.vals[series.vals.length - 1];
    var chg = first ? ((last - first) / first * 100) : 0;
    return '<div class="pr-chart-block">' +
      '<div class="pr-chart-label"><span>' + esc(label) + '</span>' +
        '<span class="' + (chg >= 0 ? 'pr-up' : 'pr-down') + '">' + (chg >= 0 ? '+' : '') + chg.toFixed(1) + '%</span>' +
      '</div>' +
      svg +
      '<div class="pr-chart-axis"><span>' + esc(series.dates[0]) + '</span><span>' + esc(series.dates[series.dates.length - 1]) + '</span></div>' +
    '</div>';
  }

  function marketChartHTML(){
    var snap; try { snap = window.__SPZ_LIVE && window.__SPZ_LIVE.snapshot(); } catch(e){}
    var series = stockDailySeries(snap, 'SPY', 252);
    if(!series) return '';
    return chartBlockHTML(T(UI.chartSpy), series, { autoColor:true });
  }

  function regimeHTML(){
    var snap; try { snap = window.__SPZ_LIVE && window.__SPZ_LIVE.snapshot(); } catch(e){}
    var r = snap && snap.regime, m = snap && snap.macro;
    if(!r && !m) return '';
    var items = [];
    if(r && isNum(r.breadth_200)) items.push([T(UI.regBreadth), r.breadth_200.toFixed(0) + '%']);
    if(m && isNum(m.vix)) items.push(['VIX', m.vix.toFixed(1)]);
    if(r && isNum(r.curve_10y_3m)) items.push([T(UI.regCurve), (r.curve_10y_3m >= 0 ? '+' : '') + r.curve_10y_3m.toFixed(2)]);
    if(m && isNum(m.us10y)) items.push([T(UI.reg10y), m.us10y.toFixed(2) + '%']);
    if(!items.length) return '';
    var cells = items.map(function(it){
      return '<div class="pr-regime-cell"><div class="pr-regime-lbl">' + esc(it[0]) + '</div><div class="pr-regime-val">' + esc(it[1]) + '</div></div>';
    }).join('');
    return '<div class="pr-regime-strip">' + cells + '</div>';
  }

  function flowRowsHTML(){
    var snap; try { snap = window.__SPZ_LIVE && window.__SPZ_LIVE.snapshot(); } catch(e){}
    var sectors = (snap && snap.flows && snap.flows.sector) || [];
    if(!sectors.length) return '';
    var sorted = sectors.slice().sort(function(a,b){ return (b.m1 || 0) - (a.m1 || 0); });
    var maxAbs = Math.max.apply(null, sorted.map(function(s){ return Math.abs(s.m1 || 0); })) || 1;
    var rows = sorted.map(function(s){
      var pctv = s.m1 || 0;
      var wpct = Math.min(100, Math.abs(pctv) / maxAbs * 100);
      var cls = pctv >= 0 ? 'pr-flow-up' : 'pr-flow-dn';
      var name = esc(T({ en:s.en, th:s.th }));
      return '<div class="pr-flow-row">' +
        '<div class="pr-flow-name">' + name + '</div>' +
        '<div class="pr-flow-bar-wrap"><div class="pr-flow-bar ' + cls + '" style="width:' + wpct.toFixed(0) + '%"></div></div>' +
        '<div class="pr-flow-val ' + (pctv >= 0 ? 'pr-up' : 'pr-down') + '">' + (pctv >= 0 ? '+' : '') + pctv.toFixed(1) + '%</div>' +
      '</div>';
    }).join('');
    return '<div class="pr-flow-note">' + esc(T(UI.flowNote)) + '</div><div class="pr-flow-wrap">' + rows + '</div>';
  }

  function singleStockDeepDive(tk){
    var snap; try { snap = window.__SPZ_LIVE && window.__SPZ_LIVE.snapshot(); } catch(e){}
    var row = snap && snap.stocks && snap.stocks[tk];
    var series = stockDailySeries(snap, tk, 252);
    var chart = series ? chartBlockHTML(tk, series, { autoColor:true }) : '';

    var sectorFlow = null;
    if(row && row.sector && snap && snap.flows && snap.flows.sector){
      var wanted = String(row.sector).toLowerCase();
      for(var i = 0; i < snap.flows.sector.length; i++){
        if((snap.flows.sector[i].en || '').toLowerCase() === wanted){ sectorFlow = snap.flows.sector[i]; break; }
      }
    }

    var why = [];
    try {
      if(window.__SPZ_RANK && window.__SPZ_WHY){
        var ranked = window.__SPZ_RANK({}) || [];
        for(var j = 0; j < ranked.length; j++){
          if(ranked[j].s && ranked[j].s.tk === tk){ why = window.__SPZ_WHY(ranked[j]) || []; break; }
        }
      }
    } catch(e){}

    var bits = [];
    if(row){
      if(isNum(row.m1)) bits.push(T(UI.dd1m) + ' ' + (row.m1 >= 0 ? '+' : '') + row.m1.toFixed(1) + '%');
      if(isNum(row.m3)) bits.push(T(UI.dd3m) + ' ' + (row.m3 >= 0 ? '+' : '') + row.m3.toFixed(1) + '%');
      if(isNum(row.rsi)) bits.push('RSI ' + row.rsi.toFixed(0));
      if(row.above_ma200 !== undefined) bits.push(row.above_ma200 ? T(UI.ddAboveMA) : T(UI.ddBelowMA));
    }
    if(sectorFlow && isNum(sectorFlow.m1)){
      bits.push(T(UI.ddSector) + ' (' + T({ en:sectorFlow.en, th:sectorFlow.th }) + ') ' +
        (sectorFlow.m1 >= 0 ? T(UI.ddInflow) : T(UI.ddOutflow)) + ' ' + (sectorFlow.m1 >= 0 ? '+' : '') + sectorFlow.m1.toFixed(1) + '%');
    }
    if(why.length) bits.push(why.join(' · '));
    var narrative = bits.length ? bits.join('  —  ') : T(UI.ddNoData);

    return '<div class="pr-sec-h">' + esc(tk) + ' ' + esc(T(UI.ddHeading)) + '</div>' +
      chart +
      '<div class="pr-dd-narrative">' + esc(narrative) + '</div>';
  }

  function topPicks(n){
    if(!window.__SPZ_RANK) return [];
    try {
      var out = window.__SPZ_RANK({}) || [];
      return out.slice(0, n || 6);
    } catch(e){ return []; }
  }

  function tapeHTML(){
    var rows = (window.__SPZ_HOOKS && window.__SPZ_HOOKS.tickers) || [];
    if(!rows.length) return '<div class="pr-empty">' + esc(T({en:'No ticker data yet.',th:'ยังไม่มีข้อมูลราคา'})) + '</div>';
    var out = '<div class="pr-tape">';
    for(var i = 0; i < rows.length; i++){
      var r = rows[i], sym = r[0], px = r[1], pct = r[2], up = r[3];
      out += '<div class="pr-tape-i"><b>' + esc(sym) + '</b>' +
        (isNum(px) ? fmtPx(px) + ' · ' : '') +
        '<span class="' + (up ? 'pr-up' : 'pr-down') + '">' + (up ? '▲' : '▼') + ' ' +
        esc(String(pct).replace(/^[+-]/, '')) + '</span></div>';
    }
    return out + '</div>';
  }

  function picksHTML(){
    var picks = topPicks(6);
    if(!picks.length) return '<div class="pr-empty">' + esc(T({en:'Ranking engine not ready yet — open Stock Picks once, then come back.',th:'เครื่องมือจัดอันดับยังไม่พร้อม ลองเปิดหน้า Stock Picks ก่อนแล้วค่อยกลับมา'})) + '</div>';
    var rows = '';
    for(var i = 0; i < picks.length; i++){
      var r = picks[i], s = r.s, live = liveRow(s.tk);
      var why = [];
      try { why = window.__SPZ_WHY ? window.__SPZ_WHY(r) : []; } catch(e){}
      rows += '<tr>' +
        '<td><span class="pr-tk">' + esc(s.tk) + '</span><br><span class="pr-nm">' + esc(T(s.nm)) + '</span></td>' +
        '<td>' + fmtPx(live ? live.price : null) + '</td>' +
        '<td class="' + chgCls(live ? live.chg : null) + '">' + fmtChg(live ? live.chg : null) + '</td>' +
        '<td class="pr-score">' + Math.round(r.total) + '/100</td>' +
        '<td class="pr-why">' + esc(why.join(' · ')) + '</td>' +
      '</tr>';
    }
    return '<table class="pr-table"><thead><tr>' +
      '<th>' + esc(T(UI.colTk)) + '</th><th>' + esc(T(UI.colPx)) + '</th><th>' + esc(T(UI.colChg)) + '</th>' +
      '<th>' + esc(T(UI.colScore)) + '</th><th>' + esc(T(UI.colWhy)) + '</th>' +
      '</tr></thead><tbody>' + rows + '</tbody></table>';
  }

  function dirRows(list){
    var rows = '';
    for(var i = 0; i < list.length; i++){
      var s = list[i].s, live = liveRow(s.ticker);
      rows += '<tr>' +
        '<td><span class="pr-tk">' + esc(s.ticker) + '</span><br><span class="pr-nm">' + esc(T({en:s.name_en, th:s.name_th})) + '</span></td>' +
        '<td>' + fmtPx(live ? live.price : null) + '</td>' +
        '<td class="' + chgCls(live ? live.chg : null) + '">' + fmtChg(live ? live.chg : null) + '</td>' +
        '<td>' + esc(s.pe || '—') + '</td>' +
        '<td>' + esc(s.div || s.div_en || '—') + '</td>' +
        '<td>' + esc(s.roe || '—') + '</td>' +
        '<td>' + esc(s.de_ratio || '—') + '</td>' +
        '<td>' + esc(s.net_margin ? s.net_margin + '%' : '—') + '</td>' +
        '<td>' + esc(s.pb_ratio || '—') + '</td>' +
      '</tr>';
    }
    return rows;
  }

  function dirTableHead(catLabel){
    /* the category name (Value/Growth/Dividend) is folded into <thead> itself,
       as its own full-width row, rather than a sibling div above the table --
       a <thead> is guaranteed to repeat on every printed page a long table
       spans, so this is what keeps a reader oriented ("still Dividend stocks")
       after a page break, instead of just bare column headers. */
    var catRow = catLabel ? ('<tr><th colspan="9" class="pr-cat-th">' + esc(catLabel) + '</th></tr>') : '';
    return catRow + '<tr><th>' + esc(T(UI.colTk)) + '</th><th>' + esc(T(UI.colPx)) + '</th><th>' + esc(T(UI.colChg)) + '</th>' +
      '<th>' + esc(T(UI.colPe)) + '</th><th>' + esc(T(UI.colDiv)) + '</th><th>' + esc(T(UI.colRoe)) + '</th>' +
      '<th>' + esc(T(UI.colDe)) + '</th><th>' + esc(T(UI.colMg)) + '</th><th>' + esc(T(UI.colPb)) + '</th></tr>';
  }

  function directoryHTML(){
    var all = allStocks();
    if(mode === 'select'){
      var chosen = all.filter(function(row){ return picked[row.s.ticker]; });
      if(!chosen.length) return '<div class="pr-empty">' + esc(T(UI.none)) + '</div>';
      return '<table class="pr-table"><thead>' + dirTableHead() + '</thead><tbody>' + dirRows(chosen) + '</tbody></table>';
    }
    var cats = ['value', 'growth', 'dividend'], out = '';
    for(var i = 0; i < cats.length; i++){
      var group = all.filter(function(row){ return row.cat === cats[i]; });
      if(!group.length) continue;
      out += '<table class="pr-table"><thead>' + dirTableHead(T(group[0].catLabel)) + '</thead><tbody>' + dirRows(group) + '</tbody></table>';
    }
    return out;
  }

  function serial(){
    if(window.__SPZ_REPORTREF) return window.__SPZ_REPORTREF.forPrintReport(reportType);
    var d = new Date();
    return 'SPZ-' + d.getFullYear() + String(d.getMonth()+1).padStart(2,'0') + String(d.getDate()).padStart(2,'0') +
      '-' + String(d.getHours()).padStart(2,'0') + String(d.getMinutes()).padStart(2,'0');
  }

  function reportHTML(){
    var now = new Date();
    var snap = null;
    try { snap = window.__SPZ_LIVE && window.__SPZ_LIVE.snapshot && window.__SPZ_LIVE.snapshot(); } catch(e){}
    return '<div class="pr-sheet" data-style="' + esc(styleId) + '">' +
      '<div class="pr-head">' +
        '<img class="pr-logo" src="' + PR_LOGO + '" alt="">' +
        '<div class="pr-brand">' + esc(T(UI.brand)) + '</div>' +
        '<div class="pr-title">' + esc(T(UI.title)) + '</div>' +
        '<div class="pr-sub">' + esc(T(UI.sub)) + '</div>' +
        '<div class="pr-meta">' +
          '<span>' + esc(T(UI.generated)) + ': ' + esc(now.toLocaleString(L() === 'th' ? 'th-TH' : 'en-US')) + '</span>' +
          '<span>' + esc(T(UI.asof)) + ': ' + esc(snap && snap.generated_at ? new Date(snap.generated_at).toLocaleString(L() === 'th' ? 'th-TH' : 'en-US') : '—') + '</span>' +
          '<span>' + esc(T(UI.serial)) + ': ' + esc(serial()) + '</span>' +
        '</div>' +
      '</div>' +
      '<div class="pr-sec-h">' + esc(T(UI.tapeH)) + '</div>' +
      tapeHTML() +
      marketChartHTML() +
      regimeHTML() +
      marketCycleHTML() +
      '<div class="pr-sec-h">' + esc(T(UI.picksH)) + '</div>' +
      picksHTML() +
      (function(){
        var pickedTickers = Object.keys(picked).filter(function(k){ return picked[k]; });
        if(mode === 'select' && pickedTickers.length === 1){
          return singleStockDeepDive(pickedTickers[0]);
        }
        var flowBody = flowRowsHTML();
        return flowBody ? ('<div class="pr-sec-h">' + esc(T(UI.flowH)) + '</div>' + flowBody) : '';
      })() +
      '<div class="pr-sec-h">' + esc(T(UI.dirH)) + '</div>' +
      directoryHTML() +
      glossaryHTML() +
      '<div class="pr-foot">' + esc(T(UI.disclaimer)) + '</div>' +
      (function(){
        var pickedTickers = Object.keys(picked).filter(function(k){ return picked[k]; });
        if(mode === 'select' && pickedTickers.length === 1) return technicalChartHTML(pickedTickers[0]);
        return '';
      })() +
      fxGridHTML() +
      qrContactPageHTML() +
    '</div>';
  }

  function pickListHTML(){
    var all = allStocks();
    var q = pickQuery.trim().toLowerCase();
    if(q){
      all = all.filter(function(row){
        var s = row.s;
        var nm = (T({en:s.name_en, th:s.name_th}) || '').toLowerCase();
        return s.ticker.toLowerCase().indexOf(q) !== -1 || nm.indexOf(q) !== -1;
      });
    }
    if(!all.length) return '<div class="pr-empty" style="width:100%;">' + esc(T(UI.noMatch)) + '</div>';
    var out = '';
    for(var i = 0; i < all.length; i++){
      var s = all[i].s;
      out += '<span class="pr-chip' + (picked[s.ticker] ? ' on' : '') + '" data-tk="' + esc(s.ticker) + '" title="' + esc(T({en:s.name_en, th:s.name_th}) || '') + '">' + esc(s.ticker) + '</span>';
    }
    return out;
  }

  function fmtFxRate(n){
    if(n >= 100) return n.toLocaleString(undefined, { maximumFractionDigits:1, minimumFractionDigits:1 });
    if(n >= 1) return n.toFixed(3);
    return n.toFixed(4);
  }

  function fxGridHTML(){
    var snap; try { snap = window.__SPZ_LIVE && window.__SPZ_LIVE.snapshot && window.__SPZ_LIVE.snapshot(); } catch(e){}
    var ccy = snap && snap.ccy;
    if(!ccy) return '';
    var codes = Object.keys(ccy).filter(function(c){ return c !== 'USD' && isNum(ccy[c] && ccy[c].rate); }).sort();
    codes.unshift('USD');
    if(codes.length < 2) return '';
    var cells = codes.map(function(code){
      var c = ccy[code] || {};
      var rate = code === 'USD' ? 1 : c.rate;
      var chg = isNum(c.d1) ? c.d1 : null;
      var chgHTML = chg === null ? '&nbsp;' :
        '<span class="' + (chg >= 0 ? 'pr-up' : 'pr-down') + '">' + (chg >= 0 ? '+' : '') + chg.toFixed(2) + '%</span>';
      return '<div class="pr-fx-cell"><div class="pr-fx-code">' + esc(code) + '</div>' +
        '<div class="pr-fx-rate">' + esc(fmtFxRate(rate)) + '</div>' +
        '<div class="pr-fx-chg">' + chgHTML + '</div></div>';
    }).join('');
    return '<div class="pr-fx-page">' +
      '<div class="pr-sec-h">' + esc(T(UI.fxH)) + '</div>' +
      '<div class="pr-flow-note">' + esc(T(UI.fxNote)) + '</div>' +
      '<div class="pr-fx-grid">' + cells + '</div>' +
      '</div>';
  }

  function sma(vals, period){
    var out = new Array(vals.length).fill(null);
    var sum = 0;
    for(var i = 0; i < vals.length; i++){
      sum += vals[i];
      if(i >= period) sum -= vals[i - period];
      if(i >= period - 1) out[i] = sum / period;
    }
    return out;
  }

  function technicalChartSVG(vals, sma50, sma200){
    var w = 640, h = 160, pad = 4;
    var all = vals.concat(sma50.filter(isNum)).concat(sma200.filter(isNum));
    if(!all.length) return '';
    var min = Math.min.apply(null, all), max = Math.max.apply(null, all);
    if(min === max){ min -= 1; max += 1; }
    var n = vals.length;
    function toXY(i, v){
      var x = pad + (i / (n - 1)) * (w - pad * 2);
      var y = pad + (1 - (v - min) / (max - min)) * (h - pad * 2);
      return x.toFixed(1) + ',' + y.toFixed(1);
    }
    function pathFor(arr){
      var segs = [], cur = [];
      for(var i = 0; i < arr.length; i++){
        if(!isNum(arr[i])){
          if(cur.length > 1) segs.push('M' + cur.join(' L'));
          cur = [];
        } else {
          cur.push(toXY(i, arr[i]));
        }
      }
      if(cur.length > 1) segs.push('M' + cur.join(' L'));
      return segs.join(' ');
    }
    var priceD = pathFor(vals), sma50D = pathFor(sma50), sma200D = pathFor(sma200);
    var svg = '<svg viewBox="0 0 ' + w + ' ' + h + '" width="100%" height="' + h + '" preserveAspectRatio="none" class="pr-chart-svg">';
    if(sma200D) svg += '<path d="' + sma200D + '" fill="none" stroke="#b8860b" stroke-width="1.3" stroke-linejoin="round" stroke-linecap="round"></path>';
    if(sma50D) svg += '<path d="' + sma50D + '" fill="none" stroke="#1d5fbf" stroke-width="1.3" stroke-linejoin="round" stroke-linecap="round"></path>';
    if(priceD) svg += '<path d="' + priceD + '" fill="none" stroke="#161616" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round"></path>';
    svg += '</svg>';
    return svg;
  }

  function technicalChartHTML(tk){
    var snap; try { snap = window.__SPZ_LIVE && window.__SPZ_LIVE.snapshot && window.__SPZ_LIVE.snapshot(); } catch(e){}
    var series = stockDailySeries(snap, tk, 252);
    if(!series || series.vals.length < 60) return '';
    var vals = series.vals;
    var svg = technicalChartSVG(vals, sma(vals, 50), sma(vals, 200));
    if(!svg) return '';
    return '<div class="pr-sec-h">' + esc(tk) + ' — ' + esc(T(UI.techH)) + '</div>' +
      '<div class="pr-chart-block">' + svg +
        '<div class="pr-tech-legend">' +
          '<span class="pr-tech-i"><i style="background:#161616"></i>' + esc(T(UI.techPrice)) + '</span>' +
          '<span class="pr-tech-i"><i style="background:#1d5fbf"></i>' + esc(T(UI.techSma50)) + '</span>' +
          '<span class="pr-tech-i"><i style="background:#b8860b"></i>' + esc(T(UI.techSma200)) + '</span>' +
        '</div>' +
        '<div class="pr-chart-axis"><span>' + esc(series.dates[0]) + '</span><span>' + esc(series.dates[series.dates.length - 1]) + '</span></div>' +
      '</div>';
  }

  function qrContactPageHTML(){
    if(!includeQrPage) return '';
    var svg = '';
    try {
      if(typeof qrcode === 'function'){
        var qr = qrcode(0, 'M');
        qr.addData(PR_SITE_URL);
        qr.make();
        svg = qr.createSvgTag({ cellSize:6, margin:0, scalable:true });
      }
    } catch(e){}
    return '<div class="pr-qr-page">' +
        '<img class="pr-qr-logo" src="' + PR_LOGO + '" alt="">' +
        '<div class="pr-qr-brand">' + esc(T(UI.brand)) + '</div>' +
        '<div class="pr-qr-rule"></div>' +
        '<div class="pr-qr-heading">' + esc(T(UI.qrHeading)) + '</div>' +
        '<div class="pr-qr-sub">' + esc(T(UI.qrSub)) + '</div>' +
        '<div class="pr-qr-code">' + svg + '</div>' +
        '<div class="pr-qr-caption">' + esc(T(UI.qrCaption)) + '</div>' +
        '<div class="pr-qr-url">' + esc(PR_SITE_URL) + '</div>' +
        '<div class="pr-qr-connect-lbl">' + esc(T(UI.qrConnect)) + '</div>' +
        '<div class="pr-qr-contacts">' +
          '<a class="pr-contact-btn" href="' + PR_IG_URL + '" target="_blank" rel="noopener noreferrer">' + PR_IG_ICON + '<span>Instagram</span></a>' +
          '<a class="pr-contact-btn" href="' + PR_FB_URL + '" target="_blank" rel="noopener noreferrer">' + PR_FB_ICON + '<span>Facebook</span></a>' +
        '</div>' +
      '</div>';
  }

  function fmtSigned(v, d){
    if(!isNum(v)) return '—';
    d = d === undefined ? 2 : d;
    return (v >= 0 ? '+' : '') + v.toFixed(d);
  }

  function findAssetRow(list, en){
    for(var i = 0; i < list.length; i++){ if(list[i].en === en) return list[i]; }
    return null;
  }

  /* ---- Round 10: beginner glossary page, shared by both report types ---- */
  function glossaryHTML(){
    var terms = window.__SPZ_GLOSSARY || [];
    if(!terms.length) return '';
    var cells = terms.map(function(g){
      var e = g[L()] || g.en;
      return '<div class="pr-gloss-cell"><div class="pr-gloss-t">' + esc(e.t) + '</div><div class="pr-gloss-d">' + esc(e.d) + '</div></div>';
    }).join('');
    return '<div class="pr-gloss-page">' +
      '<div class="pr-sec-h">' + esc(T(UI.glossaryH)) + '</div>' +
      '<div class="pr-flow-note">' + esc(T(UI.glossaryNote)) + '</div>' +
      '<div class="pr-gloss-grid">' + cells + '</div>' +
    '</div>';
  }

  /* ---- Round 10: Market Cycle section -- reuses the same 4-phase /
     lead-lag framework already published on the on-site Market Outlook
     page, paired with a LIVE phase read computed from snap.regime (not
     the on-site page's own hand-curated "here" field, which is an
     editorial call re-set by hand -- this one recomputes on its own
     every time the report is generated). ---- */
  var CYCLE_PHASES = [
    { id:'early', n:{en:'Early Cycle — Recovery',th:'ต้นวัฏจักร — ฟื้นตัว'},
      lead:{en:['Cyclicals','Consumer discretionary','Financials','Small caps'],th:['หุ้นวัฏจักร','สินค้าฟุ่มเฟือย','การเงิน','หุ้นเล็ก']},
      lag:{en:['Utilities','Consumer staples'],th:['สาธารณูปโภค','สินค้าจำเป็น']} },
    { id:'mid', n:{en:'Mid Cycle — Broad Expansion',th:'กลางวัฏจักร — ขยายตัวกว้าง'},
      lead:{en:['Technology','Industrials','Capital goods','Communication'],th:['เทคโนโลยี','อุตสาหกรรม','สินค้าทุน','สื่อสาร']},
      lag:{en:['Deep cyclicals','Highly leveraged names'],th:['หุ้นวัฏจักรจัด','หุ้นที่หนี้สูงมาก']} },
    { id:'late', n:{en:'Late Cycle — Costs Bite',th:'ปลายวัฏจักร — ต้นทุนเริ่มกัด'},
      lead:{en:['Energy','Materials','Healthcare','Staples'],th:['พลังงาน','วัสดุ','สุขภาพ','สินค้าจำเป็น']},
      lag:{en:['Consumer discretionary','Long-duration growth'],th:['สินค้าฟุ่มเฟือย','หุ้นเติบโตระยะยาวไกล']} },
    { id:'rec', n:{en:'Recession / Contraction Risk',th:'ความเสี่ยงถดถอย / หดตัว'},
      lead:{en:['Utilities','Staples','Healthcare','Quality balance sheets'],th:['สาธารณูปโภค','สินค้าจำเป็น','สุขภาพ','งบดุลแข็งแรง']},
      lag:{en:['Cyclicals','High debt','Unprofitable growth'],th:['หุ้นวัฏจักร','หนี้สูง','หุ้นโตที่ยังขาดทุน']} }
  ];

  function cyclePhaseFor(id){
    for(var i = 0; i < CYCLE_PHASES.length; i++){ if(CYCLE_PHASES[i].id === id) return CYCLE_PHASES[i]; }
    return CYCLE_PHASES[1];
  }

  /* Round AB: the phase CLASSIFICATION (the score/threshold rule that used
     to live here) is now computed server-side -- see analysisCache,
     populated by fetchPrintReportAnalysis(). The driver readouts below are
     unchanged and still built from the public snapshot directly: they're
     just labelled live numbers, nothing secret about displaying them. */
  function cycleSignal(){
    var snap; try { snap = window.__SPZ_LIVE && window.__SPZ_LIVE.snapshot(); } catch(e){}
    var r = snap && snap.regime;
    if(!r || !analysisCache) return null;
    var drivers = [];
    if(isNum(r.cyclical_vs_defensive_1m)){
      drivers.push([T({en:'Cyclicals vs Defensives (1M)',th:'หุ้นวัฏจักร vs ตั้งรับ (1 เดือน)'}), fmtSigned(r.cyclical_vs_defensive_1m, 2) + '%']);
    }
    if(isNum(r.cyclical_vs_defensive_3m)){
      drivers.push([T({en:'Cyclicals vs Defensives (3M)',th:'หุ้นวัฏจักร vs ตั้งรับ (3 เดือน)'}), fmtSigned(r.cyclical_vs_defensive_3m, 2) + '%']);
    }
    if(isNum(r.curve_10y_3m)){
      drivers.push([T(UI.regCurve), fmtSigned(r.curve_10y_3m, 2)]);
    }
    if(isNum(r.breadth_200)){
      drivers.push([T(UI.regBreadth), r.breadth_200.toFixed(0) + '%']);
    }
    return { phaseId:analysisCache.cyclePhaseId, drivers:drivers };
  }

  function marketCycleHTML(){
    var sig = cycleSignal();
    if(!sig) return '';
    var phase = cyclePhaseFor(sig.phaseId);
    var driverCells = sig.drivers.map(function(d){
      return '<div class="pr-regime-cell"><div class="pr-regime-lbl">' + esc(d[0]) + '</div><div class="pr-regime-val">' + esc(d[1]) + '</div></div>';
    }).join('');
    var leadList = T(phase.lead).join(' · '), lagList = T(phase.lag).join(' · ');
    return '<div class="pr-sec-h">' + esc(T(UI.cycleH)) + '</div>' +
      '<div class="pr-flow-note">' + esc(T(UI.cycleNote)) + '</div>' +
      '<div class="pr-cycle-now">' + esc(T(phase.n)) + '</div>' +
      '<div class="pr-regime-strip">' + driverCells + '</div>' +
      '<div class="pr-dd-narrative"><b>' + esc(T(UI.cycleLead)) + ':</b> ' + esc(leadList) + '<br>' +
        '<b>' + esc(T(UI.cycleLag)) + ':</b> ' + esc(lagList) + '</div>';
  }

  /* ---- Round 11: real Gold (GC=F) / DXY (DX-Y.NYB) technical charts --
     market.json carries no daily price history for either (only
     point-in-time summary stats), so this reuses the site's own existing
     Yahoo-Finance-via-CORS-proxy live-fetch module (the same one behind
     the Pro Desk "Real Data" add-on), through window.__SPZ_LIVE.historyOfRaw
     -- the "Raw" variant skips the ticker-mangling yahooSym() transform,
     which would otherwise corrupt "DX-Y.NYB" into an invalid symbol.
     The fetch is async but goldReportHTML() has to return a complete HTML
     string synchronously (for both the on-screen preview and the print
     flow), so results are cached module-side: the first render returns a
     "fetching" placeholder and fires a background fetch; once it
     resolves, renderReport() is called again so the real chart appears
     with no action needed from the user. doPrint() additionally waits
     (bounded) for both fetches before printing the Gold report, so the
     PDF captures the real chart rather than a permanent placeholder. A
     fetch that ultimately fails renders a plain "unavailable" line --
     never a fabricated chart. ---- */

  var PR_SVG = function(d){ return '<svg class="pr-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + '</svg>'; };
  var PR_ICO = {
    print: PR_SVG('<path d="M6 9V3h12v6"/><rect x="3" y="9" width="18" height="9" rx="2"/><path d="M7 14h10v7H7z"/>'),
    line:  PR_SVG('<path d="M21 11.5c0 4.1-4 7.5-9 7.5-.9 0-1.8-.1-2.6-.3L5 21l1.2-3.6C4.2 16.1 3 13.9 3 11.5 3 7.4 7 4 12 4s9 3.4 9 7.5z"/><path d="M8.5 11.5h7"/>'),
    key:   PR_SVG('<circle cx="8" cy="15" r="4"/><path d="M10.8 12.2L20 3"/><path d="M16 7l3 3"/><path d="M14 9l2 2"/>'),
    plus:  PR_SVG('<path d="M12 5v14M5 12h14"/>'),
    minus: PR_SVG('<path d="M5 12h14"/>'),
    fit:   PR_SVG('<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>')
  };
  var histCache = {};   /* sym -> {pending:true} | {series:{dates,vals}} | {failed:true} */

  function rowsToSeries(rows, lookback){
    if(!rows || rows.length < 2) return null;
    var dates = [], vals = [];
    for(var i = 0; i < rows.length; i++){
      if(!isNum(rows[i].c)) continue;
      dates.push(new Date(rows[i].t).toISOString().slice(0, 10));
      vals.push(rows[i].c);
    }
    if(lookback && dates.length > lookback){
      dates = dates.slice(dates.length - lookback);
      vals = vals.slice(vals.length - lookback);
    }
    return dates.length >= 2 ? { dates:dates, vals:vals } : null;
  }

  function getHistoryCached(sym){
    var slot = histCache[sym];
    if(slot) return slot;
    histCache[sym] = slot = { pending:true };
    var live = window.__SPZ_LIVE;
    if(!live || !live.historyOfRaw){ histCache[sym] = { failed:true }; return histCache[sym]; }
    live.historyOfRaw(sym, '1y', '1d').then(function(rows){
      var series = rowsToSeries(rows, 280);
      histCache[sym] = series ? { series:series } : { failed:true };
      renderReport();
    }).catch(function(){
      histCache[sym] = { failed:true };
      renderReport();
    });
    return slot;
  }

  function goldTechChartHTML(sym, titleObj){
    var slot = getHistoryCached(sym);
    var head = '<div class="pr-sec-h">' + esc(T(titleObj)) + '</div>';
    if(slot.failed) return head + '<div class="pr-empty">' + esc(T(UI.goldChartUnavailable)) + '</div>';
    if(!slot.series || slot.series.vals.length < 60) return head + '<div class="pr-empty">' + esc(T(UI.goldChartLoading)) + '</div>';
    var vals = slot.series.vals;
    var svg = technicalChartSVG(vals, sma(vals, 50), sma(vals, 200));
    if(!svg) return head + '<div class="pr-empty">' + esc(T(UI.goldChartUnavailable)) + '</div>';
    return '<div class="pr-keep">' + head +
      '<div class="pr-chart-block">' + svg +
        '<div class="pr-tech-legend">' +
          '<span class="pr-tech-i"><i style="background:#161616"></i>' + esc(T(UI.techPrice)) + '</span>' +
          '<span class="pr-tech-i"><i style="background:#1d5fbf"></i>' + esc(T(UI.techSma50)) + '</span>' +
          '<span class="pr-tech-i"><i style="background:#b8860b"></i>' + esc(T(UI.techSma200)) + '</span>' +
        '</div>' +
        '<div class="pr-chart-axis"><span>' + esc(slot.series.dates[0]) + '</span><span>' + esc(slot.series.dates[slot.series.dates.length - 1]) + '</span></div>' +
      '</div></div>';
  }

  function chartHistoryReady(syms){
    for(var i = 0; i < syms.length; i++){
      var slot = histCache[syms[i]];
      if(!slot || slot.pending) return false;
    }
    return true;
  }

  /* ---- Round 11: quant metrics computed from the same real fetched
     series -- realized volatility, rolling Gold-DXY correlation, and
     Gold-vs-equities relative performance (SPY's series comes from
     market.json's own daily closes, already fetched elsewhere -- no
     extra network call needed for that leg). ---- */
  function logReturns(vals){
    var out = [];
    for(var i = 1; i < vals.length; i++){ if(vals[i - 1] > 0) out.push(Math.log(vals[i] / vals[i - 1])); }
    return out;
  }

  function realizedVolAnn(vals, windowN){
    if(!vals || vals.length < windowN + 1) return null;
    var rets = logReturns(vals.slice(vals.length - (windowN + 1)));
    if(rets.length < windowN * 0.8) return null;
    var mean = rets.reduce(function(a, b){ return a + b; }, 0) / rets.length;
    var variance = rets.reduce(function(a, b){ return a + (b - mean) * (b - mean); }, 0) / Math.max(1, rets.length - 1);
    return Math.sqrt(variance) * Math.sqrt(252) * 100;
  }

  function rollingCorr(a, b, windowN){
    if(!a || !b) return null;
    var n = Math.min(a.length, b.length);
    if(n < windowN + 1) return null;
    var ra = logReturns(a.slice(a.length - (windowN + 1)));
    var rb = logReturns(b.slice(b.length - (windowN + 1)));
    var m = Math.min(ra.length, rb.length);
    if(m < windowN * 0.8) return null;
    ra = ra.slice(ra.length - m); rb = rb.slice(rb.length - m);
    var ma = ra.reduce(function(x, y){ return x + y; }, 0) / m;
    var mb = rb.reduce(function(x, y){ return x + y; }, 0) / m;
    var num = 0, da = 0, db = 0;
    for(var i = 0; i < m; i++){
      num += (ra[i] - ma) * (rb[i] - mb);
      da += (ra[i] - ma) * (ra[i] - ma);
      db += (rb[i] - mb) * (rb[i] - mb);
    }
    if(da === 0 || db === 0) return null;
    return num / Math.sqrt(da * db);
  }

  function totalReturnPct(vals){
    if(!vals || vals.length < 2) return null;
    var start = vals[0], end = vals[vals.length - 1];
    return start > 0 ? (end / start - 1) * 100 : null;
  }

  function goldQuantHTML(){
    var goldSlot = histCache['GC=F'], dxySlot = histCache['DX-Y.NYB'];
    var goldVals = goldSlot && goldSlot.series ? goldSlot.series.vals : null;
    var dxyVals = dxySlot && dxySlot.series ? dxySlot.series.vals : null;
    var snap; try { snap = window.__SPZ_LIVE && window.__SPZ_LIVE.snapshot(); } catch(e){}
    var spySeries = stockDailySeries(snap, 'SPY', 252);
    var spyVals = spySeries ? spySeries.vals : null;

    var cells = [], corr = null;
    var vol20 = realizedVolAnn(goldVals, 20);
    if(isNum(vol20)) cells.push([T({en:'Gold 20D Realized Vol (ann.)',th:'ความผันผวนจริงทองคำ 20 วัน (ต่อปี)'}), vol20.toFixed(1) + '%']);
    corr = rollingCorr(goldVals, dxyVals, 63);
    if(isNum(corr)) cells.push([T({en:'Gold–DXY 3M Correlation',th:'สหสัมพันธ์ทองคำ–DXY 3 เดือน'}), corr.toFixed(2)]);
    var goldRet = totalReturnPct(goldVals), spyRet = totalReturnPct(spyVals);
    if(isNum(goldRet) && isNum(spyRet)) cells.push([T({en:'Gold vs S&P 500 (~1Y)',th:'ทองคำ เทียบ S&P 500 (~1 ปี)'}), fmtSigned(goldRet - spyRet, 1) + '%']);

    if(!cells.length) return '<div class="pr-empty">' + esc(T(UI.goldQuantUnavailable)) + '</div>';

    var cellsHTML = cells.map(function(c){
      return '<div class="pr-regime-cell"><div class="pr-regime-lbl">' + esc(c[0]) + '</div><div class="pr-regime-val">' + esc(c[1]) + '</div></div>';
    }).join('');
    var note = '';
    if(isNum(corr)){
      note = '<div class="pr-dd-narrative" style="margin-top:8px;">' +
        esc(corr <= -0.3 ? T(UI.goldCorrIntact) : (corr >= 0.3 ? T(UI.goldCorrBroken) : T(UI.goldCorrMuted))) +
        '</div>';
    }
    return '<div class="pr-flow-note">' + esc(T(UI.goldQuantNote)) + '</div>' +
      '<div class="pr-regime-strip">' + cellsHTML + '</div>' + note;
  }

  /* ---- Round 10: Gold Analysis Report -- built entirely from data
     already live on this site (snap.flows.asset's "Gold" / "Long
     Treasuries" / "US dollar" rows -- the exact same rows the Risk-On /
     Risk-Off Compass on the Capital Flow page already reads -- plus
     snap.macro.dxy / us10y / us3m / vix and snap.regime). No new data
     source, nothing invented; the forecast section is a transparent,
     rule-based read of those live numbers, not a fixed script, so it
     moves on its own as the numbers move. ---- */
  function goldPriceHTML(){
    var snap; try { snap = window.__SPZ_LIVE && window.__SPZ_LIVE.snapshot(); } catch(e){}
    var list = (snap && snap.flows && snap.flows.asset) || [];
    var g = findAssetRow(list, 'Gold');
    if(!g) return '<div class="pr-empty">' + esc(T({en:'Live gold data not available right now.',th:'ยังไม่มีข้อมูลทองคำสดในตอนนี้'})) + '</div>';
    var ladder = [['1D', g.d1], ['1W', g.w1], ['1M', g.m1], ['3M', g.m3], ['6M', g.m6], ['YTD', g.ytd]];
    var valid = ladder.filter(function(x){ return isNum(x[1]); });
    var maxAbs = Math.max.apply(null, valid.map(function(x){ return Math.abs(x[1]); })) || 1;
    var rows = valid.map(function(x){
      var v = x[1], w = Math.min(100, Math.abs(v) / maxAbs * 100);
      var cls = v >= 0 ? 'pr-flow-up' : 'pr-flow-dn';
      return '<div class="pr-flow-row">' +
        '<div class="pr-flow-name">' + esc(x[0]) + '</div>' +
        '<div class="pr-flow-bar-wrap"><div class="pr-flow-bar ' + cls + '" style="width:' + w.toFixed(0) + '%"></div></div>' +
        '<div class="pr-flow-val ' + (v >= 0 ? 'pr-up' : 'pr-down') + '">' + fmtSigned(v, 1) + '%</div></div>';
    }).join('');
    var cells = [
      [T({en:'Gold futures (USD/oz)',th:'ทองคำฟิวเจอร์ส (ดอลลาร์/ออนซ์)'}), (function(){
        var h = histCache['GC=F'];
        if(h && h.series && h.series.vals.length) return '$' + fmtPx(h.series.vals[h.series.vals.length - 1]);
        getHistoryCached('GC=F'); return '…';
      })()],
      [T({en:'GLD ETF (per share)',th:'กองทุน GLD (ต่อหน่วย)'}), '$' + fmtPx(g.price)],
      ['RSI', isNum(g.rsi) ? g.rsi.toFixed(0) : '—'],
      [T({en:'vs 50D MA',th:'เทียบ MA 50 วัน'}), isNum(g.vs_ma50) ? fmtSigned(g.vs_ma50, 1) + '%' : '—'],
      [T({en:'vs 200D MA',th:'เทียบ MA 200 วัน'}), isNum(g.vs_ma200) ? fmtSigned(g.vs_ma200, 1) + '%' : '—'],
      [T({en:'52W Range Pos.',th:'ตำแหน่งในกรอบ 52 สัปดาห์'}), isNum(g.range_pos) ? g.range_pos.toFixed(0) + '%' : '—']
    ];
    var cellsHTML = cells.map(function(c){
      return '<div class="pr-regime-cell"><div class="pr-regime-lbl">' + esc(c[0]) + '</div><div class="pr-regime-val">' + esc(c[1]) + '</div></div>';
    }).join('');
    return goldTechChartHTML('GC=F', UI.goldChartGoldH) +
      '<div class="pr-flow-note" style="margin-top:10px;">' + esc(T(UI.goldPriceNote)) + '</div>' +
      '<div class="pr-regime-strip">' + cellsHTML + '</div>' +
      (isNum(g.range_pos) ? '<div class="pr-flow-note" style="margin-top:8px;">' + esc(T(range52Note(g))) + '</div>' : '') +
      '<div class="pr-flow-wrap" style="margin-top:12px;">' + rows + '</div>';
  }
  /* 52-week range position = (last close − 52W low close) ÷ (52W high close − 52W low close) × 100 */
  function range52Note(g){
    var p = g.range_pos.toFixed(0);
    var hiTxt = isNum(g.off_high) ? fmtSigned(g.off_high, 1) + '%' : '';
    var loTxt = isNum(g.off_low) ? fmtSigned(g.off_low, 1) + '%' : '';
    return {
      en:'52-week range position ' + p + '% = where the latest GLD close sits between its lowest close (0%) and highest close (100%) of the past year. ' +
         (hiTxt ? 'It is ' + hiTxt + ' from the 52-week high and ' + loTxt + ' above the 52-week low, so it sits near the bottom of the range. ' : '') +
         'Formula: (price − 52W low) ÷ (52W high − 52W low) × 100.',
      th:'ตำแหน่งในกรอบ 52 สัปดาห์ ' + p + '% = ราคาปิดล่าสุดของ GLD อยู่ตรงไหนระหว่างราคาปิดต่ำสุด (0%) กับสูงสุด (100%) ในรอบ 1 ปี ' +
         (hiTxt ? 'ตอนนี้ห่างจุดสูงสุด ' + hiTxt + ' และสูงกว่าจุดต่ำสุด ' + loTxt + ' จึงอยู่ค่อนไปทางล่างของกรอบ ' : '') +
         'สูตร: (ราคา − ต่ำสุด 52 สัปดาห์) ÷ (สูงสุด − ต่ำสุด) × 100'
    };
  }

  /* ---- Round AE: Gold vs other markets (rescaled to 100 + correlation + plain explanation) ---- */
  function relPair(symB){
    var a = histCache['GC=F'], b = histCache[symB];
    if(!a || !b || !a.series || !b.series) return null;
    var mb = {}, i;
    for(i = 0; i < b.series.dates.length; i++) mb[b.series.dates[i]] = b.series.vals[i];
    var d = [], x = [], y = [];
    for(i = 0; i < a.series.dates.length; i++){
      var dt = a.series.dates[i];
      if(isNum(mb[dt])){ d.push(dt); x.push(a.series.vals[i]); y.push(mb[dt]); }
    }
    if(x.length < 60) return null;
    var rx = [], ry = [];
    for(i = 1; i < x.length; i++){ rx.push(x[i] / x[i-1] - 1); ry.push(y[i] / y[i-1] - 1); }
    var n = rx.length, mx = 0, my = 0;
    for(i = 0; i < n; i++){ mx += rx[i]; my += ry[i]; }
    mx /= n; my /= n;
    var sxy = 0, sxx = 0, syy = 0;
    for(i = 0; i < n; i++){ sxy += (rx[i]-mx)*(ry[i]-my); sxx += (rx[i]-mx)*(rx[i]-mx); syy += (ry[i]-my)*(ry[i]-my); }
    var corr = (sxx > 0 && syy > 0) ? sxy / Math.sqrt(sxx * syy) : null;
    return { dates:d, a:x, b:y, corr:corr };
  }
  function relChartSVG(a, b){
    var w = 640, h = 150, pad = 4, n = a.length;
    var na = a.map(function(v){ return v / a[0] * 100; }), nb = b.map(function(v){ return v / b[0] * 100; });
    var all = na.concat(nb), min = Math.min.apply(null, all), max = Math.max.apply(null, all);
    if(min === max){ min -= 1; max += 1; }
    function path(arr){
      return 'M' + arr.map(function(v, i){
        return (pad + i / (n - 1) * (w - pad * 2)).toFixed(1) + ',' + (pad + (1 - (v - min) / (max - min)) * (h - pad * 2)).toFixed(1);
      }).join(' L');
    }
    return '<svg viewBox="0 0 ' + w + ' ' + h + '" width="100%" height="' + h + '" preserveAspectRatio="none" class="pr-chart-svg">' +
      '<path d="' + path(nb) + '" fill="none" stroke="#1d5fbf" stroke-width="1.5" stroke-linejoin="round"></path>' +
      '<path d="' + path(na) + '" fill="none" stroke="#b8860b" stroke-width="1.9" stroke-linejoin="round"></path></svg>';
  }
  function relBlockHTML(sym, titleKey, textKey){
    var slot = getHistoryCached(sym);
    var head = '<div class="pr-rel-h">' + esc(T(UI[titleKey])) + '</div>';
    if(slot.failed) return '<div class="pr-rel">' + head + '<div class="pr-empty">' + esc(T(UI.goldChartUnavailable)) + '</div></div>';
    var pr = relPair(sym);
    if(!pr) return '<div class="pr-rel">' + head + '<div class="pr-empty">' + esc(T(UI.goldChartLoading)) + '</div></div>';
    var c = pr.corr;
    var cTxt = isNum(c) ? (c >= 0 ? '+' : '') + c.toFixed(2) : '—';
    return '<div class="pr-rel">' + head +
      '<div class="pr-chart-block">' + relChartSVG(pr.a, pr.b) +
        '<div class="pr-tech-legend">' +
          '<span class="pr-tech-i"><i style="background:#b8860b"></i>' + esc(T(UI.goldRelGold)) + '</span>' +
          '<span class="pr-tech-i"><i style="background:#1d5fbf"></i>' + esc(T(UI[titleKey]).split(' vs')[1] ? T(UI[titleKey]).replace(/^.*?vs\.?\s*/, '') : '') + '</span>' +
          '<span class="pr-tech-i" style="margin-left:auto;"><b>' + esc(T(UI.goldRelCorr)) + ': ' + esc(cTxt) + '</b></span>' +
        '</div>' +
        '<div class="pr-chart-axis"><span>' + esc(pr.dates[0]) + '</span><span>' + esc(pr.dates[pr.dates.length - 1]) + '</span></div>' +
      '</div>' +
      '<div class="pr-rel-x">' + esc(T(UI[textKey])) + '</div></div>';
  }
  var REL_SYMS = ['DX-Y.NYB', '^TNX', '^GSPC', 'TIP'];
  function goldRelHTML(){
    return '<div class="pr-flow-note">' + esc(T(UI.goldRelNote)) + '</div>' +
      relBlockHTML('DX-Y.NYB', 'goldRelDxy', 'goldRelDxyX') +
      relBlockHTML('^TNX', 'goldRelTnx', 'goldRelTnxX') +
      relBlockHTML('^GSPC', 'goldRelSpx', 'goldRelSpxX') +
      relBlockHTML('TIP', 'goldRelTip', 'goldRelTipX');
  }

  function goldMacroHTML(){
    var snap; try { snap = window.__SPZ_LIVE && window.__SPZ_LIVE.snapshot(); } catch(e){}
    var m = snap && snap.macro, r = snap && snap.regime;
    if(!m) return '';
    var cells = [];
    if(m.dxy && isNum(m.dxy.price)) cells.push(['DXY', m.dxy.price.toFixed(2), isNum(m.dxy.m1) ? (fmtSigned(m.dxy.m1, 1) + '% (1M)') : '']);
    if(m.us10y && isNum(m.us10y.price)) cells.push([T(UI.reg10y), m.us10y.price.toFixed(2) + '%', isNum(m.us10y.m1) ? (fmtSigned(m.us10y.m1, 1) + '% (1M)') : '']);
    if(m.us3m && isNum(m.us3m.price)) cells.push([T({en:'US 3M Yield',th:'ผลตอบแทน 3 เดือนสหรัฐ'}), m.us3m.price.toFixed(2) + '%', '']);
    if(r && isNum(r.curve_10y_3m)) cells.push([T(UI.regCurve), fmtSigned(r.curve_10y_3m, 2), '']);
    var vixV = null;
    if(m){ if(isNum(m.vix)) vixV = m.vix; else if(m.vix && isNum(m.vix.price)) vixV = m.vix.price; }
    if(isNum(vixV)) cells.push(['VIX', vixV.toFixed(1), '']);
    var cellsHTML = cells.map(function(c){
      return '<div class="pr-regime-cell"><div class="pr-regime-lbl">' + esc(c[0]) + '</div><div class="pr-regime-val">' + esc(c[1]) +
        (c[2] ? ('<br><span style="font-size:8.5px;font-weight:400;color:#888;">' + esc(c[2]) + '</span>') : '') + '</div></div>';
    }).join('');
    return goldTechChartHTML('DX-Y.NYB', UI.goldChartDxyH) +
      (cells.length ? ('<div class="pr-flow-note" style="margin-top:10px;">' + esc(T(UI.goldMacroNote)) + '</div>' +
      '<div class="pr-regime-strip">' + cellsHTML + '</div>') : '');
  }

  function goldFlowHTML(){
    var snap; try { snap = window.__SPZ_LIVE && window.__SPZ_LIVE.snapshot(); } catch(e){}
    var list = (snap && snap.flows && snap.flows.asset) || [];
    if(!list.length) return '';
    var wanted = ['Gold', 'Long Treasuries', 'US dollar', 'US tech / Nasdaq', 'Emerging markets', 'US small cap', 'High-yield credit'];
    var rows = wanted.map(function(en){ return findAssetRow(list, en); }).filter(function(row){ return row && isNum(row.m1); });
    if(!rows.length) return '';
    var maxAbs = Math.max.apply(null, rows.map(function(row){ return Math.abs(row.m1); })) || 1;
    var rowsHTML = rows.map(function(row){
      var v = row.m1, w = Math.min(100, Math.abs(v) / maxAbs * 100);
      var cls = v >= 0 ? 'pr-flow-up' : 'pr-flow-dn';
      var name = esc(T({en:row.en, th:row.th}));
      return '<div class="pr-flow-row">' +
        '<div class="pr-flow-name">' + name + '</div>' +
        '<div class="pr-flow-bar-wrap"><div class="pr-flow-bar ' + cls + '" style="width:' + w.toFixed(0) + '%"></div></div>' +
        '<div class="pr-flow-val ' + (v >= 0 ? 'pr-up' : 'pr-down') + '">' + fmtSigned(v, 1) + '%</div></div>';
    }).join('');
    return '<div class="pr-flow-note">' + esc(T(UI.goldFlowNote)) + '</div>' +
      '<div class="pr-flow-wrap">' + rowsHTML + '</div>';
  }

  /* Round AB: the VERDICT and rate-note CLASSIFICATION (the score/
     threshold rule that used to live here) is now computed server-side --
     see analysisCache. Every bullet below is unchanged: generic prose
     built from numbers that are already public in data/market.json (a
     direction like "DXY fell" is visible in the number itself), nothing
     secret about narrating them. */
  function goldForecastHTML(){
    var snap; try { snap = window.__SPZ_LIVE && window.__SPZ_LIVE.snapshot(); } catch(e){}
    var m = snap && snap.macro, r = snap && snap.regime;
    var list = (snap && snap.flows && snap.flows.asset) || [];
    if((!m && !r) || !analysisCache) return '';
    var bullets = [];

    if(m && m.dxy && isNum(m.dxy.m1)){
      var dxyM1 = m.dxy.m1, dxyDown = dxyM1 < 0;
      bullets.push((dxyDown ? '▲ ' : '▼ ') + T({
        en:'DXY has ' + (dxyDown ? 'fallen' : 'risen') + ' ' + Math.abs(dxyM1).toFixed(1) + '% over 1 month — a ' + (dxyDown ? 'weaker' : 'stronger') + ' dollar is typically a ' + (dxyDown ? 'tailwind' : 'headwind') + ' for dollar-priced gold.',
        th:'DXY ' + (dxyDown ? 'อ่อนค่าลง' : 'แข็งค่าขึ้น') + ' ' + Math.abs(dxyM1).toFixed(1) + '% ในรอบ 1 เดือน — ดอลลาร์ที่' + (dxyDown ? 'อ่อนค่า' : 'แข็งค่า') + 'มักเป็น' + (dxyDown ? 'แรงหนุน' : 'แรงกดดัน') + 'ต่อทองคำซึ่งตั้งราคาเป็นดอลลาร์'
      }));
    }
    if(m && m.us10y && isNum(m.us10y.m1) && isNum(m.us10y.price)){
      var y10m1 = m.us10y.m1, y10Down = y10m1 < 0;
      bullets.push((y10Down ? '▲ ' : '▼ ') + T({
        en:'The US 10-year yield is at ' + m.us10y.price.toFixed(2) + '% and has ' + (y10Down ? 'fallen' : 'risen') + ' ' + Math.abs(y10m1).toFixed(1) + '% over the past month — ' + (y10Down ? 'falling yields lower' : 'rising yields raise') + ' the opportunity cost of holding non-yielding gold.',
        th:'ผลตอบแทนพันธบัตรสหรัฐ 10 ปี อยู่ที่ ' + m.us10y.price.toFixed(2) + '% และ' + (y10Down ? 'ลดลง' : 'เพิ่มขึ้น') + ' ' + Math.abs(y10m1).toFixed(1) + '% ในรอบ 1 เดือน — ดอกเบี้ยที่' + (y10Down ? 'ลดลงช่วยลด' : 'เพิ่มขึ้นเพิ่ม') + 'ต้นทุนค่าเสียโอกาสของการถือทองคำที่ไม่มีดอกเบี้ย'
      }));
    }
    var curveInv = r && isNum(r.curve_10y_3m) && r.curve_10y_3m < 0;
    if(r && isNum(r.curve_10y_3m)){
      bullets.push((curveInv ? '▲ ' : '· ') + T({
        en:'The 10Y-3M yield curve is ' + (curveInv ? ('inverted at ' + r.curve_10y_3m.toFixed(2) + ' — historically a recession-risk signal that supports safe-haven demand') : ('positive at +' + r.curve_10y_3m.toFixed(2) + ', a normal shape that does not by itself argue for safe-haven flows')) + '.',
        th:'เส้นอัตราผลตอบแทน 10ปี-3เดือน ' + (curveInv ? ('กลับหัวที่ ' + r.curve_10y_3m.toFixed(2) + ' — ในอดีตเป็นสัญญาณความเสี่ยงถดถอยที่หนุนแรงซื้อสินทรัพย์ปลอดภัย') : ('เป็นบวกที่ +' + r.curve_10y_3m.toFixed(2) + ' รูปทรงปกติ ไม่ได้บ่งชี้แรงซื้อสินทรัพย์ปลอดภัยด้วยตัวเอง'))
      }));
    }
    var vixV = null;
    if(m){ if(isNum(m.vix)) vixV = m.vix; else if(m.vix && isNum(m.vix.price)) vixV = m.vix.price; }
    var vixRow = findAssetRow(list, 'Volatility (VIX)');
    var vixM1 = vixRow && isNum(vixRow.m1) ? vixRow.m1 : null;
    if(isNum(vixV) && isNum(vixM1)){
      bullets.push((vixM1 > 0 ? '▲ ' : '▼ ') + T({
        en:'VIX is at ' + vixV.toFixed(1) + ' and ' + (vixM1 > 0 ? 'rising' : 'falling') + ' (' + fmtSigned(vixM1, 1) + '% over 1 month) — ' + (vixM1 > 0 ? 'a firming fear gauge tends to pull money toward gold' : 'a calming fear gauge tends to reduce urgency for safe havens') + '.',
        th:'VIX อยู่ที่ ' + vixV.toFixed(1) + ' และกำลัง' + (vixM1 > 0 ? 'สูงขึ้น' : 'ลดลง') + ' (' + fmtSigned(vixM1, 1) + '% ในรอบ 1 เดือน) — ' + (vixM1 > 0 ? 'ดัชนีความกลัวที่สูงขึ้นมักดึงเงินเข้าหาทองคำ' : 'ดัชนีความกลัวที่สงบลงมักลดความเร่งด่วนของแรงซื้อสินทรัพย์ปลอดภัย')
      }));
    }
    if(r && isNum(r.cyclical_vs_defensive_1m)){
      var cvd = r.cyclical_vs_defensive_1m, defLead = cvd < 0;
      bullets.push((defLead ? '▲ ' : '▼ ') + T({
        en:'Defensive sectors are ' + (defLead ? 'outperforming' : 'underperforming') + ' cyclicals by ' + Math.abs(cvd).toFixed(1) + '% over 1 month — ' + (defLead ? 'a defensive tilt that usually travels with safe-haven demand' : 'a cyclical tilt that usually travels with risk-on positioning, away from gold') + '.',
        th:'หุ้นกลุ่มตั้งรับ' + (defLead ? 'ทำผลงานดีกว่า' : 'แย่กว่า') + 'หุ้นกลุ่มวัฏจักรอยู่ ' + Math.abs(cvd).toFixed(1) + '% ในรอบ 1 เดือน — ' + (defLead ? 'ภาพตั้งรับแบบนี้มักมาพร้อมแรงซื้อสินทรัพย์ปลอดภัย' : 'ภาพวัฏจักรแบบนี้มักมาพร้อมการเปิดรับความเสี่ยง ซึ่งมักหนีจากทองคำ')
      }));
    }

    var verdict = analysisCache.goldVerdict === 'up' ? T(UI.goldVerdictUp) : (analysisCache.goldVerdict === 'down' ? T(UI.goldVerdictDown) : T(UI.goldVerdictMixed));
    var verdictCls = analysisCache.goldVerdict === 'up' ? 'pr-up' : (analysisCache.goldVerdict === 'down' ? 'pr-down' : '');

    var rateNote = '';
    if(analysisCache.goldRateNote === 'hike'){
      rateNote = '<div class="pr-dd-narrative"><b>' + esc(T(UI.goldRateHikeLbl)) + '</b> ' + esc(T(UI.goldRateHikeNote)) + '</div>';
    } else if(analysisCache.goldRateNote === 'cut'){
      rateNote = '<div class="pr-dd-narrative"><b>' + esc(T(UI.goldRateCutLbl)) + '</b> ' + esc(T(UI.goldRateCutNote)) + '</div>';
    }

    return '<div class="pr-flow-note">' + esc(T(UI.goldForecastLede)) + '</div>' +
      '<div class="pr-cycle-now ' + verdictCls + '">' + esc(verdict) + '</div>' +
      bullets.map(function(b){ return '<div class="pr-dd-narrative" style="margin-top:8px;">' + esc(b) + '</div>'; }).join('') +
      rateNote;
  }

  function goldReportHTML(){
    var now = new Date();
    var snap = null;
    try { snap = window.__SPZ_LIVE && window.__SPZ_LIVE.snapshot && window.__SPZ_LIVE.snapshot(); } catch(e){}
    return '<div class="pr-sheet" data-style="' + esc(styleId) + '">' +
      '<div class="pr-head">' +
        '<img class="pr-logo" src="' + PR_LOGO + '" alt="">' +
        '<div class="pr-brand">' + esc(T(UI.brand)) + '</div>' +
        '<div class="pr-title">' + esc(T(UI.goldTitle)) + '</div>' +
        '<div class="pr-sub">' + esc(T(UI.goldSub)) + '</div>' +
        '<div class="pr-meta">' +
          '<span>' + esc(T(UI.generated)) + ': ' + esc(now.toLocaleString(L() === 'th' ? 'th-TH' : 'en-US')) + '</span>' +
          '<span>' + esc(T(UI.asof)) + ': ' + esc(snap && snap.generated_at ? new Date(snap.generated_at).toLocaleString(L() === 'th' ? 'th-TH' : 'en-US') : '—') + '</span>' +
          '<span>' + esc(T(UI.serial)) + ': ' + esc(serial()) + '</span>' +
        '</div>' +
      '</div>' +
      '<div class="pr-sec-h">' + esc(T(UI.goldPriceH)) + '</div>' +
      goldPriceHTML() +
      '<div class="pr-sec-h">' + esc(T(UI.goldMacroH)) + '</div>' +
      goldMacroHTML() +
      '<div class="pr-sec-h">' + esc(T(UI.goldRelH)) + '</div>' +
      goldRelHTML() +
      '<div class="pr-sec-h">' + esc(T(UI.goldFlowH)) + '</div>' +
      goldFlowHTML() +
      '<div class="pr-sec-h">' + esc(T(UI.goldForecastH)) + '</div>' +
      goldForecastHTML() +
      '<div class="pr-sec-h">' + esc(T(UI.goldQuantH)) + '</div>' +
      goldQuantHTML() +
      '<div class="pr-sec-h">' + esc(T(UI.goldCbH)) + '</div>' +
      '<div class="pr-dd-narrative">' + esc(T(UI.goldCbStructural)) + '</div>' +
      '<div class="pr-sec-h">' + esc(T(UI.goldRiskH)) + '</div>' +
      '<div class="pr-dd-narrative">' + esc(T(UI.goldRisk1)) + '</div>' +
      '<div class="pr-dd-narrative" style="margin-top:8px;">' + esc(T(UI.goldRisk2)) + '</div>' +
      '<div class="pr-dd-narrative" style="margin-top:8px;">' + esc(T(UI.goldRisk3)) + '</div>' +
      '<div class="pr-foot">' + esc(T(UI.disclaimer)) + '</div>' +
      qrContactPageHTML() +
    '</div>';
  }

  /* ---- Round 13: real per-stock fundamentals for the Idea Report -- looks
     a ticker up in window.__SPZ_DIR (the same directory Stock Directory and
     the Market Summary report's Fundamentals Reference table already read)
     and returns its raw record, or null. No new data source. ---- */
  function dirRecordFor(tk){
    var dir = window.__SPZ_DIR || {};
    var cats = ['value', 'growth', 'dividend', 'defensive'];
    for(var c = 0; c < cats.length; c++){
      var list = dir[cats[c]] || [];
      for(var i = 0; i < list.length; i++) if(list[i].ticker === tk) return { s:list[i], cat:cats[c] };
    }
    return null;
  }

  /* the same six columns already used by the Fundamentals Reference table
     (colPe/colDiv/colRoe/colDe/colMg/colPb), rendered here as a compact
     strip so each pick's real numbers sit right under its narrative. */
  function fundMetricsStripHTML(s){
    if(!s) return '';
    var cells = [
      [T(UI.colPe), s.pe || '—'],
      [T(UI.colDiv), s.div || s.div_en || '—'],
      [T(UI.colRoe), s.roe || '—'],
      [T(UI.colDe), s.de_ratio || '—'],
      [T(UI.colMg), s.net_margin ? s.net_margin + '%' : '—'],
      [T(UI.colPb), s.pb_ratio || '—']
    ];
    return '<div class="pr-regime-strip pr-idea-metrics">' + cells.map(function(c){
      return '<div class="pr-regime-cell"><div class="pr-regime-lbl">' + esc(c[0]) + '</div><div class="pr-regime-val">' + esc(c[1]) + '</div></div>';
    }).join('') + '</div>';
  }

  /* a short, plain-language long-term-hold narrative built only from the
     real numbers in the directory record above -- no invented forecast,
     just what the dividend field and the fundamental scores already say. */
  function holdThesisHTML(s){
    if(!s) return '';
    var bits = [];
    var divTxt = s.div || null;
    if(divTxt){
      bits.push(L() === 'th'
        ? 'จ่ายปันผล ' + divTxt + ' ต่อปี — มีกระแสเงินสดกลับมาระหว่างที่ถือยาว แม้ราคาจะยังไม่ขยับตามที่หวัง'
        : 'Pays a ' + divTxt + ' annual dividend — some cash comes back while the position is held, even in a quiet stretch for the price.');
    } else {
      bits.push(L() === 'th'
        ? 'ไม่จ่ายปันผล เพราะเลือกเก็บกำไรไว้ลงทุนต่อเพื่อการเติบโต — เหมาะกับกรอบเวลาที่ยาวขึ้นและรับความผันผวนของราคาได้มากกว่า'
        : 'Pays no dividend — profit is reinvested for growth instead, which suits a longer time horizon and a higher tolerance for price swings.');
    }
    var roeN = parseFloat(s.roe), mgN = parseFloat(s.net_margin), deN = parseFloat(s.de_ratio);
    if(isNum(roeN) && roeN >= 15){
      bits.push(L() === 'th'
        ? 'ROE ' + s.roe + ' สะท้อนว่าบริษัทใช้เงินทุนของผู้ถือหุ้นสร้างกำไรได้อย่างมีประสิทธิภาพ'
        : 'An ROE of ' + s.roe + ' shows the business turns shareholder capital into profit efficiently.');
    }
    if(isNum(mgN) && mgN >= 20){
      bits.push(L() === 'th'
        ? 'มาร์จิ้นสุทธิ ' + s.net_margin + '% ถือว่าหนา ให้พื้นที่รองรับต้นทุนที่อาจเพิ่มขึ้นได้โดยไม่กระทบกำไรมากนัก'
        : 'A ' + s.net_margin + '% net margin leaves room to absorb rising costs without profit collapsing.');
    }
    if(isNum(deN) && deN <= 0.5){
      bits.push(L() === 'th'
        ? 'หนี้สินต่อทุนต่ำ (' + s.de_ratio + ' เท่า) ทำให้บริษัทมีความยืดหยุ่นทางการเงินสูงในช่วงเศรษฐกิจไม่ดี'
        : 'A low debt-to-equity ratio (' + s.de_ratio + 'x) gives the business more room to keep operating through a rough economic stretch.');
    }
    return bits.length ? '<div class="pr-dd-narrative"><b>' + esc(T(UI.ideaHoldLbl)) + ':</b> ' + esc(bits.join(' ')) + '</div>' : '';
  }

  /* the two "when not to sell" lists -- generic, evergreen guidance, not
     tied to any single ticker, so it renders once for the whole report. */
  function dontSellHTML(){
    var fears = [UI.ideaFear1, UI.ideaFear2, UI.ideaFear3, UI.ideaFear4];
    var triggers = [UI.ideaTrigger1, UI.ideaTrigger2, UI.ideaTrigger3, UI.ideaTrigger4];
    var fearsList = '<ul class="pr-idea-list">' + fears.map(function(f){ return '<li>' + esc(T(f)) + '</li>'; }).join('') + '</ul>';
    var trigList = '<ul class="pr-idea-list pr-idea-list-warn">' + triggers.map(function(t){ return '<li>' + esc(T(t)) + '</li>'; }).join('') + '</ul>';
    return '<div class="pr-sec-h">' + esc(T(UI.ideaDontSellH)) + '</div>' +
      '<div class="pr-flow-note">' + esc(T(UI.ideaDontSellLede)) + '</div>' +
      '<div class="pr-idea-dontsell-col"><b>' + esc(T(UI.ideaFearsLbl)) + '</b>' + fearsList + '</div>' +
      '<div class="pr-idea-dontsell-col warn"><b>' + esc(T(UI.ideaTriggersLbl)) + '</b>' + trigList + '</div>';
  }

  /* the Bubble Radar tier legend, word-for-word the same four bands shown
     on the live page (SCALE_TIERS), duplicated here since this print
     module is a separate scope from the Bubble Radar module. */
  function bubbleTierLegendHTML(){
    var rows = [
      ['0–35%', {en:'Low',th:'ต่ำ'}, UI.ideaTierLow],
      ['35–60%', {en:'Moderate',th:'ปานกลาง'}, UI.ideaTierMod],
      ['60–80%', {en:'High',th:'สูง'}, UI.ideaTierHigh],
      ['80–100%', {en:'Very high',th:'สูงมาก'}, UI.ideaTierVHigh]
    ];
    var body = rows.map(function(r){
      return '<tr><td>' + esc(r[0]) + '</td><td>' + esc(T(r[1])) + '</td><td>' + esc(T(r[2])) + '</td></tr>';
    }).join('');
    return '<table class="pr-table pr-idea-tier-table"><thead><tr>' +
        '<th>' + esc(T(UI.ideaTierRangeCol)) + '</th><th>' + esc(T(UI.ideaTierLevelCol)) + '</th><th>' + esc(T(UI.ideaTierMeansCol)) + '</th>' +
      '</tr></thead><tbody>' + body + '</tbody></table>';
  }

  /* honestly-framed "emerging growth" list: real Growth-category names,
     ranked by their real P/E (already in window.__SPZ_DIR) since a richer
     multiple is the one real, non-invented proxy this site's data has for
     "the market is pricing in a lot of future growth it hasn't proven
     yet" -- explicitly NOT a claim about company size or stage, which
     this site has no data on at all. */
  function emergingGrowthHTML(excludeTickers){
    var dir = window.__SPZ_DIR || {};
    var exclude = {};
    (excludeTickers || []).forEach(function(tk){ exclude[tk] = true; });
    var list = (dir.growth || []).filter(function(s){
      return !exclude[s.ticker] && isNum(parseFloat(s.pe));
    });
    list.sort(function(a, b){ return parseFloat(b.pe) - parseFloat(a.pe); });
    list = list.slice(0, 3);
    if(!list.length) return '<div class="pr-empty">' + esc(T(UI.ideaEmergingNoData)) + '</div>';
    var rows = list.map(function(s){
      var live = liveRow(s.ticker);
      return '<tr>' +
        '<td><span class="pr-tk">' + esc(s.ticker) + '</span><br><span class="pr-nm">' + esc(T({en:s.name_en, th:s.name_th})) + '</span></td>' +
        '<td>' + fmtPx(live ? live.price : null) + '</td>' +
        '<td class="' + chgCls(live ? live.chg : null) + '">' + fmtChg(live ? live.chg : null) + '</td>' +
        '<td>' + esc(s.pe || '—') + '</td>' +
        '<td>' + esc(s.roe || '—') + '</td>' +
        '<td>' + esc(s.net_margin ? s.net_margin + '%' : '—') + '</td>' +
      '</tr>';
    }).join('');
    return '<table class="pr-table"><thead><tr>' +
        '<th>' + esc(T(UI.colTk)) + '</th><th>' + esc(T(UI.colPx)) + '</th><th>' + esc(T(UI.colChg)) + '</th>' +
        '<th>' + esc(T(UI.colPe)) + '</th><th>' + esc(T(UI.colRoe)) + '</th><th>' + esc(T(UI.colMg)) + '</th>' +
      '</tr></thead><tbody>' + rows + '</tbody></table>';
  }

  /* ---- Round 12/13: Investment Idea Report -- "which stocks should I
     invest in and why" plus a cycle-based rotation reference and an
     emerging-growth watchlist, assembled purely from data this site
     already computes elsewhere (Stock Picks ranking + its own "why"
     reasoning, the real per-stock fundamentals in window.__SPZ_DIR, the
     Market Cycle phase model, the Bubble Radar composite). No new data
     source, no invented figures -- every number here already has its own
     page on the site backing it. ---- */
  function ideaReportHTML(){
    var now = new Date();
    var snap = null;
    try { snap = window.__SPZ_LIVE && window.__SPZ_LIVE.snapshot && window.__SPZ_LIVE.snapshot(); } catch(e){}
    var picks = topPicks(6);
    var topPick = picks[0];
    var pickedTickers = picks.map(function(p){ return p.s.tk; });

    var topSectionHTML;
    if(!topPick){
      topSectionHTML = '<div class="pr-empty">' + esc(T(UI.ideaNoPick)) + '</div>';
    } else {
      var tk = topPick.s.tk, live = liveRow(tk), why = [];
      try { why = window.__SPZ_WHY ? window.__SPZ_WHY(topPick) : []; } catch(e){}
      var rec = dirRecordFor(tk);
      topSectionHTML =
        '<div class="pr-idea-pick">' +
          '<div class="pr-idea-pick-head">' +
            '<span class="pr-idea-tk">' + esc(tk) + '</span>' +
            '<span class="pr-idea-nm">' + esc(T(topPick.s.nm)) + '</span>' +
            '<span class="pr-idea-score">' + Math.round(topPick.total) + '/100</span>' +
          '</div>' +
          '<div class="pr-idea-pick-px">' + fmtPx(live ? live.price : null) +
            ' <span class="' + chgCls(live ? live.chg : null) + '">' + fmtChg(live ? live.chg : null) + '</span></div>' +
          (why.length ? '<div class="pr-dd-narrative"><b>' + esc(T(UI.ideaWhyLbl)) + ':</b> ' + esc(why.join(' · ')) + '</div>' : '') +
          (rec ? holdThesisHTML(rec.s) : '') +
          (rec ? '<div class="pr-idea-metrics-lbl">' + esc(T(UI.ideaMetricsLbl)) + '</div>' + fundMetricsStripHTML(rec.s) : '') +
        '</div>' +
        singleStockDeepDive(tk);
    }

    var othersHTML = '';
    if(picks.length > 1){
      var restRows = '';
      for(var i = 1; i < picks.length; i++){
        var r = picks[i], s = r.s, lv = liveRow(s.tk), w2 = [];
        try { w2 = window.__SPZ_WHY ? window.__SPZ_WHY(r) : []; } catch(e){}
        var rrec = dirRecordFor(s.tk);
        restRows += '<tr>' +
          '<td><span class="pr-tk">' + esc(s.tk) + '</span><br><span class="pr-nm">' + esc(T(s.nm)) + '</span></td>' +
          '<td>' + fmtPx(lv ? lv.price : null) + '</td>' +
          '<td class="' + chgCls(lv ? lv.chg : null) + '">' + fmtChg(lv ? lv.chg : null) + '</td>' +
          '<td class="pr-score">' + Math.round(r.total) + '/100</td>' +
          '<td>' + (rrec ? esc(rrec.s.pe || '—') : '—') + '</td>' +
          '<td>' + (rrec ? esc(rrec.s.div || rrec.s.div_en || '—') : '—') + '</td>' +
          '<td class="pr-why">' + esc(w2.join(' · ')) + '</td>' +
        '</tr>';
      }
      othersHTML = '<div class="pr-sec-h">' + esc(T(UI.ideaOthersH)) + '</div>' +
        '<table class="pr-table"><thead><tr>' +
          '<th>' + esc(T(UI.colTk)) + '</th><th>' + esc(T(UI.colPx)) + '</th><th>' + esc(T(UI.colChg)) + '</th>' +
          '<th>' + esc(T(UI.colScore)) + '</th><th>' + esc(T(UI.colPe)) + '</th><th>' + esc(T(UI.colDiv)) + '</th><th>' + esc(T(UI.colWhy)) + '</th>' +
        '</tr></thead><tbody>' + restRows + '</tbody></table>';
    }

    var dontSellHTMLBlock = dontSellHTML();

    var cyclePlaybookHTML = (function(){
      var sig; try { sig = cycleSignal(); } catch(e){ sig = null; }
      var curId = sig ? sig.phaseId : null;
      return CYCLE_PHASES.map(function(ph){
        var isNow = ph.id === curId;
        return '<div class="pr-idea-phase' + (isNow ? ' now' : '') + '">' +
          '<div class="pr-idea-phase-name">' + esc(T(ph.n)) + (isNow ? ' — ' + esc(T(UI.ideaPlaybookNow)) : '') + '</div>' +
          '<div class="pr-dd-narrative"><b>' + esc(T(UI.cycleLead)) + ':</b> ' + esc(T(ph.lead).join(' · ')) + '<br>' +
            '<b>' + esc(T(UI.cycleLag)) + ':</b> ' + esc(T(ph.lag).join(' · ')) + '</div>' +
        '</div>';
      }).join('');
    })();

    var bubbleData = null;
    try { bubbleData = window.__SPZ_BUBBLE && window.__SPZ_BUBBLE.composite && window.__SPZ_BUBBLE.composite(); } catch(e){}
    var bubbleHTML;
    if(!bubbleData || bubbleData.composite == null){
      bubbleHTML = '<div class="pr-empty">' + esc(T(UI.ideaBubbleNoData)) + '</div>';
    } else {
      bubbleHTML =
        '<div class="pr-idea-bubble">' +
          '<span class="pr-idea-bubble-score">' + bubbleData.composite + '%</span>' +
          '<span class="pr-idea-bubble-tier">' + esc(T(bubbleData.tier)) + '</span>' +
        '</div>';
    }

    var emergingHTML = emergingGrowthHTML(pickedTickers);

    return '<div class="pr-sheet" data-style="' + esc(styleId) + '">' +
      '<div class="pr-head">' +
        '<img class="pr-logo" src="' + PR_LOGO + '" alt="">' +
        '<div class="pr-brand">' + esc(T(UI.brand)) + '</div>' +
        '<div class="pr-title">' + esc(T(UI.ideaTitle)) + '</div>' +
        '<div class="pr-sub">' + esc(T(UI.ideaSub)) + '</div>' +
        '<div class="pr-meta">' +
          '<span>' + esc(T(UI.generated)) + ': ' + esc(now.toLocaleString(L() === 'th' ? 'th-TH' : 'en-US')) + '</span>' +
          '<span>' + esc(T(UI.asof)) + ': ' + esc(snap && snap.generated_at ? new Date(snap.generated_at).toLocaleString(L() === 'th' ? 'th-TH' : 'en-US') : '—') + '</span>' +
          '<span>' + esc(T(UI.serial)) + ': ' + esc(serial()) + '</span>' +
        '</div>' +
      '</div>' +
      '<div class="pr-sec-h">' + esc(T(UI.ideaTopH)) + '</div>' +
      '<div class="pr-flow-note">' + esc(T(UI.ideaTopLede)) + '</div>' +
      topSectionHTML +
      othersHTML +
      dontSellHTMLBlock +
      '<div class="pr-sec-h">' + esc(T(UI.ideaEmergingH)) + '</div>' +
      '<div class="pr-flow-note">' + esc(T(UI.ideaEmergingLede)) + '</div>' +
      emergingHTML +
      marketCycleHTML() +
      '<div class="pr-sec-h">' + esc(T(UI.ideaPlaybookH)) + '</div>' +
      '<div class="pr-flow-note">' + esc(T(UI.ideaPlaybookLede)) + '</div>' +
      cyclePlaybookHTML +
      '<div class="pr-sec-h">' + esc(T(UI.ideaBubbleH)) + '</div>' +
      '<div class="pr-flow-note">' + esc(T(UI.ideaBubbleLede)) + '</div>' +
      bubbleHTML +
      bubbleTierLegendHTML() +
      glossaryHTML() +
      '<div class="pr-foot">' + esc(T(UI.disclaimer)) + '</div>' +
      qrContactPageHTML() +
    '</div>';
  }

  function annTopicLabel(){
    if(annTopic === 'other') return annTopicOther.trim();
    var found = null;
    for(var i = 0; i < ANNOUNCEMENT_TOPICS.length; i++){ if(ANNOUNCEMENT_TOPICS[i].id === annTopic) found = ANNOUNCEMENT_TOPICS[i]; }
    return found ? T({en:found.en, th:found.th}) : '';
  }

  /* Round AE: paragraphs / bullets / headings in the announcement body.
     blank line = new paragraph, "- " or "* " = bullet, "# " = heading,
     a single line break stays a line break, leading spaces are kept. */
  function annFormat(text){
    var blocks = String(text).replace(/\r\n?/g, '\n').split(/\n{2,}/);
    return blocks.map(function(b){
      var lines = b.replace(/^\n+|\n+$/g, '').split('\n');
      if(!lines.length || (lines.length === 1 && !lines[0].trim())) return '';
      if(lines.every(function(l){ return /^\s*[-\u2022*]\s+/.test(l); })){
        return '<ul class="pr-ann-ul">' + lines.map(function(l){ return '<li>' + esc(l.replace(/^\s*[-\u2022*]\s+/, '')) + '</li>'; }).join('') + '</ul>';
      }
      if(lines.length === 1 && /^#{1,3}\s+/.test(lines[0])) return '<div class="pr-ann-h">' + esc(lines[0].replace(/^#{1,3}\s+/, '')) + '</div>';
      return '<p class="pr-ann-p">' + lines.map(function(l){ return esc(l); }).join('<br>') + '</p>';
    }).join('');
  }

  function announcementReportHTML(){
    var now = new Date();
    var topicLabel = annTopicLabel();
    var msg = annMessage.trim();
    if(!topicLabel && !msg){
      return '<div class="pr-sheet" data-style="' + esc(styleId) + '">' +
        '<div class="pr-head">' +
          '<img class="pr-logo" src="' + PR_LOGO + '" alt="">' +
          '<div class="pr-brand">' + esc(T(UI.brand)) + '</div>' +
          '<div class="pr-title">' + esc(T(UI.annTitle)) + '</div>' +
          '<div class="pr-sub">' + esc(T(UI.annSub)) + '</div>' +
        '</div>' +
        '<div class="pr-empty">' + esc(T(UI.annEmpty)) + '</div>' +
      '</div>';
    }
    var imagesHTML = annImages.length
      ? annImages.map(function(src){
          return '<div class="pr-chart-block" style="padding:6px;"><img src="' + esc(src) + '" style="display:block;width:100%;height:auto;border-radius:4px;" alt=""></div>';
        }).join('')
      : '';
    return '<div class="pr-sheet" data-style="' + esc(styleId) + '">' +
      '<div class="pr-head">' +
        '<img class="pr-logo" src="' + PR_LOGO + '" alt="">' +
        '<div class="pr-brand">' + esc(T(UI.brand)) + '</div>' +
        '<div class="pr-title">' + esc(T(UI.annTitle)) + '</div>' +
        '<div class="pr-sub">' + esc(T(UI.annSub)) + '</div>' +
        '<div class="pr-meta">' +
          '<span>' + esc(T(UI.generated)) + ': ' + esc(now.toLocaleString(L() === 'th' ? 'th-TH' : 'en-US')) + '</span>' +
          '<span>' + esc(T(UI.serial)) + ': ' + esc(serial()) + '</span>' +
        '</div>' +
      '</div>' +
      (topicLabel ? '<div class="pr-sec-h">' + esc(topicLabel) + '</div>' : '') +
      (msg ? '<div class="pr-ann-body">' + annFormat(msg) + '</div>' : '') +
      imagesHTML +
      '<div class="pr-foot">' + esc(T(UI.disclaimer)) + '</div>' +
      qrContactPageHTML() +
    '</div>';
  }

  /* ROUND T: the intraday high/low graph that sits on the live Bubble Radar
     page next to the gauge, reproduced here right under the indicator
     legend as the user asked -- reuses this module's own sparkChartSVG
     rather than reaching into part-40.js's private riskChart (separate
     scope, same reason bubbleTierLegendHTML above is duplicated). */
  function bubbleHiLoReportHTML(){
    var hist = [];
    try { hist = (window.__SPZ_BUBBLE && window.__SPZ_BUBBLE.history && window.__SPZ_BUBBLE.history()) || []; } catch(e){}
    if(hist.length < 2){
      return '<div class="pr-sec-h">' + esc(T(UI.bubbleRepHiLoH)) + '</div>' +
        '<div class="pr-empty">' + esc(T(UI.bubbleRepHiLoNoData)) + '</div>';
    }
    var vals = hist.map(function(p){ return p.v; });
    var hi = Math.max.apply(null, vals), lo = Math.min.apply(null, vals), now = vals[vals.length - 1];
    var dates = [hist[0].t, hist[hist.length - 1].t];
    var svg = sparkChartSVG(vals, { w: 640, h: 108, color: '#161616', fill: 'rgba(22,22,22,.06)' });
    var statRow = '<table class="pr-table pr-hilo-table"><thead><tr>' +
        '<th>' + esc(T(UI.bubbleRepHigh)) + '</th><th>' + esc(T(UI.bubbleRepLow)) + '</th><th>' + esc(T(UI.bubbleRepNow)) + '</th>' +
      '</tr></thead><tbody><tr>' +
        '<td class="pr-score">' + Math.round(hi) + '%</td>' +
        '<td class="pr-score">' + Math.round(lo) + '%</td>' +
        '<td class="pr-score">' + Math.round(now) + '%</td>' +
      '</tr></tbody></table>';
    return '<div class="pr-sec-h">' + esc(T(UI.bubbleRepHiLoH)) + '</div>' +
      '<div class="pr-flow-note">' + esc(T(UI.bubbleRepHiLoLede)) + '</div>' +
      '<div class="pr-chart-block">' + svg +
        '<div class="pr-chart-axis"><span>' + esc(dates[0]) + '</span><span>' + esc(dates[1]) + '</span></div>' +
      '</div>' +
      statRow;
  }

  function bubbleReportHTML(){
    var now = new Date();
    var comp = null;
    try { comp = window.__SPZ_BUBBLE && window.__SPZ_BUBBLE.composite && window.__SPZ_BUBBLE.composite(); } catch(e){}
    var indicators = [];
    try { indicators = (window.__SPZ_BUBBLE && window.__SPZ_BUBBLE.indicators && window.__SPZ_BUBBLE.indicators()) || []; } catch(e){}

    var scoreHTML;
    if(!comp || comp.composite == null){
      scoreHTML = '<div class="pr-empty">' + esc(T(UI.bubbleRepNoData)) + '</div>';
    } else {
      var bbPct = Math.max(0, Math.min(100, comp.composite));
      scoreHTML =
        '<div class="pr-bb-card">' +
          '<div class="pr-bb-top"><span class="pr-bb-score">' + comp.composite + '<small>%</small></span>' +
          '<span class="pr-bb-tier">' + esc(T(comp.tier)) + '</span></div>' +
          '<div class="pr-bb-gauge"><i style="left:' + bbPct + '%"></i></div>' +
          '<div class="pr-bb-scale"><span>0</span><span>50</span><span>100</span></div>' +
        '</div>';
    }

    var indRows = indicators.map(function(d){
      var riskTxt = (d.risk == null) ? '—' : Math.round(d.risk) + '%';
      return '<tr>' +
        '<td>' + esc(T(d.nm)) + '</td>' +
        '<td>' + esc(d.val == null ? '—' : d.val) + '</td>' +
        '<td>' + esc(riskTxt) + '</td>' +
        '<td class="pr-why">' + esc(T(d.expl)) + '</td>' +
      '</tr>';
    }).join('');
    var indTableHTML = indicators.length
      ? '<table class="pr-table pr-ind-table"><thead><tr>' +
          '<th>' + esc(T(UI.colIndicator)) + '</th><th>' + esc(T(UI.colIndValue)) + '</th>' +
          '<th>' + esc(T(UI.colIndRisk)) + '</th><th>' + esc(T(UI.colIndMeans)) + '</th>' +
        '</tr></thead><tbody>' + indRows + '</tbody></table>'
      : '<div class="pr-empty">' + esc(T(UI.bubbleRepNoData)) + '</div>';

    function rotationCol(headKey, bodyKey, exKey){
      return '<div class="pr-idea-phase">' +
        '<div class="pr-idea-phase-name">' + esc(T(UI[headKey])) + '</div>' +
        '<div class="pr-dd-narrative">' + esc(T(UI[bodyKey])) + '<br><i>' + esc(T(UI[exKey])) + '</i></div>' +
      '</div>';
    }

    return '<div class="pr-sheet" data-style="' + esc(styleId) + '">' +
      '<div class="pr-head">' +
        '<img class="pr-logo" src="' + PR_LOGO + '" alt="">' +
        '<div class="pr-brand">' + esc(T(UI.brand)) + '</div>' +
        '<div class="pr-title">' + esc(T(UI.bubbleRepTitle)) + '</div>' +
        '<div class="pr-sub">' + esc(T(UI.bubbleRepSub)) + '</div>' +
        '<div class="pr-meta">' +
          '<span>' + esc(T(UI.generated)) + ': ' + esc(now.toLocaleString(L() === 'th' ? 'th-TH' : 'en-US')) + '</span>' +
          '<span>' + esc(T(UI.serial)) + ': ' + esc(serial()) + '</span>' +
        '</div>' +
      '</div>' +
      '<div class="pr-sec-h">' + esc(T(UI.bubbleRepScoreH)) + '</div>' +
      '<div class="pr-flow-note">' + esc(T(UI.bubbleRepScoreLede)) + '</div>' +
      scoreHTML +
      '<div class="pr-sec-h">' + esc(T(UI.bubbleRepIndH)) + '</div>' +
      '<div class="pr-flow-note">' + esc(T(UI.bubbleRepIndLede)) + '</div>' +
      indTableHTML +
      bubbleHiLoReportHTML() +
      '<div class="pr-sec-h">' + esc(T(UI.bubbleRepTierH)) + '</div>' +
      bubbleTierLegendHTML() +
      '<div class="pr-sec-h">' + esc(T(UI.bubbleRepBurstH)) + '</div>' +
      '<div class="pr-flow-note">' + esc(T(UI.bubbleRepBurstLede)) + '</div>' +
      rotationCol('bubbleRepSoldFirstH', 'bubbleRepSoldFirstD', 'bubbleRepSoldFirstEx') +
      rotationCol('bubbleRepDefH', 'bubbleRepDefD', 'bubbleRepDefEx') +
      rotationCol('bubbleRepSafeH', 'bubbleRepSafeD', 'bubbleRepSafeEx') +
      '<div class="pr-flow-note" style="margin-top:10px;">' + esc(T(UI.bubbleRepTrendNote)) + '</div>' +
      marketCycleHTML() +
      '<div class="pr-foot">' + esc(T(UI.disclaimer)) + '</div>' +
      qrContactPageHTML() +
    '</div>';
  }

  /* Round AO: a heading must never print at the bottom of one page with its chart on the next */
  function keepHeadsWithCharts(){
    var root = document.getElementById('printreport'); if(!root) return;
    var hs = root.querySelectorAll('.pr-sec-h, .pr-rel-h');
    Array.prototype.forEach.call(hs, function(h){
      if(h.parentNode && h.parentNode.classList && (h.parentNode.classList.contains('pr-keep') || h.parentNode.classList.contains('pr-rel'))) return;
      var nx = h.nextElementSibling;
      if(!nx || !/pr-chart-block|pr-regime-strip|pr-flow-wrap|pr-empty/.test(nx.className || '')) return;
      if(nx.offsetHeight > 700) return;
      var w = document.createElement('div'); w.className = 'pr-keep';
      h.parentNode.insertBefore(w, h); w.appendChild(h); w.appendChild(nx);
    });
  }
  function doPrint(){
    var PG = window.__SPZ_PRINTGUARD; if(PG && PG.limited()){ PG.deny(); return; }   /* 2027-01-01: only the admin prints; others look */
    function reveal(){
      document.body.classList.add('spz-printing-report');
      keepHeadsWithCharts();
      /* Round AM: the certificate prints on A4 landscape with no margin (thick card stock) */
      var pageCss = null;
      if(reportType === 'cert'){
        pageCss = document.createElement('style');
        pageCss.textContent = '@media print{@page{size:A4 ' + (certData.layout === 'port' ? 'portrait' : 'landscape') + ';margin:0;}}';
        document.body.appendChild(pageCss);   /* last in document order, so it beats the A4-portrait @page rules in the stylesheets */
        document.body.classList.add('spz-print-cert');
      }
      /* 2026-11-21: the official letter draws its own A4 margins */
      if(reportType === 'letter'){
        pageCss = document.createElement('style');
        pageCss.textContent = '@media print{@page{size:A4 portrait;margin:0;}}';
        document.body.appendChild(pageCss);
        document.body.classList.add('spz-print-letter');
      }
      var done = false;
      function cleanup(){
        if(done) return; done = true;
        if(pageCss && pageCss.parentNode) pageCss.parentNode.removeChild(pageCss);
        document.body.classList.remove('spz-print-cert');
        document.body.classList.remove('spz-print-letter');
        document.body.classList.remove('spz-printing-report');
        window.removeEventListener('afterprint', cleanup);
      }
      window.addEventListener('afterprint', cleanup);
      setTimeout(function(){ window.print(); }, 30);
      setTimeout(cleanup, 4000);
    }
    /* Round 11: the Gold report's charts load async (live Gold/DXY price
       history via a CORS-proxied fetch) -- give them a bounded window to
       resolve first, so the printed/PDF output captures the real charts
       instead of a permanent "fetching…" placeholder. Market Summary has
       no such dependency and prints immediately as before. */
    if(reportType !== 'gold'){ reveal(); return; }
    var syms = ['GC=F', 'DX-Y.NYB'].concat(REL_SYMS);
    syms.forEach(function(s){ getHistoryCached(s); });
    var waited = 0, step = 200, maxWait = 6000;
    (function poll(){
      if(chartHistoryReady(syms) || waited >= maxWait){
        renderReport();
        reveal();
        return;
      }
      waited += step;
      setTimeout(poll, step);
    })();
  }


  /* ---- Round AF: Student Evaluation (internal document) ----
     Admin types the student's name, exam rounds and skill scores on the left;
     the sheet on the right updates live. Any field left empty prints as a blank
     line / empty boxes so it can be filled in by pen after printing. Nothing here
     is stored or sent anywhere. */
  var EV_TXT = {
    typeEval:{en:'Student Evaluation',th:'ประเมินนักเรียน'},
    title:{en:'Student Evaluation',th:'แบบประเมินนักเรียน'},
    sub:{en:'INTERNAL DOCUMENT — NOT FOR DISTRIBUTION',th:'เอกสารภายใน — ไม่เผยแพร่'},
    name:{en:'Student name',th:'ชื่อนักเรียน'}, cls:{en:'Class / course',th:'คลาส / คอร์ส'},
    date:{en:'Date',th:'วันที่'}, by:{en:'Evaluated by',th:'ผู้ประเมิน'},
    level:{en:"Student's level",th:'ระดับของนักเรียน'},
    lvOpts:[{en:'Beginner',th:'เริ่มต้น'},{en:'Basic',th:'พื้นฐาน'},{en:'Intermediate',th:'กลาง'},{en:'Advanced',th:'สูง'}],
    rounds:{en:'Exam rounds',th:'ผลสอบแต่ละรอบ'},
    rName:{en:'Exam / topic',th:'ชื่อชุดสอบ / หัวข้อ'}, rDate:{en:'Date',th:'วันที่'}, rScore:{en:'Score',th:'คะแนน'}, rMax:{en:'Full',th:'เต็ม'},
    rPct:{en:'%',th:'%'}, rAvg:{en:'Average of rounds',th:'ค่าเฉลี่ยทุกรอบ'},
    ew:{en:'Elliott Wave skills',th:'ทักษะ Elliott Wave'},
    other:{en:'Other skills',th:'ทักษะอื่นๆ'},
    scale:{en:'Score each item 0–5 (0 = not yet, 5 = excellent). Leave blank to score by pen.',th:'ให้คะแนนแต่ละข้อ 0–5 (0 = ยังไม่ได้, 5 = ดีเยี่ยม) เว้นว่างไว้เพื่อให้คะแนนด้วยปากกา'},
    summary:{en:'Summary',th:'สรุปผล'},
    skillAvg:{en:'Average skill score',th:'คะแนนทักษะเฉลี่ย'},
    examAvg:{en:'Average exam score',th:'คะแนนสอบเฉลี่ย'},
    overall:{en:'Overall level',th:'ระดับโดยรวม'},
    strengths:{en:'Strengths',th:'จุดเด่น'}, improve:{en:'Needs improvement',th:'ควรพัฒนา'},
    covered:{en:'Lessons covered so far',th:'เรียนไปแล้ว'}, comment:{en:'Comment / next steps',th:'ความเห็น / ขั้นต่อไป'},
    sign:{en:'Evaluator signature',th:'ลายเซ็นผู้ประเมิน'},
    clear:{en:'Clear form',th:'ล้างฟอร์ม'},
    addRound:{en:'+ Add round',th:'+ เพิ่มรอบ'},
    lv:[{min:85,en:'Excellent',th:'ดีเยี่ยม'},{min:70,en:'Good',th:'ดี'},{min:50,en:'Developing',th:'กำลังพัฒนา'},{min:0,en:'Needs support',th:'ควรเสริม'}],
    dept:{en:'Student record', th:'บันทึกผลนักเรียน'},
    best:{en:'Best', th:'สูงสุด'}, otherShort:{en:'Other', th:'อื่นๆ'}, attend:{en:'Attendance', th:'การเข้าเรียน'}, grade:{en:'Grade', th:'เกรด'},
    progress:{en:'Progress', th:'พัฒนาการ'}, trend:{en:'Score trend by round (%)', th:'แนวโน้มคะแนนแต่ละรอบ (%)'}, radar:{en:'Elliott Wave skill profile (numbers = item no.)', th:'โปรไฟล์ทักษะ Elliott Wave (เลข = ลำดับข้อ)'},
    rubricT:{en:'Scoring guide', th:'เกณฑ์การให้คะแนน'},
    rub:[{en:'Not yet shown',th:'ยังไม่แสดงผล'},{en:'Needs a lot of help',th:'ต้องช่วยมาก'},{en:'Partly understands',th:'เข้าใจบางส่วน'},{en:'Understands, some errors',th:'เข้าใจ มีพลาดบ้าง'},{en:'Solid, independent',th:'ทำได้ดี ทำเองได้'},{en:'Excellent, can teach others',th:'ยอดเยี่ยม สอนคนอื่นได้'}],
    goal:{en:'Goal for next period', th:'เป้าหมายรอบหน้า'}, nextExam:{en:'Next exam date', th:'วันสอบครั้งถัดไป'}, homework:{en:'Homework / follow-up', th:'การบ้าน / สิ่งที่ต้องตามต่อ'},
    attended:{en:'Sessions attended', th:'จำนวนครั้งที่เข้าเรียน'}, sessions:{en:'Total sessions', th:'จำนวนครั้งทั้งหมด'},
    onH:{en:'Save & share online', th:'บันทึก / แชร์ออนไลน์'},
    onSave:{en:'Save online', th:'บันทึกออนไลน์'}, onSaved:{en:'Saved online', th:'บันทึกออนไลน์แล้ว'},
    onShare:{en:'Make a QR link for the student', th:'สร้างลิงก์ QR ให้นักเรียนดู'},
    onWarn:{en:'Anyone who scans this QR or opens the link can see this whole evaluation, without logging in. Do not post it publicly.', th:'ใครสแกน QR หรือเปิดลิงก์นี้จะเห็นใบประเมินทั้งหมดโดยไม่ต้องล็อกอิน ห้ามเผยแพร่ต่อสาธารณะ'},
    onLink:{en:'Student link', th:'ลิงก์สำหรับนักเรียน'}, onCopy:{en:'Copy link', th:'คัดลอกลิงก์'}, onCopied:{en:'Copied', th:'คัดลอกแล้ว'},
    onRevoke:{en:'Turn link off', th:'ปิดลิงก์'}, onRotate:{en:'New link (old one stops)', th:'สร้างลิงก์ใหม่ (ลิงก์เดิมใช้ไม่ได้)'}, onMake:{en:'Create link', th:'สร้างลิงก์'},
    onDel:{en:'Delete this saved copy', th:'ลบที่บันทึกออนไลน์'}, onDelAsk:{en:'Delete the online copy? This cannot be undone.', th:'ลบข้อมูลที่บันทึกออนไลน์ใช่ไหม? ย้อนกลับไม่ได้'},
    onByStu:{en:'link turned off by student', th:'นักเรียนปิดลิงก์เอง'}, onNoQr:{en:'no QR link', th:'ไม่มีลิงก์ QR'}, onDelShort:{en:'Delete', th:'ลบ'},
    exUser:{en:'Classroom exam username', th:'รหัสผู้ใช้ห้องสอบ'}, exSet:{en:'Set exam open date in Classroom Exam', th:'ตั้งวันเปิดสอบในห้องสอบ'},
    exSetL:{en:'Exam set', th:'ชุดข้อสอบ'}, exPickSet:{en:'Which exam set should this student take?', th:'นักเรียนคนนี้ต้องสอบชุดไหน'}, exPass:{en:'Password', th:'รหัสผ่าน'}, exPick:{en:'Pick a student account from Classroom Exam (name and password are filled in automatically)', th:'เลือกบัญชีนักเรียนจากห้องสอบ (ชื่อผู้ใช้และรหัสผ่านจะใส่ให้เอง)'}, exReload:{en:'Reload list', th:'โหลดรายชื่อใหม่'}, exEmpty:{en:'No accounts yet. Create them in Classroom Exam first.', th:'ยังไม่มีบัญชี ไปสร้างในห้องสอบก่อนนะคะ'}, exLoading:{en:'Loading accounts…', th:'กำลังโหลดบัญชี…'}, exTitle:{en:'Next exam', th:'การสอบครั้งถัดไป'}, exDate:{en:'Exam date', th:'วันที่สอบ'}, exAuto:{en:'The exam opens automatically on this date (one attempt).', th:'ระบบจะเปิดให้สอบอัตโนมัติในวันนี้ (สอบได้ครั้งเดียว)'},
    exDone:{en:'Set. This student can start the exam from that date.', th:'ตั้งแล้ว นักเรียนคนนี้จะเริ่มสอบได้ตั้งแต่วันที่กำหนด'},
    exNoUser:{en:'Type the username and pick a date first.', th:'กรอกรหัสผู้ใช้และเลือกวันที่ก่อน'}, exNf:{en:'Username not found in Classroom Exam.', th:'ไม่พบรหัสผู้ใช้นี้ในห้องสอบ'},
    onList:{en:'Saved evaluations', th:'รายการที่บันทึกไว้'}, onLoadList:{en:'Load list', th:'โหลดรายการ'}, onOpen:{en:'Open to edit', th:'เปิดมาแก้ไข'}, onNone:{en:'Nothing saved yet.', th:'ยังไม่มีที่บันทึกไว้'},
    onExport:{en:'Download data file', th:'โหลดไฟล์ข้อมูล'}, onImport:{en:'Import data file', th:'นำเข้าไฟล์ข้อมูล'},
    onFileHint:{en:'Data file = a backup copy of this evaluation (.json). Download it to keep on your Mac; import it later to open and edit this evaluation again. Data file and online copy hold the same data.', th:'ไฟล์ข้อมูล = ไฟล์สำรองของใบประเมินนี้ (.json) กด "โหลดไฟล์ข้อมูล" เพื่อเก็บไว้ในเครื่อง Mac ภายหลังกด "นำเข้าไฟล์ข้อมูล" เพื่อเปิดมาแก้ไขต่อ ไฟล์กับที่บันทึกออนไลน์เป็นข้อมูลชุดเดียวกัน'},
    onBad:{en:'Could not reach the server. Check the admin key.', th:'เชื่อมต่อไม่สำเร็จ ตรวจรหัสแอดมิน'},
    onOld:{en:'The Worker has no evaluation endpoints yet. Paste the new line-qr-worker.js into Cloudflare and Deploy.', th:'Worker ยังไม่มีระบบนี้ ต้องวางไฟล์ line-qr-worker.js ใหม่ใน Cloudflare แล้วกด Deploy'},
    onBadFile:{en:'This file is not a student evaluation data file.', th:'ไฟล์นี้ไม่ใช่ไฟล์ข้อมูลใบประเมินนักเรียน'},
    onImported:{en:'File imported. Press Save online to update the online copy.', th:'นำเข้าไฟล์แล้ว กด "บันทึกออนไลน์" ถ้าต้องการอัปเดตข้อมูลออนไลน์'},
    qrScanFull:{en:'Scan the QR code to view this evaluation online', th:'สแกน QR Code เพื่อดูใบประเมินนี้ออนไลน์'},
    qrView:{en:'View this evaluation online', th:'ดูใบประเมินนี้ออนไลน์'},
    cmpT:{en:'Compare with previous round', th:'เทียบกับรอบก่อน'}, prevL:{en:'Before', th:'รอบก่อน'}, nowL:{en:'Now', th:'ตอนนี้'},
    readyT:{en:'CEWA exam readiness', th:'ความพร้อมสอบ CEWA'},
    ready:[{k:'no',en:'Not ready',th:'ยังไม่พร้อม',c:'#d8473d'},{k:'near',en:'Almost ready',th:'ใกล้พร้อม',c:'#e8a417'},{k:'yes',en:'Ready',th:'พร้อม',c:'#2fa66a'},{k:'na',en:'Learning to analyse only — not taking the CEWA exam',th:'เรียนเพื่อวิเคราะห์เป็น — ไม่สอบ CEWA',c:'#3b6fd8'}],
    optT:{en:'Sections to include', th:'ส่วนที่จะแสดงในใบประเมิน'}, optHint:{en:'Ticked sections appear on the sheet and get their fields here. Unticked sections are left out completely.', th:'ติ๊กส่วนไหน ส่วนนั้นจะขึ้นในใบประเมินและมีช่องให้กรอกด้านล่าง ถ้าไม่ติ๊กจะไม่แสดงเลย'},
    optSecs:[{k:'prac',en:'Live-chart practice',th:'ผลฝึกอ่านกราฟจริง'},{k:'plan',en:'Improvement plan',th:'แผนพัฒนา'},{k:'sched',en:'Study schedule',th:'ตารางเรียนต่อ'},{k:'homework',en:'Homework',th:'การบ้าน'},{k:'resources',en:'Recommended resources',th:'แหล่งเรียนแนะนำ'},{k:'next',en:'Recommendation for next step',th:'ข้อแนะนำขั้นต่อไป'},{k:'stuSign',en:'Student signature line',th:'ช่องลงชื่อนักเรียน'},{k:'parSign',en:'Parent / guardian signature line',th:'ช่องลงชื่อผู้ปกครอง'}],
    nextT:{en:'Recommendation for the next step', th:'ข้อแนะนำขั้นต่อไป'},
    nextOpts:[{k:'repeat',en:'Review the current level again',th:'ทบทวนระดับเดิมอีกรอบ'},{k:'cont',en:'Continue at the current level',th:'เรียนต่อในระดับเดิม'},{k:'up',en:'Move up to the next level',th:'ขึ้นระดับถัดไป'},{k:'cert',en:'Eligible for the certificate',th:'พร้อมรับเกียรติบัตร'}],
    reviewL:{en:'Needs review', th:'ควรทบทวน'},
    pracT:{en:'Live-chart practice', th:'ผลฝึกอ่านกราฟจริง'}, pracDone:{en:'Charts practised', th:'จำนวนกราฟที่ฝึก'}, pracOk:{en:'Counted correctly', th:'นับถูก'},
    repeat:{en:'Mistakes repeated', th:'ข้อผิดที่พลาดซ้ำ'},
    planAdd:{en:'+ Add item', th:'+ เพิ่มรายการ'}, planDel:{en:'Remove', th:'ลบรายการนี้'},
    planT:{en:'{N}-day improvement plan', th:'แผนพัฒนา {N} วัน'}, planDaysL:{en:'Plan length', th:'ระยะเวลาแผน'}, planFrom:{en:'Start', th:'เริ่ม'}, daysU:{en:'days', th:'วัน'},
    lessonsT:{en:'Curriculum progress — lessons completed', th:'ความก้าวหน้าตามหลักสูตร — บทเรียนที่เรียนแล้ว'}, lessonsF:{en:'Lessons completed (Elliott Wave Classroom)', th:'บทเรียนที่เรียนแล้ว (ห้องเรียน Elliott Wave)'},
    lessonsHint:{en:'Picked from the student account automatically; tap to change. Changes are saved back to the account.', th:'ดึงจากบัญชีนักเรียนอัตโนมัติ แตะเพื่อแก้ได้ และจะบันทึกกลับไปที่บัญชีนักเรียนด้วย'},
    lessonsAll:{en:'Tick all', th:'ติ๊กทั้งหมด'}, lessonsNone:{en:'Clear', th:'ล้าง'}, lessonsDone:{en:'completed', th:'เรียนแล้ว'},
    schedT:{en:'Study schedule — what comes next', th:'ตารางเรียนต่อ — เรียนอะไร เมื่อไหร่'}, schedFrom:{en:'From', th:'ตั้งแต่'}, schedTo:{en:'To', th:'ถึง'}, schedTopic:{en:'Lesson / topic', th:'บทเรียน / หัวข้อ'}, schedAdd:{en:'+ Add week', th:'+ เพิ่มช่วงเวลา'},
    showExam:{en:'Include the next-exam section', th:'แสดงส่วนการสอบครั้งถัดไป'}, exWin:{en:'Self-study exam window', th:'ช่วงเวลาสอบด้วยตนเอง'}, exFrom:{en:'Window opens', th:'เปิดให้สอบตั้งแต่'}, exTo:{en:'Window closes', th:'ปิดสอบวันที่'},
    exAccUser:{en:'Member account', th:'บัญชีสมาชิก'}, exAccPw:{en:'(the account password)', th:'(รหัสผ่านของบัญชีสมาชิก)'},
    exAccNote:{en:'Sign in at the Member tab (button at the bottom right); the exam page then opens by itself, no second login.', th:'เข้าสู่ระบบที่แท็บ "สมาชิก" (ปุ่มมุมขวาล่าง) แล้วหน้าสอบจะเปิดให้เอง ไม่ต้องใส่รหัสซ้ำ'},
    exQr:{en:'Scan to open the exam page', th:'สแกนเพื่อเปิดหน้าสอบ'}, exQrNote:{en:'Log in with the username and password below.', th:'ล็อกอินด้วยชื่อผู้ใช้และรหัสผ่านด้านล่าง'},
    stuSign:{en:'Student acknowledgement', th:'ลงชื่อนักเรียน (รับทราบผล)'}, parSign:{en:'Parent / guardian acknowledgement', th:'ลงชื่อผู้ปกครอง (รับทราบผล)'}, docT:{en:'Student Progress & Evaluation Report', th:'รายงานผลการเรียนและการประเมิน'},
    issued:{en:'Issued', th:'ออกเมื่อ'}, confidential:{en:'Prepared individually for the student named below', th:'จัดทำเฉพาะสำหรับนักเรียนที่ระบุชื่อด้านล่าง'},
    sealTop:{en:'SPACEZ TERMINAL', th:'SPACEZ TERMINAL'}, sealBot:{en:'ELLIOTT WAVE CLASSROOM', th:'ELLIOTT WAVE CLASSROOM'},
    coveredNote:{en:'Notes on lessons covered', th:'บันทึกเพิ่มเติมเรื่องที่เรียน'}, planTask:{en:'Task', th:'สิ่งที่ต้องทำ'}, planDue:{en:'Due', th:'กำหนด'},
    resources:{en:'Recommended next reading / resources', th:'หนังสือ / แหล่งเรียนที่แนะนำต่อ'},
    stuGoal:{en:"Student's own goal", th:'เป้าหมายของนักเรียนเอง'},
    hint:{en:'Fill in the fields on the left — the sheet updates as you type. Blank fields print as lines so you can write by hand.',th:'กรอกข้อมูลด้านซ้าย ใบประเมินด้านขวาจะเปลี่ยนตามทันที ช่องที่เว้นว่างจะพิมพ์เป็นเส้นให้เขียนด้วยปากกาได้'}
  };
  var EV_EW = [
    {k:'ew1',en:'Wave counting basics (impulse vs. correction)',th:'พื้นฐานการนับเวฟ (อิมพัลส์ vs คอร์เรกทีฟ)'},
    {k:'ew2',en:'The 3 impulse rules',th:'กฎ 3 ข้อของอิมพัลส์'},
    {k:'ew3',en:'Guidelines (alternation, channeling, wave 3/5 traits)',th:'แนวทาง (สลับรูปแบบ, ช่องเทรนด์, ลักษณะเวฟ 3/5)'},
    {k:'ew4',en:'Corrective patterns (zigzag, flat, triangle, combos)',th:'รูปแบบการแก้ (ซิกแซก, แฟลต, สามเหลี่ยม, คอมโบ)'},
    {k:'ew5',en:'Fibonacci retracement & extension',th:'ฟีโบนัชชี รีเทรซเมนต์ & เอ็กซ์เทนชัน'},
    {k:'ew6',en:'Wave degrees & labeling',th:'ระดับเวฟ และการติดป้าย'},
    {k:'ew7',en:'Reading real charts (count on live price)',th:'อ่านกราฟจริง (นับเวฟบนราคาจริง)'},
    {k:'ew8',en:'Invalidation & trade planning',th:'จุดยกเลิกการนับ และการวางแผนเทรด'},
    {k:'ew9',en:'Diagonals (leading / ending)',th:'Diagonal (Leading / Ending)'},
    {k:'ew10',en:'Combinations & complex corrections (W-X-Y)',th:'Combination และการปรับฐานซับซ้อน (W-X-Y)'},
    {k:'ew11',en:'Momentum & volume confirmation (AO, divergence)',th:'ยืนยันด้วย Momentum และ Volume (AO, Divergence)'},
    {k:'ew12',en:'Wave personality & market psychology',th:'บุคลิกคลื่นและจิตวิทยาตลาด'},
    {k:'ew13',en:'Alternate counts (wave 3 or C?)',th:'การนับสำรอง (wave 3 หรือ C?)'},
    {k:'ew14',en:'Extension, truncation & channeling targets',th:'Extension, Truncation และเป้าหมายจาก Channeling'}
  ];
  /* Elliott Wave Classroom lessons (same ids as Classroom Exam > student > lessons learned) */
  var EV_LESSONS = [
    ['basics','The basic pattern: 5 & 3','พื้นฐาน: 5 กับ 3 คืออะไร'],['degree','Wave degree & labeling','ระดับคลื่นและการติดป้าย'],
    ['impulse','Impulse & the 3 rules','Impulse และกฎ 3 ข้อ'],['diagonal','Diagonals (leading / ending)','Diagonal (Leading / Ending)'],
    ['zigzag','Zigzag & double zigzag','Zigzag และ Double Zigzag'],['flat','Flats (regular / expanded / running)','Flat (Regular / Expanded / Running)'],
    ['triangle','Triangles','Triangle'],['combination','Combinations (W-X-Y)','Combination (W-X-Y)'],
    ['personality','Wave personality','บุคลิกของแต่ละคลื่น'],['guide','Guidelines (alternation, channeling, extension)','แนวทาง (Alternation, Channeling, Extension)'],
    ['fib','Fibonacci retracement & projection','Fibonacci Retracement และ Projection'],['momentum','Momentum & volume (AO, divergence)','Momentum และ Volume (AO, Divergence)'],
    ['howto','Counting step by step & invalidation','การนับทีละขั้นและจุดยกเลิก'],['w3c','Wave 3 or wave C? Alternate counts','Wave 3 หรือ C? และการนับสำรอง'],
    ['risk','Applying EW: markets, risk & trade plan','การนำไปใช้: ตลาด ความเสี่ยง แผนเทรด']
  ];
  if(!window.__SPZ_CURRICULUM) window.__SPZ_CURRICULUM = EV_LESSONS;
  function evLessonName(c){ return document.documentElement.getAttribute('lang') === 'th' ? c[2] : c[1]; }
  var EV_OTHER = [
    {k:'ot1',en:'Trend & support / resistance',th:'เทรนด์ และแนวรับ/แนวต้าน'},
    {k:'ot2',en:'Risk management & position sizing',th:'การบริหารความเสี่ยง และขนาดไม้'},
    {k:'ot3',en:'Fundamentals & macro reading',th:'การอ่านปัจจัยพื้นฐาน / มหภาค'},
    {k:'ot4',en:'Discipline & trading psychology',th:'วินัย และจิตวิทยาการเทรด'},
    {k:'ot5',en:'Participation & attendance',th:'การมีส่วนร่วม และการเข้าเรียน'},
    {k:'ot6',en:'Homework & self-study',th:'การบ้าน และการทบทวนด้วยตัวเอง'},
    {k:'ot7',en:'Punctuality & handing in work on time',th:'ความตรงเวลา และส่งงานตามกำหนด'},
    {k:'ot8',en:'Asks questions & curiosity',th:'ความตั้งใจ ถามคำถาม'}
  ];
  function evBlank(){
    var d = new Date();
    return { name:'', cls:'', level:'', by:'Noraset Boikaw',
      date: d.getFullYear() + '-' + String(d.getMonth()+1).padStart(2,'0') + '-' + String(d.getDate()).padStart(2,'0'),
      ref:'', examUser:'', examPass:'', examAcc:'', examSet:'', examSetId:'', rounds:[{},{},{},{}], sc:{}, prev:{}, cmp:false, ready:'', pracDone:'', pracOk:'', repeat:'', plan:[{},{},{}], planDays:'10', topics:{}, sched:[{},{},{}], showExam:false, exFrom:'', exTo:'', opt:{ plan:1, sched:1, homework:1, resources:1, next:1 }, nextStep:'', resources:'', stuGoal:'', strengths:'', improve:'', covered:'', comment:'', goal:'', homework:'', nextExam:'', attended:'', sessions:'' };
  }
  var evData = evBlank();
  var evOnline = { id:'', token:'', savedAt:0, busy:false, msg:'', err:'', share:true, list:null, listTried:false, sel:'' };
  var evViewMode = false;

  function evNum(v){ var n = parseFloat(v); return isFinite(n) ? n : null; }
  function evBoxes(score){
    var h = '<span class="pr-ev-boxes">';
    for(var i = 1; i <= 5; i++) h += '<i class="' + (score !== null && i <= score ? 'on' : '') + '"></i>';
    return h + '</span>';
  }
  function evSkillTable(list){
    return '<table class="pr-ev-tbl">' + list.map(function(it){
      var v = evNum(evData.sc[it.k]);
      if(v !== null) v = Math.max(0, Math.min(5, Math.round(v)));
      return '<tr><td>' + esc(T(it)) + '</td><td class="pr-ev-sc">' + evBoxes(v) + '</td><td class="pr-ev-n">' + (v !== null ? v + '/5' : '&nbsp;&nbsp;&nbsp;/5') + '</td></tr>';
    }).join('') + '</table>';
  }
  function evAvgSkill(){
    var tot = 0, n = 0;
    EV_EW.concat(EV_OTHER).forEach(function(it){
      var v = evNum(evData.sc[it.k]);
      if(v !== null){ tot += Math.max(0, Math.min(5, v)); n++; }
    });
    return n ? tot / n / 5 * 100 : null;
  }
  function evAvgOf(list){
    var tot = 0, n = 0;
    list.forEach(function(it){ var v = evNum(evData.sc[it.k]); if(v !== null){ tot += Math.max(0, Math.min(5, v)); n++; } });
    return n ? tot / n / 5 * 100 : null;
  }
  function evBlankLine(txt, lines){
    if(txt && txt.trim()) return '<div class="pr-ev-text">' + esc(txt.trim()).replace(/\n/g, '<br>') + '</div>';
    var h = '<div class="pr-ev-lines">';
    for(var i = 0; i < (lines || 2); i++) h += '<i></i>';
    return h + '</div>';
  }
  function evField(lbl, val, wide){
    return '<div class="pr-ev-f' + (wide ? ' w' : '') + '"><span>' + esc(T(lbl)) + '</span><b>' + (val ? esc(val) : '&nbsp;') + '</b></div>';
  }
  function evBar(pct){
    return '<span class="pr-ev-bar"><i style="width:' + (pct === null ? 0 : Math.max(0, Math.min(100, pct)).toFixed(0)) + '%"></i></span>';
  }
  function evSkillRows(list, numbered){
    var cmp = !!evData.cmp;
    return '<table class="pr-ev-tbl">' + list.map(function(it, ix){
      var v = evNum(evData.sc[it.k]);
      if(v !== null) v = Math.max(0, Math.min(5, Math.round(v)));
      var dTd = '';
      if(cmp){
        var pv = evNum(evData.prev[it.k]); if(pv !== null) pv = Math.max(0, Math.min(5, Math.round(pv)));
        var dd = (v !== null && pv !== null) ? v - pv : null;
        dTd = '<td class="pr-ev-d' + (dd === null ? '' : dd > 0 ? ' up' : dd < 0 ? ' dn' : '') + '">' +
          (pv !== null ? esc(T(EV_TXT.prevL)) + ' ' + pv + (dd === null ? '' : ' ' + (dd > 0 ? '▲ +' + dd : dd < 0 ? '▼ ' + dd : '＝')) : '&nbsp;') + '</td>';
      }
      return '<tr><td>' + (numbered ? '<b class="pr-ev-no">' + (ix + 1) + '</b> ' : '') + esc(T(it)) + '</td><td class="pr-ev-sc">' + evBoxes(v) + '</td><td class="pr-ev-n">' + (v !== null ? v + '/5' : '&nbsp;&nbsp;&nbsp;/5') + '</td>' + dTd + '</tr>';
    }).join('') + '</table>';
  }
  function evShort(it){ return T(it).replace(/\s*[\(（].*$/, ''); }
  function evWeak(){
    var arr = [];
    EV_EW.concat(EV_OTHER).forEach(function(it){ var v = evNum(evData.sc[it.k]); if(v !== null && v <= 3) arr.push([v, it]); });
    arr.sort(function(a, b){ return a[0] - b[0]; });
    return arr.slice(0, 3).map(function(x){ return evShort(x[1]); });
  }
  function evReadyHTML(){
    var d = evData;
    var lamps = EV_TXT.ready.map(function(o){
      return '<span class="pr-ev-lamp' + (d.ready === o.k ? ' on' : '') + '"><i style="' + (d.ready === o.k ? 'background:' + o.c + ';border-color:' + o.c : '') + '"></i>' + esc(T(o)) + '</span>';
    }).join('');
    var rd = null; EV_TXT.ready.forEach(function(o){ if(o.k === d.ready) rd = o; });
    var weak = evWeak();
    var line = '';
    if(rd || weak.length) line = '<div class="pr-ev-headline">' + (rd ? '<b style="color:' + rd.c + '">' + esc(T(rd)) + '</b>' : '') + (rd && weak.length ? ' · ' : '') + (weak.length ? esc(T(EV_TXT.reviewL)) + ': ' + esc(weak.join(', ')) : '') + '</div>';
    return '<div class="pr-ev-ready"><div class="pr-ev-ready-h">' + esc(T(EV_TXT.readyT)) + '</div><div class="pr-ev-lamps">' + lamps + '</div>' + line + '</div>';
  }
  function evPlanHTML(){
    var rows = '';
    var nPlan = Math.max(3, evData.plan.length);
    for(var i = 0; i < nPlan; i++){
      var r = evData.plan[i] || {};
      rows += '<tr><td class="c">' + (i + 1) + '</td><td>' + (r.task ? esc(r.task) : '&nbsp;') + '</td><td class="c">' + (r.from ? esc(r.from) : '') + '</td><td class="c">' + (r.due ? esc(r.due) : '') + '</td></tr>';
    }
    return '<table class="pr-ev-rounds pr-ev-plan pr-ev-plan4"><thead><tr><th>#</th><th>' + esc(T(EV_TXT.planTask)) + '</th><th>' + esc(T(EV_TXT.planFrom)) + '</th><th>' + esc(T(EV_TXT.planDue)) + '</th></tr></thead><tbody>' + rows + '</tbody></table>';
  }
  function evSchedHTML(){
    var rows = '', d = evData, n = Math.max(3, d.sched.length);
    for(var i = 0; i < n; i++){
      var r = d.sched[i] || {};
      rows += '<tr><td class="c">' + (i + 1) + '</td><td class="c">' + (r.from ? esc(r.from) : '') + (r.from || r.to ? ' – ' : '') + (r.to ? esc(r.to) : '') + '</td><td>' + (r.topic ? esc(r.topic) : '&nbsp;') + '</td></tr>';
    }
    return '<table class="pr-ev-rounds pr-ev-plan pr-ev-sched"><thead><tr><th>#</th><th>' + esc(T(EV_TXT.schedFrom)) + ' – ' + esc(T(EV_TXT.schedTo)) + '</th><th>' + esc(T(EV_TXT.schedTopic)) + '</th></tr></thead><tbody>' + rows + '</tbody></table>';
  }
  function evLessonsHTML(){
    var d = evData, n = 0;
    var items = EV_LESSONS.map(function(c, i){
      var on = !!d.topics[c[0]]; if(on) n++;
      return '<div class="pr-ev-les' + (on ? ' on' : '') + '"><i>' + (on ? '✓' : (i + 1)) + '</i><span>' + esc(evLessonName(c)) + '</span></div>';
    }).join('');
    var pct = Math.round(n / EV_LESSONS.length * 100);
    return evBlk('<div class="pr-sec-h">' + esc(T(EV_TXT.lessonsT)) + ' <small class="pr-ev-trendtag">' + n + ' / ' + EV_LESSONS.length + ' · ' + pct + '%</small></div>' +
      '<div class="pr-ev-lesbar"><i style="width:' + pct + '%"></i></div><div class="pr-ev-lessons">' + items + '</div>');
  }
  function evExamURL(u){ return EV_VIEW_BASE.replace(/#.*$/, '').replace(/\?.*$/, '') + '?cx=' + encodeURIComponent(u || '') + '#/classexam'; }
  /* 2026-12-03: a student whose exam record belongs to a member account (A-<account>) signs in with that account:
     the report shows the account username (+ its kept password when the admin can read it), and the QR opens the exam page plainly. */
  function evExamURL2(){ return EV_VIEW_BASE.replace(/#.*$/, '').replace(/\?.*$/, '') + '#/classexam'; }
  function evAccFill(u){
    var d = evData;
    d.examAcc = (u && u.acc) || '';
    if(!d.examAcc) return;
    d.examPass = '';
    var A = window.__SPZ_ACCADM;
    if(!A || !A.ready || !A.ready() || !A.reveal) return;
    var want = d.examAcc;
    A.reveal(want).then(function(pw){ if(evData.examAcc === want && pw){ evData.examPass = pw; evMountForm(true); renderReport(); } });
  }
  function evExamHTML(){
    var d = evData;
    var win = (d.exFrom || d.exTo) ? (esc(d.exFrom || '…') + ' – ' + esc(d.exTo || '…')) : '&nbsp;';
    var acc = !!(d.examUser && d.examAcc);
    var qr = d.examUser ? '<div class="pr-ev-exqr">' + evQrSvg(acc ? evExamURL2() : evExamURL(d.examUser)) + '<span>' + esc(T(EV_TXT.exQr)) + '</span></div>' : '';
    return evBlk('<div class="pr-ev-exam' + (qr ? ' has-qr' : '') + '"><div class="pr-ev-exam-h">' + esc(T(EV_TXT.exTitle)) + '</div><div class="pr-ev-exam-body">' + qr +
      '<div class="pr-ev-exam-g">' +
        '<div class="pr-ev-exc"><span>' + esc(T(EV_TXT.exDate)) + '</span><b>' + (d.nextExam ? esc(d.nextExam) : '&nbsp;') + '</b></div>' +
        '<div class="pr-ev-exc"><span>' + esc(T(EV_TXT.exWin)) + '</span><b>' + win + '</b></div>' +
        '<div class="pr-ev-exc"><span>' + esc(T(acc ? EV_TXT.exAccUser : EV_TXT.exUser)) + '</span><b class="mono">' + (d.examUser ? esc(acc ? d.examAcc : d.examUser) : '&nbsp;') + '</b></div>' +
        '<div class="pr-ev-exc"><span>' + esc(T(EV_TXT.exPass)) + '</span><b class="mono">' + (d.examPass ? esc(d.examPass) : (acc ? esc(T(EV_TXT.exAccPw)) : '&nbsp;')) + '</b></div>' +
        (d.examSet ? '<div class="pr-ev-exc wide"><span>' + esc(T(EV_TXT.exSetL)) + '</span><b>' + esc(d.examSet) + '</b></div>' : '') +
      '</div></div>' +
      (qr ? '<div class="pr-ev-exn">' + esc(T(acc ? EV_TXT.exAccNote : EV_TXT.exQrNote)) + (d.nextExam ? ' ' + esc(T(EV_TXT.exAuto)) : '') + '</div>' : '') + '</div>');
  }
  function evSealSVG(){
    return '<svg class="pr-ev-seal" viewBox="0 0 120 120" aria-hidden="true"><defs><path id="evSealC" d="M60 60 m-44 0 a44 44 0 1 1 88 0 a44 44 0 1 1 -88 0"></path></defs>' +
      '<circle cx="60" cy="60" r="56" class="o"></circle><circle cx="60" cy="60" r="50" class="i"></circle><circle cx="60" cy="60" r="34" class="i"></circle>' +
      '<text class="t"><textPath href="#evSealC" startOffset="0">' + esc(T(EV_TXT.sealTop)) + ' ★ ' + esc(T(EV_TXT.sealBot)) + ' ★</textPath></text>' +
      '<image href="' + PR_LOGO + '" x="42" y="38" width="36" height="36"></image></svg>';
  }
  function evBlk(h){ return '<div class="pr-ev-blk">' + h + '</div>'; }
  function evOpt(k){ var o = evData.opt; if(!o) o = evData.opt = { plan:1, sched:1, homework:1, resources:1, next:1 }; return !!o[k]; }
  function evNextHTML(){
    var d = evData;
    var chips = EV_TXT.nextOpts.map(function(o){ return '<span class="pr-ev-nx' + (d.nextStep === o.k ? ' on' : '') + '"><i></i>' + esc(T(o)) + '</span>'; }).join('');
    return evBlk('<div class="pr-sec-h">' + esc(T(EV_TXT.nextT)) + '</div><div class="pr-ev-nxs">' + chips + '</div>');
  }
  function evRadar(){
    var n = EV_EW.length, cx = 130, cy = 120, R = 86, i, k;
    function pt(idx, frac){ var a = -Math.PI / 2 + idx * 2 * Math.PI / n; return [cx + Math.cos(a) * R * frac, cy + Math.sin(a) * R * frac]; }
    var svg = '<svg viewBox="0 0 260 240" class="pr-ev-radar">';
    for(k = 1; k <= 5; k++){
      var ring = []; for(i = 0; i < n; i++){ var q = pt(i, k / 5); ring.push(q[0].toFixed(1) + ',' + q[1].toFixed(1)); }
      svg += '<polygon points="' + ring.join(' ') + '" fill="none" stroke="#c9ced6" stroke-width="' + (k === 5 ? 1.2 : .7) + '"/>';
    }
    for(i = 0; i < n; i++){ var e = pt(i, 1), l = pt(i, 1.14);
      svg += '<line x1="' + cx + '" y1="' + cy + '" x2="' + e[0].toFixed(1) + '" y2="' + e[1].toFixed(1) + '" stroke="#c9ced6" stroke-width=".7"/>' +
        '<text x="' + l[0].toFixed(1) + '" y="' + (l[1] + 3).toFixed(1) + '" text-anchor="middle" font-size="9" font-weight="700" fill="#555">' + (i + 1) + '</text>'; }
    var vals = EV_EW.map(function(it){ var v = evNum(evData.sc[it.k]); return v === null ? null : Math.max(0, Math.min(5, v)); });
    if(vals.filter(function(v){ return v !== null; }).length >= 3){
      var poly = vals.map(function(v, idx){ var q = pt(idx, (v || 0) / 5); return q[0].toFixed(1) + ',' + q[1].toFixed(1); }).join(' ');
      svg += '<polygon points="' + poly + '" fill="rgba(10,42,92,.22)" stroke="#0a2a5c" stroke-width="1.8" stroke-linejoin="round"/>';
    }
    return svg + '</svg>';
  }
  function evTrend(pcts){
    var w = 300, h = 130, pl = 26, pb = 16, pt = 8, pr = 8, i;
    var svg = '<svg viewBox="0 0 ' + w + ' ' + h + '" class="pr-ev-trend">';
    [0, 50, 100].forEach(function(g){
      var y = pt + (1 - g / 100) * (h - pt - pb);
      svg += '<line x1="' + pl + '" y1="' + y + '" x2="' + (w - pr) + '" y2="' + y + '" stroke="#d3d7de" stroke-width=".8"' + (g === 50 ? ' stroke-dasharray="3 3"' : '') + '/>' +
        '<text x="' + (pl - 4) + '" y="' + (y + 3) + '" text-anchor="end" font-size="8" fill="#777">' + g + '</text>';
    });
    var pts = [];
    pcts.forEach(function(v, idx){ if(v !== null){ pts.push([pl + (pcts.length > 1 ? idx / (pcts.length - 1) : .5) * (w - pl - pr), pt + (1 - Math.max(0, Math.min(100, v)) / 100) * (h - pt - pb), v]); } });
    if(pts.length > 1) svg += '<polyline points="' + pts.map(function(q){ return q[0].toFixed(1) + ',' + q[1].toFixed(1); }).join(' ') + '" fill="none" stroke="#0a2a5c" stroke-width="1.8" stroke-linejoin="round"/>';
    pts.forEach(function(q){ svg += '<circle cx="' + q[0].toFixed(1) + '" cy="' + q[1].toFixed(1) + '" r="3.4" fill="#0a2a5c"/><text x="' + q[0].toFixed(1) + '" y="' + (q[1] - 7).toFixed(1) + '" text-anchor="middle" font-size="8.5" font-weight="700" fill="#161616">' + q[2].toFixed(0) + '</text>'; });
    pcts.forEach(function(v, idx){ svg += '<text x="' + (pl + (pcts.length > 1 ? idx / (pcts.length - 1) : .5) * (w - pl - pr)).toFixed(1) + '" y="' + (h - 3) + '" text-anchor="middle" font-size="8" fill="#777">' + (idx + 1) + '</text>'; });
    return svg + '</svg>';
  }
  function evGrade(p){
    if(p === null) return '';
    return p >= 85 ? 'A' : p >= 78 ? 'B+' : p >= 70 ? 'B' : p >= 60 ? 'C' : p >= 50 ? 'D' : 'F';
  }
  function evaluationReportHTML(){
    var d = evData, pcts = [], rows = '', valid = [];
    for(var i = 0; i < d.rounds.length; i++){
      var r = d.rounds[i] || {}, sc = evNum(r.score), mx = evNum(r.max);
      var pct = (sc !== null && mx) ? sc / mx * 100 : null;
      pcts.push(pct); if(pct !== null) valid.push(pct);
      var stTxt = (sc === null && r.st) ? '<em class="pr-ev-absent">' + esc(T(r.st === 'started' ? EV_IMP.doing : EV_IMP.absent)) + '</em>' : '';
      rows += '<tr><td class="c">' + (i + 1) + '</td><td>' + (r.name ? esc(r.name) : '&nbsp;') + '</td><td class="c">' + (r.date ? esc(r.date) : stTxt) + '</td>' +
        '<td class="c">' + (sc !== null ? sc : '') + '</td><td class="c">' + (mx !== null ? mx : '') + '</td>' +
        '<td class="pr-ev-pc">' + (pct !== null ? evBar(pct) + '<b>' + pct.toFixed(0) + '%</b>' : evBar(null)) + '</td></tr>';
    }
    var exAvg = valid.length ? valid.reduce(function(a, b){ return a + b; }, 0) / valid.length : null;
    var best = valid.length ? Math.max.apply(null, valid) : null;
    var trendTxt = '';
    if(valid.length >= 2){ var dl = valid[valid.length - 1] - valid[0]; trendTxt = (dl >= 0 ? '+' : '') + dl.toFixed(0) + ' pts'; }
    var ewAvg = evAvgOf(EV_EW), otAvg = evAvgOf(EV_OTHER), skAvg = evAvgSkill();
    var both = [exAvg, skAvg].filter(function(x){ return x !== null; });
    var ov = both.length ? both.reduce(function(a, b){ return a + b; }, 0) / both.length : null;
    var lvl = ''; if(ov !== null){ for(var j = 0; j < EV_TXT.lv.length; j++){ if(ov >= EV_TXT.lv[j].min){ lvl = T(EV_TXT.lv[j]); break; } } }
    var att = null, aA = evNum(d.attended), aT = evNum(d.sessions); if(aA !== null && aT) att = aA / aT * 100;
    var lvOpt = '';
    EV_TXT.lvOpts.forEach(function(o){ lvOpt += '<span class="pr-ev-chk"><i class="' + (d.level === o.en ? 'on' : '') + '"></i>' + esc(T(o)) + '</span>'; });
    function stat(lbl, val, sub){ return '<div class="pr-ev-stat"><span>' + esc(T(lbl)) + '</span><b>' + (val === null || val === '' ? '—' : val) + '</b>' + (sub ? '<em>' + sub + '</em>' : '') + '</div>'; }
    var rub = [0, 1, 2, 3, 4, 5].map(function(n){ return '<div><b>' + n + '</b><span>' + esc(T(EV_TXT.rub[n])) + '</span></div>'; }).join('');
    var ewList = EV_EW.map(function(it, idx){ return '<tr><td class="pr-ev-no">' + (idx + 1) + '</td><td>' + esc(T(it)) + '</td></tr>'; }).join('');
    return '<div class="pr-sheet pr-ev" data-style="' + esc(styleId) + '">' +
      '<div class="pr-ev-top">' +
        '<div class="pr-ev-brand"><img class="pr-ev-logo" src="' + PR_LOGO + '" alt=""><div><b>SPACEZ TERMINAL</b><span>' + esc(T(EV_TXT.dept)) + '</span></div></div>' +
        '<div class="pr-ev-doc"><div class="pr-ev-doc-t">' + esc(T(EV_TXT.docT)) + '</div>' +
          '<div class="pr-meta"><span>' + esc(T(UI.serial)) + ': ' + esc(d.ref || serial()) + '</span> · <span>' + esc(T(EV_TXT.issued)) + ' ' + esc(d.date || '') + '</span></div></div>' +
      '</div>' +
      '<div class="pr-ev-ribbon">' + esc(T(EV_TXT.confidential)) + '</div>' +
      '<div class="pr-ev-info">' +
        evField(EV_TXT.name, d.name, true) + evField(EV_TXT.cls, d.cls) + evField(EV_TXT.date, d.date) +
        '<div class="pr-ev-f w"><span>' + esc(T(EV_TXT.level)) + '</span><div class="pr-ev-lv">' + lvOpt + '</div></div>' + evField(EV_TXT.by, d.by, true) +
      '</div>' +
      '<div class="pr-ev-stats">' +
        stat(EV_TXT.examAvg, exAvg !== null ? exAvg.toFixed(0) + '%' : null, best !== null ? esc(T(EV_TXT.best)) + ' ' + best.toFixed(0) + '%' : '') +
        stat(EV_TXT.skillAvg, skAvg !== null ? skAvg.toFixed(0) + '%' : null, ewAvg !== null || otAvg !== null ? 'EW ' + (ewAvg !== null ? ewAvg.toFixed(0) + '%' : '—') + ' · ' + esc(T(EV_TXT.otherShort)) + ' ' + (otAvg !== null ? otAvg.toFixed(0) + '%' : '—') : '') +
        stat(EV_TXT.attend, att !== null ? att.toFixed(0) + '%' : null, aA !== null && aT ? aA + ' / ' + aT : '') +
        '<div class="pr-ev-stat pr-ev-grade"><span>' + esc(T(EV_TXT.grade)) + '</span><b>' + (ov !== null ? evGrade(ov) : '—') + '</b><em>' + (lvl ? esc(lvl) : '') + '</em></div>' +
      '</div>' +
      evReadyHTML() +
      evLessonsHTML() +
      evBlk('<div class="pr-sec-h">' + esc(T(EV_TXT.rounds)) + (trendTxt ? ' <small class="pr-ev-trendtag">' + esc(T(EV_TXT.progress)) + ' ' + trendTxt + '</small>' : '') + '</div>' +
      '<div class="pr-ev-split">' +
        '<table class="pr-ev-rounds"><thead><tr><th>#</th><th>' + esc(T(EV_TXT.rName)) + '</th><th>' + esc(T(EV_TXT.rDate)) + '</th><th>' + esc(T(EV_TXT.rScore)) + '</th><th>' + esc(T(EV_TXT.rMax)) + '</th><th>%</th></tr></thead><tbody>' + rows + '</tbody></table>' +
        '<div class="pr-ev-chart"><div class="pr-ev-chart-t">' + esc(T(EV_TXT.trend)) + '</div>' + evTrend(pcts) + '</div>' +
      '</div>') +
      (evOpt('prac') ? evBlk('<div class="pr-sec-h">' + esc(T(EV_TXT.pracT)) + '</div>' +
        '<div class="pr-ev-two"><div class="pr-ev-prac"><div class="pr-ev-h">' + esc(T(EV_TXT.pracDone)) + ' / ' + esc(T(EV_TXT.pracOk)) + '</div>' +
          '<div class="pr-ev-f"><b>' + (d.pracDone || d.pracOk ? esc(d.pracOk || '…') + ' / ' + esc(d.pracDone || '…') + (evNum(d.pracDone) && evNum(d.pracOk) !== null ? ' &nbsp;(' + Math.round(evNum(d.pracOk) / evNum(d.pracDone) * 100) + '%)' : '') : '&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;/') + '</b></div></div>' +
          '<div><div class="pr-ev-h">' + esc(T(EV_TXT.repeat)) + '</div>' + evBlankLine(d.repeat, 2) + '</div></div>') : '') +
      evBlk('<div class="pr-sec-h">' + esc(T(EV_TXT.ew)) + '</div>' +
      '<div class="pr-hint-s">' + esc(T(EV_TXT.scale)) + '</div>' +
      '<div class="pr-ev-split pr-ev-skills">' +
        '<div>' + evSkillRows(EV_EW, true) + '</div>' +
        '<div class="pr-ev-chart"><div class="pr-ev-chart-t">' + esc(T(EV_TXT.radar)) + '</div>' + evRadar() + '</div>' +
      '</div>') +
      evBlk('<div class="pr-sec-h">' + esc(T(EV_TXT.other)) + '</div>' + evSkillRows(EV_OTHER)) +
      evBlk('<div class="pr-ev-rubric"><div class="pr-ev-rub-t">' + esc(T(EV_TXT.rubricT)) + '</div><div class="pr-ev-rub">' + rub + '</div></div>') +
      evBlk('<div class="pr-sec-h">' + esc(T(EV_TXT.summary)) + '</div>' +
      '<div class="pr-ev-two"><div><div class="pr-ev-h">' + esc(T(EV_TXT.strengths)) + '</div>' + evBlankLine(d.strengths, 3) + '</div>' +
        '<div><div class="pr-ev-h">' + esc(T(EV_TXT.improve)) + '</div>' + evBlankLine(d.improve, 3) + '</div></div>') +
      evBlk('<div class="pr-ev-two"><div><div class="pr-ev-h">' + esc(T(EV_TXT.coveredNote)) + '</div>' + evBlankLine(d.covered, 3) + '</div>' +
        '<div><div class="pr-ev-h">' + esc(T(EV_TXT.goal)) + '</div>' + evBlankLine(d.goal, 3) + '</div></div>') +
      (evOpt('next') ? evNextHTML() : '') +
      (evOpt('plan') ? evBlk('<div class="pr-sec-h">' + esc(T(EV_TXT.planT).replace('{N}', d.planDays || '10')) + '</div>' + evPlanHTML()) : '') +
      (evOpt('sched') ? evBlk('<div class="pr-sec-h">' + esc(T(EV_TXT.schedT)) + '</div>' + evSchedHTML()) : '') +
      (d.showExam ? evExamHTML() : '') +
      (false ? evBlk('<div class="pr-ev-exam"><div class="pr-ev-exam-h">' + esc(T(EV_TXT.exTitle)) + '</div><div class="pr-ev-exam-g">' +
        '<div class="pr-ev-exc"><span>' + esc(T(EV_TXT.exDate)) + '</span><b>' + (d.nextExam ? esc(d.nextExam) : '&nbsp;') + '</b></div>' +
        (d.examSet ? '<div class="pr-ev-exc"><span>' + esc(T(EV_TXT.exSetL)) + '</span><b>' + esc(d.examSet) + '</b></div>' : '') +
        '<div class="pr-ev-exc"><span>' + esc(T(EV_TXT.exUser)) + '</span><b>' + (d.examUser ? esc(d.examUser) : '&nbsp;') + '</b></div>' +
        '<div class="pr-ev-exc"><span>' + esc(T(EV_TXT.exPass)) + '</span><b>' + (d.examPass ? esc(d.examPass) : '&nbsp;') + '</b></div></div>' +
        (d.examUser && d.nextExam ? '<div class="pr-ev-exn">' + esc(T(EV_TXT.exAuto)) + '</div>' : '') + '</div>') : '') +
      (evOpt('homework') ? evBlk('<div class="pr-ev-h">' + esc(T(EV_TXT.homework)) + '</div>' + evBlankLine(d.homework, 2)) : '') +
      (evOpt('resources') ? evBlk('<div class="pr-ev-h">' + esc(T(EV_TXT.resources)) + '</div>' + evBlankLine(d.resources, 2)) : '') +
      evBlk('<div class="pr-ev-h">' + esc(T(EV_TXT.comment)) + '</div>' + evBlankLine(d.comment, 4) +
      /* 2026-11-23 (b): optional parent / guardian line next to the student and the evaluator */
      '<div class="pr-ev-signs' + ((evOpt('stuSign') ? 1 : 0) + (evOpt('parSign') ? 1 : 0) === 2 ? ' three' : (evOpt('stuSign') || evOpt('parSign') ? '' : ' one')) + '">' + (evOpt('stuSign') ? '<div class="pr-ev-sign2"><div></div><b>' + esc(d.name || '') + '&nbsp;</b><span>' + esc(T(EV_TXT.stuSign)) + '</span></div>' : '') +
      (evOpt('parSign') ? '<div class="pr-ev-sign2"><div></div><b>( ..................................... )</b><span>' + esc(T(EV_TXT.parSign)) + '</span></div>' : '') +
      '<div class="pr-ev-sign2"><div></div><b>' + esc(d.by || '') + '</b><span>' + esc(T(EV_TXT.sign)) + '</span></div></div>') +
      evShareBlock() +
    '</div>';
  }

  /* =================================================================
     CERTIFICATE (Round AK) -- Print Report > Certificate.
     The teacher types the name, presses "Issue", and the Worker stores the
     record (CERT:<id>). The printed certificate carries the id, a check code
     and a QR to #/cert/<id>, where anyone can confirm the real name online.
     Anti-copy layers: guilloche rosettes, wave bands, micro-text border,
     faint logo watermark, the id repeated in the micro-text, and a
     "SPECIMEN" overlay until the certificate is actually issued.
     ================================================================= */
  var CT = {
    type:{en:'Certificate',th:'เกียรติบัตร'},
    h:{en:'Certificate', th:'เกียรติบัตร'},
    hint:{en:'Type the student name and press "Issue certificate". Until it is issued, the certificate shows SPECIMEN and has no verification QR.', th:'พิมพ์ชื่อนักเรียนแล้วกด "ออกเกียรติบัตร" ก่อนออกเลขจะมีคำว่า SPECIMEN และยังไม่มี QR ตรวจสอบ'},
    nameTh:{en:'Name (as printed)', th:'ชื่อ-นามสกุล (ที่จะพิมพ์)'}, nameEn:{en:'Name in English (optional)', th:'ชื่อภาษาอังกฤษ (ไม่บังคับ)'},
    course:{en:'Course', th:'หลักสูตร'}, level:{en:'Level', th:'ระดับ'}, score:{en:'Final score (optional)', th:'คะแนนสอบ (ไม่บังคับ)'},
    date:{en:'Date of issue', th:'วันที่ออก'}, issuer:{en:'Certified by', th:'ผู้รับรอง'}, issuerRole:{en:'Elliott Wave Analyst · Instructor', th:'Elliott Wave Analyst · ผู้สอน'},
    lvls:[{en:'Foundation',th:'Foundation (พื้นฐาน)'},{en:'Intermediate',th:'Intermediate (กลาง)'},{en:'Advanced',th:'Advanced (สูง)'},{en:'Professional',th:'Professional (มืออาชีพ)'}],
    issue:{en:'Issue certificate (save + number)', th:'ออกเกียรติบัตร (บันทึก + ออกเลข)'}, update:{en:'Save changes', th:'บันทึกการแก้ไข'}, newOne:{en:'Start a new certificate', th:'เริ่มเกียรติบัตรใบใหม่'},
    issued:{en:'Issued', th:'ออกแล้ว'}, saving:{en:'Saving…', th:'กำลังบันทึก…'}, bad:{en:'Could not save. Check the admin key / Worker.', th:'บันทึกไม่สำเร็จ ตรวจรหัสแอดมิน / Worker'},
    needName:{en:'Type the name first.', th:'พิมพ์ชื่อก่อนค่ะ'}, list:{en:'Issued certificates', th:'เกียรติบัตรที่ออกแล้ว'}, load:{en:'Load list', th:'โหลดรายการ'},
    open:{en:'Open', th:'เปิด'}, revoke:{en:'Revoke', th:'ยกเลิก'}, unrevoke:{en:'Restore', th:'คืนสถานะ'}, revoked:{en:'revoked', th:'ถูกยกเลิก'},
    fromStu:{en:'Fill from a Classroom Exam student', th:'ดึงชื่อจากนักเรียนในห้องสอบ'},
    big:{en:'CERTIFICATE', th:'เกียรติบัตร'}, bigSub:{en:'of Achievement in Elliott Wave Analysis', th:'รับรองความรู้การวิเคราะห์ Elliott Wave'},
    certify:{en:'This is to certify that', th:'ขอมอบเกียรติบัตรฉบับนี้เพื่อแสดงว่า'},
    body:{en:'has successfully completed the course <b>{c}</b> and passed the assessment at the <b>{l}</b> level.', th:'ได้สำเร็จการเรียนหลักสูตร <b>{c}</b> และผ่านการประเมินความรู้ในระดับ <b>{l}</b>'},
    scoreL:{en:'Final assessment score', th:'คะแนนการประเมิน'}, idL:{en:'Certificate No.', th:'เลขที่เกียรติบัตร'}, codeL:{en:'Check code', th:'รหัสตรวจสอบ'},
    givenL:{en:'Given on', th:'ให้ไว้ ณ วันที่'}, verify:{en:'Scan to verify this certificate', th:'สแกนเพื่อตรวจสอบความถูกต้อง'},
    specimen:{en:'SPECIMEN — NOT ISSUED', th:'SPECIMEN — ยังไม่ได้ออกเลข'},
    eyebrow:{en:'Certificate of Achievement', th:'Certificate of Achievement'}, tag:{en:'Verified credential', th:'เอกสารรับรองที่ตรวจสอบได้'},
    orgShort:{en:'Elliott Wave Classroom', th:'ห้องเรียน Elliott Wave'}, verifyAt:{en:'Verify online:', th:'ตรวจสอบออนไลน์:'},
    layoutL:{en:'Paper', th:'กระดาษ'}, land:{en:'A4 landscape', th:'A4 แนวนอน'}, port:{en:'A4 portrait', th:'A4 แนวตั้ง'},
    tabActive:{en:'Issued', th:'ออกแล้ว'}, tabArch:{en:'Archive folder', th:'แฟ้มจัดเก็บ'},
    arch:{en:'Move to archive', th:'ย้ายเข้าแฟ้ม'}, unarch:{en:'Move out', th:'ย้ายออก'}, del:{en:'Delete', th:'ลบ'}, delSure:{en:'Tap again to delete', th:'แตะอีกครั้งเพื่อลบ'},
    delNote:{en:'Deleted certificates show "not found" on the verification page.', th:'เกียรติบัตรที่ลบแล้ว หน้าตรวจสอบจะขึ้นว่า "ไม่พบในระบบ"'},
    editing:{en:'Editing', th:'กำลังแก้ไข'}, org:{en:'SPACEZ TERMINAL · Elliott Wave Classroom', th:'SPACEZ TERMINAL · ห้องเรียน Elliott Wave'}
  };
  function certBlank(){ var d = new Date(); return { id:'', name:'', nameEn:'', course:'Elliott Wave Analysis', level:'Foundation', score:'', date:d.getFullYear() + '-' + String(d.getMonth()+1).padStart(2,'0') + '-' + String(d.getDate()).padStart(2,'0'), issuedBy:'Noraset Boikaw', note:'', layout:'land' }; }
  var certData = certBlank(), certUi = { busy:false, msg:'', ok:false, list:null, tab:'act', delArm:'' };
  function certHash(s){ var h = 2166136261; for(var i = 0; i < s.length; i++){ h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return ('00000000' + h.toString(16).toUpperCase()).slice(-8); }
  function certCode(){ return certData.id ? certHash(certData.id + '|' + certData.name + '|' + certData.date).replace(/(.{4})/, '$1-') : '————-————'; }
  function certLevel(){ var l = certData.level; for(var i = 0; i < CT.lvls.length; i++) if(CT.lvls[i].en === l) return T(CT.lvls[i]); return l; }
  function certFmtDate(s){
    if(!s) return '';
    var p = s.split('-'); if(p.length !== 3) return s;
    var th = document.documentElement.getAttribute('lang') === 'th';
    var mTh = ['มกราคม','กุมภาพันธ์','มีนาคม','เมษายน','พฤษภาคม','มิถุนายน','กรกฎาคม','สิงหาคม','กันยายน','ตุลาคม','พฤศจิกายน','ธันวาคม'];
    var mEn = ['January','February','March','April','May','June','July','August','September','October','November','December'];
    return th ? (+p[2]) + ' ' + mTh[+p[1] - 1] + ' ' + (+p[0] + 543) : mEn[+p[1] - 1] + ' ' + (+p[2]) + ', ' + p[0];
  }
  /* Round AN: certificate v3 -- official layout with a quiet tech accent.
     White card stock, navy double frame, HUD corner brackets in the brand
     cyan->lime gradient, micro-text frame (carries the id + check code),
     faint Elliott-wave/candle watermark and dot grid. A4 landscape (default)
     or portrait -- certData.layout = 'land' | 'port'. */
  function certRand(seed){ var x = seed >>> 0; return function(){ x = (x * 1664525 + 1013904223) >>> 0; return x / 4294967296; }; }
  function certIsPort(){ return certData.layout === 'port'; }
  function certSecurityBg(){
    var port = certIsPort(), W = port ? 794 : 1123, H = port ? 1123 : 794, id = certData.id || 'SPECIMEN', code = certCode();
    var micro = ('SPACEZ TERMINAL · ELLIOTT WAVE CLASSROOM · VERIFIED CREDENTIAL · ' + id + ' · ' + code + ' · ').repeat(port ? 14 : 16);
    var rnd = certRand(parseInt(certHash(id), 16));
    var wv = [[0,0],[.13,.32],[.2,.2],[.43,.78],[.52,.6],[.68,1],[.77,.72],[.84,.84],[1,.5]];
    var x0 = 70, x1 = W - 70, yb = H - (port ? 150 : 120), yt = yb - (port ? 300 : 230);
    var wp = wv.map(function(p, k){ return (k ? 'L' : 'M') + (x0 + (x1 - x0) * p[0]).toFixed(1) + ' ' + (yb - (yb - yt) * p[1]).toFixed(1); }).join(' ');
    var cdl = '';
    for(var c = 0; c < 52; c++){
      var t = c / 51, seg = 0; while(seg < wv.length - 2 && wv[seg + 1][0] < t) seg++;
      var A = wv[seg], B = wv[seg + 1], f = (t - A[0]) / (B[0] - A[0]), v = A[1] + (B[1] - A[1]) * f, up = B[1] >= A[1];
      var cx = x0 + (x1 - x0) * t, cy = yb - (yb - yt) * v, hh = 8 + rnd() * 12;
      cdl += '<path d="M' + cx.toFixed(1) + ' ' + (cy - hh).toFixed(1) + ' V' + (cy + hh).toFixed(1) + '" class="ck"></path><rect x="' + (cx - 2.6).toFixed(1) + '" y="' + (cy - hh * .55).toFixed(1) + '" width="5.2" height="' + (hh * 1.1).toFixed(1) + '" class="' + (up ? 'cu' : 'cd') + '"></rect>';
    }
    function hud(x, y, sx, sy){ var L = 54; return '<path d="M' + x + ' ' + (y + sy * L) + ' V' + y + ' H' + (x + sx * L) + '" class="hud"></path><circle cx="' + (x + sx * 10) + '" cy="' + (y + sy * 10) + '" r="2.4" class="hudd"></circle>'; }
    var i1 = 22, i2 = 32, i3 = 40;
    return '<svg class="pr-cert-bg" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" aria-hidden="true">' +
      '<defs>' +
        '<linearGradient id="ctNeon" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#11b8e8"></stop><stop offset=".55" stop-color="#4f6bff"></stop><stop offset="1" stop-color="#7fc400"></stop></linearGradient>' +
        '<linearGradient id="ctArea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#11b8e8" stop-opacity=".07"></stop><stop offset="1" stop-color="#11b8e8" stop-opacity="0"></stop></linearGradient>' +
        '<radialGradient id="ctGlow" cx=".5" cy=".38" r=".6"><stop offset="0" stop-color="#eaf4ff"></stop><stop offset="1" stop-color="#ffffff" stop-opacity="0"></stop></radialGradient>' +
        '<pattern id="ctDots" width="14" height="14" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r=".7" class="dg"></circle></pattern>' +
        '<path id="ctMicro" d="M' + i3 + ' ' + i3 + ' H' + (W - i3) + ' V' + (H - i3) + ' H' + i3 + ' Z"></path>' +
      '</defs>' +

      '<rect x="' + i2 + '" y="' + i2 + '" width="' + (W - 2 * i2) + '" height="' + (H - 2 * i2) + '" fill="url(#ctDots)"></rect>' +
      '<path d="' + wp + ' L' + x1 + ' ' + yb + ' L' + x0 + ' ' + yb + ' Z" class="ar"></path>' +
      '<g class="wmk">' + cdl + '<path d="' + wp + '" class="wl"></path></g>' +
      '<image href="' + PR_LOGO + '" x="' + (W / 2 - 110) + '" y="' + (H / 2 - 130) + '" width="220" height="264" class="wm"></image>' +
      '<rect x="' + i1 + '" y="' + i1 + '" width="' + (W - 2 * i1) + '" height="' + (H - 2 * i1) + '" class="f1"></rect>' +
      '<rect x="' + i2 + '" y="' + i2 + '" width="' + (W - 2 * i2) + '" height="' + (H - 2 * i2) + '" class="f2"></rect>' +
      '<text class="mt"><textPath href="#ctMicro">' + esc(micro) + '</textPath></text>' +
      hud(i1 + 8, i1 + 8, 1, 1) + hud(W - i1 - 8, i1 + 8, -1, 1) + hud(i1 + 8, H - i1 - 8, 1, -1) + hud(W - i1 - 8, H - i1 - 8, -1, -1) +
      '</svg>';
  }
  function certURL(){ return EV_VIEW_BASE + '#/cert/' + encodeURIComponent(certData.id); }
  /* 2026-11-23 (b): a second signature on the certificate (e.g. a school director or a co-teacher).
     Kept in this browser only (localStorage spz.cert.co) — the certificate record on the server is unchanged. */
  var certCo = { on:0, n:'', r:'' };
  try { var cco = JSON.parse(localStorage.getItem('spz.cert.co') || 'null'); if(cco && typeof cco === 'object'){ certCo.on = cco.on ? 1 : 0; certCo.n = String(cco.n || ''); certCo.r = String(cco.r || ''); } } catch(e){}
  function certCoSave(){ try { localStorage.setItem('spz.cert.co', JSON.stringify(certCo)); } catch(e){} }
  function certificateHTML(){
    var d = certData, issued = !!d.id;
    var body = T(CT.body).replace('{c}', esc(d.course || '')).replace('{l}', esc(certLevel()));
    return '<div class="pr-sheet pr-cert' + (certIsPort() ? ' port' : '') + (certCo.on ? ' co2' : '') + '">' + certSecurityBg() +
      '<div class="pr-cert-in">' +
        '<div class="pr-cert-brand"><img src="' + PR_LOGO + '" alt=""><div><b>SPACEZ TERMINAL</b><span>' + esc(T(CT.orgShort)) + '</span></div></div>' +
        '<div class="pr-cert-eyebrow"><i></i>' + esc(T(CT.eyebrow)) + '<i></i></div>' +
        '<div class="pr-cert-big">' + esc(T(CT.big)) + '</div>' +
        '<div class="pr-cert-sub">' + esc(T(CT.bigSub)) + '</div>' +
        '<div class="pr-cert-cert">' + esc(T(CT.certify)) + '</div>' +
        '<div class="pr-cert-name">' + (d.name ? esc(d.name) : '&nbsp;') + '</div>' +
        '<div class="pr-cert-line"></div>' +
        (d.nameEn ? '<div class="pr-cert-name2">' + esc(d.nameEn) + '</div>' : '') +
        '<div class="pr-cert-body">' + body + '</div>' +
        (d.score ? '<div class="pr-cert-score"><span>' + esc(T(CT.scoreL)) + '</span><b>' + esc(d.score) + '</b></div>' : '') +
        '<div class="pr-cert-foot">' +
          '<div class="pr-cert-qr">' + (issued ? '<div class="qb">' + evQrSvg(certURL()) + '</div>' : '<div class="pr-cert-noqr">QR</div>') +
            '<div class="ids"><span>' + esc(T(CT.idL)) + '</span><b>' + esc(d.id || '—') + '</b><span>' + esc(T(CT.codeL)) + '</span><b>' + esc(certCode()) + '</b><em>' + esc(T(CT.verify)) + '</em></div></div>' +
          (certCo.on ? '<div class="pr-cert-sign co"><div class="ln"></div><b>' + (esc(certCo.n) || '&nbsp;') + '</b><span>' + (esc(certCo.r) || '&nbsp;') + '</span></div>' : '') +
          '<div class="pr-cert-sign"><div class="ln"></div><b>' + esc(d.issuedBy || '') + '</b><span>' + esc(T(CT.issuerRole)) + '</span></div>' +
          '<div class="pr-cert-sign"><div class="ln dt">' + esc(certFmtDate(d.date)) + '</div><b>' + esc(T(CT.givenL)) + '</b><span>' + esc(T(CT.org)) + '</span></div>' +
        '</div>' +
      '</div>' +
      (issued ? '' : '<div class="pr-cert-specimen">' + esc(T(CT.specimen)) + '</div>') +
    '</div>';
  }
  function certFormHTML(){
    var d = certData;
    function inp(k, lbl, type){ return '<label class="pr-ev-in"><span>' + esc(T(lbl)) + '</span><input type="' + (type || 'text') + '" data-ct="' + k + '" value="' + esc(d[k] || '') + '"></label>'; }
    var h = '<div class="pr-hint" style="margin-bottom:10px;">' + esc(T(CT.hint)) + '</div>';
    var stus = (evImp.list || []);
    if(stus.length){
      h += '<div class="pr-ev-h2" style="margin-top:0">' + esc(T(CT.fromStu)) + '</div><div class="pr-ann-chips" style="margin-bottom:10px;">' +
        stus.map(function(u){ return '<button type="button" class="pr-ann-chip" data-ct-stu="' + esc(u.username) + '">' + esc(evImpName(u)) + '</button>'; }).join('') + '</div>';
    } else if(getAdminKey() && !evImp.busy && !evImp.err){ setTimeout(function(){ evImpLoad(); }, 0); }
    h += inp('name', CT.nameTh) + inp('nameEn', CT.nameEn) + inp('course', CT.course) +
      '<div class="pr-ev-in"><span>' + esc(T(CT.level)) + '</span><div class="pr-ann-chips">' + CT.lvls.map(function(o){ return '<button type="button" class="pr-ann-chip' + (d.level === o.en ? ' on' : '') + '" data-ct-level="' + esc(o.en) + '">' + esc(T(o)) + '</button>'; }).join('') + '</div></div>' +
      '<div class="pr-ev-grid2">' + inp('score', CT.score) + inp('date', CT.date, 'date') + '</div>' + inp('issuedBy', CT.issuer) +
      '<div class="pr-ct-co"><label class="pr-rv-ck"><input type="checkbox" data-ctco="on"' + (certCo.on ? ' checked' : '') + '><span>' + esc(T({ en:'Add a second signature (e.g. director, co-teacher)', th:'เพิ่มช่องลงนามคนที่ 2 (เช่น ผู้อำนวยการ ครูร่วมสอน)' })) + '</span></label>' +
        (certCo.on ? '<div class="pr-ev-grid2"><label class="pr-ev-in"><span>' + esc(T({ en:'Name (empty = a line to sign)', th:'ชื่อ (เว้นว่าง = เว้นเส้นให้เซ็น)' })) + '</span><input type="text" data-ctco="n" value="' + esc(certCo.n) + '"></label>' +
          '<label class="pr-ev-in"><span>' + esc(T({ en:'Position', th:'ตำแหน่ง' })) + '</span><input type="text" data-ctco="r" value="' + esc(certCo.r) + '" placeholder="' + esc(T({ en:'e.g. School director', th:'เช่น ผู้อำนวยการโรงเรียน' })) + '"></label></div>' : '') + '</div>' +
      '<div class="pr-ev-in"><span>' + esc(T(CT.layoutL)) + '</span><div class="pr-ann-chips">' + ['land', 'port'].map(function(o){ return '<button type="button" class="pr-ann-chip' + ((d.layout || 'land') === o ? ' on' : '') + '" data-ct-layout="' + o + '">' + esc(T(CT[o])) + '</button>'; }).join('') + '</div></div>';
    if(d.id) h = '<div class="pr-ct-editing">' + esc(T(CT.editing)) + ' · <b>' + esc(d.id) + '</b></div>' + h;
    h += '<button type="button" class="pr-ev-bigbtn" data-ct-issue="1"' + (certUi.busy ? ' disabled' : '') + '>' + esc(T(d.id ? CT.update : CT.issue)) + '</button>';
    if(certUi.msg) h += '<div class="pr-ev-' + (certUi.ok ? 'ok' : 'err') + '" style="margin-top:8px;">' + esc(certUi.msg) + '</div>';
    if(d.id) h += '<button type="button" class="pr-ev-bigbtn ghost" data-ct-new="1">' + esc(T(CT.newOne)) + '</button>';
    h += '<div class="pr-ev-h2">' + esc(T(CT.list)) + '</div>';
    if(!certUi.list) h += '<button type="button" class="pr-ev-bigbtn ghost" data-ct-list="1">' + esc(T(CT.load)) + '</button>';
    else {
      var nAct = certUi.list.filter(function(c){ return !c.archived; }).length, nArc = certUi.list.length - nAct;
      h += '<div class="pr-ct-tabs"><button type="button" class="pr-ct-tab' + (certUi.tab === 'act' ? ' on' : '') + '" data-ct-tab="act">' + esc(T(CT.tabActive)) + ' <i>' + nAct + '</i></button>' +
        '<button type="button" class="pr-ct-tab' + (certUi.tab === 'arc' ? ' on' : '') + '" data-ct-tab="arc">📁 ' + esc(T(CT.tabArch)) + ' <i>' + nArc + '</i></button></div>';
      var rows = certUi.list.filter(function(c){ return certUi.tab === 'arc' ? !!c.archived : !c.archived; });
      h += '<div class="pr-cert-list">' + (rows.length ? rows.map(function(c){
        return '<div class="pr-cert-li' + (c.revoked ? ' off' : '') + (c.id === d.id ? ' cur' : '') + '"><div class="t"><b>' + esc(c.name) + '</b><span>' + esc(c.id) + ' · ' + esc(c.date || '') + (c.revoked ? ' · ' + esc(T(CT.revoked)) : '') + '</span></div>' +
          '<div class="a"><button type="button" class="pr-mini" data-ct-open="' + esc(c.id) + '">' + esc(T(CT.open)) + '</button>' +
          '<button type="button" class="pr-mini" data-ct-arc="' + esc(c.id) + '" data-on="' + (c.archived ? '0' : '1') + '">' + esc(T(c.archived ? CT.unarch : CT.arch)) + '</button>' +
          '<button type="button" class="pr-mini" data-ct-rev="' + esc(c.id) + '" data-on="' + (c.revoked ? '0' : '1') + '">' + esc(T(c.revoked ? CT.unrevoke : CT.revoke)) + '</button>' +
          '<button type="button" class="pr-mini danger" data-ct-del="' + esc(c.id) + '">' + esc(T(certUi.delArm === c.id ? CT.delSure : CT.del)) + '</button></div></div>';
      }).join('') : '<div class="pr-hint">—</div>') + '</div><div class="pr-hint" style="margin-top:6px;">' + esc(T(CT.delNote)) + '</div>';
    }
    return h;
  }
  /* 2026-11-23: report types added by part-99 -- { label, sheetHTML(ctx), formHTML?, handleClick?, handleInput?, after?, line? } */
  function extOf(t){ var X = window.__SPZ_PR_EXT; return X && Object.prototype.hasOwnProperty.call(X, t) ? X[t] : null; }
  function extCtx(){
    return { serial:serial(), logo:PR_LOGO, qr:evQrSvg, styleId:styleId, T:T, L:L, esc:esc, fmtPx:fmtPx, fmtChg:fmtChg, chgCls:chgCls, stocks:allStocks, qrPage:qrContactPageHTML,
      head:function(title, sub, meta){
        var now = new Date();
        return '<div class="pr-head"><img class="pr-logo" src="' + PR_LOGO + '" alt=""><div class="pr-brand">' + esc(T(UI.brand)) + '</div>' +
          '<div class="pr-title">' + esc(title) + '</div>' + (sub ? '<div class="pr-sub">' + esc(sub) + '</div>' : '') +
          '<div class="pr-meta"><span>' + esc(T(UI.generated)) + ': ' + esc(now.toLocaleString(L() === 'th' ? 'th-TH' : 'en-US')) + '</span>' + (meta || '') +
          '<span>' + esc(T(UI.serial)) + ': ' + esc(serial()) + '</span></div></div>';
      },
      foot:function(txt){ return '<div class="pr-foot">' + esc(txt || T(UI.disclaimer)) + '</div>'; },
      repaint:function(){ renderReport(); }, form:function(){ extMount(true); } };
  }
  /* part-99 (type chooser) drives the page through this */
  window.__SPZ_PR = {
    type:function(v){ if(v && v !== reportType){ reportType = v; paint(); } return reportType; },
    repaint:function(force){ if(force){ if(reportType === 'letter') ltMount(true); if(reportType === 'review') revMount(true); extMount(true); } paint(); }
  };
  function extMount(force){
    var w = sec && sec.querySelector('[data-pr="extWrap"]'), EX = extOf(reportType);
    if(!w || !EX || !EX.formHTML) return;
    var a = document.activeElement;
    if(!force && a && w.contains(a) && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)) return;
    var st = w.scrollTop; w.innerHTML = EX.formHTML(extCtx()); w.scrollTop = st;
  }
  function ltMount(force){
    var w = sec && sec.querySelector('[data-pr="ltWrap"]');
    if(!w || !window.__SPZ_LETTER) return;
    var a = document.activeElement;
    if(!force && a && w.contains(a) && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)) return;
    var st = w.scrollTop; w.innerHTML = window.__SPZ_LETTER.formHTML(); w.scrollTop = st;
  }
  function revMount(force){
    var w = sec && sec.querySelector('[data-pr="revWrap"]');
    if(!w || !window.__SPZ_REVIEWFORM) return;
    var a = document.activeElement;
    if(!force && a && w.contains(a) && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)) return;
    w.innerHTML = window.__SPZ_REVIEWFORM.formHTML();
  }
  function certMount(force){
    var w = sec && sec.querySelector('[data-pr="certWrap"]');
    if(!w) return;
    var a = document.activeElement;
    if(!force && a && w.contains(a) && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)) return;
    w.innerHTML = certFormHTML();
  }
  function certApi(path, method, body){
    var key = getAdminKey();
    if(!key) return Promise.resolve(null);
    return fetch(WORKER_BASE + path, { method:method, headers:{ 'X-Admin-Key':key, 'Content-Type':'application/json' }, body: body ? JSON.stringify(body) : undefined })
      .then(function(r){ return r.ok ? r.json() : null; }).catch(function(){ return null; });
  }
  function certIssue(){
    if(!certData.name.trim()){ certUi.msg = T(CT.needName); certUi.ok = false; certMount(true); return; }
    certUi.busy = true; certUi.msg = T(CT.saving); certUi.ok = true; certMount(true);
    certApi('/api/admin/certs/save', 'POST', certData).then(function(j){
      certUi.busy = false;
      if(j && j.id){ certData.id = j.id; certUi.msg = T(CT.issued) + ' · ' + j.id; certUi.ok = true; certUi.list = null; }
      else { certUi.msg = T(CT.bad); certUi.ok = false; }
      certMount(true); renderReport();
    });
  }
  function certHandleInput(t){
    if(t.hasAttribute && t.hasAttribute('data-ctco')){
      var ck = t.getAttribute('data-ctco');
      if(ck === 'on'){ certCo.on = t.checked ? 1 : 0; certCoSave(); setTimeout(function(){ certMount(true); }, 0); return true; }
      certCo[ck === 'n' ? 'n' : 'r'] = t.value; certCoSave(); return true;
    }
    if(!t.hasAttribute || !t.hasAttribute('data-ct')) return false;
    certData[t.getAttribute('data-ct')] = t.value; return true;
  }
  function certHandleClick(t){
    var lv = t.closest('[data-ct-level]');
    if(lv){ certData.level = lv.getAttribute('data-ct-level'); certMount(true); renderReport(); return true; }
    var st = t.closest('[data-ct-stu]');
    if(st){ var un = st.getAttribute('data-ct-stu'); (evImp.list || []).forEach(function(u){ if(u.username === un){ certData = certBlank(); certData.name = evImpName(u); } }); certUi.msg = ''; certMount(true); renderReport(); return true; }
    if(t.closest('[data-ct-issue]')){ certIssue(); return true; }
    if(t.closest('[data-ct-new]')){ certData = certBlank(); certUi.msg = ''; certMount(true); renderReport(); return true; }
    if(t.closest('[data-ct-list]')){ certApi('/api/admin/certs/list', 'GET').then(function(j){ certUi.list = (j && j.certs) || []; certMount(true); }); return true; }
    function reload(){ certApi('/api/admin/certs/list', 'GET').then(function(j){ certUi.list = (j && j.certs) || []; certMount(true); }); }
    var lay = t.closest('[data-ct-layout]');
    if(lay){ certData.layout = lay.getAttribute('data-ct-layout'); certMount(true); renderReport(); return true; }
    var tb = t.closest('[data-ct-tab]');
    if(tb){ certUi.tab = tb.getAttribute('data-ct-tab'); certMount(true); return true; }
    var ar = t.closest('[data-ct-arc]');
    if(ar){ certApi('/api/admin/certs/revoke', 'POST', { id:ar.getAttribute('data-ct-arc'), archive:ar.getAttribute('data-on') === '1' }).then(reload); return true; }
    var dl = t.closest('[data-ct-del]');
    if(dl){
      var did = dl.getAttribute('data-ct-del');
      if(certUi.delArm !== did){ certUi.delArm = did; certMount(true); setTimeout(function(){ if(certUi.delArm === did){ certUi.delArm = ''; certMount(true); } }, 4000); return true; }
      certUi.delArm = '';
      certApi('/api/admin/certs/revoke', 'POST', { id:did, delete:true }).then(function(){ if(certData.id === did){ certData = certBlank(); renderReport(); } reload(); });
      return true;
    }
    var op = t.closest('[data-ct-open]');
    if(op){ var id = op.getAttribute('data-ct-open'); (certUi.list || []).forEach(function(c){ if(c.id === id){ certData = certBlank(); Object.keys(certData).forEach(function(k){ if(c[k] != null) certData[k] = String(c[k]); }); certData.id = c.id; } }); certUi.msg = ''; certMount(true); renderReport(); return true; }
    var rv = t.closest('[data-ct-rev]');
    if(rv){ certApi('/api/admin/certs/revoke', 'POST', { id:rv.getAttribute('data-ct-rev'), revoke:rv.getAttribute('data-on') === '1' }).then(function(){ certUi.list = null; certApi('/api/admin/certs/list', 'GET').then(function(j){ certUi.list = (j && j.certs) || []; certMount(true); }); }); return true; }
    return false;
  }

  /* ---- Student Evaluation <- Classroom Exam results ---- */
  var evImp = { list:null, busy:false, err:'', sel:'', skills:[] };
  var EV_IMP = {
    h:{en:'Import from Classroom Exam',th:'ดึงผลจากข้อสอบห้องเรียน'},
    load:{en:'Load students',th:'โหลดรายชื่อ'}, go:{en:'Fill the form from this result',th:'เติมใบประเมินจากผลนี้'},
    pick:{en:'Tap a student — name, exam account and every allowed exam set fill in automatically (finished = score, not finished = “not taken yet”). Then just add your ratings and comments.',th:'แตะชื่อนักเรียน — ชื่อ บัญชีสอบ และข้อสอบทุกชุดที่อนุญาตจะเติมให้อัตโนมัติ (สอบแล้ว = คะแนน, ยังไม่สอบ = “ยังไม่เข้าสอบ”) จากนั้นแค่ให้คะแนนและเขียนความเห็น'}, none:{en:'No students yet.',th:'ยังไม่มีนักเรียนในห้องสอบ'},
    workerOld:{en:'The Worker has no classroom-exam endpoints yet. Paste the new line-qr-worker.js into Cloudflare.',th:'Worker ยังไม่มีระบบข้อสอบ ต้องวางไฟล์ line-qr-worker.js ใหม่ใน Cloudflare'},
    loading:{en:'Loading students…', th:'กำลังโหลดรายชื่อ…'}, noSets:{en:'No exam allowed yet', th:'ยังไม่ได้อนุญาตข้อสอบ'}, pickBtn:{en:'Use this student', th:'เลือกคนนี้'}, picked:{en:'✓ In the report', th:'✓ อยู่ในใบประเมินแล้ว'}, absent:{en:'Not taken yet', th:'ยังไม่เข้าสอบ'},
    use:{en:'import', th:'นำเข้า'}, doing:{en:'in progress', th:'กำลังสอบ'}, notyet:{en:'not taken', th:'ยังไม่สอบ'}, nameOnly:{en:'Pick this student (name only)', th:'เลือกนักเรียนคนนี้ (เอาแค่ชื่อ)'}, all:{en:'Import every finished set', th:'นำเข้าทุกชุดที่สอบเสร็จ'}, reload:{en:'Reload list', th:'โหลดรายชื่อใหม่'},
    bad:{en:'Could not load. Check the admin key.',th:'โหลดไม่สำเร็จ ตรวจรหัสแอดมิน'}, round:{en:'Classroom exam',th:'ข้อสอบห้องเรียน'},
    note:{en:'Skill scores come from the questions linked to each skill (accuracy × 5). You can edit everything after filling.',th:'คะแนนทักษะคำนวณจากคำถามที่ผูกกับแต่ละทักษะ (ความแม่นยำ × 5) กรอกแล้วแก้ไขได้ทุกช่อง'}
  };
  function evImpLoad(){
    var key = getAdminKey();
    if(!key){ evImp.err = T(EV_IMP.bad); evMountForm(true); return; }
    evImp.busy = true; evImp.err = ''; evMountForm(true);
    fetch(WORKER_BASE + '/api/admin/cexam/list', { headers:{ 'X-Admin-Key': key } }).then(function(r){
      if(r.status === 404){ evImp.err = T(EV_IMP.workerOld); return null; }
      if(!r.ok){ evImp.err = T(EV_IMP.bad); return null; }
      return r.json();
    }).then(function(j){
      if(j) evImp.list = j.users || [];
      return fetch(WORKER_BASE + '/api/admin/cexam/sets', { headers:{ 'X-Admin-Key': key } }).then(function(r){ return r.ok ? r.json() : null; }).then(function(x){ if(x && x.sets) evExSets = x.sets; }).catch(function(){});
    }).catch(function(){ evImp.err = T(EV_IMP.bad); })
      .then(function(){ evImp.busy = false; evMountForm(true); });
  }
  function evImpName(u){ return u.displayName || u.note || u.username; }
  function evDay(t){ var f = new Date(t); return f.getFullYear() + '-' + String(f.getMonth()+1).padStart(2,'0') + '-' + String(f.getDate()).padStart(2,'0'); }
  function evImpExams(u){
    var order = {}; evExSets.forEach(function(x, i){ order[x.id] = i; });
    return (u.exams || u.results || []).filter(function(x){ return x.status === 'done' || x.allow; })
      .sort(function(a, b){ return (order[a.setId] == null ? 99 : order[a.setId]) - (order[b.setId] == null ? 99 : order[b.setId]); });
  }
  /* Pick a student: fills the name, the exam account, and one row per exam set (finished = score, otherwise "not taken yet"). */
  function evImpPick(un){
    var key = getAdminKey();
    var u = null; (evImp.list || []).forEach(function(x){ if(x.username === un) u = x; });
    if(!u) return;
    var d = evData;
    d.rounds = d.rounds.filter(function(r){ return r && !r.imp && (r.name || r.score || r.max || r.date); });
    (evImp.skills || []).forEach(function(k){ delete d.sc[k]; }); evImp.skills = [];
    d.name = evImpName(u);
    d.examUser = u.username; d.examPass = u.password || ''; evAccFill(u);
    d.topics = {}; Object.keys(u.learned || {}).forEach(function(k){ d.topics[k] = 1; });
    var exs = evImpExams(u);
    var pend = null; exs.forEach(function(x){ if(!pend && x.allow && x.status !== 'done') pend = x; });
    d.examSetId = pend ? pend.setId : ''; d.examSet = pend ? evSetTitle(pend.setId) : '';
    d.nextExam = pend && pend.openAt ? evDay(pend.openAt) : '';
    evImp.sel = un;
    var rows = exs.map(function(x){
      var title = evSetTitle(x.setId) || x.setId;
      if(x.status === 'done') return { name:title, date:x.finishedAt ? evDay(x.finishedAt) : '', score:String(x.score), max:String(x.total), imp:1 };
      return { name:title, date:'', score:'', max:'', st:x.status === 'started' ? 'started' : 'absent', imp:1 };
    });
    d.rounds = rows.concat(d.rounds);
    while(d.rounds.length < 4) d.rounds.push({});
    evMountForm(true); renderReport();
    var done = exs.filter(function(x){ return x.status === 'done'; });
    if(!done.length || !key) return;
    Promise.all(done.map(function(t){
      return fetch(WORKER_BASE + '/api/admin/cexam/result?username=' + encodeURIComponent(un) + '&set=' + encodeURIComponent(t.setId), { headers:{ 'X-Admin-Key': key } })
        .then(function(r){ return r.ok ? r.json() : null; }).catch(function(){ return null; });
    })).then(function(rs){
      if(evImp.sel !== un) return;
      var acc = {};
      rs.forEach(function(j){ (j && j.review || []).forEach(function(q){ if(q.skill){ var a = acc[q.skill] || (acc[q.skill] = { n:0, ok:0 }); a.n++; if(q.ok) a.ok++; } }); });
      Object.keys(acc).forEach(function(k){ d.sc[k] = String(Math.round(acc[k].ok / acc[k].n * 5)); evImp.skills.push(k); });
      evMountForm(true); renderReport();
    });
  }
  function evImpHTML(){
    var h = '<div class="pr-ev-imp"><div class="pr-ev-h2" style="margin-top:0">' + esc(T(EV_IMP.h)) + '</div>';
    if(!evImp.list){
      if(!evImp.busy && !evImp.err && getAdminKey()) setTimeout(evImpLoad, 0);
      h += '<button type="button" class="pr-ev-bigbtn" data-ev-load="1">' + esc(T(evImp.busy ? EV_IMP.loading : EV_IMP.load)) + '</button>';
    } else if(!evImp.list.length){
      h += '<div class="pr-hint">' + esc(T(EV_IMP.none)) + '</div><button type="button" class="pr-ev-bigbtn ghost" data-ev-load="1">' + esc(T(EV_IMP.reload)) + '</button>';
    } else {
      h += '<div class="pr-hint" style="margin-bottom:10px;">' + esc(T(EV_IMP.pick)) + '</div><div class="pr-ev-stus">' + evImp.list.map(function(u){
        var res = evImpExams(u).map(function(x){
          var ttl = esc(evSetTitle(x.setId) || x.setId);
          if(x.status === 'done') return '<span class="pr-ev-rchip done">' + ttl + ' · ' + esc(x.percent) + '%</span>';
          if(x.status === 'started') return '<span class="pr-ev-rchip busy">' + ttl + ' · ' + esc(T(EV_IMP.doing)) + '</span>';
          return '<span class="pr-ev-rchip">' + ttl + ' · ' + esc(T(EV_IMP.notyet)) + '</span>';
        }).join('');
        var on = evImp.sel === u.username;
        return '<button type="button" class="pr-ev-stu' + (on ? ' on' : '') + '" data-ev-imppick="' + esc(u.username) + '"><span class="pr-ev-stu-h"><b>' + esc(evImpName(u)) + '</b><span>' + esc(u.username) + '</span></span>' +
          '<span class="pr-ev-stu-r">' + (res || '<span class="pr-ev-rchip">' + esc(T(EV_IMP.noSets)) + '</span>') + '</span>' +
          '<span class="pr-ev-stu-go">' + esc(T(on ? EV_IMP.picked : EV_IMP.pickBtn)) + '</span></button>';
      }).join('') + '</div><button type="button" class="pr-ev-bigbtn ghost" data-ev-load="1">' + esc(T(evImp.busy ? EV_IMP.loading : EV_IMP.reload)) + '</button><div class="pr-hint" style="margin-top:8px;">' + esc(T(EV_IMP.note)) + '</div>';
    }
    if(evImp.err) h += '<div class="pr-hint" style="color:#ff7a8c;margin-top:6px;">' + esc(evImp.err) + '</div>';
    return h + '</div>';
  }

  function evFormHTML(){
    var d = evData;
    function inp(k, lbl, type, ph){
      return '<label class="pr-ev-in"><span>' + esc(T(lbl)) + '</span><input type="' + (type || 'text') + '" data-ev="' + k + '" value="' + esc(d[k] || '') + '"' + (ph ? ' placeholder="' + esc(ph) + '"' : '') + '></label>';
    }
    var h = evImpHTML() + evOnlineHTML() + inp('name', EV_TXT.name) + '<div class="pr-ev-grid2">' + inp('cls', EV_TXT.cls) + inp('date', EV_TXT.date, 'date') + '</div>' + inp('by', EV_TXT.by);
    h += '<div class="pr-ev-in"><span>' + esc(T(EV_TXT.level)) + '</span><div class="pr-ann-chips">' +
      EV_TXT.lvOpts.map(function(o){ return '<button type="button" class="pr-ann-chip' + (d.level === o.en ? ' on' : '') + '" data-ev-level="' + esc(o.en) + '">' + esc(T(o)) + '</button>'; }).join('') + '</div></div>';
    h += '<div class="pr-ev-grid2">' + inp('attended', EV_TXT.attended, 'number') + inp('sessions', EV_TXT.sessions, 'number') + '</div>';
    h += '<div class="pr-ev-h2">' + esc(T(EV_TXT.lessonsF)) + '</div><div class="pr-hint" style="margin:0 0 8px;">' + esc(T(EV_TXT.lessonsHint)) + '</div><div class="pr-ev-lesf">' +
      EV_LESSONS.map(function(c, i){ var on = !!d.topics[c[0]]; return '<button type="button" class="pr-ev-lesb' + (on ? ' on' : '') + '" data-ev-topic="' + c[0] + '"><i>' + (on ? '✓' : (i + 1)) + '</i>' + esc(evLessonName(c)) + '</button>'; }).join('') +
      '</div><div class="pr-ev-btnrow"><button type="button" class="pr-mini" data-ev-topicall="1">' + esc(T(EV_TXT.lessonsAll)) + '</button><button type="button" class="pr-mini" data-ev-topicnone="1">' + esc(T(EV_TXT.lessonsNone)) + '</button></div>';
    h += '<div class="pr-ev-h2">' + esc(T(EV_TXT.rounds)) + '</div><div class="pr-ev-rows">';
    d.rounds.forEach(function(r, i){
      h += '<div class="pr-ev-rrow"><b>' + (i + 1) + '</b>' +
        '<input type="text" data-evr="name" data-i="' + i + '" value="' + esc(r.name || '') + '" placeholder="' + esc(T(EV_TXT.rName)) + '">' +
        '<input type="number" inputmode="decimal" data-evr="score" data-i="' + i + '" value="' + esc(r.score == null ? '' : r.score) + '" placeholder="' + esc(T(EV_TXT.rScore)) + '">' +
        '<input type="number" inputmode="decimal" data-evr="max" data-i="' + i + '" value="' + esc(r.max == null ? '' : r.max) + '" placeholder="' + esc(T(EV_TXT.rMax)) + '"></div>';
    });
    h += '</div><button type="button" class="pr-mini" data-ev-add="1">' + esc(T(EV_TXT.addRound)) + '</button>';
    function chips(attr, key, cur, cls){
      var o = '<div class="pr-ev-chips' + (cls ? ' ' + cls : '') + '">';
      for(var n = 0; n <= 5; n++) o += '<button type="button" class="pr-ev-chip' + (cur !== null && cur === n ? ' on' : '') + '" ' + attr + '="' + key + '" data-v="' + n + '">' + n + '</button>';
      return o + '</div>';
    }
    function skills(list, title){
      return '<div class="pr-ev-h2">' + esc(T(title)) + '</div>' + list.map(function(it){
        var v = evNum(d.sc[it.k]), pv = evNum(d.prev[it.k]);
        return '<div class="pr-ev-sk2"><span>' + esc(T(it)) + '</span>' +
          (d.cmp ? '<div class="pr-ev-sk2r"><em>' + esc(T(EV_TXT.prevL)) + '</em>' + chips('data-ev-pv', it.k, pv, 'mute') + '</div><div class="pr-ev-sk2r"><em>' + esc(T(EV_TXT.nowL)) + '</em>' + chips('data-ev-sc', it.k, v) + '</div>'
                 : chips('data-ev-sc', it.k, v)) + '</div>';
      }).join('');
    }
    h += '<div class="pr-ev-h2">' + esc(T(EV_TXT.readyT)) + '</div><div class="pr-ann-chips">' +
      EV_TXT.ready.map(function(o){ return '<button type="button" class="pr-ann-chip pr-ev-rd' + (d.ready === o.k ? ' on' : '') + '" data-ev-ready="' + o.k + '" style="' + (d.ready === o.k ? 'border-color:' + o.c + ';color:' + o.c : '') + '">' + esc(T(o)) + '</button>'; }).join('') + '</div>';
    h += '<button type="button" class="pr-ann-chip' + (d.cmp ? ' on' : '') + '" data-ev-cmp="1" style="margin-top:10px;">' + (d.cmp ? '✓ ' : '') + esc(T(EV_TXT.cmpT)) + '</button>';
    h += skills(EV_EW, EV_TXT.ew) + skills(EV_OTHER, EV_TXT.other);
    h += '<div class="pr-ev-h2">' + esc(T(EV_TXT.optT)) + '</div><div class="pr-hint" style="margin:0 0 8px;">' + esc(T(EV_TXT.optHint)) + '</div><div class="pr-ev-opts">' +
      EV_TXT.optSecs.map(function(o){ var on = evOpt(o.k); return '<button type="button" class="pr-ev-opt' + (on ? ' on' : '') + '" data-ev-opt="' + o.k + '"><i>' + (on ? '✓' : '') + '</i>' + esc(T(o)) + '</button>'; }).join('') + '</div>';
    if(evOpt('prac')) h += '<div class="pr-ev-h2">' + esc(T(EV_TXT.pracT)) + '</div><div class="pr-ev-grid2">' + inp('pracDone', EV_TXT.pracDone, 'number') + inp('pracOk', EV_TXT.pracOk, 'number') + '</div>';
    if(evOpt('next')) h += '<div class="pr-ev-h2">' + esc(T(EV_TXT.nextT)) + '</div><div class="pr-ann-chips">' + EV_TXT.nextOpts.map(function(o){ return '<button type="button" class="pr-ann-chip' + (d.nextStep === o.k ? ' on' : '') + '" data-ev-next="' + o.k + '">' + esc(T(o)) + '</button>'; }).join('') + '</div>';
    if(evOpt('plan')){
    h += '<div class="pr-ev-h2">' + esc(T(EV_TXT.planT).replace('{N}', d.planDays || '10')) + '</div><div class="pr-ann-chips" style="margin-bottom:10px;">' +
      ['7', '10', '14', '30'].map(function(n){ return '<button type="button" class="pr-ann-chip' + (d.planDays === n ? ' on' : '') + '" data-ev-pdays="' + n + '">' + n + ' ' + esc(T(EV_TXT.daysU)) + '</button>'; }).join('') + '</div>';
    for(var pi = 0; pi < Math.max(3, d.plan.length); pi++){
      var pr0 = d.plan[pi] || {};
      h += '<div class="pr-ev-prow"><b>' + (pi + 1) + '</b><input type="text" data-evp="task" data-i="' + pi + '" value="' + esc(pr0.task || '') + '" placeholder="' + esc(T(EV_TXT.planTask)) + '"><input type="date" data-evp="from" data-i="' + pi + '" value="' + esc(pr0.from || '') + '" title="' + esc(T(EV_TXT.planFrom)) + '"><input type="date" data-evp="due" data-i="' + pi + '" value="' + esc(pr0.due || '') + '" title="' + esc(T(EV_TXT.planDue)) + '"><button type="button" class="pr-ev-x" data-ev-plandel="' + pi + '" title="' + esc(T(EV_TXT.planDel)) + '">×</button></div>';
    }
    h += '<button type="button" class="pr-mini" data-ev-planadd="1">' + esc(T(EV_TXT.planAdd)) + '</button>';
    }
    if(evOpt('sched')){
    h += '<div class="pr-ev-h2">' + esc(T(EV_TXT.schedT)) + '</div><datalist id="evLessonList">' + EV_LESSONS.map(function(c){ return '<option value="' + esc(evLessonName(c)) + '">'; }).join('') + '</datalist>';
    for(var si = 0; si < Math.max(3, d.sched.length); si++){
      var sr = d.sched[si] || {};
      h += '<div class="pr-ev-srow"><b>' + (si + 1) + '</b><input type="date" data-evq="from" data-i="' + si + '" value="' + esc(sr.from || '') + '" title="' + esc(T(EV_TXT.schedFrom)) + '"><input type="date" data-evq="to" data-i="' + si + '" value="' + esc(sr.to || '') + '" title="' + esc(T(EV_TXT.schedTo)) + '">' +
        '<input type="text" list="evLessonList" data-evq="topic" data-i="' + si + '" value="' + esc(sr.topic || '') + '" placeholder="' + esc(T(EV_TXT.schedTopic)) + '"><button type="button" class="pr-ev-x" data-ev-scheddel="' + si + '">×</button></div>';
    }
    h += '<button type="button" class="pr-mini" data-ev-schedadd="1">' + esc(T(EV_TXT.schedAdd)) + '</button>';
    }
    function ta(k, lbl){ return '<label class="pr-ev-in"><span>' + esc(T(lbl)) + '</span><textarea rows="3" data-ev="' + k + '">' + esc(d[k] || '') + '</textarea></label>'; }
    h += '<div class="pr-ev-h2">' + esc(T(EV_TXT.summary)) + '</div>' + ta('strengths', EV_TXT.strengths) + ta('improve', EV_TXT.improve) + ta('covered', EV_TXT.coveredNote) + (evOpt('prac') ? ta('repeat', EV_TXT.repeat) : '') + ta('goal', EV_TXT.goal) + (evOpt('resources') ? ta('resources', EV_TXT.resources) : '') +
      '<div class="pr-ev-h2">' + esc(T(EV_TXT.exTitle)) + '</div><button type="button" class="pr-ann-chip' + (d.showExam ? ' on' : '') + '" data-ev-showexam="1">' + (d.showExam ? '✓ ' : '') + esc(T(EV_TXT.showExam)) + '</button>' +
      (d.showExam ? '<div class="pr-ev-exbox">' + inp('nextExam', EV_TXT.nextExam, 'date') + '<div class="pr-ev-grid2">' + inp('exFrom', EV_TXT.exFrom, 'date') + inp('exTo', EV_TXT.exTo, 'date') + '</div>' + evExChips() + '<button type="button" class="pr-mini" data-ev-exset="1">' + esc(T(EV_TXT.exSet)) + '</button>' + (evOnline.exMsg ? '<div class="pr-ev-' + (evOnline.exOk ? 'ok' : 'err') + '">' + esc(evOnline.exMsg) + '</div>' : '') + '</div>' : '') +
      (evOpt('homework') ? ta('homework', EV_TXT.homework) : '') + ta('comment', EV_TXT.comment);
    h += '<button type="button" class="pr-mini" data-ev-clear="1" style="margin-top:8px;">' + esc(T(EV_TXT.clear)) + '</button>';
    return h;
  }
  function evMountForm(force){
    var w = sec && sec.querySelector('[data-pr="evWrap"]');
    if(!w) return;
    var active = document.activeElement;
    if(!force && active && w.contains(active) && /^(INPUT|TEXTAREA|SELECT)$/.test(active.tagName)) return;   /* never rebuild while she is typing in it */
    w.innerHTML = '<div class="pr-hint" style="margin-bottom:10px;">' + esc(T(EV_TXT.hint)) + '</div>' + evFormHTML();
  }
  function evHandleInput(t){
    if(t.hasAttribute('data-ev')){ evData[t.getAttribute('data-ev')] = t.value; return true; }
    if(t.hasAttribute('data-evr')){ var i = +t.getAttribute('data-i'); evData.rounds[i] = evData.rounds[i] || {}; evData.rounds[i][t.getAttribute('data-evr')] = t.value; return true; }
    if(t.hasAttribute('data-evs')){ evData.sc[t.getAttribute('data-evs')] = t.value; return true; }
    if(t.hasAttribute('data-evq')){ var qi = +t.getAttribute('data-i'); evData.sched[qi] = evData.sched[qi] || {}; evData.sched[qi][t.getAttribute('data-evq')] = t.value; return true; }
    if(t.hasAttribute('data-evp')){ var pi = +t.getAttribute('data-i'); evData.plan[pi] = evData.plan[pi] || {}; evData.plan[pi][t.getAttribute('data-evp')] = t.value; return true; }
    return false;
  }
  function evHandleClick(t){
    var lv = t.closest('[data-ev-level]');
    if(lv){ var v = lv.getAttribute('data-ev-level'); evData.level = evData.level === v ? '' : v; evMountForm(true); renderReport(); return true; }
    var exs = t.closest('[data-ev-exset2]');
    if(exs){ var sid = exs.getAttribute('data-ev-exset2'); evData.examSetId = evData.examSetId === sid ? '' : sid; evData.examSet = evData.examSetId ? evSetTitle(sid) : ''; evMountForm(true); renderReport(); if(evData.examUser && evData.examSetId) evExSet(); return true; }
    var exu = t.closest('[data-ev-exu]');
    if(exu){ var un = exu.getAttribute('data-ev-exu'); if(evData.examUser === un){ evData.examUser = ''; evData.examPass = ''; evData.examAcc = ''; } else { evData.examUser = un; evData.examPass = exu.getAttribute('data-pw') || ''; var cu = null; (evExUsers || []).forEach(function(x){ if(x.username === un) cu = x; }); evData.examSetId = cu ? (cu.setId || 'main') : ''; evData.examSet = evSetTitle(evData.examSetId); evAccFill(cu); } evMountForm(true); renderReport(); if(evData.examUser && evData.nextExam) evExSet(); return true; }
    if(t.closest('[data-ev-exload]')){ evExUsers = null; evMountForm(true); return true; }
    if(t.closest('[data-ev-exset]')){ evExSet(); return true; }
    if(t.closest('[data-ev-save]')){ evSave(); return true; }
    if(t.closest('[data-ev-export]')){ evExport(); return true; }
    if(t.closest('[data-ev-importbtn]')){ var fi = sec && sec.querySelector('[data-ev-importfile]'); if(fi) fi.click(); return true; }
    if(t.closest('[data-ev-loadlist]')){ evListLoad(); return true; }
    var ro = t.closest('[data-ev-rowopen]'); if(ro){ evOpen(ro.getAttribute('data-ev-rowopen')); return true; }
    var rr = t.closest('[data-ev-rowrev]'); if(rr){ evLink('revoke', rr.getAttribute('data-ev-rowrev')); return true; }
    var rd2 = t.closest('[data-ev-rowdel]'); if(rd2){ evLink('delete', rd2.getAttribute('data-ev-rowdel')); return true; }
    var la = t.closest('[data-ev-linkact]');
    if(la){ evLink(la.getAttribute('data-ev-linkact')); return true; }
    if(t.closest('[data-ev-shareon]')){ evOnline.share = !evOnline.share; evMountForm(true); return true; }
    if(t.closest('[data-ev-copy]')){
      var lb = sec && sec.querySelector('[data-ev-linkbox]');
      if(lb){ lb.select(); try { navigator.clipboard.writeText(lb.value); } catch(e){ try { document.execCommand('copy'); } catch(e2){} } evOnline.msg = T(EV_TXT.onCopied); evOnline.err = ''; evMountForm(true); }
      return true;
    }
    var sk = t.closest('[data-ev-sc]');
    if(sk){ var kk = sk.getAttribute('data-ev-sc'), vv = sk.getAttribute('data-v'); evData.sc[kk] = String(evData.sc[kk]) === vv ? '' : vv; evMountForm(true); renderReport(); return true; }
    var pvb = t.closest('[data-ev-pv]');
    if(pvb){ var k2 = pvb.getAttribute('data-ev-pv'), v2 = pvb.getAttribute('data-v'); evData.prev[k2] = String(evData.prev[k2]) === v2 ? '' : v2; evMountForm(true); renderReport(); return true; }
    var rdb = t.closest('[data-ev-ready]');
    if(rdb){ var rv = rdb.getAttribute('data-ev-ready'); evData.ready = evData.ready === rv ? '' : rv; evMountForm(true); renderReport(); return true; }
    var opb = t.closest('[data-ev-opt]');
    if(opb){ var ok = opb.getAttribute('data-ev-opt'); evOpt(ok); evData.opt[ok] = evData.opt[ok] ? 0 : 1; evMountForm(true); renderReport(); return true; }
    var nxb = t.closest('[data-ev-next]');
    if(nxb){ var nk = nxb.getAttribute('data-ev-next'); evData.nextStep = evData.nextStep === nk ? '' : nk; evMountForm(true); renderReport(); return true; }
    if(t.closest('[data-ev-cmp]')){ evData.cmp = !evData.cmp; evMountForm(true); renderReport(); return true; }
    var tp = t.closest('[data-ev-topic]');
    if(tp){ var tk = tp.getAttribute('data-ev-topic'); var nv = !evData.topics[tk]; if(nv) evData.topics[tk] = 1; else delete evData.topics[tk]; var lo = {}; lo[tk] = nv; evSyncLearned(lo); evMountForm(true); renderReport(); return true; }
    if(t.closest('[data-ev-topicall]')){ var la = {}; EV_LESSONS.forEach(function(c){ evData.topics[c[0]] = 1; la[c[0]] = true; }); evSyncLearned(la); evMountForm(true); renderReport(); return true; }
    if(t.closest('[data-ev-topicnone]')){ var ln = {}; EV_LESSONS.forEach(function(c){ ln[c[0]] = false; }); evData.topics = {}; evSyncLearned(ln); evMountForm(true); renderReport(); return true; }
    var pdy = t.closest('[data-ev-pdays]');
    if(pdy){ evData.planDays = pdy.getAttribute('data-ev-pdays'); evMountForm(true); renderReport(); return true; }
    if(t.closest('[data-ev-showexam]')){ evData.showExam = !evData.showExam; evMountForm(true); renderReport(); return true; }
    if(t.closest('[data-ev-schedadd]')){ if(evData.sched.length < 12) evData.sched.push({}); evMountForm(true); renderReport(); return true; }
    var sdl = t.closest('[data-ev-scheddel]');
    if(sdl){ var si2 = +sdl.getAttribute('data-ev-scheddel'); if(evData.sched.length > 3) evData.sched.splice(si2, 1); else evData.sched[si2] = {}; evMountForm(true); renderReport(); return true; }
    if(t.closest('[data-ev-planadd]')){ if(evData.plan.length < 10) evData.plan.push({}); evMountForm(true); renderReport(); return true; }
    var pdl = t.closest('[data-ev-plandel]');
    if(pdl){ var pi2 = +pdl.getAttribute('data-ev-plandel'); if(evData.plan.length > 3) evData.plan.splice(pi2, 1); else evData.plan[pi2] = {}; evMountForm(true); renderReport(); return true; }
    if(t.closest('[data-ev-add]')){ evData.rounds.push({}); evMountForm(true); renderReport(); return true; }
    if(t.closest('[data-ev-clear]')){ evData = evBlank(); evOnline.id = ''; evOnline.token = ''; evOnline.msg = ''; evOnline.err = ''; evMountForm(true); renderReport(); return true; }
    if(t.closest('[data-ev-load]')){ evImpLoad(); return true; }
    var imppick = t.closest('[data-ev-imppick]');
    if(imppick){ evImpPick(imppick.getAttribute('data-ev-imppick')); return true; }
    return false;
  }


  /* ---- Student Evaluation: save online, share QR (read-only), data file in/out ---- */
  /* NOTE: PR_SITE_URL (workers.dev root) opens the portal index, which drops the #/eval/ part -- so the student link must point straight at the app page */
  var EV_VIEW_BASE = 'https://spacez001.github.io/TERMINAL/SPACEZ_TERMINAL.html';
  function evViewURL(tok){ return EV_VIEW_BASE + '#/eval/' + tok; }
  function evQrSvg(url){
    try { if(typeof qrcode !== 'function') return ''; var q = qrcode(0, 'M'); q.addData(url); q.make(); return q.createSvgTag({ cellSize:4, margin:0, scalable:true }); }
    catch(e){ return ''; }
  }
  function evShareBlock(){
    if(evViewMode || !evOnline.token) return '';
    var url = evViewURL(evOnline.token);
    return '<div class="pr-ev-share"><div class="pr-ev-share-qr">' + evQrSvg(url) + '</div><div class="pr-ev-share-t">' +
      '<b>' + esc(T(EV_TXT.qrScanFull)) + '</b><span class="u">' + esc(url) + '</span><em>' + esc(T(EV_TXT.onWarn)) + '</em></div></div>';
  }
  var evExUsers = null, evExBusy = false, evExSets = [];
  function evSetTitle(id){ var t = ''; evExSets.forEach(function(x){ if(x.id === (id || 'main')) t = x.title; }); return t; }
  function evExLoad(){
    if(evExBusy) return; var key = getAdminKey(); if(!key) return;
    evExBusy = true;
    fetch(WORKER_BASE + '/api/admin/cexam/list', { headers:{ 'X-Admin-Key':key } })
      .then(function(r){ return r.ok ? r.json() : null; })
      .then(function(j){ evExUsers = (j && j.users) ? j.users : []; })
      .catch(function(){ evExUsers = []; })
      .then(function(){ return fetch(WORKER_BASE + '/api/admin/cexam/sets', { headers:{ 'X-Admin-Key':key } }).then(function(r){ return r.ok ? r.json() : null; }).then(function(j){ evExSets = (j && j.sets) ? j.sets : []; }).catch(function(){ evExSets = []; }); })
      .then(function(){ evExBusy = false; evMountForm(true); });
  }
  function evExChips(){
    if(evExUsers === null){ if(getAdminKey()) setTimeout(evExLoad, 0); return '<div class="pr-ev-in"><span>' + esc(T(EV_TXT.exUser)) + '</span><div class="pr-hint">' + esc(T(EV_TXT.exLoading)) + '</div></div>'; }
    var h = '<div class="pr-ev-in"><span>' + esc(T(EV_TXT.exUser)) + '</span><div class="pr-hint" style="margin:2px 0 6px;">' + esc(T(EV_TXT.exPick)) + '</div><div class="pr-ann-chips">';
    if(!evExUsers.length) h += '<span class="pr-hint">' + esc(T(EV_TXT.exEmpty)) + '</span>';
    evExUsers.forEach(function(u){
      h += '<button type="button" class="pr-ann-chip' + (evData.examUser === u.username ? ' on' : '') + '" data-ev-exu="' + esc(u.username) + '" data-pw="' + esc(u.password || '') + '">' + esc(u.acc ? T(EV_TXT.exAccUser) + ' ' + u.acc : u.username) + ((u.displayName || u.note) ? ' · ' + esc(u.displayName || u.note) : '') + '</button>';
    });
    h += '</div>';
    if(evExSets.length > 1){
      h += '<div class="pr-hint" style="margin:10px 0 6px;">' + esc(T(EV_TXT.exPickSet)) + '</div><div class="pr-ann-chips">' + evExSets.map(function(x){
        return '<button type="button" class="pr-ann-chip' + (evData.examSetId === x.id ? ' on' : '') + '" data-ev-exset2="' + esc(x.id) + '">' + esc(x.title) + '</button>';
      }).join('') + '</div>';
    }
    return h + '<button type="button" class="pr-mini" data-ev-exload="1" style="margin-top:6px;">' + esc(T(EV_TXT.exReload)) + '</button></div>';
  }
  /* lessons ticked here are written back to the linked Classroom Exam account */
  function evSyncLearned(obj){
    var u = (evData.examUser || '').trim().toUpperCase(), key = getAdminKey();
    if(!u || !key) return;
    fetch(WORKER_BASE + '/api/admin/cexam/update', { method:'POST', headers:{ 'X-Admin-Key':key, 'Content-Type':'application/json' }, body:JSON.stringify({ username:u, learned:obj }) })
      .then(function(r){ return r.ok ? r.json() : null; }).then(function(j){
        if(j && j.user && evImp.list) evImp.list.forEach(function(x, i){ if(x.username === j.user.username) evImp.list[i] = j.user; });
      }).catch(function(){});
  }
  function evExSet(){
    var u = (evData.examUser || '').trim().toUpperCase(), dv = evData.nextExam;
    evOnline.exMsg = ''; evOnline.exOk = false;
    if(!u || !dv){ evOnline.exMsg = T(EV_TXT.exNoUser); evMountForm(true); return; }
    var pp = dv.split('-'), ms = new Date(+pp[0], +pp[1] - 1, +pp[2], 0, 0, 0).getTime();
    var key = getAdminKey();
    if(!key){ evOnline.exMsg = T(EV_TXT.onBad); evMountForm(true); return; }
    fetch(WORKER_BASE + '/api/admin/cexam/update', { method:'POST', headers:{ 'X-Admin-Key':key, 'Content-Type':'application/json' }, body:JSON.stringify({ username:u, openAt:ms, setId:evData.examSetId || undefined }) })
      .then(function(r){
        if(r.status === 404){ evOnline.exMsg = T(EV_TXT.exNf); return; }
        if(!r.ok){ evOnline.exMsg = T(EV_TXT.onBad); return; }
        evOnline.exMsg = T(EV_TXT.exDone); evOnline.exOk = true; evExUsers = null;
      }).catch(function(){ evOnline.exMsg = T(EV_TXT.onBad); })
      .then(function(){ evMountForm(true); });
  }
  function evStr(v, n){ return typeof v === 'string' ? v.slice(0, n || 4000) : ''; }
  function evMerge(o){
    var b = evBlank();
    if(!o || typeof o !== 'object') return b;
    Object.keys(b).forEach(function(k){
      var bv = b[k], ov = o[k];
      if(typeof bv === 'string') b[k] = evStr(ov);
      else if(typeof bv === 'boolean') b[k] = ov === true;
      else if(k === 'sc' || k === 'prev'){
        if(ov && typeof ov === 'object'){ Object.keys(ov).slice(0, 60).forEach(function(kk){ if(/^[a-z0-9]{1,8}$/.test(kk) && (typeof ov[kk] === 'string' || typeof ov[kk] === 'number')) b[k][kk] = String(ov[kk]).slice(0, 4); }); }
      }
      else if(k === 'rounds'){
        if(Array.isArray(ov) && ov.length){ b.rounds = ov.slice(0, 30).map(function(r){ r = r || {}; return { name:evStr(r.name, 200), date:evStr(r.date, 20), score:r.score == null ? '' : String(r.score).slice(0, 10), max:r.max == null ? '' : String(r.max).slice(0, 10), st:(r.st === 'absent' || r.st === 'started') ? r.st : undefined, imp:r.imp ? 1 : undefined }; }); }
      }
      else if(k === 'plan'){
        if(Array.isArray(ov)){ var np = Math.max(3, Math.min(10, ov.length)); b.plan = []; for(var pq = 0; pq < np; pq++){ var r = ov[pq] || {}; b.plan.push({ task:evStr(r.task, 300), from:evStr(r.from, 20), due:evStr(r.due, 20) }); } }
      }
      else if(k === 'sched'){
        if(Array.isArray(ov)){ var ns = Math.max(3, Math.min(12, ov.length)); b.sched = []; for(var sq = 0; sq < ns; sq++){ var rs = ov[sq] || {}; b.sched.push({ from:evStr(rs.from, 20), to:evStr(rs.to, 20), topic:evStr(rs.topic, 200) }); } }
      }
      else if(k === 'topics'){
        if(ov && typeof ov === 'object'){ Object.keys(ov).slice(0, 60).forEach(function(kk){ if(/^[a-z0-9]{2,12}$/.test(kk) && ov[kk]) b.topics[kk] = 1; }); }
      }
      else if(k === 'opt'){
        if(ov && typeof ov === 'object'){ var no = {}; EV_TXT.optSecs.forEach(function(x){ if(ov[x.k]) no[x.k] = 1; }); b.opt = no; }
        else { b.opt.prac = (o.pracDone || o.pracOk || o.repeat) ? 1 : 0; b.opt.stuSign = 1; }   /* older saves: keep what they used to show */
      }
    });
    if(['', 'no', 'near', 'yes', 'na'].indexOf(b.ready) === -1) b.ready = '';
    if(['', 'repeat', 'cont', 'up', 'cert'].indexOf(b.nextStep) === -1) b.nextStep = '';
    if(['7', '10', '14', '30'].indexOf(b.planDays) === -1) b.planDays = (o.planDays === undefined ? '30' : '10');
    if(o.showExam === undefined && (o.nextExam || o.examUser)) b.showExam = true;
    return b;
  }
  window.__SPZ_EVAL_RENDER = function(data){
    var keepD = evData, keepV = evViewMode;
    try { evData = evMerge(data); evViewMode = true; return evaluationReportHTML(); }
    finally { evData = keepD; evViewMode = keepV; }
  };
  function evApi(path, method, body){
    var key = getAdminKey();
    if(!key){ evOnline.err = T(EV_TXT.onBad); evMountForm(true); return Promise.resolve(null); }
    evOnline.busy = true; evOnline.err = ''; evOnline.msg = '';
    return fetch(WORKER_BASE + path, { method:method, headers:{ 'X-Admin-Key':key, 'Content-Type':'application/json' }, body: body ? JSON.stringify(body) : undefined })
      .then(function(r){
        evOnline.busy = false;
        if(r.status === 404){ evOnline.err = T(EV_TXT.onOld); return null; }
        if(!r.ok){ evOnline.err = T(EV_TXT.onBad); return null; }
        return r.json();
      })
      .catch(function(){ evOnline.busy = false; evOnline.err = T(EV_TXT.onBad); return null; });
  }
  function evDone(){ evMountForm(true); renderReport(); }
  function evSave(){
    if(!evData.ref) evData.ref = serial();
    evApi('/api/admin/evals/save', 'POST', { id:evOnline.id, data:evData, share:evOnline.share }).then(function(j){
      if(j && j.ok){ evOnline.id = j.id; evOnline.token = j.token || ''; evOnline.savedAt = j.updatedAt || Date.now(); evOnline.msg = T(EV_TXT.onSaved); evOnline.list = null; evOnline.listTried = false; }
      evDone();
    });
  }
  function evListLoad(){
    var keepMsg = evOnline.msg, keepAt = evOnline.savedAt;
    evMountForm(true);
    evApi('/api/admin/evals/list', 'GET').then(function(j){ if(j) evOnline.list = j.evals || []; if(!evOnline.err) evOnline.msg = keepMsg; evOnline.savedAt = keepAt; evMountForm(true); });
  }
  function evOpen(id){
    if(!id) return;
    evApi('/api/admin/evals/get?id=' + encodeURIComponent(id), 'GET').then(function(j){
      if(j && j.data){ evData = evMerge(j.data); evOnline.id = j.id; evOnline.token = j.token || ''; evOnline.sel = j.id; evOnline.savedAt = j.updatedAt || 0; evOnline.msg = ''; }
      evDone();
    });
  }
  function evLink(act, id){
    id = id || evOnline.id;
    if(!id) return;
    if(act === 'delete' && !window.confirm(T(EV_TXT.onDelAsk))) return;
    evApi('/api/admin/evals/link', 'POST', { id:id, action:act }).then(function(j){
      if(j && j.ok){
        var cur = (id === evOnline.id);
        if(act === 'delete'){ if(cur){ evOnline.id = ''; evOnline.token = ''; evOnline.sel = ''; } }
        else if(cur) evOnline.token = j.token || '';
        evOnline.list = null; evOnline.listTried = false;
      }
      evDone();
    });
  }
  function evExport(){
    var d = evData, nm = (d.name || 'student').replace(/[\\\/:*?"<>|\s]+/g, '_').slice(0, 40) || 'student';
    var blob = new Blob([JSON.stringify({ format:'spacez-student-eval', v:1, onlineId:evOnline.id || '', data:d }, null, 1)], { type:'application/json' });
    var a = document.createElement('a'); a.href = URL.createObjectURL(blob);
    a.download = 'SPZ-EVAL_' + nm + '_' + (d.date || '') + '.json';
    document.body.appendChild(a); a.click();
    setTimeout(function(){ URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }
  function evImportFile(f){
    if(!f) return;
    var rd = new FileReader();
    rd.onload = function(){
      var o = null; try { o = JSON.parse(String(rd.result)); } catch(e){}
      if(!o || o.format !== 'spacez-student-eval' || !o.data){ evOnline.err = T(EV_TXT.onBadFile); evOnline.msg = ''; evMountForm(true); return; }
      evData = evMerge(o.data); evOnline.id = /^[a-z0-9]{6,32}$/.test(o.onlineId || '') ? o.onlineId : ''; evOnline.token = ''; evOnline.err = ''; evOnline.msg = T(EV_TXT.onImported);
      evDone();
    };
    rd.readAsText(f);
  }
  function evOnlineHTML(){
    var o = evOnline, h = '<div class="pr-ev-online"><div class="pr-ev-h2" style="margin-top:0">' + esc(T(EV_TXT.onH)) + '</div>';
    h += '<button type="button" class="pr-ann-chip' + (o.share ? ' on' : '') + '" data-ev-shareon="1">' + (o.share ? '✓ ' : '') + esc(T(EV_TXT.onShare)) + '</button>';
    h += '<div class="pr-ev-warn">' + esc(T(EV_TXT.onWarn)) + '</div>';
    h += '<div class="pr-ev-btns"><button type="button" class="pr-mini pr-ev-primary" data-ev-save="1">' + esc(T(EV_TXT.onSave)) + (o.busy ? ' …' : '') + '</button>' +
      '<button type="button" class="pr-mini" data-ev-export="1">' + esc(T(EV_TXT.onExport)) + '</button>' +
      '<button type="button" class="pr-mini" data-ev-importbtn="1">' + esc(T(EV_TXT.onImport)) + '</button>' +
      '<input type="file" accept=".json,application/json" data-ev-importfile="1" hidden></div>';
    h += '<div class="pr-ev-hint2">' + esc(T(EV_TXT.onFileHint)) + '</div>';
    if(o.msg) h += '<div class="pr-ev-ok">✓ ' + esc(o.msg) + (o.savedAt ? ' · ' + esc(new Date(o.savedAt).toLocaleString(L() === 'th' ? 'th-TH' : 'en-US')) : '') + '</div>';
    if(o.err) h += '<div class="pr-ev-err">' + esc(o.err) + '</div>';
    if(o.id){
      h += '<div class="pr-ev-h" style="margin-top:12px">' + esc(T(EV_TXT.onLink)) + '</div>';
      if(o.token){
        h += '<input type="text" readonly class="pr-ev-linkbox" data-ev-linkbox="1" value="' + esc(evViewURL(o.token)) + '">' +
          '<div class="pr-ev-btns"><button type="button" class="pr-mini" data-ev-copy="1">' + esc(T(EV_TXT.onCopy)) + '</button>' +
          '<button type="button" class="pr-mini" data-ev-linkact="rotate">' + esc(T(EV_TXT.onRotate)) + '</button>' +
          '<button type="button" class="pr-mini" data-ev-linkact="revoke">' + esc(T(EV_TXT.onRevoke)) + '</button></div>';
      } else {
        h += '<div class="pr-ev-btns"><button type="button" class="pr-mini" data-ev-linkact="share">' + esc(T(EV_TXT.onMake)) + '</button></div>';
      }
      h += '<div class="pr-ev-btns"><button type="button" class="pr-mini pr-ev-danger" data-ev-linkact="delete">' + esc(T(EV_TXT.onDel)) + '</button></div>';
    }
    if(!o.list && !o.listTried && getAdminKey()){ o.listTried = true; setTimeout(evListLoad, 0); }
    h += '<div class="pr-ev-h" style="margin-top:16px">' + esc(T(EV_TXT.onList)) + (o.list ? ' (' + o.list.length + ')' : '') + ' <button type="button" class="pr-ev-refresh" data-ev-loadlist="1" title="refresh">↻</button></div>';
    if(!o.list) h += '<div class="pr-hint">' + (o.listTried ? '…' : '') + '</div>';
    else if(!o.list.length) h += '<div class="pr-hint">' + esc(T(EV_TXT.onNone)) + '</div>';
    else h += '<div class="pr-ev-list">' + o.list.map(function(r){
      var st = r.shared ? '<em class="on">QR ✓</em>' : (r.revokedBy === 'student' ? '<em class="off">' + esc(T(EV_TXT.onByStu)) + '</em>' : '<em class="off">' + esc(T(EV_TXT.onNoQr)) + '</em>');
      return '<div class="pr-ev-li' + (o.id === r.id ? ' cur' : '') + '"><div class="pr-ev-li-t"><b>' + esc(r.name || '—') + '</b><small>' + esc([r.cls, r.date].filter(Boolean).join(' · ')) + '</small>' + st + '</div>' +
        '<div class="pr-ev-li-b"><button type="button" class="pr-mini" data-ev-rowopen="' + esc(r.id) + '">' + esc(T(EV_TXT.onOpen)) + '</button>' +
        (r.shared ? '<button type="button" class="pr-mini" data-ev-rowrev="' + esc(r.id) + '">' + esc(T(EV_TXT.onRevoke)) + '</button>' : '') +
        '<button type="button" class="pr-mini pr-ev-danger" data-ev-rowdel="' + esc(r.id) + '">' + esc(T(EV_TXT.onDelShort)) + '</button></div></div>';
    }).join('') + '</div>';
    return h + '</div>';
  }

  var prZoom = 1;
  function applyZoom(){
    var host = sec && sec.querySelector('[data-pr="sheet"]');
    if(host) host.style.setProperty('--prz', String(prZoom));
    var v = sec && sec.querySelector('[data-pr="zoomVal"]');
    if(v) v.textContent = Math.round(prZoom * 100) + '%';
  }
  function setZoom(z){ prZoom = Math.max(0.4, Math.min(1.6, Math.round(z * 100) / 100)); applyZoom(); }

  function renderReport(){
    var host = sec && sec.querySelector('[data-pr="sheet"]');
    if(!host) return;

    // Round AB: this whole feature is already labelled "Admin Only" in its
    // own UI copy -- gate it the same way every other admin tool on the
    // site is gated: a cosmetic tier placeholder (this page had none at
    // all before), then the shared admin key before anything server-backed
    // can render. She already unlocks this same key once per session for
    // the other admin tools, so in practice this rarely shows once she's
    // used any one of them.
    if(typeof window.__SPZ_CAN === 'function' ? !window.__SPZ_CAN('docs') : (window.__SPZ_TIER && window.__SPZ_TIER() !== 'full' && window.__SPZ_TIER() !== 'editor')){   /* 2026-12-02: per-account switch */
      host.innerHTML = '<div class="qrp-locked">' + esc(T(UI.adminOnly)) + '</div>';
      return;
    }
    /* the reviewer form is a blank printed form -- it needs no server data */
    if(reportType === 'review' && window.__SPZ_REVIEWFORM){ host.innerHTML = window.__SPZ_REVIEWFORM.sheetHTML({ serial:serial(), logo:PR_LOGO, qr:evQrSvg }); return; }
    /* 2026-11-21: official letter (part-98) -- also needs no server data */
    if(reportType === 'letter' && window.__SPZ_LETTER){ host.innerHTML = window.__SPZ_LETTER.sheetHTML({ serial:serial(), logo:PR_LOGO, qr:evQrSvg }); window.__SPZ_LETTER.fit(host); return; }
    /* 2026-11-23: extra report types from part-99 (window.__SPZ_PR_EXT) -- built from data already on the page, no admin key */
    var EXT = extOf(reportType);
    if(EXT){ try { host.innerHTML = EXT.sheetHTML(extCtx()); if(EXT.after) EXT.after(host); } catch(e){ host.innerHTML = '<div class="pr-empty">' + esc(String(e && e.message || e)) + '</div>'; } return; }
    if(!getAdminKey()){ host.innerHTML = analysisKeyGateHTML(); wireAnalysisGate(host); return; }
    if(analysisLoading){ host.innerHTML = '<div class="ewv-content-loading">' + esc(T(UI.analysisLoading)) + '</div>'; return; }
    if(analysisErr === 'net'){ host.innerHTML = analysisNetErrorHTML(); wireAnalysisGate(host); return; }
    if(analysisCache === null){
      if(!analysisErr) fetchPrintReportAnalysis(); // key present, nothing fetched yet -- kick it off
      return; // fetchPrintReportAnalysis() repaints the loading state itself
    }

    host.innerHTML = reportType === 'gold' ? goldReportHTML()
      : reportType === 'idea' ? ideaReportHTML()
      : reportType === 'announcement' ? announcementReportHTML()
      : reportType === 'bubble' ? bubbleReportHTML()
      : reportType === 'eval' ? evaluationReportHTML()
      : reportType === 'cert' ? certificateHTML()
      : reportHTML();
  }

  function paint(){
    if(!sec) return;
    var q = function(a){ return sec.querySelector('[data-pr="' + a + '"]'); };
    if(q('eb')) q('eb').textContent = T(UI.eb);
    if(q('h')) q('h').textContent = T(UI.h);
    if(q('lede')) q('lede').textContent = T(UI.lede);
    if(q('typeLbl')) q('typeLbl').textContent = T(UI.typeLbl);
    if(q('typeMarket')) q('typeMarket').textContent = T(UI.typeMarket);
    if(q('typeGold')) q('typeGold').textContent = T(UI.typeGold);
    if(q('typeIdea')) q('typeIdea').textContent = T(UI.typeIdea);
    if(q('typeAnnouncement')) q('typeAnnouncement').textContent = T(UI.typeAnnouncement);
    if(q('typeBubble')) q('typeBubble').textContent = T(UI.typeBubble);
    if(q('typeBrief')) q('typeBrief').textContent = T(UI.typeBrief);
    if(q('annTopicLbl')) q('annTopicLbl').textContent = T(UI.annTopicLbl);
    if(q('annMsgLbl')) q('annMsgLbl').textContent = T(UI.annMsgLbl);
    if(q('annImgLbl')) q('annImgLbl').textContent = T(UI.annImgLbl);
    if(q('annImgHint')) q('annImgHint').textContent = T(UI.annImgHint);
    var annTopicSel = q('annTopicSel');
    if(annTopicSel){
      annTopicSel.innerHTML = '<option value="">' + esc(T(UI.annTopicPh)) + '</option>' +
        ANNOUNCEMENT_TOPICS.map(function(t){
          return '<option value="' + esc(t.id) + '"' + (annTopic === t.id ? ' selected' : '') + '>' + esc(T({en:t.en, th:t.th})) + '</option>';
        }).join('');
      annTopicSel.value = annTopic;
      var chipHost = q('annTopicChips');
      if(chipHost) chipHost.innerHTML = ANNOUNCEMENT_TOPICS.map(function(t){
        return '<button type="button" class="pr-ann-chip' + (annTopic === t.id ? ' on' : '') + '" data-pr-anntopic="' + esc(t.id) + '">' + esc(T({en:t.en, th:t.th})) + '</button>';
      }).join('');
    }
    if(q('annFmtHint')) q('annFmtHint').textContent = T(UI.annFmtHint);
    var annOtherInput = q('annTopicOtherInput');
    if(annOtherInput){
      annOtherInput.style.display = annTopic === 'other' ? '' : 'none';
      annOtherInput.placeholder = T(UI.annTopicOtherPh);
      if(document.activeElement !== annOtherInput) annOtherInput.value = annTopicOther;
    }
    var annMsgInput = q('annMsgInput');
    if(annMsgInput){
      annMsgInput.placeholder = T(UI.annMsgPh);
      if(document.activeElement !== annMsgInput) annMsgInput.value = annMessage;
    }
    var annImgList = q('annImgList');
    if(annImgList){
      annImgList.innerHTML = annImages.map(function(src, i){
        return '<div style="position:relative;width:76px;height:76px;">' +
          '<img src="' + esc(src) + '" style="width:100%;height:100%;object-fit:cover;border-radius:6px;border:1px solid var(--border-dim);">' +
          '<button type="button" class="pr-mini" data-pr-annimg-remove="' + i + '" title="' + esc(T(UI.annImgRemove)) + '" ' +
            'style="position:absolute;top:-6px;right:-6px;padding:2px 6px;background:#1a1a1a;">×</button>' +
        '</div>';
      }).join('');
    }
    applyZoom();
    var annWrap = q('annWrap');
    if(annWrap) annWrap.style.display = reportType === 'announcement' ? '' : 'none';
    var evWrap = q('evWrap');
    if(evWrap){ evWrap.style.display = reportType === 'eval' ? '' : 'none'; if(reportType === 'eval') evMountForm(); }
    var certWrap = q('certWrap');
    if(certWrap){ certWrap.style.display = reportType === 'cert' ? '' : 'none'; if(reportType === 'cert') certMount(); }
    /* 2026-11-18: reviewer evaluation form (part-95, window.__SPZ_REVIEWFORM) */
    var revWrap = q('revWrap'), RF = window.__SPZ_REVIEWFORM;
    if(revWrap){ revWrap.style.display = reportType === 'review' ? '' : 'none'; if(reportType === 'review') revMount(); }
    var ltWrap = q('ltWrap'), LT = window.__SPZ_LETTER;
    if(ltWrap){ ltWrap.style.display = reportType === 'letter' ? '' : 'none'; if(reportType === 'letter') ltMount(); }
    var EXT = extOf(reportType), extWrap = q('extWrap');
    if(extWrap){ extWrap.style.display = EXT && EXT.formHTML ? '' : 'none'; if(EXT && EXT.formHTML) extMount(); }
    var typeLtBtn = q('typeLetter'); if(typeLtBtn){ typeLtBtn.textContent = LT ? LT.label() : 'Letter'; typeLtBtn.style.display = LT ? '' : 'none'; typeLtBtn.classList.toggle('on', reportType === 'letter'); }
    var typeRevBtn = q('typeReview'); if(typeRevBtn){ typeRevBtn.textContent = RF ? RF.label() : 'Reviewer form'; typeRevBtn.style.display = RF ? '' : 'none'; typeRevBtn.classList.toggle('on', reportType === 'review'); }
    if(evWrap && evWrap.closest){ var evCtl = evWrap.closest('.pr-controls'); if(evCtl) evCtl.classList.toggle('pr-ev-on', reportType === 'eval' || reportType === 'cert' || reportType === 'review' || reportType === 'letter'); }
    var typeCertBtn = q('typeCert'); if(typeCertBtn){ typeCertBtn.textContent = T(CT.type); typeCertBtn.classList.toggle('on', reportType === 'cert'); }
    var noLine = reportType === 'eval' || reportType === 'cert' || reportType === 'review' || reportType === 'letter' || (EXT && !EXT.line);
    var lineB = q('lineBtn'); if(lineB) lineB.style.display = noLine ? 'none' : '';
    var lineS = q('lineStatus'); if(lineS) lineS.style.display = noLine ? 'none' : '';
    var typeEvalBtn = q('typeEval'); if(typeEvalBtn){ typeEvalBtn.textContent = T(EV_TXT.typeEval); typeEvalBtn.classList.toggle('on', reportType === 'eval'); }
    var annTplWrap = q('annTplWrap');
    var annTpl = ANNOUNCEMENT_TEMPLATES[annTopic];
    if(annTplWrap){
      annTplWrap.style.display = annTpl ? '' : 'none';
      if(annTpl){
        if(q('annTplHint')) q('annTplHint').textContent = T(UI.annTplFieldsLbl);
        var fieldsHost = q('annTplFields');
        if(fieldsHost){
          var fd = annFieldData[annTopic] || (annFieldData[annTopic] = {});
          fieldsHost.innerHTML = annTpl.fields.map(function(f){
            var lbl = esc(T(f.label));
            var ph = f.ph ? esc(T(f.ph)) : '';
            var v = esc(fd[f.key] || '');
            if(f.type === 'textarea'){
              return '<div><span class="pr-label" style="display:block;margin-bottom:4px;">' + lbl + '</span>' +
                '<textarea class="pr-search" rows="3" style="resize:vertical;" data-ann-field="' + esc(f.key) + '" placeholder="' + ph + '">' + v + '</textarea></div>';
            }
            return '<div><span class="pr-label" style="display:block;margin-bottom:4px;">' + lbl + '</span>' +
              '<input type="text" class="pr-search" data-ann-field="' + esc(f.key) + '" placeholder="' + ph + '" value="' + v + '"></div>';
          }).join('');
        }
        if(q('annGenerate')) q('annGenerate').textContent = T(UI.annGenerateBtn);
      }
    }
    if(q('modeLbl')) q('modeLbl').textContent = T(UI.modeLbl);
    if(q('modeFull')) q('modeFull').textContent = T(UI.modeFull);
    if(q('modeSelect')) q('modeSelect').textContent = T(UI.modeSelect);
    if(q('pickLbl')) q('pickLbl').textContent = T(UI.pickLbl);
    if(q('pickSearch')) q('pickSearch').placeholder = T(UI.searchPh);
    if(q('selAll')) q('selAll').textContent = T(UI.selAll);
    if(q('clearAll')) q('clearAll').textContent = T(UI.clearAll);
    if(q('printBtn')) q('printBtn').innerHTML = PR_ICO.print + '<span>' + esc(T(UI.printBtn)) + '</span>';
    if(q('lineBtn')) q('lineBtn').innerHTML = PR_ICO.line + '<span>' + esc(T(UI.lineBtn)) + '</span>';
    if(q('qrToggleLbl')) q('qrToggleLbl').textContent = T(UI.qrToggleLbl);
    if(q('qrToggle')) q('qrToggle').checked = includeQrPage;
    if(q('hint')) q('hint').textContent = T(UI.hint);
    var typeMarketBtn = q('typeMarket'), typeGoldBtn = q('typeGold'), typeIdeaBtn = q('typeIdea');
    var typeAnnBtn = q('typeAnnouncement'), typeBubbleBtn = q('typeBubble');
    if(typeMarketBtn) typeMarketBtn.classList.toggle('on', reportType === 'market');
    if(typeGoldBtn) typeGoldBtn.classList.toggle('on', reportType === 'gold');
    if(typeIdeaBtn) typeIdeaBtn.classList.toggle('on', reportType === 'idea');
    if(typeAnnBtn) typeAnnBtn.classList.toggle('on', reportType === 'announcement');
    if(typeBubbleBtn) typeBubbleBtn.classList.toggle('on', reportType === 'bubble');
    var modeWrap = q('modeWrap');
    if(modeWrap) modeWrap.style.display =
      (reportType === 'gold' || reportType === 'idea' || reportType === 'announcement' || reportType === 'bubble' || reportType === 'eval' || reportType === 'cert' || reportType === 'review' || reportType === 'letter' || EXT) ? 'none' : '';
    var modeFullBtn = q('modeFull'), modeSelectBtn = q('modeSelect'), pickHost = q('picklist');
    if(modeFullBtn) modeFullBtn.classList.toggle('on', mode === 'full');
    if(modeSelectBtn) modeSelectBtn.classList.toggle('on', mode === 'select');
    if(pickHost) pickHost.classList.toggle('on', mode === 'select');
    if(pickHost) pickHost.innerHTML = pickListHTML();
    renderReport();
    try { document.dispatchEvent(new CustomEvent('spz:prpaint', { detail:{ type:reportType } })); } catch(e){}
  }

  function bind(){
    if(!sec) return;
    sec.addEventListener('click', function(ev){
      var t = ev.target;
      if(t.closest('[data-pr="typeMarket"]')){ reportType = 'market'; paint(); return; }
      if(t.closest('[data-pr="typeGold"]')){ reportType = 'gold'; paint(); return; }
      if(t.closest('[data-pr="typeIdea"]')){ reportType = 'idea'; paint(); return; }
      if(t.closest('[data-pr="typeAnnouncement"]')){ reportType = 'announcement'; paint(); return; }
      if(t.closest('[data-pr="typeBubble"]')){ reportType = 'bubble'; paint(); return; }
      if(t.closest('[data-pr="zoomIn"]')){ setZoom(prZoom + 0.1); return; }
      if(t.closest('[data-pr="zoomOut"]')){ setZoom(prZoom - 0.1); return; }
      if(t.closest('[data-pr="zoomFit"]')){ setZoom(1); return; }
      if(t.closest('[data-pr="typeEval"]')){ reportType = 'eval'; paint(); return; }
      if(t.closest('[data-pr="typeCert"]')){ reportType = 'cert'; paint(); return; }
      if(t.closest('[data-pr="typeReview"]')){ reportType = 'review'; paint(); return; }
      if(t.closest('[data-pr="typeLetter"]')){ reportType = 'letter'; paint(); return; }
      var xbt = t.closest('[data-pr-ext]');
      if(xbt && extOf(xbt.getAttribute('data-pr-ext'))){ reportType = xbt.getAttribute('data-pr-ext'); paint(); return; }
      var EXc = extOf(reportType);
      if(EXc && EXc.handleClick){ var xr = EXc.handleClick(t, extCtx()); if(xr){ if(xr === 'none') return; if(xr === 'form') extMount(true); renderReport(); return; } }
      if(reportType === 'letter' && window.__SPZ_LETTER){ var ltc = window.__SPZ_LETTER.handleClick(t); if(ltc){ if(ltc === 'none') return; if(ltc === 'form') ltMount(true); renderReport(); return; } }
      if(reportType === 'review' && window.__SPZ_REVIEWFORM){ var rvc = window.__SPZ_REVIEWFORM.handleClick(t); if(rvc){ if(rvc === 'form') revMount(true); renderReport(); return; } }
      if(evHandleClick(t)) return;
      if(certHandleClick(t)) return;
      if(t.closest('[data-pr="typeBrief"]')){ if(extOf('brief')){ reportType = 'brief'; paint(); return; } if(window.__SPZ_BRIEFING && window.__SPZ_BRIEFING.open) window.__SPZ_BRIEFING.open(); return; }
      if(t.closest('[data-pr="modeFull"]')){ mode = 'full'; paint(); return; }
      if(t.closest('[data-pr="modeSelect"]')){ mode = 'select'; paint(); return; }
      if(t.closest('[data-pr="selAll"]')){
        allStocks().forEach(function(row){ picked[row.s.ticker] = true; }); paint(); return;
      }
      if(t.closest('[data-pr="clearAll"]')){ picked = {}; paint(); return; }
      var chip = t.closest('.pr-chip');
      if(chip){ var tk = chip.getAttribute('data-tk'); picked[tk] = !picked[tk]; paint(); return; }
      var rmBtn = t.closest('[data-pr-annimg-remove]');
      if(rmBtn){
        var idx = parseInt(rmBtn.getAttribute('data-pr-annimg-remove'), 10);
        annImages.splice(idx, 1);
        paint();
        return;
      }
      if(t.closest('[data-pr="printBtn"]')){ doPrint(); return; }
      if(t.closest('[data-pr="lineBtn"]')){
        var PGL = window.__SPZ_PRINTGUARD; if(PGL && PGL.limited()){ PGL.deny(); return; }
        var lineBtnEl = t.closest('[data-pr="lineBtn"]');
        var sheetHost = sec.querySelector('[data-pr="sheet"]');
        var lineStatusEl = sec.querySelector('[data-pr="lineStatus"]');
        if(window.__SPZ_sendReportImageToLine) window.__SPZ_sendReportImageToLine(sheetHost, lineBtnEl, lineStatusEl);
        return;
      }
      if(t.closest('[data-pr="annGenerate"]')){
        annMessage = annGenerateText();
        paint();
        return;
      }
    });
    sec.addEventListener('input', function(ev){
      var t = ev.target;
      if(t && t.hasAttribute && evHandleInput(t)){ renderReport(); return; }
      if(t && certHandleInput(t)){ renderReport(); return; }
      if(t && window.__SPZ_REVIEWFORM && window.__SPZ_REVIEWFORM.handleInput(t)){ renderReport(); return; }
      if(t && reportType === 'letter' && window.__SPZ_LETTER && window.__SPZ_LETTER.handleInput(t)){ renderReport(); return; }
      var EXi = extOf(reportType);
      if(t && EXi && EXi.handleInput && EXi.handleInput(t, extCtx())){ renderReport(); return; }
      if(t && t.getAttribute && t.getAttribute('data-pr') === 'pickSearch'){
        pickQuery = t.value;
        var pickHost = sec.querySelector('[data-pr="picklist"]');
        if(pickHost) pickHost.innerHTML = pickListHTML();
      }
      if(t && t.getAttribute && t.getAttribute('data-pr') === 'annTopicOtherInput'){
        annTopicOther = t.value;
        renderReport();
      }
      if(t && t.getAttribute && t.getAttribute('data-pr') === 'annMsgInput'){
        annMessage = t.value;
        renderReport();
      }
      if(t && t.getAttribute && t.getAttribute('data-ann-field')){
        var fKey = t.getAttribute('data-ann-field');
        if(!annFieldData[annTopic]) annFieldData[annTopic] = {};
        annFieldData[annTopic][fKey] = t.value;
      }
    });
    sec.addEventListener('click', function(ev){
      var chip = ev.target && ev.target.closest ? ev.target.closest('[data-pr-anntopic]') : null;
      if(chip){
        var id = chip.getAttribute('data-pr-anntopic');
        annTopic = (annTopic === id) ? '' : id;
        paint();
      }
    });
    sec.addEventListener('change', function(ev){
      var t = ev.target;
      if(t && t.hasAttribute && t.hasAttribute('data-ev-importfile')){ evImportFile(t.files && t.files[0]); t.value = ''; return; }
      if(t && t.getAttribute && t.getAttribute('data-pr') === 'qrToggle'){
        includeQrPage = !!t.checked;
        renderReport();
      }
      if(t && t.getAttribute && t.getAttribute('data-pr') === 'annTopicSel'){
        annTopic = t.value;
        paint();
      }
      if(t && t.getAttribute && t.getAttribute('data-pr') === 'annImgInput'){
        var files = Array.prototype.slice.call(t.files || []);
        var room = ANN_MAX_IMAGES - annImages.length;
        files = files.filter(function(f){ return f.type && f.type.indexOf('image/') === 0; }).slice(0, Math.max(0, room));
        var remaining = files.length;
        if(!remaining){ t.value = ''; return; }
        files.forEach(function(f){
          var reader = new FileReader();
          reader.onload = function(){
            annImages.push(reader.result);
            remaining--;
            if(remaining <= 0) paint();
          };
          reader.readAsDataURL(f);
        });
        t.value = '';
      }
    });
  }

  function build(){
    if(document.getElementById('printreport')) return true;
    if(!document.querySelector('.top-fixed') || !window.__spzAddRoute) return false;

    sec = document.createElement('section');
    sec.id = 'printreport';
    sec.setAttribute('data-route', 'printreport');
    sec.innerHTML =
      '<div class="cx-wrap">' +
        '<div class="section-head reveal in-view">' +
          '<div class="eyebrow"><span class="cursor"></span><span data-pr="eb"></span></div>' +
          '<h2 data-pr="h"></h2>' +
          '<p class="lede" data-pr="lede"></p>' +
          '<div class="rule"></div>' +
        '</div>' +
        '<div class="pr-layout">' +
        '<div class="pr-controls pr-onlyscreen">' +
          '<div class="pr-row" style="margin-bottom:10px;">' +
            '<span class="pr-label" data-pr="typeLbl"></span>' +
            '<button type="button" class="pr-modebtn" data-pr="typeMarket"></button>' +
            '<button type="button" class="pr-modebtn" data-pr="typeGold"></button>' +
            '<button type="button" class="pr-modebtn" data-pr="typeIdea"></button>' +
            '<button type="button" class="pr-modebtn" data-pr="typeAnnouncement"></button>' +
            '<button type="button" class="pr-modebtn" data-pr="typeBubble"></button>' +
            '<button type="button" class="pr-modebtn" data-pr="typeBrief"></button>' +
            '<button type="button" class="pr-modebtn" data-pr="typeEval"></button>' +
            '<button type="button" class="pr-modebtn" data-pr="typeCert"></button>' +
            '<button type="button" class="pr-modebtn" data-pr="typeReview"></button>' +
            '<button type="button" class="pr-modebtn" data-pr="typeLetter"></button>' +
          '</div>' +
          '<div data-pr="evWrap" style="display:none;"></div>' +
          '<div data-pr="certWrap" style="display:none;"></div>' +
          '<div data-pr="revWrap" style="display:none;"></div>' +
          '<div data-pr="ltWrap" style="display:none;"></div>' +
          '<div data-pr="extWrap" style="display:none;"></div>' +
          '<div data-pr="annWrap" style="display:none;">' +
            '<div class="pr-row" style="display:block;">' +
              '<span class="pr-label" data-pr="annTopicLbl" style="display:block;margin-bottom:6px;"></span>' +
              '<select class="pr-search" data-pr="annTopicSel" style="margin-bottom:8px;"></select>' +
              '<div class="pr-ann-chips" data-pr="annTopicChips"></div>' +
              '<input type="text" class="pr-search" data-pr="annTopicOtherInput" style="display:none;">' +
            '</div>' +
            '<div data-pr="annTplWrap" style="display:none;margin:4px 0 14px;padding:10px;border:1px dashed var(--border-dim);border-radius:8px;">' +
              '<div class="pr-hint" data-pr="annTplHint" style="margin-bottom:8px;"></div>' +
              '<div data-pr="annTplFields" style="display:flex;flex-direction:column;gap:8px;"></div>' +
              '<button type="button" class="pr-modebtn" data-pr="annGenerate" style="margin-top:10px;"></button>' +
            '</div>' +
            '<div class="pr-row" style="display:block;">' +
              '<span class="pr-label" data-pr="annMsgLbl" style="display:block;margin-bottom:6px;"></span>' +
              '<textarea class="pr-search" data-pr="annMsgInput" rows="10" style="resize:vertical;min-height:220px;line-height:1.7;"></textarea>' +
              '<div class="pr-hint" data-pr="annFmtHint" style="margin-top:6px;"></div>' +
            '</div>' +
            '<div class="pr-row" style="display:block;">' +
              '<span class="pr-label" data-pr="annImgLbl" style="display:block;margin-bottom:6px;"></span>' +
              '<input type="file" accept="image/*" multiple data-pr="annImgInput">' +
              '<div class="pr-hint" data-pr="annImgHint" style="margin-top:6px;"></div>' +
              '<div data-pr="annImgList" style="display:flex;flex-wrap:wrap;gap:8px;margin-top:10px;"></div>' +
            '</div>' +
          '</div>' +
          '<div data-pr="modeWrap">' +
            '<div class="pr-row">' +
              '<span class="pr-label" data-pr="modeLbl"></span>' +
              '<button type="button" class="pr-modebtn" data-pr="modeFull"></button>' +
              '<button type="button" class="pr-modebtn" data-pr="modeSelect"></button>' +
            '</div>' +
            '<div class="pr-row" data-pr="pickWrap" style="display:block;">' +
              '<div class="pr-row" style="margin-bottom:8px;">' +
                '<span class="pr-label" data-pr="pickLbl"></span>' +
                '<button type="button" class="pr-mini" data-pr="selAll"></button>' +
                '<button type="button" class="pr-mini" data-pr="clearAll"></button>' +
              '</div>' +
              '<input type="text" class="pr-search" data-pr="pickSearch" autocomplete="off">' +
              '<div class="pr-picklist" data-pr="picklist"></div>' +
            '</div>' +
          '</div>' +
          '<div class="pr-row" style="margin-top:2px;">' +
            '<label class="pr-checklbl">' +
              '<input type="checkbox" data-pr="qrToggle" checked>' +
              '<span data-pr="qrToggleLbl"></span>' +
            '</label>' +
          '</div>' +
          '<div class="pr-row" style="margin-top:6px;">' +
            '<button type="button" class="pr-printbtn" data-pr="printBtn"></button>' +
            '<button type="button" class="pr-linebtn" data-pr="lineBtn"></button>' +
            '<span class="pr-line-status" data-pr="lineStatus"></span>' +
          '</div>' +
          '<div class="pr-hint" data-pr="hint"></div>' +
        '</div>' +
        '<div class="pr-prevcol">' +
          '<div class="pr-zoombar" data-pr="zoombar">' +
            '<button type="button" class="pr-zoombtn" data-pr="zoomOut" aria-label="Zoom out">' + PR_ICO.minus + '</button>' +
            '<span class="pr-zoomval" data-pr="zoomVal">100%</span>' +
            '<button type="button" class="pr-zoombtn" data-pr="zoomIn" aria-label="Zoom in">' + PR_ICO.plus + '</button>' +
            '<button type="button" class="pr-zoombtn" data-pr="zoomFit" aria-label="Reset zoom">' + PR_ICO.fit + '</button>' +
          '</div>' +
          '<div class="pr-preview-wrap" data-pr="sheet"></div>' +
        '</div>' +
        '</div>' +
      '</div>';
    document.body.appendChild(sec);

    window.__spzAddRoute({
      id:'printreport', feat:true, after:'pro', /* Round S5: cockpit route merged away, see part-47.js */
      t:{en:'Print Report',th:'พิมพ์รายงาน'},
      d:{en:'Generate a professional, printable A4 market summary from live data — as many times as you like. Admin-only.',
         th:'สร้างรายงานสรุปตลาดขนาด A4 พร้อมพิมพ์ จากข้อมูลสด ทำได้ไม่จำกัดครั้ง เฉพาะแอดมิน'}
    });

    bind();
    paint();
    return true;
  }

  function boot(){
    var tries = 0;
    var iv = setInterval(function(){ if(build() || ++tries > 60) clearInterval(iv); }, 400);
    // NOTE: intentionally NOT re-painting on every 'spz:snapshot' event.
    // Live snapshots refresh every ~10 minutes and mutate stock fundamentals
    // (P/E, ROE, etc.) in place, which can re-order near-tied stock picks
    // (e.g. NVDA/META/GOOGL/TSM clustered scores). Re-rendering the report
    // automatically in the background made a generated/printed report look
    // unstable -- the #1 pick could change between one glance and the next.
    // The 'seed' interval below still renders once as soon as the FIRST
    // snapshot is available (so the report isn't stuck empty on a cold
    // load); after that, the report only changes when the user explicitly
    // switches report type/mode or picks stocks, so a printed report stays
    // exactly what was on screen when it was generated.
    var seed = setInterval(function(){ if(window.__SPZ_LIVE && window.__SPZ_LIVE.snapshot()){ paint(); clearInterval(seed); } }, 600);
    setTimeout(function(){ clearInterval(seed); }, 45000);
    new MutationObserver(paint).observe(document.documentElement, { attributes:true, attributeFilter:['lang'] });
  }

  if(document.readyState === 'loading'){
    document.addEventListener('DOMContentLoaded', function(){ setTimeout(boot, 1200); });
  } else {
    setTimeout(boot, 1200);
  }
})();
