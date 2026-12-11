/** ==========================================================================
 *  KC WATER POS SYSTEM - CONFIGURATION & UTILITIES (pos-config.js)
 *  (Supabase Client, Global App State & Dual Environment Engine)
 *  ========================================================================== */

// 🔑 ១. កំណត់គណនី Supabase ទាំង ២ (PROD & TEST)
var SUPABASE_CONFIGS = {
  // 🏢 ប្រព័ន្ធពិត (Production Live Database)
  PROD: {
    url: "https://hocndqkoumgjijtzpzby.supabase.co",
    key: "sb_publishable_1vUpi09UnohGxYQfTvobww_brkR4HUI",
    name: "ប្រព័ន្ធពិត (PROD)"
  },
  // 🧪 ប្រព័ន្ធសាកល្បង (Test Database)
  TEST: {
    url: "https://ntftdylkcnkxsytptket.supabase.co",
    key: "sb_publishable_58qNd6IpyWqlvuI5BpuHRw__pTm7g7v",
    name: "ប្រព័ន្ធសាកល្បង (TEST)"
  }
};

// 🧠 ២. មុខងារស្គាល់ប្រព័ន្ធស្វ័យប្រវត្តិ (តាម Memory, URL ឬ Link វេបសាយ)
function detectCurrentEnvironment() {
  // ក. ពិនិត្យមើលតាម URL Query ?env= (ឧទាហរណ៍៖ ?env=test ឬ ?env=prod)
  var urlParams = new URLSearchParams(window.location.search);
  var envParam = urlParams.get('env');
  if (envParam) {
    var p = envParam.toUpperCase();
    if (p === 'TEST' || p === 'PROD') {
      localStorage.setItem('kc_current_env', p);
      return p;
    }
  }

  // ខ. ពិនិត្យមើលតាម Memory ដែលអ្នកធ្លាប់ចុចប្តូរ (LocalStorage)
  var savedEnv = localStorage.getItem('kc_current_env');
  if (savedEnv === 'TEST' || savedEnv === 'PROD') {
    return savedEnv;
  }

  // គ. ពិនិត្យមើលតាមឈ្មោះ Link វេបសាយ (Hostname)
  var host = window.location.hostname.toLowerCase();
  if (host.includes('kcwater-store') || host.includes('test') || host.includes('dev') || host === 'localhost' || host === '127.0.0.1') {
    return 'TEST';
  }

  // ឃ. លំនាំដើមគឺប្រព័ន្ធពិត (PROD)
  return 'PROD';
}

var CURRENT_ENV = detectCurrentEnvironment();
var activeEnv = SUPABASE_CONFIGS[CURRENT_ENV] || SUPABASE_CONFIGS.PROD;
var SUPABASE_URL = activeEnv.url;
var SUPABASE_KEY = activeEnv.key;
var supabaseClient = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

// 🔄 ៣. មុខងារចុចប្តូររវាង PROD និង TEST ភ្លាមៗ (ចាក់សោរសម្រាប់តែ Admin)
async function switchAppEnvironment(targetEnv) {
  // 🔒 សុវត្ថិភាព៖ បើ Login ហើយ តែមិនមែនជា Admin ➔ បដិសេធភ្លាម!
  if (currentUser && currentUser.role && currentUser.role !== 'Admin') {
    if (typeof kcAlert === 'function') {
      await kcAlert({
        title: "គ្មានសិទ្ធិ!",
        message: "មានតែ Admin ប៉ុណ្ណោះដែលមានសិទ្ធិប្តូររវាងប្រព័ន្ធពិត (PROD) និងសាកល្បង (TEST)!",
        type: "warning"
      });
    } else {
      showToast("មានតែ Admin ប៉ុណ្ណោះដែលមានសិទ្ធិប្តូរប្រព័ន្ធ!", "error");
    }
    return;
  }

  if (targetEnv !== 'TEST' && targetEnv !== 'PROD') return;
  var targetName = (targetEnv === 'TEST') ? 'ប្រព័ន្ធសាកល្បង (TEST)' : 'ប្រព័ន្ធពិត (PROD)';
  
  var ok = true;
  if (typeof kcConfirm === 'function') {
    ok = await kcConfirm({
      title: "ប្តូរប្រព័ន្ធទិន្នន័យ (Database)",
      message: "តើអ្នកចង់ប្តូរទៅកាន់ [" + targetName + "] មែនទេ? ទំព័រនឹងដំណើរការឡើងវិញ។",
      confirmText: "យល់ព្រមប្តូរ"
    });
  } else {
    ok = confirm("តើអ្នកចង់ប្តូរទៅកាន់ [" + targetName + "] មែនទេ?");
  }

  if (ok) {
    localStorage.setItem('kc_current_env', targetEnv);
    var url = new URL(window.location.href);
    url.searchParams.delete('env');
    window.location.href = url.pathname;
  }
}

