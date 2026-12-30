// Static GitHub Pages client-side engine for CyberSaathi
const scamInfo = {
  phishing: {title:"Phishing links",body:"A message may claim there is a problem with your account, a parcel, or a payment. Its link can lead to a fake website designed to steal passwords or banking details.",tips:["Do not click unexpected links or attachments.","Check the sender carefully, including small spelling changes.","Open the official app or type the known website address yourself.","If you entered a password, change it through the genuine service."]},
  upi: {title:"UPI & QR fraud",body:"A QR code or payment request can be used to trick you into sending money. You do not need to enter your UPI PIN to receive money.",tips:["Read the payment screen before approving anything.","Never enter a UPI PIN to receive money or claim a refund.","Verify the recipient and amount before authorizing a payment.","If money is lost, contact your bank and call 1930 promptly."]},
  support: {title:"Fake support calls",body:"A caller may pretend to be from a bank, a government office, or technical support. They may use fear or urgency to make you reveal secrets or install an app.",tips:["Never share OTPs, PINs, passwords, or remote-access codes.","End the call and contact the organization through its official channel.","Do not install apps or screen-sharing tools at a stranger's request.","Ask a trusted person for help if you feel pressured."]},
  offers: {title:"Fake jobs & prizes",body:"Unexpected prizes, guaranteed returns, and jobs that require an upfront payment can be designed to take your money or personal data.",tips:["Be suspicious of fees to unlock a prize or job offer.","Research the organization independently.","Do not share identity or bank details until you verify the request.","If an offer sounds too good to be true, pause and check."]}
};
document.querySelectorAll("[data-scam]").forEach(btn => btn.addEventListener("click", () => {
  const item = scamInfo[btn.dataset.scam];
  document.getElementById("dialogTitle").textContent = item.title;
  document.getElementById("dialogBody").textContent = item.body;
  const list = document.getElementById("dialogTips");
  list.replaceChildren(...item.tips.map(t => { const li = document.createElement("li"); li.textContent = t; return li; }));
  document.getElementById("scamDialog").showModal();
}));
document.getElementById("closeDialog").addEventListener("click", () => document.getElementById("scamDialog").close());
document.getElementById("dialogDone").addEventListener("click", () => document.getElementById("scamDialog").close());



// Tabs
const scannerTabs = document.querySelectorAll(".scanner-tab");
const scannerPanels = {
  url: document.getElementById("panel-url"),
  upi: document.getElementById("panel-upi"),
  msg: document.getElementById("panel-msg"),
  img: document.getElementById("panel-img")
};
scannerTabs.forEach(tab => {
  tab.addEventListener("click", () => {
    const target = tab.dataset.tab;
    scannerTabs.forEach(t => {
      const active = t.dataset.tab === target;
      t.classList.toggle("active", active);
      t.setAttribute("aria-selected", String(active));
    });
    Object.entries(scannerPanels).forEach(([key, panel]) => {
      if (panel) panel.hidden = key !== target;
    });
  });
});

function renderAnalysisResult(box, data, kindLabel, fieldsObj) {
  if (!box) return;
  const risk = Number(data.risk || 0);
  const tier = risk >= 70 ? "danger" : risk >= 30 ? "warning" : "safe";
  const icon = risk >= 70 ? "🚨" : risk >= 30 ? "⚠️" : "✅";
  box.className = `scanner-result ${tier}`;
  box.hidden = false;

  const entries = Object.entries(fieldsObj || {});
  const fieldsHtml = entries.length
    ? `<div class="upi-parsed-grid">${entries.map(([k, v]) => {
        const div = document.createElement("div"); div.className = "upi-field";
        const span = document.createElement("span"); span.textContent = k;
        const strong = document.createElement("strong"); strong.textContent = String(v);
        div.append(span, strong); return div.outerHTML;
      }).join("")}</div>` : "";

  const reasonsList = (data.reasons || []).map(r => {
    const li = document.createElement("li"); li.textContent = r; return li.outerHTML;
  }).join("");

  const kindPill = document.createElement("span"); kindPill.className = "upi-kind-pill"; kindPill.textContent = kindLabel || "Analysis";
  const badge = document.createElement("div"); badge.className = "result-badge"; badge.textContent = `${icon} ${data.label}`;
  const advice = document.createElement("div"); advice.className = "upi-advice"; advice.textContent = data.advice || "";

  box.innerHTML = `${kindPill.outerHTML}<div class="result-header">${badge.outerHTML}<div class="result-score">Risk indicator: <strong>${risk}%</strong></div></div><div class="risk-meter"><div class="risk-meter-fill" style="width:${risk}%"></div></div>${fieldsHtml}<div class="reasons-title">Detected Indicators</div><ul class="reasons-list">${reasonsList}</ul>${data.advice ? advice.outerHTML : ""}`;
}

