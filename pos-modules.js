/** ==========================================================================
 *  KC WATER POS SYSTEM - COMPLETE MODULES ENGINE (pos-modules.js)
 *  (Stock, Bottle Loans, Expenses, Customers & Prices, Settings,
 *   Full Customer Portal, History, Bottles & Statement Modal)
 *  ========================================================================== */

var editingProductId = null;
var custPortalDataCache = null;
var currentCustPayMode = "ABA";
var currentPromoRules = [];
var currentTelegramAlertStatus = "ON";

// ==========================================================================
// 📦 ១. គ្រប់គ្រងស្តុក & បង្កើតទំនិញ (ពេញអេក្រង់ PC + ២ ជួរលើ Desktop + សមមាត្រលើទូរស័ព្ទ)
// ==========================================================================
function switchStockModuleTab(tab) {
  var tabs = ['LIST', 'FORM', 'RESTOCK'];
  tabs.forEach(function(t) {
    var btn = document.getElementById('stkTabBtn_' + t);
    var panel = document.getElementById('stkTabPanel_' + t);
    if (!btn || !panel) return;
    if (t === tab) {
      panel.classList.remove('hidden');
      btn.className = (t === 'RESTOCK')
        ? "py-2 px-1.5 rounded-xl transition flex items-center justify-center gap-1 bg-blue-600 text-white shadow font-black"
        : ((t === 'FORM')
          ? "py-2 px-1.5 rounded-xl transition flex items-center justify-center gap-1 bg-green-700 text-white shadow font-black"
          : "py-2 px-1.5 rounded-xl transition flex items-center justify-center gap-1 bg-emerald-700 text-white shadow font-black");
    } else {
      panel.classList.add('hidden');
      btn.className = "py-2 px-1.5 rounded-xl transition flex items-center justify-center gap-1 bg-slate-100 text-slate-600 hover:bg-slate-200 font-bold";
    }
  });
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function renderStockModule() {
  var area = document.getElementById('contentArea');
  if (!area) return;
  var aid = "P-" + Math.floor(Math.random() * 9000 + 1000);
  editingProductId = null;

  area.innerHTML = '<div class="w-full max-w-[1600px] mx-auto space-y-3 px-1 sm:px-2">' +

    // 🧭 របារប្តូរ ៣ ផ្ទាំង (មិនធ្លាក់ចុះវែងទៀតទេ)
    '<div class="grid grid-cols-3 bg-white p-1 rounded-2xl border shadow-xs gap-1 text-[10.5px] sm:text-xs">' +
      '<button type="button" id="stkTabBtn_LIST" onclick="switchStockModuleTab(\'LIST\')" class="py-2 px-1.5 rounded-xl transition flex items-center justify-center gap-1 bg-emerald-700 text-white shadow font-black">' +
        '<i class="fas fa-boxes-stacked shrink-0"></i> <span class="truncate">បញ្ជីទំនិញ</span>' +
      '</button>' +
      '<button type="button" id="stkTabBtn_FORM" onclick="switchStockModuleTab(\'FORM\')" class="py-2 px-1.5 rounded-xl transition flex items-center justify-center gap-1 bg-slate-100 text-slate-600 hover:bg-slate-200 font-bold">' +
        '<i class="fas fa-plus-circle shrink-0"></i> <span class="truncate">បង្កើត/កែទំនិញ</span>' +
      '</button>' +
      '<button type="button" id="stkTabBtn_RESTOCK" onclick="switchStockModuleTab(\'RESTOCK\')" class="py-2 px-1.5 rounded-xl transition flex items-center justify-center gap-1 bg-slate-100 text-slate-600 hover:bg-slate-200 font-bold">' +
        '<i class="fas fa-box-open shrink-0"></i> <span class="truncate">បញ្ចូលស្តុក</span>' +
      '</button>' +
    '</div>' +

    // 📋 ផ្ទាំងទី ១ (បើកមុនគេ)៖ បញ្ជីទំនិញ Web & POS
    '<div id="stkTabPanel_LIST" class="space-y-2.5">' +
      '<div class="flex flex-wrap justify-between items-center gap-2 px-0.5">' +
        '<div class="flex items-center gap-1 bg-gray-100 p-1 rounded-xl text-[11px] sm:text-xs">' +
          '<button type="button" onclick="switchStockSortView(\'WEB\')" id="btnSortViewWEB" class="px-2.5 py-1.5 rounded-lg transition bg-white text-emerald-800 shadow-xs font-black whitespace-nowrap">🌐 លំដាប់ Web</button>' +
          '<button type="button" onclick="switchStockSortView(\'POS\')" id="btnSortViewPOS" class="px-2.5 py-1.5 rounded-lg transition text-gray-500 hover:text-gray-800 font-bold whitespace-nowrap">🚚 លំដាប់ POS</button>' +
        '</div>' +
        '<button type="button" onclick="autoFixAllSortDuplicates()" class="px-2.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-[11px] sm:text-xs font-black shadow-xs active:scale-95 transition flex items-center gap-1 whitespace-nowrap">' +
          '<i class="fas fa-wand-magic-sparkles text-yellow-300"></i> ⚡ រៀបលេខរៀង' +
        '</button>' +
      '</div>' +

      '<div id="stockModuleMobileList" class="md:hidden space-y-2"></div>' +

      '<div class="hidden md:block card p-0 overflow-x-auto max-h-[600px] overflow-y-auto shadow-xl rounded-2xl border border-gray-200 bg-white">' +
        '<table class="w-full text-left text-xs border-collapse">' +
          '<thead class="sticky top-0 bg-gray-100 text-gray-700 font-bold border-b z-10 shadow-xs">' +
            '<tr>' +
              '<th class="p-2.5 text-center w-16 whitespace-nowrap">🔢 លេខរៀង</th>' +
              '<th class="p-2.5 text-center w-12 whitespace-nowrap">រូប</th>' +
              '<th class="p-2.5 whitespace-nowrap">ឈ្មោះទំនិញ</th>' +
              '<th class="p-2.5 text-center whitespace-nowrap">ប៉ុស្តិ៍</th>' +
              '<th class="p-2.5 text-center whitespace-nowrap">ទិញចូល</th>' +
              '<th class="p-2.5 text-center whitespace-nowrap">លក់ចេញ</th>' +
              '<th class="p-2.5 text-center whitespace-nowrap">ចំណេញ</th>' +
              '<th class="p-2.5 text-center whitespace-nowrap">ស្តុក</th>' +
              '<th class="p-2.5 text-center w-20 whitespace-nowrap">សកម្មភាព</th>' +
            '</tr>' +
          '</thead>' +
          '<tbody id="stockModuleTableBody"></tbody>' +
        '</table>' +
      '</div>' +
    '</div>' +

    // ➕ ផ្ទាំងទី ២៖ បង្កើត & កែប្រែទំនិញ (KC MART Products)
    '<div id="stkTabPanel_FORM" class="hidden max-w-3xl mx-auto">' +
      '<div class="card border-t-4 border-green-700 shadow-xl p-4 sm:p-5 mb-0 bg-white">' +
        '<div class="flex justify-between items-center mb-3 border-b pb-2">' +
          '<h2 id="prodFormTitle" class="font-extrabold text-green-900 text-xs sm:text-base flex items-center gap-1.5">' +
            '<i class="fas fa-boxes-stacked text-green-600"></i>គ្រប់គ្រងទំនិញ (KC MART Products)' +
          '</h2>' +
          '<button type="button" id="btnCancelEditProd" onclick="cancelEditProduct()" class="text-xs font-bold text-gray-500 hover:text-red-600 hidden">' +
            '<i class="fas fa-times mr-1"></i>បោះបង់ការកែ' +
          '</button>' +
        '</div>' +
        '<div class="grid gap-2.5">' +
          '<div class="grid grid-cols-2 gap-2">' +
            '<input type="text" id="pI" value="' + aid + '" readonly class="bg-gray-100 font-bold text-blue-600 text-xs border p-2 rounded-xl">' +
            '<input type="text" id="pN" placeholder="*ឈ្មោះទំនិញ (ឧ៖ ក្រដាស, អង្ករ...)" class="font-bold border p-2 rounded-xl text-xs outline-none focus:border-green-600">' +
          '</div>' +

          '<div class="grid grid-cols-2 gap-2">' +
            '<select id="pTy" onchange="tCF()" class="border p-2 rounded-xl font-bold text-xs bg-white">' +
              '<option value="ផលិតឯង">ផលិតខ្លួនឯង (ទឹកធុង)</option>' +
              '<option value="ទិញគេ" selected>ទិញគេលក់បន្ត</option>' +
            '</select>' +
            '<select id="pCu" onchange="updateProductCostPreviewLive()" class="border-2 border-blue-300 p-2 rounded-xl font-black text-xs bg-blue-50/50 text-blue-950">' +
              '<option value="KHR">KHR (៛) - លុយខ្មែរ</option>' +
              '<option value="THB">THB (฿) - លុយថៃ</option>' +
              '<option value="USD">USD ($) - ដុល្លារ</option>' +
            '</select>' +
          '</div>' +

          '<div id="cSec" style="display:block" class="space-y-2">' +
            '<div class="grid grid-cols-2 gap-2">' +
              '<div>' +
                '<div class="flex justify-between items-center mb-0.5">' +
                  '<label class="text-[9.5px] font-bold text-gray-500 uppercase">ថ្លៃដើមទិញចូល</label>' +
                  '<span id="pCoPreviewHint" class="text-[9.5px] font-black text-emerald-700"></span>' +
                '</div>' +
                '<input type="number" id="pCo" oninput="updateProductCostPreviewLive()" placeholder="ថ្លៃដើម (ឧ៖ 4000)" class="border p-2 rounded-xl font-bold w-full text-xs outline-none focus:border-green-600">' +
              '</div>' +
              '<div>' +
                '<div class="flex justify-between items-center mb-0.5">' +
                  '<label class="text-[9.5px] font-black text-blue-900 uppercase">📦 ស្តុកដំបូង *</label>' +
                  '<span class="text-[9px] text-slate-400 font-bold">*លើ Web</span>' +
                '</div>' +
                '<input type="number" id="pInitialStock" placeholder="ឧ៖ 50" value="50" class="border-2 border-blue-300 focus:border-blue-600 p-2 rounded-xl font-black text-blue-900 w-full text-xs outline-none bg-blue-50/30">' +
              '</div>' +
            '</div>' +

            '<div class="p-2 bg-rose-50/70 rounded-xl border border-rose-200 space-y-1">' +
              '<div class="flex justify-between items-center">' +
                '<label class="text-[9.5px] font-black text-rose-950 uppercase flex items-center gap-1">' +
                  '<i class="fas fa-shop-lock text-rose-600"></i> ដេប៉ូផ្គត់ផ្គង់ *' +
                '</label>' +
                '<span id="pDepotTermsBadge"></span>' +
              '</div>' +
              '<select id="pSupplierDepot" onchange="onProductDepotChange()" class="border-2 border-rose-300 focus:border-rose-600 p-1.5 rounded-xl font-black w-full text-xs bg-white text-rose-950 outline-none"></select>' +
            '</div>' +
          '</div>' +

          '<div class="grid grid-cols-1 sm:grid-cols-3 gap-2">' +
            '<div>' +
              '<label class="text-[9.5px] font-bold text-gray-500 uppercase block mb-0.5">ប៉ុស្តិ៍លក់ *</label>' +
              '<select id="pChannel" onchange="toggleChannelPrices()" class="border-2 border-emerald-400 p-2 rounded-xl font-bold w-full text-xs bg-white">' +
                '<option value="ALL">🔄 ទាំងពីរ (POS + Web)</option>' +
                '<option value="POS">🚚 លក់តែលើ POS</option>' +
                '<option value="ONLINE">🌐 លក់តែលើ Web</option>' +
              '</select>' +
            '</div>' +

            '<div>' +
              '<label class="text-[9.5px] font-black text-blue-900 uppercase block mb-0.5">📂 ប្រភេទ *</label>' +
              '<select id="pCategory" class="border-2 border-blue-400 p-2 rounded-xl font-black w-full text-xs bg-blue-50/50 text-blue-950 outline-none">' +
                '<option value="GROCERY">🍚 ស្បៀង & គ្រឿងទេស</option>' +
                '<option value="HOUSEHOLD">🧻 របស់ប្រើប្រាស់</option>' +
                '<option value="BARREL">💧 ទឹកធុង ២០L</option>' +
                '<option value="PACK">📦 ទឹកយួរ / ដប</option>' +
                '<option value="EQUIP">🛢️ បរិក្ខារ & ជើងទម្រ</option>' +
              '</select>' +
            '</div>' +

            '<div>' +
              '<label class="text-[9.5px] font-bold text-gray-500 uppercase block mb-0.5">🏷️ ផ្លាក Web</label>' +
              '<select id="pBadge" class="border p-2 rounded-xl font-bold w-full text-xs bg-white">' +
                '<option value="គុណភាពខ្ពស់">🏆 គុណភាពខ្ពស់</option>' +
                '<option value="ពេញនិយម">⭐ ពេញនិយម</option>' +
                '<option value="លក់ដាច់">🔥 លក់ដាច់</option>' +
                '<option value="ទំនិញថ្មី">✨ ទំនិញថ្មី</option>' +
                '<option value="NONE">❌ គ្មានផ្លាក</option>' +
              '</select>' +
            '</div>' +
          '</div>' +

          '<div id="priceInputsContainer" class="grid grid-cols-1 sm:grid-cols-2 gap-2 bg-emerald-50/60 p-2.5 rounded-2xl border border-emerald-200">' +
            '<div id="secPosPrice">' +
              '<div class="flex justify-between items-center mb-0.5">' +
                '<label class="text-[9.5px] font-extrabold text-amber-900 uppercase">🚚 តម្លៃដេប៉ូ (POS) *</label>' +
                '<span id="pPrPreviewHint" class="text-[9.5px] font-black text-amber-700"></span>' +
              '</div>' +
              '<input type="number" id="pPr" oninput="updateProductCostPreviewLive()" placeholder="ឧ៖ 600" class="font-black text-amber-900 bg-white border border-amber-300 rounded-xl p-2 w-full outline-none text-xs sm:text-sm">' +
            '</div>' +
            '<div id="secOnlinePrice">' +
              '<div class="flex justify-between items-center mb-0.5">' +
                '<label class="text-[9.5px] font-extrabold text-emerald-900 uppercase">🌐 តម្លៃលក់ Web *</label>' +
                '<span id="pOnlinePrPreviewHint" class="text-[9.5px] font-black text-emerald-700"></span>' +
              '</div>' +
              '<input type="number" id="pOnlinePr" oninput="updateProductCostPreviewLive()" placeholder="ឧ៖ 1500" class="font-black text-emerald-800 bg-white border border-emerald-300 rounded-xl p-2 w-full outline-none text-xs sm:text-sm">' +
              '<div class="mt-1.5 pt-1.5 border-t border-emerald-200/70">' +
                '<div class="flex justify-between items-center mb-0.5">' +
                  '<label class="text-[9.5px] font-extrabold text-rose-700 uppercase">🏷️ បញ្ចុះតម្លៃ Web (៛)</label>' +
                  '<span id="pOnlineDiscPreviewHint" class="text-[9.5px] font-black text-rose-700"></span>' +
                '</div>' +
                '<input type="number" id="pOnlineDiscount" oninput="updateProductCostPreviewLive()" placeholder="ឧ៖ 2000 (ទុកទទេបើមិនបញ្ចុះ)" class="font-black text-rose-700 bg-white border border-rose-300 focus:border-rose-500 rounded-xl p-2 w-full outline-none text-xs">' +
              '</div>' +
            '</div>' +

          '<div>' +
            '<label class="text-[9.5px] font-bold text-emerald-900 uppercase block mb-0.5"><i class="fas fa-file-lines text-emerald-600 mr-1"></i> ការរៀបរាប់ទំនិញ (Web)</label>' +
            '<textarea id="pDesc" rows="2" placeholder="រៀបរាប់ខ្លីៗសម្រាប់បង្ហាញលើ Web..." class="border-2 border-emerald-200 focus:border-emerald-600 p-2 rounded-xl font-bold w-full text-xs outline-none bg-white"></textarea>' +
          '</div>' +

          '<div class="grid grid-cols-3 gap-2">' +
            '<div>' +
              '<label class="text-[9.5px] font-black text-blue-900 uppercase block mb-0.5">🔢 លេខ POS</label>' +
              '<input type="number" id="pSortPos" placeholder="1" value="1" class="border-2 border-blue-300 focus:border-blue-600 p-1.5 rounded-xl font-black w-full text-xs text-center text-blue-900 bg-blue-50/50 outline-none">' +
            '</div>' +
            '<div>' +
              '<label class="text-[9.5px] font-black text-emerald-900 uppercase block mb-0.5">🌐 លេខ Web</label>' +
              '<input type="number" id="pSortOnline" placeholder="1" value="1" class="border-2 border-emerald-300 focus:border-emerald-600 p-1.5 rounded-xl font-black w-full text-xs text-center text-emerald-900 bg-emerald-50/50 outline-none">' +
            '</div>' +
            '<div>' +
              '<label class="text-[9.5px] font-bold text-gray-500 uppercase block mb-0.5">ស្តុកទាប</label>' +
              '<input type="number" id="pMin" placeholder="5" value="5" class="border p-1.5 rounded-xl font-bold w-full text-xs text-center outline-none">' +
            '</div>' +
          '</div>' +

          '<div class="p-2.5 bg-gray-50 border-2 border-dashed border-green-300 rounded-2xl flex items-center justify-between gap-2">' +
            '<div class="flex items-center gap-2">' +
              '<div class="w-12 h-12 rounded-xl bg-white border flex items-center justify-center overflow-hidden shadow-inner shrink-0">' +
                '<img id="pImgPreview" src="https://cdn-icons-png.flaticon.com/512/3100/3100566.png" class="max-w-full max-h-full object-contain">' +
              '</div>' +
              '<div>' +
                '<span class="text-[10px] font-bold text-gray-600 block">រូបភាពទំនិញ</span>' +
                '<p id="pImgNote" class="text-[9px] text-gray-400">ថតរូប ឬរើសពីទូរស័ព្ទ</p>' +
              '</div>' +
            '</div>' +
            '<label class="cursor-pointer px-3 py-1.5 bg-green-700 hover:bg-green-800 text-white font-bold rounded-xl text-xs shadow-md inline-flex items-center gap-1 active:scale-95 transition whitespace-nowrap">' +
              '<i class="fas fa-camera"></i> 📷 រើសរូប' +
              '<input type="file" id="pImgFileInput" accept="image/*" onchange="previewProductImageFile(this)" class="hidden">' +
            '</label>' +
            '<input type="hidden" id="pImgBase64" value="">' +
          '</div>' +

          '<button onclick="saveProductToSupabase()" id="btnSaveProdAction" class="btn-green py-2.5 text-xs sm:text-sm font-bold shadow-md">' +
            'រក្សាទុកទំនិញ (Save Product)' +
          '</button>' +
        '</div>' +
      '</div>' +
    '</div>' +

    // 📥 ផ្ទាំងទី ៣៖ បញ្ចូលស្តុកថ្មី (Restock In)
    '<div id="stkTabPanel_RESTOCK" class="hidden max-w-xl mx-auto">' +
      '<div class="card border-t-4 border-blue-500 shadow-xl p-4 sm:p-5 mb-0 bg-white">' +
        '<h3 class="font-bold text-blue-900 mb-2.5 text-xs sm:text-sm flex items-center gap-1.5">' +
          '<i class="fas fa-plus-square text-blue-600"></i>បញ្ចូលស្តុកថ្មី (Restock In)' +
        '</h3>' +
        '<div class="space-y-2.5">' +
          '<div>' +
            '<label class="text-[9.5px] font-bold text-gray-500 uppercase block mb-0.5">ជ្រើសរើសទំនិញទិញចូល (*)</label>' +
            '<select id="si_prod" onchange="onStockInProductSelected()" class="text-xs font-bold border p-2 rounded-xl w-full bg-white outline-none"><option value="">-- រើសទំនិញ --</option></select>' +
          '</div>' +
          '<div>' +
            '<label class="text-[9.5px] font-bold text-gray-500 uppercase block mb-0.5">ចំនួនទិញចូលបន្ថែម (*)</label>' +
            '<input type="number" id="si_qty" placeholder="ឧ៖ 50" class="border p-2 rounded-xl font-bold text-center w-full text-xs sm:text-sm outline-none">' +
          '</div>' +
          '<div>' +
            '<label class="text-[9.5px] font-bold text-gray-500 uppercase block mb-0.5">ថ្លៃដើមទិញចូលលើកនេះ</label>' +
            '<input type="number" id="si_cost" placeholder="ថ្លៃដើមថ្មី" class="border p-2 rounded-xl font-bold w-full text-xs bg-white outline-none">' +
            '<p id="si_cost_hint" class="text-[9.5px] text-blue-600 font-bold mt-0.5"></p>' +
          '</div>' +
          '<button onclick="saveStockInToSupabase()" id="btnSaveStockInAction" class="btn-green bg-blue-600 hover:bg-blue-700 mt-2 font-bold py-2.5 text-xs shadow-md">' +
            'យល់ព្រមបញ្ចូលស្តុក' +
          '</button>' +
        '</div>' +
      '</div>' +
    '</div>' +

  '</div>';

  tCF();
  toggleChannelPrices();
  initStockModuleDropdowns();

  loadCategoriesFromSupabase().then(function() {
    populateProductCategoryDropdown();
  });
  loadDepotsFromSupabase().then(function() {
    populateProductDepotDropdown();
  });

  if (!allProducts || allProducts.length === 0) {
    fetchInitialPOSData().then(function() {
      if (typeof syncOnlineSortsFromDatabase === 'function') {
        syncOnlineSortsFromDatabase().then(renderStockTableRows);
      } else {
        renderStockTableRows();
      }
      initStockModuleDropdowns();
    });
  } else {
    if (typeof syncOnlineSortsFromDatabase === 'function') {
      syncOnlineSortsFromDatabase().then(renderStockTableRows);
    } else {
      renderStockTableRows();
    }
  }
}

// 🪙 មុខងារជំនួយគណនាបំប្លែងលុយថៃ ฿ និងដុល្លារ $ ចេញជាលុយខ្មែរ ៛ ភ្លាមៗ (Live Preview)
function updateProductCostPreviewLive() {
  var cuEl = document.getElementById('pCu');
  var coEl = document.getElementById('pCo');
  var prEl = document.getElementById('pPr');
  var opEl = document.getElementById('pOnlinePr');
  var discEl = document.getElementById('pOnlineDiscount');
  var tyEl = document.getElementById('pTy');

  var coHint = document.getElementById('pCoPreviewHint');
  var prHint = document.getElementById('pPrPreviewHint');
  var opHint = document.getElementById('pOnlinePrPreviewHint');
  var discHint = document.getElementById('pOnlineDiscPreviewHint');

  if (!cuEl) return;
  var curr = cuEl.value.toUpperCase();
  var rateUSD = (typeof exchangeRateUSD !== 'undefined') ? exchangeRateUSD : 4100;
  var rateTHB = (typeof exchangeRateTHB !== 'undefined') ? exchangeRateTHB : 115;
  var mult = (curr === 'USD') ? rateUSD : ((curr === 'THB') ? rateTHB : 1);

  function formatKhrHint(val) {
    var num = parseFloat(val || 0);
    if (num <= 0) return '';
    if (curr === 'USD' || curr === 'THB') {
      return '≈ ៛ ' + Math.round(num * mult).toLocaleString();
    }
    return '';
  }

  if (coHint && coEl) coHint.innerText = formatKhrHint(coEl.value);
  if (prHint && prEl) prHint.innerText = formatKhrHint(prEl.value);
  if (opHint && opEl) opHint.innerText = formatKhrHint(opEl.value);

  if (discHint && discEl && opEl) {
    var rawOp = parseFloat(opEl.value || 0);
    var onlineKhr = rawOp > 0 ? (Math.ceil(Math.round(rawOp * mult) / 100) * 100) : 0;
    var discKhr = Math.max(0, Math.round(parseFloat(discEl.value || 0)));

    if (discKhr > 0 && onlineKhr > 0) {
      var finalWebKhr = Math.max(0, Math.ceil((onlineKhr - discKhr) / 100) * 100);
      var rawCo = parseFloat(coEl ? coEl.value || 0 : 0);
      var costKhr = rawCo > 0 ? Math.round(rawCo * mult) : 0;
      var isSelfMade = (tyEl && tyEl.value === 'ផលិតឯង');

      if (!isSelfMade && costKhr > 0) {
        var profit = finalWebKhr - costKhr;
        if (profit < 0) {
          discHint.className = 'text-[9.5px] font-black text-red-600';
          discHint.innerText = '⚠️ ថ្មី: ៛ ' + finalWebKhr.toLocaleString() + ' (ខាត -៛ ' + Math.abs(profit).toLocaleString() + '!)';
        } else {
          discHint.className = 'text-[9.5px] font-black text-emerald-700';
          discHint.innerText = '✅ ថ្មី: ៛ ' + finalWebKhr.toLocaleString() + ' (+៛ ' + profit.toLocaleString() + ')';
        }
      } else {
        discHint.className = 'text-[9.5px] font-black text-rose-700';
        discHint.innerText = '✅ ថ្មី: ៛ ' + finalWebKhr.toLocaleString();
      }
    } else {
      discHint.innerText = '';
    }
  }
}

function tCF() {
  var pTy = document.getElementById('pTy');
  var c = document.getElementById('cSec');
  if (pTy && c) c.style.display = (pTy.value === 'ផលិតឯង' ? 'none' : 'block');
}

function toggleChannelPrices() {
  var ch = document.getElementById('pChannel') ? document.getElementById('pChannel').value : 'ALL';
  var posSec = document.getElementById('secPosPrice');
  var onlineSec = document.getElementById('secOnlinePrice');
  var cont = document.getElementById('priceInputsContainer');

  if (ch === 'POS') {
    if (posSec) posSec.style.display = 'block';
    if (onlineSec) onlineSec.style.display = 'none';
    if (cont) cont.className = 'grid grid-cols-1 gap-2.5 bg-amber-50/60 p-3 rounded-2xl border border-amber-200';
  } else if (ch === 'ONLINE') {
    if (posSec) posSec.style.display = 'none';
    if (onlineSec) onlineSec.style.display = 'block';
    if (cont) cont.className = 'grid grid-cols-1 gap-2.5 bg-sky-50/60 p-3 rounded-2xl border border-sky-200';
  } else {
    if (posSec) posSec.style.display = 'block';
    if (onlineSec) onlineSec.style.display = 'block';
    if (cont) cont.className = 'grid grid-cols-1 sm:grid-cols-2 gap-2.5 bg-emerald-50/60 p-3 rounded-2xl border border-emerald-200';
  }
}

// ==========================================================================
// 📂 មុខងារបង្កើតជម្រើស Category ក្នុង Dropdown នៃផ្ទាំងស្តុក (Dynamic Categories)
// ==========================================================================
function populateProductCategoryDropdown(selectedKey) {
  var sel = document.getElementById('pCategory');
  if (!sel) return;

  var currentVal = selectedKey || sel.value || 'GROCERY';
  var html = '';

  activeStoreCategories.forEach(function(cat) {
    var isSel = (cat.key === currentVal) ? 'selected' : '';
    html += '<option value="' + cat.key + '" ' + isSel + '>' + (cat.icon || '📦') + ' ' + cat.name + '</option>';
  });

  sel.innerHTML = html;
}

function initStockModuleDropdowns() {
  var siSel = document.getElementById('si_prod');
  if (!siSel) return;
  siSel.innerHTML = '<option value="">-- រើសទំនិញ --</option>';
  allProducts.forEach(function(p) {
    if (p.type === 'ទិញគេ') siSel.innerHTML += '<option value="' + p.id + '">' + p.name + '</option>';
  });
}

// 📦 មុខងារបង្ហាញថ្លៃដើមពេលរើសទំនិញបញ្ចូលស្តុក (គណនាបំប្លែងលុយថៃ ฿ និងដុល្លារ $ ចេញជាលុយខ្មែរ ៛ ភ្លាមៗ)
function onStockInProductSelected() {
  var id = document.getElementById('si_prod') ? document.getElementById('si_prod').value : '';
  var costInp = document.getElementById('si_cost');
  var hint = document.getElementById('si_cost_hint');
  if (!id || !costInp) return;

  var prod = allProducts.find(p => p.id === id);
  if (!prod) {
    if (hint) hint.innerHTML = '';
    return;
  }

  var rawCost = parseFloat(prod.cost || 0);
  costInp.value = rawCost > 0 ? rawCost : '';

  var curr = (prod.currency || 'KHR').toUpperCase();
  var rateUSD = (typeof exchangeRateUSD !== 'undefined') ? exchangeRateUSD : 4100;
  var rateTHB = (typeof exchangeRateTHB !== 'undefined') ? exchangeRateTHB : 115;

  // 🪙 មុខងារជំនួយបង្ហាញតម្លៃដើម និងលុយខ្មែរស្វ័យប្រវត្តិ
  function formatCostWithKhr(costVal) {
    if (costVal <= 0) return '-';
    if (curr === 'USD') {
      var khrUsd = Math.round(costVal * rateUSD);
      return '$ ' + costVal.toFixed(2) + ' <b class="text-emerald-700">(≈ ៛ ' + khrUsd.toLocaleString() + ')</b>';
    } else if (curr === 'THB') {
      var khrThb = Math.round(costVal * rateTHB);
      return '฿ ' + costVal.toLocaleString() + ' <b class="text-amber-800">(≈ ៛ ' + khrThb.toLocaleString() + ')</b>';
    } else {
      return '៛ ' + costVal.toLocaleString();
    }
  }

  // បង្ហាញដំណឹងថ្លៃដើមបច្ចុប្បន្ន
  if (hint) {
    hint.innerHTML = '*ថ្លៃដើមបច្ចុប្បន្ន៖ ' + formatCostWithKhr(rawCost) + ' <span class="text-slate-400 font-normal">[' + curr + ']</span>';
  }

  // 🔄 ភ្ជាប់ Event ពេល Admin វាយកែប្រែថ្លៃដើមថ្មី ឱ្យគណនាបំប្លែងជាលុយខ្មែរលើអេក្រង់ភ្លាមៗ!
  costInp.oninput = function() {
    var inputVal = parseFloat(this.value || 0);
    if (inputVal > 0) {
      if (hint) hint.innerHTML = '<span class="text-blue-800 font-black">👉 ថ្លៃដើមថ្មីលើកនេះ៖ ' + formatCostWithKhr(inputVal) + '</span>';
    } else {
      if (hint) hint.innerHTML = '*ថ្លៃដើមបច្ចុប្បន្ន៖ ' + formatCostWithKhr(rawCost) + ' <span class="text-slate-400 font-normal">[' + curr + ']</span>';
    }
  };
}

function previewProductImageFile(input) {
  if (input.files && input.files[0]) {
    var file = input.files[0];
    var reader = new FileReader();
    reader.onload = function(e) {
      var img = new Image();
      img.onload = function() {
        var canvas = document.createElement('canvas');
        var maxDim = 400;
        var w = img.width, h = img.height;
        if (w > h) {
          if (w > maxDim) { h = Math.round((h * maxDim) / w); w = maxDim; }
        } else {
          if (h > maxDim) { w = Math.round((w * maxDim) / h); h = maxDim; }
        }
        canvas.width = w; canvas.height = h;
        var ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, w, h);
        var base64 = canvas.toDataURL('image/jpeg', 0.8);
        document.getElementById('pImgPreview').src = base64;
        document.getElementById('pImgBase64').value = base64;
        document.getElementById('pImgNote').innerHTML = '<span class="text-green-600 font-bold">✔️ រូបភាពបានរួចរាល់</span>';
      };
      img.src = e.target.result;
    };
    reader.readAsDataURL(file);
  }
}

// ==========================================
// 📋 ប្រព័ន្ធគ្រប់គ្រងលេខរៀង POS & WEB (ស៊ីសង្វាក់គ្នា ១០០% គ្មានលេខស្ទួន)
// ==========================================
var currentStockViewTab = 'WEB'; // 'WEB' ឬ 'POS'

// 🔄 ប្តូរទិដ្ឋភាពមើលតាម POS ឬ Web
function switchStockSortView(tab) {
  currentStockViewTab = tab;
  var btnPos = document.getElementById('btnSortViewPOS');
  var btnWeb = document.getElementById('btnSortViewWEB');
  if (btnPos && btnWeb) {
    if (tab === 'POS') {
      btnPos.className = "px-3 py-1 rounded-lg transition bg-white text-blue-900 shadow-xs font-black";
      btnWeb.className = "px-3 py-1 rounded-lg transition text-gray-500 hover:text-gray-800 font-bold";
    } else {
      btnWeb.className = "px-3 py-1 rounded-lg transition bg-white text-emerald-800 shadow-xs font-black";
      btnPos.className = "px-3 py-1 rounded-lg transition text-gray-500 hover:text-gray-800 font-bold";
    }
  }
  renderStockTableRows();
}

// 📋 មុខងារបង្ហាញតារាងទំនិញ (ចាក់សោរមិនឱ្យធ្លាក់អក្សរ «ទាំងពីរ» និងរៀបរយលើអេក្រង់តូច ១០០%)
function renderStockTableRows() {
  var tbody = document.getElementById('stockModuleTableBody');
  var mobileListEl = document.getElementById('stockModuleMobileList');
  if (!tbody && !mobileListEl) return;

  if (tbody) {
    var tableEl = tbody.closest('table');
    if (tableEl) tableEl.style.minWidth = "760px";
  }

  var html = '';
  var mobileHtml = '';
  var rateUSD = (typeof exchangeRateUSD !== 'undefined') ? exchangeRateUSD : 4100;
  var rateTHB = (typeof exchangeRateTHB !== 'undefined') ? exchangeRateTHB : 115;
  var isWebTab = (currentStockViewTab === 'WEB');

  function formatProfitBadge(icon, profitVal) {
    var rounded = Math.round(profitVal);
    var isLoss = rounded < 0;
    var isZero = rounded === 0;
    var cls = isLoss ? 'text-red-600 font-black' : (isZero ? 'text-slate-500 font-bold' : 'text-emerald-700 font-black');
    var sign = rounded > 0 ? '+៛ ' : (rounded < 0 ? '-៛ ' : '៛ ');
    return '<div class="truncate ' + cls + '">' + icon + ' ' + sign + Math.abs(rounded).toLocaleString() + '</div>';
  }

  // 🔢 តម្រៀបទំនិញតាម Tab Web ឬ POS
  var sortedList = allProducts.slice().sort(function(a, b) {
    var chA = String(a.channel || 'ALL').toUpperCase();
    var chB = String(b.channel || 'ALL').toUpperCase();

    if (isWebTab) {
      var isWebA = (chA === 'ALL' || chA === 'ONLINE');
      var isWebB = (chB === 'ALL' || chB === 'ONLINE');
      if (isWebA && !isWebB) return -1;
      if (!isWebA && isWebB) return 1;
      var numA = (a.online_sort_order !== null && a.online_sort_order !== undefined) ? parseInt(a.online_sort_order) : parseInt(a.sort_order || 99);
      var numB = (b.online_sort_order !== null && b.online_sort_order !== undefined) ? parseInt(b.online_sort_order) : parseInt(b.sort_order || 99);
      return numA - numB;
    } else {
      var isPosA = (chA === 'ALL' || chA === 'POS');
      var isPosB = (chB === 'ALL' || chB === 'POS');
      if (isPosA && !isPosB) return -1;
      if (!isPosA && isPosB) return 1;
      var pNumA = parseInt(a.sort_order || 99);
      var pNumB = parseInt(b.sort_order || 99);
      return pNumA - pNumB;
    }
  });

  sortedList.forEach(function(p) {
    var imgUrl = p.img || "https://cdn-icons-png.flaticon.com/512/3100/3100566.png";
    var curr = (p.currency || 'KHR').toUpperCase();
    var rawWholesale = parseFloat(p.price || 0);
    var rawOnline = parseFloat(p.online_price || p.price || 0);
    var rawCost = parseFloat(p.cost || 0);

    var wholesaleKhr = rawWholesale;
    var onlineKhr = rawOnline;
    var costKhr = rawCost;

    var prWholesaleText = '';
    var prOnlineText = '';
    var costText = '';

    if (curr === 'USD') {
      wholesaleKhr = Math.round(rawWholesale * rateUSD);
      onlineKhr = Math.round(rawOnline * rateUSD);
      costKhr = Math.round(rawCost * rateUSD);
      prWholesaleText = '$' + rawWholesale.toFixed(2) + ' <small class="text-emerald-700 font-bold">(' + wholesaleKhr.toLocaleString() + '៛)</small>';
      prOnlineText = '$' + rawOnline.toFixed(2) + ' <small class="text-emerald-700 font-bold">(' + onlineKhr.toLocaleString() + '៛)</small>';
      costText = rawCost > 0 ? ('$' + rawCost.toFixed(2) + '<small class="text-slate-500 font-normal block">(' + costKhr.toLocaleString() + '៛)</small>') : '-';
    } else if (curr === 'THB') {
      wholesaleKhr = Math.round(rawWholesale * rateTHB);
      onlineKhr = Math.round(rawOnline * rateTHB);
      costKhr = Math.round(rawCost * rateTHB);
      prWholesaleText = '฿' + rawWholesale.toLocaleString() + ' <small class="text-amber-800 font-bold">(' + wholesaleKhr.toLocaleString() + '៛)</small>';
      prOnlineText = '฿' + rawOnline.toLocaleString() + ' <small class="text-amber-800 font-bold">(' + onlineKhr.toLocaleString() + '៛)</small>';
      costText = rawCost > 0 ? ('฿' + rawCost.toLocaleString() + '<small class="text-slate-500 font-normal block">(' + costKhr.toLocaleString() + '៛)</small>') : '-';
    } else {
      prWholesaleText = '៛ ' + wholesaleKhr.toLocaleString();
      prOnlineText = '៛ ' + onlineKhr.toLocaleString();
      costText = rawCost > 0 ? ('៛ ' + costKhr.toLocaleString()) : '-';
    }

    var onlineRoundedKhr = Math.ceil(onlineKhr / 100) * 100;
    var ch = String(p.channel || 'ALL').toUpperCase();
    var isForPos = (ch === 'ALL' || ch === 'POS');
    var isForWeb = (ch === 'ALL' || ch === 'ONLINE');
    var isSelfMade = (p.type === 'ផលិតឯង');

    var costCellHtml = '';
    if (isSelfMade) {
      costCellHtml = '<span class="px-1.5 py-0.5 rounded-full text-[9px] font-bold bg-blue-50 text-blue-700 border border-blue-200 inline-block">💧 ផលិត</span>';
    } else if (rawCost > 0) {
      costCellHtml = '<span class="font-black text-slate-800 break-words">' + costText + '</span>';
    } else {
      costCellHtml = '<span class="px-1.5 py-0.5 rounded-full text-[9px] font-black bg-red-100 text-red-700 border border-red-300 inline-block">⚠️ ខ្វះដើម</span>';
    }

    var sellLines = [];
    if (isForPos) sellLines.push('<div class="break-words font-bold text-slate-800">🚚 ' + prWholesaleText + '</div>');
    if (isForWeb) sellLines.push('<div class="break-words font-bold text-emerald-800">🌐 ' + prOnlineText + '</div>');
    var sellCellHtml = sellLines.join('');

    var profitCellHtml = '';
    if (isSelfMade) {
      profitCellHtml = '<span class="text-[9.5px] font-bold text-blue-700">💧 ផលិត</span>';
    } else if (rawCost <= 0) {
      profitCellHtml = '<span class="text-[9.5px] text-amber-700 font-bold italic">រង់ចាំដើម</span>';
    } else {
      var profitLines = [];
      if (isForPos) profitLines.push(formatProfitBadge('🚚', wholesaleKhr - costKhr));
      if (isForWeb) profitLines.push(formatProfitBadge('🌐', onlineRoundedKhr - costKhr));
      profitCellHtml = profitLines.join('');
    }

    var chBadge = (ch === 'ONLINE') ? '<span class="px-1.5 py-0.5 rounded-full text-[9px] font-black bg-sky-100 text-sky-800 border border-sky-300 whitespace-nowrap inline-flex items-center gap-0.5">🌐 Web</span>' :
                  (ch === 'POS') ? '<span class="px-1.5 py-0.5 rounded-full text-[9px] font-black bg-amber-100 text-amber-900 border border-amber-300 whitespace-nowrap inline-flex items-center gap-0.5">🚚 ដេប៉ូ</span>' :
                  '<span class="px-1.5 py-0.5 rounded-full text-[9px] font-black bg-emerald-100 text-emerald-800 border border-emerald-300 whitespace-nowrap inline-flex items-center gap-0.5">🔄 ទាំងពីរ</span>';

    var stockNum = parseFloat(p.stock || 0);
    var isLowStk = !isSelfMade && stockNum <= parseFloat(p.min_stock || 5);
    var stockDisplay = isSelfMade ? '<span class="text-blue-700 font-bold text-xs whitespace-nowrap">-</span>' : 
      ('<span class="font-black whitespace-nowrap ' + (isLowStk ? 'text-red-600' : 'text-blue-800') + '">' + p.stock + '</span>');

    var sortPosNum = (p.sort_order !== null && p.sort_order !== undefined && p.sort_order !== '') ? parseInt(p.sort_order) : 99;
    var sortWebNum = (p.online_sort_order !== null && p.online_sort_order !== undefined && p.online_sort_order !== '') ? parseInt(p.online_sort_order) : sortPosNum;

    var sortControlHtml = '';
    var mobileSortHtml = '';
    if (isWebTab) {
      if (isForWeb) {
        sortControlHtml = '<div class="flex items-center justify-center gap-1 whitespace-nowrap">' +
          '<button type="button" onclick="moveProductSort(\'' + p.id + '\', \'UP\')" class="w-6 h-6 rounded-md bg-emerald-50 hover:bg-emerald-200 text-emerald-800 border border-emerald-300 flex items-center justify-center text-[10px] active:scale-90 transition font-bold"><i class="fas fa-chevron-up"></i></button>' +
          '<input type="number" value="' + sortWebNum + '" onchange="quickUpdateSortWeb(\'' + p.id + '\', this.value)" class="w-9 text-center font-black text-emerald-900 border border-emerald-300 focus:border-emerald-600 rounded-lg py-0.5 text-xs outline-none bg-white">' +
          '<button type="button" onclick="moveProductSort(\'' + p.id + '\', \'DOWN\')" class="w-6 h-6 rounded-md bg-emerald-50 hover:bg-emerald-200 text-emerald-800 border border-emerald-300 flex items-center justify-center text-[10px] active:scale-90 transition font-bold"><i class="fas fa-chevron-down"></i></button>' +
        '</div><span class="text-[9px] text-slate-400 block mt-0.5 whitespace-nowrap">POS #' + sortPosNum + '</span>';
        mobileSortHtml = '<div class="flex items-center gap-0.5 shrink-0">' +
          '<button type="button" onclick="moveProductSort(\'' + p.id + '\', \'UP\')" class="w-6 h-6 rounded-md bg-emerald-50 text-emerald-800 border border-emerald-300 flex items-center justify-center text-[9px] active:scale-90"><i class="fas fa-chevron-up"></i></button>' +
          '<input type="number" value="' + sortWebNum + '" onchange="quickUpdateSortWeb(\'' + p.id + '\', this.value)" class="w-7 h-6 text-center font-black text-emerald-900 border border-emerald-300 rounded-md text-[11px] outline-none bg-white">' +
          '<button type="button" onclick="moveProductSort(\'' + p.id + '\', \'DOWN\')" class="w-6 h-6 rounded-md bg-emerald-50 text-emerald-800 border border-emerald-300 flex items-center justify-center text-[9px] active:scale-90"><i class="fas fa-chevron-down"></i></button>' +
        '</div>';
      } else {
        sortControlHtml = '<span class="text-[9px] text-slate-400 italic bg-slate-100 px-1.5 py-0.5 rounded whitespace-nowrap">គ្មាន Web</span>';
        mobileSortHtml = '<span class="text-[9px] text-slate-400 italic bg-slate-100 px-1.5 py-1 rounded-md whitespace-nowrap shrink-0">POS #' + sortPosNum + '</span>';
      }
    } else {
      if (isForPos) {
        sortControlHtml = '<div class="flex items-center justify-center gap-1 whitespace-nowrap">' +
          '<button type="button" onclick="moveProductSort(\'' + p.id + '\', \'UP\')" class="w-6 h-6 rounded-md bg-blue-50 hover:bg-blue-200 text-blue-800 border border-blue-300 flex items-center justify-center text-[10px] active:scale-90 transition font-bold"><i class="fas fa-chevron-up"></i></button>' +
          '<input type="number" value="' + sortPosNum + '" onchange="quickUpdateSortPos(\'' + p.id + '\', this.value)" class="w-9 text-center font-black text-blue-900 border border-blue-300 focus:border-blue-600 rounded-lg py-0.5 text-xs outline-none bg-white">' +
          '<button type="button" onclick="moveProductSort(\'' + p.id + '\', \'DOWN\')" class="w-6 h-6 rounded-md bg-blue-50 hover:bg-blue-200 text-blue-800 border border-blue-300 flex items-center justify-center text-[10px] active:scale-90 transition font-bold"><i class="fas fa-chevron-down"></i></button>' +
        '</div><span class="text-[9px] text-slate-400 block mt-0.5 whitespace-nowrap">Web #' + sortWebNum + '</span>';
        mobileSortHtml = '<div class="flex items-center gap-0.5 shrink-0">' +
          '<button type="button" onclick="moveProductSort(\'' + p.id + '\', \'UP\')" class="w-6 h-6 rounded-md bg-blue-50 text-blue-800 border border-blue-300 flex items-center justify-center text-[9px] active:scale-90"><i class="fas fa-chevron-up"></i></button>' +
          '<input type="number" value="' + sortPosNum + '" onchange="quickUpdateSortPos(\'' + p.id + '\', this.value)" class="w-7 h-6 text-center font-black text-blue-900 border border-blue-300 rounded-md text-[11px] outline-none bg-white">' +
          '<button type="button" onclick="moveProductSort(\'' + p.id + '\', \'DOWN\')" class="w-6 h-6 rounded-md bg-blue-50 text-blue-800 border border-blue-300 flex items-center justify-center text-[9px] active:scale-90"><i class="fas fa-chevron-down"></i></button>' +
        '</div>';
      } else {
        sortControlHtml = '<span class="text-[9px] text-slate-400 italic bg-slate-100 px-1.5 py-0.5 rounded whitespace-nowrap">គ្មាន POS</span>';
        mobileSortHtml = '<span class="text-[9px] text-slate-400 italic bg-slate-100 px-1.5 py-1 rounded-md whitespace-nowrap shrink-0">Web #' + sortWebNum + '</span>';
      }
    }

    // 🏬 ដេប៉ូផ្គត់ផ្គង់ (ពាក្យកាត់ខ្លី មិនធ្លាក់ជួរ)
    var depotBadge = '';
    if (isSelfMade) {
      depotBadge = '<span class="text-[9px] font-bold text-blue-700 bg-blue-50 px-1.5 py-0.2 rounded border border-blue-200 inline-flex items-center gap-0.5 whitespace-nowrap">💧 ឃ្លាំង KC</span>';
    } else {
      var dObj = (activePartnerDepots || []).find(d => d.id === p.depot_id);
      var dRawName = dObj ? dObj.name : 'ដេប៉ូដៃគូ';
      var dShortName = dRawName.replace(/រោងចក្រទឹក\s*KC\s*WATER\s*\(ឃ្លាំងផ្ទាល់\)/gi, 'រោងចក្រ KC').trim();
      var dTerm = (dObj && dObj.payTerms === 'CASH') ? '💵' : '📝';
      depotBadge = '<span class="text-[9px] font-bold text-rose-800 bg-rose-50 px-1.5 py-0.2 rounded border border-rose-200 inline-flex items-center gap-0.5 whitespace-nowrap truncate max-w-[95px]" title="' + dRawName + '">' + dTerm + ' ' + dShortName + '</span>';
    }

    // 💻 ជួរតារាងសម្រាប់កុំព្យូទ័រ / Tablet
    html += '<tr class="border-b hover:bg-gray-50">' +
      '<td class="p-2 text-center ' + (isWebTab ? 'bg-emerald-50/30' : 'bg-blue-50/30') + ' whitespace-nowrap">' + sortControlHtml + '</td>' +
      '<td class="p-2 text-center whitespace-nowrap"><img src="' + imgUrl + '" class="w-9 h-9 object-contain rounded border mx-auto"></td>' +
      '<td class="p-2 font-bold text-gray-800">' +
        '<div class="truncate max-w-[190px]" title="' + p.name + '">' + p.name + '</div>' +
        '<div class="flex items-center gap-1 mt-0.5"><span class="text-[9px] text-gray-400 font-normal whitespace-nowrap">' + p.type + ' | ' + curr + '</span>' + depotBadge + '</div>' +
      '</td>' +
      '<td class="p-2 text-center whitespace-nowrap">' + chBadge + '</td>' +
      '<td class="p-2 text-center text-[10.5px] leading-tight whitespace-nowrap">' + costCellHtml + '</td>' +
      '<td class="p-2 text-center text-[10.5px] leading-tight whitespace-nowrap space-y-0.5">' + sellCellHtml + '</td>' +
      '<td class="p-2 text-center text-[10.5px] leading-tight whitespace-nowrap space-y-0.5">' + profitCellHtml + '</td>' +
      '<td class="p-2 text-center whitespace-nowrap">' + stockDisplay + '</td>' +
      '<td class="p-2 text-center whitespace-nowrap"><div class="flex items-center justify-center gap-1.5">' +
        '<button onclick="prepareEditProduct(\'' + p.id + '\')" class="p-1 text-blue-600 hover:text-blue-800" title="កែប្រែ"><i class="fas fa-edit text-xs"></i></button>' +
        '<button onclick="delProductFromSupabase(\'' + p.id + '\')" class="p-1 text-red-500 hover:text-red-700" title="លុប"><i class="fas fa-trash-can text-xs"></i></button>' +
      '</div></td>' +
    '</tr>';

    // 📱 កាតខ្លីស្អាតសម្រាប់ទូរស័ព្ទ (មិនហៀរចេញក្រៅអេក្រង់ មិនធ្លាក់ជួរ)
    mobileHtml += '<div class="w-full min-w-0 overflow-hidden bg-white p-2 rounded-2xl border border-slate-200 shadow-xs space-y-1.5">' +
      '<div class="flex items-center gap-1.5 min-w-0">' +
        mobileSortHtml +
        '<img src="' + imgUrl + '" class="w-9 h-9 object-contain rounded-lg border border-slate-100 bg-slate-50 shrink-0 p-0.5">' +
        '<div class="min-w-0 flex-1">' +
          '<b class="text-[11.5px] font-black text-slate-900 truncate block">' + p.name + '</b>' +
          '<div class="flex items-center gap-1 flex-nowrap overflow-hidden mt-0.5">' +
            chBadge +
            (!isSelfMade ? '<span class="text-[9px] font-black px-1.5 py-0.2 rounded border whitespace-nowrap ' + (isLowStk ? 'bg-red-50 text-red-600 border-red-200' : 'bg-blue-50 text-blue-800 border-blue-200') + '">សល់ ' + p.stock + '</span>' : '') +
            depotBadge +
          '</div>' +
        '</div>' +
        '<div class="flex items-center gap-1 shrink-0">' +
          '<button type="button" onclick="prepareEditProduct(\'' + p.id + '\')" class="w-6 h-6 rounded-md bg-blue-50 text-blue-600 flex items-center justify-center active:scale-90"><i class="fas fa-edit text-[11px]"></i></button>' +
          '<button type="button" onclick="delProductFromSupabase(\'' + p.id + '\')" class="w-6 h-6 rounded-md bg-red-50 text-red-500 flex items-center justify-center active:scale-90"><i class="fas fa-trash-can text-[11px]"></i></button>' +
        '</div>' +
      '</div>' +
      '<div class="grid grid-cols-3 gap-1 text-center text-[10px] leading-tight min-w-0">' +
        '<div class="min-w-0 overflow-hidden bg-slate-50 rounded-xl p-1.5 border border-slate-100 flex flex-col justify-center">' +
          '<span class="text-[9px] text-slate-400 font-bold mb-0.5">ទិញចូល</span>' +
          costCellHtml +
        '</div>' +
        '<div class="min-w-0 overflow-hidden bg-blue-50/60 rounded-xl p-1.5 border border-blue-100 flex flex-col justify-center">' +
          '<span class="text-[9px] text-blue-700 font-bold mb-0.5">លក់ចេញ</span>' +
          sellCellHtml +
        '</div>' +
        '<div class="min-w-0 overflow-hidden bg-emerald-50/60 rounded-xl p-1.5 border border-emerald-100 flex flex-col justify-center">' +
          '<span class="text-[9px] text-emerald-700 font-bold mb-0.5">ចំណេញ</span>' +
          profitCellHtml +
        '</div>' +
      '</div>' +
    '</div>';
  });

  if (tbody) tbody.innerHTML = html || '<tr><td colspan="9" class="p-4 text-center text-gray-400 italic">គ្មានទំនិញក្នុងស្តុកឡើយ</td></tr>';
  if (mobileListEl) mobileListEl.innerHTML = mobileHtml || '<div class="p-6 text-center text-gray-400 italic bg-white rounded-2xl border">គ្មានទំនិញក្នុងស្តុកឡើយ</div>';
}

// ⚡ មុខងារចុចរុញទំនិញឡើងលើ ⬆️ ឬចុះក្រោម ⬇️ (ដោះដូរលេខរៀងអូតូ ១ ឃ្លីក គ្មានថ្ងៃស្ទួនលេខឡើយ)
async function moveProductSort(prodId, direction) {
  var isWeb = (currentStockViewTab === 'WEB');
  
  // ១. ស្រង់ទំនិញដែលត្រូវនឹងប៉ុស្តិ៍ (Web ឬ POS)
  var list = allProducts.filter(function(p) {
    var ch = String(p.channel || 'ALL').toUpperCase();
    return isWeb ? (ch === 'ALL' || ch === 'ONLINE') : (ch === 'ALL' || ch === 'POS');
  });

  // ២. តម្រៀបតាមលេខរៀងបច្ចុប្បន្ន
  list.sort(function(a, b) {
    var numA = isWeb ? ((a.online_sort_order !== null && a.online_sort_order !== undefined) ? parseInt(a.online_sort_order) : parseInt(a.sort_order || 99)) : parseInt(a.sort_order || 99);
    var numB = isWeb ? ((b.online_sort_order !== null && b.online_sort_order !== undefined) ? parseInt(b.online_sort_order) : parseInt(b.sort_order || 99)) : parseInt(b.sort_order || 99);
    return numA - numB;
  });

  var curIndex = list.findIndex(p => p.id === prodId);
  if (curIndex === -1) return;

  var targetIndex = (direction === 'UP') ? curIndex - 1 : curIndex + 1;
  if (targetIndex < 0 || targetIndex >= list.length) return; // ដល់កំពូល ឬដល់បាតហើយ

  // ៣. ដោះដូរលេខរៀងរវាងទំនិញទាំងពីរ (Swap Sort Numbers)
  var itemA = list[curIndex];
  var itemB = list[targetIndex];

  var sortA = isWeb ? parseInt(itemA.online_sort_order || itemA.sort_order || curIndex + 1) : parseInt(itemA.sort_order || curIndex + 1);
  var sortB = isWeb ? parseInt(itemB.online_sort_order || itemB.sort_order || targetIndex + 1) : parseInt(itemB.sort_order || targetIndex + 1);

  // បើលេខចាស់ស្មើគ្នា ឱ្យយកតាម Index + 1
  if (sortA === sortB) {
    sortA = curIndex + 1;
    sortB = targetIndex + 1;
  }

  showToast((direction === 'UP' ? '⬆️ រុញឡើងលើ...' : '⬇️ រុញចុះក្រោម...'), 'info');

  try {
    if (isWeb) {
      itemA.online_sort_order = sortB;
      itemB.online_sort_order = sortA;
      await supabaseClient.from('settings').upsert([
        { key: 'ONLINE_SORT_' + itemA.id, value: String(sortB) },
        { key: 'ONLINE_SORT_' + itemB.id, value: String(sortA) }
      ]);
    } else {
      itemA.sort_order = sortB;
      itemB.sort_order = sortA;
      await supabaseClient.from('products').update({ sort_order: sortB }).eq('id', itemA.id);
      await supabaseClient.from('products').update({ sort_order: sortA }).eq('id', itemB.id);
    }

    renderStockTableRows();
    showToast("បានប្តូរលំដាប់ជោគជ័យ!", "success");

  } catch(e) {
    showToast("កំហុសប្តូរលេខរៀង៖ " + e.message, "error");
  }
}

// ⚡ ២. មុខងារ Update លេខ Web (រុញលេខស្ទួនអូតូ)
async function quickUpdateSortWeb(prodId, val) {
  var s = parseInt(val) || 1;
  try {
    var cur = allProducts.find(i => i.id === prodId);
    if (cur) cur.online_sort_order = s;
    await supabaseClient.from('settings').upsert([{ key: 'ONLINE_SORT_' + prodId, value: String(s) }]);

    var webItems = allProducts.filter(p => {
      var ch = String(p.channel || 'ALL').toUpperCase();
      return (ch === 'ALL' || ch === 'ONLINE') && p.id !== prodId;
    });

    var conflicts = webItems.filter(p => parseInt(p.online_sort_order || p.sort_order) === s);
    for (var j = 0; j < conflicts.length; j++) {
      var nextWebS = s + j + 1;
      conflicts[j].online_sort_order = nextWebS;
      await supabaseClient.from('settings').upsert([{ key: 'ONLINE_SORT_' + conflicts[j].id, value: String(nextWebS) }]);
    }

    showToast("បានប្តូរលេខ Web ទៅ #" + s + " ជោគជ័យ!", "success");
    renderStockTableRows();
  } catch(e) {
    showToast("កំហុស៖ " + e.message, "error");
  }
}

// ⚡ ៣. ប៊ូតុងវេទមន្ត៖ រៀបចំលេខរៀងឡើងវិញទាំងអស់ (1, 2, 3, 4, 5...) គ្មានលេខស្ទួន & លឿនដូចផ្លេកបន្ទោរ
async function autoFixAllSortDuplicates() {
  // 🛡️ សួរបញ្ជាក់ Admin តាមផ្ទាំង Pop-up KC POS
  var ok = true;
  if (typeof kcConfirm === 'function') {
    ok = await kcConfirm({
      title: "រៀបចំលេខរៀងស្វ័យប្រវត្តិ",
      message: "តើអ្នកចង់ឱ្យប្រព័ន្ធរៀបចំលេខរៀងទំនិញទាំង POS និង Web ឡើងវិញពី 1, 2, 3... ដោយស្វ័យប្រវត្តិមែនទេ?",
      type: "info",
      confirmText: "យល់ព្រមរៀបចំ"
    });
  } else {
    ok = confirm("តើអ្នកចង់ឱ្យប្រព័ន្ធរៀបចំលេខរៀងឡើងវិញដោយស្វ័យប្រវត្តិមែនទេ?");
  }

  if (!ok) return;

  showToast("កំពុងរៀបចំលេខរៀងកុំឱ្យស្ទួន...", "info");

  try {
    // ក. រៀបចំលេខ POS ឡើងវិញ (1, 2, 3...)
    var posItems = allProducts.filter(p => {
      var ch = String(p.channel || 'ALL').toUpperCase();
      return ch === 'ALL' || ch === 'POS';
    }).sort((a, b) => (parseInt(a.sort_order) || 99) - (parseInt(b.sort_order) || 99));

    for (var i = 0; i < posItems.length; i++) {
      var nPos = i + 1;
      posItems[i].sort_order = nPos;
      await supabaseClient.from('products').update({ sort_order: nPos }).eq('id', posItems[i].id);
    }

    // ខ. រៀបចំលេខ Web ឡើងវិញ (1, 2, 3...) ដោយបាញ់ចូល Database តែម្តងគត់ (Batch Upsert 10x Faster)
    var webItems = allProducts.filter(p => {
      var ch = String(p.channel || 'ALL').toUpperCase();
      return ch === 'ALL' || ch === 'ONLINE';
    }).sort((a, b) => (parseInt(a.online_sort_order || a.sort_order) || 99) - (parseInt(b.online_sort_order || b.sort_order) || 99));

    var webSettingBatch = [];
    for (var j = 0; j < webItems.length; j++) {
      var nWeb = j + 1;
      webItems[j].online_sort_order = nWeb;
      webSettingBatch.push({ key: 'ONLINE_SORT_' + webItems[j].id, value: String(nWeb) });
    }

    if (webSettingBatch.length > 0) {
      await supabaseClient.from('settings').upsert(webSettingBatch);
    }

    renderStockTableRows();

    if (typeof kcAlert === 'function') {
      await kcAlert({
        title: "រៀបចំលេខរៀងជោគជ័យ! 🎉",
        message: "លេខរៀងទំនិញទាំង POS និង Web ត្រូវបានរៀបចំឡើងវិញតាមលំដាប់លំដោយ 1, 2, 3, 4... យ៉ាងស្អាត គ្មានលេខស្ទួនទៀតឡើយ!",
        type: "success",
        confirmText: "យល់ព្រម"
      });
    } else {
      showToast("🎉 បានតម្រៀបលេខរៀងទាំង POS និង Web ឡើងវិញរលូន ១០០%!", "success");
    }

  } catch(e) {
    showToast("កំហុស៖ " + e.message, "error");
  }
}

// 🔄 ទាញលេខ Web & ដេប៉ូផ្គត់ផ្គង់ ពី Database មកបញ្ចូលលើ allProducts ជានិច្ច
async function syncOnlineSortsFromDatabase() {
  try {
    const [sortRes, depotRes] = await Promise.all([
      supabaseClient.from('settings').select('key, value').like('key', 'ONLINE_SORT_%'),
      supabaseClient.from('settings').select('key, value').like('key', 'DEPOT_%')
    ]);

    var sortMap = {};
    var depotMap = {};

    (sortRes.data || []).forEach(function(r) {
      sortMap[r.key.replace('ONLINE_SORT_', '')] = parseInt(r.value);
    });

    (depotRes.data || []).forEach(function(r) {
      depotMap[r.key.replace('DEPOT_', '')] = r.value;
    });

    allProducts.forEach(function(p) {
      if (sortMap[p.id] !== undefined) p.online_sort_order = sortMap[p.id];
      // ភ្ជាប់ដេប៉ូជាមួយទំនិញ (បើផលិតឯង គឺឃ្លាំងរោងចក្រ KC)
      p.depot_id = depotMap[p.id] || (p.type === 'ផលិតឯង' ? 'DEPOT_KC' : 'DEPOT_KC');
    });
  } catch(e) {}
}

// 🧹 មុខងារកំណត់គ្រប់ប្រអប់បញ្ចូលទំនិញទៅសភាពដើមវិញស្វ័យប្រវត្តិ (Auto-Reset Defaults)
function cancelEditProduct() {
  var wasEditing = (editingProductId !== null);
  editingProductId = null;

  var titleEl = document.getElementById('prodFormTitle');
  if (titleEl) {
    titleEl.innerHTML = '<i class="fas fa-boxes-stacked text-green-600"></i>គ្រប់គ្រងទំនិញ (KC MART Products)';
  }

  var btnCancel = document.getElementById('btnCancelEditProd');
  if (btnCancel) btnCancel.classList.add('hidden');

  var btn = document.getElementById('btnSaveProdAction');
  if (btn) {
    btn.innerText = 'រក្សាទុកទំនិញ (Save Product)';
    btn.className = 'btn-green py-3 text-sm font-bold shadow-md';
    btn.disabled = false;
  }

  var nextSortNum = (allProducts && allProducts.length > 0) ? (allProducts.length + 1) : 1;

  if (document.getElementById('pI')) document.getElementById('pI').value = 'P-' + Math.floor(Math.random() * 9000 + 1000);
  if (document.getElementById('pN')) document.getElementById('pN').value = '';
  if (document.getElementById('pTy')) document.getElementById('pTy').value = 'ទិញគេ';
  if (document.getElementById('pCu')) document.getElementById('pCu').value = 'KHR';
  if (document.getElementById('pCo')) document.getElementById('pCo').value = '';
  if (document.getElementById('pPr')) document.getElementById('pPr').value = '';
  if (document.getElementById('pOnlinePr')) document.getElementById('pOnlinePr').value = '';
  if (document.getElementById('pOnlineDiscount')) document.getElementById('pOnlineDiscount').value = '';
  if (document.getElementById('pOnlineDiscPreviewHint')) document.getElementById('pOnlineDiscPreviewHint').innerText = '';
  if (document.getElementById('pChannel')) document.getElementById('pChannel').value = 'ALL';
  if (document.getElementById('pCategory')) document.getElementById('pCategory').value = 'GROCERY';
  if (document.getElementById('pBadge')) document.getElementById('pBadge').value = 'គុណភាពខ្ពស់';
  if (document.getElementById('pDesc')) document.getElementById('pDesc').value = '';

  if (document.getElementById('pInitialStock')) document.getElementById('pInitialStock').value = 50;
  if (document.getElementById('pMin')) document.getElementById('pMin').value = 5;
  if (document.getElementById('pSortPos')) document.getElementById('pSortPos').value = nextSortNum;
  if (document.getElementById('pSortOnline')) document.getElementById('pSortOnline').value = nextSortNum;

  if (document.getElementById('pSupplierDepot')) {
    document.getElementById('pSupplierDepot').value = 'DEPOT_KC';
    if (typeof onProductDepotChange === 'function') onProductDepotChange();
  }

  if (document.getElementById('pImgPreview')) {
    document.getElementById('pImgPreview').src = 'https://cdn-icons-png.flaticon.com/512/3100/3100566.png';
  }
  if (document.getElementById('pImgBase64')) document.getElementById('pImgBase64').value = '';
  if (document.getElementById('pImgFileInput')) document.getElementById('pImgFileInput').value = '';
  if (document.getElementById('pImgNote')) document.getElementById('pImgNote').innerText = 'ថតរូប ឬរើសរូបពីទូរស័ព្ទ';

  var coHint = document.getElementById('pCoPreviewHint');
  var prHint = document.getElementById('pPrPreviewHint');
  var opHint = document.getElementById('pOnlinePrPreviewHint');
  if (coHint) coHint.innerText = '';
  if (prHint) prHint.innerText = '';
  if (opHint) opHint.innerText = '';

  if (typeof tCF === 'function') tCF();
  if (typeof toggleChannelPrices === 'function') toggleChannelPrices();

  if (wasEditing && typeof switchStockModuleTab === 'function') {
    switchStockModuleTab('LIST');
  } else {
    var nameInp = document.getElementById('pN');
    if (nameInp) setTimeout(function() { nameInp.focus(); }, 150);
  }
}

// 📋 មុខងាររៀបចំកែប្រែទំនិញ (ទាញ Category, ដេប៉ូដៃគូផ្គត់ផ្គង់ & Description)
async function prepareEditProduct(id) {
  var p = allProducts.find(item => item.id === id);
  if (!p) return;
  editingProductId = p.id;
  if (typeof switchStockModuleTab === 'function') switchStockModuleTab('FORM');

  var titleEl = document.getElementById('prodFormTitle');
  var cancelBtn = document.getElementById('btnCancelEditProd');
  var btn = document.getElementById('btnSaveProdAction');

  if (titleEl) titleEl.innerHTML = '<i class="fas fa-edit text-blue-600"></i>កែសម្រួលទំនិញ៖ ' + p.name;
  if (cancelBtn) cancelBtn.classList.remove('hidden');

  if (btn) {
    btn.innerText = 'ធ្វើបច្ចុប្បន្នភាពទំនិញ (Update)';
    btn.className = 'btn-green bg-blue-600 hover:bg-blue-700 py-3 text-sm font-bold shadow-md';
  }

  document.getElementById('pI').value = p.id;
  document.getElementById('pN').value = p.name;
  document.getElementById('pTy').value = p.type;
  document.getElementById('pCu').value = p.currency || 'KHR';
  if (document.getElementById('pCo')) document.getElementById('pCo').value = p.cost || '';
  document.getElementById('pPr').value = p.price || 0;
  document.getElementById('pOnlinePr').value = p.online_price || p.price || 0;
  document.getElementById('pMin').value = p.min_stock || 5;
  if (document.getElementById('pInitialStock')) {
    document.getElementById('pInitialStock').value = p.stock || 0;
  }
  document.getElementById('pChannel').value = p.channel || 'ALL';

  var sortPosVal = (p.sort_order !== undefined && p.sort_order !== null && p.sort_order !== '') ? parseInt(p.sort_order) : 1;
  var sortOnlineVal = (p.online_sort_order !== undefined && p.online_sort_order !== null && p.online_sort_order !== '') ? parseInt(p.online_sort_order) : sortPosVal;
  
  if (document.getElementById('pSortPos')) document.getElementById('pSortPos').value = sortPosVal;
  if (document.getElementById('pSortOnline')) document.getElementById('pSortOnline').value = sortOnlineVal;

  var catInp = document.getElementById('pCategory');
  var badgeInp = document.getElementById('pBadge');
  var descInp = document.getElementById('pDesc');
  if (badgeInp) badgeInp.value = p.badge || 'គុណភាពខ្ពស់';
  if (descInp) descInp.value = p.description || p.desc || '';
  if (catInp) catInp.value = p.category || 'GROCERY';

var discInp = document.getElementById('pOnlineDiscount');
  if (discInp) discInp.value = '';

  try {
    var keysNeeded = [
      'DESC_' + p.id,
      'BADGE_' + p.id,
      'CAT_' + p.id,
      'DEPOT_' + p.id,
      'ONLINE_SORT_' + p.id,
      'DISC_' + p.id
    ];
    const { data: prodSettings } = await supabaseClient
      .from('settings')
      .select('key, value')
      .in('key', keysNeeded);

    var sMap = {};
    (prodSettings || []).forEach(function(r) { sMap[r.key] = r.value; });

    if (sMap['DESC_' + p.id] && descInp) descInp.value = sMap['DESC_' + p.id];
    if (sMap['BADGE_' + p.id] && badgeInp) badgeInp.value = sMap['BADGE_' + p.id];
    if (sMap['CAT_' + p.id] && catInp) catInp.value = sMap['CAT_' + p.id];
    if (sMap['DISC_' + p.id] && parseFloat(sMap['DISC_' + p.id]) > 0 && discInp) {
      discInp.value = sMap['DISC_' + p.id];
    }

    var currentDepotId = sMap['DEPOT_' + p.id] || 'DEPOT_KC';
    populateProductDepotDropdown(currentDepotId);

    if (sMap['ONLINE_SORT_' + p.id] && document.getElementById('pSortOnline')) {
      document.getElementById('pSortOnline').value = sMap['ONLINE_SORT_' + p.id];
      p.online_sort_order = parseInt(sMap['ONLINE_SORT_' + p.id]);
    }
  } catch(e) {
    populateProductDepotDropdown('DEPOT_KC');
  }

  if (typeof populateProductCategoryDropdown === 'function') {
    populateProductCategoryDropdown(catInp ? catInp.value : 'GROCERY');
  }

  var preview = document.getElementById('pImgPreview');
  if (preview) preview.src = p.img || 'https://cdn-icons-png.flaticon.com/512/3100/3100566.png';
  document.getElementById('pImgBase64').value = p.img || '';

  tCF();
  toggleChannelPrices();

  if (typeof updateProductCostPreviewLive === 'function') {
    updateProductCostPreviewLive();
  }

  window.scrollTo({ top: 0, behavior: 'smooth' });
}

// 💾 រក្សាទុកទំនិញ & កំណត់ឡើងលេខរៀងថ្មីព្រមទាំង Reset សភាពដើមអូតូ
async function saveProductToSupabase() {
  var nameInp = document.getElementById('pN');
  var name = nameInp ? nameInp.value.trim() : '';

  if (!name) {
    if (typeof kcAlert === 'function') {
      await kcAlert({
        title: "ខ្វះព័ត៌មាន",
        message: "សូមបញ្ចូលឈ្មោះទំនិញ!",
        type: "warning"
      });
    } else {
      showToast("សូមបញ្ចូលឈ្មោះទំនិញ!", "error");
    }
    if (nameInp) nameInp.focus();
    return;
  }

  var prodId = document.getElementById('pI').value;
  var imgData = document.getElementById('pImgBase64').value || "https://cdn-icons-png.flaticon.com/512/3100/3100566.png";
  var descVal = document.getElementById('pDesc') ? document.getElementById('pDesc').value.trim() : '';
  var badgeVal = document.getElementById('pBadge') ? document.getElementById('pBadge').value : 'គុណភាពខ្ពស់';
  var catVal = document.getElementById('pCategory') ? document.getElementById('pCategory').value : 'GROCERY';
  var depotVal = document.getElementById('pSupplierDepot') ? document.getElementById('pSupplierDepot').value : 'DEPOT_KC';
  
  var sortPosNum = parseInt(document.getElementById('pSortPos') ? document.getElementById('pSortPos').value || 1 : 1);
  var sortOnlineNum = parseInt(document.getElementById('pSortOnline') ? document.getElementById('pSortOnline').value || sortPosNum : sortPosNum);

  var initialStockVal = parseFloat(document.getElementById('pInitialStock') ? document.getElementById('pInitialStock').value || 0 : 0);
  var prodType = document.getElementById('pTy').value;
  var costInp = document.getElementById('pCo');
  var costVal = parseFloat(costInp && costInp.value !== '' ? costInp.value : 0);

  if (prodType === 'ទិញគេ' && (isNaN(costVal) || costVal <= 0)) {
    if (typeof kcAlert === 'function') {
      await kcAlert({
        title: "⚠️ ភ្លេចបញ្ចូលថ្លៃដើមទិញចូល!",
        message: "ទំនិញប្រភេទ «ទិញគេមកលក់បន្ត» ត្រូវតែបញ្ចូល «ថ្លៃដើមទិញចូល (COST)» ធំជាង ០ ជាមុនសិន ដើម្បីកុំឱ្យគណនាប្រាក់ចំណេញខុស!",
        type: "warning"
      });
    } else {
      showToast("សូមបញ្ចូលថ្លៃដើមទិញចូល (COST) ធំជាង ០!", "error");
    }
    if (costInp) {
      costInp.focus();
      costInp.select();
    }
    return;
  }

  var payload = {
    id: prodId,
    name: name,
    type: prodType,
    currency: document.getElementById('pCu').value,
    cost: (prodType === 'ផលិតឯង') ? 0 : costVal,
    price: parseFloat(document.getElementById('pPr').value || 0),
    online_price: parseFloat(document.getElementById('pOnlinePr').value || 0),
    min_stock: parseFloat(document.getElementById('pMin').value || 5),
    channel: document.getElementById('pChannel').value,
    sort_order: sortPosNum,
    img: imgData
  };

  var btn = document.getElementById('btnSaveProdAction');
  if (btn) btn.disabled = true;

  try {
    var targetId = editingProductId || prodId;
    var conflictingItems = allProducts.filter(function(item) {
      return item.id !== targetId && parseInt(item.sort_order) === sortPosNum;
    });

    if (conflictingItems.length > 0) {
      for (var c = 0; c < conflictingItems.length; c++) {
        var shiftedSort = sortPosNum + c + 1;
        await supabaseClient.from('products').update({ sort_order: shiftedSort }).eq('id', conflictingItems[c].id);
        conflictingItems[c].sort_order = shiftedSort;
      }
    }

    if (editingProductId) {
      payload.stock = (prodType === 'ផលិតឯង') ? 0 : initialStockVal;
      await supabaseClient.from('products').update(payload).eq('id', editingProductId);
    } else {
      payload.stock = (prodType === 'ផលិតឯង') ? 0 : initialStockVal;
      await supabaseClient.from('products').insert([payload]);
    }

    // 🌐 រក្សាទុក Description, Badge, Category, Online Sort និង ដេប៉ូផ្គត់ផ្គង់ (DEPOT_${prodId})
    var onlineDiscInp = document.getElementById('pOnlineDiscount');
    var onlineDiscVal = Math.max(0, Math.round(parseFloat(onlineDiscInp && onlineDiscInp.value !== '' ? onlineDiscInp.value : 0) || 0));
    if (payload.channel === 'POS') onlineDiscVal = 0;

    var settingRows = [
      { key: 'DESC_' + prodId, value: descVal },
      { key: 'BADGE_' + prodId, value: badgeVal },
      { key: 'CAT_' + prodId, value: catVal },
      { key: 'DEPOT_' + prodId, value: depotVal },
      { key: 'ONLINE_SORT_' + prodId, value: String(sortOnlineNum) },
      { key: 'DISC_' + prodId, value: String(onlineDiscVal) }
    ];
    await supabaseClient.from('settings').upsert(settingRows);
    if (typeof kcAlert === 'function') {
      await kcAlert({
        title: "ជោគជ័យ! 🎉",
        message: editingProductId ? "បានធ្វើបច្ចុប្បន្នភាពទំនិញជោគជ័យ!" : "បានបង្កើតទំនិញថ្មីជោគជ័យ!",
        type: "success"
      });
    } else {
      showToast(editingProductId ? "បានធ្វើបច្ចុប្បន្នភាពទំនិញជោគជ័យ!" : "បានបង្កើតទំនិញថ្មីជោគជ័យ!", "success");
    }

    // 🔄 ទាញបញ្ជីទំនិញថ្មីពី Supabase ជាមុនសិន
    await fetchInitialPOSData();
    if (typeof syncOnlineSortsFromDatabase === 'function') {
      await syncOnlineSortsFromDatabase();
    }

    // 🌟 កំណត់ទម្រង់ឱ្យត្រឡប់ទៅសភាពដើមវិញ និងឡើងលេខរៀងថ្មីអូតូភ្លាមៗ
    cancelEditProduct();
    renderStockTableRows();
    initStockModuleDropdowns();

  } catch(err) {
    if (typeof kcAlert === 'function') {
      await kcAlert({ title: "កំហុស", message: err.message, type: "danger" });
    } else {
      showToast("កំហុស៖ " + err.message, "error");
    }
  } finally {
    if (btn) btn.disabled = false;
  }
}

// 💾 មុខងារបញ្ចូលស្តុកទំនិញថ្មី (គណនាបំប្លែងលុយថៃ ฿ និងដុល្លារ $ ចេញជាលុយខ្មែរ ៛ ក្នុងសារ Telegram)
async function saveStockInToSupabase() {
  var id = document.getElementById('si_prod') ? document.getElementById('si_prod').value : '';
  var qtyInp = document.getElementById('si_qty');
  var costInp = document.getElementById('si_cost');
  var hint = document.getElementById('si_cost_hint');

  var qty = parseFloat(qtyInp ? qtyInp.value || 0 : 0);
  var cost = parseFloat(costInp ? costInp.value || 0 : 0);

  if (!id || qty <= 0) { 
    if (typeof kcAlert === 'function') {
      await kcAlert({
        title: "ខ្វះព័ត៌មាន",
        message: "សូមជ្រើសរើសទំនិញ និងបញ្ចូលចំនួនទិញចូលធំជាង ០!",
        type: "warning"
      });
    } else {
      showToast("សូមជ្រើសរើសទំនិញ និងបញ្ចូលចំនួនទិញចូល!", "error"); 
    }
    return; 
  }

  var prod = allProducts.find(p => p.id === id);
  if (!prod) return;

  var btn = document.getElementById('btnSaveStockInAction');
  if (btn) {
    btn.disabled = true;
    btn.innerHTML = '<i class="fas fa-spinner fa-spin mr-1"></i> កំពុងបញ្ចូលស្តុក...';
  }

  try {
    var newStock = parseFloat(prod.stock || 0) + qty;
    const { data: newStockVal, error: stkErr } = await supabaseClient.rpc('adjust_product_stock', {
      p_token: (currentUser && currentUser.sessionToken) ? currentUser.sessionToken : '',
      p_product_id: id,
      p_delta: Math.abs(qty)
    });
    if (!stkErr && newStockVal !== null && newStockVal !== undefined) {
      newStock = parseFloat(newStockVal);
    } else {
      await supabaseClient.from('products').update({ stock: newStock }).eq('id', id);
    }

    if (cost > 0) {
      await supabaseClient.from('products').update({ cost: cost }).eq('id', id);
    }
    await supabaseClient.from('stock_in').insert([{
      product_id: id,
      product_name: prod.name,
      qty: qty,
      cost: cost > 0 ? cost : (prod.cost || 0),
      admin_name: currentUser.fullName || "Admin"
    }]);

    // អាប់ដេតទិន្នន័យក្នុង Memory ភ្លាមៗ
    prod.stock = newStock;
    if (cost > 0) prod.cost = cost;

    // 🔔 រៀបចំសារ Telegram ដោយបំប្លែងលុយថៃ ฿ ឬដុល្លារ $ ចេញជាលុយខ្មែរ ៛ ស្វ័យប្រវត្តិ
    try {
      var curr = (prod.currency || 'KHR').toUpperCase();
      var rateUSD = (typeof exchangeRateUSD !== 'undefined') ? exchangeRateUSD : 4100;
      var rateTHB = (typeof exchangeRateTHB !== 'undefined') ? exchangeRateTHB : 115;
      
      var actualCost = cost > 0 ? cost : (prod.cost || 0);
      var costTgDisplay = '';

      if (actualCost > 0) {
        if (curr === 'USD') {
          var khrUsd = Math.round(actualCost * rateUSD);
          costTgDisplay = "$ " + actualCost.toFixed(2) + " (≈ ៛ " + khrUsd.toLocaleString() + ")";
        } else if (curr === 'THB') {
          var khrThb = Math.round(actualCost * rateTHB);
          costTgDisplay = "฿ " + actualCost.toLocaleString() + " (≈ ៛ " + khrThb.toLocaleString() + ")";
        } else {
          costTgDisplay = "៛ " + actualCost.toLocaleString();
        }
      }

      var tgMsg = "📦 <b>[KC WATER - បញ្ចូលស្តុកថ្មី]</b>\n\n" +
                  "• ទំនិញ៖ <b>" + prod.name + "</b>\n" +
                  "• ចំនួនទិញចូល៖ <b>+" + qty + "</b>\n" +
                  (costTgDisplay ? ("• ថ្លៃដើមទិញចូល៖ <b>" + costTgDisplay + "</b>\n") : "") +
                  "• ស្តុកសរុបបច្ចុប្បន្ន៖ <b>" + newStock + "</b>\n" +
                  "• អ្នកកត់ត្រា៖ " + (currentUser.fullName || "Admin") + "\n" +
                  "🕒 ម៉ោង៖ " + new Date().toLocaleTimeString('km-KH');
      sendTelegramAlert(tgMsg);
    } catch(e) {}

    showToast("បានបញ្ចូលស្តុក [" + prod.name + "] ចំនួន +" + qty + " ជោគជ័យ!", "success");
    if (qtyInp) qtyInp.value = '';
    if (costInp) costInp.value = '';
    if (hint) hint.innerText = '';

    await fetchInitialPOSData();
    renderStockTableRows();

  } catch(err) {
    showToast("កំហុស៖ " + err.message, "error");
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.innerText = 'យល់ព្រមបញ្ចូលស្តុក';
    }
  }
}

async function delProductFromSupabase(id) {
  // 🌟 ប្រើ Pop-up បញ្ជាក់ការលុបបែប Danger ពណ៌ក្រហមរបស់ KC POS
  var ok = await kcConfirm({
    title: "បញ្ជាក់ការលុបទំនិញ",
    message: "តើអ្នកពិតជាចង់លុបទំនិញនេះចេញពីស្តុកមែនទេ? សកម្មភាពនេះមិនអាចត្រឡប់វិញបានឡើយ។",
    type: "danger",
    confirmText: "យល់ព្រមលុប"
  });
  if (!ok) return;

  try {
    await supabaseClient.from('products').delete().eq('id', id);
    showToast("បានលុបទំនិញជោគជ័យ!", "success");
    await fetchInitialPOSData();
    renderStockTableRows();
    initStockModuleDropdowns();
  } catch(err) {
    showToast("កំហុស៖ " + err.message, "error");
  }
}
// ==========================================================================
// 🛢️ ២. ភ្ញៀវខ្ចីធុង / បរិក្ខារ (ពេញអេក្រង់ PC + សារដំណឹង kcAlert, kcPrompt)
// ==========================================================================
function renderBottleLoanModule() {
  var area = document.getElementById('contentArea');
  if (!area) return;

  // 🖥️ ប្រើ w-full max-w-[1600px] ដើម្បីឱ្យពេញអេក្រង់កុំព្យូទ័រស្មើស្អាត
  area.innerHTML = '<div class="w-full max-w-[1600px] mx-auto space-y-3.5 px-1 sm:px-2">' +
    // កាតទី ១៖ ទម្រង់កត់ត្រាការខ្ចី
    '<div class="card border-t-4 border-blue-600 shadow-xl p-4 sm:p-5 mb-0 bg-white">' +
      '<div class="flex justify-between items-center mb-3">' +
        '<h2 class="font-extrabold text-blue-900 text-xs sm:text-base flex items-center gap-1.5">' +
          '<i class="fas fa-boxes-packing text-blue-600"></i>កត់ត្រាភ្ញៀវខ្ចីធុង / បរិក្ខារ' +
        '</h2>' +
        '<button onclick="fetchBottleLoansData()" class="px-3 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-700 rounded-xl text-xs font-bold border border-blue-200 active:scale-95 transition flex items-center gap-1 shadow-2xs">' +
          '<i class="fas fa-sync-alt"></i> Refresh' +
        '</button>' +
      '</div>' +
      '<div class="space-y-2.5">' +
        '<div class="grid grid-cols-1 sm:grid-cols-2 gap-2">' +
          '<div>' +
            '<label class="text-[9.5px] font-bold text-gray-500 uppercase block mb-0.5">ឈ្មោះអ្នកខ្ចី (*)</label>' +
            '<input type="text" id="bl_cust_name" placeholder="ឧ៖ មីង សុខា ឬ ហាង A" class="font-bold border p-2 rounded-xl text-xs sm:text-sm w-full outline-none focus:border-blue-500">' +
          '</div>' +
          '<div>' +
            '<label class="text-[9.5px] font-bold text-gray-500 uppercase block mb-0.5">មុខអីវ៉ាន់ខ្ចី (*)</label>' +
            '<input type="text" id="bl_item_name" placeholder="ឧ៖ ធុង ២០L ពណ៌ស" value="ធុង ២០L ពណ៌ស" class="font-bold border p-2 rounded-xl text-xs sm:text-sm w-full outline-none focus:border-blue-500">' +
          '</div>' +
        '</div>' +
        '<div class="grid grid-cols-2 gap-2">' +
          '<div>' +
            '<label class="text-[9.5px] font-black text-blue-900 uppercase block mb-0.5">ចំនួនខ្ចី (*)</label>' +
            '<input type="number" id="bl_qty" placeholder="ឧ៖ 10" class="font-black text-blue-900 border-2 border-blue-300 focus:border-blue-600 p-2 rounded-xl text-center text-xs sm:text-sm w-full outline-none">' +
          '</div>' +
          '<div>' +
            '<label class="text-[9.5px] font-bold text-emerald-900 uppercase block mb-0.5">ប្រាក់កក់ (៛ បើមាន)</label>' +
            '<input type="number" id="bl_deposit" placeholder="ឧ៖ 0" class="font-black text-emerald-700 border p-2 rounded-xl text-center text-xs sm:text-sm w-full outline-none focus:border-emerald-500">' +
          '</div>' +
        '</div>' +
        '<button onclick="submitBottleLoanToSupabase()" class="btn-green bg-blue-600 hover:bg-blue-700 py-2.5 sm:py-3 text-xs sm:text-sm font-bold shadow-md">' +
          'កត់ត្រាការខ្ចី (Save Loan)' +
        '</button>' +
      '</div>' +
    '</div>' +

    // កាតទី ២៖ បញ្ជីអ្នកកំពុងខ្ចីសំបកធុង (Full Width Table)
    '<div class="card border-t-4 border-orange-500 shadow-xl p-4 sm:p-5 mb-0 bg-white">' +
      '<h3 class="font-bold text-gray-800 text-xs sm:text-sm mb-2.5 flex items-center gap-1.5">' +
        '<i class="fas fa-clock-rotate-left text-orange-600"></i>បញ្ជីអ្នកកំពុងខ្ចីសំបកធុង / បរិក្ខារ' +
      '</h3>' +
      '<div class="overflow-x-auto max-h-96 overflow-y-auto rounded-xl border border-gray-200">' +
        '<table class="w-full text-left text-xs border-collapse">' +
          '<thead class="sticky top-0 bg-gray-100 text-gray-700 font-bold border-b z-10 shadow-xs">' +
            '<tr>' +
              '<th class="p-2 sm:p-2.5 text-center w-24">ថ្ងៃខ្ចី</th>' +
              '<th class="p-2 sm:p-2.5">អ្នកខ្ចី</th>' +
              '<th class="p-2 sm:p-2.5">អីវ៉ាន់ខ្ចី</th>' +
              '<th class="p-2 sm:p-2.5 text-center">ខ្ចី</th>' +
              '<th class="p-2 sm:p-2.5 text-center">បានសង</th>' +
              '<th class="p-2 sm:p-2.5 text-center">នៅខ្វះ</th>' +
              '<th class="p-2 sm:p-2.5 text-center w-20">សកម្មភាព</th>' +
            '</tr>' +
          '</thead>' +
          '<tbody id="blTableBody"></tbody>' +
        '</table>' +
      '</div>' +
    '</div>' +
  '</div>';

  fetchBottleLoansData();
}

async function fetchBottleLoansData() {
  var tbody = document.getElementById('blTableBody');
  if (!tbody) return;

  var tableEl = tbody.closest('table');
  if (tableEl) {
    tableEl.style.minWidth = "650px"; // ការពារកុំឱ្យធ្លាក់ជួរលើទូរស័ព្ទ
  }

  tbody.innerHTML = '<tr><td colspan="7" class="p-4 text-center text-gray-400 italic"><i class="fas fa-spinner fa-spin mr-1 text-blue-600"></i> កំពុងទាញទិន្នន័យ...</td></tr>';

  try {
    const { data: list } = await supabaseClient
      .from('bottle_loans')
      .select('*')
      .eq('status', 'Borrowing')
      .order('created_at', { ascending: false });

    if (!list || list.length === 0) {
      tbody.innerHTML = '<tr><td colspan="7" class="p-6 text-center text-emerald-700 font-bold bg-emerald-50/50"><i class="fas fa-check-circle mr-1 text-base text-emerald-600"></i> អបអរសាទរ! គ្មានអ្នកជំពាក់សំបកធុងឡើយ</td></tr>';
      return;
    }

    var html = '';
    list.forEach(function(item) {
      var remaining = Math.max(0, parseFloat(item.borrowed_qty || 0) - parseFloat(item.returned_qty || 0));
      var dateStr = new Date(item.created_at).toLocaleDateString('km-KH');

      html += '<tr class="border-b hover:bg-gray-50 transition">' +
        '<td class="p-2 sm:p-2.5 text-gray-500 text-[10px] text-center whitespace-nowrap">' + dateStr + '</td>' +
        '<td class="p-2 sm:p-2.5 font-bold text-gray-800 whitespace-nowrap">' + item.customer_name + '</td>' +
        '<td class="p-2 sm:p-2.5 whitespace-nowrap">' + item.item_name + '</td>' +
        '<td class="p-2 sm:p-2.5 text-center font-bold text-blue-700 whitespace-nowrap">' + item.borrowed_qty + '</td>' +
        '<td class="p-2 sm:p-2.5 text-center font-bold text-emerald-700 whitespace-nowrap">' + item.returned_qty + '</td>' +
        '<td class="p-2 sm:p-2.5 text-center font-black text-orange-700 whitespace-nowrap">' + remaining + '</td>' +
        '<td class="p-2 sm:p-2.5 text-center whitespace-nowrap">' +
          '<button onclick="quickReturnBottleLoan(\'' + item.loan_id + '\', ' + remaining + ', ' + item.returned_qty + ', ' + item.borrowed_qty + ', \'' + item.customer_name.replace(/'/g, "\\'") + '\', \'' + item.item_name.replace(/'/g, "\\'") + '\')" class="px-3 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-black text-xs active:scale-95 transition shadow-2xs flex items-center gap-1 mx-auto">' +
            '<i class="fas fa-rotate-left text-[10px]"></i> សង' +
          '</button>' +
        '</td>' +
      '</tr>';
    });
    tbody.innerHTML = html;
  } catch(e) {
    tbody.innerHTML = '<tr><td colspan="7" class="p-4 text-center text-red-500 font-bold">កំហុសទាញទិន្នន័យ៖ ' + e.message + '</td></tr>';
  }
}

async function submitBottleLoanToSupabase() {
  var nameInp = document.getElementById('bl_cust_name');
  var itemInp = document.getElementById('bl_item_name');
  var qtyInp = document.getElementById('bl_qty');
  var depositInp = document.getElementById('bl_deposit');

  var name = nameInp ? nameInp.value.trim() : '';
  var item = itemInp ? itemInp.value.trim() : '';
  var qty = parseFloat(qtyInp ? qtyInp.value || 0 : 0);
  var deposit = parseFloat(depositInp ? depositInp.value || 0 : 0);

  // ⚠️ ប្រើ kcAlert បញ្ជាក់ពេលខ្វះទិន្នន័យ
  if (!name || !item || qty <= 0) {
    if (typeof kcAlert === 'function') {
      await kcAlert({
        title: "ខ្វះព័ត៌មាន",
        message: "សូមបំពេញឈ្មោះអ្នកខ្ចី មុខអីវ៉ាន់ និងចំនួនខ្ចីធំជាង ០!",
        type: "warning"
      });
    } else {
      showToast("សូមបំពេញឈ្មោះ អីវ៉ាន់ និងចំនួនខ្ចី!", "error");
    }
    return;
  }

  try {
    const { error } = await supabaseClient.from('bottle_loans').insert([{
      loan_id: "BL-" + new Date().getTime(),
      customer_name: name,
      item_name: item,
      borrowed_qty: qty,
      returned_qty: 0,
      deposit: deposit,
      status: 'Borrowing',
      admin_name: currentUser.fullName || "Admin"
    }]);

    if (error) throw error;

    if (nameInp) nameInp.value = "";
    if (qtyInp) qtyInp.value = "";
    if (depositInp) depositInp.value = "";

    // 🎉 ប្រើ kcAlert ជូនដំណឹងជោគជ័យ
    if (typeof kcAlert === 'function') {
      await kcAlert({
        title: "កត់ត្រាជោគជ័យ! 🎉",
        message: "បានកត់ត្រាការខ្ចី [" + item + " x " + qty + "] សម្រាប់ [" + name + "] រួចរាល់!",
        type: "success"
      });
    } else {
      showToast("បានកត់ត្រាការខ្ចីជោគជ័យ!", "success");
    }

    fetchBottleLoansData();

  } catch(err) {
    if (typeof kcAlert === 'function') {
      await kcAlert({ title: "កំហុស", message: err.message, type: "danger" });
    } else {
      showToast("កំហុស៖ " + err.message, "error");
    }
  }
}

async function quickReturnBottleLoan(loanId, remaining, returned, borrowed, custName, itemName) {
  // 🌟 ប្រើប្រអប់ kcPrompt វាយលេខធំៗស្រួលចុច
  var val = await kcPrompt({
    title: "សងសំបកធុង៖ " + (custName || "អតិថិជន"),
    message: "កំពុងជំពាក់ " + remaining + " ធុង (" + (itemName || "អីវ៉ាន់") + ")\nសូមបញ្ចូលចំនួនសងខាងក្រោម៖",
    defaultValue: remaining,
    confirmText: "យល់ព្រមសង",
    inputType: "number"
  });

  if (val === null || val === "") return;
  var returnQty = parseFloat(val);
  if (isNaN(returnQty) || returnQty <= 0) return;

  var newReturned = returned + returnQty;
  var newStatus = (newReturned >= borrowed) ? 'Returned' : 'Borrowing';

  try {
    const { error } = await supabaseClient.from('bottle_loans').update({
      returned_qty: newReturned,
      status: newStatus
    }).eq('loan_id', loanId);

    if (error) throw error;

    // 🎉 ប្រើ kcAlert ជូនដំណឹងជោគជ័យ
    if (typeof kcAlert === 'function') {
      await kcAlert({
        title: "សងរួចរាល់! 🎉",
        message: "បានកត់ត្រាការសងចំនួន " + returnQty + " ធុងជោគជ័យ! " + (newStatus === 'Returned' ? "✅ (សងគ្រប់ចំនួន)" : "⚠️ (នៅខ្វះ " + (borrowed - newReturned) + " ធុង)"),
        type: "success"
      });
    } else {
      showToast("បានកត់ត្រាការសងសំបកធុងជោគជ័យ!", "success");
    }

    fetchBottleLoansData();

  } catch(err) {
    if (typeof kcAlert === 'function') {
      await kcAlert({ title: "កំហុស", message: err.message, type: "danger" });
    } else {
      showToast("កំហុស៖ " + err.message, "error");
    }
  }
}

// ==========================================================================
// 💸 ៣. កត់ត្រាការចំណាយ (ពេញអេក្រង់ PC + ២ ជួរលើ Desktop + សារដំណឹង kcAlert, kcConfirm)
// ==========================================
function renderExpensesModule() {
  var area = document.getElementById('contentArea');
  if (!area) return;

  // 🖥️ ប្រើ w-full max-w-[1600px] ដើម្បីឱ្យពេញអេក្រង់កុំព្យូទ័រស្មើស្អាត
  area.innerHTML = '<div class="w-full max-w-[1600px] mx-auto space-y-3.5 px-1 sm:px-2">' +
    // ជួរខាងលើ៖ កត់ត្រាចំណាយ (ឆ្វេង ៥ ភាគ) + ប្រវត្តិចំណាយ (ស្តាំ ៧ ភាគ) លើ PC ធំ
    '<div class="grid grid-cols-1 lg:grid-cols-12 gap-3.5 items-start">' +
      
      // កាតទី ១៖ ទម្រង់កត់ត្រាការចំណាយ (lg:col-span-5)
      '<div class="lg:col-span-5 card border-t-4 border-red-500 shadow-xl p-4 sm:p-5 mb-0 bg-white">' +
        '<h2 class="font-extrabold text-red-900 text-xs sm:text-base mb-3 flex items-center gap-2">' +
          '<i class="fas fa-money-bill-wave text-red-600"></i>កត់ត្រាការចំណាយប្រចាំថ្ងៃ' +
        '</h2>' +
        '<div class="space-y-2.5">' +
          '<div>' +
            '<div class="flex justify-between items-center mb-0.5">' +
              '<label class="text-[9.5px] font-bold text-gray-500 uppercase">ប្រភេទការចំណាយ (*)</label>' +
              '<div class="flex items-center gap-1">' +
                '<button type="button" onclick="promptAddExpenseCategory()" class="px-2 py-0.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-300 rounded-lg text-[10px] font-black active:scale-95 transition flex items-center gap-1">' +
                  '<i class="fas fa-plus"></i> បន្ថែមឈ្មោះថ្មី' +
                '</button>' +
                '<button type="button" id="btnDelCustomExpCat" onclick="deleteSelectedCustomExpenseCategory()" class="hidden px-2 py-0.5 bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 rounded-lg text-[10px] font-black active:scale-95 transition" title="លុបឈ្មោះចំណាយនេះ">' +
                  '<i class="fas fa-trash-can"></i>' +
                '</button>' +
              '</div>' +
            '</div>' +
            '<select id="exp_cat" onchange="onExpenseCategoryChange()" class="font-bold border p-2 rounded-xl w-full text-xs sm:text-sm bg-white outline-none focus:border-red-500">' +
              '<option value="ថ្លៃប្រេងសាំង (ឡាន/ម៉ូតូ)">⛽ ថ្លៃប្រេងសាំង (ឡាន/ម៉ូតូដឹកទឹក)</option>' +
              '<option value="ថ្លៃអគ្គិសនី & ទឹក">⚡ ថ្លៃអគ្គិសនី & ទឹក</option>' +
              '<option value="ថ្លៃជួសជុលម៉ាស៊ីន">🔧 ថ្លៃជួសជុលម៉ាស៊ីនចម្រោះ / បរិក្ខារ</option>' +
              '<option value="ថ្លៃគម្របធុង & ផ្លាកសញ្ញា">🏷️ ថ្លៃគម្របធុង, ផ្លាកសញ្ញា, ថង់</option>' +
              '<option value="ថ្លៃបាយទឹកបុគ្គលិក">🍚 ថ្លៃម្ហូបអាហារ / បាយទឹកបុគ្គលិក</option>' +
              '<option value="ទូទាត់ថ្លៃដើមដេប៉ូដៃគូ">🏬 ទូទាត់ថ្លៃដើមដេប៉ូដៃគូ</option>' +
              '<option value="ចំណាយផ្សេងៗ">📦 ចំណាយផ្សេងៗ...</option>' +
            '</select>' +
          '</div>' +
          '<div class="grid grid-cols-2 gap-2">' +
            '<div>' +
              '<label class="text-[9.5px] font-black text-red-700 uppercase block mb-0.5">ចំនួនទឹកប្រាក់ (*)</label>' +
              '<input type="number" id="exp_amt" placeholder="ឧ៖ 20000" class="font-black text-red-700 border-2 border-red-200 focus:border-red-500 p-2 rounded-xl w-full text-xs sm:text-sm text-center outline-none">' +
            '</div>' +
            '<div>' +
              '<label class="text-[9.5px] font-bold text-gray-500 uppercase block mb-0.5">រូបិយប័ណ្ណ</label>' +
              '<select id="exp_curr" class="font-bold border p-2 rounded-xl w-full text-xs sm:text-sm bg-white outline-none">' +
                '<option value="KHR">KHR (៛) - រៀល</option>' +
                '<option value="THB">THB (฿) - បាត</option>' +
                '<option value="USD">USD ($) - ដុល្លារ</option>' +
              '</select>' +
            '</div>' +
          '</div>' +
          '<div>' +
            '<label class="text-[9.5px] font-bold text-gray-500 uppercase block mb-0.5">ចំណាំលម្អិតបន្ថែម (បើមាន)</label>' +
            '<input type="text" id="exp_note" placeholder="ឧ៖ ចាក់សាំងម៉ូតូដឹកជញ្ជូន ឬ ទិញម្ហូប..." class="border p-2 rounded-xl w-full text-xs outline-none focus:border-red-500 bg-slate-50 focus:bg-white">' +
          '</div>' +
          '<button onclick="submitExpenseToSupabase()" id="btnSaveExpenseAction" class="btn-green bg-red-600 hover:bg-red-700 py-2.5 sm:py-3 text-xs sm:text-sm font-bold shadow-md">' +
            'រក្សាទុកការចំណាយ (Save Expense)' +
          '</button>' +
        '</div>' +
      '</div>' +

      // កាតទី ២៖ ប្រវត្តិការចំណាយ (lg:col-span-7)
      '<div class="lg:col-span-7 card border-t-4 border-gray-700 shadow-xl p-4 sm:p-5 mb-0 bg-white">' +
        '<h3 class="font-bold text-gray-800 text-xs sm:text-sm mb-2.5 flex items-center gap-1.5">' +
          '<i class="fas fa-history text-blue-600"></i>ប្រវត្តិការចំណាយថ្មីៗ' +
        '</h3>' +
        '<div class="overflow-x-auto max-h-96 overflow-y-auto rounded-xl border border-gray-200 shadow-inner">' +
          '<table class="w-full text-left text-xs border-collapse">' +
            '<thead class="sticky top-0 bg-gray-100 text-gray-700 font-bold border-b z-10 shadow-xs">' +
              '<tr>' +
                '<th class="p-2 sm:p-2.5 text-center w-24">កាលបរិច្ឆេទ</th>' +
                '<th class="p-2 sm:p-2.5">ប្រភេទចំណាយ / ចំណាំ</th>' +
                '<th class="p-2 sm:p-2.5 text-right w-28">ចំនួនទឹកប្រាក់</th>' +
                '<th class="p-2 sm:p-2.5 text-center w-14">លុប</th>' +
              '</tr>' +
            '</thead>' +
            '<tbody id="expTableBody"></tbody>' +
          '</table>' +
        '</div>' +
      '</div>' +

    '</div>' +
  '</div>';

  initExpenseCategoriesDropdown();
  fetchExpensesHistory();
}

var CORE_EXPENSE_CATEGORIES = [
  { value: 'ថ្លៃប្រេងសាំង (ឡាន/ម៉ូតូ)', label: '⛽ ថ្លៃប្រេងសាំង (ឡាន/ម៉ូតូដឹកទឹក)' },
  { value: 'ថ្លៃអគ្គិសនី & ទឹក', label: '⚡ ថ្លៃអគ្គិសនី & ទឹក' },
  { value: 'ថ្លៃជួសជុលម៉ាស៊ីន', label: '🔧 ថ្លៃជួសជុលម៉ាស៊ីនចម្រោះ / បរិក្ខារ' },
  { value: 'ថ្លៃគម្របធុង & ផ្លាកសញ្ញា', label: '🏷️ ថ្លៃគម្របធុង, ផ្លាកសញ្ញា, ថង់' },
  { value: 'ថ្លៃបាយទឹកបុគ្គលិក', label: '🍚 ថ្លៃម្ហូបអាហារ / បាយទឹកបុគ្គលិក' },
  { value: 'ទូទាត់ថ្លៃដើមដេប៉ូដៃគូ', label: '🏬 ទូទាត់ថ្លៃដើមដេប៉ូដៃគូ' },
  { value: 'ចំណាយផ្សេងៗ', label: '📦 ចំណាយផ្សេងៗ...' }
];
var customExpenseCategories = [];

async function loadExpenseCategoriesFromSupabase() {
  try {
    const { data, error } = await supabaseClient
      .from('settings')
      .select('value')
      .eq('key', 'Store_Expense_Categories')
      .maybeSingle();
    if (error) throw error;
    if (data && data.value) {
      var parsed = JSON.parse(data.value);
      if (Array.isArray(parsed)) {
        customExpenseCategories = parsed.filter(function(item) { return typeof item === 'string' && item.trim() !== ''; });
      }
    }
  } catch(e) {
    console.warn("Expense categories load warning:", e);
  }
}

function populateExpenseCategoryDropdown(selectedVal) {
  var sel = document.getElementById('exp_cat');
  if (!sel) return;
  var curVal = selectedVal || sel.value || CORE_EXPENSE_CATEGORIES[0].value;
  var esc = function(s) {
    return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  };

  var html = '';
  CORE_EXPENSE_CATEGORIES.forEach(function(c) {
    html += '<option value="' + esc(c.value) + '">' + esc(c.label) + '</option>';
  });
  customExpenseCategories.forEach(function(name) {
    html += '<option value="' + esc(name) + '">📌 ' + esc(name) + '</option>';
  });

  sel.innerHTML = html;
  var exists = CORE_EXPENSE_CATEGORIES.some(function(c) { return c.value === curVal; }) || customExpenseCategories.indexOf(curVal) !== -1;
  sel.value = exists ? curVal : CORE_EXPENSE_CATEGORIES[0].value;
  onExpenseCategoryChange();
}

function onExpenseCategoryChange() {
  var sel = document.getElementById('exp_cat');
  var delBtn = document.getElementById('btnDelCustomExpCat');
  if (!sel || !delBtn) return;
  var val = sel.value;
  var isCustom = customExpenseCategories.indexOf(val) !== -1 && !CORE_EXPENSE_CATEGORIES.some(function(c) { return c.value === val; });
  if (isCustom) delBtn.classList.remove('hidden');
  else delBtn.classList.add('hidden');
}

async function initExpenseCategoriesDropdown() {
  populateExpenseCategoryDropdown();
  await loadExpenseCategoriesFromSupabase();
  populateExpenseCategoryDropdown();
}

async function promptAddExpenseCategory() {
  var newName = await kcPrompt({
    title: "បន្ថែមឈ្មោះចំណាយថ្មី",
    message: "សូមវាយឈ្មោះប្រភេទចំណាយថ្មី (ឧ៖ ថ្លៃឈ្នួលផ្ទះ, ថ្លៃអ៊ីនធឺណិត, ថ្លៃទឹកកក...)៖",
    defaultValue: "",
    confirmText: "រក្សាទុកឈ្មោះថ្មី",
    inputType: "text"
  });

  if (newName === null) return;
  var cleanName = String(newName).trim();
  if (!cleanName) {
    showToast("សូមបញ្ចូលឈ្មោះចំណាយ!", "error");
    return;
  }

  var existsInCore = CORE_EXPENSE_CATEGORIES.some(function(c) { return c.value.toLowerCase() === cleanName.toLowerCase(); });
  var existsInCustom = customExpenseCategories.some(function(c) { return c.toLowerCase() === cleanName.toLowerCase(); });
  if (existsInCore || existsInCustom) {
    var matchedVal = existsInCore
      ? CORE_EXPENSE_CATEGORIES.find(function(c) { return c.value.toLowerCase() === cleanName.toLowerCase(); }).value
      : customExpenseCategories.find(function(c) { return c.toLowerCase() === cleanName.toLowerCase(); });
    populateExpenseCategoryDropdown(matchedVal);
    showToast("ឈ្មោះចំណាយ [" + matchedVal + "] មានក្នុងបញ្ជីរួចហើយ!", "info");
    return;
  }

  customExpenseCategories.push(cleanName);
  try {
    const { error } = await supabaseClient.from('settings').upsert([
      { key: 'Store_Expense_Categories', value: JSON.stringify(customExpenseCategories) }
    ]);
    if (error) throw error;

    populateExpenseCategoryDropdown(cleanName);
    showToast("បានបន្ថែម និងរក្សាទុកឈ្មោះចំណាយ [" + cleanName + "] ជោគជ័យ!", "success");
  } catch(err) {
    customExpenseCategories = customExpenseCategories.filter(function(c) { return c !== cleanName; });
    showToast("កំហុសរក្សាទុក៖ " + err.message, "error");
  }
}

async function deleteSelectedCustomExpenseCategory() {
  var sel = document.getElementById('exp_cat');
  if (!sel) return;
  var val = sel.value;
  if (customExpenseCategories.indexOf(val) === -1) return;

  var ok = await kcConfirm({
    title: "លុបឈ្មោះចំណាយថ្មី",
    message: "តើអ្នកចង់លុបឈ្មោះចំណាយ [" + val + "] ចេញពីបញ្ជីជម្រើសមែនទេ? (ទិន្នន័យចំណាយចាស់ៗដែលបានកត់ត្រារួចមិនបាត់បង់ឡើយ)",
    type: "danger",
    confirmText: "យល់ព្រមលុប"
  });
  if (!ok) return;

  var prevList = customExpenseCategories.slice();
  customExpenseCategories = customExpenseCategories.filter(function(c) { return c !== val; });
  try {
    const { error } = await supabaseClient.from('settings').upsert([
      { key: 'Store_Expense_Categories', value: JSON.stringify(customExpenseCategories) }
    ]);
    if (error) throw error;

    populateExpenseCategoryDropdown(CORE_EXPENSE_CATEGORIES[0].value);
    showToast("បានលុបឈ្មោះចំណាយ [" + val + "] ចេញពីបញ្ជីជោគជ័យ!", "success");
  } catch(err) {
    customExpenseCategories = prevList;
    showToast("កំហុស៖ " + err.message, "error");
  }
}

async function fetchExpensesHistory() {
  var tbody = document.getElementById('expTableBody');
  if (!tbody) return;

  var tableEl = tbody.closest('table');
  if (tableEl) {
    tableEl.style.minWidth = "550px"; // ការពារកុំឱ្យធ្លាក់ជួរលើទូរស័ព្ទ
  }

  tbody.innerHTML = '<tr><td colspan="4" class="p-4 text-center text-gray-400 italic"><i class="fas fa-spinner fa-spin mr-1 text-red-600"></i> កំពុងទាញទិន្នន័យ...</td></tr>';

  try {
    const { data: list, error } = await supabaseClient
      .from('expenses')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(30);

    if (error) throw error;

    if (!list || list.length === 0) {
      tbody.innerHTML = '<tr><td colspan="4" class="p-6 text-center text-gray-400 italic">មិនទាន់មានទិន្នន័យចំណាយនៅឡើយ</td></tr>';
      return;
    }

    var html = '';
    list.forEach(function(item) {
      var dateStr = new Date(item.created_at).toLocaleString('km-KH', { dateStyle: 'short', timeStyle: 'short' });
      var currSymbol = item.currency === 'USD' ? '$' : (item.currency === 'THB' ? '฿' : '៛');

      html += '<tr class="border-b hover:bg-gray-50 transition">' +
        '<td class="p-2 sm:p-2.5 text-gray-500 text-[10px] text-center whitespace-nowrap">' + dateStr + '</td>' +
        '<td class="p-2 sm:p-2.5 font-bold text-gray-800">' +
          item.category + 
          (item.note ? '<br><small class="text-gray-400 font-normal text-[10px]">' + item.note + '</small>' : '') + 
        '</td>' +
        '<td class="p-2 sm:p-2.5 text-right font-black text-red-700 whitespace-nowrap">' + 
          currSymbol + ' ' + Number(item.amount).toLocaleString() + 
        '</td>' +
        '<td class="p-2 sm:p-2.5 text-center whitespace-nowrap">' +
          '<button onclick="delExpenseFromSupabase(\'' + item.expense_id + '\', ' + item.amount + ', \'' + item.category.replace(/'/g, "\\'") + '\')" class="p-1.5 bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 rounded-lg text-xs active:scale-90 transition" title="លុបចំណាយនេះ">' +
            '<i class="fas fa-trash-can"></i>' +
          '</button>' +
        '</td>' +
      '</tr>';
    });
    tbody.innerHTML = html;
  } catch(e) {
    tbody.innerHTML = '<tr><td colspan="4" class="p-4 text-center text-red-500 font-bold">កំហុសទាញទិន្នន័យ៖ ' + e.message + '</td></tr>';
  }
}

async function submitExpenseToSupabase() {
  var catInp = document.getElementById('exp_cat');
  var amtInp = document.getElementById('exp_amt');
  var currInp = document.getElementById('exp_curr');
  var noteInp = document.getElementById('exp_note');

  var cat = catInp ? catInp.value : 'ចំណាយផ្សេងៗ';
  var amt = parseFloat(amtInp ? amtInp.value || 0 : 0);
  var curr = currInp ? currInp.value : 'KHR';
  var note = noteInp ? noteInp.value.trim() : '';

  // ⚠️ ប្រើ kcAlert បញ្ជាក់ពេលខ្វះចំនួនទឹកប្រាក់
  if (amt <= 0) {
    if (typeof kcAlert === 'function') {
      await kcAlert({
        title: "ខ្វះទឹកប្រាក់",
        message: "សូមបញ្ចូលចំនួនទឹកប្រាក់ចំណាយធំជាង ០!",
        type: "warning"
      });
    } else {
      showToast("សូមបញ្ចូលចំនួនទឹកប្រាក់ធំជាង ០!", "error");
    }
    if (amtInp) amtInp.focus();
    return;
  }

  var btn = document.getElementById('btnSaveExpenseAction');
  if (btn) {
    btn.disabled = true;
    btn.innerHTML = '<i class="fas fa-spinner fa-spin mr-1"></i> កំពុងរក្សាទុក...';
  }

  try {
    const { error } = await supabaseClient.from('expenses').insert([{
      expense_id: "EXP-" + new Date().getTime(),
      category: cat,
      amount: amt,
      currency: curr,
      note: note,
      admin_name: currentUser.fullName || "Admin"
    }]);

    if (error) throw error;

    if (amtInp) amtInp.value = "";
    if (noteInp) noteInp.value = "";

    // 🎉 ប្រើ kcAlert ជូនដំណឹងជោគជ័យ
    if (typeof kcAlert === 'function') {
      await kcAlert({
        title: "កត់ត្រាជោគជ័យ! 🎉",
        message: "បានកត់ត្រាការចំណាយ [" + cat + "] ចំនួន " + Number(amt).toLocaleString() + " " + curr + " រួចរាល់!",
        type: "success"
      });
    } else {
      showToast("បានកត់ត្រាការចំណាយជោគជ័យ!", "success");
    }

    fetchExpensesHistory();

  } catch(err) {
    if (typeof kcAlert === 'function') {
      await kcAlert({ title: "កំហុស", message: err.message, type: "danger" });
    } else {
      showToast("កំហុស៖ " + err.message, "error");
    }
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.innerText = "រក្សាទុកការចំណាយ (Save Expense)";
    }
  }
}

async function delExpenseFromSupabase(id, amt, cat) {
  // 🌟 ប្រើប្រអប់ kcConfirm ប្រភេទ Danger ពណ៌ក្រហម ការពារកុំឱ្យច្រឡំដៃលុប
  var ok = await kcConfirm({
    title: "បញ្ជាក់ការលុបចំណាយ",
    message: "តើអ្នកពិតជាចង់លុបកំណត់ត្រាចំណាយ [" + (cat || "ចំណាយ") + "] ចំនួន " + Number(amt || 0).toLocaleString() + " នេះមែនទេ? សកម្មភាពនេះមិនអាចត្រឡប់វិញបានឡើយ។",
    type: "danger",
    confirmText: "យល់ព្រមលុប"
  });

  if (!ok) return;

  try {
    const { error } = await supabaseClient
      .from('expenses')
      .delete()
      .eq('expense_id', id);

    if (error) throw error;

    // 🎉 ជូនដំណឹងតាម kcAlert ជោគជ័យ
    if (typeof kcAlert === 'function') {
      await kcAlert({
        title: "បានលុបជោគជ័យ!",
        message: "កំណត់ត្រាចំណាយត្រូវបានលុបចេញពីប្រព័ន្ធរួចរាល់។",
        type: "success"
      });
    } else {
      showToast("បានលុបការចំណាយជោគជ័យ!", "success");
    }

    fetchExpensesHistory();

  } catch(err) {
    if (typeof kcAlert === 'function') {
      await kcAlert({ title: "កំហុស", message: err.message, type: "danger" });
    } else {
      showToast("កំហុស៖ " + err.message, "error");
    }
  }
}

// ==========================================
// 👥 ៤. គ្រប់គ្រងគណនី & តម្លៃពិសេស (ពេញលេញ ១០០% - កែចំណងជើង និងប៊ូតុងបោះបង់)
// ==========================================
function renderCustomersModule() {
  var area = document.getElementById('contentArea');
  if (!area) return;
  editingCustomerId = null;
  
  // ១. បញ្ជីឈ្មោះម៉ូយទាំងអស់
  var custOptions = '<option value="">-- រើសអតិថិជន / ម៉ូយ --</option>';
  (allCustomers || []).forEach(function(c) {
    if (c.role !== 'Admin' && c.full_name !== 'Walk-in') {
      var tag = (c.type === 'Monthly') ? ' [ប្រចាំខែ]' : (c.type === 'Retail' ? ' [Online តាមផ្ទះ]' : ' [អ្នកលក់បន្ត]');
      custOptions += '<option value="' + c.full_name + '">' + c.full_name + tag + '</option>';
    }
  });

  // ២. បញ្ជីទំនិញ
  var prodOptions = '<option value="">-- រើសទំនិញ --</option>';
  (allProducts || []).forEach(function(p) {
    prodOptions += '<option value="' + p.name + '">' + p.name + '</option>';
  });

  // ៣. បញ្ជីឈ្មោះមេ (សម្រាប់កូនចៅដកទឹកជំនួសមេ)
  var bossOptions = '<option value="">-- ជ្រើសរើសពីបញ្ជីអ្នកលក់បន្ត (Reseller) ឬវាយខាងក្រោម --</option>';
  (allCustomers || []).forEach(function(c) {
    var isReseller = (c.type === 'Regular' || c.role === 'Customer') && c.type !== 'Monthly' && c.type !== 'Retail' && c.role !== 'Admin' && c.full_name !== 'Walk-in';
    if (isReseller) {
      bossOptions += '<option value="' + c.full_name + '">' + c.full_name + ' [អ្នកលក់បន្ត]</option>';
    }
  });

  // ៤. បញ្ជីអតិថិជនប្រចាំខែ Monthly
  var monthlyCustOptions = '<option value="">-- រើសអតិថិជនប្រចាំខែ (Monthly) --</option>';
  var monthlyCount = 0;
  (allCustomers || []).forEach(function(c) {
    if (c.type === 'Monthly' && c.role !== 'Admin') {
      monthlyCustOptions += '<option value="' + c.full_name + '">' + c.full_name + ' [ប្រចាំខែ]</option>';
      monthlyCount++;
    }
  });
  if (monthlyCount === 0) {
    monthlyCustOptions = '<option value="">-- មិនទាន់មានអតិថិជន Monthly ទេ (សូមបង្កើតខាងលើ) --</option>';
  }

  // 🖥️ ប្រើ w-full max-w-[1600px] ដើម្បីឱ្យពេញអេក្រង់កុំព្យូទ័រស្មើស្អាត
  area.innerHTML = '<div class="w-full max-w-[1600px] mx-auto space-y-3.5 px-1 sm:px-2">' +
    
    // ជួរខាងលើ៖ បង្កើតគណនី (ឆ្វេង ៦ ភាគ) + កំណត់តម្លៃកុងត្រា (ស្តាំ ៦ ភាគ) លើ PC ធំ
    '<div class="grid grid-cols-1 lg:grid-cols-2 gap-3.5 items-start">' +
      
      // កាតទី ១៖ ទម្រង់បង្កើត & កែប្រែគណនី (Admin / អ្នកដឹក / ម៉ូយ)
      '<div class="card border-t-4 border-blue-600 shadow-xl p-4 sm:p-5 mb-0 bg-white">' +
        '<div class="flex justify-between items-center mb-3 border-b pb-2">' +
          '<h2 id="custFormTitle" class="font-extrabold text-blue-900 text-xs sm:text-base flex items-center gap-1.5">' +
            '<i class="fas fa-user-plus text-blue-600"></i>បង្កើតគណនី Admin / អ្នកដឹក / អតិថិជន' +
          '</h2>' +
          '<button type="button" id="btnCancelEditCust" onclick="cancelEditCustomer()" class="text-xs font-bold text-gray-500 hover:text-red-600 hidden">' +
            '<i class="fas fa-times mr-1"></i>បោះបង់ការកែប្រែ' +
          '</button>' +
        '</div>' +
        '<div class="space-y-2.5">' +
          '<div>' +
            '<label class="text-[9.5px] font-bold text-gray-500 uppercase block mb-0.5">ប្រភេទគណនីដែលត្រូវបង្កើត</label>' +
            '<select id="mem_role_type" onchange="toggleCustTypeFields()" class="font-bold border-2 border-blue-200 p-2 rounded-xl w-full bg-white text-xs sm:text-sm outline-none">' +
              '<option value="MONTHLY">🏢 អតិថិជនប្រចាំខែ (Monthly - គ្មាន Login, Admin បញ្ចូលឱ្យ)</option>' +
              '<option value="RESELLER">🚚 អតិថិជនប្រចាំ - អ្នកលក់បន្ត (Reseller - មាន Login)</option>' +
              '<option value="DRIVER">🛵 កូនចៅ/អ្នកដឹក (Driver - ដកទឹកជំនួសមេ)</option>' +
              '<option value="COMPANY_DRIVER">🚚 អ្នកដឹកជញ្ជូនរោងចក្រ (Company Driver)</option>' +
              '<option value="SELLER">🛒 បុគ្គលិកលក់នៅកន្លែង (Seller / Cashier)</option>' +
              '<option value="ADMIN">👑 Admin អ្នកគ្រប់គ្រង (Admin)</option>' +
            '</select>' +
          '</div>' +
          '<div class="grid grid-cols-2 gap-2">' +
            '<input type="text" id="mem_name" placeholder="*ឈ្មោះពេញ (ឧ៖ ក្រុមហ៊ុន A ឬ តារា)" class="font-bold border p-2 rounded-xl text-xs sm:text-sm outline-none focus:border-blue-500">' +
            '<input type="text" id="mem_phone" placeholder="លេខទូរស័ព្ទ (បើមាន)" class="border p-2 rounded-xl text-xs sm:text-sm outline-none focus:border-blue-500 font-mono">' +
          '</div>' +
          '<div id="driverBossContainer" class="p-2.5 bg-amber-50 rounded-2xl border border-amber-300 space-y-1 hidden">' +
            '<label class="text-[9.5px] font-black text-amber-950 uppercase block">ឈ្មោះមេ (អ្នកលក់បន្តដែលកូនចៅនេះមកដកទឹកជំនួស) *</label>' +
            '<select id="mem_boss_select" onchange="document.getElementById(\'mem_boss_custom\').value=this.value" class="font-bold text-amber-950 border border-amber-300 bg-white rounded-xl p-1.5 w-full text-xs">' +
              bossOptions +
            '</select>' +
            '<input type="text" id="mem_boss_custom" placeholder="ឬវាយឈ្មោះមេនៅទីនេះ (បើមិនទាន់មានក្នុងបញ្ជី)..." class="font-bold border border-amber-300 bg-white rounded-xl p-1.5 w-full text-xs">' +
          '</div>' +
          '<div id="loginCredsContainer" class="grid grid-cols-2 gap-2 p-2.5 bg-blue-50/60 rounded-2xl border border-blue-200 hidden">' +
            '<div>' +
              '<label class="text-[9px] font-bold text-blue-900 uppercase block mb-0.5">Username ចូលប្រើ *</label>' +
              '<input type="text" id="mem_user" placeholder="ឧ៖ user123" class="font-bold border p-1.5 rounded-xl w-full bg-white text-xs">' +
            '</div>' +
            '<div>' +
              '<label class="text-[9px] font-bold text-blue-900 uppercase block mb-0.5">Password លេខសម្ងាត់ *</label>' +
              '<input type="text" id="mem_pass" placeholder="លេខសម្ងាត់" class="font-bold border p-1.5 rounded-xl w-full bg-white text-xs">' +
            '</div>' +
          '</div>' +
          '<button onclick="saveUserToSupabase()" id="btnSaveUserAction" class="btn-green shadow-lg py-2.5 text-xs sm:text-sm font-bold">' +
            'រក្សាទុកគណនី (Save Account)' +
          '</button>' +
        '</div>' +
      '</div>' +

      // កាត ២៖ កំណត់តម្លៃពិសេសសម្រាប់អតិថិជន Monthly
      '<div class="card border-t-4 border-orange-500 shadow-xl p-4 sm:p-5 mb-0 bg-white">' +
        '<h3 class="font-extrabold text-orange-900 text-xs sm:text-base mb-1 flex items-center gap-1.5">' +
          '<i class="fas fa-tags text-orange-600"></i>កំណត់តម្លៃកុងត្រាសម្រាប់ម៉ូយប្រចាំខែ (Contract Prices)' +
        '</h3>' +
        '<p class="text-[10px] text-gray-500 mb-2.5 leading-relaxed">' +
          '💡 <b>ចំណាំ៖</b> កំណត់មុខទំនិញ និងតម្លៃនៅទីនេះ ដើម្បីឱ្យទំនិញនោះបង្ហាញ និងចាក់សោរតម្លៃពេលលក់ឱ្យគាត់។' +
        '</p>' +
        '<div class="space-y-2.5">' +
          '<div>' +
            '<label class="text-[9.5px] font-bold text-gray-500 uppercase block mb-0.5">១. ជ្រើសរើសម៉ូយប្រចាំខែ (Monthly)</label>' +
            '<select id="spCustSelect" class="w-full font-bold border p-2 rounded-xl bg-white text-blue-950 text-xs sm:text-sm outline-none">' + monthlyCustOptions + '</select>' +
          '</div>' +
          '<div class="grid grid-cols-2 gap-2">' +
            '<div>' +
              '<label class="text-[9.5px] font-bold text-gray-500 uppercase block mb-0.5">២. ជ្រើសរើសទំនិញ</label>' +
              '<select id="spProdSelect" class="font-bold border p-2 rounded-xl bg-white w-full text-xs sm:text-sm outline-none">' + prodOptions + '</select>' +
            '</div>' +
            '<div>' +
              '<label class="text-[9.5px] font-bold text-gray-500 uppercase block mb-0.5">៣. តម្លៃពិសេស (៛)</label>' +
              '<input type="number" id="spPriceInput" placeholder="ឧ៖ ៥០០" class="font-black text-orange-700 border p-2 rounded-xl text-center w-full text-xs sm:text-sm outline-none">' +
            '</div>' +
          '</div>' +
          '<button onclick="saveSpecialPriceToSupabase()" class="btn-green bg-orange-600 hover:bg-orange-700 py-2.5 text-xs sm:text-sm font-bold shadow-md">' +
            'រក្សាទុកតម្លៃពិសេស (Save Price)' +
          '</button>' +
        '</div>' +
      '</div>' +

    '</div>' + // បិទ grid ខាងលើ

    // កាត ៣៖ តារាងតម្លៃពិសេសដែលបានកំណត់
    '<div class="card border-t-4 border-orange-400 shadow-lg p-4 sm:p-5 mb-0 bg-white">' +
      '<h4 class="font-bold text-gray-800 text-xs sm:text-sm mb-2 flex items-center gap-1.5">' +
        '<i class="fas fa-list-check text-orange-600"></i>បញ្ជីតម្លៃកុងត្រាដែលបានកំណត់' +
      '</h4>' +
      '<div class="overflow-x-auto max-h-56 overflow-y-auto rounded-xl border border-gray-100">' +
        '<table class="w-full text-left text-xs border-collapse">' +
          '<thead class="sticky top-0 bg-gray-100 text-gray-700 font-bold border-b z-10">' +
            '<tr><th class="p-2 sm:p-2.5">អតិថិជន</th><th class="p-2 sm:p-2.5">មុខទំនិញ</th><th class="p-2 sm:p-2.5 text-right">តម្លៃពិសេស</th><th class="p-2 sm:p-2.5 text-center w-14">លុប</th></tr>' +
          '</thead>' +
          '<tbody id="specialPricesTableBody"></tbody>' +
        '</table>' +
      '</div>' +
    '</div>' +

    // កាត ៤៖ បញ្ជីគណនីទាំងអស់ (Full Width Table)
    '<div class="card border-t-4 border-gray-700 shadow-xl p-4 sm:p-5 mb-0 space-y-3 bg-white">' +
      '<div class="flex justify-between items-center">' +
        '<h3 class="font-bold text-gray-800 text-xs sm:text-sm flex items-center gap-1.5">' +
          '<i class="fas fa-users text-blue-600"></i>បញ្ជីគណនីទាំងអស់' +
        '</h3>' +
        '<span id="userTotalCountBadge" class="text-xs font-black bg-blue-100 text-blue-900 px-2.5 py-0.5 rounded-full">0 នាក់</span>' +
      '</div>' +
      '<div class="relative">' +
        '<input type="text" id="custModuleSearchInp" oninput="filterUsersModuleTable()" placeholder="🔍 វាយឈ្មោះ, លេខទូរស័ព្ទ ឬ Username ដើម្បីស្វែងរកភ្លាមៗ..." class="w-full border-2 border-gray-200 rounded-xl p-2.5 pl-9 outline-none focus:border-blue-500 font-bold text-xs bg-slate-50 focus:bg-white">' +
        '<i class="fas fa-search absolute left-3 top-3.5 text-gray-400 text-xs pointer-events-none"></i>' +
      '</div>' +
      '<div class="flex flex-wrap gap-1 text-xs">' +
        '<button type="button" onclick="switchUserTab(\'ALL\')" id="uTab_ALL" class="px-2.5 py-1.5 rounded-xl font-bold bg-blue-700 text-white shadow-2xs active:scale-95 transition">ទាំងអស់</button>' +
        '<button type="button" onclick="switchUserTab(\'RESELLER\')" id="uTab_RESELLER" class="px-2.5 py-1.5 rounded-xl font-bold bg-white text-gray-700 border hover:bg-gray-50 active:scale-95 transition">🚚 អ្នកលក់បន្ត</button>' +
        '<button type="button" onclick="switchUserTab(\'MONTHLY\')" id="uTab_MONTHLY" class="px-2.5 py-1.5 rounded-xl font-bold bg-white text-gray-700 border hover:bg-gray-50 active:scale-95 transition">🏢 ប្រចាំខែ</button>' +
        '<button type="button" onclick="switchUserTab(\'RETAIL\')" id="uTab_RETAIL" class="px-2.5 py-1.5 rounded-xl font-bold bg-white text-emerald-800 border border-emerald-300 hover:bg-emerald-50 active:scale-95 transition">🌐 ភ្ញៀវ Online</button>' +
        '<button type="button" onclick="switchUserTab(\'DRIVER\')" id="uTab_DRIVER" class="px-2.5 py-1.5 rounded-xl font-bold bg-white text-gray-700 border hover:bg-gray-50 active:scale-95 transition">🛵 អ្នកដឹក</button>' +
        '<button type="button" onclick="switchUserTab(\'STAFF\')" id="uTab_STAFF" class="px-2.5 py-1.5 rounded-xl font-bold bg-white text-gray-700 border hover:bg-gray-50 active:scale-95 transition">👑 Staff/Admin</button>' +
      '</div>' +
      '<div class="overflow-x-auto max-h-[450px] overflow-y-auto rounded-xl border border-gray-200 shadow-inner">' +
        '<table class="w-full text-left text-xs border-collapse">' +
          '<thead class="sticky top-0 bg-gray-100 text-gray-700 font-bold border-b z-10 shadow-2xs">' +
            '<tr>' +
              '<th class="p-2 sm:p-2.5">ឈ្មោះ / ទូរស័ព្ទ</th>' +
              '<th class="p-2 sm:p-2.5">ព័ត៌មានគណនី (Login)</th>' +
              '<th class="p-2 sm:p-2.5 text-center">តួនាទី / ប្រភេទ</th>' +
              '<th class="p-2 sm:p-2.5 text-center w-28">សកម្មភាព</th>' +
            '</tr>' +
          '</thead>' +
          '<tbody id="usersModuleTableBody"></tbody>' +
        '</table>' +
      '</div>' +
    '</div>' +

  '</div>';

  toggleCustTypeFields();
  fetchUsersModuleTable();
  fetchSpecialPricesTable();
}

// ✏️ មុខងាររៀបចំកែប្រែគណនី (ទាញទិន្នន័យឡើងប្រអប់ខាងលើ)
function prepareEditCustomer(id) {
  var u = cachedUsersModuleList.find(item => item.id == id);
  if (!u) return;
  editingCustomerId = u.id;

  var titleEl = document.getElementById('custFormTitle');
  var btnCancel = document.getElementById('btnCancelEditCust');
  var btnSave = document.getElementById('btnSaveUserAction');

  if (titleEl) titleEl.innerHTML = '<i class="fas fa-user-pen text-amber-600"></i>កែប្រែគណនី៖ ' + u.full_name;
  if (btnCancel) btnCancel.classList.remove('hidden');
  if (btnSave) {
    btnSave.innerText = 'ធ្វើបច្ចុប្បន្នភាពគណនី (Update Account)';
    btnSave.className = 'btn-green bg-amber-600 hover:bg-amber-700 py-3 text-sm font-bold shadow-md';
  }

  // បំពេញឈ្មោះ & លេខទូរស័ព្ទ
  document.getElementById('mem_name').value = u.full_name || '';
  document.getElementById('mem_phone').value = u.phone || '';

  // កំណត់ប្រភេទគណនី
  var roleSel = document.getElementById('mem_role_type');
  if (u.type === 'Monthly') roleSel.value = 'MONTHLY';
  else if (u.type === 'CompanyDriver') roleSel.value = 'COMPANY_DRIVER';
  else if (u.role === 'Driver') roleSel.value = 'DRIVER';
  else if (u.role === 'Seller') roleSel.value = 'SELLER';
  else if (u.role === 'Admin') roleSel.value = 'ADMIN';
  else roleSel.value = 'RESELLER';

  toggleCustTypeFields();

  // បំពេញកូនចៅមេ & ព័ត៌មាន Login
  if (u.role === 'Driver') {
    var bossInp = document.getElementById('mem_boss_custom');
    if (bossInp) bossInp.value = u.linked_boss || '';
  }

  var userInp = document.getElementById('mem_user');
  var passInp = document.getElementById('mem_pass');
  if (userInp) userInp.value = u.username || '';
  if (passInp) passInp.value = u.password || '';

  window.scrollTo({ top: 0, behavior: 'smooth' });
}

// ❌ មុខងារបោះបង់ការកែប្រែគណនី
function cancelEditCustomer() {
  editingCustomerId = null;
  var titleEl = document.getElementById('custFormTitle');
  var btnCancel = document.getElementById('btnCancelEditCust');
  var btnSave = document.getElementById('btnSaveUserAction');

  if (titleEl) titleEl.innerHTML = '<i class="fas fa-user-plus text-blue-600"></i>បង្កើតគណនី Admin / អ្នកដឹក / អតិថិជន';
  if (btnCancel) btnCancel.classList.add('hidden');
  if (btnSave) {
    btnSave.innerText = 'រក្សាទុកគណនី (Save Account)';
    btnSave.className = 'btn-green shadow-lg py-3 text-sm font-bold';
  }

  document.getElementById('mem_name').value = '';
  document.getElementById('mem_phone').value = '';
  document.getElementById('mem_role_type').value = 'MONTHLY';
  toggleCustTypeFields();
  if (document.getElementById('mem_boss_custom')) document.getElementById('mem_boss_custom').value = '';
  if (document.getElementById('mem_user')) document.getElementById('mem_user').value = '';
  if (document.getElementById('mem_pass')) document.getElementById('mem_pass').value = '';
}
// 🛠️ មុខងារជំនួយទាញយកតម្លៃពី Input
function getElVal(id) {
  var el = document.getElementById(id);
  return el ? (el.value || '').trim() : '';
}

// ==========================================================================
// 👥 មុខងារគ្រប់គ្រងសិទ្ធិ & រក្សាទុកគណនី (ចាក់សោរ MONTHLY & COMPANY DRIVER ច្បាស់លាស់ ១០០%)
// ==========================================================================

function toggleCustTypeFields() {
  var roleType = getElVal('mem_role_type') || 'MONTHLY';
  var bossBox = document.getElementById('driverBossContainer');
  var loginBox = document.getElementById('loginCredsContainer');
  var userInp = document.getElementById('mem_user');
  var passInp = document.getElementById('mem_pass');

  // ១. បង្ហាញប្រអប់រើសឈ្មោះមេ តែចំពោះកូនចៅដកជំនួសមេ (DRIVER) ប៉ុណ្ណោះ
  if (bossBox) {
    if (roleType === 'DRIVER') {
      bossBox.classList.remove('hidden');
    } else {
      bossBox.classList.add('hidden');
      if (document.getElementById('mem_boss_custom')) document.getElementById('mem_boss_custom').value = '';
    }
  }

  // ២. អតិថិជនប្រចាំខែ (MONTHLY) គ្មានសិទ្ធិ Login ឡើយ -> លាក់ប្រអប់ និងសម្អាត Username/Password ចោល
  if (loginBox) {
    if (roleType === 'MONTHLY') {
      loginBox.classList.add('hidden');
      if (userInp) userInp.value = '';
      if (passInp) passInp.value = '';
    } else {
      loginBox.classList.remove('hidden');
    }
  }
}

// 💾 មុខងាររក្សាទុក ឬកែប្រែគណនី (ការពារកុំឱ្យច្រឡំ Role និងប្រើ kcAlert ស្តង់ដារ)
  async function saveUserToSupabase() {
  var name = getElVal('mem_name');
  var roleType = getElVal('mem_role_type') || 'MONTHLY';
  var phone = getElVal('mem_phone');

  if (!name) {
    if (typeof kcAlert === 'function') {
      await kcAlert({ title: "ខ្វះទិន្នន័យ", message: "សូមបញ្ចូលឈ្មោះពេញរបស់គណនី!", type: "warning" });
    } else {
      showToast("សូមបញ្ចូលឈ្មោះពេញ!", "error");
    }
    var nameInp = document.getElementById('mem_name');
    if (nameInp) nameInp.focus();
    return;
  }

  var role = "Customer", type = "Regular", linkedBoss = "", user = null, pass = null;

  if (roleType === 'MONTHLY') {
    role = 'Customer'; type = 'Monthly';
  } else if (roleType === 'RESELLER') {
    role = 'Customer'; type = 'Regular';
  } else if (roleType === 'DRIVER') {
    role = 'Driver'; type = 'Driver';
    linkedBoss = getElVal('mem_boss_custom') || getElVal('mem_boss_select');
    if (!linkedBoss) {
      if (typeof kcAlert === 'function') {
        await kcAlert({ title: "ខ្វះឈ្មោះមេ", message: "សូមជ្រើសរើស ឬវាយឈ្មោះមេដែលកូនចៅនេះត្រូវមកដកទឹកជំនួស!", type: "warning" });
      } else {
        showToast("សូមជ្រើសរើសឈ្មោះមេ!", "error");
      }
      return;
    }
  } else if (roleType === 'COMPANY_DRIVER') {
    role = 'Driver'; type = 'CompanyDriver'; linkedBoss = 'KC WATER';
  } else if (roleType === 'SELLER') {
    role = 'Seller'; type = 'Staff';
  } else if (roleType === 'ADMIN') {
    role = 'Admin'; type = 'Admin';
  }

  if (roleType !== 'MONTHLY') {
    user = getElVal('mem_user');
    pass = getElVal('mem_pass');
    if (!user || (!editingCustomerId && !pass)) {
      if (typeof kcAlert === 'function') {
        await kcAlert({ title: "ខ្វះគណនី Login", message: "សូមវាយ Username និង Password សម្រាប់គណនីនេះ!", type: "warning" });
      } else {
        showToast("សូមវាយ Username និង Password!", "error");
      }
      return;
    }
  }

  var btn = document.getElementById('btnSaveUserAction');
  if (btn) { btn.disabled = true; btn.innerHTML = '<i class="fas fa-spinner fa-spin mr-1"></i> កំពុងរក្សាទុក...'; }

  try {
    const { error } = await supabaseClient.rpc('admin_upsert_user', {
      p_token: currentUser.sessionToken || '',
      p_id: editingCustomerId ? Number(editingCustomerId) : null,
      p_full_name: name,
      p_role: role,
      p_type: type,
      p_phone: phone,
      p_linked_boss: linkedBoss,
      p_username: user,
      p_password: pass || ''
    });

    if (error) throw error;

    if (typeof kcAlert === 'function') {
      await kcAlert({
        title: editingCustomerId ? "ជោគជ័យ! 🎉" : "បង្កើតជោគជ័យ! 🎉",
        message: (editingCustomerId ? "បានធ្វើបច្ចុប្បន្នភាពគណនី [" : "បានបង្កើតគណនីថ្មី [") + name + "] រួចរាល់!",
        type: "success"
      });
    } else {
      showToast("បានរក្សាទុកគណនី [" + name + "] ជោគជ័យ!", "success");
    }

    cancelEditCustomer();
    await fetchInitialPOSData();
    fetchUsersModuleTable();
  } catch(err) {
    if (typeof kcAlert === 'function') {
      await kcAlert({ title: "កំហុសរក្សាទុក", message: err.message || String(err), type: "danger" });
    } else {
      showToast("កំហុស៖ " + (err.message || err), "error");
    }
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.innerText = editingCustomerId ? "ធ្វើបច្ចុប្បន្នភាពគណនី (Update Account)" : "រក្សាទុកគណនី (Save Account)";
    }
  }
}

// 🔍 មុខងារទាញយក និងចម្រាញ់តារាងគណនី (Search តាមឈ្មោះ/លេខ & Tabs បែងចែកដាច់ពីគ្នា)
var cachedUsersModuleList = [];
var activeUserModuleTab = 'ALL';

async function fetchUsersModuleTable() {
  var tbody = document.getElementById('usersModuleTableBody');
  if (!tbody) return;
  tbody.innerHTML = '<tr><td colspan="4" class="p-4 text-center text-gray-400 italic"><i class="fas fa-spinner fa-spin text-blue-600 mr-1"></i> កំពុងទាញបញ្ជីគណនី...</td></tr>';

  try {
    const { data: users, error } = await supabaseClient.rpc('admin_list_users', { p_token: currentUser.sessionToken || '' });
    if (error) throw error;
    cachedUsersModuleList = users || [];
    filterUsersModuleTable();
  } catch(e) {
    tbody.innerHTML = '<tr><td colspan="4" class="p-4 text-center text-red-500 font-bold">កំហុស៖ ' + e.message + '</td></tr>';
  }
}

function switchUserTab(tab) {
  activeUserModuleTab = tab;
  var tabs = ['ALL', 'RESELLER', 'MONTHLY', 'RETAIL', 'DRIVER', 'STAFF'];
  tabs.forEach(function(t) {
    var btn = document.getElementById('uTab_' + t);
    if (!btn) return;
    if (t === tab) {
      btn.className = (t === 'RETAIL') ? 
        "px-2.5 py-1.5 rounded-xl font-bold bg-emerald-700 text-white shadow-2xs active:scale-95 transition" :
        "px-2.5 py-1.5 rounded-xl font-bold bg-blue-700 text-white shadow-2xs active:scale-95 transition";
    } else {
      btn.className = (t === 'RETAIL') ?
        "px-2.5 py-1.5 rounded-xl font-bold bg-white text-emerald-800 border border-emerald-300 hover:bg-emerald-50 active:scale-95 transition" :
        "px-2.5 py-1.5 rounded-xl font-bold bg-white text-gray-700 border hover:bg-gray-50 active:scale-95 transition";
    }
  });
  filterUsersModuleTable();
}

// 📋 បង្ហាញតារាងបញ្ជីគណនី (ការពារបិទបាំង Password & រៀបរយលើអេក្រង់តូច)
function filterUsersModuleTable() {
  var tbody = document.getElementById('usersModuleTableBody');
  var searchInp = document.getElementById('custModuleSearchInp');
  var badgeCount = document.getElementById('userTotalCountBadge');
  if (!tbody) return;

  var tableEl = tbody.closest('table');
  if (tableEl) {
    tableEl.style.minWidth = "580px";
  }

  var q = searchInp ? searchInp.value.toLowerCase().trim() : '';

  var filtered = cachedUsersModuleList.filter(function(u) {
    if (!u.full_name || u.full_name === 'Walk-in') return false;

    if (activeUserModuleTab === 'RESELLER' && (u.role === 'Admin' || u.role === 'Seller' || u.role === 'Driver' || u.type === 'CompanyDriver' || u.type === 'Monthly' || u.type === 'Retail')) return false;
    if (activeUserModuleTab === 'MONTHLY' && u.type !== 'Monthly') return false;
    if (activeUserModuleTab === 'RETAIL' && u.type !== 'Retail' && u.role !== 'Retail' && !String(u.username || '').startsWith('online_')) return false;
    if (activeUserModuleTab === 'DRIVER' && (u.role !== 'Driver' && u.type !== 'Driver' && u.type !== 'CompanyDriver')) return false;
    if (activeUserModuleTab === 'STAFF' && (u.role !== 'Admin' && u.role !== 'Seller')) return false;

    if (q) {
      var matchName = String(u.full_name || '').toLowerCase().indexOf(q) !== -1;
      var matchPhone = String(u.phone || '').toLowerCase().indexOf(q) !== -1;
      var matchUser = String(u.username || '').toLowerCase().indexOf(q) !== -1;
      var matchLoc = String(u.linked_boss || '').toLowerCase().indexOf(q) !== -1;
      if (!matchName && !matchPhone && !matchUser && !matchLoc) return false;
    }

    return true;
  });

  if (badgeCount) badgeCount.innerText = filtered.length + " នាក់";

  if (filtered.length === 0) {
    tbody.innerHTML = '<tr><td colspan="4" class="p-8 text-center text-gray-400 italic">រកមិនឃើញគណនីត្រូវតាមការស្វែងរកឡើយ</td></tr>';
    return;
  }

  var html = '';
  filtered.forEach(function(u) {
    var isSeller = (u.role === 'Seller');
    var isOnlineRetail = !isSeller && u.role !== 'Admin' && (u.type === 'Retail' || u.role === 'Retail' || String(u.username || '').startsWith('online_'));
    var badgeHtml = '';

    if (u.type === 'Monthly') {
      badgeHtml = '<span class="px-2.5 py-0.5 rounded-full font-bold text-[10px] bg-orange-100 text-orange-800 border border-orange-300 whitespace-nowrap inline-flex items-center gap-1">🏢 ប្រចាំខែ</span>';
    } else if (isSeller) {
      badgeHtml = '<span class="px-2.5 py-0.5 rounded-full font-bold text-[10px] bg-blue-100 text-blue-900 border border-blue-300 whitespace-nowrap inline-flex items-center gap-1">🛒 អ្នកលក់</span>';
    } else if (isOnlineRetail) {
      badgeHtml = '<span class="px-2.5 py-0.5 rounded-full font-black text-[10px] bg-emerald-100 text-emerald-900 border border-emerald-300 whitespace-nowrap inline-flex items-center gap-1">🌐 ភ្ញៀវ Online</span>';
    } else if (u.type === 'CompanyDriver') {
      badgeHtml = '<span class="px-2.5 py-0.5 rounded-full font-bold text-[10px] bg-emerald-100 text-emerald-900 border border-emerald-300 whitespace-nowrap inline-flex items-center gap-1">🚚 អ្នកដឹក KC</span>';
    } else if (u.type === 'Driver' || u.role === 'Driver') {
      var bossClean = u.linked_boss ? u.linked_boss.replace(/\s*\(.*?\)/g, '') : '-';
      badgeHtml = '<span class="px-2 py-0.5 rounded-lg font-bold text-[9.5px] bg-amber-100 text-amber-900 border border-amber-300 whitespace-nowrap inline-block leading-tight text-center">🛵 អ្នកដឹក<br><small class="text-[9px] text-amber-700 font-normal">(' + bossClean + ')</small></span>';
    } else if (u.role === 'Admin') {
      badgeHtml = '<span class="px-2.5 py-0.5 rounded-full font-bold text-[10px] bg-purple-100 text-purple-900 whitespace-nowrap inline-flex items-center gap-1">👑 Admin</span>';
    } else {
      badgeHtml = '<span class="px-2.5 py-0.5 rounded-full font-bold text-[10px] bg-green-100 text-green-800 whitespace-nowrap inline-flex items-center gap-1">🚚 អ្នកលក់បន្ត</span>';
    }

    var credsText = '';
    if (isOnlineRetail) {
      var locInfo = u.linked_boss ? String(u.linked_boss).trim() : '';
      var mapDisplay = '';
      if (locInfo.indexOf('http') !== -1) {
        mapDisplay = '<a href="' + locInfo + '" target="_blank" class="text-blue-600 hover:underline font-bold text-[10px] flex items-center gap-1 whitespace-nowrap"><i class="fas fa-map-location-dot text-emerald-600"></i> បើកផែនទី Maps</a>';
      } else if (locInfo) {
        mapDisplay = '<span class="text-gray-700 font-bold text-[10px] flex items-center gap-1 truncate max-w-[160px]"><i class="fas fa-location-dot text-red-500"></i> ' + locInfo + '</span>';
      } else {
        mapDisplay = '<span class="text-gray-400 text-[10px] italic">មិនមានទីតាំង</span>';
      }
      credsText = '<div class="space-y-0.5 text-left"><div class="text-[10px] text-emerald-800 font-black flex items-center gap-1 whitespace-nowrap"><i class="fas fa-bag-shopping text-emerald-600"></i> ភ្ញៀវ Online</div>' + mapDisplay + '</div>';
    } else if (u.type === 'Monthly') {
      credsText = '<span class="text-gray-400 text-[10.5px] italic whitespace-nowrap">🔒 ម៉ូយប្រចាំខែ (គ្មាន Login)</span>';
    } else {
      credsText = '<div class="flex items-center gap-1.5 font-mono text-xs whitespace-nowrap">' +
        '<span><b>' + (u.username || '-') + '</b></span>' +
        '<span class="text-[10px] text-emerald-700 bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 rounded-md font-sans font-bold">🔒 លាក់លេខសម្ងាត់</span>' +
      '</div>';
    }

    var phoneDisplay = u.phone ? ('<span class="text-emerald-700 font-bold text-xs whitespace-nowrap"><i class="fas fa-phone text-[10px] mr-1"></i>' + u.phone + '</span>') : '<span class="text-gray-400 text-[10px]">-</span>';

    html += '<tr class="border-b hover:bg-gray-50 transition">' +
      '<td class="p-2 sm:p-2.5 whitespace-nowrap"><b class="text-gray-800 text-xs">' + u.full_name + '</b><br>' + phoneDisplay + '</td>' +
      '<td class="p-2 sm:p-2.5">' + credsText + '</td>' +
      '<td class="p-2 sm:p-2.5 text-center whitespace-nowrap">' + badgeHtml + '</td>' +
      '<td class="p-2 sm:p-2.5 text-center whitespace-nowrap">' +
        '<div class="flex items-center justify-center gap-1.5">' +
          '<button type="button" onclick="prepareEditCustomer(' + u.id + ')" class="px-2.5 py-1 bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300 rounded-lg text-xs font-bold shadow-2xs active:scale-95 transition flex items-center gap-1" title="ចុចដើម្បីកែប្រែគណនី">' +
            '<i class="fas fa-pen-to-square text-amber-600"></i> កែប្រែ' +
          '</button>' +
          '<button type="button" onclick="delUserFromSupabase(' + u.id + ')" class="p-1.5 bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 rounded-lg text-xs active:scale-90 transition" title="លុបគណនី">' +
            '<i class="fas fa-trash-can"></i>' +
          '</button>' +
        '</div>' +
      '</td>' +
    '</tr>';
  });

  tbody.innerHTML = html;
}

// 👁️ មុខងារចុចបង្ហាញ/លាក់ Password ក្នុងតារាងបញ្ជីគណនី
function togglePasswordRowVisibility(userId) {
  var maskEl = document.getElementById('passMask_' + userId);
  var realEl = document.getElementById('passReal_' + userId);
  var iconEl = document.getElementById('passEyeIcon_' + userId);
  if (!maskEl || !realEl || !iconEl) return;

  if (realEl.classList.contains('hidden')) {
    realEl.classList.remove('hidden');
    maskEl.classList.add('hidden');
    iconEl.className = "fas fa-eye-slash text-blue-600 text-[11px]";
  } else {
    realEl.classList.add('hidden');
    maskEl.classList.remove('hidden');
    iconEl.className = "fas fa-eye text-slate-400 text-[11px]";
  }
}

async function fetchSpecialPricesTable() {
  var tbody = document.getElementById('specialPricesTableBody');
  if (!tbody) return;

  try {
    const { data: list } = await supabaseClient.from('customer_prices').select('*').order('id', { ascending: false });
    if (!list || list.length === 0) {
      tbody.innerHTML = '<tr><td colspan="4" class="p-4 text-center text-gray-400 italic">មិនទាន់មានតម្លៃពិសេសនៅឡើយ</td></tr>';
      return;
    }

    var html = '';
    list.forEach(function(sp) {
      html += '<tr class="border-b hover:bg-gray-50">' +
        '<td class="p-2.5 font-bold text-gray-800">' + sp.customer_name + '</td>' +
        '<td class="p-2.5">' + sp.product_name + '</td>' +
        '<td class="p-2.5 text-right font-black text-orange-700">៛ ' + Number(sp.price).toLocaleString() + '</td>' +
        '<td class="p-2.5 text-center"><button onclick="delSpecialPriceFromSupabase(' + sp.id + ')" class="text-red-400 hover:text-red-600"><i class="fas fa-trash-can"></i></button></td>' +
      '</tr>';
    });
    tbody.innerHTML = html;
  } catch(e) {}
}

// 🏷️ មុខងាររក្សាទុក ឬកែប្រែតម្លៃកុងត្រាពិសេស (ការពារមិនឱ្យស្ទួនជួរទំនិញដាច់ខាត)
async function saveSpecialPriceToSupabase() {
  var cust = document.getElementById('spCustSelect') ? document.getElementById('spCustSelect').value : '';
  var prod = document.getElementById('spProdSelect') ? document.getElementById('spProdSelect').value : '';
  var priceInp = document.getElementById('spPriceInput');
  var price = parseFloat(priceInp ? priceInp.value || 0 : 0);

  if (!cust || !prod || price <= 0) { 
    if (typeof kcAlert === 'function') {
      await kcAlert({
        title: "ខ្វះទិន្នន័យ",
        message: "សូមជ្រើសរើសអតិថិជនប្រចាំខែ មុខទំនិញ និងបញ្ចូលតម្លៃពិសេសធំជាង ០!",
        type: "warning"
      });
    } else {
      showToast("សូមជ្រើសរើសអតិថិជនប្រចាំខែ ទំនិញ និងតម្លៃពិសេស!", "error");
    }
    return; 
  }

  // 🔒 ធានាថាតម្លៃពិសេសត្រូវបានកំណត់តែចំពោះអតិថិជនប្រចាំខែ (Monthly) ប៉ុណ្ណោះ
  var custObj = (allCustomers || []).find(c => c.full_name === cust);
  if (!custObj || custObj.type !== 'Monthly') {
    if (typeof kcAlert === 'function') {
      await kcAlert({
        title: "មិនមែនម៉ូយប្រចាំខែ",
        message: "តម្លៃពិសេសអាចកំណត់បានតែចំពោះអតិថិជនប្រភេទ «ប្រចាំខែ (Monthly)» ប៉ុណ្ណោះ!",
        type: "warning"
      });
    } else {
      showToast("តម្លៃពិសេសអាចកំណត់បានតែចំពោះអតិថិជនប្រចាំខែ (Monthly) ប៉ុណ្ណោះ!", "error");
    }
    return;
  }

  var btn = event ? event.target : null;
  if (btn && btn.tagName === 'BUTTON') {
    btn.disabled = true;
    btn.innerHTML = '<i class="fas fa-spinner fa-spin mr-1"></i> កំពុងរក្សាទុក...';
  }

  try {
    // 🔍 ឆែកមើលថាតើធ្លាប់មានតម្លៃចាស់សម្រាប់មុខទំនិញនេះហើយឬនៅ (ការពារកុំឱ្យស្ទួន)
    var existing = (specialPrices || []).find(s => s.customer_name === cust && s.product_name === prod);

    if (existing && existing.id) {
      // ក. បើមានស្រាប់ ធ្វើបច្ចុប្បន្នភាព (Update) តម្លៃថ្មី
      const { error: updErr } = await supabaseClient
        .from('customer_prices')
        .update({
          price: price,
          currency: "KHR"
        })
        .eq('id', existing.id);

      if (updErr) throw updErr;
      showToast("បានកែប្រែតម្លៃកុងត្រា [" + prod + "] មកត្រឹម ៛ " + Number(price).toLocaleString() + " ជោគជ័យ!", "success");

    } else {
      // ខ. បើមិនទាន់មាន បញ្ចូលថ្មី (Insert)
      const { error: insErr } = await supabaseClient
        .from('customer_prices')
        .insert([{
          customer_name: cust,
          product_name: prod,
          price: price,
          currency: "KHR"
        }]);

      if (insErr) throw insErr;
      showToast("បានកំណត់តម្លៃកុងត្រាថ្មី [" + prod + "] ៛ " + Number(price).toLocaleString() + " ជោគជ័យ!", "success");
    }

    if (priceInp) priceInp.value = "";
    await fetchInitialPOSData();
    fetchSpecialPricesTable();

  } catch(err) {
    showToast("កំហុស៖ " + err.message, "error");
  } finally {
    if (btn && btn.tagName === 'BUTTON') {
      btn.disabled = false;
      btn.innerHTML = 'រក្សាទុកតម្លៃពិសេស (Save Price)';
    }
  }
}

async function delSpecialPriceFromSupabase(id) {
  // 🌟 ប្រើ Pop-up បញ្ជាក់ការលុបបែប Danger ពណ៌ក្រហមរបស់ KC POS
  var ok = await kcConfirm({
    title: "បញ្ជាក់ការលុបតម្លៃពិសេស",
    message: "តើអ្នកពិតជាចង់លុបការកំណត់តម្លៃពិសេសនេះមែនទេ?",
    type: "danger",
    confirmText: "យល់ព្រមលុប"
  });
  if (!ok) return;

  try {
    await supabaseClient.from('customer_prices').delete().eq('id', id);
    showToast("បានលុបតម្លៃពិសេសជោគជ័យ!", "success");
    await fetchInitialPOSData();
    fetchSpecialPricesTable();
  } catch(err) {
    showToast("កំហុស៖ " + err.message, "error");
  }
}

async function delUserFromSupabase(id) {
  // 🌟 ប្រើ Pop-up បញ្ជាក់ការលុបបែប Danger ពណ៌ក្រហមរបស់ KC POS
  var ok = await kcConfirm({
    title: "បញ្ជាក់ការលុបគណនី",
    message: "តើអ្នកពិតជាចង់លុបគណនីនេះចេញពីប្រព័ន្ធមែនទេ? សកម្មភាពនេះមិនអាចត្រឡប់វិញបានឡើយ។",
    type: "danger",
    confirmText: "យល់ព្រមលុប"
  });
  if (!ok) return;

  try {
    const { error } = await supabaseClient.rpc('admin_delete_user', {
      p_token: currentUser.sessionToken || '',
      p_id: Number(id)
    });
    if (error) throw error;
    showToast("បានលុបគណនីជោគជ័យ!", "success");
    await fetchInitialPOSData();
    renderCustomersModule();
  } catch(err) {
    showToast("កំហុស៖ " + err.message, "error");
  }
}

// ==========================================================================
// ⚙️ ផ្ទាំង SETTINGS ស្តង់ដារ (មានកាត ABA QR + FONT SIZE + SETTINGS ទាំងអស់)
// ==========================================================================
function renderSettingsModule() {
  var area = document.getElementById('contentArea');
  if (!area) return;

  var curUsd = (typeof exchangeRateUSD !== 'undefined') ? exchangeRateUSD : 4100;
  var curThb = (typeof exchangeRateTHB !== 'undefined') ? exchangeRateTHB : 115;
  var tgStatus = (telegramConfig && telegramConfig.status) ? telegramConfig.status : 'ON';
  var curScale = parseInt(localStorage.getItem('kc_font_scale')) || 100;

  // 🖥️ ប្រើ w-full max-w-[1600px] ដើម្បីឱ្យពេញអេក្រង់កុំព្យូទ័រស្មើស្អាត
  area.innerHTML = '<div class="w-full max-w-[1600px] mx-auto space-y-3.5 px-1 sm:px-2">' +
    // ក្បាលទំព័រ
    '<div class="bg-white p-3.5 sm:p-4 rounded-3xl border shadow-sm">' +
      '<h2 class="text-base sm:text-lg font-black text-slate-900 flex items-center gap-2">' +
        '<i class="fas fa-gear text-emerald-600"></i>' +
        '<span>ការកំណត់ប្រព័ន្ធ (System Settings)</span>' +
      '</h2>' +
      '<p class="text-[11px] text-slate-500 mt-0.5">ចុចលើកាតមុខងារនីមួយៗដើម្បីបើកផ្ទាំង Pop-up កំណត់ទិន្នន័យ</p>' +
    '</div>' +

    // 📱 ក្រឡាចត្រង្គកាតមុខងារទាំង ៩
    '<div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">' +
      
      // កាត ១៖ ប្រភេទទំនិញ
      '<div onclick="openCategoryManagerModal()" class="card border-l-4 border-emerald-600 p-3.5 bg-white rounded-2xl shadow-sm hover:shadow-xl hover:border-emerald-500 transition-all cursor-pointer active:scale-95 flex items-center justify-between group mb-0">' +
        '<div class="flex items-center gap-2.5">' +
          '<div class="w-11 h-11 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center text-lg shadow-inner group-hover:scale-105 transition">' +
            '<i class="fas fa-layer-group"></i>' +
          '</div>' +
          '<div>' +
            '<b class="text-xs sm:text-sm font-black text-slate-900 block group-hover:text-emerald-700 transition">ប្រភេទទំនិញ (Categories)</b>' +
            '<span class="text-[10px] text-slate-500 font-bold block mt-0.5">បង្កើត ប្តូរឈ្មោះ & Emoji</span>' +
          '</div>' +
        '</div>' +
        '<i class="fas fa-chevron-right text-slate-300 group-hover:text-emerald-600 group-hover:translate-x-1 transition text-xs"></i>' +
      '</div>' +

      // កាត ២៖ អត្រាប្តូរប្រាក់
      '<div onclick="openExchangeRatesModal()" class="card border-l-4 border-blue-600 p-3.5 bg-white rounded-2xl shadow-sm hover:shadow-xl hover:border-blue-500 transition-all cursor-pointer active:scale-95 flex items-center justify-between group mb-0">' +
        '<div class="flex items-center gap-2.5">' +
          '<div class="w-11 h-11 rounded-2xl bg-blue-100 text-blue-700 flex items-center justify-center text-lg shadow-inner group-hover:scale-105 transition">' +
            '<i class="fas fa-money-bill-transfer"></i>' +
          '</div>' +
          '<div>' +
            '<b class="text-xs sm:text-sm font-black text-slate-900 block group-hover:text-blue-700 transition">អត្រាប្តូរប្រាក់ (Rates)</b>' +
            '<span class="text-[10px] text-blue-700 font-bold block mt-0.5">$1=' + curUsd.toLocaleString() + '៛ | 1฿=' + curThb.toLocaleString() + '៛</span>' +
          '</div>' +
        '</div>' +
        '<i class="fas fa-chevron-right text-slate-300 group-hover:text-blue-600 group-hover:translate-x-1 transition text-xs"></i>' +
      '</div>' +

      // កាត ៣៖ រូបភាព ABA KHQR ផ្ទាល់ខ្លួន
      '<div onclick="openAbaQrSettingsModal()" class="card border-l-4 border-red-600 p-3.5 bg-red-50/30 rounded-2xl shadow-sm hover:shadow-xl hover:border-red-500 transition-all cursor-pointer active:scale-95 flex items-center justify-between group mb-0">' +
        '<div class="flex items-center gap-2.5">' +
          '<div class="w-11 h-11 rounded-2xl bg-red-100 text-red-600 flex items-center justify-center text-lg shadow-inner group-hover:scale-105 transition">' +
            '<i class="fas fa-qrcode"></i>' +
          '</div>' +
          '<div>' +
            '<b class="text-xs sm:text-sm font-black text-slate-900 block group-hover:text-red-700 transition">រូប ABA KHQR</b>' +
            '<span class="text-[10px] text-red-700 font-bold block mt-0.5">ផ្ទុក QR ផ្ទាល់ខ្លួនក្នុង DB 📱</span>' +
          '</div>' +
        '</div>' +
        '<i class="fas fa-chevron-right text-slate-300 group-hover:text-red-600 group-hover:translate-x-1 transition text-xs"></i>' +
      '</div>' +

      // កាត ៤ ថ្មី៖ QR Code ចែករំលែក (Telegram & Website)
      '<div onclick="openShareQrSettingsModal()" class="card border-l-4 border-sky-600 p-3.5 bg-sky-50/30 rounded-2xl shadow-sm hover:shadow-xl hover:border-sky-500 transition-all cursor-pointer active:scale-95 flex items-center justify-between group mb-0">' +
        '<div class="flex items-center gap-2.5">' +
          '<div class="w-11 h-11 rounded-2xl bg-sky-100 text-sky-600 flex items-center justify-center text-lg shadow-inner group-hover:scale-105 transition">' +
            '<i class="fas fa-share-nodes"></i>' +
          '</div>' +
          '<div>' +
            '<b class="text-xs sm:text-sm font-black text-slate-900 block group-hover:text-sky-700 transition">QR ចែករំលែក (Share QR)</b>' +
            '<span class="text-[10px] text-sky-700 font-bold block mt-0.5">បញ្ចូល QR Telegram & Website 📱🌐</span>' +
          '</div>' +
        '</div>' +
        '<i class="fas fa-chevron-right text-slate-300 group-hover:text-sky-600 group-hover:translate-x-1 transition text-xs"></i>' +
      '</div>' +

      // កាត ៤៖ ដេប៉ូដៃគូផ្គត់ផ្គង់
      '<div onclick="openDepotManagerModal()" class="card border-l-4 border-rose-600 p-3.5 bg-white rounded-2xl shadow-sm hover:shadow-xl hover:border-rose-500 transition-all cursor-pointer active:scale-95 flex items-center justify-between group mb-0">' +
        '<div class="flex items-center gap-2.5">' +
          '<div class="w-11 h-11 rounded-2xl bg-rose-100 text-rose-700 flex items-center justify-center text-lg shadow-inner group-hover:scale-105 transition">' +
            '<i class="fas fa-shop-lock"></i>' +
          '</div>' +
          '<div>' +
            '<b class="text-xs sm:text-sm font-black text-slate-900 block group-hover:text-rose-700 transition">ដេប៉ូផ្គត់ផ្គង់ (Depots)</b>' +
            '<span class="text-[10px] text-rose-700 font-bold block mt-0.5">ដេប៉ូអង្ករ, គ្រឿងទេស & ទីតាំង</span>' +
          '</div>' +
        '</div>' +
        '<i class="fas fa-chevron-right text-slate-300 group-hover:text-rose-600 group-hover:translate-x-1 transition text-xs"></i>' +
      '</div>' +

      // កាត ៥៖ កម្រិតទំហំអក្សរ
      '<div onclick="openFontSizeModal()" class="card border-l-4 border-purple-600 p-3.5 bg-purple-50/40 rounded-2xl shadow-sm hover:shadow-xl hover:border-purple-500 transition-all cursor-pointer active:scale-95 flex items-center justify-between group mb-0">' +
        '<div class="flex items-center gap-2.5">' +
          '<div class="w-11 h-11 rounded-2xl bg-purple-100 text-purple-700 flex items-center justify-center text-lg shadow-inner group-hover:scale-105 transition">' +
            '<i class="fas fa-glasses"></i>' +
          '</div>' +
          '<div>' +
            '<b class="text-xs sm:text-sm font-black text-slate-900 block group-hover:text-purple-700 transition">ទំហំអក្សរ (Font Size)</b>' +
            '<span class="text-[10px] text-purple-700 font-bold block mt-0.5">បច្ចុប្បន្ន៖ ' + curScale + '% (ចុចប្តូរ 👓)</span>' +
          '</div>' +
        '</div>' +
        '<i class="fas fa-chevron-right text-slate-300 group-hover:text-purple-600 group-hover:translate-x-1 transition text-xs"></i>' +
      '</div>' +

      // កាត ៦៖ សេវាដឹកជញ្ជូន & ម៉ោងធ្វើការ
      '<div onclick="openDeliverySettingsModal()" class="card border-l-4 border-indigo-600 p-3.5 bg-white rounded-2xl shadow-sm hover:shadow-xl hover:border-indigo-500 transition-all cursor-pointer active:scale-95 flex items-center justify-between group mb-0">' +
        '<div class="flex items-center gap-2.5">' +
          '<div class="w-11 h-11 rounded-2xl bg-indigo-100 text-indigo-700 flex items-center justify-center text-lg shadow-inner group-hover:scale-105 transition">' +
            '<i class="fas fa-truck-fast"></i>' +
          '</div>' +
          '<div>' +
            '<b class="text-xs sm:text-sm font-black text-slate-900 block group-hover:text-indigo-700 transition">សេវាដឹក & ម៉ោងធ្វើការ</b>' +
            '<span class="text-[10px] text-slate-500 font-bold block mt-0.5">ថ្លៃដឹក & ម៉ោងបើក/បិទហាង</span>' +
          '</div>' +
        '</div>' +
        '<i class="fas fa-chevron-right text-slate-300 group-hover:text-indigo-600 group-hover:translate-x-1 transition text-xs"></i>' +
      '</div>' +

      // កាត ៧៖ ប្រព័ន្ធ Promotion
      '<div onclick="openPromoSettingsModal()" class="card border-l-4 border-amber-500 p-3.5 bg-white rounded-2xl shadow-sm hover:shadow-xl hover:border-amber-500 transition-all cursor-pointer active:scale-95 flex items-center justify-between group mb-0">' +
        '<div class="flex items-center gap-2.5">' +
          '<div class="w-11 h-11 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center text-lg shadow-inner group-hover:scale-105 transition">' +
            '<i class="fas fa-gift"></i>' +
          '</div>' +
          '<div>' +
            '<b class="text-xs sm:text-sm font-black text-slate-900 block group-hover:text-amber-700 transition">ប្រូម៉ូសិនលើ Web</b>' +
            '<span class="text-[10px] text-amber-700 font-bold block mt-0.5">កាដូថែមទំនិញ & Banner ផ្សាយ</span>' +
          '</div>' +
        '</div>' +
        '<i class="fas fa-chevron-right text-slate-300 group-hover:text-amber-600 group-hover:translate-x-1 transition text-xs"></i>' +
      '</div>' +

      // កាត ៨៖ ផ្ទាំងស្លាយ Web
      '<div onclick="openSlidesSettingsModal()" class="card border-l-4 border-teal-600 p-3.5 bg-white rounded-2xl shadow-sm hover:shadow-xl hover:border-teal-500 transition-all cursor-pointer active:scale-95 flex items-center justify-between group mb-0">' +
        '<div class="flex items-center gap-2.5">' +
          '<div class="w-11 h-11 rounded-2xl bg-teal-100 text-teal-700 flex items-center justify-center text-lg shadow-inner group-hover:scale-105 transition">' +
            '<i class="fas fa-images"></i>' +
          '</div>' +
          '<div>' +
            '<b class="text-xs sm:text-sm font-black text-slate-900 block group-hover:text-teal-700 transition">ស្លាយលើ Web (Slides)</b>' +
            '<span class="text-[10px] text-slate-500 font-bold block mt-0.5">រូបភាព & អក្សរស្លាយទាំង ៤</span>' +
          '</div>' +
        '</div>' +
        '<i class="fas fa-chevron-right text-slate-300 group-hover:text-teal-600 group-hover:translate-x-1 transition text-xs"></i>' +
      '</div>' +

      // កាត ៩៖ Telegram Bot Alert
      '<div onclick="openTelegramSettingsModal()" class="card border-l-4 border-green-600 p-3.5 bg-white rounded-2xl shadow-sm hover:shadow-xl hover:border-green-500 transition-all cursor-pointer active:scale-95 flex items-center justify-between group mb-0">' +
        '<div class="flex items-center gap-2.5">' +
          '<div class="w-11 h-11 rounded-2xl bg-green-100 text-green-700 flex items-center justify-center text-lg shadow-inner group-hover:scale-105 transition">' +
            '<i class="fab fa-telegram text-blue-500"></i>' +
          '</div>' +
          '<div>' +
            '<b class="text-xs sm:text-sm font-black text-slate-900 block group-hover:text-green-700 transition">Telegram Alerts</b>' +
            '<span class="text-[10px] font-bold block mt-0.5 ' + (tgStatus === 'ON' ? 'text-green-700' : 'text-slate-400') + '">ស្ថានភាព៖ ' + (tgStatus === 'ON' ? '🔔 បើក' : '🔕 បិទ') + '</span>' +
          '</div>' +
        '</div>' +
        '<i class="fas fa-chevron-right text-slate-300 group-hover:text-green-600 group-hover:translate-x-1 transition text-xs"></i>' +
      '</div>' +

    '</div>' +
  '</div>';
}

// ==========================================================================
// 👓 មុខងារ POP-UP MODAL ជ្រើសរើសទំហំអក្សរ (FONT SIZE DIALOG)
// ==========================================================================
function openFontSizeModal() {
  var existing = document.getElementById('fontSizeManagerModal');
  if (existing) existing.remove();

  var curScale = parseInt(localStorage.getItem('kc_font_scale')) || 100;

  var html = '<div id="fontSizeManagerModal" class="fixed inset-0 z-[7000] flex items-center justify-center p-3 sm:p-4 overflow-y-auto">' +
    '<div class="fixed inset-0 bg-slate-950/65 backdrop-blur-xs" onclick="closeFontSizeModal()"></div>' +
    '<div class="bg-white rounded-3xl shadow-2xl z-10 w-full max-w-sm p-5 space-y-3.5 text-center relative border border-slate-100 animate-in zoom-in-95 duration-200 my-auto">' +
      '<div class="flex justify-between items-center border-b pb-2">' +
        '<div class="text-left">' +
          '<h3 class="font-black text-slate-900 text-sm sm:text-base flex items-center gap-2">' +
            '<i class="fas fa-glasses text-purple-600"></i> កម្រិតទំហំអក្សរ (Font Size)' +
          '</h3>' +
          '<p class="text-[10px] text-slate-500 font-bold mt-0.5">ចុចជ្រើសរើសដើម្បីរីកធំទូទាំងប្រព័ន្ធភ្លាមៗ</p>' +
        '</div>' +
        '<button type="button" onclick="closeFontSizeModal()" class="w-8 h-8 rounded-full bg-slate-100 text-slate-400 hover:text-slate-700 text-lg font-bold flex items-center justify-center">&times;</button>' +
      '</div>' +

      // ៤ កម្រិតទំហំអក្សរ
      '<div class="grid grid-cols-2 gap-2 text-xs font-bold">' +
        '<button type="button" onclick="selectAppFontSize(90)" id="btnFont_90" class="p-2.5 rounded-2xl border-2 transition active:scale-95 text-center ' + (curScale === 90 ? 'border-purple-600 bg-purple-50 text-purple-900 font-black shadow-xs' : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50') + '">' +
          '<div class="text-xs">តូចល្មម (90%)</div>' +
          '<span class="text-[9.5px] text-slate-400 font-normal">សម្រាប់អេក្រង់ធំ</span>' +
        '</button>' +
        '<button type="button" onclick="selectAppFontSize(100)" id="btnFont_100" class="p-2.5 rounded-2xl border-2 transition active:scale-95 text-center ' + (curScale === 100 ? 'border-purple-600 bg-purple-50 text-purple-900 font-black shadow-xs' : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50') + '">' +
          '<div class="text-sm">ធម្មតា (100%)</div>' +
          '<span class="text-[9.5px] text-slate-400 font-normal">ទំហំស្តង់ដារ</span>' +
        '</button>' +
        '<button type="button" onclick="selectAppFontSize(115)" id="btnFont_115" class="p-2.5 rounded-2xl border-2 transition active:scale-95 text-center ' + (curScale === 115 ? 'border-purple-600 bg-purple-50 text-purple-900 font-black shadow-xs' : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50') + '">' +
          '<div class="text-base text-purple-700">ធំ (115%)</div>' +
          '<span class="text-[9.5px] text-slate-400 font-normal">ងាយស្រួលអាន</span>' +
        '</button>' +
        '<button type="button" onclick="selectAppFontSize(130)" id="btnFont_130" class="p-2.5 rounded-2xl border-2 transition active:scale-95 text-center ' + (curScale === 130 ? 'border-purple-600 bg-purple-50 text-purple-900 font-black shadow-xs' : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50') + '">' +
          '<div class="text-lg text-purple-800">ធំបំផុត (130%)</div>' +
          '<span class="text-[9.5px] text-slate-400 font-normal">សម្រាប់ភ្នែកខ្សោយ</span>' +
        '</button>' +
      '</div>' +

      // គំរូអក្សរផ្ទាល់ភ្នែក (Live Preview)
      '<div class="p-3 bg-purple-50/70 rounded-2xl border border-purple-200 text-left space-y-1">' +
        '<div class="text-[10px] font-black text-purple-950 uppercase">គំរូអក្សរពេលនេះ (Live Preview)៖</div>' +
        '<div class="text-sm font-black text-slate-900">រោងចក្រទឹក ខេ ស៊ី វ៉ត់ធ័រ (KC WATER)</div>' +
        '<div class="text-xs text-slate-600 font-bold">លក់បានថ្ងៃនេះ៖ ៛ 572,000 | បង់គ្រប់ចំនួន</div>' +
      '</div>' +

      '<button type="button" onclick="confirmFontSizeSave()" class="w-full py-2.5 bg-purple-600 hover:bg-purple-700 text-white font-black rounded-xl text-xs shadow-md active:scale-95 transition">' +
        'យល់ព្រមរក្សាទុក' +
      '</button>' +
    '</div>' +
  '</div>';

  document.body.insertAdjacentHTML('beforeend', html);
}

function selectAppFontSize(scale) {
  if (typeof setAppFontSize === 'function') {
    setAppFontSize(scale);
  }
  [90, 100, 115, 130].forEach(function(s) {
    var btn = document.getElementById('btnFont_' + s);
    if (!btn) return;
    if (s === scale) {
      btn.className = "p-2.5 rounded-2xl border-2 transition active:scale-95 text-center border-purple-600 bg-purple-50 text-purple-900 font-black shadow-xs";
    } else {
      btn.className = "p-2.5 rounded-2xl border-2 transition active:scale-95 text-center border-slate-200 bg-white text-slate-700 hover:bg-slate-50";
    }
  });
}

function confirmFontSizeSave() {
  closeFontSizeModal();
  renderSettingsModule();
  if (typeof kcAlert === 'function') {
    kcAlert({
      title: "កំណត់ទំហំអក្សរជោគជ័យ! 🎉",
      message: "កម្រិតទំហំអក្សរថ្មីត្រូវបានកំណត់ និងរក្សាទុកក្នុងប្រព័ន្ធរួចរាល់!",
      type: "success"
    });
  } else {
    showToast("បានប្តូរទំហំអក្សរជោគជ័យ!", "success");
  }
}

function closeFontSizeModal() {
  var modal = document.getElementById('fontSizeManagerModal');
  if (modal) modal.remove();
}

// ==========================================================================
// 🏬 ប្រព័ន្ធគ្រប់គ្រងដេប៉ូដៃគូផ្គត់ផ្គង់ (PARTNER DEPOTS ENGINE)
// ==========================================================================

var activePartnerDepots = [
  { id: "DEPOT_KC", name: "រោងចក្រទឹក KC WATER (ឃ្លាំងផ្ទាល់)", phone: "077 934 748", location: "ក្រុងប៉ោយប៉ែត", mapUrl: "", payTerms: "CASH", isInternal: true }
];
var editingDepotId = null;

// 📥 ១. ទាញយកបញ្ជីដេប៉ូពី Supabase Settings (គាំទ្រទាំង PROD & TEST)
async function loadDepotsFromSupabase() {
  try {
    const { data, error } = await supabaseClient
      .from('settings')
      .select('value')
      .eq('key', 'Store_Partner_Depots')
      .maybeSingle();

    if (error) throw error;

    if (data && data.value) {
      var parsed = JSON.parse(data.value);
      if (Array.isArray(parsed) && parsed.length > 0) {
        // ធានាថារោងចក្រ KC WATER នៅជាប់លេខ ១ ជានិច្ច
        if (!parsed.some(d => d.id === 'DEPOT_KC')) {
          parsed.unshift(activePartnerDepots[0]);
        }
        activePartnerDepots = parsed;
      }
    }
  } catch(e) {
    console.warn("Depots load warning:", e);
  }
}

// 🖼️ ២. បង្កើតផ្ទាំង POP-UP MODAL គ្រប់គ្រងដេប៉ូ
function injectDepotManagerModalMarkup() {
  var existing = document.getElementById('depotManagerModal');
  if (existing) existing.remove();

  var html = '<div id="depotManagerModal" class="fixed inset-0 z-[7000] flex items-center justify-center p-3 sm:p-4 hidden overflow-y-auto">' +
    '<div class="fixed inset-0 bg-slate-950/65 backdrop-blur-xs" onclick="closeDepotManagerModal()"></div>' +
    '<div class="bg-white rounded-3xl shadow-2xl z-10 w-full max-w-md p-5 space-y-3.5 text-center relative border border-slate-100 animate-in zoom-in-95 duration-200 my-auto max-h-[92dvh] flex flex-col">' +
      
      // ក្បាលផ្ទាំង
      '<div class="flex justify-between items-center border-b pb-2.5">' +
        '<div class="text-left">' +
          '<h3 class="font-black text-slate-900 text-sm sm:text-base flex items-center gap-2">' +
            '<i class="fas fa-shop-lock text-rose-600"></i> ដេប៉ូដៃគូផ្គត់ផ្គង់ (Partner Depots)' +
          '</h3>' +
          '<p class="text-[10px] text-slate-500 font-bold mt-0.5">គ្រប់គ្រងទីតាំងដេប៉ូដែលត្រូវទៅយកអីវ៉ាន់ និងវិធីទូទាត់ថ្លៃដើម</p>' +
        '</div>' +
        '<button type="button" onclick="closeDepotManagerModal()" class="w-8 h-8 rounded-full bg-slate-100 text-slate-400 hover:text-slate-700 text-lg font-bold flex items-center justify-center">&times;</button>' +
      '</div>' +

      // ទម្រង់បញ្ចូល/កែប្រែដេប៉ូ
      '<div class="p-3 bg-rose-50/70 border-2 border-rose-200 rounded-2xl text-left space-y-2.5">' +
        '<div class="flex justify-between items-center">' +
          '<span id="depotFormTitle" class="text-[10px] font-black text-rose-950 uppercase flex items-center gap-1">' +
            '<i class="fas fa-plus-circle text-rose-600"></i> បង្កើតដេប៉ូដៃគូថ្មី' +
          '</span>' +
          '<button type="button" id="btnCancelEditDepot" onclick="cancelEditDepot()" class="text-[10px] font-bold text-slate-500 hover:text-red-600 hidden">' +
            '<i class="fas fa-times"></i> បោះបង់' +
          '</button>' +
        '</div>' +

        '<div class="space-y-2 text-xs">' +
          '<div>' +
            '<label class="text-[9.5px] font-bold text-slate-600 block mb-0.5">ឈ្មោះដេប៉ូ (*)</label>' +
            '<input type="text" id="newDepotName" placeholder="ឧ៖ ដេប៉ូ ក - អង្ករសិរីសួស្តី" class="w-full p-2.5 rounded-xl border border-slate-300 bg-white font-bold outline-none focus:border-rose-500">' +
          '</div>' +

          '<div class="grid grid-cols-2 gap-2">' +
            '<div>' +
              '<label class="text-[9.5px] font-bold text-slate-600 block mb-0.5">លេខទូរស័ព្ទដេប៉ូ (*)</label>' +
              '<input type="tel" id="newDepotPhone" placeholder="ឧ៖ 012 345 678" class="w-full p-2 rounded-xl border border-slate-300 bg-white font-bold font-mono outline-none focus:border-rose-500">' +
            '</div>' +
            '<div>' +
              '<label class="text-[9.5px] font-black text-rose-950 block mb-0.5">វិធីទូទាត់ថ្លៃដើម (*)</label>' +
              '<select id="newDepotPayTerms" class="w-full p-2 rounded-xl border-2 border-rose-300 bg-white font-black text-rose-900 outline-none">' +
                '<option value="CREDIT">📝 កត់ជំពាក់ដេប៉ូ (Credit)</option>' +
                '<option value="CASH">💵 បង់លុយសុទ្ធភ្លាម (Cash)</option>' +
              '</select>' +
            '</div>' +
          '</div>' +

          '<div>' +
            '<label class="text-[9.5px] font-bold text-slate-600 block mb-0.5">ចំណាំទីតាំងដេប៉ូ (Location Landmark)</label>' +
            '<input type="text" id="newDepotLocation" placeholder="ឧ៖ ខាងជើងផ្សារត្រីប៉ោយប៉ែត ច្រកចូលទី២..." class="w-full p-2 rounded-xl border border-slate-300 bg-white font-bold outline-none focus:border-rose-500">' +
          '</div>' +

          '<div>' +
            '<label class="text-[9.5px] font-bold text-slate-600 block mb-0.5">Link ផែនទី Google Maps ដេប៉ូ (បើមាន)</label>' +
            '<input type="text" id="newDepotMapUrl" placeholder="https://maps.app.goo.gl/..." class="w-full p-2 rounded-xl border border-slate-300 bg-white font-mono text-[11px] outline-none focus:border-rose-500">' +
          '</div>' +
        '</div>' +

        '<button type="button" id="btnSubmitDepotAction" onclick="submitSaveDepot()" class="w-full py-2.5 bg-rose-600 hover:bg-rose-700 text-white font-black rounded-xl text-xs shadow-xs active:scale-95 transition flex items-center justify-center gap-1.5">' +
          '<i class="fas fa-plus"></i> <span id="btnSubmitDepotText">បន្ថែមដេប៉ូ</span>' +
        '</button>' +
      '</div>' +

      // បញ្ជីដេប៉ូកំពុងមាន
      '<div class="flex-1 overflow-y-auto space-y-2 text-left pr-1" id="depotsListContainer">' +
        '<div class="text-center py-4 text-slate-400 italic text-xs">កំពុងទាញទិន្នន័យ...</div>' +
      '</div>' +

      // ប៊ូតុងបិទ
      '<button type="button" onclick="closeDepotManagerModal()" class="w-full py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-xs transition">' +
        'រួចរាល់ (បិទ)' +
      '</button>' +
    '</div>' +
  '</div>';

  document.body.insertAdjacentHTML('beforeend', html);
}

// 🚀 ៣. បើក និងបិទផ្ទាំង Pop-up ដេប៉ូ
async function openDepotManagerModal() {
  injectDepotManagerModalMarkup();
  cancelEditDepot();
  await loadDepotsFromSupabase();
  renderDepotsListUI();
  var modal = document.getElementById('depotManagerModal');
  if (modal) modal.classList.remove('hidden');
}

function closeDepotManagerModal() {
  var modal = document.getElementById('depotManagerModal');
  if (modal) modal.classList.add('hidden');
  cancelEditDepot();
}

// 📋 ៤. បង្ហាញបញ្ជីដេប៉ូលើ Pop-up
function renderDepotsListUI() {
  var container = document.getElementById('depotsListContainer');
  if (!container) return;

  var html = '';
  activePartnerDepots.forEach(function(d, idx) {
    var isInternal = (d.isInternal === true || d.id === 'DEPOT_KC');
    var badgeInternal = isInternal ? 
      '<span class="px-2 py-0.5 rounded-md text-[9px] font-black bg-blue-100 text-blue-900 border border-blue-200">🏢 រោងចក្រផ្ទាល់</span>' : 
      '<span class="px-2 py-0.5 rounded-md text-[9px] font-black bg-rose-100 text-rose-800 border border-rose-200">🏬 ដេប៉ូដៃគូ</span>';

    var termBadge = (d.payTerms === 'CASH') ? 
      '<span class="px-2 py-0.5 rounded-md text-[9px] font-black bg-emerald-100 text-emerald-900 border border-emerald-300">💵 បង់លុយសុទ្ធ</span>' : 
      '<span class="px-2 py-0.5 rounded-md text-[9px] font-black bg-amber-100 text-amber-900 border border-amber-300">📝 កត់ជំពាក់</span>';

    var editBtn = '<button type="button" onclick="prepareEditDepotById(\'' + d.id + '\')" class="px-2 py-1 bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300 rounded-lg text-[10px] font-black active:scale-90 transition flex items-center gap-1 shadow-2xs">' +
      '<i class="fas fa-pen-to-square text-amber-600"></i> កែប្រែ' +
    '</button>';

    var deleteBtn = isInternal ? 
      '<span class="text-slate-300 text-xs p-1" title="ឃ្លាំងរោងចក្រផ្ទាល់មិនអាចលុបបានឡើយ"><i class="fas fa-lock"></i></span>' : 
      '<button type="button" onclick="deleteDepotById(\'' + d.id + '\')" class="p-1 text-red-400 hover:text-red-600 active:scale-90 transition" title="លុបដេប៉ូនេះ"><i class="fas fa-trash-can text-xs"></i></button>';

    html += '<div class="p-3 bg-slate-50 hover:bg-slate-100 rounded-2xl border border-slate-200 space-y-1.5 transition text-xs">' +
      '<div class="flex items-center justify-between gap-2">' +
        '<div class="flex items-center gap-2 min-w-0 flex-1">' +
          '<div class="w-8 h-8 rounded-xl bg-white border border-slate-200 flex items-center justify-center text-sm shrink-0">' +
            (isInternal ? '💧' : '🏬') +
          '</div>' +
          '<div class="min-w-0 flex-1">' +
            '<b class="text-slate-900 block truncate text-xs">' + d.name + '</b>' +
            '<span class="text-[10px] text-emerald-800 font-bold font-mono">📞 ' + (d.phone || '-') + '</span>' +
          '</div>' +
        '</div>' +
        '<div class="flex items-center gap-1 shrink-0">' +
          badgeInternal +
          termBadge +
        '</div>' +
      '</div>' +

      (d.location ? '<div class="text-[10.5px] text-slate-600 font-medium truncate"><i class="fas fa-location-dot text-rose-500 mr-1"></i>' + d.location + '</div>' : '') +

      '<div class="flex items-center justify-between pt-1 border-t border-slate-200/60 text-[10px]">' +
        (d.mapUrl ? '<a href="' + d.mapUrl + '" target="_blank" class="text-blue-600 font-bold hover:underline flex items-center gap-1"><i class="fas fa-map-location-dot"></i> បើកផែនទី Google Maps</a>' : '<span class="text-slate-400 italic">គ្មាន Link ផែនទី</span>') +
        '<div class="flex items-center gap-1.5">' +
          editBtn +
          deleteBtn +
        '</div>' +
      '</div>' +
    '</div>';
  });

  container.innerHTML = html || '<div class="text-center py-4 text-slate-400 italic text-xs">គ្មានដេប៉ូឡើយ</div>';
}

// ✏️ ៥. រៀបចំកែប្រែដេប៉ូ
function prepareEditDepotById(id) {
  var d = activePartnerDepots.find(item => item.id === id);
  if (!d) return;

  editingDepotId = d.id;

  var titleEl = document.getElementById('depotFormTitle');
  var btnCancel = document.getElementById('btnCancelEditDepot');
  var btnSubmitText = document.getElementById('btnSubmitDepotText');
  var btnSubmit = document.getElementById('btnSubmitDepotAction');

  if (titleEl) titleEl.innerHTML = '<i class="fas fa-pen-to-square text-amber-600"></i> កែសម្រួលដេប៉ូ៖ [' + d.name + ']';
  if (btnCancel) btnCancel.classList.remove('hidden');
  if (btnSubmitText) btnSubmitText.innerText = "រក្សាទុកការកែប្រែ";
  if (btnSubmit) btnSubmit.className = "w-full py-2.5 bg-amber-600 hover:bg-amber-700 text-white font-black rounded-xl text-xs shadow-xs active:scale-95 transition flex items-center justify-center gap-1.5";

  document.getElementById('newDepotName').value = d.name || '';
  document.getElementById('newDepotPhone').value = d.phone || '';
  document.getElementById('newDepotLocation').value = d.location || '';
  document.getElementById('newDepotMapUrl').value = d.mapUrl || '';
  document.getElementById('newDepotPayTerms').value = d.payTerms || 'CREDIT';
}

// ❌ ៦. បោះបង់ការកែប្រែដេប៉ូ
function cancelEditDepot() {
  editingDepotId = null;
  var titleEl = document.getElementById('depotFormTitle');
  var btnCancel = document.getElementById('btnCancelEditDepot');
  var btnSubmitText = document.getElementById('btnSubmitDepotText');
  var btnSubmit = document.getElementById('btnSubmitDepotAction');

  if (titleEl) titleEl.innerHTML = '<i class="fas fa-plus-circle text-rose-600"></i> បង្កើតដេប៉ូដៃគូថ្មី';
  if (btnCancel) btnCancel.classList.add('hidden');
  if (btnSubmitText) btnSubmitText.innerText = "បន្ថែមដេប៉ូ";
  if (btnSubmit) btnSubmit.className = "w-full py-2.5 bg-rose-600 hover:bg-rose-700 text-white font-black rounded-xl text-xs shadow-xs active:scale-95 transition flex items-center justify-center gap-1.5";

  if (document.getElementById('newDepotName')) document.getElementById('newDepotName').value = '';
  if (document.getElementById('newDepotPhone')) document.getElementById('newDepotPhone').value = '';
  if (document.getElementById('newDepotLocation')) document.getElementById('newDepotLocation').value = '';
  if (document.getElementById('newDepotMapUrl')) document.getElementById('newDepotMapUrl').value = '';
  if (document.getElementById('newDepotPayTerms')) document.getElementById('newDepotPayTerms').value = 'CREDIT';
}

// 💾 ៧. រក្សាទុកដេប៉ូ (បង្កើតថ្មី ឬ កែប្រែដេប៉ូចាស់)
async function submitSaveDepot() {
  var nameInp = document.getElementById('newDepotName');
  var phoneInp = document.getElementById('newDepotPhone');
  var locInp = document.getElementById('newDepotLocation');
  var mapInp = document.getElementById('newDepotMapUrl');
  var termsInp = document.getElementById('newDepotPayTerms');

  var name = nameInp ? nameInp.value.trim() : '';
  var phone = phoneInp ? phoneInp.value.trim() : '';
  var loc = locInp ? locInp.value.trim() : '';
  var mapUrl = mapInp ? mapInp.value.trim() : '';
  var payTerms = termsInp ? termsInp.value : 'CREDIT';

  if (!name) {
    if (typeof kcAlert === 'function') {
      await kcAlert({ title: "ខ្វះឈ្មោះដេប៉ូ", message: "សូមបញ្ចូលឈ្មោះដេប៉ូដៃគូ!", type: "warning" });
    } else {
      showToast("សូមបញ្ចូលឈ្មោះដេប៉ូ!", "error");
    }
    if (nameInp) nameInp.focus();
    return;
  }

  // ករណីកែប្រែដេប៉ូចាស់
  if (editingDepotId) {
    var cur = activePartnerDepots.find(d => d.id === editingDepotId);
    if (cur) {
      cur.name = name;
      cur.phone = phone;
      cur.location = loc;
      cur.mapUrl = mapUrl;
      cur.payTerms = payTerms;
    }
  } 
  // ករណីបង្កើតដេប៉ូថ្មី
  else {
    activePartnerDepots.push({
      id: "DEPOT_" + Date.now(),
      name: name,
      phone: phone,
      location: loc,
      mapUrl: mapUrl,
      payTerms: payTerms,
      isInternal: false
    });
  }

  try {
    const { error } = await supabaseClient.from('settings').upsert([
      { key: 'Store_Partner_Depots', value: JSON.stringify(activePartnerDepots) }
    ]);
    if (error) throw error;

    var wasEditing = (editingDepotId !== null);
    cancelEditDepot();
    renderDepotsListUI();

    if (typeof kcAlert === 'function') {
      await kcAlert({
        title: "ជោគជ័យ! 🎉",
        message: wasEditing ? "បានធ្វើបច្ចុប្បន្នភាពដេប៉ូជោគជ័យ!" : "បានបង្កើតដេប៉ូដៃគូថ្មីជោគជ័យ!",
        type: "success"
      });
    } else {
      showToast("បានរក្សាទុកដេប៉ូជោគជ័យ!", "success");
    }

  } catch(err) {
    showToast("កំហុស៖ " + err.message, "error");
  }
}

// 🗑️ ៨. លុបដេប៉ូដៃគូ (ការពារមិនឱ្យលុបឃ្លាំងរោងចក្រ KC)
async function deleteDepotById(id) {
  var d = activePartnerDepots.find(item => item.id === id);
  if (!d) return;

  if (d.isInternal === true || d.id === 'DEPOT_KC') {
    if (typeof kcAlert === 'function') {
      await kcAlert({ title: "ការពារសុវត្ថិភាព", message: "ឃ្លាំងរោងចក្រផ្ទាល់ មិនអាចលុបបានឡើយ!", type: "warning" });
    }
    return;
  }

  var ok = true;
  if (typeof kcConfirm === 'function') {
    ok = await kcConfirm({
      title: "បញ្ជាក់ការលុបដេប៉ូ",
      message: "តើអ្នកពិតជាចង់លុបដេប៉ូដៃគូ [" + d.name + "] នេះមែនទេ?",
      type: "danger",
      confirmText: "យល់ព្រមលុប"
    });
  }

  if (!ok) return;

  activePartnerDepots = activePartnerDepots.filter(item => item.id !== id);

  try {
    const { error } = await supabaseClient.from('settings').upsert([
      { key: 'Store_Partner_Depots', value: JSON.stringify(activePartnerDepots) }
    ]);
    if (error) throw error;

    cancelEditDepot();
    renderDepotsListUI();
    showToast("បានលុបដេប៉ូជោគជ័យ!", "info");

  } catch(err) {
    showToast("កំហុស៖ " + err.message, "error");
  }
}

// ==========================================================================
// 🌟 មុខងារ POP-UP MODALS សម្រាប់ផ្ទាំង SETTINGS នីមួយៗ
// ==========================================================================

// 💵 ១. POP-UP អត្រាប្តូរប្រាក់ (Exchange Rates Modal)
function openExchangeRatesModal() {
  var curUsd = (typeof exchangeRateUSD !== 'undefined') ? exchangeRateUSD : 4100;
  var curThb = (typeof exchangeRateTHB !== 'undefined') ? exchangeRateTHB : 115;
  var existing = document.getElementById('exchangeRatesModal');
  if (existing) existing.remove();

  var html = '<div id="exchangeRatesModal" class="fixed inset-0 z-[7000] flex items-center justify-center p-4 overflow-y-auto">' +
    '<div class="fixed inset-0 bg-slate-950/65 backdrop-blur-xs" onclick="document.getElementById(\'exchangeRatesModal\').remove()"></div>' +
    '<div class="bg-white rounded-3xl shadow-2xl z-10 w-full max-w-sm p-5 space-y-4 text-center relative border border-slate-100 animate-in zoom-in-95 duration-200 my-auto">' +
      '<div class="flex justify-between items-center border-b pb-2">' +
        '<b class="text-sm font-black text-slate-900 flex items-center gap-2"><i class="fas fa-money-bill-transfer text-blue-600"></i> អត្រាប្តូរប្រាក់ (Exchange Rates)</b>' +
        '<button type="button" onclick="document.getElementById(\'exchangeRatesModal\').remove()" class="text-slate-400 hover:text-slate-700 text-lg font-bold">&times;</button>' +
      '</div>' +
      '<div class="space-y-3 text-left text-xs">' +
        '<div class="p-3 bg-blue-50/70 rounded-2xl border-2 border-blue-200 space-y-1">' +
          '<label class="font-black text-blue-900 uppercase block">💵 $1 ដុល្លារ = (... ៛)</label>' +
          '<input type="number" id="set_rate_usd" value="' + curUsd + '" class="font-black border-2 border-blue-300 focus:border-blue-600 p-2.5 rounded-xl w-full text-center text-lg outline-none text-blue-950 bg-white">' +
        '</div>' +
        '<div class="p-3 bg-amber-50/70 rounded-2xl border-2 border-amber-200 space-y-1">' +
          '<label class="font-black text-amber-950 uppercase block">🪙 1฿ បាត = (... ៛)</label>' +
          '<input type="number" id="set_rate_thb" value="' + curThb + '" class="font-black border-2 border-amber-300 focus:border-amber-600 p-2.5 rounded-xl w-full text-center text-lg outline-none text-amber-950 bg-white">' +
        '</div>' +
      '</div>' +
      '<div class="grid grid-cols-2 gap-2 pt-1">' +
        '<button type="button" onclick="document.getElementById(\'exchangeRatesModal\').remove()" class="py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-xs active:scale-95 transition">បិទ</button>' +
        '<button type="button" onclick="saveQuickExchangeRates().then(() => document.getElementById(\'exchangeRatesModal\').remove())" class="py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-black rounded-xl text-xs shadow-md active:scale-95 transition">រក្សាទុក</button>' +
      '</div>' +
    '</div>' +
  '</div>';
  document.body.insertAdjacentHTML('beforeend', html);
}

// 🛵 ២. POP-UP សេវាដឹកជញ្ជូន & ម៉ោងធ្វើការ (Delivery Settings Modal)
async function openDeliverySettingsModal() {
  var existing = document.getElementById('deliverySettingsModal');
  if (existing) existing.remove();

  var html = '<div id="deliverySettingsModal" class="fixed inset-0 z-[7000] flex items-center justify-center p-4 overflow-y-auto">' +
    '<div class="fixed inset-0 bg-slate-950/65 backdrop-blur-xs" onclick="document.getElementById(\'deliverySettingsModal\').remove()"></div>' +
    '<div class="bg-white rounded-3xl shadow-2xl z-10 w-full max-w-sm p-5 space-y-3.5 text-center relative border border-slate-100 animate-in zoom-in-95 duration-200 my-auto">' +
      '<div class="flex justify-between items-center border-b pb-2">' +
        '<b class="text-sm font-black text-slate-900 flex items-center gap-2"><i class="fas fa-truck-fast text-indigo-600"></i> សេវាដឹកជញ្ជូន & ម៉ោងធ្វើការ</b>' +
        '<button type="button" onclick="document.getElementById(\'deliverySettingsModal\').remove()" class="text-slate-400 hover:text-slate-700 text-lg font-bold">&times;</button>' +
      '</div>' +
      '<div class="space-y-3 text-left text-xs">' +
        '<div class="grid grid-cols-2 gap-2">' +
          '<div><label class="font-bold text-slate-500 uppercase block mb-1">ម៉ោងបើក (Open)</label><input type="time" id="set_open_time" class="font-black border p-2 rounded-xl w-full text-center bg-slate-50"></div>' +
          '<div><label class="font-bold text-slate-500 uppercase block mb-1">ម៉ោងបិទ (Close)</label><input type="time" id="set_close_time" class="font-black border p-2 rounded-xl w-full text-center bg-slate-50"></div>' +
        '</div>' +
        '<div class="p-2.5 bg-slate-50 rounded-2xl border border-slate-200">' +
          '<label class="font-bold text-slate-700 uppercase block mb-1">ថ្លៃដឹកធម្មតា (៛)</label>' +
          '<input type="number" id="set_del_fee" placeholder="2000" class="font-black border border-slate-300 p-2 rounded-xl w-full text-center bg-white">' +
        '</div>' +
        '<div class="p-2.5 bg-blue-50/70 rounded-2xl border border-blue-200">' +
          '<label class="font-black text-blue-900 uppercase block mb-1">💧 ទឹកធុង ២០L ដឹក FREE</label>' +
          '<input type="number" id="set_del_min" placeholder="2" class="font-black border-2 border-blue-300 p-2 rounded-xl w-full text-center bg-white">' +
          '<span class="text-[9px] text-blue-700 font-bold block mt-0.5">*កុម្ម៉ង់ចាប់ពី ២ ធុងឡើង Free</span>' +
        '</div>' +
        '<div class="p-2.5 bg-emerald-50 rounded-2xl border-2 border-emerald-300">' +
          '<label class="font-black text-emerald-950 uppercase block mb-1">🍚 ទំនិញទូទៅដឹក FREE</label>' +
          '<input type="number" id="set_del_free_amount" placeholder="50000" class="font-black border-2 border-emerald-400 p-2 rounded-xl w-full text-center bg-white">' +
          '<span class="text-[9px] text-emerald-800 font-bold block mt-0.5">*ទិញអស់ចាប់ពី ៥០,០០០៛ ឡើង Free</span>' +
        '</div>' +
      '</div>' +
      '<div class="grid grid-cols-2 gap-2 pt-1">' +
        '<button type="button" onclick="document.getElementById(\'deliverySettingsModal\').remove()" class="py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-xs active:scale-95 transition">បិទ</button>' +
        '<button type="button" onclick="saveSettingsToSupabase().then(() => document.getElementById(\'deliverySettingsModal\').remove())" class="py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-black rounded-xl text-xs shadow-md active:scale-95 transition">រក្សាទុក</button>' +
      '</div>' +
    '</div>' +
  '</div>';
  document.body.insertAdjacentHTML('beforeend', html);
  await loadSettingsForm();
}

// 🎁 ៣. POP-UP ប្រព័ន្ធ PROMOTION (Promo Settings Modal)
async function openPromoSettingsModal() {
  var existing = document.getElementById('promoSettingsModal');
  if (existing) existing.remove();

  var freeProdOptions = '<option value="">-- រើសទំនិញថែម Free --</option>';
  (allProducts || []).forEach(function(p) { freeProdOptions += '<option value="' + p.name + '">' + p.name + '</option>'; });

  var buyCheckboxesHtml = '';
  (allProducts || []).forEach(function(p) {
    buyCheckboxesHtml += '<label class="flex items-center gap-2 p-1.5 hover:bg-amber-100/60 rounded-xl cursor-pointer transition select-none border border-slate-100 bg-white">' +
      '<input type="checkbox" name="promo_buy_prod_cb" value="' + p.name + '" class="w-4 h-4 accent-amber-600 rounded cursor-pointer shrink-0">' +
      '<span class="text-slate-800 text-xs font-bold leading-tight truncate">' + p.name + '</span>' +
    '</label>';
  });

  var html = '<div id="promoSettingsModal" class="fixed inset-0 z-[7000] flex items-center justify-center p-3 sm:p-4 overflow-y-auto">' +
    '<div class="fixed inset-0 bg-slate-950/65 backdrop-blur-xs" onclick="document.getElementById(\'promoSettingsModal\').remove()"></div>' +
    '<div class="bg-white rounded-3xl shadow-2xl z-10 w-full max-w-md p-5 space-y-3.5 text-center relative border border-slate-100 animate-in zoom-in-95 duration-200 my-auto max-h-[92dvh] flex flex-col">' +
      '<div class="flex justify-between items-center border-b pb-2">' +
        '<b class="text-sm font-black text-slate-900 flex items-center gap-2"><i class="fas fa-gift text-amber-500"></i> ប្រូម៉ូសិនលើ Website</b>' +
        '<button type="button" onclick="document.getElementById(\'promoSettingsModal\').remove()" class="text-slate-400 hover:text-slate-700 text-lg font-bold">&times;</button>' +
      '</div>' +
      '<div class="flex-1 overflow-y-auto space-y-3 text-left text-xs pr-1">' +
        '<div class="flex justify-between items-center bg-amber-50 p-2.5 rounded-2xl border border-amber-200">' +
          '<b class="text-amber-950 text-xs">ស្ថានភាពប្រូម៉ូសិន</b>' +
          '<select id="set_promo_status" class="text-xs font-black border-2 border-amber-400 bg-white rounded-xl p-1.5">' +
            '<option value="OFF">🔕 បិទ (OFF)</option><option value="ON">🔔 បើក (ON)</option>' +
          '</select>' +
        '</div>' +
        '<div class="grid grid-cols-2 gap-2">' +
          '<div><span class="text-[9.5px] font-bold text-slate-500 block mb-0.5">ម៉ោងចាប់ផ្តើម៖</span><input type="datetime-local" id="set_promo_start" class="border p-2 rounded-xl w-full bg-white text-[10px]"></div>' +
          '<div><span class="text-[9.5px] font-bold text-slate-500 block mb-0.5">ម៉ោងបញ្ចប់៖</span><input type="datetime-local" id="set_promo_end" class="border p-2 rounded-xl w-full bg-white text-[10px]"></div>' +
        '</div>' +
        '<div><label class="text-[10px] font-bold text-slate-600 block mb-1">ពាក្យផ្សាយ Promotion លើក្បាលទំព័រ</label><input type="text" id="set_promo_banner" placeholder="ឧ៖ 🎁 ប្រូម៉ូសិនពិសេស..." class="border p-2 rounded-xl w-full font-bold bg-white"></div>' +
        '<div class="p-3 bg-slate-50 border-2 border-dashed border-amber-300 rounded-2xl flex items-center justify-between gap-2">' +
          '<div class="flex items-center gap-2">' +
            '<img id="promoBannerImgPreview" src="https://cdn-icons-png.flaticon.com/512/3100/3100566.png" class="w-14 h-10 object-cover rounded-xl border bg-white">' +
            '<span class="text-[10px] text-slate-500 font-bold" id="promoImgStatusNote">រូបភាព Banner</span>' +
            '<input type="hidden" id="set_promo_img_base64" value="">' +
          '</div>' +
          '<label class="cursor-pointer px-3 py-1.5 bg-amber-500 hover:bg-amber-600 text-white font-bold rounded-xl text-xs active:scale-95 transition"><i class="fas fa-image mr-1"></i> រើសរូប<input type="file" accept="image/*" onchange="previewPromoBannerFile(this)" class="hidden"></label>' +
        '</div>' +
        '<div class="p-3 bg-amber-50/70 rounded-2xl border border-amber-300 space-y-2">' +
          '<div class="flex justify-between items-center mb-1"><span class="text-[10px] font-black text-amber-950 uppercase">១. ធីកទំនិញដែលត្រូវទិញ (Multi-Select)៖</span><button type="button" onclick="toggleAllPromoCheckboxes(true)" class="text-[10px] text-blue-600 font-bold">រើសទាំងអស់</button></div>' +
          '<div class="max-h-28 overflow-y-auto p-1 bg-white rounded-xl border border-amber-200 grid grid-cols-1 gap-1">' + buyCheckboxesHtml + '</div>' +
          '<div class="grid grid-cols-3 gap-1.5 pt-1">' +
            '<div><span class="text-[9px] font-bold block mb-0.5">ចំនួនទិញ៖</span><input type="number" id="pr_buy_qty" value="1" class="font-black border p-1.5 rounded-xl w-full text-center bg-white"></div>' +
            '<div><span class="text-[9px] font-bold block mb-0.5">ថែម Free៖</span><select id="pr_free_prod" class="font-bold border p-1.5 rounded-xl w-full bg-white text-[10px]">' + freeProdOptions + '</select></div>' +
            '<div><span class="text-[9px] font-bold block mb-0.5">ចំនួនថែម៖</span><input type="number" id="pr_free_qty" value="1" class="font-black border p-1.5 rounded-xl w-full text-center bg-white"></div>' +
          '</div>' +
          '<button type="button" onclick="addNewPromoRule()" class="w-full py-2 bg-amber-500 hover:bg-amber-600 text-white font-black rounded-xl text-xs shadow-xs active:scale-95 transition"><i class="fas fa-plus mr-1"></i> បញ្ចូលលក្ខខណ្ឌ Promotion</button>' +
          '<div id="activePromoRulesContainer" class="space-y-1 pt-1"></div>' +
        '</div>' +
      '</div>' +
      '<div class="grid grid-cols-2 gap-2 pt-1 border-t">' +
        '<button type="button" onclick="document.getElementById(\'promoSettingsModal\').remove()" class="py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-xs active:scale-95 transition">បិទ</button>' +
        '<button type="button" onclick="saveSettingsToSupabase().then(() => document.getElementById(\'promoSettingsModal\').remove())" class="py-2.5 bg-amber-600 hover:bg-amber-700 text-white font-black rounded-xl text-xs shadow-md active:scale-95 transition">រក្សាទុក</button>' +
      '</div>' +
    '</div>' +
  '</div>';
  document.body.insertAdjacentHTML('beforeend', html);
  await loadSettingsForm();
}

// 🖼️ ៤. POP-UP ផ្ទាំងស្លាយលើ WEB (Slides Settings Modal)
async function openSlidesSettingsModal() {
  var existing = document.getElementById('slidesSettingsModal');
  if (existing) existing.remove();

  var html = '<div id="slidesSettingsModal" class="fixed inset-0 z-[7000] flex items-center justify-center p-3 sm:p-4 overflow-y-auto">' +
    '<div class="fixed inset-0 bg-slate-950/65 backdrop-blur-xs" onclick="document.getElementById(\'slidesSettingsModal\').remove()"></div>' +
    '<div class="bg-white rounded-3xl shadow-2xl z-10 w-full max-w-md p-5 space-y-3.5 text-center relative border border-slate-100 animate-in zoom-in-95 duration-200 my-auto max-h-[92dvh] flex flex-col">' +
      '<div class="flex justify-between items-center border-b pb-2">' +
        '<b class="text-sm font-black text-slate-900 flex items-center gap-2"><i class="fas fa-images text-teal-600"></i> គ្រប់គ្រងផ្ទាំងស្លាយ Web (Slides)</b>' +
        '<button type="button" onclick="document.getElementById(\'slidesSettingsModal\').remove()" class="text-slate-400 hover:text-slate-700 text-lg font-bold">&times;</button>' +
      '</div>' +
      '<div class="grid grid-cols-4 gap-1 p-1 bg-slate-100 rounded-2xl border text-xs font-bold">' +
        '<button type="button" id="tabSlide_0" onclick="switchSlideEditTab(0)" class="py-1.5 rounded-xl bg-teal-700 text-white text-[11px]">ស្លាយ ១</button>' +
        '<button type="button" id="tabSlide_1" onclick="switchSlideEditTab(1)" class="py-1.5 rounded-xl text-slate-600 hover:bg-white text-[11px]">ស្លាយ ២</button>' +
        '<button type="button" id="tabSlide_2" onclick="switchSlideEditTab(2)" class="py-1.5 rounded-xl text-slate-600 hover:bg-white text-[11px]">ស្លាយ ៣</button>' +
        '<button type="button" id="tabSlide_3" onclick="switchSlideEditTab(3)" class="py-1.5 rounded-xl text-slate-600 hover:bg-white text-[11px]">ស្លាយ ៤</button>' +
      '</div>' +
      '<div class="flex-1 overflow-y-auto space-y-2 text-left text-xs pr-1">' +
        '<div class="p-2.5 bg-slate-50 border-2 border-dashed border-teal-300 rounded-2xl flex items-center justify-between gap-2">' +
          '<div class="flex items-center gap-2">' +
            '<img id="slideImgPreview" src="https://cdn-icons-png.flaticon.com/512/3100/3100566.png" class="w-16 h-12 object-cover rounded-xl border bg-white">' +
            '<span class="text-[10px] text-slate-600 font-bold" id="slideImgTitleHint">រូបភាពស្លាយ</span>' +
          '</div>' +
          '<div class="flex items-center gap-1">' +
            '<label class="cursor-pointer px-2.5 py-1.5 bg-teal-600 hover:bg-teal-700 text-white font-bold rounded-xl text-xs active:scale-95 transition"><i class="fas fa-camera mr-1"></i> រើសរូប<input type="file" accept="image/*" onchange="previewSlideImageFile(this)" class="hidden"></label>' +
            '<button type="button" onclick="removeSlideImage()" class="p-1.5 text-red-500 hover:bg-red-50 rounded-lg"><i class="fas fa-trash-can text-xs"></i></button>' +
          '</div>' +
        '</div>' +
        '<div><label class="text-[10px] font-black block mb-0.5">ស្ថានភាពស្លាយនេះ (Status) *</label><select id="inp_slide_status" onchange="onSlideFieldChanged()" class="font-black border border-teal-400 bg-teal-50 p-2 rounded-xl w-full text-xs"><option value="ON">🔔 បើក (ON)</option><option value="OFF">🔕 បិទ (OFF)</option></select></div>' +
        '<div><label class="text-[10px] font-bold text-slate-500 block mb-0.5">ផ្លាកសម្គាល់ (Tag)</label><input type="text" id="inp_slide_tag" oninput="onSlideFieldChanged()" class="font-bold border p-2 rounded-xl w-full bg-white"></div>' +
        '<div><label class="text-[10px] font-bold text-slate-500 block mb-0.5">ចំណងជើងធំ (Title) *</label><input type="text" id="inp_slide_title" oninput="onSlideFieldChanged()" class="font-black border p-2 rounded-xl w-full bg-white text-xs"></div>' +
        '<div><label class="text-[10px] font-bold text-slate-500 block mb-0.5">ការពិពណ៌នា (Description)</label><textarea id="inp_slide_desc" oninput="onSlideFieldChanged()" rows="2" class="font-bold border p-2 rounded-xl w-full bg-white text-xs"></textarea></div>' +
      '</div>' +
      '<div class="grid grid-cols-2 gap-2 pt-1 border-t">' +
        '<button type="button" onclick="document.getElementById(\'slidesSettingsModal\').remove()" class="py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-xs active:scale-95 transition">បិទ</button>' +
        '<button type="button" onclick="saveSlidesConfigToSupabase().then(() => document.getElementById(\'slidesSettingsModal\').remove())" class="py-2.5 bg-teal-700 hover:bg-teal-800 text-white font-black rounded-xl text-xs shadow-md active:scale-95 transition">រក្សាទុកស្លាយ</button>' +
      '</div>' +
    '</div>' +
  '</div>';
  document.body.insertAdjacentHTML('beforeend', html);
  await loadSettingsForm();
  switchSlideEditTab(0);
}

// 🔔 ៥. POP-UP TELEGRAM BOT ALERTS (Telegram Settings Modal)
async function openTelegramSettingsModal() {
  var existing = document.getElementById('telegramSettingsModal');
  if (existing) existing.remove();

  var html = '<div id="telegramSettingsModal" class="fixed inset-0 z-[7000] flex items-center justify-center p-4 overflow-y-auto">' +
    '<div class="fixed inset-0 bg-slate-950/65 backdrop-blur-xs" onclick="document.getElementById(\'telegramSettingsModal\').remove()"></div>' +
    '<div class="bg-white rounded-3xl shadow-2xl z-10 w-full max-w-sm p-5 space-y-3.5 text-center relative border border-slate-100 animate-in zoom-in-95 duration-200 my-auto">' +
      '<div class="flex justify-between items-center border-b pb-2">' +
        '<b class="text-sm font-black text-slate-900 flex items-center gap-2"><i class="fab fa-telegram text-blue-500"></i> Telegram Bot Alerts</b>' +
        '<button type="button" onclick="document.getElementById(\'telegramSettingsModal\').remove()" class="text-slate-400 hover:text-slate-700 text-lg font-bold">&times;</button>' +
      '</div>' +
      '<div class="flex justify-between items-center bg-slate-50 p-2.5 rounded-2xl border">' +
        '<span class="text-xs font-bold text-slate-700">ស្ថានភាព Alert</span>' +
        '<div class="flex items-center gap-1.5">' +
          '<button type="button" id="btnToggleTelegramStatus" onclick="toggleTelegramAlertStatusLive()" class="px-2.5 py-1 rounded-xl text-xs font-black shadow-xs"></button>' +
          '<button type="button" onclick="testTelegramAlertNow()" class="px-2 py-1 bg-blue-50 text-blue-700 text-xs font-bold rounded-xl border border-blue-200">🔔 តេស្ត</button>' +
        '</div>' +
      '</div>' +
      '<div class="space-y-2 text-left text-xs">' +
        '<div><span class="text-[9.5px] font-bold text-slate-500 block mb-0.5">🔑 Bot Token៖</span><input type="password" id="set_tg_token" class="border p-2 rounded-xl w-full font-mono bg-white text-xs"></div>' +
        '<div><span class="text-[9.5px] font-bold text-slate-500 block mb-0.5">🏢 Chat ID ថៅកែ (លក់/ចំណាយ/ស្តុក)៖</span><input type="text" id="set_tg_chatid" class="border p-2 rounded-xl w-full font-mono bg-white text-xs"></div>' +
        '<div><span class="text-[9.5px] font-black text-blue-900 block mb-0.5">🛵 Chat ID ក្រុមអ្នកដឹក (ចាត់ចែងដឹកទឹក)៖</span><input type="text" id="set_tg_driver_chatid" class="border-2 border-blue-300 p-2 rounded-xl w-full font-mono bg-blue-50/50 text-blue-950 text-xs"></div>' +
      '</div>' +
      '<div class="grid grid-cols-2 gap-2 pt-1">' +
        '<button type="button" onclick="document.getElementById(\'telegramSettingsModal\').remove()" class="py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-xs active:scale-95 transition">បិទ</button>' +
        '<button type="button" onclick="saveSettingsToSupabase().then(() => document.getElementById(\'telegramSettingsModal\').remove())" class="py-2.5 bg-green-600 hover:bg-green-700 text-white font-black rounded-xl text-xs shadow-md active:scale-95 transition">រក្សាទុក</button>' +
      '</div>' +
    '</div>' +
  '</div>';
  document.body.insertAdjacentHTML('beforeend', html);
  await loadSettingsForm();
}

// 🔘 មុខងារប្តូរស្ថានភាព Telegram ON/OFF
function toggleTelegramAlertStatusLive() {
  currentTelegramAlertStatus = (currentTelegramAlertStatus === 'ON') ? 'OFF' : 'ON';
  updateTelegramButtonUI(currentTelegramAlertStatus);
}

function updateTelegramButtonUI(status) {
  currentTelegramAlertStatus = (status || 'ON').toUpperCase();
  var btn = document.getElementById('btnToggleTelegramStatus');
  if (!btn) return;
  if (currentTelegramAlertStatus === 'ON') {
    btn.className = "px-3 py-1.5 rounded-xl text-xs font-black shadow-xs active:scale-95 transition flex items-center gap-1.5 bg-emerald-600 text-white";
    btn.innerHTML = '<i class="fas fa-bell"></i> បើក (ON)';
  } else {
    btn.className = "px-3 py-1.5 rounded-xl text-xs font-black shadow-xs active:scale-95 transition flex items-center gap-1.5 bg-slate-200 text-slate-600";
    btn.innerHTML = '<i class="fas fa-bell-slash"></i> បិទ (OFF)';
  }
}

// 🖼️ មុខងារ Preview រូប Banner Promotion
function previewPromoBannerFile(input) {
  if (input.files && input.files[0]) {
    var file = input.files[0];
    var reader = new FileReader();
    reader.onload = function(e) {
      var img = new Image();
      img.onload = function() {
        var canvas = document.createElement('canvas');
        var maxDim = 800;
        var w = img.width, h = img.height;
        if (w > h) {
          if (w > maxDim) { h = Math.round((h * maxDim) / w); w = maxDim; }
        } else {
          if (h > maxDim) { w = Math.round((w * maxDim) / h); h = maxDim; }
        }
        canvas.width = w; canvas.height = h;
        var ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, w, h);
        var base64 = canvas.toDataURL('image/jpeg', 0.85);

        var preview = document.getElementById('promoBannerImgPreview');
        var hiddenInp = document.getElementById('set_promo_img_base64');
        var note = document.getElementById('promoImgStatusNote');
        if (preview) preview.src = base64;
        if (hiddenInp) hiddenInp.value = base64;
        if (note) note.innerHTML = '<span class="text-emerald-700 font-black">✔️ បានភ្ជាប់រូប Banner រួចរាល់</span>';
      };
      img.src = e.target.result;
    };
    reader.readAsDataURL(file);
  }
}

// 🔘 មុខងារជំនួយរើស ឬដោះធីក Checkboxes ក្នុង Promotion
function toggleAllPromoCheckboxes(check) {
  document.querySelectorAll('input[name="promo_buy_prod_cb"]').forEach(function(cb) {
    cb.checked = check;
  });
}

// ➕ មុខងារបន្ថែមលក្ខខណ្ឌ Promotion ថ្មី (គាំទ្រធីកទំនិញច្រើនមុខព្រមគ្នា)
function addNewPromoRule() {
  var checkedBoxes = document.querySelectorAll('input[name="promo_buy_prod_cb"]:checked');
  var buyQ = parseFloat(document.getElementById('pr_buy_qty') ? document.getElementById('pr_buy_qty').value || 1 : 1);
  var freeP = document.getElementById('pr_free_prod') ? document.getElementById('pr_free_prod').value : '';
  var freeQ = parseFloat(document.getElementById('pr_free_qty') ? document.getElementById('pr_free_qty').value || 1 : 1);

  if (checkedBoxes.length === 0) {
    showToast("សូមធីកជ្រើសរើសមុខទំនិញដែលត្រូវទិញយ៉ាងហោចណាស់ ១ មុខ!", "error");
    return;
  }
  if (!freeP) {
    showToast("សូមជ្រើសរើសមុខទំនិញដែលត្រូវថែម Free!", "error");
    return;
  }

  var addedCount = 0;
  checkedBoxes.forEach(function(cb) {
    var buyP = cb.value;
    var exists = currentPromoRules.some(function(r) {
      return r.buyProduct.trim().toLowerCase() === buyP.trim().toLowerCase() && r.freeProduct.trim().toLowerCase() === freeP.trim().toLowerCase();
    });

    if (!exists) {
      currentPromoRules.push({
        buyProduct: buyP,
        buyQty: buyQ,
        freeProduct: freeP,
        freeQty: freeQ
      });
      addedCount++;
    }
  });

  renderPromoRulesList();
  toggleAllPromoCheckboxes(false);
  showToast("បានបញ្ចូល Promotion ចំនួន " + addedCount + " មុខទំនិញជោគជ័យ!", "success");
}

// 🗑️ លុបលក្ខខណ្ឌ Promotion
function deletePromoRule(idx) {
  currentPromoRules.splice(idx, 1);
  renderPromoRulesList();
}

// 📋 បង្ហាញបញ្ជីលក្ខខណ្ឌ Promotion កំពុងមាន
function renderPromoRulesList() {
  var container = document.getElementById('activePromoRulesContainer');
  if (!container) return;

  if (currentPromoRules.length === 0) {
    container.innerHTML = '<div class="text-center py-2.5 text-gray-400 italic text-[11px] bg-white rounded-xl border border-dashed border-amber-200">មិនទាន់មានលក្ខខណ្ឌថែមទំនិញនៅឡើយទេ</div>';
    return;
  }

  var html = '';
  currentPromoRules.forEach(function(r, idx) {
    html += '<div class="bg-white p-2.5 rounded-xl border border-amber-300 flex items-center justify-between text-xs shadow-2xs">' +
      '<div class="space-y-0.5">' +
        '<div class="text-slate-800 font-black">ទិញ <b>' + r.buyProduct + '</b> x ' + r.buyQty + '</div>' +
        '<div class="text-emerald-700 font-bold flex items-center gap-1 text-[11px]"><i class="fas fa-gift text-amber-500"></i> ថែម Free <b>' + r.freeProduct + '</b> x ' + r.freeQty + '</div>' +
      '</div>' +
      '<button type="button" onclick="deletePromoRule(' + idx + ')" class="p-1.5 text-red-400 hover:text-red-600 active:scale-90 transition" title="លុប"><i class="fas fa-trash-can"></i></button>' +
    '</div>';
  });
  container.innerHTML = html;
}

// 📥 ទាញយកទិន្នន័យការកំណត់ពី Supabase
async function loadSettingsForm() {
  try {
    const { data } = await supabaseClient
      .from('settings')
      .select('*')
      .not('key', 'ilike', 'Telegram_%');

    var tgStatus = "ON";

    if (data) {
      data.forEach(function(r) {
        if (r.key === 'Store_Open_Time') { var el = document.getElementById('set_open_time'); if (el) el.value = r.value; }
        if (r.key === 'Store_Close_Time') { var el = document.getElementById('set_close_time'); if (el) el.value = r.value; }
        if (r.key === 'Delivery_Fee_Standard') { var el = document.getElementById('set_del_fee'); if (el) el.value = r.value; }
        if (r.key === 'Delivery_Free_Min_Qty') { var el = document.getElementById('set_del_min'); if (el) el.value = r.value; }
        if (r.key === 'Delivery_Free_Min_Amount') { var el = document.getElementById('set_del_free_amount'); if (el) el.value = r.value; }
        if (r.key === 'Store_Slides_Config' && r.value) {
          try { currentSlidesData = JSON.parse(r.value); } catch(e) {}
        }

        if (r.key === 'Promo_Status') { var el = document.getElementById('set_promo_status'); if (el) el.value = r.value; }
        if (r.key === 'Promo_Start_Time') { var el = document.getElementById('set_promo_start'); if (el) el.value = r.value; }
        if (r.key === 'Promo_End_Time') { var el = document.getElementById('set_promo_end'); if (el) el.value = r.value; }
        if (r.key === 'Promo_Banner_Text') { var el = document.getElementById('set_promo_banner'); if (el) el.value = r.value; }
        if (r.key === 'Promo_Banner_Img') {
          var pi = document.getElementById('promoBannerImgPreview');
          var ph = document.getElementById('set_promo_img_base64');
          if (pi && r.value) pi.src = r.value;
          if (ph) ph.value = r.value || '';
        }
        if (r.key === 'Promo_Rules') {
          try { currentPromoRules = JSON.parse(r.value || '[]'); } catch(e) { currentPromoRules = []; }
        }

        if (r.key === 'Exchange_Rate_USD') { var el = document.getElementById('set_rate_usd'); if (el) el.value = r.value; }
        if (r.key === 'Exchange_Rate_THB') { var el = document.getElementById('set_rate_thb'); if (el) el.value = r.value; }
      });
    }

    var tgTokenEl = document.getElementById('set_tg_token');
    if (tgTokenEl && currentUser && currentUser.sessionToken) {
      const { data: tgData } = await supabaseClient.rpc('admin_get_telegram_settings', { p_token: currentUser.sessionToken });
      var tgRow = Array.isArray(tgData) ? tgData[0] : tgData;
      if (tgRow) {
        tgTokenEl.value = '';
        tgTokenEl.placeholder = tgRow.has_token ? '•••••••• (បានរក្សាទុក - វាយថ្មីបើចង់ប្តូរ)' : 'វាយ Bot Token នៅទីនេះ...';
        var elChat = document.getElementById('set_tg_chatid'); if (elChat) elChat.value = tgRow.chat_id || '';
        var elDrv = document.getElementById('set_tg_driver_chatid'); if (elDrv) elDrv.value = tgRow.driver_chat_id || '';
        tgStatus = tgRow.alert_status || 'ON';
      }
    }

    renderPromoRulesList();
    updateTelegramButtonUI(tgStatus);
  } catch(e) {}
}


// 💾 មុខងាររក្សាទុកការកំណត់ឆ្លាតវៃ (រក្សាទុកតែប្រអប់ណាដែលមានលើអេក្រង់ មិនលុបទិន្នន័យចាស់ឡើយ)
async function saveSettingsToSupabase() {
  var rows = [];

  // ១. ពិនិត្យម៉ោងធ្វើការ & សេវាដឹកជញ្ជូន (បើមានលើអេក្រង់)
  var elOpen = document.getElementById('set_open_time');
  var elClose = document.getElementById('set_close_time');
  var elFee = document.getElementById('set_del_fee');
  var elMin = document.getElementById('set_del_min');
  var elFreeAmt = document.getElementById('set_del_free_amount');

  if (elOpen) rows.push({ key: 'Store_Open_Time', value: elOpen.value });
  if (elClose) rows.push({ key: 'Store_Close_Time', value: elClose.value });
  if (elFee) rows.push({ key: 'Delivery_Fee_Standard', value: elFee.value });
  if (elMin) rows.push({ key: 'Delivery_Free_Min_Qty', value: elMin.value });
  if (elFreeAmt) rows.push({ key: 'Delivery_Free_Min_Amount', value: elFreeAmt.value });

  // ២. ពិនិត្យប្រព័ន្ធ Promotion (បើមានលើអេក្រង់)
  var elPromoStatus = document.getElementById('set_promo_status');
  var elPromoStart = document.getElementById('set_promo_start');
  var elPromoEnd = document.getElementById('set_promo_end');
  var elPromoBanner = document.getElementById('set_promo_banner');
  var elPromoImg = document.getElementById('set_promo_img_base64');

  if (elPromoStatus) rows.push({ key: 'Promo_Status', value: elPromoStatus.value });
  if (elPromoStart) rows.push({ key: 'Promo_Start_Time', value: elPromoStart.value });
  if (elPromoEnd) rows.push({ key: 'Promo_End_Time', value: elPromoEnd.value });
  if (elPromoBanner) rows.push({ key: 'Promo_Banner_Text', value: elPromoBanner.value.trim() });
  if (elPromoImg && elPromoImg.value) rows.push({ key: 'Promo_Banner_Img', value: elPromoImg.value });
  if (elPromoStatus) {
    rows.push({ key: 'Promo_Rules', value: JSON.stringify(currentPromoRules || []) });
  }

// ៣. ពិនិត្យ Telegram Bot Settings (បើមានលើអេក្រង់)
  var elTgToken = document.getElementById('set_tg_token');
  var elTgChat = document.getElementById('set_tg_chatid');
  var elTgDriverChat = document.getElementById('set_tg_driver_chatid');

  // ៤. ពិនិត្យអត្រាប្តូរប្រាក់ (បើមានលើអេក្រង់)
  var elRateUsd = document.getElementById('set_rate_usd');
  var elRateThb = document.getElementById('set_rate_thb');
  if (elRateUsd) rows.push({ key: 'Exchange_Rate_USD', value: elRateUsd.value });
  if (elRateThb) rows.push({ key: 'Exchange_Rate_THB', value: elRateThb.value });

  if (rows.length === 0 && !elTgToken) return;

  try {
    if (elTgToken) {
      const { error: tgErr } = await supabaseClient.rpc('admin_save_telegram_settings', {
        p_token: currentUser.sessionToken || '',
        p_tg_token: elTgToken.value.trim(),
        p_chat_id: elTgChat ? elTgChat.value.trim() : '',
        p_driver_chat_id: elTgDriverChat ? elTgDriverChat.value.trim() : '',
        p_status: currentTelegramAlertStatus || 'ON'
      });
      if (tgErr) throw tgErr;
    }

    if (rows.length > 0) {
      const { error } = await supabaseClient.from('settings').upsert(rows);
      if (error) throw error;
    }

    showToast("បានរក្សាទុកការកំណត់ជោគជ័យ!", "success");
    await loadSettingsAndTelegram();
  } catch(err) {
    showToast("កំហុស៖ " + err.message, "error");
  }
}

// 🔔 មុខងារតេស្ត Telegram បាញ់សារទៅកាន់ Group ទាំង ២ (Group ថៅកែ និង Group អ្នកដឹក)
async function testTelegramAlertNow() {
  if (currentTelegramAlertStatus === "OFF") {
    showToast("⚠️ ប្រព័ន្ធ Telegram កំពុងបិទ (OFF)! សូមចុចបើក (ON) ជាមុនសិន", "warning");
    return;
  }

  var bossId = document.getElementById('set_tg_chatid') ? document.getElementById('set_tg_chatid').value.trim() : '';
  var driverId = document.getElementById('set_tg_driver_chatid') ? document.getElementById('set_tg_driver_chatid').value.trim() : '';

  if (!bossId && !driverId) {
    showToast("សូមបញ្ចូល Chat ID ជាមុនសិន!", "error");
    return;
  }

  var timeKhNow = new Date().toLocaleString('km-KH', {
    timeZone: 'Asia/Phnom_Penh',
    dateStyle: 'short',
    timeStyle: 'short'
  });

  if (bossId) {
    await sendTelegramAlert("🏢 <b>[KC WATER - តេស្ត Group ថៅកែ / រោងចក្រ]</b>\n\n✅ Group នេះត្រៀមទទួលដំណឹង៖\n• ភ្ញៀវដកទឹក / លក់នៅកន្លែង (POS)\n• ការទូទាត់លុយ, ចំណាយ និងស្តុក\n🕒 ម៉ោង៖ " + timeKhNow, 'BOSS');
  }

  if (driverId) {
    await sendTelegramAlert("🛵 <b>[KC WATER - តេស្ត Group អ្នកដឹកជញ្ជូន]</b>\n\n✅ Group នេះត្រៀមទទួលដំណឹង៖\n• បេសកកម្មដឹកទឹក Online ថ្មីៗ\n• ឈ្មោះភ្ញៀវ លេខទូរស័ព្ទ និងចំនួនទឹក\n• Link ផែនទី Google Maps នាំផ្លូវ\n🕒 ម៉ោង៖ " + timeKhNow, 'DRIVER');
  }

  showToast("បានផ្ញើសារតេស្តទៅកាន់ Group ទាំង ២!", "success");
}

// ==========================================
// 🏠 ៦. ទំព័រដើមគណនីម៉ូយប្រចាំ (CUSTOMER PORTAL - CUSTPORTAL)
// ==========================================
async function renderCustomerPortalHome() {
  var area = document.getElementById('contentArea');
  if (!area) return;

  var userPhoneText = (currentUser && currentUser.phone) ? currentUser.phone : 'មិនទាន់មានលេខទូរស័ព្ទ';

  area.innerHTML = '<div class="max-w-2xl mx-auto space-y-4">' +
    '<div class="card border-t-4 border-green-600 bg-gradient-to-r from-green-800 to-green-700 text-white p-5 shadow-xl rounded-3xl">' +
      '<div class="flex justify-between items-start">' +
        '<div>' +
          '<span id="cpBadgeType" class="text-[10px] bg-green-900/80 px-2.5 py-0.5 rounded-full font-bold uppercase tracking-wider border border-green-400/40">គណនីម៉ូយប្រចាំ KC WATER</span>' +
          '<h2 class="text-xl sm:text-2xl font-black mt-1">👋 សួស្តី, ' + currentUser.fullName + '</h2>' +
          '<div id="cpMyPhoneDisplay" class="text-xs text-yellow-300 font-bold mt-1 flex items-center gap-1.5">' +
            '<i class="fas fa-phone text-[10px]"></i>' +
            '<span>' + userPhoneText + '</span>' +
          '</div>' +
          '<p class="text-[10.5px] text-green-100/90 mt-0.5">ប្រព័ន្ធត្រួតពិនិត្យការដកទឹក តម្លៃ និងទូទាត់ប្រាក់</p>' +
        '</div>' +
        '<div class="flex gap-1.5">' +
          '<button onclick="openEditMyPhoneModal()" title="កែប្រែ/បន្ថែមលេខទូរស័ព្ទ" class="w-9 h-9 rounded-xl bg-white/20 hover:bg-white/30 text-yellow-300 flex items-center justify-center text-sm active:scale-95 transition shadow-sm border border-white/20"><i class="fas fa-phone-flip"></i></button>' +
          '<button onclick="openChangePasswordModal()" title="ប្តូរលេខសម្ងាត់" class="w-9 h-9 rounded-xl bg-white/20 hover:bg-white/30 text-white flex items-center justify-center text-sm active:scale-95 transition shadow-sm border border-white/20"><i class="fas fa-key"></i></button>' +
          '<button onclick="openContactEnterpriseModal()" title="ទាក់ទងរោងចក្រ" class="w-9 h-9 rounded-xl bg-white/20 hover:bg-white/30 text-white flex items-center justify-center text-sm active:scale-95 transition shadow-sm border border-white/20"><i class="fas fa-headset"></i></button>' +
        '</div>' +
      '</div>' +
      '<div class="grid grid-cols-2 gap-2 mt-4 pt-3 border-t border-green-600/60">' +
        '<button onclick="openMyPricesModal()" class="py-2 px-3 bg-white/15 hover:bg-white/25 rounded-xl text-xs font-bold text-white flex items-center justify-center gap-1.5 active:scale-95 transition"><i class="fas fa-tags text-yellow-300"></i> តម្លៃទឹករបស់ខ្ញុំ</button>' +
        '<button onclick="viewMyMonthlyStatement()" class="py-2 px-3 bg-white/15 hover:bg-white/25 rounded-xl text-xs font-bold text-white flex items-center justify-center gap-1.5 active:scale-95 transition"><i class="fas fa-file-invoice text-emerald-300"></i> កាតគ្រីខែនេះ</button>' +
      '</div>' +
    '</div>' +

    '<div class="grid grid-cols-1 sm:grid-cols-3 gap-3">' +
      '<div class="dash-card border-l-4 border-blue-500 shadow-md p-4 bg-white rounded-2xl"><div class="text-xs font-bold text-gray-500 uppercase">ដកទឹកថ្ងៃនេះ</div><div id="cpTodayTotal" class="mt-2 text-base sm:text-lg font-black text-blue-900">0 ៛</div></div>' +
      '<div class="dash-card border-l-4 border-orange-500 shadow-md p-4 bg-white rounded-2xl"><div class="text-xs font-bold text-gray-500 uppercase">បំណុលចាស់ពីមុន</div><div id="cpOldDebt" class="mt-2 text-base sm:text-lg font-black text-orange-700">0 ៛</div></div>' +
      '<div onclick="loadModule(\'CustBottles\')" class="dash-card border-l-4 border-purple-500 shadow-md p-4 bg-white rounded-2xl cursor-pointer hover:bg-purple-50/50 transition active:scale-95"><div class="text-xs font-bold text-gray-500 uppercase flex justify-between items-center"><span>សំបកធុងកំពុងខ្ចី</span><i class="fas fa-chevron-right text-gray-400 text-xs"></i></div><div id="cpBorrowedBottles" class="mt-2 text-base sm:text-lg font-black text-purple-800">0 ធុង</div></div>' +
    '</div>' +

    '<div class="card border-t-4 border-emerald-600 bg-emerald-50/70 p-5 rounded-3xl border border-emerald-200 text-center space-y-3 shadow-lg">' +
      '<div class="text-xs font-bold text-emerald-900 uppercase tracking-wider">សរុបទឹកប្រាក់ត្រូវទូទាត់ទាំងអស់</div>' +
      '<div id="cpGrandTotalDue" class="text-2xl sm:text-3xl font-black text-emerald-800">0 ៛</div>' +
      '<div class="grid grid-cols-2 gap-2.5 pt-1">' +
        '<button type="button" onclick="openCustomerPortalPayment(\'CASH\')" class="py-3 px-2 bg-gradient-to-r from-emerald-600 to-green-700 hover:from-emerald-700 text-white rounded-2xl font-black text-xs shadow-md flex items-center justify-center gap-1.5 active:scale-95 transition">' +
          '<i class="fas fa-money-bill-wave text-base"></i> 💵 បង់លុយសុទ្ធ (ជូនអ្នកដឹក)' +
        '</button>' +
        '<button type="button" onclick="openCustomerPortalPayment(\'ABA\')" class="py-3 px-2 bg-gradient-to-r from-red-600 via-pink-600 to-blue-700 text-white rounded-2xl font-black text-xs shadow-md flex items-center justify-center gap-1.5 active:scale-95 transition">' +
          '<i class="fas fa-qrcode text-base"></i> 📱 ស្កេន ABA / ចម្រុះ' +
        '</button>' +
      '</div>' +
    '</div>' +

    '<div class="card border-t-4 border-blue-600 shadow-xl p-5 mb-0">' +
      '<div class="flex justify-between items-center mb-3">' +
        '<h3 class="font-extrabold text-gray-800 text-sm sm:text-base flex items-center gap-2"><i class="fas fa-boxes text-blue-600"></i>ទំនិញដកថ្ងៃនេះ (មិនទាន់ទូទាត់)</h3>' +
        '<button onclick="loadModule(\'CustHistory\')" class="text-xs font-bold text-blue-600 hover:underline">មើលប្រវត្តិដកទំនិញ ➔</button>' +
      '</div>' +
      '<div class="overflow-x-auto rounded-xl border"><table class="w-full text-left text-xs border-collapse"><thead><tr class="bg-gray-100 text-gray-700 font-bold border-b"><th class="p-2.5">ម៉ោង</th><th class="p-2.5">មុខទំនិញ</th><th class="p-2.5 text-center">ចំនួន</th><th class="p-2.5 text-right">សរុប</th></tr></thead><tbody id="cpTodayItemsTbody"><tr><td colspan="4" class="p-4 text-center text-gray-400 italic">កំពុងទាញទិន្នន័យ...</td></tr></tbody></table></div>' +
    '</div>' +
  '</div>';

  await fetchCustomerPortalData();
}

// ==========================================
// 🏠 ទាញទិន្នន័យគណនីម៉ូយប្រចាំ (ប្រើម៉ោងកម្ពុជា UTC+7 មិនឱ្យច្រឡំជើងទឹកថ្ងៃនេះ និងបំណុលចាស់)
// ==========================================
async function fetchCustomerPortalData() {
  try {
    const { data: trans } = await supabaseClient
      .from('transactions')
      .select('*')
      .eq('customer_name', currentUser.fullName)
      .eq('status', 'Unpaid')
      .order('created_at', { ascending: false });

    const { data: lastSet } = await supabaseClient
      .from('settlements')
      .select('balance_khr')
      .eq('customer_name', currentUser.fullName)
      .order('id', { ascending: false })
      .limit(1)
      .maybeSingle();

    var oldDebt = lastSet ? parseFloat(lastSet.balance_khr || 0) : 0;
    var todayTotal = 0;
    var prevUnpaid = 0;
    var todayItems = [];

    (trans || []).forEach(function(t) {
      var tot = parseFloat(t.total || 0);
      // 🇰🇭 ឆែកម៉ោងកម្ពុជាស្តង់ដារ UTC+7 មិនឱ្យច្រឡំជាបំណុលចាស់ឡើយ
      var isToday = isTodayInCambodia(t.created_at);
      if (isToday) {
        todayTotal += tot;
        todayItems.push(t);
      } else {
        prevUnpaid += tot;
      }
    });

    var grandOldDebt = oldDebt + prevUnpaid;
    var grandTotalDue = grandOldDebt + todayTotal;

    const { data: loans } = await supabaseClient
      .from('bottle_loans')
      .select('borrowed_qty, returned_qty')
      .eq('status', 'Borrowing')
      .ilike('customer_name', '%' + currentUser.fullName + '%');

    var totalBottles = 0;
    (loans || []).forEach(function(l) {
      totalBottles += Math.max(0, parseFloat(l.borrowed_qty || 0) - parseFloat(l.returned_qty || 0));
    });

    custPortalDataCache = {
      todayTotal: todayTotal,
      oldDebt: grandOldDebt,
      grandTotalDue: grandTotalDue,
      borrowedBottles: totalBottles,
      todayItems: todayItems
    };

    if (document.getElementById('cpTodayTotal')) document.getElementById('cpTodayTotal').innerText = '៛ ' + todayTotal.toLocaleString();
    if (document.getElementById('cpOldDebt')) document.getElementById('cpOldDebt').innerText = '៛ ' + grandOldDebt.toLocaleString();
    if (document.getElementById('cpGrandTotalDue')) document.getElementById('cpGrandTotalDue').innerText = '៛ ' + grandTotalDue.toLocaleString();
    if (document.getElementById('cpBorrowedBottles')) document.getElementById('cpBorrowedBottles').innerText = totalBottles + ' ធុង';

    var tbody = document.getElementById('cpTodayItemsTbody');
    if (tbody) {
      if (todayItems.length === 0) {
        tbody.innerHTML = '<tr><td colspan="4" class="p-4 text-center text-gray-400 italic">មិនទាន់មានការដកទំនិញថ្ងៃនេះទេ</td></tr>';
      } else {
        var html = '';
        todayItems.forEach(function(i) {
          // 🇰🇭 កំណត់ម៉ោងកម្ពុជា
          var timeStr = new Date(i.created_at).toLocaleTimeString('km-KH', { 
            timeZone: 'Asia/Phnom_Penh', 
            hour: '2-digit', 
            minute: '2-digit' 
          });
          var recTag = (i.recorded_by && i.recorded_by !== currentUser.fullName && i.recorded_by !== 'Admin') ? 
            ('<br><span class="text-[9.5px] text-amber-950 font-black bg-amber-100 border border-amber-300 px-1.5 py-0.5 rounded-md inline-flex items-center gap-1 mt-0.5"><i class="fas fa-truck text-[9px] text-amber-600"></i>ដកដោយ៖ ' + i.recorded_by + '</span>') : '';

          html += '<tr class="border-b hover:bg-gray-50">' +
            '<td class="p-2.5 text-gray-500 text-[10px]">' + timeStr + '</td>' +
            '<td class="p-2.5 font-bold text-gray-800">' + i.product_name + recTag + '</td>' +
            '<td class="p-2.5 text-center font-bold text-blue-700">' + i.qty + '</td>' +
            '<td class="p-2.5 text-right font-black text-green-700">៛ ' + Number(i.total).toLocaleString() + '</td>' +
          '</tr>';
        });
        tbody.innerHTML = html;
      }
    }
  } catch(e) {
    console.error("Portal error:", e);
  }
}

// ==========================================
// 💳 ៧. ផ្ទាំងស្នើទូទាត់លុយរបស់ម៉ូយ (CUSTOMER PAYMENT REQUEST MODAL)
// ==========================================
function openCustomerPortalPayment(mode) {
 var due = custPortalDataCache ? custPortalDataCache.grandTotalDue : 0;
  var qrSrc = (typeof storeAbaQrCodeBase64 !== 'undefined' && storeAbaQrCodeBase64) ? storeAbaQrCodeBase64 : '';
  if (due <= 0) {
    showToast("អ្នកមិនមានបំណុលត្រូវទូទាត់ឡើយ!", "info");
    return;
  }
  injectCustKhqrPaymentModal();
  switchCustPayMode(mode || "ABA");
  document.getElementById('custKhqrModal').classList.remove('hidden');
}

function injectCustKhqrPaymentModal() {
  var existing = document.getElementById('custKhqrModal');
  if (existing) existing.remove();

  var due = custPortalDataCache ? custPortalDataCache.grandTotalDue : 0;
  var qrSrc = (typeof storeAbaQrCodeBase64 !== 'undefined' && storeAbaQrCodeBase64) ? storeAbaQrCodeBase64 : 'https://i.postimg.cc/DzHPhnmQ/photo-2026-09-06-20-44-57.jpg';

  var modalHtml = '<div id="custKhqrModal" class="fixed inset-0 z-[6000] flex items-center justify-center p-3 sm:p-4 hidden">' +
    '<div class="absolute inset-0 bg-black/60 backdrop-blur-xs" onclick="closeCustKhqrModal()"></div>' +
    '<div class="bg-white rounded-3xl shadow-2xl z-10 w-full max-w-sm max-h-[92vh] overflow-y-auto p-5 space-y-3 text-center relative border animate-in zoom-in duration-200">' +
      '<div class="flex justify-between items-center border-b pb-2.5">' +
        '<div class="text-left"><h4 class="font-black text-blue-950 text-base"><i class="fas fa-wallet text-blue-600"></i> សំណើទូទាត់ប្រាក់</h4><p class="text-[10px] text-gray-500 font-bold">KC WATER - សេវាទូទាត់ប្រាក់</p></div>' +
        '<button type="button" onclick="closeCustKhqrModal()" class="w-8 h-8 rounded-full bg-gray-100 text-gray-500 text-xl font-bold">&times;</button>' +
      '</div>' +

      '<div class="grid grid-cols-2 gap-1.5 p-1 bg-gray-100 rounded-2xl border">' +
        '<button type="button" id="btnPayModeCash" onclick="switchCustPayMode(\'CASH\')" class="py-2.5 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1"><i class="fas fa-money-bill-wave"></i> លុយសុទ្ធទាំងអស់</button>' +
        '<button type="button" id="btnPayModeAba" onclick="switchCustPayMode(\'ABA\')" class="py-2.5 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1"><i class="fas fa-qrcode"></i> ស្កេន ABA / ចម្រុះ</button>' +
      '</div>' +

      '<div id="custQrSection" class="space-y-2 bg-gray-50 p-3 rounded-2xl border">' +
        '<div class="flex justify-between items-center">' +
          '<span class="text-xs font-black text-gray-700 flex items-center gap-1"><i class="fas fa-qrcode text-red-600"></i> ABA KHQR ផ្លូវការ</span>' +
          '<span class="text-xs font-black text-green-700">៛ ' + due.toLocaleString() + '</span>' +
        '</div>' +
        '<div class="p-1.5 bg-white rounded-2xl border shadow-inner max-w-[180px] mx-auto">' +
          '<img src="' + qrSrc + '" class="w-full rounded-xl shadow-xs">' +
        '</div>' +
        '<p class="text-[10px] text-gray-400 italic">ស្កេនទូទាត់ ឬ Save QR ទុកស្កេនក្នុង App ធនាគារ</p>' +
      '</div>' +

      '<div id="custCurrencyBoxesArea" class="space-y-2 text-left"></div>' +

      '<div id="custRefSection">' +
        '<label class="text-[10px] font-bold text-gray-600 uppercase block mb-1">លេខកូដ ABA Ref / ចំណាំ (បើមាន) *</label>' +
        '<input type="text" id="custAbaRefInput" placeholder="ឧ៖ 123456789 ឬ កុងផ្ញើ..." class="text-xs bg-gray-50 p-3 rounded-xl border w-full font-bold outline-none focus:border-blue-500 focus:bg-white">' +
      '</div>' +

      '<div class="space-y-2 pt-1">' +
        '<button type="button" id="btnSubmitCustPayment" onclick="submitCustPaymentFinal()" class="w-full py-3.5 bg-blue-700 hover:bg-blue-800 text-white rounded-2xl font-black text-sm shadow-md flex items-center justify-center gap-2 active:scale-95 transition"></button>' +
        '<button type="button" onclick="closeCustKhqrModal()" class="w-full py-2 text-gray-400 font-bold text-xs">បិទផ្ទាំងនេះ</button>' +
      '</div>' +
    '</div>' +
  '</div>';

  document.body.insertAdjacentHTML('beforeend', modalHtml);
}

function closeCustKhqrModal() {
  var modal = document.getElementById('custKhqrModal');
  if (modal) modal.classList.add('hidden');
}

function switchCustPayMode(mode) {
  currentCustPayMode = mode;
  var btnCash = document.getElementById('btnPayModeCash');
  var btnAba = document.getElementById('btnPayModeAba');
  var qrSec = document.getElementById('custQrSection');
  var refSec = document.getElementById('custRefSection');
  var btnSubmit = document.getElementById('btnSubmitCustPayment');

  if (mode === "CASH") {
    btnCash.className = "py-2.5 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1 bg-green-700 text-white shadow";
    btnAba.className = "py-2.5 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1 bg-transparent text-gray-600";
    if (qrSec) qrSec.classList.add('hidden');
    if (refSec) refSec.classList.add('hidden');
    if (btnSubmit) {
      btnSubmit.className = "w-full py-3 bg-green-700 hover:bg-green-800 text-white rounded-2xl font-black text-xs shadow-md flex items-center justify-center gap-1.5 active:scale-95 transition";
      btnSubmit.innerHTML = '<i class="fas fa-handshake"></i> ខ្ញុំបង់លុយសុទ្ធ (ជូនដំណឹងទៅរោងចក្រ)';
    }
  } else {
    btnAba.className = "py-2.5 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1 bg-blue-700 text-white shadow";
    btnCash.className = "py-2.5 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1 bg-transparent text-gray-600";
    if (qrSec) qrSec.classList.remove('hidden');
    if (refSec) refSec.classList.remove('hidden');
    if (btnSubmit) {
      btnSubmit.className = "w-full py-3 bg-blue-700 hover:bg-blue-800 text-white rounded-2xl font-black text-xs shadow-md flex items-center justify-center gap-1.5 active:scale-95 transition";
      btnSubmit.innerHTML = '<i class="fas fa-paper-plane"></i> ខ្ញុំបានបង់រួចរាល់ (ផ្ញើសំណើទៅរោងចក្រ)';
    }
  }

  renderCustCurrencyPaymentBoxes();
}

function renderCustCurrencyPaymentBoxes() {
  var area = document.getElementById('custCurrencyBoxesArea');
  if (!area) return;
  var due = custPortalDataCache ? custPortalDataCache.grandTotalDue : 0;

  if (currentCustPayMode === "CASH") {
    area.innerHTML = '<div class="bg-green-50 p-3.5 rounded-2xl border border-green-200 text-xs font-bold text-green-950 flex justify-between items-center">' +
      '<span>💵 ប្រាក់សុទ្ធដែលត្រូវជូនអ្នកដឹក៖</span><b class="text-sm font-black text-green-800">៛ ' + due.toLocaleString() + '</b>' +
    '</div>';
  } else {
    area.innerHTML = '<div class="bg-blue-50/80 p-3 rounded-2xl border border-blue-200 space-y-2">' +
      '<div class="flex justify-between items-center text-xs font-black text-blue-950">' +
        '<span>សរុបត្រូវបង់៖</span><span class="text-blue-800">៛ ' + due.toLocaleString() + '</span>' +
      '</div>' +
      '<div class="grid grid-cols-2 gap-2">' +
        '<div>' +
          '<label class="text-[9.5px] font-bold text-gray-600 block mb-1">💵 លុយសុទ្ធ (៛)</label>' +
          '<input type="number" id="inpCustPayCash" oninput="recalcCustSplit(this.value)" placeholder="0" class="w-full text-center text-sm font-black text-gray-800 bg-white border border-gray-300 rounded-xl p-2 outline-none">' +
        '</div>' +
        '<div>' +
          '<label class="text-[9.5px] font-black text-red-600 block mb-1">📱 ស្កេន ABA (៛)</label>' +
          '<input type="number" id="inpCustPayScan" value="' + due + '" class="w-full text-center text-sm font-black text-red-600 bg-white border-2 border-red-300 rounded-xl p-2 outline-none">' +
        '</div>' +
      '</div>' +
    '</div>';
  }
}

function recalcCustSplit(cashVal) {
  var due = custPortalDataCache ? custPortalDataCache.grandTotalDue : 0;
  var cash = parseFloat(cashVal || 0);
  var scanInp = document.getElementById('inpCustPayScan');
  if (scanInp) {
    scanInp.value = Math.max(0, due - cash);
  }
}

async function submitCustPaymentFinal() {
  var due = custPortalDataCache ? custPortalDataCache.grandTotalDue : 0;
  var kCash = 0;
  var kScan = 0;
  var refCode = document.getElementById('custAbaRefInput') ? document.getElementById('custAbaRefInput').value.trim() : "";

  if (currentCustPayMode === "CASH") {
    kCash = due;
  } else {
    kCash = parseFloat(document.getElementById('inpCustPayCash') ? document.getElementById('inpCustPayCash').value || 0 : 0);
    kScan = parseFloat(document.getElementById('inpCustPayScan') ? document.getElementById('inpCustPayScan').value || 0 : due);
  }

  var btn = document.getElementById('btnSubmitCustPayment');
  if (btn) { btn.disabled = true; btn.innerText = "កំពុងផ្ញើសំណើ..."; }

  try {
    const { error } = await supabaseClient.from('pending_payments').insert([{
      id: "PAY-" + new Date().getTime(),
      customer_name: currentUser.fullName,
      method: currentCustPayMode === "CASH" ? "CASH (លុយសុទ្ធទាំងអស់)" : "ស្កេន ABA / ចម្រុះ",
      khr_total: due,
      khr_cash: kCash,
      khr_scan: kScan,
      ref_code: refCode,
      status: "Pending"
    }]);

    if (error) throw error;

    closeCustKhqrModal();
    showToast("បានផ្ញើសំណើទូទាត់ទៅកាន់រោងចក្ររួចរាល់!", "success");

    try {
      var payDetail = (currentCustPayMode === "CASH") ? "💵 លុយសុទ្ធទាំងអស់" : ("📱 ស្កេន ABA: ៛ " + kScan.toLocaleString() + (kCash > 0 ? " + 💵 សុទ្ធ: ៛ " + kCash.toLocaleString() : ""));
      var tgMsg = "🔔 <b>[KC WATER - សំណើទូទាត់ប្រាក់ថ្មីពីម៉ូយ]</b>\n\n" +
                  "👤 <b>អតិថិជន៖</b> " + currentUser.fullName + "\n" +
                  "💳 <b>វិធីបង់ប្រាក់៖</b> " + payDetail + "\n" +
                  "💰 <b>ទឹកប្រាក់សរុប៖</b> <b>៛ " + due.toLocaleString() + "</b>\n" +
                  (refCode ? "🧾 <b>ABA Ref / ចំណាំ៖</b> <code>" + refCode + "</code>\n" : "") +
                  "🕒 <b>ម៉ោង៖</b> " + new Date().toLocaleTimeString('km-KH') + "\n\n" +
                  "👉 <i>សូម Admin ចូលទៅផ្ទាំង Settlement ដើម្បីពិនិត្យ និងយល់ព្រម!</i>";
      sendTelegramAlert(tgMsg);
    } catch(e) {}

    await fetchCustomerPortalData();

  } catch(err) {
    showToast("កំហុសផ្ញើសំណើ៖ " + err.message, "error");
  } finally {
    if (btn) { btn.disabled = false; }
  }
}

// ==========================================
// 📜 ៨. ផ្ទាំងប្រវត្តិដកទំនិញ (CUSTHISTORY)
// ==========================================
function renderCustomerHistoryModule() {
  var area = document.getElementById('contentArea');
  if (!area) return;

 var today = (typeof getCambodiaToday === 'function') ? getCambodiaToday() : new Date().toISOString().split('T')[0];
  var thirtyDaysDate = new Date(today + 'T00:00:00+07:00');
  thirtyDaysDate.setDate(thirtyDaysDate.getDate() - 30);
  var thirtyDaysAgo = (typeof toCambodiaDateStr === 'function') ? toCambodiaDateStr(thirtyDaysDate) : thirtyDaysDate.toISOString().split('T')[0];

  area.innerHTML = '<div class="max-w-3xl mx-auto space-y-4">' +
    '<div class="flex bg-white p-1.5 rounded-2xl border shadow-sm gap-1.5">' +
      '<button id="chTabBtnUnpaid" onclick="switchCustHistoryTab(\'unpaid\')" class="flex-1 py-2.5 rounded-xl font-bold text-xs sm:text-sm transition bg-orange-600 text-white shadow flex items-center justify-center gap-1.5"><i class="fas fa-list-check"></i> ពិនិត្យទឹកជំពាក់ទាំងអស់</button>' +
      '<button id="chTabBtnItems" onclick="switchCustHistoryTab(\'items\')" class="flex-1 py-2.5 rounded-xl font-bold text-xs sm:text-sm transition bg-gray-100 text-gray-600 hover:bg-gray-200 flex items-center justify-center gap-1.5"><i class="fas fa-calendar-days"></i> ប្រវត្តិដកតាមថ្ងៃ</button>' +
      '<button id="chTabBtnPayments" onclick="switchCustHistoryTab(\'payments\')" class="flex-1 py-2.5 rounded-xl font-bold text-xs sm:text-sm transition bg-gray-100 text-gray-600 hover:bg-gray-200 flex items-center justify-center gap-1.5"><i class="fas fa-receipt"></i> ប្រវត្តិបង់ប្រាក់</button>' +
    '</div>' +

    '<div id="chSecUnpaid" class="space-y-3">' +
      '<div class="card border-t-4 border-orange-600 shadow-xl p-5 mb-0">' +
        '<h4 class="font-black text-orange-950 text-sm mb-3 flex items-center gap-1.5"><i class="fas fa-file-invoice-dollar text-orange-600"></i> បញ្ជីមុខទឹកជំពាក់ទាំងអស់ (មិនទាន់ទូទាត់)</h4>' +
        '<div class="overflow-x-auto max-h-[450px] overflow-y-auto rounded-2xl border"><table class="w-full text-left text-xs border-collapse"><thead class="sticky top-0 bg-gray-100 text-gray-700 font-bold border-b"><tr><th class="p-2.5 text-[10px]">ថ្ងៃ/ម៉ោងដក</th><th class="p-2.5">មុខទំនិញ</th><th class="p-2.5 text-center">ចំនួន</th><th class="p-2.5 text-right">តម្លៃរាយ</th><th class="p-2.5 text-right">តម្លៃសរុប</th><th class="p-2.5 text-center">ស្ថានភាព</th></tr></thead><tbody id="chAllUnpaidTbody"><tr><td colspan="6" class="p-4 text-center text-gray-400 italic">កំពុងទាញទិន្នន័យ...</td></tr></tbody></table></div>' +
      '</div>' +
    '</div>' +

    '<div id="chSecItems" class="space-y-3 hidden">' +
      '<div class="card border-t-4 border-blue-600 shadow-xl p-5 mb-0">' +
        '<div class="grid grid-cols-2 gap-2 mb-2"><div><label class="text-[10px] font-bold text-gray-500 uppercase">ចាប់ពីថ្ងៃ</label><input type="date" id="ch_sd" value="' + thirtyDaysAgo + '" class="font-bold border p-2 rounded-xl w-full text-xs"></div><div><label class="text-[10px] font-bold text-gray-500 uppercase">ដល់ថ្ងៃ</label><input type="date" id="ch_ed" value="' + today + '" class="font-bold border p-2 rounded-xl w-full text-xs"></div></div>' +
        '<button onclick="fetchCustomHistoryByDate()" class="btn-green bg-blue-600 hover:bg-blue-700 py-2.5 text-xs font-bold">ស្វែងរកតាមថ្ងៃ</button>' +
        '<div class="overflow-x-auto max-h-80 overflow-y-auto rounded-2xl border mt-3"><table class="w-full text-left text-xs border-collapse"><thead class="sticky top-0 bg-gray-100 text-gray-700 font-bold border-b"><tr><th class="p-2.5 text-[10px]">ថ្ងៃ/ម៉ោង</th><th class="p-2.5">មុខទំនិញ</th><th class="p-2.5 text-center">ចំនួន</th><th class="p-2.5 text-right">សរុប</th><th class="p-2.5 text-center">ស្ថានភាព</th></tr></thead><tbody id="chItemsByDateTbody"></tbody></table></div>' +
      '</div>' +
    '</div>' +

    '<div id="chSecPayments" class="space-y-3 hidden">' +
      '<div class="card border-t-4 border-green-600 shadow-xl p-5 mb-0">' +
        '<h4 class="font-black text-green-950 text-sm mb-3 flex items-center gap-1.5"><i class="fas fa-receipt text-green-600"></i> ប្រវត្តិប្រាក់បានបង់សងរោងចក្រ</h4>' +
        '<div class="overflow-x-auto max-h-80 overflow-y-auto rounded-2xl border"><table class="w-full text-left text-xs border-collapse"><thead class="sticky top-0 bg-gray-100 text-gray-700 font-bold border-b"><tr><th class="p-2.5 text-[10px]">កាលបរិច្ឆេទ</th><th class="p-2.5 text-right">ប្រាក់បានបង់</th><th class="p-2.5 text-center">វិធីបង់</th><th class="p-2.5 text-center">អ្នកទទួល</th></tr></thead><tbody id="chPaymentsHistoryTbody"></tbody></table></div>' +
      '</div>' +
    '</div>' +
  '</div>';

  loadAllUnpaidHistory();
}

function switchCustHistoryTab(tab) {
  document.getElementById('chSecUnpaid').classList.add('hidden');
  document.getElementById('chSecItems').classList.add('hidden');
  document.getElementById('chSecPayments').classList.add('hidden');

  document.getElementById('chTabBtnUnpaid').className = 'flex-1 py-2.5 rounded-xl font-bold text-xs sm:text-sm transition bg-gray-100 text-gray-600 hover:bg-gray-200 flex items-center justify-center gap-1.5';
  document.getElementById('chTabBtnItems').className = 'flex-1 py-2.5 rounded-xl font-bold text-xs sm:text-sm transition bg-gray-100 text-gray-600 hover:bg-gray-200 flex items-center justify-center gap-1.5';
  document.getElementById('chTabBtnPayments').className = 'flex-1 py-2.5 rounded-xl font-bold text-xs sm:text-sm transition bg-gray-100 text-gray-600 hover:bg-gray-200 flex items-center justify-center gap-1.5';

  if (tab === 'unpaid') {
    document.getElementById('chSecUnpaid').classList.remove('hidden');
    document.getElementById('chTabBtnUnpaid').className = 'flex-1 py-2.5 rounded-xl font-bold text-xs sm:text-sm transition bg-orange-600 text-white shadow flex items-center justify-center gap-1.5';
    loadAllUnpaidHistory();
  } else if (tab === 'items') {
    document.getElementById('chSecItems').classList.remove('hidden');
    document.getElementById('chTabBtnItems').className = 'flex-1 py-2.5 rounded-xl font-bold text-xs sm:text-sm transition bg-blue-600 text-white shadow flex items-center justify-center gap-1.5';
    fetchCustomHistoryByDate();
  } else {
    document.getElementById('chSecPayments').classList.remove('hidden');
    document.getElementById('chTabBtnPayments').className = 'flex-1 py-2.5 rounded-xl font-bold text-xs sm:text-sm transition bg-green-600 text-white shadow flex items-center justify-center gap-1.5';
    loadPaymentsHistory();
  }
}

async function loadAllUnpaidHistory() {
  var tbody = document.getElementById('chAllUnpaidTbody');
  if (!tbody) return;

  try {
    const { data: unpaids } = await supabaseClient
      .from('transactions')
      .select('*')
      .eq('customer_name', currentUser.fullName)
      .eq('status', 'Unpaid')
      .order('created_at', { ascending: false });

    // លុបប្រអប់សង្ខេបចាស់ចេញសិនបើមាន
    var oldSumBox = document.getElementById('custUnpaidSummaryBox');
    if (oldSumBox) oldSumBox.remove();

    if (!unpaids || unpaids.length === 0) {
      tbody.innerHTML = '<tr><td colspan="6" class="p-6 text-center text-green-600 font-bold"><i class="fas fa-check-circle mr-1"></i> អបអរសាទរ! អ្នកមិនមានទឹកជំពាក់ឡើយ</td></tr>';
      return;
    }

    var html = '';
    var prodQtyMap = {};

    unpaids.forEach(function(i) {
      var dateStr = new Date(i.created_at).toLocaleString('km-KH', { 
        timeZone: 'Asia/Phnom_Penh', 
        dateStyle: 'short', 
        timeStyle: 'short' 
      });

      var isWithdrawnByOther = (i.recorded_by && i.recorded_by !== currentUser.fullName);
      var recTag = isWithdrawnByOther ? 
        ('<br><span class="text-[9.5px] text-blue-950 font-black bg-blue-100 border border-blue-300 px-1.5 py-0.5 rounded-md inline-flex items-center gap-1 mt-0.5"><i class="fas fa-truck text-[9px] text-blue-600"></i>ដកដោយ៖ ' + i.recorded_by + '</span>') : '';

      // 📦 បូកសរុបបរិមាណតាមមុខទំនិញ
      var pName = (i.product_name || "ទំនិញ").replace(/🎁\s*\[Free\]/gi, '').replace(/\[Free\]/gi, '').trim();
      if (pName.indexOf("Discount") === -1 && pName.indexOf("បញ្ចុះតម្លៃ") === -1 && pName.indexOf("សេវាដឹក") === -1 && parseFloat(i.total || 0) >= 0) {
        prodQtyMap[pName] = (prodQtyMap[pName] || 0) + parseFloat(i.qty || 0);
      }

      html += '<tr class="border-b hover:bg-orange-50/40">' +
        '<td class="p-2.5 text-gray-500 text-[10px] whitespace-nowrap">' + dateStr + '</td>' +
        '<td class="p-2.5 font-bold text-gray-800">' + i.product_name + recTag + '</td>' +
        '<td class="p-2.5 text-center font-bold text-blue-700">' + i.qty + '</td>' +
        '<td class="p-2.5 text-right">' + Number(i.price).toLocaleString() + '</td>' +
        '<td class="p-2.5 text-right font-black text-orange-700 whitespace-nowrap">៛ ' + Number(i.total).toLocaleString() + '</td>' +
        '<td class="p-2.5 text-center"><span class="px-2 py-0.5 rounded-full text-[9px] font-bold bg-orange-100 text-orange-800 border border-orange-200">⚠️ ជំពាក់</span></td>' +
      '</tr>';
    });

    tbody.innerHTML = html;

    // 📦 បង្ហាញប្រអប់សរុបបរិមាណតាមមុខទំនិញនៅពីលើតារាង
    var summaryKeys = Object.keys(prodQtyMap);
    if (summaryKeys.length > 0) {
      var sumHtml = '<div id="custUnpaidSummaryBox" class="p-3 bg-orange-50/90 rounded-2xl border-2 border-orange-200 text-xs space-y-1.5 mb-3">' +
        '<b class="text-orange-950 flex items-center gap-1.5 text-[11px]"><i class="fas fa-boxes-stacked text-orange-600"></i> សរុបបរិមាណទឹកដែលកំពុងជំពាក់៖</b>' +
        '<div class="flex flex-wrap gap-1.5">';
      
      summaryKeys.forEach(function(k) {
        var unit = (k.indexOf("ធុង") !== -1) ? "ធុង" : ((k.indexOf("យួរ") !== -1) ? "យួរ" : ((k.indexOf("កេស") !== -1) ? "កេស" : ((k.indexOf("បាវ") !== -1) ? "បាវ" : ((k.indexOf("កំប៉ុង") !== -1) ? "កំប៉ុង" : ((k.indexOf("ដប") !== -1) ? "ដប" : "ឯកតា")))));
        sumHtml += '<div class="bg-white px-2.5 py-1 rounded-xl border border-orange-200 shadow-2xs font-bold text-[11px] text-slate-800">' +
          '<span>' + k + '៖ </span><b class="text-orange-700">' + Number(prodQtyMap[k]).toLocaleString() + ' ' + unit + '</b>' +
        '</div>';
      });

      sumHtml += '</div></div>';
      var tableContainer = tbody.closest('.card');
      if (tableContainer) {
        tableContainer.insertAdjacentHTML('afterbegin', sumHtml);
      }
    }

  } catch(e) {
    console.error("Unpaid history error:", e);
  }
}

async function fetchCustomHistoryByDate() {
  var sd = document.getElementById('ch_sd').value;
  var ed = document.getElementById('ch_ed').value;
  var tbody = document.getElementById('chItemsByDateTbody');
  if (!tbody || !sd || !ed) return;

  try {
    const { data: list } = await supabaseClient
      .from('transactions')
      .select('*')
      .eq('customer_name', currentUser.fullName)
      .gte('created_at', sd + 'T00:00:00+07:00')
      .lte('created_at', ed + 'T23:59:59+07:00')
      .order('created_at', { ascending: false });

    // លុបប្រអប់សង្ខេបចាស់ចេញសិនបើមាន
    var oldSumBox = document.getElementById('custByDateSummaryBox');
    if (oldSumBox) oldSumBox.remove();

    if (!list || list.length === 0) {
      tbody.innerHTML = '<tr><td colspan="5" class="p-4 text-center text-gray-400 italic">គ្មានទិន្នន័យដកក្នុងចន្លោះថ្ងៃនេះ</td></tr>';
      return;
    }

    var html = '';
    var prodQtyMap = {};

    list.forEach(function(i) {
      var dateStr = new Date(i.created_at).toLocaleString('km-KH', { 
        timeZone: 'Asia/Phnom_Penh', 
        dateStyle: 'short', 
        timeStyle: 'short' 
      });

      var recTag = (i.recorded_by && i.recorded_by !== currentUser.fullName && i.recorded_by !== 'Admin') ? 
        ('<br><span class="text-[9.5px] text-amber-950 font-black bg-amber-100 border border-amber-300 px-1.5 py-0.5 rounded-md inline-flex items-center gap-1 mt-0.5"><i class="fas fa-truck text-[9px] text-amber-600"></i>ដកដោយ៖ ' + i.recorded_by + '</span>') : '';

      // 📦 បូកសរុបបរិមាណតាមមុខទំនិញ
      var pName = (i.product_name || "ទំនិញ").replace(/🎁\s*\[Free\]/gi, '').replace(/\[Free\]/gi, '').trim();
      if (pName.indexOf("Discount") === -1 && pName.indexOf("បញ្ចុះតម្លៃ") === -1 && pName.indexOf("សេវាដឹក") === -1 && parseFloat(i.total || 0) >= 0) {
        prodQtyMap[pName] = (prodQtyMap[pName] || 0) + parseFloat(i.qty || 0);
      }

      html += '<tr class="border-b hover:bg-gray-50">' +
        '<td class="p-2.5 text-gray-500 text-[10px]">' + dateStr + '</td>' +
        '<td class="p-2.5 font-bold text-gray-800">' + i.product_name + recTag + '</td>' +
        '<td class="p-2.5 text-center font-bold text-blue-700">' + i.qty + '</td>' +
        '<td class="p-2.5 text-right font-black text-green-700">៛ ' + Number(i.total).toLocaleString() + '</td>' +
        '<td class="p-2.5 text-center"><span class="px-2 py-0.5 rounded-full text-[9px] font-bold ' + (i.status === 'Paid' ? 'bg-green-100 text-green-800' : 'bg-orange-100 text-orange-800') + '">' + (i.status === 'Paid' ? 'បង់រួច' : 'ជំពាក់') + '</span></td>' +
      '</tr>';
    });

    tbody.innerHTML = html;

    // 📦 បង្ហាញប្រអប់សរុបបរិមាណតាមមុខទំនិញនៅពីលើតារាង
    var summaryKeys = Object.keys(prodQtyMap);
    if (summaryKeys.length > 0) {
      var sumHtml = '<div id="custByDateSummaryBox" class="p-3 bg-blue-50/90 rounded-2xl border-2 border-blue-200 text-xs space-y-1.5 mb-3">' +
        '<b class="text-blue-950 flex items-center gap-1.5 text-[11px]"><i class="fas fa-boxes-stacked text-blue-600"></i> សរុបបរិមាណទឹកដែលបានដកក្នុងចន្លោះថ្ងៃនេះ៖</b>' +
        '<div class="flex flex-wrap gap-1.5">';
      
      summaryKeys.forEach(function(k) {
        var unit = (k.indexOf("ធុង") !== -1) ? "ធុង" : ((k.indexOf("យួរ") !== -1) ? "យួរ" : ((k.indexOf("កេស") !== -1) ? "កេស" : ((k.indexOf("បាវ") !== -1) ? "បាវ" : ((k.indexOf("កំប៉ុង") !== -1) ? "កំប៉ុង" : ((k.indexOf("ដប") !== -1) ? "ដប" : "ឯកតា")))));
        sumHtml += '<div class="bg-white px-2.5 py-1 rounded-xl border border-blue-200 shadow-2xs font-bold text-[11px] text-slate-800">' +
          '<span>' + k + '៖ </span><b class="text-blue-700">' + Number(prodQtyMap[k]).toLocaleString() + ' ' + unit + '</b>' +
        '</div>';
      });

      sumHtml += '</div></div>';
      var tableContainer = tbody.closest('.card');
      if (tableContainer) {
        tableContainer.insertAdjacentHTML('afterbegin', sumHtml);
      }
    }

  } catch(e) {
    console.error("Custom history by date error:", e);
  }
}

async function loadPaymentsHistory() {
  var tbody = document.getElementById('chPaymentsHistoryTbody');
  if (!tbody) return;

  try {
    const { data: payments } = await supabaseClient
      .from('settlements')
      .select('*')
      .eq('customer_name', currentUser.fullName)
      .order('settled_at', { ascending: false });

    if (!payments || payments.length === 0) {
      tbody.innerHTML = '<tr><td colspan="4" class="p-4 text-center text-gray-400 italic">មិនទាន់មានប្រវត្តិបង់ប្រាក់នៅឡើយ</td></tr>';
      return;
    }

    var html = '';
    payments.forEach(function(p) {
      var dateStr = new Date(p.settled_at).toLocaleString('km-KH', { dateStyle: 'short', timeStyle: 'short' });
      html += '<tr class="border-b hover:bg-gray-50">' +
        '<td class="p-2.5 text-gray-500 text-[10px]">' + dateStr + '</td>' +
        '<td class="p-2.5 text-right font-black text-green-700">៛ ' + Number(p.paid_khr).toLocaleString() + '</td>' +
        '<td class="p-2.5 text-center text-xs font-bold text-blue-800">' + p.pay_method + '</td>' +
        '<td class="p-2.5 text-center text-xs text-gray-600">' + p.admin_name + '</td>' +
      '</tr>';
    });
    tbody.innerHTML = html;
  } catch(e) {}
}

// ==========================================
// 🛢️ ៩. ផ្ទាំងសំបកធុងកំពុងខ្ចី (CUSTBOTTLES)
// ==========================================
async function renderCustomerBottlesModule() {
  var area = document.getElementById('contentArea');
  if (!area) return;

  area.innerHTML = '<div class="max-w-2xl mx-auto space-y-4">' +
    '<div class="card border-t-4 border-purple-600 shadow-xl p-5 mb-0">' +
      '<h3 class="font-extrabold text-purple-900 text-base mb-3 flex items-center gap-2"><i class="fas fa-boxes-packing text-purple-600"></i>សំបកធុង និងឧបករណ៍ដែលខ្ញុំកំពុងខ្ចី</h3>' +
      '<div class="overflow-x-auto rounded-xl border"><table class="w-full text-left text-xs border-collapse"><thead><tr class="bg-gray-100 text-gray-700 font-bold border-b"><th class="p-2.5">ថ្ងៃខ្ចី</th><th class="p-2.5">មុខទំនិញ/ឧបករណ៍</th><th class="p-2.5 text-center">ខ្ចី</th><th class="p-2.5 text-center">បានសង</th><th class="p-2.5 text-center">នៅខ្វះ</th></tr></thead><tbody id="cbBottlesTbody"><tr><td colspan="5" class="p-4 text-center text-gray-400 italic">កំពុងទាញទិន្នន័យ...</td></tr></tbody></table></div>' +
    '</div>' +
  '</div>';

  try {
    const { data: list } = await supabaseClient
      .from('bottle_loans')
      .select('*')
      .eq('status', 'Borrowing')
      .ilike('customer_name', '%' + currentUser.fullName + '%');

    var tbody = document.getElementById('cbBottlesTbody');
    if (!tbody) return;

    if (!list || list.length === 0) {
      tbody.innerHTML = '<tr><td colspan="5" class="p-6 text-center text-green-600 font-bold"><i class="fas fa-check-circle mr-1"></i> អ្នកមិនមានជំពាក់សំបកធុង ឬឧបករណ៍ណាមួយឡើយ</td></tr>';
      return;
    }

    var html = '';
    list.forEach(function(b) {
      var remaining = Math.max(0, parseFloat(b.borrowed_qty || 0) - parseFloat(b.returned_qty || 0));
      var dateStr = new Date(b.created_at).toLocaleDateString('km-KH');
      html += '<tr class="border-b hover:bg-gray-50">' +
        '<td class="p-2.5 text-gray-500 text-[10px]">' + dateStr + '</td>' +
        '<td class="p-2.5 font-bold text-gray-800">' + b.item_name + '</td>' +
        '<td class="p-2.5 text-center font-bold text-blue-700">' + b.borrowed_qty + '</td>' +
        '<td class="p-2.5 text-center font-bold text-green-700">' + b.returned_qty + '</td>' +
        '<td class="p-2.5 text-center font-black text-orange-700">' + remaining + '</td>' +
      '</tr>';
    });
    tbody.innerHTML = html;
  } catch(e) {}
}

// ==========================================
// 💡 ១០. MODALS ជំនួយសម្រាប់ម៉ូយ (PRICES, PASSWORD, CONTACT & STATEMENT MODAL)
// ==========================================
async function openMyPricesModal() {
  try {
    const { data: list } = await supabaseClient.from('customer_prices').select('*').eq('customer_name', currentUser.fullName);
    var rows = '';
    if (!list || list.length === 0) {
      rows = '<tr><td colspan="2" class="p-4 text-center text-gray-400 italic">តម្លៃធម្មតាតាមតម្លៃបោះដុំរោងចក្រ</td></tr>';
    } else {
      list.forEach(function(item) {
        rows += '<tr class="border-b"><td class="p-2.5 font-bold text-gray-800">' + item.product_name + '</td><td class="p-2.5 text-right font-black text-green-700">៛ ' + Number(item.price).toLocaleString() + '</td></tr>';
      });
    }

    var html = '<div id="myPricesModal" class="fixed inset-0 z-[7500] flex items-center justify-center p-4">' +
      '<div class="absolute inset-0 bg-black/60 backdrop-blur-xs" onclick="document.getElementById(\'myPricesModal\').remove()"></div>' +
      '<div class="bg-white rounded-3xl shadow-2xl z-10 w-full max-w-sm p-5 space-y-3 relative border text-center animate-in zoom-in duration-200">' +
        '<div class="flex justify-between items-center border-b pb-2"><h3 class="font-black text-blue-900 text-base"><i class="fas fa-tags text-yellow-500 mr-1"></i> តម្លៃទឹករបស់ខ្ញុំ</h3><button onclick="document.getElementById(\'myPricesModal\').remove()" class="text-gray-400 hover:text-gray-600 text-xl font-bold">&times;</button></div>' +
        '<div class="overflow-x-auto max-h-60 overflow-y-auto rounded-xl border"><table class="w-full text-left text-xs border-collapse"><thead class="bg-gray-100 font-bold text-gray-600"><tr><th class="p-2.5">មុខទំនិញ</th><th class="p-2.5 text-right">តម្លៃព្រមព្រៀង</th></tr></thead><tbody>' + rows + '</tbody></table></div>' +
        '<button onclick="document.getElementById(\'myPricesModal\').remove()" class="w-full py-2.5 bg-gray-100 text-gray-700 font-bold rounded-xl text-xs active:scale-95 transition">រួចរាល់</button>' +
      '</div></div>';

    document.body.insertAdjacentHTML('beforeend', html);
  } catch(e) {}
}

function openChangePasswordModal() {
  var html = '<div id="changePassModal" class="fixed inset-0 z-[7500] flex items-center justify-center p-4">' +
    '<div class="absolute inset-0 bg-black/60 backdrop-blur-xs" onclick="document.getElementById(\'changePassModal\').remove()"></div>' +
    '<div class="bg-white rounded-3xl shadow-2xl z-10 w-full max-w-sm p-5 space-y-3 relative border text-center animate-in zoom-in duration-200">' +
      '<div class="flex justify-between items-center border-b pb-2"><h3 class="font-black text-gray-800 text-base"><i class="fas fa-key text-blue-600 mr-1"></i> ប្តូរលេខសម្ងាត់ផ្ទាល់ខ្លួន</h3><button onclick="document.getElementById(\'changePassModal\').remove()" class="text-gray-400 hover:text-gray-600 text-xl font-bold">&times;</button></div>' +
      '<div class="space-y-2 text-left">' +
        '<div><label class="text-[10px] font-bold text-gray-500 uppercase">លេខសម្ងាត់ចាស់</label><input type="password" id="cp_old_pass" placeholder="លេខសម្ងាត់បច្ចុប្បន្ន" class="text-xs border p-2 rounded-xl w-full font-bold"></div>' +
        '<div><label class="text-[10px] font-bold text-gray-500 uppercase">លេខសម្ងាត់ថ្មី</label><input type="password" id="cp_new_pass" placeholder="លេខសម្ងាត់ថ្មី" class="text-xs border p-2 rounded-xl w-full font-bold"></div>' +
      '</div>' +
      '<div class="grid grid-cols-2 gap-2 pt-2"><button onclick="document.getElementById(\'changePassModal\').remove()" class="py-2.5 bg-gray-200 text-gray-700 font-bold rounded-xl text-xs">បោះបង់</button><button onclick="submitChangePassword()" class="py-2.5 bg-blue-600 text-white font-bold rounded-xl text-xs shadow">យល់ព្រមប្តូរ</button></div>' +
    '</div></div>';

  document.body.insertAdjacentHTML('beforeend', html);
}

async function submitChangePassword() {
  var oldP = document.getElementById('cp_old_pass').value.trim();
  var newP = document.getElementById('cp_new_pass').value.trim();
  if (!oldP || !newP) { showToast("សូមបំពេញលេខសម្ងាត់ចាស់ និងថ្មី!", "error"); return; }

  try {
    const { data: ok, error } = await supabaseClient.rpc('user_change_password', {
      p_token: currentUser.sessionToken || '',
      p_old_pass: oldP,
      p_new_pass: newP
    });
    if (error) throw error;
    if (!ok) {
      showToast("លេខសម្ងាត់ចាស់មិនត្រឹមត្រូវឡើយ!", "error");
      return;
    }

    showToast("បានប្តូរលេខសម្ងាត់ថ្មីជោគជ័យ!", "success");
    document.getElementById('changePassModal').remove();
  } catch(err) {
    showToast("កំហុស៖ " + err.message, "error");
  }
}

function openContactEnterpriseModal() {
  var html = '<div id="contactEnterpriseModal" class="fixed inset-0 z-[7500] flex items-center justify-center p-4">' +
    '<div class="absolute inset-0 bg-black/60 backdrop-blur-xs" onclick="document.getElementById(\'contactEnterpriseModal\').remove()"></div>' +
    '<div class="bg-white rounded-3xl shadow-2xl z-10 w-full max-w-sm p-5 space-y-3.5 relative border text-center animate-in zoom-in duration-200">' +
      '<div class="flex justify-between items-center border-b pb-2"><h3 class="font-black text-green-950 text-base"><i class="fas fa-headset text-green-600 mr-1"></i> ទំនាក់ទំនងរោងចក្រ KC WATER</h3><button onclick="document.getElementById(\'contactEnterpriseModal\').remove()" class="text-gray-400 hover:text-gray-600 text-xl font-bold">&times;</button></div>' +
      '<div class="p-3 bg-green-50 rounded-2xl border border-green-200 text-left space-y-2">' +
        '<div class="text-[10px] text-green-700 font-bold uppercase">លេខទូរស័ព្ទរោងចក្រ</div>' +
        '<div class="flex justify-between items-center"><b class="text-xs text-green-900">077 934 748, 066 934 748</b><a href="tel:077934748" class="px-3 py-1 bg-green-600 text-white rounded-lg text-xs font-bold shadow"><i class="fas fa-phone"></i> ខល</a></div>' +
      '</div>' +
      '<div class="p-3 bg-blue-50 rounded-2xl border border-blue-200 flex items-center justify-between">' +
        '<div><div class="text-[10px] text-blue-700 font-bold uppercase">Telegram ផ្លូវការ</div><b class="text-xs text-blue-950">@KcWater</b></div>' +
        '<a href="http://t.me/KcWater" target="_blank" class="px-3 py-1.5 bg-blue-600 text-white rounded-xl text-xs font-bold shadow flex items-center gap-1"><i class="fab fa-telegram"></i> ឆាត</a>' +
      '</div>' +
      '<button onclick="document.getElementById(\'contactEnterpriseModal\').remove()" class="w-full py-2 bg-gray-100 text-gray-700 font-bold rounded-xl text-xs">បិទ</button>' +
    '</div></div>';

  document.body.insertAdjacentHTML('beforeend', html);
}

// 📑 កាតគ្រីផ្ទាល់ខ្លួនរបស់ម៉ូយ (MY MONTHLY STATEMENT MODAL POPUP)
async function viewMyMonthlyStatement() {
  var today = (typeof getCambodiaToday === 'function') ? getCambodiaToday() : new Date().toISOString().split('T')[0];
  var firstDay = today.substring(0, 7) + '-01';
  var startIso = firstDay + 'T00:00:00+07:00';
  var endIso = today + 'T23:59:59.999+07:00';

  showToast("កំពុងរៀបចំកាតគ្រីខែនេះ...");

  try {
    const { data: items } = await supabaseClient
      .from('transactions')
      .select('*')
      .eq('customer_name', currentUser.fullName)
      .gte('created_at', startIso)
      .lte('created_at', endIso)
      .order('created_at', { ascending: true });

    const { data: payments } = await supabaseClient
      .from('settlements')
      .select('*')
      .eq('customer_name', currentUser.fullName)
      .gte('settled_at', startIso)
      .lte('settled_at', endIso)
      .order('settled_at', { ascending: true });

    const { data: lastSet } = await supabaseClient
      .from('settlements')
      .select('balance_khr, settled_at')
      .eq('customer_name', currentUser.fullName)
      .lt('settled_at', startIso)
      .order('id', { ascending: false })
      .limit(1)
      .maybeSingle();

    var prevDebt = 0;
    if (lastSet) {
      prevDebt = parseFloat(lastSet.balance_khr || 0);
      const { data: extraTrans } = await supabaseClient
        .from('transactions')
        .select('total, payment_method')
        .eq('customer_name', currentUser.fullName)
        .gt('created_at', lastSet.settled_at)
        .lt('created_at', startIso);
      (extraTrans || []).forEach(function(u) {
        if (u.payment_method === 'Debt') prevDebt += parseFloat(u.total || 0);
      });
    } else {
      const [pastTransRes, pastSetRes] = await Promise.all([
        supabaseClient.from('transactions').select('total, payment_method').eq('customer_name', currentUser.fullName).lt('created_at', startIso),
        supabaseClient.from('settlements').select('paid_khr').eq('customer_name', currentUser.fullName).lt('settled_at', startIso)
      ]);
      var pastPurchases = 0, pastPaid = 0;
      (pastTransRes.data || []).forEach(function(u) {
        if (u.payment_method === 'Debt') pastPurchases += parseFloat(u.total || 0);
      });
      (pastSetRes.data || []).forEach(function(s) {
        pastPaid += parseFloat(s.paid_khr || 0);
      });
      prevDebt = Math.max(0, pastPurchases - pastPaid);
    }

    var totalPurchased = 0, totalPaidInMonth = 0;
    (items || []).forEach(function(i) {
      var tot = parseFloat(i.total || 0);
      totalPurchased += tot;
      if (i.status === 'Paid' && i.payment_method !== 'Debt') {
        totalPaidInMonth += parseFloat(i.paid_khr || tot);
      }
    });
    (payments || []).forEach(function(p) {
      totalPaidInMonth += parseFloat(p.paid_khr || 0);
    });
    var finalBalance = Math.max(0, prevDebt + totalPurchased - totalPaidInMonth);

    var itemsHtml = '';
    (items || []).forEach(function(item) {
      var dateStr = new Date(item.created_at).toLocaleString('km-KH', { timeZone: 'Asia/Phnom_Penh', dateStyle: 'short', timeStyle: 'short' });
      itemsHtml += '<tr class="border-b"><td class="p-2 text-[10px] text-gray-500">' + dateStr + '</td><td class="p-2 font-bold text-gray-800">' + item.product_name + '</td><td class="p-2 text-center text-blue-700 font-bold">' + item.qty + '</td><td class="p-2 text-right font-black text-green-700">៛ ' + Number(item.total).toLocaleString() + '</td></tr>';
    });

    var payHtml = '';
    if (payments && payments.length > 0) {
      payHtml += '<div class="bg-blue-50 p-2 rounded-xl text-[11px] space-y-1"><div class="font-bold text-blue-900">ប្រាក់បានបង់សងក្នុងខែនេះ៖</div>';
      payments.forEach(function(p) {
        payHtml += '<div class="flex justify-between text-[11px] bg-white p-1.5 rounded border"><span>' + new Date(p.settled_at).toLocaleDateString('km-KH', { timeZone: 'Asia/Phnom_Penh' }) + ' (' + p.pay_method + ')</span><b class="text-blue-700">-៛ ' + Number(p.paid_khr).toLocaleString() + '</b></div>';
      });
      payHtml += '</div>';
    }

    var modalHtml = '<div id="myStatementModal" class="fixed inset-0 z-[7500] flex items-center justify-center p-3">' +
      '<div class="absolute inset-0 bg-black/60 backdrop-blur-xs" onclick="document.getElementById(\'myStatementModal\').remove()"></div>' +
      '<div class="bg-white rounded-3xl shadow-2xl z-10 w-full max-w-md overflow-hidden p-4 space-y-3 relative border text-center animate-in zoom-in duration-200">' +
        '<div id="my-statement-printable" class="p-3 bg-white text-left space-y-2 border rounded-2xl">' +
          '<div class="text-center border-b pb-2"><b class="text-green-800 text-base uppercase">KC WATER - កាតគ្រីអតិថិជន</b><div class="text-xs text-gray-600 font-bold">ឈ្មោះ៖ ' + currentUser.fullName + '</div><div class="text-[10px] text-gray-400">ប្រចាំខែ៖ ' + firstDay + ' ដល់ ' + today + '</div></div>' +
          '<div class="flex justify-between text-xs bg-orange-50 p-2 rounded-xl text-orange-900 border border-orange-200 font-bold"><span>បំណុលចាស់ពីមុន៖</span><b>៛ ' + prevDebt.toLocaleString() + '</b></div>' +
          '<div class="max-h-48 overflow-y-auto border rounded-xl"><table class="w-full text-left text-[11px]"><thead class="bg-gray-100 font-bold text-gray-600"><tr><th class="p-2">កាលបរិច្ឆេទ</th><th class="p-2">មុខទំនិញ</th><th class="p-2 text-center">ចំនួន</th><th class="p-2 text-right">សរុប</th></tr></thead><tbody>' + (itemsHtml || '<tr><td colspan="4" class="p-3 text-center text-gray-400 italic">គ្មានទំនិញដកខែនេះ</td></tr>') + '</tbody></table></div>' +
          payHtml +
          '<div class="p-2.5 bg-green-50 rounded-xl border border-green-200 space-y-1 text-xs font-bold"><div class="flex justify-between"><span>សរុបទំនិញដកថ្មី (+)៖</span><b>៛ ' + totalPurchased.toLocaleString() + '</b></div><div class="flex justify-between text-blue-700"><span>សរុបបានបង់ (-)៖</span><b>-៛ ' + totalPaidInMonth.toLocaleString() + '</b></div><div class="flex justify-between text-green-950 font-black border-t border-green-300 pt-1 text-sm"><span>បំណុលនៅសល់ (=)៖</span><span class="text-green-800">៛ ' + finalBalance.toLocaleString() + '</span></div></div>' +
        '</div>' +
        '<div class="grid grid-cols-2 gap-2 pt-1"><button onclick="downloadMyStatementPNG()" class="py-2.5 bg-gray-800 hover:bg-gray-900 text-white font-bold rounded-xl text-xs flex items-center justify-center gap-1 active:scale-95 transition"><i class="fas fa-download text-green-400"></i> ទាញយក PNG</button><button onclick="document.getElementById(\'myStatementModal\').remove()" class="py-2.5 bg-gray-200 hover:bg-gray-300 text-gray-700 font-bold rounded-xl text-xs active:scale-95 transition">បិទ</button></div>' +
      '</div>' +
    '</div>';

    var old = document.getElementById('myStatementModal');
    if (old) old.remove();
    document.body.insertAdjacentHTML('beforeend', modalHtml);

  } catch(e) {
    showToast("កំហុសទាញកាតគ្រី៖ " + e.message, "error");
  }
}

function downloadMyStatementPNG() {
  var el = document.getElementById('my-statement-printable');
  if (!el) return;
  showToast("កំពុងទាញយករូបភាព...");
  html2canvas(el, { scale: 3 }).then(function(canvas) {
    var link = document.createElement('a');
    link.download = 'Statement-' + currentUser.fullName + '.png';
    link.href = canvas.toDataURL("image/png");
    link.click();
    showToast("បានទាញយកកាតគ្រីជោគជ័យ!", "success");
  });
}

// ==========================================
// 🔢 ១. មុខងារ Update លេខរៀង POS ដោយដៃ (រុញលេខស្ទួនអូតូ)
// ==========================================
async function quickUpdateSortPos(prodId, val) {
  var s = parseInt(val) || 1;
  try {
    var cur = allProducts.find(i => i.id === prodId);
    if (cur) cur.sort_order = s;
    await supabaseClient.from('products').update({ sort_order: s }).eq('id', prodId);

    var posItems = allProducts.filter(p => {
      var ch = String(p.channel || 'ALL').toUpperCase();
      return (ch === 'ALL' || ch === 'POS') && p.id !== prodId;
    });

    var conflicts = posItems.filter(p => parseInt(p.sort_order) === s);
    for (var j = 0; j < conflicts.length; j++) {
      var nextPosS = s + j + 1;
      conflicts[j].sort_order = nextPosS;
      await supabaseClient.from('products').update({ sort_order: nextPosS }).eq('id', conflicts[j].id);
    }

    showToast("បានប្តូរលេខ POS ទៅ #" + s + " ជោគជ័យ!", "success");
    renderStockTableRows();
  } catch(e) {
    showToast("កំហុស៖ " + e.message, "error");
  }
}

// ==========================================
// 💵 ២. មុខងារ Preview និង រក្សាទុកអត្រាប្តូរប្រាក់រហ័ស (Exchange Rates)
// ==========================================
function updateRatePreviewLive() {
  var usdInp = document.getElementById('set_rate_usd');
  var thbInp = document.getElementById('set_rate_thb');
  if (usdInp && usdInp.value) exchangeRateUSD = parseFloat(usdInp.value) || 4100;
  if (thbInp && thbInp.value) exchangeRateTHB = parseFloat(thbInp.value) || 115;
}

async function saveQuickExchangeRates() {
  var usdInp = document.getElementById('set_rate_usd');
  var thbInp = document.getElementById('set_rate_thb');
  var btn = document.getElementById('btnSaveQuickRates');

  var rUSD = parseFloat(usdInp ? usdInp.value : 4100) || 4100;
  var rTHB = parseFloat(thbInp ? thbInp.value : 115) || 115;

  if (btn) {
    btn.disabled = true;
    btn.innerHTML = '<i class="fas fa-spinner fa-spin mr-1"></i> កំពុងរក្សាទុក...';
  }

  try {
    const { error } = await supabaseClient.from('settings').upsert([
      { key: 'Exchange_Rate_USD', value: String(rUSD) },
      { key: 'Exchange_Rate_THB', value: String(rTHB) }
    ]);

    if (error) throw error;

    exchangeRateUSD = rUSD;
    exchangeRateTHB = rTHB;
    if (typeof renderSettingsModule === 'function') renderSettingsModule();

    if (typeof kcAlert === 'function') {
      await kcAlert({
        title: "ជោគជ័យ! 🎉",
        message: "បានធ្វើបច្ចុប្បន្នភាពអត្រាប្តូរប្រាក់ $1 = " + rUSD.toLocaleString() + "៛ និង 1฿ = " + rTHB.toLocaleString() + "៛ រួចរាល់!",
        type: "success"
      });
    } else {
      showToast("បានរក្សាទុកអត្រាប្តូរប្រាក់ជោគជ័យ!", "success");
    }

    if (typeof fetchInitialPOSData === 'function') await fetchInitialPOSData();
  } catch(err) {
    showToast("កំហុសរក្សាទុកអត្រាប្តូរប្រាក់៖ " + err.message, "error");
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.innerHTML = '<i class="fas fa-floppy-disk mr-1"></i> រក្សាទុកអត្រាប្តូរប្រាក់';
    }
  }
}

// ==========================================
// 🖼️ មុខងារគ្រប់គ្រង SLIDES & BANNERS លើ WEB
// ==========================================
var activeSlideIndex = 0;
var defaultSlidesData = [
  { id: 1, cat: 'BARREL', tag: '💧 ទឹកពិសាបរិសុទ្ធ ខេ ស៊ី (KC WATER)', title: 'ទឹកធុង ២០L & ទឹកយួរដបគ្រប់ចំណុះ', desc: 'ឆ្លងកាត់ការចម្រោះ ៧ ដំណាក់កាល UV និង Ozone ស្តង់ដារសុខភាព ១០០%', badge: '👉 ចុចមើលមុខទឹក', img: '' },
  { id: 2, cat: 'GROCERY', tag: '🍚 ស្បៀងអាហារ & គ្រឿងទេសទូទៅ', title: 'អង្ករផ្កាម្លិះ មី ត្រីខ ប្រេងឆា ទឹកត្រី ទឹកស៊ីអ៊ីវ', desc: 'ស្បៀងអាហារថ្មីៗ គុណភាពខ្ពស់ សេវាដឹកជូនដល់មុខផ្ទះរហ័ស', badge: '👉 ចុចមើលគ្រឿងទេស', img: '' },
  { id: 3, cat: 'HOUSEHOLD', tag: '🧻 របស់ប្រើប្រាស់ & អនាម័យ', title: 'ក្រដាសអនាម័យ សាប៊ូ & បរិក្ខារ', desc: 'សម្ភារប្រើប្រាស់ក្នុងផ្ទះប្រចាំថ្ងៃ ស្តង់ដារសុវត្ថិភាព និងអនាម័យ', badge: '👉 ចុចមើលរបស់ប្រើប្រាស់', img: '' },
  { id: 4, cat: 'ALL', tag: '⚡ សេវាដឹកជញ្ជូន KC MART (ប៉ោយប៉ែត)', title: 'សេវាដឹកដល់មុខផ្ទះ ៣០ - ៤៥ នាទី', desc: 'ដឹកជូនដល់មុខផ្ទះផ្ទាល់ដី បន្ទប់ជួល ជាន់ខ្ពស់ និងអគារក្នុងក្រុងប៉ោយប៉ែត', badge: '🛵 អ្នកដឹកផ្លូវការ KC', img: '' }
];
var currentSlidesData = JSON.parse(JSON.stringify(defaultSlidesData));

// 🖼️ ធ្វើបច្ចុប្បន្នភាព Functions ស្លាយឱ្យស្គាល់ប៊ូតុង ON / OFF
function switchSlideEditTab(idx) {
  activeSlideIndex = idx;
  for (var i = 0; i < 4; i++) {
    var btn = document.getElementById('tabSlide_' + i);
    if (btn) {
      btn.className = (i === idx) ? 
        "py-2 rounded-xl bg-teal-700 text-white shadow-xs" : 
        "py-2 rounded-xl text-slate-600 hover:bg-white";
    }
  }

  var s = currentSlidesData[idx] || defaultSlidesData[idx];
  var statusInp = document.getElementById('inp_slide_status');
  var tagInp = document.getElementById('inp_slide_tag');
  var titleInp = document.getElementById('inp_slide_title');
  var descInp = document.getElementById('inp_slide_desc');
  var previewImg = document.getElementById('slideImgPreview');
  var titleHint = document.getElementById('slideImgTitleHint');

  // កំណត់ស្ថានភាព ON ឬ OFF
  if (statusInp) statusInp.value = s.status || (s.img ? 'ON' : 'OFF');
  if (tagInp) tagInp.value = s.tag || '';
  if (titleInp) titleInp.value = s.title || '';
  if (descInp) descInp.value = s.desc || '';
  if (titleHint) titleHint.innerText = "រូបភាពស្លាយទី " + (idx + 1);

  if (previewImg) {
    previewImg.src = s.img || "https://cdn-icons-png.flaticon.com/512/3100/3100566.png";
  }
}

function onSlideFieldChanged() {
  var s = currentSlidesData[activeSlideIndex];
  if (!s) return;
  s.status = document.getElementById('inp_slide_status') ? document.getElementById('inp_slide_status').value : 'OFF';
  s.tag = document.getElementById('inp_slide_tag') ? document.getElementById('inp_slide_tag').value : '';
  s.title = document.getElementById('inp_slide_title') ? document.getElementById('inp_slide_title').value : '';
  s.desc = document.getElementById('inp_slide_desc') ? document.getElementById('inp_slide_desc').value : '';
}
function previewSlideImageFile(input) {
  if (input.files && input.files[0]) {
    var file = input.files[0];
    var reader = new FileReader();
    reader.onload = function(e) {
      var img = new Image();
      img.onload = function() {
        var canvas = document.createElement('canvas');
        var maxDim = 900;
        var w = img.width, h = img.height;
        if (w > h) { if (w > maxDim) { h = Math.round((h * maxDim) / w); w = maxDim; } }
        else { if (h > maxDim) { w = Math.round((w * maxDim) / h); h = maxDim; } }
        canvas.width = w; canvas.height = h;
        var ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, w, h);
        var base64 = canvas.toDataURL('image/jpeg', 0.85);

        currentSlidesData[activeSlideIndex].img = base64;
        var preview = document.getElementById('slideImgPreview');
        if (preview) preview.src = base64;
        showToast("បានភ្ជាប់រូបភាពស្លាយទី " + (activeSlideIndex + 1) + " រួចរាល់!", "success");
      };
      img.src = e.target.result;
    };
    reader.readAsDataURL(file);
  }
}

function removeSlideImage() {
  currentSlidesData[activeSlideIndex].img = '';
  var preview = document.getElementById('slideImgPreview');
  if (preview) preview.src = "https://cdn-icons-png.flaticon.com/512/3100/3100566.png";
  showToast("បានដករូបភាពស្លាយទី " + (activeSlideIndex + 1) + " ចេញ!", "info");
}

async function saveSlidesConfigToSupabase() {
  onSlideFieldChanged();
  var btn = document.getElementById('btnSaveSlidesAction');
  if (btn) {
    btn.disabled = true;
    btn.innerHTML = '<i class="fas fa-spinner fa-spin mr-1"></i> កំពុងរក្សាទុកស្លាយ...';
  }

  try {
    const { error } = await supabaseClient.from('settings').upsert([
      { key: 'Store_Slides_Config', value: JSON.stringify(currentSlidesData) }
    ]);
    if (error) throw error;

    if (typeof kcAlert === 'function') {
      await kcAlert({
        title: "ជោគជ័យ! 🎉",
        message: "បានរក្សាទុកផ្ទាំងស្លាយ Web រួចរាល់! រូបភាព និងអក្សរនឹងបង្ហាញលើទូរស័ព្ទភ្ញៀវភ្លាមៗ។",
        type: "success"
      });
    } else {
      showToast("បានរក្សាទុកផ្ទាំងស្លាយ Web ជោគជ័យ!", "success");
    }
  } catch(err) {
    showToast("កំហុសរក្សាទុកស្លាយ៖ " + err.message, "error");
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.innerHTML = '<i class="fas fa-floppy-disk mr-1"></i> រក្សាទុកផ្ទាំងស្លាយទាំងអស់ (Save Slides)';
    }
  }
}

// ==========================================================================
// 📂 ប្រព័ន្ធគ្រប់គ្រង CATEGORY (មានផ្ទាំងរើស EMOJI រហ័ស & កែប្រែបានគ្រប់ CATEGORY)
// ==========================================================================

var DEFAULT_STORE_CATEGORIES = [
  { key: "BARREL", name: "ទឹកធុង ២០L", icon: "💧", isCore: true },
  { key: "PACK", name: "ទឹកយួរ / ដប", icon: "📦", isCore: true },
  { key: "GROCERY", name: "ស្បៀង & គ្រឿងទេស", icon: "🍚", isCore: true },
  { key: "HOUSEHOLD", name: "របស់ប្រើប្រាស់ & អនាម័យ", icon: "🧻", isCore: true },
  { key: "EQUIP", name: "បរិក្ខារ & ជើងទម្រ", icon: "🛢️", isCore: true }
];

var activeStoreCategories = JSON.parse(JSON.stringify(DEFAULT_STORE_CATEGORIES));
var editingCategoryIndex = null;

// 📥 ១. ទាញយក Categories ពី Supabase Settings (គាំទ្រទាំង PROD & TEST)
async function loadCategoriesFromSupabase() {
  try {
    const { data, error } = await supabaseClient
      .from('settings')
      .select('value')
      .eq('key', 'Store_Categories')
      .maybeSingle();

    if (error) throw error;

    if (data && data.value) {
      var parsed = JSON.parse(data.value);
      if (Array.isArray(parsed) && parsed.length > 0) {
        DEFAULT_STORE_CATEGORIES.forEach(function(def) {
          if (!parsed.some(c => c.key === def.key)) {
            parsed.unshift(def);
          }
        });
        activeStoreCategories = parsed;
      }
    }
  } catch(e) {
    console.warn("Categories load warning:", e);
    activeStoreCategories = JSON.parse(JSON.stringify(DEFAULT_STORE_CATEGORIES));
  }
}

// 🖼️ ២. បង្កើតផ្ទាំង POP-UP MODAL គ្រប់គ្រង Category
function injectCategoryManagerModalMarkup() {
  if (document.getElementById('categoryManagerModal')) return;

  // បញ្ជី Emoji ពេញនិយមសម្រាប់ចុចរើសរហ័ស
  var quickEmojis = ["🥤", "🍺", "🧃", "☕", "🍜", "🍚", "🥫", "🍞", "🍪", "🥩", "🥦", "🍎", "🧻", "🧴", "🧼", "💊", "🛢️", "💧", "📦", "🛒"];
  var emojiPaletteHtml = '<div class="flex flex-wrap gap-1 pt-1.5">';
  quickEmojis.forEach(function(em) {
    emojiPaletteHtml += '<button type="button" onclick="quickPickEmoji(\'' + em + '\')" class="w-7 h-7 bg-white hover:bg-emerald-100 rounded-lg border border-slate-200 text-sm flex items-center justify-center active:scale-90 transition shadow-2xs">' + em + '</button>';
  });
  emojiPaletteHtml += '</div>';

  var html = '<div id="categoryManagerModal" class="fixed inset-0 z-[7000] flex items-center justify-center p-3 sm:p-4 hidden overflow-y-auto">' +
    '<div class="fixed inset-0 bg-slate-950/65 backdrop-blur-xs" onclick="closeCategoryManagerModal()"></div>' +
    '<div class="bg-white rounded-3xl shadow-2xl z-10 w-full max-w-md p-5 space-y-4 text-center relative border border-slate-100 animate-in zoom-in-95 duration-200 my-auto max-h-[90dvh] flex flex-col">' +
      
      // ក្បាលផ្ទាំង
      '<div class="flex justify-between items-center border-b pb-2.5">' +
        '<div class="text-left">' +
          '<h3 class="font-black text-slate-900 text-sm sm:text-base flex items-center gap-2">' +
            '<i class="fas fa-layer-group text-emerald-600"></i> គ្រប់គ្រងប្រភេទទំនិញ (Categories)' +
          '</h3>' +
          '<p class="text-[10px] text-slate-500 font-bold mt-0.5">បង្កើត កែប្រែ និងលុបប្រភេទទំនិញសម្រាប់ POS & Web</p>' +
        '</div>' +
        '<button type="button" onclick="closeCategoryManagerModal()" class="w-8 h-8 rounded-full bg-slate-100 text-slate-400 hover:text-slate-700 text-lg font-bold flex items-center justify-center">&times;</button>' +
      '</div>' +

      // ទម្រង់បង្កើត & កែប្រែ Category
      '<div class="p-3 bg-emerald-50/70 border-2 border-emerald-300 rounded-2xl text-left space-y-2" id="catFormBox">' +
        '<div class="flex justify-between items-center">' +
          '<span id="catFormTitle" class="text-[10px] font-black text-emerald-950 uppercase flex items-center gap-1">' +
            '<i class="fas fa-plus-circle text-emerald-600"></i> បង្កើត Category ថ្មី' +
          '</span>' +
          '<button type="button" id="btnCancelEditCat" onclick="cancelEditCategory()" class="text-[10px] font-bold text-slate-500 hover:text-red-600 hidden">' +
            '<i class="fas fa-times"></i> បោះបង់ការកែ' +
          '</button>' +
        '</div>' +

        '<div class="grid grid-cols-4 gap-2 text-xs">' +
          '<div class="col-span-1">' +
            '<label class="text-[9.5px] font-bold text-slate-600 block mb-0.5">Emoji/Icon</label>' +
            '<input type="text" id="newCatIcon" placeholder="🥤" value="🥤" class="w-full text-center p-2 rounded-xl border-2 border-slate-300 bg-white font-bold outline-none focus:border-emerald-500 text-base shadow-inner">' +
          '</div>' +
          '<div class="col-span-3">' +
            '<label class="text-[9.5px] font-bold text-slate-600 block mb-0.5">ឈ្មោះខ្មែរ (*)</label>' +
            '<input type="text" id="newCatName" placeholder="ឧ៖ ភេសជ្ជៈ & ទឹកផ្លែឈើ" class="w-full p-2 rounded-xl border border-slate-300 bg-white font-bold outline-none focus:border-emerald-500 text-xs">' +
          '</div>' +
        '</div>' +

        // 🎨 បន្ទះរើស Emoji រហ័ស
        '<div>' +
          '<label class="text-[9px] font-black text-emerald-900 block">👇 ចុចរើសរូប Emoji រហ័សនៅទីនេះ៖</label>' +
          emojiPaletteHtml +
        '</div>' +

        '<div class="grid grid-cols-3 gap-2 text-xs pt-1 border-t border-emerald-200">' +
          '<div class="col-span-2">' +
            '<label class="text-[9.5px] font-bold text-slate-600 block mb-0.5">កូដសម្គាល់អក្សរឡាតាំង (*)</label>' +
            '<input type="text" id="newCatKey" placeholder="ឧ៖ DRINKS" class="w-full p-2 rounded-xl border border-slate-300 bg-white font-mono font-bold uppercase text-xs outline-none focus:border-emerald-500">' +
            '<span id="catKeyLockHint" class="text-[9px] text-slate-400 block mt-0.5 hidden">🔒 កូដគោលត្រូវបានចាក់សោរមិនឱ្យកែ</span>' +
          '</div>' +
          '<div class="col-span-1 flex items-end">' +
            '<button type="button" id="btnSubmitCatAction" onclick="submitSaveCategory()" class="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-black rounded-xl text-xs shadow-xs active:scale-95 transition flex items-center justify-center gap-1">' +
              '<i class="fas fa-plus"></i> <span id="btnSubmitCatText">បន្ថែម</span>' +
            '</button>' +
          '</div>' +
        '</div>' +
      '</div>' +

      // បញ្ជី Category កំពុងមាន
      '<div class="flex-1 overflow-y-auto space-y-2 text-left pr-1" id="categoriesListContainer">' +
        '<div class="text-center py-4 text-slate-400 italic text-xs">កំពុងទាញទិន្នន័យ...</div>' +
      '</div>' +

      // ប៊ូតុងបិទ
      '<button type="button" onclick="closeCategoryManagerModal()" class="w-full py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-xs transition">' +
        'រួចរាល់ (បិទ)' +
      '</button>' +
    '</div>' +
  '</div>';

  document.body.insertAdjacentHTML('beforeend', html);
}

// 🎨 មុខងារចុចរើស Emoji មួយឃ្លីក
function quickPickEmoji(emojiChar) {
  var inp = document.getElementById('newCatIcon');
  if (inp) {
    inp.value = emojiChar;
    inp.classList.add('bg-emerald-100');
    setTimeout(() => inp.classList.remove('bg-emerald-100'), 250);
  }
}

// 🚀 ៣. បើក និងបិទផ្ទាំង Pop-up
async function openCategoryManagerModal() {
  injectCategoryManagerModalMarkup();
  cancelEditCategory();
  await loadCategoriesFromSupabase();
  renderCategoriesListUI();
  var modal = document.getElementById('categoryManagerModal');
  if (modal) modal.classList.remove('hidden');
}

function closeCategoryManagerModal() {
  var modal = document.getElementById('categoryManagerModal');
  if (modal) modal.classList.add('hidden');
  cancelEditCategory();
}

// 📋 ៤. បង្ហាញបញ្ជី Category លើ Pop-up (មានប៊ូតុងកែប្រែលើគ្រប់ Category ទាំងអស់)
function renderCategoriesListUI() {
  var container = document.getElementById('categoriesListContainer');
  if (!container) return;

  var html = '';
  activeStoreCategories.forEach(function(cat, idx) {
    var isCore = cat.isCore === true;
    var badgeCore = isCore ? 
      '<span class="px-2 py-0.5 rounded-md text-[9px] font-black bg-blue-100 text-blue-900 border border-blue-200">🔒 គោល</span>' : 
      '<span class="px-2 py-0.5 rounded-md text-[9px] font-black bg-emerald-100 text-emerald-800 border border-emerald-200">✨ ថ្មី</span>';

    // ប៊ូតុងកែប្រែ៖ មានលើគ្រប់ Category ទាំងអស់ (រួមទាំង Category គោល)
    var editBtn = '<button type="button" onclick="prepareEditCategoryByIndex(' + idx + ')" class="px-2 py-1 bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300 rounded-lg text-[10px] font-black active:scale-90 transition flex items-center gap-1 shadow-2xs" title="កែប្រែឈ្មោះ & Emoji">' +
      '<i class="fas fa-pen-to-square text-amber-600"></i> កែប្រែ' +
    '</button>';

    // ប៊ូតុងលុប៖ Category គោលមិនអាចលុបបានឡើយ (Lock) រីឯ Category បង្កើតថ្មីអាចលុបបាន
    var deleteBtn = isCore ? 
      '<span class="text-slate-300 text-xs p-1" title="ប្រភេទទំនិញគោលការពារមិនឱ្យលុប"><i class="fas fa-lock"></i></span>' : 
      '<button type="button" onclick="deleteCategoryByIndex(' + idx + ')" class="p-1 text-red-400 hover:text-red-600 active:scale-90 transition" title="លុប Category នេះ"><i class="fas fa-trash-can text-xs"></i></button>';

    html += '<div class="p-2.5 bg-slate-50 hover:bg-slate-100 rounded-2xl border border-slate-200 flex items-center justify-between gap-2 text-xs transition">' +
      '<div class="flex items-center gap-2 min-w-0 flex-1">' +
        '<span class="text-xl shrink-0 p-1 bg-white rounded-xl border border-slate-200 shadow-2xs">' + (cat.icon || '📦') + '</span>' +
        '<div class="min-w-0 flex-1">' +
          '<b class="text-slate-900 block truncate text-xs">' + cat.name + '</b>' +
          '<div class="text-[10px] text-slate-400 font-mono mt-0.5">កូដ៖ <code>' + cat.key + '</code></div>' +
        '</div>' +
      '</div>' +
      '<div class="flex items-center gap-1.5 shrink-0">' +
        badgeCore +
        editBtn +
        deleteBtn +
      '</div>' +
    '</div>';
  });

  container.innerHTML = html || '<div class="text-center py-4 text-slate-400 italic text-xs">គ្មាន Category ឡើយ</div>';
}

// ✏️ ៥. រៀបចំកែប្រែ Category
function prepareEditCategoryByIndex(idx) {
  var cat = activeStoreCategories[idx];
  if (!cat) return;

  editingCategoryIndex = idx;

  var titleEl = document.getElementById('catFormTitle');
  var btnCancel = document.getElementById('btnCancelEditCat');
  var btnSubmitText = document.getElementById('btnSubmitCatText');
  var btnSubmit = document.getElementById('btnSubmitCatAction');
  var keyLockHint = document.getElementById('catKeyLockHint');

  var iconInp = document.getElementById('newCatIcon');
  var nameInp = document.getElementById('newCatName');
  var keyInp = document.getElementById('newCatKey');

  if (titleEl) titleEl.innerHTML = '<i class="fas fa-pen-to-square text-amber-600"></i> កែសម្រួល Category៖ [' + cat.name + ']';
  if (btnCancel) btnCancel.classList.remove('hidden');
  if (btnSubmitText) btnSubmitText.innerText = "រក្សាទុក";
  if (btnSubmit) btnSubmit.className = "w-full py-2.5 bg-amber-600 hover:bg-amber-700 text-white font-black rounded-xl text-xs shadow-xs active:scale-95 transition flex items-center justify-center gap-1";

  if (iconInp) iconInp.value = cat.icon || '📦';
  if (nameInp) { nameInp.value = cat.name || ''; nameInp.focus(); }
  if (keyInp) {
    keyInp.value = cat.key || '';
    if (cat.isCore === true) {
      keyInp.readOnly = true;
      keyInp.className = "w-full p-2 rounded-xl border border-slate-300 bg-slate-100 font-mono font-bold uppercase text-xs outline-none select-none text-slate-500";
      if (keyLockHint) keyLockHint.classList.remove('hidden');
    } else {
      keyInp.readOnly = false;
      keyInp.className = "w-full p-2 rounded-xl border border-slate-300 bg-white font-mono font-bold uppercase text-xs outline-none focus:border-emerald-500";
      if (keyLockHint) keyLockHint.classList.add('hidden');
    }
  }
}

// ❌ ៦. បោះបង់ការកែប្រែ
function cancelEditCategory() {
  editingCategoryIndex = null;
  var titleEl = document.getElementById('catFormTitle');
  var btnCancel = document.getElementById('btnCancelEditCat');
  var btnSubmitText = document.getElementById('btnSubmitCatText');
  var btnSubmit = document.getElementById('btnSubmitCatAction');
  var keyLockHint = document.getElementById('catKeyLockHint');

  var iconInp = document.getElementById('newCatIcon');
  var nameInp = document.getElementById('newCatName');
  var keyInp = document.getElementById('newCatKey');

  if (titleEl) titleEl.innerHTML = '<i class="fas fa-plus-circle text-emerald-600"></i> បង្កើត Category ថ្មី';
  if (btnCancel) btnCancel.classList.add('hidden');
  if (btnSubmitText) btnSubmitText.innerText = "បន្ថែម";
  if (btnSubmit) btnSubmit.className = "w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-black rounded-xl text-xs shadow-xs active:scale-95 transition flex items-center justify-center gap-1";

  if (iconInp) iconInp.value = '🥤';
  if (nameInp) nameInp.value = '';
  if (keyInp) {
    keyInp.value = '';
    keyInp.readOnly = false;
    keyInp.className = "w-full p-2 rounded-xl border border-slate-300 bg-white font-mono font-bold uppercase text-xs outline-none focus:border-emerald-500";
    if (keyLockHint) keyLockHint.classList.add('hidden');
  }
}

// 💾 ៧. រក្សាទុក Category (ដំណើរការទាំង បង្កើតថ្មី និង កែប្រែ Category ចាស់)
async function submitSaveCategory() {
  var iconInp = document.getElementById('newCatIcon');
  var nameInp = document.getElementById('newCatName');
  var keyInp = document.getElementById('newCatKey');

  var icon = iconInp ? iconInp.value.trim() : '📦';
  var name = nameInp ? nameInp.value.trim() : '';
  var key = keyInp ? keyInp.value.toUpperCase().replace(/[^A-Z0-9_]/g, '').trim() : '';

  if (!name) {
    if (typeof kcAlert === 'function') {
      await kcAlert({ title: "ខ្វះឈ្មោះ", message: "សូមបញ្ចូលឈ្មោះខ្មែរនៃ Category!", type: "warning" });
    } else {
      showToast("សូមបញ្ចូលឈ្មោះ Category!", "error");
    }
    if (nameInp) nameInp.focus();
    return;
  }

  // ករណីទី ១៖ កំពុងកែប្រែ Category ចាស់ (Edit Mode)
  if (editingCategoryIndex !== null) {
    var curCat = activeStoreCategories[editingCategoryIndex];
    if (curCat) {
      curCat.name = name;
      curCat.icon = icon || '📦';
      if (curCat.isCore !== true && key) {
        curCat.key = key;
      }
    }
  } 
  // ករណីទី ២៖ បង្កើត Category ថ្មីស្រឡាង (New Mode)
  else {
    if (!key) {
      if (typeof kcAlert === 'function') {
        await kcAlert({ title: "ខ្វះកូដសម្គាល់", message: "សូមបញ្ចូលកូដសម្គាល់ជាអក្សរឡាតាំង (ឧ៖ DRINKS, SNACKS)!", type: "warning" });
      } else {
        showToast("សូមបញ្ចូលកូដ Category!", "error");
      }
      if (keyInp) keyInp.focus();
      return;
    }

    // 🛡️ ពិនិត្យកុំឱ្យស្ទួនកូដចាស់
    var exists = activeStoreCategories.some(c => c.key === key);
    if (exists) {
      if (typeof kcAlert === 'function') {
        await kcAlert({ title: "កូដស្ទួន", message: "កូដសម្គាល់ [" + key + "] នេះមានរួចហើយ! សូមដាក់កូដថ្មីផ្សេង។", type: "warning" });
      } else {
        showToast("កូដ Category នេះមានរួចហើយ!", "error");
      }
      return;
    }

    activeStoreCategories.push({
      key: key,
      name: name,
      icon: icon || '📦',
      isCore: false
    });
  }

  try {
    const { error } = await supabaseClient.from('settings').upsert([
      { key: 'Store_Categories', value: JSON.stringify(activeStoreCategories) }
    ]);
    if (error) throw error;

    var wasEditing = (editingCategoryIndex !== null);
    cancelEditCategory();
    renderCategoriesListUI();

    if (typeof kcAlert === 'function') {
      await kcAlert({
        title: "ជោគជ័យ! 🎉",
        message: wasEditing ? "បានកែប្រែ Category រួចរាល់!" : "បានបង្កើត Category ថ្មីជោគជ័យ!",
        type: "success"
      });
    } else {
      showToast("បានរក្សាទុក Category ជោគជ័យ!", "success");
    }

    // Update Dropdown ក្នុងផ្ទាំងស្តុកភ្លាមៗ
    if (typeof populateProductCategoryDropdown === 'function') {
      populateProductCategoryDropdown();
    }
  } catch(err) {
    showToast("កំហុស៖ " + err.message, "error");
  }
}

// 🗑️ ៨. លុប Category ថ្មី (ការពារមិនឱ្យលុប Category គោល)
async function deleteCategoryByIndex(idx) {
  var cat = activeStoreCategories[idx];
  if (!cat) return;

  if (cat.isCore === true) {
    if (typeof kcAlert === 'function') {
      await kcAlert({ title: "ការពារសុវត្ថិភាព", message: "ប្រភេទទំនិញគោល [" + cat.name + "] មិនអាចលុបបានឡើយ!", type: "warning" });
    }
    return;
  }

  var ok = true;
  if (typeof kcConfirm === 'function') {
    ok = await kcConfirm({
      title: "បញ្ជាក់ការលុប Category",
      message: "តើអ្នកពិតជាចង់លុប Category [" + (cat.icon || '') + " " + cat.name + "] នេះមែនទេ?",
      type: "danger",
      confirmText: "យល់ព្រមលុប"
    });
  }

  if (!ok) return;

  activeStoreCategories.splice(idx, 1);

  try {
    const { error } = await supabaseClient.from('settings').upsert([
      { key: 'Store_Categories', value: JSON.stringify(activeStoreCategories) }
    ]);
    if (error) throw error;

    cancelEditCategory();
    renderCategoriesListUI();
    showToast("បានលុប Category ជោគជ័យ!", "info");

    if (typeof populateProductCategoryDropdown === 'function') {
      populateProductCategoryDropdown();
    }
  } catch(err) {
    showToast("កំហុស៖ " + err.message, "error");
  }
}

// ==========================================================================
// 🏬 មុខងារបង្កើតជម្រើសដេប៉ូដៃគូ (DYNAMIC SUPPLIER DEPOT DROPDOWN)
// ==========================================================================
function populateProductDepotDropdown(selectedDepotId) {
  var sel = document.getElementById('pSupplierDepot');
  if (!sel) return;

  var currentVal = selectedDepotId || sel.value || 'DEPOT_KC';
  var html = '';

  activePartnerDepots.forEach(function(d) {
    var isSel = (d.id === currentVal) ? 'selected' : '';
    var termTag = (d.payTerms === 'CASH') ? ' [💵 លុយសុទ្ធ]' : ' [📝 កត់ជំពាក់]';
    html += '<option value="' + d.id + '" ' + isSel + '>' + (d.isInternal ? '💧 ' : '🏬 ') + d.name + termTag + '</option>';
  });

  sel.innerHTML = html;
  onProductDepotChange();
}

function onProductDepotChange() {
  var sel = document.getElementById('pSupplierDepot');
  var badge = document.getElementById('pDepotTermsBadge');
  if (!sel || !badge) return;

  var depotId = sel.value;
  var d = activePartnerDepots.find(item => item.id === depotId);

  if (d) {
    if (d.payTerms === 'CASH') {
      badge.innerHTML = '<span class="bg-emerald-100 text-emerald-900 border border-emerald-300 px-2 py-0.5 rounded-full font-black text-[9.5px]">💵 ទៅយកបង់លុយសុទ្ធ</span>';
    } else {
      badge.innerHTML = '<span class="bg-amber-100 text-amber-900 border border-amber-300 px-2 py-0.5 rounded-full font-black text-[9.5px]">📝 ទៅយកកត់ជំពាក់ដេប៉ូ</span>';
    }
  } else {
    badge.innerHTML = '';
  }
}

// 📱 មុខងារបើកផ្ទាំងកែប្រែ & បញ្ចូលបានច្រើនលេខទូរស័ព្ទសម្រាប់ម៉ូយ
async function openEditMyPhoneModal() {
  var existing = document.getElementById('editMyPhoneModal');
  if (existing) existing.remove();

  // ១. ទាញទិន្នន័យលេខទូរស័ព្ទចុងក្រោយពី Supabase ឱ្យជាក់លាក់
  var rawPhone = currentUser.phone || '';
  try {
    if (currentUser && currentUser.sessionToken) {
      const { data: sess } = await supabaseClient.rpc('verify_pos_session', { p_token: currentUser.sessionToken });
      var uRow = Array.isArray(sess) ? sess[0] : sess;
      if (uRow && uRow.phone) rawPhone = uRow.phone;
    }
  } catch(e) {}

  // ២. បំបែកលេខទូរស័ព្ទប្រសិនបើមានច្រើនខ្សែ (តាមសញ្ញាក្បៀស , ឬសញ្ញា /)
  var phones = rawPhone.split(/[,/]/).map(p => p.trim()).filter(Boolean);
  var phone1 = phones[0] || '';
  var phone2 = phones[1] || '';
  var phone3 = phones[2] || '';

  var html = '<div id="editMyPhoneModal" class="fixed inset-0 z-[7500] flex items-center justify-center p-4">' +
    '<div class="absolute inset-0 bg-black/60 backdrop-blur-xs" onclick="document.getElementById(\'editMyPhoneModal\').remove()"></div>' +
    '<div class="bg-white rounded-3xl shadow-2xl z-10 w-full max-w-sm p-5 space-y-3.5 relative border text-center animate-in zoom-in duration-200">' +
      '<div class="flex justify-between items-center border-b pb-2">' +
        '<div class="text-left">' +
          '<h3 class="font-black text-slate-900 text-base flex items-center gap-1.5">' +
            '<i class="fas fa-phone-flip text-emerald-600"></i> លេខទូរស័ព្ទទាក់ទងរបស់ខ្ញុំ' +
          '</h3>' +
          '<p class="text-[10px] text-slate-500 font-bold mt-0.5">អាចបញ្ចូលបានរហូតដល់ ៣ ខ្សែ</p>' +
        '</div>' +
        '<button type="button" onclick="document.getElementById(\'editMyPhoneModal\').remove()" class="text-slate-400 hover:text-slate-600 text-xl font-bold">&times;</button>' +
      '</div>' +

      '<div class="space-y-2.5 text-left text-xs">' +
        '<div>' +
          '<label class="text-[10px] font-black text-slate-700 uppercase block mb-1">១. លេខទូរស័ព្ទទី ១ (ខ្សែចម្បង) *</label>' +
          '<input type="tel" id="inpMyPhone1" value="' + phone1 + '" placeholder="ឧ៖ 012 345 678" class="font-bold border-2 border-emerald-300 focus:border-emerald-600 rounded-xl p-2.5 w-full bg-slate-50 focus:bg-white outline-none font-mono text-sm">' +
        '</div>' +
        '<div>' +
          '<label class="text-[10px] font-bold text-slate-600 uppercase block mb-1">២. លេខទូរស័ព្ទទី ២ (ខ្សែបន្ថែម បើមាន)</label>' +
          '<input type="tel" id="inpMyPhone2" value="' + phone2 + '" placeholder="ឧ៖ 097 888 999" class="font-bold border border-slate-300 focus:border-emerald-600 rounded-xl p-2.5 w-full bg-slate-50 focus:bg-white outline-none font-mono text-sm">' +
        '</div>' +
        '<div>' +
          '<label class="text-[10px] font-bold text-slate-600 uppercase block mb-1">៣. លេខទូរស័ព្ទទី ៣ (ខ្សែបន្ថែម បើមាន)</label>' +
          '<input type="tel" id="inpMyPhone3" value="' + phone3 + '" placeholder="ឧ៖ 088 123 456" class="font-bold border border-slate-300 focus:border-emerald-600 rounded-xl p-2.5 w-full bg-slate-50 focus:bg-white outline-none font-mono text-sm">' +
        '</div>' +
      '</div>' +

      '<div class="grid grid-cols-2 gap-2 pt-1">' +
        '<button type="button" onclick="document.getElementById(\'editMyPhoneModal\').remove()" class="py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-xs active:scale-95 transition">បោះបង់</button>' +
        '<button type="button" id="btnSaveMyPhoneAction" onclick="submitUpdateMyPhone()" class="py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-black rounded-xl text-xs shadow-md active:scale-95 transition">រក្សាទុកលេខទូរស័ព្ទ</button>' +
      '</div>' +
    '</div>' +
  '</div>';

  document.body.insertAdjacentHTML('beforeend', html);
  setTimeout(function() {
    var p1 = document.getElementById('inpMyPhone1');
    if (p1) p1.focus();
  }, 150);
}

// 💾 មុខងាររក្សាទុកលេខទូរស័ព្ទច្រើនខ្សែចូល Database & ផ្ញើដំណឹង Telegram ទៅ Admin
async function submitUpdateMyPhone() {
  var p1 = document.getElementById('inpMyPhone1') ? document.getElementById('inpMyPhone1').value.trim() : '';
  var p2 = document.getElementById('inpMyPhone2') ? document.getElementById('inpMyPhone2').value.trim() : '';
  var p3 = document.getElementById('inpMyPhone3') ? document.getElementById('inpMyPhone3').value.trim() : '';

  if (!p1 && !p2 && !p3) {
    if (typeof kcAlert === 'function') {
      await kcAlert({
        title: "ខ្វះលេខទូរស័ព្ទ",
        message: "សូមបញ្ចូលយ៉ាងហោចណាស់ ១ ខ្សែទូរស័ព្ទដើម្បីងាយស្រួលទាក់ទង!",
        type: "warning"
      });
    } else {
      showToast("សូមបញ្ចូលលេខទូរស័ព្ទ!", "error");
    }
    return;
  }

  // ផ្គុំលេខទូរស័ព្ទច្រើនខ្សែចូលគ្នាដោយសញ្ញាក្បៀស (ឧ៖ 012 345 678, 097 888 999)
  var combinedPhones = [p1, p2, p3].filter(Boolean).join(', ');

  var btn = document.getElementById('btnSaveMyPhoneAction');
  if (btn) {
    btn.disabled = true;
    btn.innerHTML = '<i class="fas fa-spinner fa-spin mr-1"></i> កំពុងរក្សាទុក...';
  }

  try {
    const { error } = await supabaseClient.rpc('user_update_phone', {
      p_token: currentUser.sessionToken || '',
      p_phone: combinedPhones
    });

    if (error) throw error;

    // ធ្វើបច្ចុប្បន្នភាពក្នុង Memory
    currentUser.phone = combinedPhones;

    // ធ្វើបច្ចុប្បន្នភាពលើកាតអេក្រង់ភ្លាមៗ
    var phoneDisplay = document.getElementById('cpMyPhoneDisplay');
    if (phoneDisplay) {
      phoneDisplay.innerHTML = '<i class="fas fa-phone text-[10px]"></i> <span>' + combinedPhones + '</span>';
    }

    var modal = document.getElementById('editMyPhoneModal');
    if (modal) modal.remove();

    // 🔔 ផ្ញើសារជូនដំណឹងទៅ Telegram របស់ Admin
    try {
      var timeKhNow = new Date().toLocaleString('km-KH', { 
        timeZone: 'Asia/Phnom_Penh', 
        dateStyle: 'short', 
        timeStyle: 'short' 
      });

      var tgMsg = "📞 <b>[KC WATER - ម៉ូយបានកែប្រែ/បន្ថែមលេខទូរស័ព្ទ]</b>\n\n" +
                  "👤 <b>អតិថិជន៖</b> <b>" + currentUser.fullName + "</b>\n" +
                  "📱 <b>លេខទូរស័ព្ទថ្មី៖</b> <code>" + combinedPhones + "</code>\n" +
                  "🕒 <b>ម៉ោង៖</b> " + timeKhNow;

      if (typeof sendTelegramAlert === 'function') {
        sendTelegramAlert(tgMsg);
      }
    } catch(tgE) {}

    // 🌟 បង្ហាញផ្ទាំង kcAlert ជោគជ័យ
    if (typeof kcAlert === 'function') {
      await kcAlert({
        title: "ជោគជ័យ! 🎉",
        message: "បានធ្វើបច្ចុប្បន្នភាពលេខទូរស័ព្ទរបស់លោកអ្នករួចរាល់៖\n👉 " + combinedPhones,
        type: "success"
      });
    } else {
      showToast("បានរក្សាទុកលេខទូរស័ព្ទជោគជ័យ!", "success");
    }

  } catch(err) {
    if (typeof kcAlert === 'function') {
      await kcAlert({ title: "កំហុស", message: err.message, type: "danger" });
    } else {
      showToast("កំហុស៖ " + err.message, "error");
    }
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.innerText = "រក្សាទុកលេខទូរស័ព្ទ";
    }
  }
}

// ==========================================================================
// 📱 មុខងារ POP-UP UPLOAD រូប ABA KHQR ផ្ទាល់ខ្លួន (SELF-HOSTED ABA QR ENGINE)
// ==========================================================================

async function openAbaQrSettingsModal() {
  var existing = document.getElementById('abaQrSettingsModal');
  if (existing) existing.remove();

  var currentQrBase64 = "";
  var currentKhqrKhr = "";
  var currentKhqrUsd = "";
  try {
    const { data } = await supabaseClient
      .from('settings')
      .select('key, value')
      .in('key', ['Store_ABA_QR', 'Store_ABA_KHQR_KHR', 'Store_ABA_KHQR_USD']);
    (data || []).forEach(function(r) {
      if (r.key === 'Store_ABA_QR' && r.value) currentQrBase64 = r.value;
      if (r.key === 'Store_ABA_KHQR_KHR' && r.value) currentKhqrKhr = r.value;
      if (r.key === 'Store_ABA_KHQR_USD' && r.value) currentKhqrUsd = r.value;
    });
  } catch(e) {}

  var previewSrc = currentQrBase64 || "https://i.postimg.cc/DzHPhnmQ/photo-2026-09-06-20-44-57.jpg";
  var infoKhr = (typeof kcInspectKhqr === 'function') ? kcInspectKhqr(currentKhqrKhr) : null;
  var infoUsd = (typeof kcInspectKhqr === 'function') ? kcInspectKhqr(currentKhqrUsd) : null;

  var html = '<div id="abaQrSettingsModal" class="fixed inset-0 z-[7000] flex items-center justify-center p-3 sm:p-4 overflow-y-auto">' +
    '<div class="fixed inset-0 bg-slate-950/65 backdrop-blur-xs" onclick="closeAbaQrSettingsModal()"></div>' +
    '<div class="bg-white rounded-3xl shadow-2xl z-10 w-full max-w-sm p-5 space-y-3 text-center relative border border-slate-100 animate-in zoom-in-95 duration-200 my-auto max-h-[92dvh] overflow-y-auto">' +
      '<div class="flex justify-between items-center border-b pb-2">' +
        '<div class="text-left">' +
          '<h3 class="font-black text-slate-900 text-sm sm:text-base flex items-center gap-2">' +
            '<i class="fas fa-qrcode text-red-600"></i> កំណត់ ABA KHQR តាមចំនួនលុយ' +
          '</h3>' +
          '<p class="text-[10px] text-slate-500 font-bold mt-0.5">រើសរូប QR ABA ១ដង ប្រព័ន្ធនឹងអានកូដអូតូសម្រាប់បង្កើត QR តាមទឹកប្រាក់</p>' +
        '</div>' +
        '<button type="button" onclick="closeAbaQrSettingsModal()" class="w-8 h-8 rounded-full bg-slate-100 text-slate-400 hover:text-slate-700 text-lg font-bold flex items-center justify-center">&times;</button>' +
      '</div>' +

      '<div class="p-3 bg-red-50/60 rounded-2xl border-2 border-dashed border-red-300 space-y-2">' +
        '<div class="p-2 bg-white rounded-xl border border-red-200 shadow-sm max-w-[175px] mx-auto overflow-hidden">' +
          '<img id="abaQrPreviewImg" src="' + previewSrc + '" class="w-full h-auto rounded-lg object-contain shadow-xs" alt="ABA QR">' +
        '</div>' +
        '<span id="abaQrUploadStatusText" class="text-[10.5px] font-bold block ' + (infoKhr ? 'text-emerald-700' : 'text-amber-700') + '">' +
          (infoKhr ? ('✅ ស្គាល់កូដ KHQR រៀលអូតូ (' + infoKhr.merchantName + ')') : '⚠️ សូមរើសរូប QR ABA របស់បង ដើម្បីបើកមុខងារបញ្ចូលលុយអូតូ') +
        '</span>' +
        '<input type="hidden" id="inpHiddenAbaQrBase64" value="' + currentQrBase64.replace(/"/g, '&quot;') + '">' +
        '<input type="hidden" id="inpHiddenKhqrKhr" value="' + currentKhqrKhr.replace(/"/g, '&quot;') + '">' +
        '<input type="hidden" id="inpHiddenKhqrUsd" value="' + currentKhqrUsd.replace(/"/g, '&quot;') + '">' +
      '</div>' +

      '<div class="grid grid-cols-2 gap-2">' +
        '<label class="py-2.5 px-2 bg-red-600 hover:bg-red-700 text-white rounded-xl font-bold text-xs shadow-xs cursor-pointer flex items-center justify-center gap-1.5 active:scale-95 transition">' +
          '<i class="fas fa-image"></i> 🇰🇭 រើស QR គោល (៛)' +
          '<input type="file" id="inpAbaQrFileInput" accept="image/*" onchange="previewAbaQrUpload(this, \'KHR\')" class="hidden">' +
        '</label>' +
        '<label class="py-2.5 px-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-900 border border-emerald-300 rounded-xl font-bold text-xs shadow-xs cursor-pointer flex items-center justify-center gap-1.5 active:scale-95 transition">' +
          '<i class="fas fa-dollar-sign"></i> 💵 QR ដុល្លារ ($)' +
          '<input type="file" id="inpAbaQrUsdFileInput" accept="image/*" onchange="previewAbaQrUpload(this, \'USD\')" class="hidden">' +
        '</label>' +
      '</div>' +

      '<div class="p-2.5 bg-slate-50 rounded-2xl border border-slate-200 text-left text-[10.5px] space-y-1">' +
        '<div id="abaKhqrUsdStatusText" class="font-bold ' + (infoUsd ? 'text-emerald-700' : 'text-slate-500') + '">' +
          (infoUsd ? ('✅ មាន QR កុងដុល្លារដាច់ដោយឡែក (' + infoUsd.merchantName + ')') : '💡 ប្រសិនបើ QR គោលទទួលបានទាំង ៛ និង $ មិនបាច់រើស QR ដុល្លារទៀតទេ') +
        '</div>' +
      '</div>' +

      '<div class="grid grid-cols-2 gap-2 pt-1 border-t">' +
        '<button type="button" onclick="removeAbaQrSettings()" class="py-2.5 bg-slate-100 hover:bg-red-50 text-slate-600 hover:text-red-600 font-bold rounded-xl text-xs active:scale-95 transition">កំណត់ឡើងវិញ</button>' +
        '<button type="button" id="btnSaveAbaQrAction" onclick="saveAbaQrSettings()" class="py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-black rounded-xl text-xs shadow-md active:scale-95 transition flex items-center justify-center gap-1">' +
          '<i class="fas fa-floppy-disk"></i> រក្សាទុក QR' +
        '</button>' +
      '</div>' +
    '</div>' +
  '</div>';

  document.body.insertAdjacentHTML('beforeend', html);
}

function closeAbaQrSettingsModal() {
  var modal = document.getElementById('abaQrSettingsModal');
  if (modal) modal.remove();
}

function previewAbaQrUpload(input, targetCurr) {
  targetCurr = targetCurr || 'KHR';
  if (!input.files || !input.files[0]) return;
  var file = input.files[0];
  var reader = new FileReader();
  reader.onload = function(e) {
    var img = new Image();
    img.onload = function() {
      // 🔍 ១. អានកូដ KHQR ចេញពីរូបភាពដើមមុនពេលបង្រួមទំហំ
      var decodedKhqr = (typeof kcDecodeKhqrFromImageElement === 'function') ? kcDecodeKhqrFromImageElement(img) : '';
      var inspected = (decodedKhqr && typeof kcInspectKhqr === 'function') ? kcInspectKhqr(decodedKhqr) : null;

      if (targetCurr === 'USD') {
        var usdInp = document.getElementById('inpHiddenKhqrUsd');
        var usdStatus = document.getElementById('abaKhqrUsdStatusText');
        if (inspected) {
          if (usdInp) usdInp.value = decodedKhqr;
          if (usdStatus) {
            usdStatus.className = 'font-bold text-emerald-700';
            usdStatus.innerText = '✅ អានកូដ QR ដុល្លារ ($) ជោគជ័យ (' + inspected.merchantName + ') — សូមចុចរក្សាទុក!';
          }
          showToast('ស្គាល់កូដ QR ដុល្លារ ($) អូតូជោគជ័យ!', 'success');
        } else {
          if (usdStatus) {
            usdStatus.className = 'font-bold text-red-600';
            usdStatus.innerText = '❌ អានកូដ QR ដុល្លារមិនបានទេ! សូមរើសរូបភាព Screenshot ច្បាស់ពី App ABA';
          }
          showToast('រកមិនឃើញកូដ KHQR ក្នុងរូបភាពដុល្លារនេះទេ!', 'error');
        }
        return;
      }

      // 🖼️ ២. បង្រួមទំហំរូបភាពសម្រាប់រក្សាទុកជា Static Backup
      var canvas = document.createElement('canvas');
      var maxDim = 600;
      var w = img.width, h = img.height;
      if (w > h) {
        if (w > maxDim) { h = Math.round((h * maxDim) / w); w = maxDim; }
      } else {
        if (h > maxDim) { w = Math.round((w * maxDim) / h); h = maxDim; }
      }
      canvas.width = w; canvas.height = h;
      var ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0, w, h);
      var base64 = canvas.toDataURL('image/jpeg', 0.85);

      document.getElementById('abaQrPreviewImg').src = base64;
      document.getElementById('inpHiddenAbaQrBase64').value = base64;

      var khrInp = document.getElementById('inpHiddenKhqrKhr');
      var statusEl = document.getElementById('abaQrUploadStatusText');
      if (inspected) {
        if (khrInp) khrInp.value = decodedKhqr;
        if (statusEl) {
          statusEl.className = 'text-[10.5px] font-black block text-emerald-700';
          statusEl.innerText = '✅ អានកូដ KHQR អូតូជោគជ័យ (' + inspected.merchantName + ') — សូមចុចរក្សាទុក!';
        }
        showToast('ស្គាល់កូដ ABA KHQR អូតូជោគជ័យ!', 'success');
      } else {
        if (khrInp) khrInp.value = '';
        if (statusEl) {
          statusEl.className = 'text-[10.5px] font-bold block text-amber-700';
          statusEl.innerText = '⚠️ បានរើសរូប តែមិនស្គាល់កូដ KHQR (សូមប្រើរូប Screenshot ច្បាស់ពី App ABA)';
        }
      }
    };
    img.src = e.target.result;
  };
  reader.readAsDataURL(file);
}

function removeAbaQrSettings() {
  document.getElementById('inpHiddenAbaQrBase64').value = '';
  if (document.getElementById('inpHiddenKhqrKhr')) document.getElementById('inpHiddenKhqrKhr').value = '';
  if (document.getElementById('inpHiddenKhqrUsd')) document.getElementById('inpHiddenKhqrUsd').value = '';
  document.getElementById('abaQrPreviewImg').src = "https://i.postimg.cc/DzHPhnmQ/photo-2026-09-06-20-44-57.jpg";
  document.getElementById('abaQrUploadStatusText').className = 'text-[10.5px] font-bold block text-amber-700';
  document.getElementById('abaQrUploadStatusText').innerText = '⚠️ បានកំណត់ឡើងវិញ (សូមរើសរូប QR ABA ថ្មី ឬចុចរក្សាទុក)';
  if (document.getElementById('abaKhqrUsdStatusText')) {
    document.getElementById('abaKhqrUsdStatusText').className = 'font-bold text-slate-500';
    document.getElementById('abaKhqrUsdStatusText').innerText = '💡 ប្រសិនបើ QR គោលទទួលបានទាំង ៛ និង $ មិនបាច់រើស QR ដុល្លារទៀតទេ';
  }
}

async function saveAbaQrSettings() {
  var base64 = document.getElementById('inpHiddenAbaQrBase64') ? document.getElementById('inpHiddenAbaQrBase64').value.trim() : '';
  var khqrKhr = document.getElementById('inpHiddenKhqrKhr') ? document.getElementById('inpHiddenKhqrKhr').value.trim() : '';
  var khqrUsd = document.getElementById('inpHiddenKhqrUsd') ? document.getElementById('inpHiddenKhqrUsd').value.trim() : '';
  var btn = document.getElementById('btnSaveAbaQrAction');
  if (btn) {
    btn.disabled = true;
    btn.innerHTML = '<i class="fas fa-spinner fa-spin mr-1"></i> កំពុងរក្សាទុក...';
  }

  try {
    const { error } = await supabaseClient.from('settings').upsert([
      { key: 'Store_ABA_QR', value: base64 },
      { key: 'Store_ABA_KHQR_KHR', value: khqrKhr },
      { key: 'Store_ABA_KHQR_USD', value: khqrUsd }
    ]);

    if (error) throw error;

    storeAbaQrCodeBase64 = base64;
    if (typeof storeKhqrStringKHR !== 'undefined') storeKhqrStringKHR = khqrKhr;
    if (typeof storeKhqrStringUSD !== 'undefined') storeKhqrStringUSD = khqrUsd;

    var posKhqrImg = document.getElementById('posKhqrModalImg') || document.querySelector('#posKhqrModal img');
    if (posKhqrImg && base64) {
      posKhqrImg.src = base64;
    }

    closeAbaQrSettingsModal();

    if (typeof kcAlert === 'function') {
      await kcAlert({
        title: "ជោគជ័យ! 🎉",
        message: khqrKhr
          ? "រក្សាទុករួចរាល់! ប្រព័ន្ធបានបើកដំណើរការបង្កើត QR កំណត់ចំនួនទឹកប្រាក់អូតូទាំងលើ POS និងវិក្កយបត្រជំពាក់ហើយ។"
          : "បានរក្សាទុករូប ABA QR ជោគជ័យ! (បើចង់ឱ្យចេញចំនួនលុយអូតូ សូមរើសរូប Screenshot QR ច្បាស់ពី App ABA)",
        type: "success"
      });
    } else {
      showToast("បានរក្សាទុក ABA KHQR ជោគជ័យ!", "success");
    }

  } catch(err) {
    if (typeof kcAlert === 'function') {
      await kcAlert({ title: "កំហុស", message: err.message, type: "danger" });
    } else {
      showToast("កំហុស៖ " + err.message, "error");
    }
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.innerHTML = '<i class="fas fa-floppy-disk mr-1"></i> រក្សាទុក QR';
    }
  }
}

// ==========================================================================
// 📱 មុខងារ POP-UP UPLOAD រូប QR CODE ចែករំលែកហាង (TELEGRAM MINI APP & WEBSITE)
// ==========================================================================

async function openShareQrSettingsModal() {
  var existing = document.getElementById('shareQrSettingsModal');
  if (existing) existing.remove();

  var currentTgQr = "";
  var currentWebQr = "";

  try {
    const { data } = await supabaseClient
      .from('settings')
      .select('key, value')
      .in('key', ['Store_Share_QR_TG', 'Store_Share_QR_WEB']);

    if (data) {
      data.forEach(function(r) {
        if (r.key === 'Store_Share_QR_TG' && r.value) currentTgQr = r.value;
        if (r.key === 'Store_Share_QR_WEB' && r.value) currentWebQr = r.value;
      });
    }
  } catch(e) {}

  var defaultQrPlaceholder = "https://cdn-icons-png.flaticon.com/512/3100/3100566.png";

  var html = '<div id="shareQrSettingsModal" class="fixed inset-0 z-[7000] flex items-center justify-center p-3 sm:p-4 overflow-y-auto">' +
    '<div class="fixed inset-0 bg-slate-950/65 backdrop-blur-xs" onclick="closeShareQrSettingsModal()"></div>' +
    '<div class="bg-white rounded-3xl shadow-2xl z-10 w-full max-w-md p-4 sm:p-5 space-y-3.5 text-center relative border border-slate-100 animate-in zoom-in-95 duration-200 my-auto max-h-[92dvh] flex flex-col">' +
      
      // ក្បាលផ្ទាំង
      '<div class="flex justify-between items-center border-b pb-2.5">' +
        '<div class="text-left">' +
          '<h3 class="font-black text-slate-900 text-sm sm:text-base flex items-center gap-2">' +
            '<i class="fas fa-share-nodes text-sky-600"></i> កំណត់ QR Code ចែករំលែកហាង' +
          '</h3>' +
          '<p class="text-[10px] text-slate-500 font-bold mt-0.5">ផ្ទុក QR សម្រាប់ Telegram Mini App & Website KC Mart</p>' +
        '</div>' +
        '<button type="button" onclick="closeShareQrSettingsModal()" class="w-8 h-8 rounded-full bg-slate-100 text-slate-400 hover:text-slate-700 text-lg font-bold flex items-center justify-center">&times;</button>' +
      '</div>' +

      '<div class="flex-1 overflow-y-auto space-y-3 text-left pr-1 text-xs">' +
        // ១. QR Code សម្រាប់ Telegram Mini App
        '<div class="p-3 bg-sky-50/70 rounded-2xl border-2 border-dashed border-sky-300 space-y-2">' +
          '<div class="flex justify-between items-center">' +
            '<b class="text-sky-950 text-xs flex items-center gap-1.5"><i class="fab fa-telegram text-sky-500 text-sm"></i> ១. QR Code សម្រាប់ Telegram Mini App</b>' +
            '<span id="shareQrTgStatusBadge" class="text-[9.5px] font-black px-2 py-0.5 rounded-full ' + (currentTgQr ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-600') + '">' +
              (currentTgQr ? '✅ មានរូប' : '⚪ មិនទាន់មាន') +
            '</span>' +
          '</div>' +
          '<div class="flex items-center gap-3">' +
            '<div class="w-20 h-20 bg-white rounded-xl border border-sky-200 p-1 flex items-center justify-center shrink-0 shadow-sm overflow-hidden">' +
              '<img id="shareQrTgPreviewImg" src="' + (currentTgQr || defaultQrPlaceholder) + '" class="max-w-full max-h-full object-contain rounded" alt="TG QR">' +
            '</div>' +
            '<div class="flex-1 space-y-1.5">' +
              '<label class="py-2 px-3 bg-sky-600 hover:bg-sky-700 text-white rounded-xl font-bold text-xs shadow-xs cursor-pointer flex items-center justify-center gap-1.5 active:scale-95 transition">' +
                '<i class="fas fa-image"></i> 📷 រើសរូប QR Telegram' +
                '<input type="file" accept="image/*" onchange="previewShareQrUpload(this, \'TG\')" class="hidden">' +
              '</label>' +
              '<button type="button" onclick="removeShareQrSettings(\'TG\')" class="w-full py-1.5 bg-white hover:bg-red-50 text-slate-500 hover:text-red-600 rounded-xl font-bold text-[10px] border border-slate-200 active:scale-95 transition flex items-center justify-center gap-1">' +
                '<i class="fas fa-trash-can"></i> ដករូបចេញ' +
              '</button>' +
            '</div>' +
          '</div>' +
          '<input type="hidden" id="inpHiddenShareQrTgBase64" value="' + currentTgQr + '">' +
        '</div>' +

        // ២. QR Code សម្រាប់ Website KC Mart
        '<div class="p-3 bg-emerald-50/70 rounded-2xl border-2 border-dashed border-emerald-300 space-y-2">' +
          '<div class="flex justify-between items-center">' +
            '<b class="text-emerald-950 text-xs flex items-center gap-1.5"><i class="fas fa-globe text-emerald-600 text-sm"></i> ២. QR Code សម្រាប់ Website KC Mart</b>' +
            '<span id="shareQrWebStatusBadge" class="text-[9.5px] font-black px-2 py-0.5 rounded-full ' + (currentWebQr ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-600') + '">' +
              (currentWebQr ? '✅ មានរូប' : '⚪ មិនទាន់មាន') +
            '</span>' +
          '</div>' +
          '<div class="flex items-center gap-3">' +
            '<div class="w-20 h-20 bg-white rounded-xl border border-emerald-200 p-1 flex items-center justify-center shrink-0 shadow-sm overflow-hidden">' +
              '<img id="shareQrWebPreviewImg" src="' + (currentWebQr || defaultQrPlaceholder) + '" class="max-w-full max-h-full object-contain rounded" alt="Web QR">' +
            '</div>' +
            '<div class="flex-1 space-y-1.5">' +
              '<label class="py-2 px-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold text-xs shadow-xs cursor-pointer flex items-center justify-center gap-1.5 active:scale-95 transition">' +
                '<i class="fas fa-image"></i> 📷 រើសរូប QR Website' +
                '<input type="file" accept="image/*" onchange="previewShareQrUpload(this, \'WEB\')" class="hidden">' +
              '</label>' +
              '<button type="button" onclick="removeShareQrSettings(\'WEB\')" class="w-full py-1.5 bg-white hover:bg-red-50 text-slate-500 hover:text-red-600 rounded-xl font-bold text-[10px] border border-slate-200 active:scale-95 transition flex items-center justify-center gap-1">' +
                '<i class="fas fa-trash-can"></i> ដករូបចេញ' +
              '</button>' +
            '</div>' +
          '</div>' +
          '<input type="hidden" id="inpHiddenShareQrWebBase64" value="' + currentWebQr + '">' +
        '</div>' +
      '</div>' +

      // ប៊ូតុងសកម្មភាពខាងក្រោម
      '<div class="grid grid-cols-2 gap-2 pt-1 border-t">' +
        '<button type="button" onclick="closeShareQrSettingsModal()" class="py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-xs active:scale-95 transition">បោះបង់</button>' +
        '<button type="button" id="btnSaveShareQrAction" onclick="saveShareQrSettings()" class="py-2.5 bg-sky-600 hover:bg-sky-700 text-white font-black rounded-xl text-xs shadow-md active:scale-95 transition flex items-center justify-center gap-1">' +
          '<i class="fas fa-floppy-disk"></i> រក្សាទុក QR ទាំងពីរ' +
        '</button>' +
      '</div>' +
    '</div>' +
  '</div>';

  document.body.insertAdjacentHTML('beforeend', html);
}

function closeShareQrSettingsModal() {
  var modal = document.getElementById('shareQrSettingsModal');
  if (modal) modal.remove();
}

function previewShareQrUpload(input, type) {
  if (input.files && input.files[0]) {
    var file = input.files[0];
    var reader = new FileReader();
    reader.onload = function(e) {
      var img = new Image();
      img.onload = function() {
        var canvas = document.createElement('canvas');
        var maxDim = 600;
        var w = img.width, h = img.height;
        if (w > h) {
          if (w > maxDim) { h = Math.round((h * maxDim) / w); w = maxDim; }
        } else {
          if (h > maxDim) { w = Math.round((w * maxDim) / h); h = maxDim; }
        }
        canvas.width = w; canvas.height = h;
        var ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, w, h);
        var base64 = canvas.toDataURL('image/jpeg', 0.85);

        if (type === 'TG') {
          document.getElementById('shareQrTgPreviewImg').src = base64;
          document.getElementById('inpHiddenShareQrTgBase64').value = base64;
          var badge = document.getElementById('shareQrTgStatusBadge');
          if (badge) {
            badge.className = "text-[9.5px] font-black px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800";
            badge.innerText = "✅ បានរើសរូបថ្មី";
          }
        } else {
          document.getElementById('shareQrWebPreviewImg').src = base64;
          document.getElementById('inpHiddenShareQrWebBase64').value = base64;
          var badgeWeb = document.getElementById('shareQrWebStatusBadge');
          if (badgeWeb) {
            badgeWeb.className = "text-[9.5px] font-black px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800";
            badgeWeb.innerText = "✅ បានរើសរូបថ្មី";
          }
        }
      };
      img.src = e.target.result;
    };
    reader.readAsDataURL(file);
  }
}

function removeShareQrSettings(type) {
  var defaultPlaceholder = "https://cdn-icons-png.flaticon.com/512/3100/3100566.png";
  if (type === 'TG') {
    document.getElementById('inpHiddenShareQrTgBase64').value = '';
    document.getElementById('shareQrTgPreviewImg').src = defaultPlaceholder;
    var badge = document.getElementById('shareQrTgStatusBadge');
    if (badge) {
      badge.className = "text-[9.5px] font-black px-2 py-0.5 rounded-full bg-slate-200 text-slate-600";
      badge.innerText = "⚪ មិនទាន់មាន";
    }
  } else {
    document.getElementById('inpHiddenShareQrWebBase64').value = '';
    document.getElementById('shareQrWebPreviewImg').src = defaultPlaceholder;
    var badgeWeb = document.getElementById('shareQrWebStatusBadge');
    if (badgeWeb) {
      badgeWeb.className = "text-[9.5px] font-black px-2 py-0.5 rounded-full bg-slate-200 text-slate-600";
      badgeWeb.innerText = "⚪ មិនទាន់មាន";
    }
  }
}

async function saveShareQrSettings() {
  var base64Tg = document.getElementById('inpHiddenShareQrTgBase64') ? document.getElementById('inpHiddenShareQrTgBase64').value.trim() : '';
  var base64Web = document.getElementById('inpHiddenShareQrWebBase64') ? document.getElementById('inpHiddenShareQrWebBase64').value.trim() : '';

  var btn = document.getElementById('btnSaveShareQrAction');
  if (btn) {
    btn.disabled = true;
    btn.innerHTML = '<i class="fas fa-spinner fa-spin mr-1"></i> កំពុងរក្សាទុក...';
  }

  try {
    const { error } = await supabaseClient.from('settings').upsert([
      { key: 'Store_Share_QR_TG', value: base64Tg },
      { key: 'Store_Share_QR_WEB', value: base64Web }
    ]);

    if (error) throw error;

    closeShareQrSettingsModal();

    if (typeof kcAlert === 'function') {
      await kcAlert({
        title: "ជោគជ័យ! 🎉",
        message: "រូបភាព QR Code សម្រាប់ Telegram Mini App និង Website ត្រូវបានរក្សាទុកក្នុងប្រព័ន្ធរួចរាល់!",
        type: "success"
      });
    } else {
      showToast("បានរក្សាទុក QR Codes ចែករំលែកជោគជ័យ!", "success");
    }

  } catch(err) {
    if (typeof kcAlert === 'function') {
      await kcAlert({ title: "កំហុស", message: err.message, type: "danger" });
    } else {
      showToast("កំហុស៖ " + err.message, "error");
    }
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.innerHTML = '<i class="fas fa-floppy-disk mr-1"></i> រក្សាទុក QR ទាំងពីរ';
    }
  }
}