// 🏷️ ៤. មុខងារបង្ហាញផ្លាកសម្គាល់ប្រព័ន្ធ (ចាក់សោរឱ្យឃើញ និងចុចប្តូរបានតែ Admin ម្នាក់គត់)
function renderEnvironmentBanner() {
  var oldBanner = document.getElementById('kcTestModeBanner');
  if (oldBanner) oldBanner.remove();

  var oldBadge = document.getElementById('navTestBadge');
  if (oldBadge) oldBadge.remove();

  var isAdmin = (currentUser && currentUser.role === 'Admin');
  var isNotLoggedIn = (!currentUser || !currentUser.id);

  // 🔒 សុវត្ថិភាពដាច់ខាត៖ បើជាម៉ូយ (Customer), អ្នកដឹក (Driver) ឬបុគ្គលិក (Seller) ➔ លាក់ចោលទាំងស្រុង ១០០%!
  if (!isAdmin && !isNotLoggedIn) {
    return;
  }

  // ក. បើកំពុងនៅប្រព័ន្ធសាកល្បង (TEST)៖ បង្ហាញរបារពណ៌ទឹកក្រូច (តែមានប៊ូតុង [ប្តូរ ➔] សម្រាប់តែ Admin)
  if (CURRENT_ENV === 'TEST') {
    var switchBtnHtml = (isAdmin || isNotLoggedIn) ? 
      '<button type="button" onclick="switchAppEnvironment(\'PROD\')" style="background: white; color: #78350f; font-weight: 900; font-size: 9.5px; padding: 3px 8px; border-radius: 6px; border: none; cursor: pointer; white-space: nowrap; flex-shrink: 0; margin-left: 8px;">ប្តូរ ➔</button>' : '';

    var bannerHtml = '<div id="kcTestModeBanner" style="background: linear-gradient(135deg, #d97706, #ea580c); color: white; padding: 4px 10px; font-size: 10px; font-weight: 800; display: flex; justify-content: space-between; align-items: center; border-bottom: 2px solid #fde047; z-index: 9999; width: 100%; white-space: nowrap; box-sizing: border-box;">' +
      '<div style="display: flex; align-items: center; gap: 6px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">' +
        '<span style="display: inline-block; width: 6px; height: 6px; background: white; border-radius: 50%; box-shadow: 0 0 6px white; flex-shrink: 0;"></span>' +
        '<span style="overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">🧪 ប្រព័ន្ធសាកល្បង (TEST MODE)</span>' +
      '</div>' +
      switchBtnHtml +
    '</div>';

    var mainApp = document.getElementById('mainApp');
    var loginPage = document.getElementById('loginPage');
    if (mainApp && !mainApp.classList.contains('hidden')) mainApp.insertAdjacentHTML('afterbegin', bannerHtml);
    else if (loginPage) loginPage.insertAdjacentHTML('beforebegin', bannerHtml);
    else document.body.insertAdjacentHTML('afterbegin', bannerHtml);
  }

  // ខ. បង្ហាញប៊ូតុងផ្លាក [🧪 TEST 🔄] ឬ [🏢 PROD 🔄] លើ Navbar សម្រាប់តែ Admin ម្នាក់គត់
  if (isAdmin) {
    var userInfo = document.getElementById('userInfo');
    if (userInfo && !document.getElementById('navTestBadge')) {
      var isTest = (CURRENT_ENV === 'TEST');
      var badgeStyle = isTest ? 
        'background: #fbbf24; color: #78350f; border: 1px solid #f59e0b;' : 
        'background: #047857; color: #a7f3d0; border: 1px solid #059669;';
      var badgeText = isTest ? '🧪 TEST' : '🏢 PROD';
      var switchTarget = isTest ? 'PROD' : 'TEST';
      var switchTitle = isTest ? 'ចុចដើម្បីប្តូរទៅប្រព័ន្ធពិត (PROD)' : 'ចុចដើម្បីប្តូរទៅប្រព័ន្ធសាកល្បង (TEST)';

      var badgeBtnHtml = '<button type="button" onclick="switchAppEnvironment(\'' + switchTarget + '\')" title="' + switchTitle + '" id="navTestBadge" style="' + badgeStyle + ' font-size: 9.5px; font-weight: 900; padding: 2px 7px; border-radius: 9999px; cursor: pointer; display: inline-flex; align-items: center; gap: 3px; flex-shrink: 0; white-space: nowrap; height: 26px; line-height: 1;">' +
        badgeText + ' 🔄' +
      '</button>';

      userInfo.insertAdjacentHTML('beforebegin', badgeBtnHtml);
    }
  }
}

// ហៅឱ្យដំណើរការតែម្តងគត់កុំឱ្យស្ទួន Banner
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', renderEnvironmentBanner, { once: true });
} else {
  renderEnvironmentBanner();
}
window.addEventListener('load', renderEnvironmentBanner);

// ==========================================
// 🇰🇭 ប្រព័ន្ធគ្រប់គ្រងម៉ោងកម្ពុជាស្តង់ដារ (CAMBODIA TIMEZONE UTC+7 ENGINE)
// ==========================================

function getCambodiaToday() {
  return new Intl.DateTimeFormat('en-CA', { 
    timeZone: 'Asia/Phnom_Penh', 
    year: 'numeric', 
    month: '2-digit', 
    day: '2-digit' 
  }).format(new Date());
}

function toCambodiaDateStr(timestamp) {
  if (!timestamp) return '';
  var d = new Date(timestamp);
  if (isNaN(d.getTime())) return '';
  return new Intl.DateTimeFormat('en-CA', { 
    timeZone: 'Asia/Phnom_Penh', 
    year: 'numeric', 
    month: '2-digit', 
    day: '2-digit' 
  }).format(d);
}

function isTodayInCambodia(timestamp) {
  if (!timestamp) return false;
  return toCambodiaDateStr(timestamp) === getCambodiaToday();
}

function getCambodiaQueryRange(dateStr) {
  var d = dateStr || getCambodiaToday();
  return {
    start: d + 'T00:00:00+07:00',
    end: d + 'T23:59:59.999+07:00'
  };
}