// 1. Client-side URL risk-indicator rules (not a trained ML model)
function scoreUrlClient(rawUrl) {
  let u = (rawUrl || "").trim();
  if (!u) return { risk: 0, label: "Invalid URL", reasons: ["Please enter a URL."], url: "" };
  if (!/^https?:\/\//i.test(u)) u = "http://" + u;
  const lower = u.toLowerCase();
  let host = "", pathQuery = "";
  try { const p = new URL(u); host = p.hostname.toLowerCase(); pathQuery = (p.pathname + p.search).toLowerCase(); } catch (_) {}

  let score = 0; const reasons = [];
  if (u.length > 75) { score += 15; reasons.push("Unusually long URL (> 75 characters)"); }
  if (/\b\d{1,3}(?:\.\d{1,3}){3}\b/.test(host || u)) { score += 35; reasons.push("IP address used instead of domain name"); }
  if (u.includes("@")) { score += 30; reasons.push("URL contains '@' symbol (obscures real destination)"); }
  if (!lower.startsWith("https://")) { score += 20; reasons.push("No HTTPS encryption"); }
  if (/(login|verify|bank|update|free|secure|account|confirm|signin|wallet|kyc|refund|bonus|claim|password)/.test(lower)) {
    const isTrustedRoot = /(github\.com|google\.com|amazon\.in|cybercrime\.gov\.in|npci\.org\.in)$/.test(host);
    if (!isTrustedRoot) { score += 20; reasons.push("Contains sensitive/credential keywords"); }
  }
  if ((u.match(/\./g) || []).length > 4 || (host.match(/\./g) || []).length > 3) { score += 15; reasons.push("Excessive number of dots in URL/hostname"); }
  if (host.includes("-")) { score += 25; reasons.push("Hyphenated domain name (often used in brand spoofing)"); }
  if (["bit.ly","tinyurl.com","t.co","goo.gl","rb.gy","ow.ly","is.gd","cutt.ly"].includes(host)) { score += 35; reasons.push("URL shortener hides final destination"); }
  if (/\.(xyz|top|tk|ml|ga|cf|gq|buzz|click|loan|work|support)$/.test(host)) { score += 30; reasons.push("High-risk top-level domain"); }
  if (host.split(".").filter(Boolean).length >= 4) { score += 15; reasons.push("Multiple nested subdomains"); }
  if (pathQuery.includes("//")) { score += 15; reasons.push("Unexpected '//' redirect in URL path"); }

  if (!reasons.length) reasons.push("No phishing indicators detected; HTTPS and clean domain structure.");
  const risk = Math.min(100, score);
  const label = risk >= 70 ? "High Risk Phishing Website" : risk >= 30 ? "Suspicious Website" : "Low Risk Website";
  return { risk, label, reasons, url: u };
}

document.getElementById("urlForm").addEventListener("submit", e => {
  e.preventDefault();
  const res = scoreUrlClient(document.getElementById("urlInput").value);
  renderAnalysisResult(document.getElementById("urlResultBox"), { ...res, advice: "Always verify the domain in your browser address bar before entering passwords." }, "URL Phishing Check", { "Analyzed URL": res.url });
});

// 2. Client-side UPI & QR Analyzer
function analyzeUpiClient(raw) {
  const payload = (raw || "").trim();
  const lower = payload.toLowerCase();
  if (!payload) return { risk: 0, label: "Empty Input", kind: "Empty", parsed: {}, reasons: ["Enter a UPI link, UPI ID, or upload a QR image."] };
  if (/^(https?:\/\/|www\.)/i.test(payload)) {
    const u = scoreUrlClient(payload);
    return { risk: u.risk, label: u.label, kind: "QR-Embedded URL (Quishing)", parsed: { URL: u.url }, reasons: ["QR code contains a web link instead of a UPI payment URI", ...u.reasons], advice: "QR codes opening web pages can lead to phishing sites." };
  }
  if (lower.startsWith("upi://")) {
    const qIndex = payload.indexOf("?");
    const action = (payload.slice(6, qIndex === -1 ? undefined : qIndex).split("/")[0] || "").toLowerCase();
    const params = new URLSearchParams(qIndex === -1 ? "" : payload.slice(qIndex + 1));
    const pa = params.get("pa") || "", pn = params.get("pn") || "", am = params.get("am") || "", tn = params.get("tn") || "", mc = params.get("mc") || "", sign = params.get("sign") || "";
    let score = 0; const reasons = [];
    if (action === "collect" || action === "mandate") { score += 45; reasons.push(`UPI '${action}' request pulls money or sets up auto-debit.`); }
    if (!pa) { score += 40; reasons.push("Missing payee UPI ID (pa)."); }
    if (am) { score += Number(am) >= 5000 ? 20 : 10; reasons.push(`Pre-filled amount (INR ${am}) — approving sends money, never receives it.`); }
    if (/(refund|cashback|prize|lottery|kyc|verify|claim|receive|reward|blocked)/.test((pn + " " + tn).toLowerCase())) {
      score += 35; reasons.push("Deceptive refund/prize/KYC wording detected.");
    }
    if (/(amazon|flipkart|sbi|hdfc|icici|paytm|phonepe|google|rbi|govt)/.test((pa + " " + pn).toLowerCase()) && !sign && !mc) {
      score += 25; reasons.push("Brand/authority name used without verified merchant signature or MCC.");
    }
    if (!reasons.length) reasons.push("Valid UPI structure with no obvious scam keywords.");
    const risk = Math.min(100, score);
    const label = risk >= 70 ? "High Risk UPI / QR Scam" : risk >= 30 ? "Suspicious UPI / QR Payload" : "Low Risk UPI Payload";
    const parsed = {};
    if (pa) parsed["Payee UPI ID"] = pa; if (pn) parsed["Payee Name"] = pn; if (am) parsed["Amount"] = `INR ${am}`; if (tn) parsed["Note"] = tn;
    parsed["Signed QR"] = sign ? "Yes" : "No";
    return { risk, label, kind: action === "collect" ? "UPI Collect Request" : "UPI Payment Link", parsed, reasons, advice: "You NEVER need a QR scan or UPI PIN to receive money." };
  }
  if (payload.includes("@") && !payload.includes(" ")) {
    const [u, h] = payload.toLowerCase().split("@");
    let score = 10; const reasons = [];
    if (/(amazon|sbi|hdfc|icici|paytm|rbi|govt)/.test(u)) { score += 30; reasons.push("UPI ID references a brand/authority name."); }
    if (/(refund|kyc|prize|lottery|helpline|support)/.test(u)) { score += 35; reasons.push("UPI ID contains scam-related keywords."); }
    if (!reasons.length) reasons.push("Valid UPI ID format. Confirm the banking name in your UPI app before paying.");
    const risk = Math.min(100, score);
    return { risk, label: risk >= 70 ? "High Risk UPI ID" : risk >= 30 ? "Suspicious UPI ID" : "Low Risk / Valid UPI ID", kind: "UPI ID (VPA)", parsed: { "UPI ID": payload, "Handle": `@${h}` }, reasons, advice: "Verify the account holder name inside your UPI app." };
  }
  return { risk: 25, label: "Unrecognized Payload", kind: "Raw Text", parsed: { Content: payload.slice(0, 100) }, reasons: ["Not a standard upi:// link, UPI ID, or URL."], advice: "Be cautious with unexpected QR text." };
}

const upiInput = document.getElementById("upiInput"), upiResultBox = document.getElementById("upiResultBox");
document.getElementById("upiForm").addEventListener("submit", e => {
  e.preventDefault();
  const res = analyzeUpiClient(upiInput.value);
  renderAnalysisResult(upiResultBox, res, res.kind, res.parsed);
});

const qrFileInput = document.getElementById("qrFileInput"), qrStatusText = document.getElementById("qrStatusText");
async function decodeQr(file) {
  if (!file) return;
  qrStatusText.textContent = `Scanning "${file.name}"...`;
  try {
    const bmp = await createImageBitmap(file);
    const canvas = document.createElement("canvas"); canvas.width = bmp.width; canvas.height = bmp.height;
    const ctx = canvas.getContext("2d"); ctx.drawImage(bmp, 0, 0);
    const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    if (typeof jsQR === "function") {
      const code = jsQR(imgData.data, imgData.width, imgData.height);
      if (code && code.data) {
        upiInput.value = code.data; qrStatusText.textContent = `Decoded QR from "${file.name}"`;
        const res = analyzeUpiClient(code.data); renderAnalysisResult(upiResultBox, res, res.kind, res.parsed);
        return;
      }
    }
    qrStatusText.textContent = "No QR code detected. Try a clearer image or paste the UPI link above.";
  } catch (_) { qrStatusText.textContent = "Could not read image file."; }
}
qrFileInput.addEventListener("change", () => qrFileInput.files[0] && decodeQr(qrFileInput.files[0]));

// 3. Client-side Fake Jobs & Prizes Message Analyzer
document.getElementById("msgForm").addEventListener("submit", e => {
  e.preventDefault();
  const text = (document.getElementById("msgInput").value || "").trim();
  if (!text) return;
  const lower = text.toLowerCase();
  let score = 0; const reasons = []; let jobHits = 0, prizeHits = 0;
  if (/(earn|income|salary|make)\s+(rs\.?|inr|₹|\$)?\s*\d[\d,]*\s*(per\s*day|daily|weekly|hour)/.test(lower)) { jobHits++; score += 25; reasons.push("Fake job indicator: unrealistic daily/weekly income claim"); }
  if (/(part[- ]?time|work from home|wfh|data entry|like and subscribe|telegram task|no interview|no experience)/.test(lower)) { jobHits++; score += 22; reasons.push("Fake job indicator: WFH/task bait or no-interview hiring"); }
  if (/(registration fee|joining fee|security deposit|training fee|processing fee|activation fee)/.test(lower)) { jobHits++; score += 28; reasons.push("Fake job indicator: upfront registration or deposit fee"); }
  if (/(congratulations|you(?:'ve| have)? won|lucky draw|winner|lottery|jackpot|kbc|scratch card)/.test(lower)) { prizeHits++; score += 28; reasons.push("Fake prize indicator: unsolicited lottery/prize win"); }
  if (/(claim fee|gst fee|customs fee|pay to claim|unlock your prize)/.test(lower)) { prizeHits++; score += 28; reasons.push("Fake prize indicator: fee required to claim prize"); }
  if (/(act now|urgent|immediately|within \d+ hours?|last chance|share.*(?:otp|pin|aadhaar|pan))/.test(lower)) { score += 20; reasons.push("High-pressure urgency or sensitive info request"); }
  const urls = text.match(/(?:https?:\/\/|www\.)[^\s<>"]+/gi) || [];
  urls.slice(0, 2).forEach(u => { const ur = scoreUrlClient(u); if (ur.risk >= 30) { score += 25; reasons.push(`Embedded link flagged as ${ur.label} (${ur.risk}%)`); } });
  if (!reasons.length) reasons.push("No common fake job, prize, or phishing patterns detected.");
  const risk = Math.min(100, score);
  const category = jobHits && prizeHits ? "Fake Job & Prize Scam" : jobHits ? "Fake Job Scam" : prizeHits ? "Fake Prize / Lottery Scam" : "General Message";
  const label = risk >= 70 ? "High Risk Scam Message" : risk >= 30 ? "Suspicious Message" : "Low Risk Message";
  renderAnalysisResult(document.getElementById("msgResultBox"), { risk, label, reasons, advice: "Legitimate employers and real prize draws never ask for upfront fees or OTPs/UPI PINs." }, category, { Category: category, "Links Found": urls.length ? urls.join(", ") : "None" });
});

// 4. Client-side AI Image Metadata / C2PA / EXIF Inspector
document.getElementById("aiImageInput").addEventListener("change", async e => {
  const file = e.target.files[0]; if (!file) return;
  document.getElementById("aiImageStatus").textContent = `Analyzing "${file.name}"...`;
  const buf = new Uint8Array(await file.slice(0, 262144).arrayBuffer());
  const text = new TextDecoder("latin1").decode(buf);
  const hasC2pa = /(c2pa|jumb|c2ma|c2cl)/.test(text);
  const hasAlg = /trainedAlgorithmicMedia/.test(text);
  const aiMatch = text.match(/(Imagen|SynthID|DALL-E|OpenAI|Midjourney|Stable Diffusion|Automatic1111|ComfyUI|Adobe Firefly|Ideogram)/i);
  const camMatch = text.match(/(Canon|NIKON|SONY|FUJIFILM|Apple|iPhone|Samsung|Pixel|LEICA)/);
  let score = 40; const reasons = [];
  if (hasAlg) { score = 95; reasons.push("C2PA DigitalSourceType marks image as AI-generated (trainedAlgorithmicMedia)."); }
  if (hasC2pa) { reasons.push("C2PA Content Credentials manifest found."); }
  if (aiMatch) { score = Math.max(score, 90); reasons.push(`AI generator metadata signature found: ${aiMatch[1]}.`); }
  if (camMatch && !aiMatch && !hasAlg) { score = 10; reasons.push(`Camera EXIF metadata detected (${camMatch[1]}).`); }
  if (!reasons.length) reasons.push("No EXIF camera metadata or C2PA Content Credentials found (metadata may be stripped).");
  const label = score >= 70 ? "AI-related metadata signature found" : score >= 35 ? "Inconclusive / Metadata Stripped" : "Camera metadata found";
  document.getElementById("aiImageStatus").textContent = `Analyzed "${file.name}"`;
  renderAnalysisResult(document.getElementById("imgResultBox"), { risk: score, label, reasons, advice: "Note: Metadata checks are clues only. They cannot confirm whether an image is authentic or detect every AI-generated image." }, "Image Inspection", { File: file.name, Size: `${(file.size / 1024).toFixed(1)} KB`, "C2PA": hasC2pa ? "Detected" : "Not found" });
});



// App-style button navigation: show one destination at a time rather than scrolling between sections.
const pageNames = ["home", "check", "scams", "habits", "learn", "help"];
const pageTitles = {
  home: "Home", check: "Safety Check", scams: "Scam Alerts",
  habits: "Safety Habits", learn: "Learn", help: "Get Help"
};
function showPage(name) {
  if (!pageNames.includes(name)) name = "home";
  document.querySelectorAll("[data-page]").forEach(page => {
    page.hidden = page.dataset.page !== name;
    page.classList.toggle("page-active", !page.hidden);
  });
  document.querySelectorAll("[data-go]").forEach(button => {
    const active = button.dataset.go === name;
    button.classList.toggle("active", active);
    if (button.hasAttribute("aria-current")) {
      if (active) button.setAttribute("aria-current", "page");
      else button.removeAttribute("aria-current");
    }
  });
  const heading = document.getElementById("pageHeading");
  if (heading) heading.textContent = pageTitles[name];
  const drawer = document.getElementById("navDrawer");
  const menu = document.getElementById("menuButton");
  const scrim = document.getElementById("drawerScrim");
  if (drawer) drawer.hidden = true;
  if (scrim) scrim.hidden = true;
  if (menu) menu.setAttribute("aria-expanded", "false");
  window.scrollTo({ top: 0, behavior: "smooth" });
}
document.querySelectorAll("[data-go]").forEach(button => {
  button.addEventListener("click", () => showPage(button.dataset.go));
});
const menuButton = document.getElementById("menuButton");
const navDrawer = document.getElementById("navDrawer");
menuButton?.addEventListener("click", () => {
  const open = navDrawer.hidden;
  navDrawer.hidden = !open;
  document.getElementById("drawerScrim").hidden = !open;
  menuButton.setAttribute("aria-expanded", String(open));
});
document.getElementById("drawerClose")?.addEventListener("click", () => {
  navDrawer.hidden = true;
  document.getElementById("drawerScrim").hidden = true;
  menuButton.setAttribute("aria-expanded", "false");
});
document.addEventListener("keydown", e => {
  if (e.key === "Escape" && navDrawer && !navDrawer.hidden) {
    navDrawer.hidden = true;
    document.getElementById("drawerScrim").hidden = true;
    menuButton?.setAttribute("aria-expanded", "false");
  }
});
showPage("home");

// Tutorial language is independent of the app interface language.
const tutorialVideo = document.getElementById("tutorialVideo");
const tutorialSource = document.getElementById("tutorialSource");
const tutorialButtons = document.querySelectorAll("[data-tutorial-lang]");
tutorialButtons.forEach(button => button.addEventListener("click", () => {
  const lang = button.dataset.tutorialLang;
  tutorialButtons.forEach(b => {
    const active = b === button;
    b.classList.toggle("active", active);
    b.setAttribute("aria-pressed", String(active));
  });
  tutorialSource.src = lang === "kn" ? "assets/videos/tutorial-kn.mp4" : "assets/videos/tutorial-en.mp4";
  tutorialVideo.poster = lang === "kn" ? "assets/images/tutorial-kn-poster.jpg" : "assets/images/tutorial-en-poster.jpg";
  tutorialVideo.load();
}));

// Helpful shortcut buttons and a clear first-open experience.
document.querySelectorAll("[data-open-check]").forEach(button => button.addEventListener("click", () => {
  showPage("check");
  const target = button.dataset.openCheck;
  const tab = document.querySelector(`[data-tab="${target}"]`);
  tab?.click();
}));
document.querySelectorAll("[data-scam]").forEach(button => button.addEventListener("click", () => showPage("scams")));