// 🌐 ២. GLOBAL APP STATE (អថេររួមទូទាំងកម្មវិធី POS)
var currentUser = {};
var allProducts = [];
var allCustomers = [];
var specialPrices = window.specialPrices || [];
var cart = [];
var selectedModalProduct = null;
var currentPosCategoryFilter = 'ALL';
var currentPosPayMethod = 'Cash';
var telegramConfig = { token: "", chatId: "", driverChatId: "", status: "ON" };

// អថេរសម្រាប់ទូទាត់លុយ (Settlement State)
var currentSettlementCustomer = "";
var currentSettlementItems = [];
var currentSettlementPayMode = "Cash";
var currentSettlementOldDebt = 0;

// 🔔 ៣. មុខងារ TOAST NOTIFICATION (សារដំណឹងជ្រុងខាងក្រោម)
function showToast(msg, type) {
  type = type || 'success';
  var toast = document.getElementById('toast');
  var msgEl = document.getElementById('toastMsg');
  var iconEl = document.getElementById('toastIcon');
  var content = document.getElementById('toastContent');
  if (!toast || !msgEl) return;

  msgEl.innerText = msg;
  content.className = 'bg-white border-l-4 p-4 shadow-2xl rounded-r-2xl flex items-center min-w-[260px] pointer-events-auto ' + 
    (type === 'success' ? 'border-green-600' : 'border-red-500');
  iconEl.innerHTML = type === 'success' ? 
    '<i class="fas fa-check-circle text-green-600"></i>' : 
    '<i class="fas fa-exclamation-circle text-red-500"></i>';

  toast.classList.remove('translate-y-20', 'opacity-0');
  setTimeout(function() { 
    toast.classList.add('translate-y-20', 'opacity-0'); 
  }, 3000);
}

// 📱 ៤. មុខងារ SIDEBAR (បើក និងបិទម៉ឺនុយ)
function toggleSidebar() {
  var sb = document.getElementById('sidebar');
  var bd = document.getElementById('sidebarBackdrop');
  if (!bd) {
    bd = document.createElement('div');
    bd.id = 'sidebarBackdrop';
    bd.onclick = closeSidebar;
    document.body.appendChild(bd);
  }
  if (sb) {
    if (sb.classList.contains('hidden-sidebar')) {
      sb.classList.remove('hidden-sidebar');
      if (window.innerWidth < 1024) bd.classList.add('active');
    } else { 
      closeSidebar(); 
    }
  }
}

function closeSidebar() {
  var sb = document.getElementById('sidebar');
  var bd = document.getElementById('sidebarBackdrop');
  if (sb) sb.classList.add('hidden-sidebar');
  if (bd) bd.classList.remove('active');
}

// ⚙️ ៥. ទាញយកការកំណត់ SETTINGS, TELEGRAM BOT & រូប ABA QR ពី SUPABASE
var exchangeRateUSD = 4100;
var exchangeRateTHB = 115;
var storeAbaQrCodeBase64 = "";
var storeKhqrStringKHR = "";
var storeKhqrStringUSD = "";

async function loadSettingsAndTelegram() {
  try {
    const { data } = await supabaseClient
      .from('settings')
      .select('key, value')
      .in('key', [
        'Telegram_Alert_Status',
        'Exchange_Rate_USD',
        'Exchange_Rate_THB',
        'Store_ABA_QR',
        'Store_ABA_KHQR_KHR',
        'Store_ABA_KHQR_USD'
      ]);

    if (data) {
      data.forEach(function(r) {
        if (r.key === 'Telegram_Alert_Status') telegramConfig.status = String(r.value || 'ON').toUpperCase();
        if (r.key === 'Exchange_Rate_USD') exchangeRateUSD = parseFloat(r.value) || 4100;
        if (r.key === 'Exchange_Rate_THB') exchangeRateTHB = parseFloat(r.value) || 115;
        if (r.key === 'Store_ABA_KHQR_KHR') storeKhqrStringKHR = String(r.value || '').trim();
        if (r.key === 'Store_ABA_KHQR_USD') storeKhqrStringUSD = String(r.value || '').trim();

        // 📱 ទាញយករូប ABA KHQR មកដាក់លើផ្ទាំងស្កេនលុយ POS និងសំណើម៉ូយភ្លាមៗ
        if (r.key === 'Store_ABA_QR' && r.value && r.value.trim()) {
          storeAbaQrCodeBase64 = r.value.trim();
          var posModalQrImg = document.getElementById('posKhqrModalImg') || document.querySelector('#posKhqrModal img');
          if (posModalQrImg) posModalQrImg.src = storeAbaQrCodeBase64;
          var custModalQrImg = document.querySelector('#custQrSection img');
          if (custModalQrImg) custModalQrImg.src = storeAbaQrCodeBase64;
        }
      });
    }
  } catch(e) {
    console.error("Settings load error:", e);
  }
}

// ==========================================================================
// 🏦 ម៉ាស៊ីនបង្កើត & អាន BAKONG / ABA KHQR តាមចំនួនទឹកប្រាក់ (Dynamic KHQR Engine)
// ==========================================================================
function kcKhqrCrc16(str) {
  var bytes = new TextEncoder().encode(str);
  var crc = 0xFFFF;
  for (var i = 0; i < bytes.length; i++) {
    crc ^= (bytes[i] << 8);
    for (var b = 0; b < 8; b++) {
      if (crc & 0x8000) crc = ((crc << 1) ^ 0x1021) & 0xFFFF;
      else crc = (crc << 1) & 0xFFFF;
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, '0');
}

function kcKhqrTlv(tag, val) {
  var v = String(val || '');
  var byteLen = new TextEncoder().encode(v).length;
  return tag + String(byteLen).padStart(2, '0') + v;
}

function kcParseEmvTlv(rawStr) {
  var map = {};
  var order = [];
  if (!rawStr) return { map: map, order: order };
  var s = String(rawStr).trim();
  var idx = 0;
  while (idx + 4 <= s.length) {
    var tag = s.substring(idx, idx + 2);
    var len = parseInt(s.substring(idx + 2, idx + 4), 10);
    if (isNaN(len) || len < 0 || idx + 4 + len > s.length) break;
    var val = s.substring(idx + 4, idx + 4 + len);
    map[tag] = val;
    if (order.indexOf(tag) === -1) order.push(tag);
    idx += 4 + len;
  }
  return { map: map, order: order };
}

function kcInspectKhqr(rawStr) {
  var s = String(rawStr || '').trim();
  if (!s.startsWith('000201')) return null;
  var parsed = kcParseEmvTlv(s);
  if (!parsed.map['29'] && !parsed.map['30']) return null;
  var acctInfo = kcParseEmvTlv(parsed.map['29'] || parsed.map['30'] || '');
  return {
    valid: true,
    merchantName: parsed.map['59'] || 'KC WATER',
    merchantCity: parsed.map['60'] || 'Poipet',
    currencyCode: parsed.map['53'] || '116',
    bakongId: acctInfo.map['00'] || ''
  };
}

function kcDecodeKhqrFromImageElement(img) {
  if (typeof window.jsQR !== 'function' || !img) return '';
  var nw = img.naturalWidth || img.width || 0;
  var nh = img.naturalHeight || img.height || 0;
  if (!nw || !nh) return '';

  function scanRegion(sx, sy, sw, sh, maxOut) {
    var scale = Math.min(1, maxOut / Math.max(sw, sh));
    var cw = Math.max(1, Math.round(sw * scale));
    var ch = Math.max(1, Math.round(sh * scale));
    var cv = document.createElement('canvas');
    cv.width = cw;
    cv.height = ch;
    var cx = cv.getContext('2d');
    cx.fillStyle = '#ffffff';
    cx.fillRect(0, 0, cw, ch);
    cx.drawImage(img, sx, sy, sw, sh, 0, 0, cw, ch);
    var imgData = cx.getImageData(0, 0, cw, ch);
    var res = window.jsQR(imgData.data, cw, ch, { inversionAttempts: 'attemptBoth' });
    return (res && res.data) ? String(res.data).trim() : '';
  }

  var found = scanRegion(0, 0, nw, nh, 1100);
  if (found && kcInspectKhqr(found)) return found;

  // សាកកាត់ស្កេនផ្នែកកណ្តាល (ករណីរូប QR ABA មានស៊ុមធំជុំវិញ)
  var padX = Math.round(nw * 0.12);
  var padY = Math.round(nh * 0.15);
  var foundCrop = scanRegion(padX, padY, Math.max(10, nw - padX * 2), Math.max(10, nh - padY * 2), 1000);
  if (foundCrop && kcInspectKhqr(foundCrop)) return foundCrop;

  return found || foundCrop || '';
}

function kcGenerateQrPngDataUrl(text, sizePx) {
  if (!text || typeof window.qrcode !== 'function') return '';
  try {
    var qr = window.qrcode(0, 'H');
    qr.addData(text, 'Byte');
    qr.make();
    var count = qr.getModuleCount();
    var s = Math.max(360, sizePx || 380);
    var pad = Math.round(s * 0.04);
    var qrSide = s - pad * 2;
    var cv = document.createElement('canvas');
    cv.width = s;
    cv.height = s;
    var ctx = cv.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, s, s);

    var cell = qrSide / count;
    ctx.fillStyle = '#0f172a';
    for (var r = 0; r < count; r++) {
      for (var c = 0; c < count; c++) {
        if (qr.isDark(r, c)) {
          var x1 = Math.floor(pad + c * cell);
          var y1 = Math.floor(pad + r * cell);
          var x2 = Math.ceil(pad + (c + 1) * cell);
          var y2 = Math.ceil(pad + (r + 1) * cell);
          ctx.fillRect(x1, y1, x2 - x1, y2 - y1);
        }
      }
    }

    var isUsd = false;
    try {
      if (typeof kcParseEmvTlv === 'function') {
        isUsd = (kcParseEmvTlv(text).map['53'] === '840');
      } else {
        isUsd = (String(text).indexOf('5303840') !== -1);
      }
    } catch(pe) {}

    var cx = s / 2;
    var cy = s / 2;
    var haloR = Math.round(qrSide * 0.105);
    var badgeR = Math.round(haloR * 0.80);

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(cx, cy, haloR, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#e21f26';
    ctx.beginPath();
    ctx.arc(cx, cy, badgeR, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = Math.max(2, Math.round(badgeR * 0.11));
    ctx.beginPath();
    ctx.arc(cx, cy, Math.round(badgeR * 0.72), 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold ' + Math.round(badgeR * 0.95) + 'px "Battambang", Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(isUsd ? '$' : '៛', cx, cy + Math.round(badgeR * 0.05));

    return cv.toDataURL('image/png');
  } catch(e) {
    try {
      var qrFb = window.qrcode(0, 'M');
      qrFb.addData(text, 'Byte');
      qrFb.make();
      return qrFb.createDataURL(6, 16);
    } catch(e2) {
      return '';
    }
  }
}

function kcGenerateQrTableHtml(text, targetPx) {
  if (!text || typeof window.qrcode !== 'function') return '';
  try {
    var qr = window.qrcode(0, 'M');
    qr.addData(text, 'Byte');
    qr.make();
    var count = qr.getModuleCount();
    var cell = Math.max(2, Math.floor((targetPx || 148) / count));
    var totalPx = cell * count;
    var html = '<table cellpadding="0" cellspacing="0" style="border-collapse:collapse;border-spacing:0;table-layout:fixed;width:' + totalPx + 'px;height:' + totalPx + 'px;margin:0 auto;padding:0;border:0;font-size:0;line-height:0;background:#ffffff;">';
    for (var r = 0; r < count; r++) {
      html += '<tr style="height:' + cell + 'px;font-size:0;line-height:0;">';
      for (var c = 0; c < count; c++) {
        var bg = qr.isDark(r, c) ? '#0f172a' : '#ffffff';
        html += '<td style="width:' + cell + 'px;height:' + cell + 'px;padding:0;margin:0;border:0;font-size:0;line-height:0;background:' + bg + ';"></td>';
      }
      html += '</tr>';
    }
    html += '</table>';
    return html;
  } catch(e) {
    return '';
  }
}
function kcDrawQrOnCanvasSlot(canvas, boxEl, slotEl, khqrText) {
  if (!canvas || !boxEl || !slotEl || !khqrText || typeof window.qrcode !== 'function') return;
  try {
    var boxRect = boxEl.getBoundingClientRect();
    var slotRect = slotEl.getBoundingClientRect();
    if (!boxRect.width || !boxRect.height || !slotRect.width || !slotRect.height) return;

    var scaleX = canvas.width / boxRect.width;
    var scaleY = canvas.height / boxRect.height;

    var slotX = (slotRect.left - boxRect.left) * scaleX;
    var slotY = (slotRect.top - boxRect.top) * scaleY;
    var slotW = slotRect.width * scaleX;
    var slotH = slotRect.height * scaleY;

    var qr = window.qrcode(0, 'H');
    qr.addData(khqrText, 'Byte');
    qr.make();
    var count = qr.getModuleCount();

    var side = Math.min(slotW, slotH);
    var pad = Math.max(6, Math.round(side * 0.04));
    var qrSide = side - pad * 2;
    var cell = qrSide / count;
    var startX = slotX + (slotW - qrSide) / 2;
    var startY = slotY + (slotH - qrSide) / 2;

    var ctx = canvas.getContext('2d');
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(slotX, slotY, slotW, slotH);
    ctx.fillStyle = '#0f172a';
    for (var r = 0; r < count; r++) {
      for (var c = 0; c < count; c++) {
        if (qr.isDark(r, c)) {
          var x1 = Math.floor(startX + c * cell);
          var y1 = Math.floor(startY + r * cell);
          var x2 = Math.ceil(startX + (c + 1) * cell);
          var y2 = Math.ceil(startY + (r + 1) * cell);
          ctx.fillRect(x1, y1, x2 - x1, y2 - y1);
        }
      }
    }

    // 🏦 គូររូបសញ្ញា KHQR ពណ៌ក្រហម (៛ / $) ចំកណ្តាល QR ដូចកាតធនាគារផ្លូវការ
    var isUsd = false;
    try {
      if (typeof kcParseEmvTlv === 'function') {
        isUsd = (kcParseEmvTlv(khqrText).map['53'] === '840');
      } else {
        isUsd = (String(khqrText).indexOf('5303840') !== -1);
      }
    } catch(parseErr) {}

    var cx = slotX + slotW / 2;
    var cy = slotY + slotH / 2;
    var haloR = Math.round(qrSide * 0.105);
    var badgeR = Math.round(haloR * 0.80);

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(cx, cy, haloR, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#e21f26';
    ctx.beginPath();
    ctx.arc(cx, cy, badgeR, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = Math.max(2, Math.round(badgeR * 0.11));
    ctx.beginPath();
    ctx.arc(cx, cy, Math.round(badgeR * 0.72), 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold ' + Math.round(badgeR * 0.95) + 'px "Battambang", Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(isUsd ? '$' : '៛', cx, cy + Math.round(badgeR * 0.05));

    ctx.restore();
  } catch(e) {
    console.warn("QR canvas stamp error:", e);
  }
}

function kcBuildDynamicKhqr(currency, amountKhr, billRef, validDays) {
  var curr = (currency === 'USD') ? 'USD' : 'KHR';
  var baseStr = (curr === 'USD') ? (storeKhqrStringUSD || storeKhqrStringKHR) : (storeKhqrStringKHR || storeKhqrStringUSD);
  if (!baseStr || !kcInspectKhqr(baseStr)) return null;

  var rateU = (typeof exchangeRateUSD !== 'undefined' && exchangeRateUSD > 0) ? exchangeRateUSD : 4100;
  var amtKhrNum = Math.round(Math.max(0, Number(amountKhr || 0)));
  if (amtKhrNum <= 0) return null;

  var amtDisplay = '';
  var amtTagVal = '';
  if (curr === 'USD') {
    var usdVal = Number((amtKhrNum / rateU).toFixed(2));
    if (usdVal <= 0) return null;
    amtTagVal = String(usdVal);
    amtDisplay = '$ ' + usdVal.toFixed(2);
  } else {
    amtTagVal = String(amtKhrNum);
    amtDisplay = '៛ ' + amtKhrNum.toLocaleString();
  }

  var parsed = kcParseEmvTlv(baseStr);
  var out = '';
  out += kcKhqrTlv('00', '01');
  out += kcKhqrTlv('01', '12');

  // រក្សាទុកព័ត៌មានគណនីធនាគារ (Tag 26-51) ពី QR ដើមទាំងស្រុង
  parsed.order.forEach(function(tag) {
    var num = parseInt(tag, 10);
    if (num >= 26 && num <= 51 && parsed.map[tag]) {
      out += kcKhqrTlv(tag, parsed.map[tag]);
    }
  });

  out += kcKhqrTlv('52', parsed.map['52'] || '5999');
  out += kcKhqrTlv('53', curr === 'USD' ? '840' : '116');
  out += kcKhqrTlv('54', amtTagVal);
  out += kcKhqrTlv('58', parsed.map['58'] || 'KH');
  out += kcKhqrTlv('59', parsed.map['59'] || 'KC WATER');
  out += kcKhqrTlv('60', parsed.map['60'] || 'Poipet');

  if (billRef) {
    var cleanRef = String(billRef).replace(/[^A-Za-z0-9\-_]/g, '').substring(0, 25);
    if (cleanRef) out += kcKhqrTlv('62', kcKhqrTlv('01', cleanRef));
  }

  // ⏳ កំណត់អាយុ Dynamic KHQR គិតចាប់ពីវិនាទីបង្កើតវិក្កយបត្រនេះ (លំនាំដើម ៣៦៥ ថ្ងៃ)
  var days = (validDays && validDays > 0) ? validDays : 365;
  var nowMs = Date.now();
  var expMs = nowMs + Math.round(days * 86400000);
  out += kcKhqrTlv('99', kcKhqrTlv('00', String(nowMs)) + kcKhqrTlv('01', String(expMs)));

  var payloadWithCrcTag = out + '6304';
  var fullKhqr = payloadWithCrcTag + kcKhqrCrc16(payloadWithCrcTag);
  var qrDataUrl = kcGenerateQrPngDataUrl(fullKhqr, 280);
  var qrTableHtml = kcGenerateQrTableHtml(fullKhqr, 148);
  var qrTableHtmlSm = kcGenerateQrTableHtml(fullKhqr, 108);
  if (!qrDataUrl && !qrTableHtml) return null;

  return {
    khqr: fullKhqr,
    qrDataUrl: qrDataUrl,
    qrTableHtml: qrTableHtml,
    qrTableHtmlSm: qrTableHtmlSm,
    currency: curr,
    amountStr: amtTagVal,
    amountDisplay: amtDisplay,
    amountKhr: amtKhrNum,
    merchantName: parsed.map['59'] || 'KC WATER',
    validDays: days
  };
}
// 📲 មុខងារផ្ញើសារដំណឹង Telegram (សុវត្ថិភាពខ្ពស់ ការពារកុំឱ្យគាំង និងដាស់តឿនតាម kcAlert)
async function sendTelegramAlert(message, customChatId) {
  if (telegramConfig.status === 'OFF') return;
  if (!message || !currentUser || !currentUser.sessionToken) return;

  var targetGroup = (customChatId === 'DRIVER') ? 'DRIVER' : 'BOSS';

  try {
    const { error } = await supabaseClient.rpc('send_pos_telegram_alert', {
      p_token: currentUser.sessionToken,
      p_message: message,
      p_target: targetGroup
    });
    if (error) console.warn("Telegram RPC Alert error:", error.message);
  } catch(e) {
    console.warn("Telegram Network Alert error:", e);
  }
}


// 📦 ៧. មុខងារទាញយកទិន្នន័យដំបូង (ទំនិញ, អតិថិជន និងតម្លៃពិសេស) ពី SUPABASE
async function fetchInitialPOSData() {
  try {
    var token = (currentUser && currentUser.sessionToken) ? currentUser.sessionToken : '';
    const [prodsRes, custsRes, pricesRes] = await Promise.all([
      supabaseClient.from('products').select('*').order('id', { ascending: true }),
      token ? supabaseClient.rpc('get_pos_users_public', { p_token: token }) : Promise.resolve({ data: [] }),
      supabaseClient.from('customer_prices').select('*')
    ]);

    if (prodsRes.data) {
      allProducts = prodsRes.data.sort((a, b) => (parseInt(a.sort_order) || 99) - (parseInt(b.sort_order) || 99));
    }

    if (custsRes.data) {
      allCustomers = custsRes.data;
    }

    if (pricesRes.data) {
      specialPrices = pricesRes.data;
      window.specialPrices = pricesRes.data;
    }
  } catch(e) {
    console.error("Initial data load error:", e);
  }
}

// ==========================================
// 🌟 ៨. KC POS CUSTOM DIALOG ENGINE (ALERT, CONFIRM & PROMPT)
// ==========================================

function ensureKcDialogMarkup() {
  if (document.getElementById('kcDialogModal')) return;
  var html = '<div id="kcDialogModal" class="fixed inset-0 z-[8500] flex items-center justify-center p-4 hidden overflow-y-auto">' +
    '<div class="fixed inset-0 bg-slate-950/65 backdrop-blur-xs transition-opacity" id="kcDialogBackdrop"></div>' +
    '<div class="bg-white rounded-3xl shadow-2xl z-10 w-full max-w-sm p-5 space-y-3.5 text-center relative border border-slate-100 animate-in zoom-in-95 duration-200 my-auto max-h-[88dvh] overflow-y-auto">' +
      '<div id="kcDialogIconBox" class="w-14 h-14 mx-auto rounded-2xl flex items-center justify-center text-2xl shadow-inner">' +
        '<i id="kcDialogIcon" class="fas fa-circle-question"></i>' +
      '</div>' +
      '<div>' +
        '<h3 id="kcDialogTitle" class="text-base font-black text-slate-900 leading-snug"></h3>' +
        '<p id="kcDialogMessage" class="text-xs text-slate-500 font-bold mt-1 leading-relaxed"></p>' +
      '</div>' +
      '<div id="kcDialogInputArea" class="hidden pt-1">' +
        '<input type="text" id="kcDialogInput" class="w-full text-center text-lg font-black text-slate-900 bg-slate-50 border-2 border-emerald-400 focus:border-emerald-600 rounded-xl p-2.5 outline-none shadow-inner">' +
      '</div>' +
      '<div class="flex items-center gap-2 pt-1" id="kcDialogButtonsContainer">' +
        '<button type="button" id="kcDialogBtnCancel" class="flex-1 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-xs active:scale-95 transition">បោះបង់</button>' +
        '<button type="button" id="kcDialogBtnConfirm" class="flex-1 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-black rounded-xl text-xs shadow-md active:scale-95 transition">យល់ព្រម</button>' +
      '</div>' +
    '</div>' +
  '</div>';
  document.body.insertAdjacentHTML('beforeend', html);
}

// 🔔 ១. ផ្ទាំងជូនដំណឹង kcAlert (ជំនួស alert() ចាស់)
function kcAlert(opts) {
  return new Promise(function(resolve) {
    if (typeof opts === 'string') opts = { message: opts };
    opts = opts || {};
    ensureKcDialogMarkup();

    var modal = document.getElementById('kcDialogModal');
    var titleEl = document.getElementById('kcDialogTitle');
    var msgEl = document.getElementById('kcDialogMessage');
    var iconBox = document.getElementById('kcDialogIconBox');
    var iconEl = document.getElementById('kcDialogIcon');
    var inputArea = document.getElementById('kcDialogInputArea');
    var btnConfirm = document.getElementById('kcDialogBtnConfirm');
    var btnCancel = document.getElementById('kcDialogBtnCancel');
    var backdrop = document.getElementById('kcDialogBackdrop');

    var type = opts.type || 'info';
    titleEl.innerText = opts.title || (type === 'success' ? 'ជោគជ័យ' : (type === 'danger' ? 'កំហុស' : (type === 'warning' ? 'ដំណឹងព្រមាន' : 'ដំណឹង')));
    msgEl.innerText = opts.message || '';
    inputArea.classList.add('hidden');
    btnCancel.classList.add('hidden');

    btnConfirm.className = "w-full py-2.5 font-black rounded-xl text-xs shadow-md active:scale-95 transition text-white ";
    if (type === 'success') {
      iconBox.className = "w-14 h-14 mx-auto rounded-2xl flex items-center justify-center text-2xl shadow-inner bg-emerald-100 text-emerald-600";
      iconEl.className = "fas fa-circle-check";
      btnConfirm.className += "bg-emerald-600 hover:bg-emerald-700";
    } else if (type === 'danger') {
      iconBox.className = "w-14 h-14 mx-auto rounded-2xl flex items-center justify-center text-2xl shadow-inner bg-red-100 text-red-600";
      iconEl.className = "fas fa-circle-xmark";
      btnConfirm.className += "bg-red-600 hover:bg-red-700";
    } else if (type === 'warning') {
      iconBox.className = "w-14 h-14 mx-auto rounded-2xl flex items-center justify-center text-2xl shadow-inner bg-amber-100 text-amber-600";
      iconEl.className = "fas fa-triangle-exclamation animate-bounce";
      btnConfirm.className += "bg-amber-600 hover:bg-amber-700";
    } else {
      iconBox.className = "w-14 h-14 mx-auto rounded-2xl flex items-center justify-center text-2xl shadow-inner bg-blue-100 text-blue-600";
      iconEl.className = "fas fa-circle-info";
      btnConfirm.className += "bg-blue-600 hover:bg-blue-700";
    }
    btnConfirm.innerText = opts.confirmText || "យល់ព្រម (បិទ)";

    modal.classList.remove('hidden');

    function cleanUp() {
      modal.classList.add('hidden');
      btnCancel.classList.remove('hidden');
      btnConfirm.onclick = null;
      backdrop.onclick = null;
      resolve(true);
    }

    btnConfirm.onclick = cleanUp;
    backdrop.onclick = cleanUp;
  });
}

// ❓ ២. ផ្ទាំងសួរបញ្ជាក់ kcConfirm (ជំនួស confirm() ចាស់)
function kcConfirm(opts) {
  return new Promise(function(resolve) {
    if (typeof opts === 'string') opts = { message: opts };
    opts = opts || {};
    ensureKcDialogMarkup();

    var modal = document.getElementById('kcDialogModal');
    var titleEl = document.getElementById('kcDialogTitle');
    var msgEl = document.getElementById('kcDialogMessage');
    var iconBox = document.getElementById('kcDialogIconBox');
    var iconEl = document.getElementById('kcDialogIcon');
    var inputArea = document.getElementById('kcDialogInputArea');
    var btnConfirm = document.getElementById('kcDialogBtnConfirm');
    var btnCancel = document.getElementById('kcDialogBtnCancel');
    var backdrop = document.getElementById('kcDialogBackdrop');

    var isDanger = (opts.type === 'danger');
    titleEl.innerText = opts.title || (isDanger ? "បញ្ជាក់ការលុប" : "បញ្ជាក់ប្រតិបត្តិការ");
    msgEl.innerText = opts.message || "តើអ្នកប្រាកដដែរឬទេ?";
    inputArea.classList.add('hidden');
    btnCancel.classList.remove('hidden');

    btnCancel.innerText = opts.cancelText || "បោះបង់";
    btnConfirm.className = "flex-1 py-2.5 font-black rounded-xl text-xs shadow-md active:scale-95 transition text-white ";

    if (isDanger) {
      iconBox.className = "w-14 h-14 mx-auto rounded-2xl flex items-center justify-center text-2xl shadow-inner bg-red-100 text-red-600";
      iconEl.className = "fas fa-trash-can animate-pulse";
      btnConfirm.className += "bg-red-600 hover:bg-red-700";
      btnConfirm.innerText = opts.confirmText || "យល់ព្រមលុប";
    } else {
      iconBox.className = "w-14 h-14 mx-auto rounded-2xl flex items-center justify-center text-2xl shadow-inner bg-emerald-100 text-emerald-700";
      iconEl.className = "fas fa-circle-question";
      btnConfirm.className += "bg-emerald-600 hover:bg-emerald-700";
      btnConfirm.innerText = opts.confirmText || "យល់ព្រម";
    }

    modal.classList.remove('hidden');

    function cleanUp(result) {
      modal.classList.add('hidden');
      btnConfirm.onclick = null;
      btnCancel.onclick = null;
      backdrop.onclick = null;
      resolve(result);
    }

    btnConfirm.onclick = function() { cleanUp(true); };
    btnCancel.onclick = function() { cleanUp(false); };
    backdrop.onclick = function() { cleanUp(false); };
  });
}

// ⌨️ ៣. ផ្ទាំងបញ្ចូលទិន្នន័យ kcPrompt (ជំនួស prompt() ចាស់)
function kcPrompt(opts) {
  return new Promise(function(resolve) {
    if (typeof opts === 'string') opts = { message: opts };
    opts = opts || {};
    ensureKcDialogMarkup();

    var modal = document.getElementById('kcDialogModal');
    var titleEl = document.getElementById('kcDialogTitle');
    var msgEl = document.getElementById('kcDialogMessage');
    var iconBox = document.getElementById('kcDialogIconBox');
    var iconEl = document.getElementById('kcDialogIcon');
    var inputArea = document.getElementById('kcDialogInputArea');
    var inputEl = document.getElementById('kcDialogInput');
    var btnConfirm = document.getElementById('kcDialogBtnConfirm');
    var btnCancel = document.getElementById('kcDialogBtnCancel');
    var backdrop = document.getElementById('kcDialogBackdrop');

    titleEl.innerText = opts.title || "បញ្ចូលព័ត៌មាន";
    msgEl.innerText = opts.message || "";
    iconBox.className = "w-14 h-14 mx-auto rounded-2xl flex items-center justify-center text-2xl shadow-inner bg-blue-100 text-blue-700";
    iconEl.className = "fas fa-keyboard";

    btnCancel.classList.remove('hidden');
    btnCancel.innerText = opts.cancelText || "បោះបង់";
    btnConfirm.className = "flex-1 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-black rounded-xl text-xs shadow-md active:scale-95 transition";
    btnConfirm.innerText = opts.confirmText || "យល់ព្រម";

    inputArea.classList.remove('hidden');
    inputEl.value = (opts.defaultValue !== undefined) ? opts.defaultValue : "";
    if (opts.inputType) inputEl.type = opts.inputType;

    modal.classList.remove('hidden');
    setTimeout(function() { inputEl.focus(); inputEl.select(); }, 150);

    function cleanUp(val) {
      modal.classList.add('hidden');
      inputArea.classList.add('hidden');
      btnConfirm.onclick = null;
      btnCancel.onclick = null;
      backdrop.onclick = null;
      resolve(val);
    }

    btnConfirm.onclick = function() { cleanUp(inputEl.value.trim()); };
    btnCancel.onclick = function() { cleanUp(null); };
    backdrop.onclick = function() { cleanUp(null); };
    inputEl.onkeyup = function(e) { if (e.key === 'Enter') cleanUp(inputEl.value.trim()); };
  });
}

// ==========================================
// 👓 ប្រព័ន្ធកំណត់ទំហំអក្សរប្រព័ន្ធ (FONT SIZE SCALING ENGINE)
// ==========================================
function setAppFontSize(scalePercent) {
  scalePercent = parseInt(scalePercent) || 100;
  localStorage.setItem('kc_font_scale', scalePercent);
  
  // កែប្រែទំហំអក្សរគោល ធ្វើឱ្យគ្រប់ផ្ទាំងទាំងអស់រីកធំតាមសមមាត្រ ១០០%
  document.documentElement.style.fontSize = (scalePercent * 0.16) + 'px';
}

function initAppFontSize() {
  var savedScale = localStorage.getItem('kc_font_scale') || 100;
  setAppFontSize(savedScale);
}

// ដំណើរការកំណត់ទំហំអក្សរភ្លាមៗពេលបើកទំព័រ
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initAppFontSize, { once: true });
} else {
  initAppFontSize();
}
