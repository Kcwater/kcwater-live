/** ==========================================================================
 *  KC WATER POS SYSTEM - REPORTS & STATEMENTS ENGINE (pos-reports.js)
 *  (Monthly Report, Smart Customer Statement, PDF A4, Debtors & Stock Valuation)
 *  ========================================================================== */

var stmtDataCache = null;
var stmtCurrentFilter = 'ALL';
var allDebtorsCache = [];

// ==========================================
// 📊 ១. របាយការណ៍ប្រចាំខែ & កាតគ្រី (មានដើមទុនទឹកយួរ & ការលក់តាមអ្នកលក់)
// ==========================================
function renderMonthlyRepModule() {
  var area = document.getElementById('contentArea');
  if (!area) return;

 var today = (typeof getCambodiaToday === 'function') ? getCambodiaToday() : new Date().toISOString().split('T')[0];
  var firstDay = today.substring(0, 7) + '-01';
  
  // 🖥️ ប្រើ w-full max-w-[1600px] ដើម្បីឱ្យពេញអេក្រង់កុំព្យូទ័រស្មើស្អាត
  area.innerHTML = '<div class="w-full max-w-[1600px] mx-auto space-y-3.5 px-1 sm:px-2">' +
    // របារប្តូរផ្ទាំង ៣ (របាយការណ៍សរុប vs កាតគ្រីម៉ូយ vs ប្រវត្តិលក់តាមថ្ងៃ)
    '<div class="no-print flex flex-wrap bg-white p-1 rounded-2xl border shadow-xs gap-1.5 text-xs font-bold">' +
      '<button id="tabBtnCompany" onclick="switchRepTab(\'company\')" class="flex-1 py-2 sm:py-2.5 px-2 rounded-xl transition-all bg-green-700 text-white shadow-md flex items-center justify-center gap-1.5 whitespace-nowrap">' +
        '<i class="fas fa-chart-line"></i> របាយការណ៍អាជីវកម្មសរុប' +
      '</button>' +
      '<button id="tabBtnCustomer" onclick="switchRepTab(\'customer\')" class="flex-1 py-2 sm:py-2.5 px-2 rounded-xl transition-all bg-slate-100 text-slate-600 hover:bg-slate-200 flex items-center justify-center gap-1.5 whitespace-nowrap">' +
        '<i class="fas fa-user-tag"></i> កាតគ្រីអតិថិជន & Walk-in' +
      '</button>' +
      '<button id="tabBtnDailyLog" onclick="switchRepTab(\'daily_log\')" class="flex-1 py-2 sm:py-2.5 px-2 rounded-xl transition-all bg-slate-100 text-slate-600 hover:bg-slate-200 flex items-center justify-center gap-1.5 whitespace-nowrap">' +
        '<i class="fas fa-clock-rotate-left"></i> ប្រវត្តិលក់តាមថ្ងៃ (កែ/លុប)' +
      '</button>' +
    '</div>' +

    // 🏢 កាតរបាយការណ៍រោងចក្រសរុប
    '<div id="secCompanyRep" class="space-y-3.5">' +
      '<div class="card border-t-4 border-green-700 shadow-xl p-4 sm:p-5 mb-0 bg-white">' +
        '<h3 class="font-extrabold text-green-900 text-xs sm:text-base mb-2.5 flex items-center gap-1.5">' +
          '<i class="fas fa-building text-green-600"></i>របាយការណ៍សរុបទូទាំងសហគ្រាស KC WATER' +
        '</h3>' +
        '<div class="grid grid-cols-2 gap-2 sm:gap-3 mb-2.5">' +
          '<div><label class="text-[9.5px] font-bold text-gray-500 uppercase block mb-0.5">ចាប់ពីថ្ងៃ</label><input type="date" id="compStartDate" value="' + firstDay + '" class="font-bold border p-2 rounded-xl w-full text-xs outline-none focus:border-green-600"></div>' +
          '<div><label class="text-[9.5px] font-bold text-gray-500 uppercase block mb-0.5">ដល់ថ្ងៃ</label><input type="date" id="compEndDate" value="' + today + '" class="font-bold border p-2 rounded-xl w-full text-xs outline-none focus:border-green-600"></div>' +
        '</div>' +
        '<button onclick="fetchCompanySummaryFromSupabase()" class="btn-green shadow-lg flex items-center justify-center gap-1.5 py-2.5 text-xs sm:text-sm font-bold">' +
          '<i class="fas fa-filter"></i> គណនារបាយការណ៍អាជីវកម្ម' +
        '</button>' +
      '</div>' +

      '<div class="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3" id="compCardsArea">' +
        '<div class="dash-card border-l-4 border-blue-600 p-3.5 bg-white rounded-2xl">' +
          '<div class="text-gray-500 text-[10px] sm:text-xs font-bold uppercase truncate">ចំណូលលក់សរុប</div>' +
          '<div id="compSalesTotal" class="mt-1 text-base sm:text-lg font-black text-blue-900">0 ៛</div>' +
        '</div>' +
        '<div class="dash-card border-l-4 border-amber-500 p-3.5 bg-white rounded-2xl">' +
          '<div class="text-gray-500 text-[10px] sm:text-xs font-bold uppercase truncate">ដើមទុនទំនិញ/ទឹកយួរ</div>' +
          '<div id="compCogsTotal" class="mt-1 text-base sm:text-lg font-black text-amber-800">0 ៛</div>' +
        '</div>' +
        '<div class="dash-card border-l-4 border-green-600 p-3.5 bg-white rounded-2xl">' +
          '<div class="text-gray-500 text-[10px] sm:text-xs font-bold uppercase truncate">សាច់ប្រាក់ប្រមូលបាន</div>' +
          '<div id="compCashTotal" class="mt-1 text-base sm:text-lg font-black text-green-900">0 ៛</div>' +
        '</div>' +
        '<div class="dash-card border-l-4 border-red-500 p-3.5 bg-white rounded-2xl">' +
          '<div class="text-gray-500 text-[10px] sm:text-xs font-bold uppercase truncate">បំណុលជំពាក់ថ្មី</div>' +
          '<div id="compDebtTotal" class="mt-1 text-base sm:text-lg font-black text-red-700">0 ៛</div>' +
        '</div>' +
      '</div>' +

      '<div class="card border-t-4 border-blue-600 shadow-lg p-4 sm:p-5 mb-0 bg-white">' +
        '<h4 class="font-bold text-gray-800 text-xs sm:text-sm mb-2.5 flex items-center gap-1.5">' +
          '<i class="fas fa-boxes-stacked text-blue-600"></i>បរិមាណលក់, ដើមទុនទឹកយួរ/ទំនិញ & ចំណូល' +
        '</h4>' +
        '<div class="overflow-x-auto max-h-80 overflow-y-auto rounded-xl border border-gray-200">' +
          '<table class="w-full text-left text-xs border-collapse">' +
            '<thead class="sticky top-0 bg-gray-100 text-gray-700 font-bold border-b z-10 shadow-xs">' +
              '<tr>' +
                '<th class="p-2.5 sm:p-3">មុខទំនិញ</th>' +
                '<th class="p-2.5 sm:p-3 text-center w-24">ចំនួនលក់</th>' +
                '<th class="p-2.5 sm:p-3 text-right w-32">ដើមទុនសរុប (COGS)</th>' +
                '<th class="p-2.5 sm:p-3 text-right w-32">ចំណូលលក់សរុប</th>' +
                '<th class="p-2.5 sm:p-3 text-right w-32">ប្រាក់ចំណេញ</th>' +
              '</tr>' +
            '</thead>' +
            '<tbody id="compQtyTableBody"></tbody>' +
          '</table>' +
        '</div>' +
      '</div>' +

      '<div class="card border-t-4 border-emerald-600 shadow-lg p-4 sm:p-5 mb-0 bg-white">' +
        '<h4 class="font-bold text-gray-800 text-xs sm:text-sm mb-2.5 flex items-center gap-1.5">' +
          '<i class="fas fa-user-check text-emerald-600"></i>ការលក់សរុបតាមអ្នកលក់នៅកន្លែង / បុគ្គលិក (Sales by Cashier / Seller)' +
        '</h4>' +
        '<div class="overflow-x-auto max-h-64 overflow-y-auto rounded-xl border border-gray-200">' +
          '<table class="w-full text-left text-xs border-collapse">' +
            '<thead class="sticky top-0 bg-gray-100 text-gray-700 font-bold border-b z-10 shadow-xs">' +
              '<tr>' +
                '<th class="p-2.5 sm:p-3">ឈ្មោះអ្នកលក់ / អ្នកកត់ត្រា</th>' +
                '<th class="p-2.5 sm:p-3 text-center w-28">ចំនួនលើក</th>' +
                '<th class="p-2.5 sm:p-3 text-right w-32">លុយសុទ្ធ (Cash)</th>' +
                '<th class="p-2.5 sm:p-3 text-right w-32">ស្កេន (ABA)</th>' +
                '<th class="p-2.5 sm:p-3 text-right w-36">លក់បានសរុប</th>' +
              '</tr>' +
            '</thead>' +
            '<tbody id="compSellerTableBody"></tbody>' +
          '</table>' +
        '</div>' +
      '</div>' +
    '</div>' +

    // 👤 កាតកាតគ្រីអតិថិជន & Walk-in
    '<div id="secCustomerRep" class="space-y-3.5 hidden">' +
      '<div class="no-print card border-t-4 border-green-700 shadow-xl p-4 sm:p-5 mb-0 bg-white">' +
        '<h3 class="font-extrabold text-green-900 text-xs sm:text-base mb-2.5 flex items-center gap-1.5">' +
          '<i class="fas fa-file-invoice text-green-600"></i>ស្វែងរកកាតគ្រីអតិថិជន & ការលក់នៅកន្លែង (Walk-in)' +
        '</h3>' +
        '<div class="space-y-2.5">' +
          '<div>' +
            '<label class="text-[9.5px] font-bold text-gray-600 uppercase block mb-0.5">ជ្រើសរើសឈ្មោះអតិថិជន ឬ លក់នៅកន្លែង</label>' +
            '<select id="custSelectDropdown" onchange="document.getElementById(\'custSearchInp\').value=this.value" class="font-bold text-blue-900 text-xs sm:text-sm border-2 border-blue-200 rounded-xl p-2 w-full bg-white outline-none focus:border-blue-500"></select>' +
          '</div>' +
          '<input type="text" id="custSearchInp" oninput="filterStatementCustomerDropdown(this.value)" onkeydown="if(event.key===\'Enter\'){event.preventDefault();fetchFullStatementFromSupabase();}" placeholder="🔍 ឬវាយឈ្មោះម៉ូយ ឬវាយ Walk-in..." class="font-bold border p-2 rounded-xl w-full text-xs outline-none focus:border-green-600">' +
          '<div class="grid grid-cols-2 gap-2">' +
            '<div><label class="text-[9.5px] font-bold text-gray-500 uppercase block mb-0.5">ចាប់ពីថ្ងៃ</label><input type="date" id="custStartDate" value="' + firstDay + '" class="font-bold border p-2 rounded-xl w-full text-xs outline-none"></div>' +
            '<div><label class="text-[9.5px] font-bold text-gray-500 uppercase block mb-0.5">ដល់ថ្ងៃ</label><input type="date" id="custEndDate" value="' + today + '" class="font-bold border p-2 rounded-xl w-full text-xs outline-none"></div>' +
          '</div>' +
          '<button onclick="fetchFullStatementFromSupabase()" class="btn-green shadow-lg flex items-center justify-center gap-1.5 py-2.5 text-xs sm:text-sm font-bold">' +
            '<i class="fas fa-file-invoice"></i> បង្ហាញកាតគ្រី / វិក្កយបត្រលក់' +
          '</button>' +
        '</div>' +
      '</div>' +
      '<div id="statementReportContainer"></div>' +
    '</div>' +

    // 📋 កាតទី ៣៖ ប្រវត្តិលក់តាមថ្ងៃ (ស្វែងរក & កែ/លុប ថ្ងៃនេះ / ម្សិលមិញ / ថ្ងៃមុនៗ)
    '<div id="secDailyLogRep" class="space-y-3.5 hidden">' +
      '<div class="card border-t-4 border-blue-700 shadow-xl p-4 sm:p-5 mb-0 bg-white space-y-3">' +
        '<div class="flex flex-wrap justify-between items-center gap-2">' +
          '<div>' +
            '<h3 class="font-extrabold text-blue-950 text-xs sm:text-base flex items-center gap-1.5">' +
              '<i class="fas fa-clock-rotate-left text-blue-600"></i>ប្រវត្តិលក់ និងដកទំនិញតាមថ្ងៃ (ស្វែងរក & កែ/លុប)' +
            '</h3>' +
            '<p class="text-[10.5px] text-gray-500 font-bold mt-0.5">រើសថ្ងៃម្សិលមិញ ឬថ្ងៃណាមួយដើម្បីពិនិត្យ កែប្រែ ឬបោះបង់ការលក់ខុស</p>' +
          '</div>' +
          '<span id="repDailyCountBadge" class="bg-blue-100 text-blue-800 text-[10px] sm:text-xs px-2.5 py-0.5 rounded-full font-black">0 លើក</span>' +
        '</div>' +

        '<div class="grid grid-cols-1 sm:grid-cols-12 gap-2">' +
          '<div class="sm:col-span-5 flex items-center gap-1.5">' +
            '<input type="date" id="repDailyDate" value="' + today + '" onchange="loadRepDailyLogFromSupabase()" class="flex-1 font-bold border-2 border-blue-200 focus:border-blue-600 p-2 rounded-xl text-xs bg-blue-50/30 outline-none">' +
            '<button type="button" onclick="setRepDailyDateQuick(\'YESTERDAY\')" class="px-2.5 py-2 bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300 rounded-xl text-xs font-bold active:scale-95 transition whitespace-nowrap">ម្សិលមិញ</button>' +
            '<button type="button" onclick="setRepDailyDateQuick(\'TODAY\')" class="px-2.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 rounded-xl text-xs font-bold active:scale-95 transition whitespace-nowrap">ថ្ងៃនេះ</button>' +
          '</div>' +
          '<div class="sm:col-span-3">' +
            '<select id="repDailyTypeFilter" onchange="renderRepDailyLogTable()" class="w-full font-bold border p-2 rounded-xl text-xs bg-white outline-none focus:border-blue-600">' +
              '<option value="ALL">ទាំងអស់ (All)</option>' +
              '<option value="WALKIN">🛒 លក់នៅកន្លែង (Walk-in)</option>' +
              '<option value="CUSTOMERS">🚚 ម៉ូយប្រចាំ (Customers)</option>' +
              '<option value="PAID">✅ តែបង់រួច (Paid)</option>' +
              '<option value="UNPAID">⚠️ តែជំពាក់ (Unpaid)</option>' +
            '</select>' +
          '</div>' +
          '<div class="sm:col-span-4 relative">' +
            '<input type="text" id="repDailySearchInp" oninput="renderRepDailyLogTable()" placeholder="🔍 ស្វែងរកឈ្មោះ ទំនិញ ឬអ្នកលក់..." class="w-full border p-2 pl-8 rounded-xl font-bold text-xs outline-none focus:border-blue-600 bg-slate-50 focus:bg-white">' +
            '<i class="fas fa-search absolute left-2.5 top-2.5 text-gray-400 text-xs pointer-events-none"></i>' +
          '</div>' +
        '</div>' +

        '<div id="repDailySummaryBar" class="grid grid-cols-3 gap-2 text-center text-xs bg-slate-50 p-2.5 rounded-2xl border border-slate-200">' +
          '<div><span class="text-[10px] text-slate-500 font-bold block">សរុបលក់ថ្ងៃនេះ</span><b id="repDailySumTotal" class="text-blue-900 font-black">0 ៛</b></div>' +
          '<div><span class="text-[10px] text-emerald-700 font-bold block">បង់រួច (Cash/ABA)</span><b id="repDailySumPaid" class="text-emerald-700 font-black">0 ៛</b></div>' +
          '<div><span class="text-[10px] text-orange-700 font-bold block">ជំពាក់ (Unpaid)</span><b id="repDailySumUnpaid" class="text-orange-700 font-black">0 ៛</b></div>' +
        '</div>' +

        '<div class="overflow-x-auto max-h-[450px] overflow-y-auto rounded-xl border border-gray-200 shadow-inner">' +
          '<table class="w-full text-left text-xs border-collapse">' +
            '<thead class="sticky top-0 bg-gray-100 text-gray-700 font-bold border-b z-10 shadow-xs">' +
              '<tr>' +
                '<th class="p-2 text-center w-14">ម៉ោង</th>' +
                '<th class="p-2">អតិថិជន / អ្នកលក់</th>' +
                '<th class="p-2">មុខទំនិញ</th>' +
                '<th class="p-2 text-center">ចំនួន</th>' +
                '<th class="p-2 text-right">សរុប</th>' +
                '<th class="p-2 text-center">ស្ថានភាព</th>' +
                '<th class="p-2 text-center w-20">កែ/លុប</th>' +
              '</tr>' +
            '</thead>' +
            '<tbody id="repDailyLogTbody"><tr><td colspan="7" class="p-4 text-center text-gray-400 italic">កំពុងទាញទិន្នន័យ...</td></tr></tbody>' +
          '</table>' +
        '</div>' +
      '</div>' +
    '</div>' +
  '</div>';

  populateCustSelectDropdown();
  fetchCompanySummaryFromSupabase();
}

function switchRepTab(tab) {
  var secComp = document.getElementById('secCompanyRep');
  var secCust = document.getElementById('secCustomerRep');
  var secDaily = document.getElementById('secDailyLogRep');
  var btnComp = document.getElementById('tabBtnCompany');
  var btnCust = document.getElementById('tabBtnCustomer');
  var btnDaily = document.getElementById('tabBtnDailyLog');

  var inactiveCls = 'flex-1 py-2 sm:py-2.5 px-2 rounded-xl font-bold text-xs transition-all bg-slate-100 text-slate-600 hover:bg-slate-200 flex items-center justify-center gap-1.5 whitespace-nowrap';
  var activeGreenCls = 'flex-1 py-2 sm:py-2.5 px-2 rounded-xl font-bold text-xs transition-all bg-green-700 text-white shadow-md flex items-center justify-center gap-1.5 whitespace-nowrap';
  var activeBlueCls = 'flex-1 py-2 sm:py-2.5 px-2 rounded-xl font-bold text-xs transition-all bg-blue-700 text-white shadow-md flex items-center justify-center gap-1.5 whitespace-nowrap';

  if (secComp) secComp.classList.add('hidden');
  if (secCust) secCust.classList.add('hidden');
  if (secDaily) secDaily.classList.add('hidden');
  if (btnComp) btnComp.className = inactiveCls;
  if (btnCust) btnCust.className = inactiveCls;
  if (btnDaily) btnDaily.className = inactiveCls;

  if (tab === 'company') {
    if (secComp) secComp.classList.remove('hidden');
    if (btnComp) btnComp.className = activeGreenCls;
  } else if (tab === 'customer') {
    if (secCust) secCust.classList.remove('hidden');
    if (btnCust) btnCust.className = activeGreenCls;
  } else if (tab === 'daily_log') {
    if (secDaily) secDaily.classList.remove('hidden');
    if (btnDaily) btnDaily.className = activeBlueCls;
    loadRepDailyLogFromSupabase();
  }
}

var repDailyLogCache = [];

function setRepDailyDateQuick(mode) {
  var inp = document.getElementById('repDailyDate');
  if (!inp) return;
  var todayStr = (typeof getCambodiaToday === 'function') ? getCambodiaToday() : new Date().toISOString().split('T')[0];
  if (mode === 'YESTERDAY') {
    var d = new Date(todayStr + 'T12:00:00+07:00');
    d.setDate(d.getDate() - 1);
    inp.value = (typeof toCambodiaDateStr === 'function')
      ? toCambodiaDateStr(d)
      : d.toLocaleDateString('en-CA', { timeZone: 'Asia/Phnom_Penh' });
  } else {
    inp.value = todayStr;
  }
  loadRepDailyLogFromSupabase();
}

async function loadRepDailyLogFromSupabase() {
  var tbody = document.getElementById('repDailyLogTbody');
  var dateInp = document.getElementById('repDailyDate');
  if (!tbody || !dateInp) return;

  var selectedDate = dateInp.value || ((typeof getCambodiaToday === 'function') ? getCambodiaToday() : new Date().toISOString().split('T')[0]);
  tbody.innerHTML = '<tr><td colspan="7" class="p-4 text-center text-gray-400 italic"><i class="fas fa-spinner fa-spin mr-1 text-blue-600"></i> កំពុងទាញទិន្នន័យថ្ងៃ ' + selectedDate + '...</td></tr>';

  try {
    var startIso = selectedDate + 'T00:00:00+07:00';
    var endIso = selectedDate + 'T23:59:59.999+07:00';

    const { data, error } = await supabaseClient
      .from('transactions')
      .select('*')
      .gte('created_at', startIso)
      .lte('created_at', endIso)
      .order('created_at', { ascending: false });

    if (error) throw error;
    repDailyLogCache = data || [];
    renderRepDailyLogTable();
  } catch(err) {
    tbody.innerHTML = '<tr><td colspan="7" class="p-4 text-center text-red-500 font-bold">កំហុស៖ ' + err.message + '</td></tr>';
  }
}

function renderRepDailyLogTable() {
  var tbody = document.getElementById('repDailyLogTbody');
  var badge = document.getElementById('repDailyCountBadge');
  var typeSel = document.getElementById('repDailyTypeFilter');
  var searchInp = document.getElementById('repDailySearchInp');
  if (!tbody) return;

  var fType = typeSel ? typeSel.value : 'ALL';
  var q = searchInp ? searchInp.value.toLowerCase().trim() : '';

  var filtered = (repDailyLogCache || []).filter(function(r) {
    if (fType === 'WALKIN' && r.customer_name !== 'Walk-in') return false;
    if (fType === 'CUSTOMERS' && r.customer_name === 'Walk-in') return false;
    if (fType === 'PAID' && r.status !== 'Paid') return false;
    if (fType === 'UNPAID' && r.status !== 'Unpaid') return false;

    if (q) {
      var matchCust = String(r.customer_name || '').toLowerCase().indexOf(q) !== -1;
      var matchProd = String(r.product_name || '').toLowerCase().indexOf(q) !== -1;
      var matchRec = String(r.recorded_by || '').toLowerCase().indexOf(q) !== -1;
      if (!matchCust && !matchProd && !matchRec) return false;
    }
    return true;
  });

  if (badge) badge.innerText = filtered.length + ' លើក';

  var sumTotal = 0, sumPaid = 0, sumUnpaid = 0;
  filtered.forEach(function(r) {
    var tot = parseFloat(r.total || 0);
    sumTotal += tot;
    if (r.status === 'Paid') sumPaid += parseFloat(r.paid_khr || tot);
    else sumUnpaid += tot;
  });

  if (document.getElementById('repDailySumTotal')) document.getElementById('repDailySumTotal').innerText = '៛ ' + sumTotal.toLocaleString();
  if (document.getElementById('repDailySumPaid')) document.getElementById('repDailySumPaid').innerText = '៛ ' + sumPaid.toLocaleString();
  if (document.getElementById('repDailySumUnpaid')) document.getElementById('repDailySumUnpaid').innerText = '៛ ' + sumUnpaid.toLocaleString();

  if (!window.__dashRecentRowsMap) window.__dashRecentRowsMap = {};

  if (filtered.length === 0) {
    tbody.innerHTML = '<tr><td colspan="7" class="p-6 text-center text-gray-400 italic">គ្មានទិន្នន័យត្រូវតាមការស្វែងរកឡើយ</td></tr>';
    return;
  }

  var isAdmin = (currentUser && currentUser.role === 'Admin');
  var html = '';

  filtered.forEach(function(r) {
    window.__dashRecentRowsMap[r.id] = r;
    var timeStr = new Date(r.created_at).toLocaleTimeString('km-KH', {
      timeZone: 'Asia/Phnom_Penh',
      hour: '2-digit',
      minute: '2-digit'
    });

    var safeCust = (typeof escapeHtml === 'function') ? escapeHtml(r.customer_name || '') : (r.customer_name || '');
    var safeProd = (typeof escapeHtml === 'function') ? escapeHtml(r.product_name || '') : (r.product_name || '');
    var safeRec = (typeof escapeHtml === 'function') ? escapeHtml(r.recorded_by || '') : (r.recorded_by || '');
    var recNote = safeRec ? '<br><span class="text-[9px] text-slate-400 font-normal">កត់ដោយ៖ ' + safeRec + '</span>' : '';

    var isSettledDebt = (r.status === 'Paid' && r.payment_method === 'Debt');
    var actionHtml = isAdmin ? (
      isSettledDebt
        ? '<span class="text-[9px] text-slate-400 italic" title="បានទូទាត់ក្នុង Settlement រួច">ទូទាត់រួច</span>'
        : '<div class="flex items-center justify-center gap-1">' +
            '<button type="button" onclick="openEditDashboardTxModal(' + Number(r.id) + ')" class="p-1.5 bg-blue-50 hover:bg-blue-100 text-blue-600 border border-blue-200 rounded-lg text-xs active:scale-90 transition" title="កែប្រែការលក់នេះ"><i class="fas fa-pen-to-square"></i></button>' +
            '<button type="button" onclick="voidTransaction(' + Number(r.id) + ')" class="p-1.5 bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 rounded-lg text-xs active:scale-90 transition" title="បោះបង់ការលក់នេះ"><i class="fas fa-trash-can"></i></button>' +
          '</div>'
    ) : '-';

    var payBadgeNote = (r.status === 'Paid' && r.payment_method === 'ABA') ? ' (ABA)' : '';

    html += '<tr class="border-b hover:bg-gray-50">' +
      '<td class="p-2 text-center text-gray-500 whitespace-nowrap text-[10px]">' + timeStr + '</td>' +
      '<td class="p-2 font-bold text-gray-800">' + safeCust + recNote + '</td>' +
      '<td class="p-2">' + safeProd + '</td>' +
      '<td class="p-2 text-center font-bold text-blue-700">' + r.qty + '</td>' +
      '<td class="p-2 text-right font-black text-green-700 whitespace-nowrap">៛ ' + Number(r.total).toLocaleString() + '</td>' +
      '<td class="p-2 text-center whitespace-nowrap">' +
        '<span class="px-2.5 py-0.5 rounded-full text-[9.5px] font-bold ' + (r.status === 'Paid' ? 'bg-green-100 text-green-800' : 'bg-orange-100 text-orange-800 border border-orange-200') + '">' + (r.status === 'Paid' ? ('បង់រួច' + payBadgeNote) : 'ជំពាក់') + '</span>' +
      '</td>' +
      '<td class="p-2 text-center whitespace-nowrap">' + actionHtml + '</td>' +
    '</tr>';
  });

  tbody.innerHTML = html;
}

// 👥 បង្ហាញបញ្ជីឈ្មោះម៉ូយ & បើកជម្រើសលក់នៅកន្លែង (Walk-in)
function populateCustSelectDropdown(filterKeyword) {
  var sel = document.getElementById('custSelectDropdown');
  if (!sel) return;

  var q = String(filterKeyword || '').toLowerCase().trim();
  var prevVal = sel.value;

  var html = '<option value="">-- រើសឈ្មោះម៉ូយ --</option>';
  if (!q || 'walk-in'.indexOf(q) !== -1 || 'walk in'.indexOf(q) !== -1 || 'លក់នៅកន្លែង'.indexOf(q) !== -1) {
    html += '<option value="Walk-in">🛒 -- លក់នៅកន្លែងទាំងអស់ (Walk-in) --</option>';
  }

  var matchedValues = [];
  (allCustomers || []).forEach(function(c) {
    var cName = String(c.full_name || '').trim();
    if (!cName || c.role === 'Admin' || c.role === 'Seller' || c.role === 'Cashier' || c.type === 'CompanyDriver' || cName === 'Walk-in') return;
    if (q && cName.toLowerCase().indexOf(q) === -1) return;

    var safeVal = cName.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    var typeTag = (c.type === 'Monthly') ? ' (ប្រចាំខែ)' : ((c.role === 'Driver' || c.type === 'Driver') && c.linked_boss ? (' (កូនចៅ: ' + c.linked_boss + ')') : '');
    html += '<option value="' + safeVal + '">' + safeVal + typeTag + '</option>';
    matchedValues.push(cName);
  });

  sel.innerHTML = html;

  if (q && matchedValues.length === 1) {
    sel.value = matchedValues[0];
  } else if (prevVal) {
    sel.value = prevVal;
  }
}

function filterStatementCustomerDropdown(keyword) {
  populateCustSelectDropdown(keyword);
}

// ==========================================
// 🏢 គណនារបាយការណ៍អាជីវកម្មសរុប (គណនាដើមទុនទំនិញ COGS & ចំណូលតាមអ្នកលក់)
// ==========================================
async function fetchCompanySummaryFromSupabase() {
  var sd = document.getElementById('compStartDate').value;
  var ed = document.getElementById('compEndDate').value;
  if (!sd || !ed) return;

  try {
    var startIso = sd + 'T00:00:00+07:00';
    var endIso = ed + 'T23:59:59.999+07:00';

    if (!allProducts || allProducts.length === 0) {
      const { data: pList } = await supabaseClient.from('products').select('*');
      if (pList) allProducts = pList;
    }

    var rateUSD = (typeof exchangeRateUSD !== 'undefined') ? exchangeRateUSD : 4100;
    var rateTHB = (typeof exchangeRateTHB !== 'undefined') ? exchangeRateTHB : 115;

    // ១. ទាញប្រតិបត្តិការលក់ (Transactions) ក្នុងចន្លោះម៉ោងកម្ពុជា
    const { data: trans } = await supabaseClient
      .from('transactions')
      .select('*')
      .gte('created_at', startIso)
      .lte('created_at', endIso);

    // ២. ទាញសាច់ប្រាក់សងបំណុល (Settlements) ក្នុងចន្លោះម៉ោងកម្ពុជា
    const { data: settles } = await supabaseClient
      .from('settlements')
      .select('*')
      .gte('settled_at', startIso)
      .lte('settled_at', endIso);

    var salesTotal = 0, cashTotal = 0, debtTotal = 0, totalCogs = 0;
    var prodSummaryMap = {};
    var sellerSummaryMap = {};

    if (trans) {
      trans.forEach(function(t) {
        var tot = parseFloat(t.total || 0);
        var paid = parseFloat(t.paid_khr || 0);
        var qty = parseFloat(t.qty || 0);
        var pName = (t.product_name || '').trim();

        salesTotal += tot;
        cashTotal += paid;
        if (t.status === 'Unpaid') debtTotal += tot;

        // 📦 គណនាថ្លៃដើមទំនិញ (COGS) ពិសេសទឹកយួរ & គ្រឿងទេស
        var cleanCostName = pName
          .replace(/🎁\s*\[Free\]/gi, '')
          .replace(/\[Free\]/gi, '')
          .replace(/\[កាដូថែម Free\]/gi, '')
          .replace(/🛢️/gi, '')
          .trim()
          .toLowerCase();
        var pObj = allProducts.find(function(p) {
          return String(p.name || '').trim().toLowerCase() === cleanCostName;
        });
        var itemCostKhr = 0;
        if (pObj && pObj.type === 'ទិញគេ' && parseFloat(pObj.cost || 0) > 0) {
          itemCostKhr = parseFloat(pObj.cost);
          if (pObj.currency === 'USD') itemCostKhr = itemCostKhr * rateUSD;
          else if (pObj.currency === 'THB') itemCostKhr = itemCostKhr * rateTHB;
        }

        var lineCogs = itemCostKhr * qty;
        totalCogs += lineCogs;

        // សង្ខេបតាមមុខទំនិញ
        if (pName) {
          if (!prodSummaryMap[pName]) {
            prodSummaryMap[pName] = { 
              qty: 0, 
              cogs: 0, 
              sales: 0, 
              isProduced: (pObj && pObj.type === 'ផលិតឯង') 
            };
          }
          prodSummaryMap[pName].qty += qty;
          prodSummaryMap[pName].cogs += lineCogs;
          prodSummaryMap[pName].sales += tot;
        }

        // 🛒 សង្ខេបតាមអ្នកលក់នៅកន្លែង / បុគ្គលិកកត់ត្រា (Sales by Seller / Staff)
        var rawSeller = (t.recorded_by || 'Admin').trim();
        var sellerKey = rawSeller.replace(/\s*\(.*?\)/g, '').trim() || 'Admin';

        if (!sellerSummaryMap[sellerKey]) {
          sellerSummaryMap[sellerKey] = { count: 0, total: 0, cash: 0, aba: 0 };
        }
        sellerSummaryMap[sellerKey].count += 1;
        sellerSummaryMap[sellerKey].total += tot;

        if (t.payment_method === 'ABA') {
          sellerSummaryMap[sellerKey].aba += paid;
        } else if (t.payment_method === 'Cash') {
          sellerSummaryMap[sellerKey].cash += paid;
        }
      });
    }

    if (settles) {
      settles.forEach(function(s) {
        cashTotal += parseFloat(s.paid_khr || 0);
      });
    }

    if (document.getElementById('compSalesTotal')) document.getElementById('compSalesTotal').innerText = '៛ ' + salesTotal.toLocaleString();
    if (document.getElementById('compCogsTotal')) document.getElementById('compCogsTotal').innerText = '៛ ' + Math.round(totalCogs).toLocaleString();
    if (document.getElementById('compCashTotal')) document.getElementById('compCashTotal').innerText = '៛ ' + cashTotal.toLocaleString();
    if (document.getElementById('compDebtTotal')) document.getElementById('compDebtTotal').innerText = '៛ ' + debtTotal.toLocaleString();

    // 📋 បង្ហាញតារាងបរិមាណ & ដើមទុនទំនិញ
    var tbodyProd = document.getElementById('compQtyTableBody');
    if (tbodyProd) {
      var pHtml = '';
      var sumTableCogs = 0, sumTableSales = 0;
      for (var p in prodSummaryMap) {
        var info = prodSummaryMap[p];
        var lineCogsNum = Math.round(info.cogs || 0);
        var lineSalesNum = Math.round(info.sales || 0);
        var lineProfitNum = lineSalesNum - lineCogsNum;
        sumTableCogs += lineCogsNum;
        sumTableSales += lineSalesNum;

        var cogsText = info.isProduced ? 
          '<span class="text-slate-400 font-bold text-[10px]">ផលិតឯង</span>' : 
          ('៛ ' + lineCogsNum.toLocaleString());

        var profitCls = (lineProfitNum > 0) ? 'text-emerald-700' : (lineProfitNum < 0 ? 'text-red-600' : 'text-slate-500');
        var profitSign = (lineProfitNum > 0) ? '+៛ ' : (lineProfitNum < 0 ? '-៛ ' : '៛ ');
        var profitText = profitSign + Math.abs(lineProfitNum).toLocaleString();

        pHtml += '<tr class="border-b hover:bg-gray-50">' +
          '<td class="p-2.5 font-bold text-gray-800">' + p + '</td>' +
          '<td class="p-2.5 text-center font-black text-blue-700">' + info.qty.toLocaleString() + '</td>' +
          '<td class="p-2.5 text-right font-black text-amber-800">' + cogsText + '</td>' +
          '<td class="p-2.5 text-right font-black text-green-700">៛ ' + Number(info.sales).toLocaleString() + '</td>' +
          '<td class="p-2.5 text-right font-black ' + profitCls + '">' + profitText + '</td>' +
        '</tr>';
      }
      if (pHtml) {
        var totalTableProfit = sumTableSales - sumTableCogs;
        var totProfitCls = (totalTableProfit >= 0) ? 'text-emerald-800' : 'text-red-700';
        var totProfitSign = (totalTableProfit > 0) ? '+៛ ' : (totalTableProfit < 0 ? '-៛ ' : '៛ ');
        pHtml += '<tr class="bg-emerald-50 font-black border-t-2 border-emerald-300">' +
          '<td class="p-2.5 text-emerald-950" colspan="2">សរុបរួមមុខទំនិញទាំងអស់</td>' +
          '<td class="p-2.5 text-right text-amber-900">៛ ' + sumTableCogs.toLocaleString() + '</td>' +
          '<td class="p-2.5 text-right text-green-900">៛ ' + sumTableSales.toLocaleString() + '</td>' +
          '<td class="p-2.5 text-right ' + totProfitCls + '">' + totProfitSign + Math.abs(totalTableProfit).toLocaleString() + '</td>' +
        '</tr>';
      }
      tbodyProd.innerHTML = pHtml || '<tr><td colspan="5" class="p-4 text-center text-gray-400 italic">គ្មានការលក់ក្នុងចន្លោះថ្ងៃនេះ</td></tr>';
    }

    // 🛒 បង្ហាញតារាងការលក់តាមអ្នកលក់នៅកន្លែង / បុគ្គលិក
    var tbodySeller = document.getElementById('compSellerTableBody');
    if (tbodySeller) {
      var sHtml = '';
      for (var s in sellerSummaryMap) {
        var sInfo = sellerSummaryMap[s];
        sHtml += '<tr class="border-b hover:bg-gray-50">' +
          '<td class="p-2.5 font-bold text-gray-800"><i class="fas fa-user-circle text-emerald-600 mr-1.5"></i>' + s + '</td>' +
          '<td class="p-2.5 text-center font-bold text-slate-700">' + sInfo.count + ' លើក</td>' +
          '<td class="p-2.5 text-right font-bold text-emerald-800">៛ ' + Number(sInfo.cash).toLocaleString() + '</td>' +
          '<td class="p-2.5 text-right font-bold text-blue-800">៛ ' + Number(sInfo.aba).toLocaleString() + '</td>' +
          '<td class="p-2.5 text-right font-black text-green-700">៛ ' + Number(sInfo.total).toLocaleString() + '</td>' +
        '</tr>';
      }
      tbodySeller.innerHTML = sHtml || '<tr><td colspan="5" class="p-4 text-center text-gray-400 italic">គ្មានទិន្នន័យអ្នកលក់</td></tr>';
    }

  } catch(e) {
    console.error("Company summary error:", e);
  }
}

function selectMatchedStmtCustomer(custName) {
  var nameInp = document.getElementById('custSearchInp');
  var selEl = document.getElementById('custSelectDropdown');
  if (nameInp) nameInp.value = custName;
  if (selEl) selEl.value = custName;
  fetchFullStatementFromSupabase();
}

// 👤 មុខងារទាញកាតគ្រីអតិថិជន (គណនាតាមស្តង់ដារគណនេយ្យ ១០០% គ្មានការបូកស្ទួន & ស្គាល់ឈ្មោះឆ្លាតវៃ)
async function fetchFullStatementFromSupabase() {
  var nameInp = document.getElementById('custSearchInp');
  var selEl = document.getElementById('custSelectDropdown');
  var rawQuery = (nameInp && nameInp.value.trim()) ? nameInp.value.trim() : (selEl ? selEl.value.trim() : '');
  var sd = document.getElementById('custStartDate') ? document.getElementById('custStartDate').value : '';
  var ed = document.getElementById('custEndDate') ? document.getElementById('custEndDate').value : '';
  var container = document.getElementById('statementReportContainer');

  if (!rawQuery || !sd || !ed) {
    if (typeof kcAlert === 'function') {
      await kcAlert({
        title: "ខ្វះព័ត៌មាន",
        message: "សូមជ្រើសរើសឈ្មោះអតិថិជន ឬ Walk-in និងកំណត់ចន្លោះកាលបរិច្ឆេទឱ្យបានត្រឹមត្រូវ!",
        type: "warning"
      });
    } else {
      showToast("សូមរើសឈ្មោះ និងកាលបរិច្ឆេទ!", "error");
    }
    return;
  }

  if (sd > ed) {
    if (typeof kcAlert === 'function') {
      await kcAlert({
        title: "កាលបរិច្ឆេទមិនត្រឹមត្រូវ",
        message: "ថ្ងៃចាប់ផ្តើម មិនអាចធំជាង ថ្ងៃបញ្ចប់ បានឡើយ!",
        type: "warning"
      });
    } else {
      showToast("ថ្ងៃចាប់ផ្តើម មិនអាចធំជាង ថ្ងៃបញ្ចប់ ទេ!", "error");
    }
    return;
  }

  container.innerHTML = '<div class="text-center py-8 text-gray-400 italic text-xs"><i class="fas fa-spinner fa-spin text-green-600 text-base"></i> កំពុងទាញទិន្នន័យកាតគ្រី...</div>';

  try {
    // 🔎 ស្វែងរកឈ្មោះពិតប្រាកដ (ស្គាល់ទាំង Walk-in, អក្សរតូច/ធំ, និងឈ្មោះខ្លីៗ)
    var name = rawQuery;
    var normalized = rawQuery.toLowerCase().replace(/[\s\-_]/g, '');
    if (normalized === 'walkin' || rawQuery.indexOf('លក់នៅកន្លែង') !== -1) {
      name = 'Walk-in';
    } else {
      var exactCust = (allCustomers || []).find(function(c) {
        return String(c.full_name || '').trim().toLowerCase() === rawQuery.toLowerCase();
      });
      if (exactCust) {
        name = String(exactCust.full_name).trim();
      } else {
        var partialCusts = (allCustomers || []).filter(function(c) {
          var cn = String(c.full_name || '').trim();
          return cn && c.role !== 'Admin' && c.role !== 'Seller' && c.role !== 'Cashier' && c.type !== 'CompanyDriver' && cn.toLowerCase().indexOf(rawQuery.toLowerCase()) !== -1;
        });
        if (partialCusts.length === 1) {
          name = String(partialCusts[0].full_name).trim();
        } else {
          // ឆែកក្នុងតារាង transactions ផ្ទាល់ (ក្រែងជាអតិថិជន Online ឬវាយឈ្មោះខ្លី)
          const { data: matchRows } = await supabaseClient
            .from('transactions')
            .select('customer_name')
            .ilike('customer_name', '%' + rawQuery + '%')
            .limit(60);

          var uniqMap = {};
          (matchRows || []).forEach(function(r) {
            var cn = String(r.customer_name || '').trim();
            if (cn && !uniqMap[cn.toLowerCase()]) uniqMap[cn.toLowerCase()] = cn;
          });
          var uniqNames = Object.values(uniqMap);

          if (uniqNames.length === 1) {
            name = uniqNames[0];
          } else if (uniqNames.length > 1) {
            var exactTx = uniqNames.find(function(n) { return n.toLowerCase() === rawQuery.toLowerCase(); });
            if (exactTx) {
              name = exactTx;
            } else {
              var pickHtml = '<div class="card border-t-4 border-blue-600 p-4 bg-white space-y-2.5">' +
                '<div class="text-xs font-black text-blue-950"><i class="fas fa-users text-blue-600 mr-1.5"></i> រកឃើញឈ្មោះស្រដៀងគ្នាចំនួន ' + uniqNames.length + ' នាក់ — សូមចុចរើសឈ្មោះណាមួយ៖</div>' +
                '<div class="flex flex-wrap gap-2">';
              uniqNames.forEach(function(mName) {
                var safeTxt = mName.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
                var safeArg = mName.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
                pickHtml += '<button type="button" onclick="selectMatchedStmtCustomer(\'' + safeArg + '\')" class="px-3 py-1.5 bg-blue-50 hover:bg-blue-600 text-blue-900 hover:text-white border border-blue-200 rounded-xl text-xs font-bold transition active:scale-95">' + safeTxt + '</button>';
              });
              pickHtml += '</div></div>';
              container.innerHTML = pickHtml;
              return;
            }
          }
        }
      }
    }

    if (nameInp) nameInp.value = name;
    if (selEl) selEl.value = name;

    var namePattern = String(name).replace(/[%_]/g, '\\$&');

    // 🇰🇭 កំណត់ម៉ោងកម្ពុជា UTC+7 ច្បាស់លាស់
    var startIso = sd + 'T00:00:00+07:00';
    var endIso = ed + 'T23:59:59.999+07:00';

    // ១. ស្វែងរកជើងទឹកដកក្នុងចន្លោះថ្ងៃតាមម៉ោងកម្ពុជា
    const { data: items, error: itemErr } = await supabaseClient
      .from('transactions')
      .select('*')
      .ilike('customer_name', namePattern)
      .gte('created_at', startIso)
      .lte('created_at', endIso)
      .order('created_at', { ascending: true });

    if (itemErr) throw itemErr;

    // ២. ស្វែងរកការទូទាត់សង (Settlements) ក្នុងចន្លោះថ្ងៃតាមម៉ោងកម្ពុជា
    const { data: payments, error: payErr } = await supabaseClient
      .from('settlements')
      .select('*')
      .ilike('customer_name', namePattern)
      .gte('settled_at', startIso)
      .lte('settled_at', endIso)
      .order('settled_at', { ascending: true });

    if (payErr) throw payErr;

    // ៣. ស្វែងរកបំណុលចាស់មុនថ្ងៃ Start Date (Balance Forward)
    const { data: oldSet } = await supabaseClient
      .from('settlements')
      .select('balance_khr, settled_at')
      .ilike('customer_name', namePattern)
      .lt('settled_at', startIso)
      .order('id', { ascending: false })
      .limit(1)
      .maybeSingle();

    var prevDebt = 0;
    if (oldSet) {
      prevDebt = parseFloat(oldSet.balance_khr || 0);
      var lastSetTime = oldSet.settled_at;

      const { data: extraTrans } = await supabaseClient
        .from('transactions')
        .select('total, payment_method')
        .ilike('customer_name', namePattern)
        .gt('created_at', lastSetTime)
        .lt('created_at', startIso);

      (extraTrans || []).forEach(function(u) {
        if (u.payment_method === 'Debt') {
          prevDebt += parseFloat(u.total || 0);
        }
      });
    } else {
      const { data: allPastTrans } = await supabaseClient
        .from('transactions')
        .select('total, payment_method')
        .ilike('customer_name', namePattern)
        .lt('created_at', startIso);

      const { data: allPastSets } = await supabaseClient
        .from('settlements')
        .select('paid_khr')
        .ilike('customer_name', namePattern)
        .lt('settled_at', startIso);

      var pastPurchases = 0;
      var pastPaid = 0;
      (allPastTrans || []).forEach(function(u) {
        if (u.payment_method === 'Debt') pastPurchases += parseFloat(u.total || 0);
      });
      (allPastSets || []).forEach(function(s) {
        pastPaid += parseFloat(s.paid_khr || 0);
      });
      prevDebt = Math.max(0, pastPurchases - pastPaid);
    }

    var totalPurchased = 0;
    var totalPaidInMonth = 0;
    var unpaidCount = 0;
    var unpaidTotal = 0;
    var productSummary = {};

    // ៤. គណនាជើងទឹកក្នុងខែ (ចៀសវាងការបូកស្ទួនជាមួយ Settlement)
    (items || []).forEach(function(i) {
      var tot = parseFloat(i.total || 0);
      var q = parseFloat(i.qty || 0);
      totalPurchased += tot;

      if (i.status === 'Unpaid') {
        unpaidCount++;
        var paidPart = parseFloat(i.paid_khr || 0);
        unpaidTotal += Math.max(0, tot - paidPart);
        if (paidPart > 0) totalPaidInMonth += paidPart;
      } else if (i.status === 'Paid' && i.payment_method !== 'Debt') {
        totalPaidInMonth += parseFloat(i.paid_khr || tot);
      }

      if (i.product_name) {
        productSummary[i.product_name] = (productSummary[i.product_name] || 0) + q;
      }
    });

    // ៥. បូកប្រាក់ដែលបានសងតាម Settlement ក្នុងខែនេះ
    (payments || []).forEach(function(p) {
      totalPaidInMonth += parseFloat(p.paid_khr || 0);
    });

    // ៦. គណនាបំណុលសរុបជាក់ស្តែងចុងក្រោយ (ត្រឹមត្រូវ ១០០% តាមស្តង់ដារគណនេយ្យ)
    var finalBalance = Math.max(0, prevDebt + totalPurchased - totalPaidInMonth);

    stmtDataCache = {
      custName: name,
      sd: sd,
      ed: ed,
      items: items || [],
      payments: payments || [],
      prevDebt: prevDebt,
      totalPurchased: totalPurchased,
      totalPaid: totalPaidInMonth,
      finalBalance: finalBalance,
      unpaidCount: unpaidCount,
      unpaidTotal: unpaidTotal,
      productSummary: productSummary
    };

    stmtCurrentFilter = 'ALL';
    renderStatementReportUI();

  } catch(err) {
    container.innerHTML = '<div class="p-4 text-center text-red-500 font-bold">កំហុស៖ ' + err.message + '</div>';
  }
}

var stmtQrCurrency = 'KHR';

function setStatementQrCurrency(curr) {
  stmtQrCurrency = (curr === 'USD') ? 'USD' : 'KHR';
  renderStatementReportUI();
}

function setStatementFilter(filterType) {
  stmtCurrentFilter = filterType;
  renderStatementReportUI();
}

function renderStatementReportUI() {
  var res = stmtDataCache;
  var container = document.getElementById('statementReportContainer');
  if (!res || !container) return;

  var allCount = res.items.length;
  var unpaidCount = res.unpaidCount || 0;
  var paidCount = allCount - unpaidCount;

  // ១. បដាដំណឹងជំពាក់
  var alertBannerHtml = '';
  if (unpaidCount > 0) {
    alertBannerHtml = '<div onclick="setStatementFilter(\'UNPAID\')" class="cursor-pointer p-3.5 bg-gradient-to-r from-orange-50 via-amber-50 to-orange-50 border-2 border-orange-300 hover:border-orange-500 rounded-2xl flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2.5 transition shadow-xs">' +
      '<div class="flex items-center gap-2.5">' +
        '<div class="w-10 h-10 rounded-xl bg-orange-100 text-orange-600 flex items-center justify-center text-xl shadow-inner">' +
          '<i class="fas fa-triangle-exclamation animate-bounce"></i>' +
        '</div>' +
        '<div>' +
          '<b class="text-xs sm:text-sm text-orange-950 block">⚠️ អតិថិជននេះមានទំនិញជំពាក់ចំនួន <span class="text-red-600 font-black">' + unpaidCount + ' ជើង</span></b>' +
          '<span class="text-[11px] text-orange-700 font-bold">ទឹកប្រាក់ជំពាក់ក្នុងខែនេះ៖ ៛ ' + res.unpaidTotal.toLocaleString() + '</span>' +
        '</div>' +
      '</div>' +
      '<button type="button" class="px-3.5 py-1.5 bg-orange-600 hover:bg-orange-700 text-white rounded-xl text-xs font-bold shadow active:scale-95 transition flex items-center gap-1.5">' +
        '<i class="fas fa-filter"></i> មើលតែជើងជំពាក់' +
      '</button>' +
    '</div>';
  } else {
    alertBannerHtml = '<div class="p-3 bg-green-50 border border-green-200 rounded-2xl flex items-center gap-2 text-green-900 text-xs font-bold">' +
      '<i class="fas fa-check-circle text-green-600 text-base"></i> អតិថិជននេះបានទូទាត់គ្រប់ចំនួនក្នុងខែនេះ (គ្មានជើងជំពាក់)' +
    '</div>';
  }

  // ២. ប្រអប់សង្ខេបបរិមាណទឹក
  var prodSummaryHtml = '';
  var prodKeys = Object.keys(res.productSummary || {});
  if (prodKeys.length > 0) {
    prodSummaryHtml = '<div class="bg-blue-50/80 p-3 rounded-2xl border border-blue-200 space-y-1.5">' +
      '<div class="text-xs font-black text-blue-950 flex items-center gap-1.5">' +
        '<i class="fas fa-cubes-stacked text-blue-600"></i> សរុបបរិមាណទឹកដែលបានដកក្នុងខែនេះ៖' +
      '</div>' +
      '<div class="flex flex-wrap gap-2 pt-0.5">';
    prodKeys.forEach(function(pKey) {
      var unitLabel = (pKey.indexOf("ធុង") !== -1) ? "ធុង" : (pKey.indexOf("យួរ") !== -1 ? "យួរ" : "ឯកតា");
      prodSummaryHtml += '<div class="bg-white px-3 py-1.5 rounded-xl border border-blue-200 shadow-2xs flex items-center gap-1.5">' +
        '<span class="text-xs text-gray-700 font-bold">' + pKey + '៖</span>' +
        '<b class="text-xs text-blue-800 font-black">' + Number(res.productSummary[pKey]).toLocaleString() + ' ' + unitLabel + '</b>' +
      '</div>';
    });
    prodSummaryHtml += '</div></div>';
  }

  // ៣. ប៊ូតុង Filter Tabs
  var filterTabsHtml = '<div class="flex flex-wrap gap-1.5 p-1 bg-gray-100 rounded-2xl border">' +
    '<button type="button" onclick="setStatementFilter(\'ALL\')" class="flex-1 py-2 px-2 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1 ' + (stmtCurrentFilter === 'ALL' ? 'bg-blue-700 text-white shadow' : 'bg-transparent text-gray-600 hover:bg-gray-200') + '">' +
      'ទាំងអស់ (' + allCount + ')' +
    '</button>' +
    '<button type="button" onclick="setStatementFilter(\'UNPAID\')" class="flex-1 py-2 px-2 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1 ' + (stmtCurrentFilter === 'UNPAID' ? 'bg-orange-600 text-white shadow' : 'bg-transparent text-gray-600 hover:bg-gray-200') + '">' +
      '⚠️ តែជើងជំពាក់ (' + unpaidCount + ')' +
    '</button>' +
    '<button type="button" onclick="setStatementFilter(\'PAID\')" class="flex-1 py-2 px-2 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1 ' + (stmtCurrentFilter === 'PAID' ? 'bg-green-700 text-white shadow' : 'bg-transparent text-gray-600 hover:bg-gray-200') + '">' +
      '✅ ទូទាត់រួច (' + paidCount + ')' +
    '</button>' +
  '</div>';

  // ៤. តារាងជើងទឹកតាម Filter
  var filteredItems = res.items.filter(function(i) {
    if (stmtCurrentFilter === 'UNPAID') return i.status === 'Unpaid';
    if (stmtCurrentFilter === 'PAID') return i.status === 'Paid';
    return true;
  });

  var itemsHtml = '';
  filteredItems.forEach(function(item, idx) {
    var isUnpaid = (item.status === 'Unpaid');
    var dateStr = new Date(item.created_at).toLocaleString('km-KH', { dateStyle: 'short', timeStyle: 'short' });
    var recText = item.recorded_by ? '<br><small class="text-amber-800 font-bold bg-amber-50 px-1 py-0.2 rounded border border-amber-200 text-[9px] inline-block mt-0.5"><i class="fas fa-truck mr-1"></i>ដកដោយ: ' + item.recorded_by + '</small>' : '';

    itemsHtml += '<tr class="border-b ' + (isUnpaid ? 'bg-orange-50/40' : 'hover:bg-gray-50') + '">' +
      '<td class="p-2 text-center text-[10px]">' + (idx + 1) + '</td>' +
      '<td class="p-2 text-gray-500 text-[10px] whitespace-nowrap">' + dateStr + '</td>' +
      '<td class="p-2 font-bold text-gray-800">' + item.product_name + recText + '</td>' +
      '<td class="p-2 text-center font-bold text-blue-700">' + item.qty + '</td>' +
      '<td class="p-2 text-right text-gray-600">' + Number(item.price).toLocaleString() + '</td>' +
      '<td class="p-2 text-right font-black ' + (isUnpaid ? 'text-orange-700' : 'text-green-700') + '">' + Number(item.total).toLocaleString() + ' ៛</td>' +
      '<td class="p-2 text-center"><span class="px-2 py-0.5 rounded-full text-[9px] font-bold ' + (isUnpaid ? 'bg-orange-100 text-orange-800 border border-orange-200' : 'bg-green-100 text-green-800') + '">' + (isUnpaid ? 'ជំពាក់' : 'បង់រួច') + '</span></td>' +
    '</tr>';
  });

  var payHtml = '';
  if (res.payments && res.payments.length > 0) {
    payHtml += '<div class="p-3 bg-blue-50/80 border-t border-b border-blue-200 text-xs space-y-1"><b class="text-blue-900 block"><i class="fas fa-hand-holding-dollar mr-1"></i> ប្រាក់បានបង់សងក្នុងខែនេះ៖</b>';
    res.payments.forEach(function(p) {
      payHtml += '<div class="flex justify-between bg-white p-2 rounded-xl border border-blue-100 text-xs text-blue-900"><span>' + new Date(p.settled_at).toLocaleDateString('km-KH') + ' (' + p.pay_method + ' - ទទួល៖ ' + p.admin_name + ')</span><b class="text-blue-700 font-black">-៛ ' + Number(p.paid_khr).toLocaleString() + '</b></div>';
    });
    payHtml += '</div>';
  }

  // 📱 ៥. បង្កើត QR Code ទូទាត់បំណុលលើកាតគ្រី (បើនៅសល់បំណុល > 0, អាយុ ៣៦៥ ថ្ងៃ គិតចាប់ពីពេលបង្កើត)
  var qrToggleBarHtml = '';
  var stmtQrSectionHtml = '';
  var balDue = Math.round(res.finalBalance || 0);
  if (balDue > 0) {
    var rateU = (typeof exchangeRateUSD !== 'undefined' && exchangeRateUSD > 0) ? exchangeRateUSD : 4100;
    var billCode = 'STMT-' + String(res.ed || '').replace(/[^0-9]/g, '');
    var dynQr = (typeof kcBuildDynamicKhqr === 'function')
      ? kcBuildDynamicKhqr(stmtQrCurrency, balDue, billCode, 365)
      : null;

    if (dynQr) {
      qrToggleBarHtml = '<div class="flex items-center justify-between gap-2 bg-blue-50/80 p-2 rounded-2xl border border-blue-200 text-xs font-bold">' +
        '<span class="text-blue-950 pl-1"><i class="fas fa-qrcode text-blue-600 mr-1"></i> ជ្រើសរើស QR លើវិក្កយបត្រ៖</span>' +
        '<div class="grid grid-cols-2 gap-1 p-0.5 bg-white rounded-xl border border-blue-200">' +
          '<button type="button" onclick="setStatementQrCurrency(\'KHR\')" class="px-3 py-1 rounded-lg transition ' + (stmtQrCurrency === 'KHR' ? 'bg-blue-600 text-white shadow-xs' : 'text-slate-600 hover:bg-slate-100') + '">🇰🇭 រៀល (៛)</button>' +
          '<button type="button" onclick="setStatementQrCurrency(\'USD\')" class="px-3 py-1 rounded-lg transition ' + (stmtQrCurrency === 'USD' ? 'bg-emerald-600 text-white shadow-xs' : 'text-slate-600 hover:bg-slate-100') + '">💵 ដុល្លារ ($)</button>' +
        '</div>' +
      '</div>';
    }

    var qrVisualHtml = '';
    if (dynQr && dynQr.khqr && typeof window.qrcode === 'function') {
      try {
        var qrObj = window.qrcode(0, 'M');
        qrObj.addData(dynQr.khqr, 'Byte');
        qrObj.make();
        var qCount = qrObj.getModuleCount();
        var qSize = 420;
        var qPad = 12;
        var qCv = document.createElement('canvas');
        qCv.width = qSize;
        qCv.height = qSize;
        var qCtx = qCv.getContext('2d');
        qCtx.fillStyle = '#ffffff';
        qCtx.fillRect(0, 0, qSize, qSize);
        var qCell = (qSize - qPad * 2) / qCount;
        qCtx.fillStyle = '#0f172a';
        for (var qrR = 0; qrR < qCount; qrR++) {
          for (var qrC = 0; qrC < qCount; qrC++) {
            if (qrObj.isDark(qrR, qrC)) {
              var qx1 = Math.floor(qPad + qrC * qCell);
              var qy1 = Math.floor(qPad + qrR * qCell);
              var qx2 = Math.ceil(qPad + (qrC + 1) * qCell);
              var qy2 = Math.ceil(qPad + (qrR + 1) * qCell);
              qCtx.fillRect(qx1, qy1, qx2 - qx1, qy2 - qy1);
            }
          }
        }
        qrVisualHtml = '<img src="' + qCv.toDataURL('image/png') + '" class="w-36 h-36 mx-auto block" alt="KHQR">';
      } catch (_) {}
    }
    if (!qrVisualHtml) {
      qrVisualHtml = (dynQr && dynQr.qrDataUrl)
        ? ('<img src="' + dynQr.qrDataUrl + '" class="w-36 h-36 mx-auto block" alt="KHQR">')
        : ((dynQr && dynQr.qrTableHtml)
            ? dynQr.qrTableHtml
            : ((typeof storeAbaQrCodeBase64 !== 'undefined' && storeAbaQrCodeBase64)
                ? ('<img src="' + storeAbaQrCodeBase64 + '" class="w-36 h-36 mx-auto block" alt="KHQR">')
                : ''));
    }
    if (qrVisualHtml) {
      var qrMainAmt = dynQr ? dynQr.amountDisplay : ('៛ ' + balDue.toLocaleString());
      var qrAltAmt = (stmtQrCurrency === 'USD' && dynQr)
        ? ('≈ ៛ ' + balDue.toLocaleString())
        : ('≈ $ ' + (balDue / rateU).toFixed(2));
      var qrNote = dynQr
        ? ('គណនី៖ ' + dynQr.merchantName + ' • កំណត់ចំនួនលុយអូតូ (សុពលភាព ១ ឆ្នាំ)')
        : 'ស្កេន ABA KHQR ឬទូទាត់ជាលុយសុទ្ធក៏បាន';

      stmtQrSectionHtml = '<div class="p-3.5 bg-blue-50/70 border-t border-blue-200 text-center space-y-1.5">' +
        '<div class="text-xs font-black text-blue-950">📲 ស្កេន KHQR ដើម្បីទូទាត់បំណុល (ឬបង់លុយសុទ្ធក៏បាន)</div>' +
        '<div id="stmtQrVisualBox" class="inline-block bg-white p-2 rounded-2xl border border-blue-200 shadow-xs">' +
          qrVisualHtml +
        '</div>' +
        '<div class="text-sm font-black text-blue-800">' + qrMainAmt + ' <span class="text-xs font-bold text-slate-500">(' + qrAltAmt + ')</span></div>' +
        '<div class="text-[10px] font-bold text-slate-500">' + qrNote + '</div>' +
      '</div>';
    }
  }

  container.innerHTML = '<div class="space-y-3 mt-4">' +
    '<div class="no-print space-y-3">' +
      alertBannerHtml +
      prodSummaryHtml +
      filterTabsHtml +
      qrToggleBarHtml +
    '</div>' +

    '<div id="statementPrintableArea" class="card p-0 overflow-hidden shadow-2xl border border-gray-200 mb-0 bg-white">' +
      '<div class="bg-green-800 text-white p-5 text-center">' +
        '<b class="text-lg uppercase tracking-widest flex items-center justify-center gap-2"><i class="fas fa-file-invoice"></i> KC WATER - កាតគ្រីអតិថិជន</b>' +
        '<p class="text-xs mt-1 font-bold">ឈ្មោះអតិថិជន៖ ' + res.custName + '</p>' +
        '<p class="text-[10px] opacity-80 mt-0.5">គិតចាប់ពីថ្ងៃ៖ ' + res.sd + ' ដល់ ' + res.ed + '</p>' +
      '</div>' +

      '<div class="p-3 bg-orange-50 border-b border-orange-200 flex justify-between items-center text-xs text-orange-950 font-bold">' +
        '<span>បំណុលចាស់ពីមុន (Balance Forward)៖</span>' +
        '<b class="text-sm font-black text-orange-700">៛ ' + res.prevDebt.toLocaleString() + '</b>' +
      '</div>' +

      '<div class="overflow-x-auto"><table class="w-full text-left text-xs border-collapse"><thead class="bg-gray-100 text-gray-700 font-bold border-b"><tr><th class="p-2.5 text-center w-8">ល.រ</th><th class="p-2.5 text-[10px]">ថ្ងៃ/ម៉ោង</th><th class="p-2.5">មុខទំនិញ</th><th class="p-2.5 text-center">ចំនួន</th><th class="p-2.5 text-right">តម្លៃរាយ</th><th class="p-2.5 text-right">សរុប</th><th class="p-2.5 text-center">ស្ថានភាព</th></tr></thead><tbody>' + (itemsHtml || '<tr><td colspan="7" class="p-4 text-center text-gray-400 italic">គ្មានទិន្នន័យដកទំនិញត្រូវតាមការចម្រាញ់នេះឡើយ</td></tr>') + '</tbody></table></div>' +

      payHtml +

      '<div class="p-4 bg-green-50 space-y-1.5 text-xs border-t-2 border-green-200 font-bold">' +
        '<div class="flex justify-between text-gray-700"><span>សរុបទំនិញដកថ្មី (+)៖</span><b class="text-gray-900">៛ ' + res.totalPurchased.toLocaleString() + '</b></div>' +
        '<div class="flex justify-between text-blue-700"><span>សរុបប្រាក់បានសងក្នុងខែ (-)៖</span><b>-៛ ' + res.totalPaid.toLocaleString() + '</b></div>' +
        '<div class="flex justify-between text-base font-black text-green-950 border-t border-green-300 pt-1 mt-1"><span>សរុបបំណុលនៅសល់ជាក់ស្ដែង (=)៖</span><span class="text-green-800 text-lg">៛ ' + res.finalBalance.toLocaleString() + '</span></div>' +
      '</div>' +

      stmtQrSectionHtml +
    '</div>' +

    '<div class="no-print grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">' +
      '<button onclick="downloadStatementPDF()" class="py-3 bg-red-600 hover:bg-red-700 text-white rounded-xl font-bold text-xs shadow flex items-center justify-center gap-1.5 active:scale-95 transition"><i class="fas fa-file-pdf"></i> ទាញយក PDF A4</button>' +
      '<button onclick="downloadStatementPNG()" class="py-3 bg-gray-800 hover:bg-gray-900 text-white rounded-xl font-bold text-xs shadow flex items-center justify-center gap-1.5 active:scale-95 transition"><i class="fas fa-image"></i> ទាញយក PNG</button>' +
      '<button onclick="shareStatementPNG()" class="py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold text-xs shadow flex items-center justify-center gap-1.5 active:scale-95 transition"><i class="fas fa-share-nodes"></i> ផ្ញើ Telegram</button>' +
      '<button type="button" onclick="printCustomerStatement()" class="py-3 bg-gray-600 hover:bg-gray-700 text-white rounded-xl font-bold text-xs shadow flex items-center justify-center gap-1.5 active:scale-95 transition"><i class="fas fa-print"></i> បោះពុម្ព</button>' +
    '</div>' +
  '</div>';
}
function copyLiveCanvasesToImages(liveEl, cloneEl) {
  if (!liveEl || !cloneEl) return;
  var liveCanvases = liveEl.querySelectorAll('canvas');
  var cloneCanvases = cloneEl.querySelectorAll('canvas');
  for (var i = 0; i < liveCanvases.length && i < cloneCanvases.length; i++) {
    var lc = liveCanvases[i];
    var cc = cloneCanvases[i];
    if (!lc || !cc || lc.width === 0 || lc.height === 0) continue;
    try {
      var img = document.createElement('img');
      img.src = lc.toDataURL('image/png');
      img.style.width = (lc.offsetWidth || 144) + 'px';
      img.style.height = (lc.offsetHeight || 144) + 'px';
      img.style.display = 'block';
      img.style.margin = '0 auto';
      img.style.imageRendering = 'pixelated';
      cc.parentNode.replaceChild(img, cc);
    } catch (_) {}
  }
}

async function rasterizeStmtQrTables(rootEl) {
  if (!rootEl) return;

  // ១. បម្លែង Table QR (រកទាំងក្នុង #stmtQrVisualBox និង Table 21x21+ ដែលគ្មាន <th>)
  var tables = Array.prototype.slice.call(rootEl.querySelectorAll('table')).filter(function(tbl) {
    if (tbl.closest && tbl.closest('#stmtQrVisualBox')) return true;
    return tbl.rows && tbl.rows.length >= 21 && !tbl.querySelector('th');
  });

  tables.forEach(function(tbl) {
    if (!tbl.rows || tbl.rows.length === 0) return;
    var rCount = tbl.rows.length;
    var cCount = tbl.rows[0].cells.length || rCount;
    var maxSide = Math.max(rCount, cCount);
    var cell = Math.max(4, Math.floor(240 / maxSide));
    var dim = cell * maxSide;
    var c = document.createElement('canvas');
    c.width = dim;
    c.height = dim;
    var ctx = c.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, dim, dim);
    for (var r = 0; r < rCount; r++) {
      var cells = tbl.rows[r].cells;
      for (var col = 0; col < cells.length; col++) {
        var td = cells[col];
        var bg = (getComputedStyle(td).backgroundColor || '').replace(/\s+/g, '').toLowerCase();
        var inlineBg = (td.style && (td.style.backgroundColor || td.style.background) || '').trim().toLowerCase();
        var attrBg = (td.getAttribute('bgcolor') || '').trim().toLowerCase();
        var isDark = (bg && bg !== 'rgba(0,0,0,0)' && bg !== 'transparent' && bg !== 'rgb(255,255,255)')
          || (inlineBg && inlineBg !== 'transparent' && inlineBg !== '#fff' && inlineBg !== '#ffffff' && inlineBg !== 'white')
          || (attrBg && attrBg !== '#fff' && attrBg !== '#ffffff' && attrBg !== 'white');
        if (isDark) {
          ctx.fillStyle = (bg && bg !== 'rgba(0,0,0,0)' && bg !== 'transparent') ? bg : '#000000';
          ctx.fillRect(col * cell, r * cell, cell, cell);
        }
      }
    }
    var img = document.createElement('img');
    img.src = c.toDataURL('image/png');
    img.alt = 'KHQR';
    img.style.width = '144px';
    img.style.height = '144px';
    img.style.display = 'block';
    img.style.margin = '0 auto';
    img.style.imageRendering = 'pixelated';
    tbl.parentNode.replaceChild(img, tbl);
  });

  // ២. បម្លែង <svg> QR (បើមាន) ទៅជា PNG <img>
  var qrBox = rootEl.querySelector('#stmtQrVisualBox');
  if (qrBox) {
    var svgs = Array.prototype.slice.call(qrBox.querySelectorAll('svg'));
    for (var sIdx = 0; sIdx < svgs.length; sIdx++) {
      var svg = svgs[sIdx];
      try {
        var xml = new XMLSerializer().serializeToString(svg);
        var svgUrl = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(xml);
        await new Promise(function(resolve) {
          var tmp = new Image();
          tmp.onload = function() {
            var c = document.createElement('canvas');
            c.width = 240; c.height = 240;
            var ctx = c.getContext('2d');
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(0, 0, 240, 240);
            ctx.drawImage(tmp, 0, 0, 240, 240);
            var outImg = document.createElement('img');
            outImg.src = c.toDataURL('image/png');
            outImg.style.width = '144px';
            outImg.style.height = '144px';
            outImg.style.display = 'block';
            outImg.style.margin = '0 auto';
            svg.parentNode.replaceChild(outImg, svg);
            resolve();
          };
          tmp.onerror = resolve;
          tmp.src = svgUrl;
        });
      } catch (_) {}
    }

    // ៣. បម្លែង <img> ក្នុងប្រអប់ QR (ដូចជា GIF ឬ SVG data URL) ទៅជា PNG សុទ្ធ
    var qrImgs = Array.prototype.slice.call(qrBox.querySelectorAll('img'));
    for (var qIdx = 0; qIdx < qrImgs.length; qIdx++) {
      var qImg = qrImgs[qIdx];
      if (!qImg.src || qImg.src.indexOf('data:image/png') === 0) continue;
      await new Promise(function(resolve) {
        var tmp = new Image();
        if (/^https?:/i.test(qImg.src)) tmp.crossOrigin = 'anonymous';
        tmp.onload = function() {
          try {
            var c = document.createElement('canvas');
            c.width = Math.max(tmp.naturalWidth || 240, 240);
            c.height = Math.max(tmp.naturalHeight || 240, 240);
            var ctx = c.getContext('2d');
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(0, 0, c.width, c.height);
            ctx.imageSmoothingEnabled = false;
            ctx.drawImage(tmp, 0, 0, c.width, c.height);
            qImg.src = c.toDataURL('image/png');
          } catch (_) {}
          resolve();
        };
        tmp.onerror = resolve;
        tmp.src = qImg.src;
      });
    }
  }
}

function waitStmtImagesReady(rootEl) {
  var imgs = rootEl ? Array.prototype.slice.call(rootEl.querySelectorAll('img')) : [];
  return Promise.all(imgs.map(function(img) {
    if (img.src && /^https?:/i.test(img.src) && !img.crossOrigin) {
      img.crossOrigin = 'anonymous';
    }
    if (img.complete && img.naturalWidth > 0) {
      return img.decode ? img.decode().catch(function() {}) : Promise.resolve();
    }
    return new Promise(function(resolve) {
      var timer = setTimeout(resolve, 4000);
      img.onload = function() { clearTimeout(timer); resolve(); };
      img.onerror = function() { clearTimeout(timer); resolve(); };
    });
  }));
}

async function captureStatementCanvas() {
  var el = document.getElementById('statementPrintableArea');
  if (!el) return null;

  var host = document.createElement('div');
  host.style.position = 'absolute';
  host.style.left = '-9999px';
  host.style.top = '0';
  host.style.width = Math.max(el.offsetWidth || 0, 680) + 'px';
  host.style.background = '#ffffff';
  host.style.padding = '0';

  var clone = el.cloneNode(true);
  clone.style.margin = '0';
  clone.style.width = '100%';
  clone.style.lineHeight = '1.65';
  clone.querySelectorAll('.overflow-x-auto').forEach(function(sc) {
    sc.style.overflow = 'visible';
  });

  copyLiveCanvasesToImages(el, clone);
  host.appendChild(clone);
  document.body.appendChild(host);

  try {
    await rasterizeStmtQrTables(clone);
    await waitStmtImagesReady(clone);
    return await html2canvas(clone, {
      scale: 2.5,
      useCORS: true,
      backgroundColor: '#ffffff',
      scrollX: 0,
      scrollY: 0
    });
  } finally {
    host.remove();
  }
}
async function downloadStatementPNG() {
  if (!stmtDataCache) return;
  showToast("កំពុងទាញយករូបភាព...");
  try {
    var canvas = await captureStatementCanvas();
    if (!canvas) return;
    var blob = await new Promise(function(res) { canvas.toBlob(res, 'image/png'); });
    canvas.width = 0; canvas.height = 0;
    if (!blob) throw new Error("មិនអាចបង្កើតរូបភាពបានទេ");
    var url = URL.createObjectURL(blob);
    var safeName = String(stmtDataCache.custName || 'Customer').replace(/[\\/:*?"<>|]/g, '-');
    var a = document.createElement('a');
    a.download = 'Statement-' + safeName + '.png';
    a.href = url;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function() { URL.revokeObjectURL(url); }, 4000);
    showToast("បានទាញយកកាតគ្រីជោគជ័យ!", "success");
  } catch (err) {
    showToast("បរាជ័យទាញយក PNG៖ " + (err.message || err), "error");
  }
}

async function shareStatementPNG() {
  if (!stmtDataCache) return;
  showToast("កំពុងរៀបចំរូបភាពផ្ញើ Telegram...");
  try {
    var canvas = await captureStatementCanvas();
    if (!canvas) return;
    var blob = await new Promise(function(res) { canvas.toBlob(res, 'image/png'); });
    canvas.width = 0; canvas.height = 0;
    if (!blob) throw new Error("មិនអាចបង្កើតរូបភាពបានទេ");

    var safeName = String(stmtDataCache.custName || 'Customer').replace(/[\\/:*?"<>|]/g, '-');
    var fname = 'Statement-' + safeName + '.png';
    var file = new File([blob], fname, { type: 'image/png' });

    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      try {
        await navigator.share({ files: [file], title: 'កាតគ្រី KC WATER - ' + stmtDataCache.custName });
        return;
      } catch (err) {
        if (err && err.name === 'AbortError') return;
      }
    }

    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.download = fname;
    a.href = url;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function() { URL.revokeObjectURL(url); }, 4000);
    showToast("✓ បានទាញយករូបកាតគ្រី (សូមបើក Telegram រួចជ្រើសរូបនេះផ្ញើជូនភ្ញៀវ)", "success");
  } catch (err) {
    showToast("បរាជ័យផ្ញើរូបភាព៖ " + (err.message || err), "error");
  }
}

async function printCustomerStatement() {
  var el = document.getElementById('statementPrintableArea');
  if (!el) return;

  var mount = document.getElementById('kcPrintMount');
  if (!mount) {
    mount = document.createElement('div');
    mount.id = 'kcPrintMount';
    document.body.appendChild(mount);
  }
  mount.innerHTML = '';
  var clone = el.cloneNode(true);
  copyLiveCanvasesToImages(el, clone);
  mount.appendChild(clone);

  await rasterizeStmtQrTables(mount);
  await waitStmtImagesReady(mount);

  var cleanup = function() {
    document.body.classList.remove('kc-printing-statement');
    mount.innerHTML = '';
    window.removeEventListener('afterprint', onAfterPrint);
  };
  var onAfterPrint = function() {
    setTimeout(cleanup, 400);
  };

  window.addEventListener('afterprint', onAfterPrint);
  document.body.classList.add('kc-printing-statement');
  setTimeout(function() {
    window.print();
    setTimeout(cleanup, 2500);
  }, 80);
}
function downloadStatementPDF() {
  var res = stmtDataCache;
  if (!res) return;
  if (typeof html2pdf !== 'function') {
    showToast("មុខងារ PDF មិនទាន់ផ្ទុក — កំពុងបើកផ្ទាំងបោះពុម្ព/Save PDF...", "info");
    window.print();
    return;
  }

  showToast("កំពុងរៀបចំឯកសារ PDF A4...");

  var safeEsc = function(s) {
    return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  };

  var rowsHtml = '';
  (res.items || []).forEach(function(item, idx) {
    var dateStr = new Date(item.created_at).toLocaleString('km-KH', { dateStyle: 'short', timeStyle: 'short' });
    var isUnpaid = (item.status === 'Unpaid');
    rowsHtml += '<tr style="border-bottom:1px solid #e2e8f0; background:' + (isUnpaid ? '#fff7ed' : '#ffffff') + ';">' +
      '<td style="padding:5px; text-align:center;">' + (idx + 1) + '</td>' +
      '<td style="padding:5px; font-size:9.5px; color:#64748b;">' + dateStr + '</td>' +
      '<td style="padding:5px; font-weight:bold;">' + safeEsc(item.product_name) + '</td>' +
      '<td style="padding:5px; text-align:center; font-weight:bold;">' + item.qty + '</td>' +
      '<td style="padding:5px; text-align:right;">' + Number(item.price || 0).toLocaleString() + '</td>' +
      '<td style="padding:5px; text-align:right; font-weight:bold;">' + Number(item.total || 0).toLocaleString() + ' ៛</td>' +
      '<td style="padding:5px; text-align:center; font-weight:bold; color:' + (isUnpaid ? '#c2410c' : '#15803d') + ';">' + (isUnpaid ? 'ជំពាក់' : 'បង់រួច') + '</td>' +
    '</tr>';
  });

  var payRowsHtml = '';
  if (res.payments && res.payments.length > 0) {
    payRowsHtml += '<div style="margin-top:8px; padding:8px; background:#eff6ff; border:1px solid #bfdbfe; border-radius:6px; font-size:10px;">' +
      '<b style="color:#1e3a8a; display:block; margin-bottom:4px;">ប្រាក់បានបង់សងក្នុងខែនេះ៖</b>';
    res.payments.forEach(function(p) {
      payRowsHtml += '<div style="display:flex; justify-content:space-between; margin-bottom:2px;">' +
        '<span>' + new Date(p.settled_at).toLocaleDateString('km-KH') + ' (' + safeEsc(p.pay_method) + ')</span>' +
        '<b>-៛ ' + Number(p.paid_khr || 0).toLocaleString() + '</b>' +
      '</div>';
    });
    payRowsHtml += '</div>';
  }

  var qrHtml = '';
  var balDue = Math.round(res.finalBalance || 0);
  if (balDue > 0) {
    var billCode = 'STMT-' + String(res.ed || '').replace(/[^0-9]/g, '');
    var dynQr = (typeof kcBuildDynamicKhqr === 'function')
      ? kcBuildDynamicKhqr(stmtQrCurrency, balDue, billCode, 365)
      : null;
    var qrVisual = (dynQr && dynQr.qrDataUrl)
      ? ('<img src="' + dynQr.qrDataUrl + '" style="width:120px; height:120px; display:block; margin:0 auto;">')
      : ((dynQr && dynQr.qrTableHtml)
          ? ('<div style="display:inline-block; background:#fff; padding:4px;">' + dynQr.qrTableHtml + '</div>')
          : ((typeof storeAbaQrCodeBase64 !== 'undefined' && storeAbaQrCodeBase64)
              ? ('<img src="' + storeAbaQrCodeBase64 + '" style="width:120px; height:120px; display:block; margin:0 auto;">')
              : ''));
    if (qrVisual) {
      qrHtml = '<div class="pdf-keep" style="margin-top:10px; text-align:center; padding:8px; border:1px solid #cbd5e1; border-radius:8px; background:#f8fafc; break-inside:avoid; page-break-inside:avoid;">' +
        '<div style="font-weight:bold; font-size:10px; color:#1e3a8a; margin-bottom:4px;">📲 ស្កេន KHQR ដើម្បីទូទាត់បំណុល (' + (dynQr ? dynQr.amountDisplay : ('៛ ' + balDue.toLocaleString())) + ')</div>' +
        qrVisual +
      '</div>';
    }
  }

  var templateHtml = '<div id="pdf-export-template" style="width:190mm; padding:10px; background:#ffffff; color:#0f172a; font-family:\'Battambang\', sans-serif; font-size:10.5px; line-height:1.5;">' +
    '<div style="text-align:center; background:#166534; color:#ffffff; padding:12px; border-radius:8px; margin-bottom:10px;">' +
      '<div style="font-size:15px; font-weight:900;">KC WATER - កាតគ្រីអតិថិជន (STATEMENT)</div>' +
      '<div style="font-size:11px; font-weight:bold; margin-top:2px;">អតិថិជន៖ ' + safeEsc(res.custName) + '</div>' +
      '<div style="font-size:9.5px; opacity:0.9;">ចាប់ពីថ្ងៃ៖ ' + safeEsc(res.sd) + ' ដល់ ' + safeEsc(res.ed) + '</div>' +
    '</div>' +
    '<div style="padding:8px 10px; background:#fff7ed; border:1px solid #fed7aa; border-radius:6px; display:flex; justify-content:space-between; font-weight:bold; margin-bottom:8px;">' +
      '<span>បំណុលចាស់ពីមុន (Balance Forward)៖</span><span>៛ ' + Number(res.prevDebt || 0).toLocaleString() + '</span>' +
    '</div>' +
    '<table style="width:100%; border-collapse:collapse; font-size:10px;">' +
      '<thead><tr style="background:#f1f5f9; border-bottom:1.5px solid #cbd5e1;">' +
        '<th style="padding:5px; text-align:center;">ល.រ</th><th style="padding:5px;">ថ្ងៃ/ម៉ោង</th><th style="padding:5px;">មុខទំនិញ</th><th style="padding:5px; text-align:center;">ចំនួន</th><th style="padding:5px; text-align:right;">តម្លៃរាយ</th><th style="padding:5px; text-align:right;">សរុប</th><th style="padding:5px; text-align:center;">ស្ថានភាព</th>' +
      '</tr></thead>' +
      '<tbody>' + (rowsHtml || '<tr><td colspan="7" style="padding:10px; text-align:center; color:#94a3b8;">គ្មានទិន្នន័យ</td></tr>') + '</tbody>' +
    '</table>' +
    payRowsHtml +
    '<div class="pdf-keep" style="margin-top:10px; padding:10px; background:#f0fdf4; border:1px solid #bbf7d0; border-radius:6px; font-weight:bold; break-inside:avoid; page-break-inside:avoid;">' +
      '<div style="display:flex; justify-content:space-between;"><span>សរុបទំនិញដកថ្មី (+)៖</span><span>៛ ' + Number(res.totalPurchased || 0).toLocaleString() + '</span></div>' +
      '<div style="display:flex; justify-content:space-between; color:#1d4ed8;"><span>សរុបប្រាក់បានសង (-)៖</span><span>-៛ ' + Number(res.totalPaid || 0).toLocaleString() + '</span></div>' +
      '<div style="display:flex; justify-content:space-between; font-size:13px; color:#14532d; border-top:1px solid #86efac; padding-top:4px; margin-top:4px;"><span>សរុបបំណុលនៅសល់ (=)៖</span><span>៛ ' + Number(res.finalBalance || 0).toLocaleString() + '</span></div>' +
    '</div>' +
    qrHtml +
  '</div>';

  var renderContainer = document.createElement('div');
  renderContainer.style.position = 'absolute';
  renderContainer.style.left = '-9999px';
  renderContainer.style.top = '0';
  renderContainer.style.width = '190mm';
  renderContainer.style.background = '#ffffff';
  renderContainer.innerHTML = templateHtml;
  document.body.appendChild(renderContainer);

  var elementToPdf = document.getElementById('pdf-export-template');
  var safeFileName = String(res.custName || 'Customer').replace(/[\\/:*?"<>|]/g, '-');
  var opt = {
    margin: [8, 8, 8, 8],
    filename: 'KC-Statement-' + safeFileName + '-' + (res.ed || '') + '.pdf',
    image: { type: 'jpeg', quality: 0.96 },
    html2canvas: { scale: 2, useCORS: true, scrollX: 0, scrollY: 0, backgroundColor: '#ffffff' },
    jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' },
    pagebreak: { mode: ['css', 'legacy'], avoid: ['tr', '.pdf-keep'] }
  };

  var pdfImgs = elementToPdf ? Array.prototype.slice.call(elementToPdf.querySelectorAll('img')) : [];
  Promise.all(pdfImgs.map(function(img) {
    if (img.decode) {
      return img.decode().catch(function() {});
    }
    return new Promise(function(resolve) {
      if (img.complete) return resolve();
      img.onload = resolve;
      img.onerror = resolve;
    });
  })).then(function() {
    setTimeout(function() {
      html2pdf().set(opt).from(elementToPdf).save().then(function() {
        showToast("បានទាញយកឯកសារ PDF A4 ជោគជ័យ!", "success");
        renderContainer.remove();
      }).catch(function(err) {
        showToast("កំហុស PDF៖ " + err.message, "error");
        renderContainer.remove();
      });
    }, 60);
  });
}
// ==========================================
// 📉 ២. របាយការណ៍បញ្ជីជំពាក់ (ពេញអេក្រង់ PC + ២-៣ ជួរលើ Desktop + សមមាត្រលើទូរស័ព្ទ)
// ==========================================
var activeDebtorsTab = 'CUSTOMERS'; // 'CUSTOMERS' ឬ 'DEPOTS'

async function renderDebtorsReportModule() {
  var area = document.getElementById('contentArea');
  if (!area) return;

  // 🖥️ ប្រើ w-full max-w-[1600px] ដើម្បីឱ្យពេញអេក្រង់កុំព្យូទ័រស្មើស្អាត
  area.innerHTML = '<div class="w-full max-w-[1600px] mx-auto space-y-3.5 px-1 sm:px-2">' +
    // ក្បាលទំព័រ
    '<div class="bg-white p-3.5 sm:p-4 rounded-2xl border shadow-sm">' +
      '<h2 class="text-base sm:text-lg font-black text-slate-900 flex items-center gap-2">' +
        '<i class="fas fa-hand-holding-dollar text-red-600"></i>' +
        '<span>របាយការណ៍បំណុលជំពាក់ (Debts & Payables)</span>' +
      '</h2>' +
      '<p class="text-[11px] text-slate-500 mt-0.5">គ្រប់គ្រងបំណុលម៉ូយជំពាក់យើង & បំណុលយើងជំពាក់ដេប៉ូដៃគូ</p>' +
    '</div>' +

    // របារប្តូរផ្ទាំង ២ (Tabs: ម៉ូយជំពាក់យើង vs យើងជំពាក់ដេប៉ូ)
    '<div class="flex bg-white p-1 rounded-2xl border shadow-xs gap-1.5 text-xs font-bold">' +
      '<button type="button" id="tabBtnDebtorCust" onclick="switchDebtorsTab(\'CUSTOMERS\')" class="flex-1 py-2 sm:py-2.5 rounded-xl transition flex items-center justify-center gap-1.5 bg-red-600 text-white shadow">' +
        '<i class="fas fa-users text-sm"></i> ១. ម៉ូយជំពាក់យើង (Receivables)' +
      '</button>' +
      '<button type="button" id="tabBtnDebtorDepot" onclick="switchDebtorsTab(\'DEPOTS\')" class="flex-1 py-2 sm:py-2.5 rounded-xl transition flex items-center justify-center gap-1.5 bg-slate-100 text-slate-600 hover:bg-slate-200">' +
        '<i class="fas fa-shop-lock text-sm text-rose-600"></i> ២. យើងជំពាក់ដេប៉ូ (Payables)' +
      '</button>' +
    '</div>' +

    // ផ្នែកទី ១៖ ម៉ូយជំពាក់យើង (Customers Debt Section)
    '<div id="secDebtorsCustomers" class="space-y-3.5">' +
      '<div class="card border-t-4 border-red-600 shadow-xl p-4 sm:p-5 mb-0 space-y-2.5 bg-white">' +
        '<div class="bg-red-50 p-3 rounded-2xl border border-red-200 text-center">' +
          '<div class="text-[10px] sm:text-[11px] font-bold text-red-700 uppercase mb-0.5">ទឹកប្រាក់ដែលម៉ូយជំពាក់រោងចក្រសរុប</div>' +
          '<div id="debtorsGrandTotalText" class="text-lg sm:text-xl font-black text-red-800">0 ៛</div>' +
        '</div>' +
        '<div class="relative">' +
          '<input type="text" id="debtorSearchInp" onkeyup="filterDebtorsCards()" placeholder="🔍 វាយឈ្មោះម៉ូយដើម្បីស្វែងរកភ្លាមៗ..." class="font-bold border p-2.5 pl-9 rounded-xl w-full text-xs outline-none focus:border-red-500 bg-slate-50 focus:bg-white shadow-2xs">' +
          '<i class="fas fa-search absolute left-3 top-3.5 text-gray-400 text-xs pointer-events-none"></i>' +
        '</div>' +
      '</div>' +
      // 📱 រៀបជាក្រឡាចត្រង្គ ២-៣ ជួរលើ PC ធំ និង ១ ជួរលើទូរស័ព្ទ
      '<div class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-2.5 sm:gap-3" id="debtorsCardsContainer">' +
        '<div class="col-span-full card text-center py-8 italic text-slate-400 text-xs bg-white"><i class="fas fa-spinner fa-spin mr-1"></i> កំពុងទាញទិន្នន័យ...</div>' +
      '</div>' +
    '</div>' +

    // ផ្នែកទី ២៖ យើងជំពាក់ដេប៉ូដៃគូ (Partner Depots Debt Section)
    '<div id="secDebtorsDepots" class="space-y-3.5 hidden">' +
      '<div class="card border-t-4 border-rose-600 shadow-xl p-4 sm:p-5 mb-0 space-y-2.5 bg-white">' +
        '<div class="bg-rose-50 p-3 rounded-2xl border border-rose-200 text-center">' +
          '<div class="text-[10px] sm:text-[11px] font-bold text-rose-800 uppercase mb-0.5">ថ្លៃដើមដែលយើងត្រូវទូទាត់សងដេប៉ូដៃគូសរុប</div>' +
          '<div id="depotDebtsGrandTotalText" class="text-lg sm:text-xl font-black text-rose-800">0 ៛</div>' +
        '</div>' +
        '<p class="text-[10.5px] text-slate-500 italic text-center">*គណនាពីទំនិញដែលបានដកពីដេប៉ូនានាដោយ «កត់ជំពាក់» ដែលមិនទាន់បានទូទាត់សង</p>' +
      '</div>' +
      // 📱 រៀបជាក្រឡាចត្រង្គ ២-៣ ជួរលើ PC ធំ
      '<div class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-2.5 sm:gap-3" id="depotDebtsCardsContainer">' +
        '<div class="col-span-full card text-center py-8 italic text-slate-400 text-xs bg-white"><i class="fas fa-spinner fa-spin mr-1"></i> កំពុងគណនាបំណុលដេប៉ូ...</div>' +
      '</div>' +
    '</div>' +

  '</div>';

  await fetchDebtorsListFromSupabase();
}

function switchDebtorsTab(tab) {
  activeDebtorsTab = tab;
  var btnCust = document.getElementById('tabBtnDebtorCust');
  var btnDepot = document.getElementById('tabBtnDebtorDepot');
  var secCust = document.getElementById('secDebtorsCustomers');
  var secDepot = document.getElementById('secDebtorsDepots');

  if (!btnCust || !btnDepot || !secCust || !secDepot) return;

  if (tab === 'CUSTOMERS') {
    btnCust.className = "flex-1 py-2.5 rounded-xl transition flex items-center justify-center gap-1.5 bg-red-600 text-white shadow";
    btnDepot.className = "flex-1 py-2.5 rounded-xl transition flex items-center justify-center gap-1.5 bg-slate-100 text-slate-600 hover:bg-slate-200";
    secCust.classList.remove('hidden');
    secDepot.classList.add('hidden');
    fetchDebtorsListFromSupabase();
  } else {
    btnDepot.className = "flex-1 py-2.5 rounded-xl transition flex items-center justify-center gap-1.5 bg-rose-600 text-white shadow";
    btnCust.className = "flex-1 py-2.5 rounded-xl transition flex items-center justify-center gap-1.5 bg-slate-100 text-slate-600 hover:bg-slate-200";
    secDepot.classList.remove('hidden');
    secCust.classList.add('hidden');
    if (typeof fetchPartnerDepotDebts === 'function') {
      fetchPartnerDepotDebts();
    }
  }
}

async function fetchDebtorsListFromSupabase() {
  try {
    const [unpaidRes, settleRes] = await Promise.all([
      supabaseClient.from('transactions').select('customer_name, total, paid_khr').eq('status', 'Unpaid'),
      supabaseClient.from('settlements').select('id, customer_name, balance_khr').order('id', { ascending: false })
    ]);

    var unpaids = unpaidRes.data || [];
    var settles = settleRes.data || [];
    var map = {};

    // ១. បូកជើងទឹកដកថ្មីដែលមិនទាន់ទូទាត់ (រួមទាំង Walk-in & ភ្ញៀវនៅកន្លែងមានឈ្មោះ ដោយដកប្រាក់បង់មុនចេញ)
    unpaids.forEach(function(u) {
      var c = (u.customer_name || "").trim();
      if (c) {
        var tot = parseFloat(u.total || 0);
        var paidPart = parseFloat(u.paid_khr || 0);
        var remainUnpaid = Math.max(0, tot - paidPart);
        if (remainUnpaid > 0) {
          map[c] = (map[c] || 0) + remainUnpaid;
        }
      }
    });

    // ២. បូកបន្ថែមបំណុលចាស់នៅសល់ចុងក្រោយបំផុតរបស់ម៉ូយម្នាក់ៗ (balance_khr)
    var latestSeen = {};
    settles.forEach(function(s) {
      var c = (s.customer_name || "").trim();
      if (c && !latestSeen[c]) {
        latestSeen[c] = true;
        var oldBal = parseFloat(s.balance_khr || 0);
        if (oldBal > 0) {
          map[c] = (map[c] || 0) + oldBal;
        }
      }
    });;

    var grandTotal = 0;
    allDebtorsCache = [];
    for (var k in map) {
      if (map[k] > 0) {
        allDebtorsCache.push({ name: k, total: map[k] });
        grandTotal += map[k];
      }
    }
    allDebtorsCache.sort((a, b) => b.total - a.total);

    var grandEl = document.getElementById('debtorsGrandTotalText');
    if (grandEl) grandEl.innerText = '៛ ' + grandTotal.toLocaleString();
    renderDebtorsCardsUI(allDebtorsCache);
  } catch(e) {
    console.error("Fetch debtors error:", e);
  }
}

function renderDebtorsCardsUI(list) {
  var container = document.getElementById('debtorsCardsContainer');
  if (!container) return;

  if (list.length === 0) {
    container.innerHTML = '<div class="card p-8 text-center text-green-700 font-bold bg-green-50 border border-green-200"><i class="fas fa-check-circle text-2xl mb-2 block"></i> អបអរសាទរ! បច្ចុប្បន្នគ្មានម៉ូយណាជំពាក់ប្រាក់ឡើយ</div>';
    return;
  }

  var html = '';
  list.forEach(function(d) {
    var safeName = String(d.name || '').replace(/\\/g, '\\\\').replace(/'/g, "\\'");
    html += '<div class="card p-4 shadow-md border-l-4 border-red-500 flex justify-between items-center gap-2 mb-0 hover:shadow-lg transition">' +
      '<div class="min-w-0">' +
        '<b class="text-sm font-extrabold text-gray-800 flex items-center gap-1.5 truncate"><i class="fas fa-user-circle text-red-500 shrink-0"></i> ' + d.name + '</b>' +
        '<div class="text-xs font-black text-red-700 mt-1">៛ ' + d.total.toLocaleString() + '</div>' +
      '</div>' +
      '<div class="flex items-center gap-1.5 shrink-0">' +
        '<button onclick="goToStatementFromDebtorReport(\'' + safeName + '\')" class="px-2.5 py-2 bg-blue-50 hover:bg-blue-100 text-blue-800 border border-blue-200 rounded-xl font-bold text-xs shadow-2xs active:scale-95 transition flex items-center gap-1" title="ចេញវិក្កយបត្រ & QR ទារបំណុល"><i class="fas fa-qrcode text-blue-600"></i> QR/វិក្កយបត្រ</button>' +
        '<button onclick="goToSettleCustomerFromReport(\'' + safeName + '\')" class="px-3 py-2 bg-green-600 hover:bg-green-700 text-white rounded-xl font-bold text-xs shadow active:scale-95 transition flex items-center gap-1"><i class="fas fa-calculator"></i> ទូទាត់</button>' +
      '</div>' +
    '</div>';
  });
  container.innerHTML = html;
}

function filterDebtorsCards() {
  var q = (document.getElementById('debtorSearchInp').value || "").toLowerCase().trim();
  var filtered = allDebtorsCache.filter(function(d){ return d.name.toLowerCase().indexOf(q) !== -1; });
  renderDebtorsCardsUI(filtered);
}

function goToSettleCustomerFromReport(name) {
  loadModule('Settlement');
  setTimeout(function() {
    selectCustomerForSettlement(name);
  }, 350);
}

function goToStatementFromDebtorReport(name) {
  loadModule('MonthlyRep');
  setTimeout(function() {
    if (typeof switchRepTab === 'function') switchRepTab('customer');
    var inp = document.getElementById('custSearchInp');
    var sel = document.getElementById('custSelectDropdown');
    if (inp) inp.value = name;
    if (sel) sel.value = name;
    if (typeof fetchFullStatementFromSupabase === 'function') fetchFullStatementFromSupabase();
  }, 150);
}

// ==========================================
// 📦 ៣. របាយការណ៍ស្តុក & ដើមទុន (ពេញអេក្រង់ PC + សមមាត្រលើទូរស័ព្ទ)
// ==========================================
async function renderStockRepModule() {
  var area = document.getElementById('contentArea');
  if (!area) return;

  // 🖥️ ប្រើ w-full max-w-[1600px] ដើម្បីឱ្យពេញអេក្រង់កុំព្យូទ័រស្មើស្អាត
  area.innerHTML = '<div class="w-full max-w-[1600px] mx-auto space-y-3.5 px-1 sm:px-2">' +
    // ក្បាលទំព័រ
    '<div class="bg-white p-3.5 sm:p-4 rounded-2xl border shadow-sm">' +
      '<h2 class="text-base sm:text-lg font-black text-green-900 flex items-center gap-2">' +
        '<i class="fas fa-boxes-stacked text-green-600"></i>' +
        '<span>របាយការណ៍ស្តុក និងដើមទុនក្នុងឃ្លាំង (Stock Report)</span>' +
      '</h2>' +
      '<p class="text-[11px] text-gray-500 mt-0.5">តាមដានដើមទុនសរុប និងចលនាស្តុក Realtime</p>' +
    '</div>' +

    // កាតសង្ខេប ២
    '<div class="grid grid-cols-1 sm:grid-cols-2 gap-3">' +
      '<div class="dash-card border-l-4 border-blue-600 p-3.5 bg-white rounded-2xl">' +
        '<div class="text-gray-500 text-[10px] sm:text-xs font-bold uppercase">តម្លៃដើមទុនក្នុងស្តុកសរុប</div>' +
        '<div id="repStockValuation" class="mt-1 font-black text-blue-900 text-base sm:text-lg">0 ៛</div>' +
      '</div>' +
      '<div class="dash-card border-l-4 border-orange-500 p-3.5 bg-white rounded-2xl">' +
        '<div class="text-gray-500 text-[10px] sm:text-xs font-bold uppercase">ទំនិញជិតអស់ស្តុក</div>' +
        '<div id="repStockAlertCount" class="mt-1 font-black text-orange-700 text-base sm:text-lg">0 មុខ</div>' +
      '</div>' +
    '</div>' +

    // តារាងស្តុកពេញទទឹងអេក្រង់ (Full Width Table)
    '<div class="card p-0 overflow-x-auto max-h-[550px] overflow-y-auto shadow-xl rounded-2xl border border-gray-200 bg-white">' +
      '<table class="w-full text-left text-xs border-collapse">' +
        '<thead class="sticky top-0 bg-gray-100 text-gray-700 font-bold border-b z-10 shadow-xs">' +
          '<tr>' +
            '<th class="p-2.5 sm:p-3 text-center w-14">រូប</th>' +
            '<th class="p-2.5 sm:p-3">ឈ្មោះទំនិញ</th>' +
            '<th class="p-2.5 sm:p-3 text-right">ថ្លៃដើមទិញចូល</th>' +
            '<th class="p-2.5 sm:p-3 text-center">សល់ក្នុងស្តុក</th>' +
            '<th class="p-2.5 sm:p-3 text-right">ដើមទុនសរុប</th>' +
            '<th class="p-2.5 sm:p-3 text-center w-24">ស្ថានភាព</th>' +
          '</tr>' +
        '</thead>' +
        '<tbody id="stockRepTableBody"></tbody>' +
      '</table>' +
    '</div>' +
  '</div>';

  await loadStockRepDataFromSupabase();
}

// 📦 មុខងារគណនារបាយការណ៍ស្តុក & ដើមទុន (គណនាបំប្លែងថ្លៃដើមទិញចូល ฿ និង $ ចេញជាលុយខ្មែរ ៛ ត្រឹមត្រូវ ១០០%)
async function loadStockRepDataFromSupabase() {
  try {
    const { data: prods } = await supabaseClient.from('products').select('*');
    if (!prods) return;

    var rateUSD = (typeof exchangeRateUSD !== 'undefined') ? exchangeRateUSD : 4100;
    var rateTHB = (typeof exchangeRateTHB !== 'undefined') ? exchangeRateTHB : 115;

    var totalValuationKhr = 0;
    var alertCount = 0;
    var tbody = document.getElementById('stockRepTableBody');
    var html = '';

    prods.forEach(function(p) {
      var rawCost = parseFloat(p.cost || 0);
      var stock = parseFloat(p.stock || 0);
      var min = parseFloat(p.min_stock || 5);
      var curr = (p.currency || 'KHR').toUpperCase();

      // 🪙 គណនាថ្លៃដើមទិញចូលចេញជាលុយខ្មែរ (៛) តាមអត្រាប្តូរប្រាក់ជាក់ស្តែង
      var costKhr = rawCost;
      var costDisplay = '-';

      if (rawCost > 0) {
        if (curr === 'USD') {
          costKhr = Math.round(rawCost * rateUSD);
          costDisplay = '$ ' + rawCost.toFixed(2) + ' <small class="text-emerald-700 font-bold block">(≈ ៛ ' + costKhr.toLocaleString() + ')</small>';
        } else if (curr === 'THB') {
          costKhr = Math.round(rawCost * rateTHB);
          costDisplay = '฿ ' + rawCost.toLocaleString() + ' <small class="text-amber-800 font-bold block">(≈ ៛ ' + costKhr.toLocaleString() + ')</small>';
        } else {
          costKhr = Math.round(rawCost);
          costDisplay = '៛ ' + costKhr.toLocaleString();
        }
      }

      // គណនាដើមទុនស្តុកសរុបជាប្រាក់រៀល (៛)
      var lineValuationKhr = (p.type === 'ទិញគេ') ? (costKhr * stock) : 0;
      totalValuationKhr += lineValuationKhr;

      var isLow = (stock <= min);
      if (isLow && p.type === 'ទិញគេ') alertCount++;

      var statusBadge = (p.type === 'ផលិតឯង') ? 
        '<span class="px-2 py-0.5 rounded-full text-[10px] bg-blue-100 text-blue-800 font-bold">ផលិតឯង</span>' : 
        (isLow ? 
          '<span class="px-2 py-0.5 rounded-full text-[10px] bg-red-100 text-red-700 font-bold animate-pulse">ជិតអស់</span>' : 
          '<span class="px-2 py-0.5 rounded-full text-[10px] bg-green-100 text-green-700 font-bold">គ្រប់គ្រាន់</span>');

      html += '<tr class="border-b hover:bg-gray-50">' +
        '<td class="p-2.5"><img src="' + (p.img || 'https://cdn-icons-png.flaticon.com/512/3100/3100566.png') + '" class="w-8 h-8 object-contain rounded border"></td>' +
        '<td class="p-2.5 font-bold text-gray-800">' + p.name + '<br><span class="text-[9px] text-gray-400 font-normal">' + p.type + ' | ' + curr + '</span></td>' +
        '<td class="p-2.5 text-right text-xs leading-tight">' + costDisplay + '</td>' +
        '<td class="p-2.5 text-center font-black ' + (isLow ? 'text-red-600' : 'text-blue-800') + '">' + stock + '</td>' +
        '<td class="p-2.5 text-right font-black text-green-700 text-xs">' + (lineValuationKhr > 0 ? ('៛ ' + lineValuationKhr.toLocaleString()) : '-') + '</td>' +
        '<td class="p-2.5 text-center">' + statusBadge + '</td>' +
      '</tr>';
    });

    // បង្ហាញដើមទុនសរុបជាប្រាក់រៀលខ្មែរ (៛) ត្រឹមត្រូវ ១០០%
    var valEl = document.getElementById('repStockValuation');
    var alertEl = document.getElementById('repStockAlertCount');

    if (valEl) valEl.innerText = '៛ ' + Math.round(totalValuationKhr).toLocaleString();
    if (alertEl) alertEl.innerText = alertCount + ' មុខទំនិញ';
    if (tbody) tbody.innerHTML = html || '<tr><td colspan="6" class="p-4 text-center text-gray-400 italic">គ្មានទំនិញក្នុងស្តុកឡើយ</td></tr>';

  } catch(e) {
    console.error("Stock rep error:", e);
  }
}

// ==========================================================================
// 🏬 មុខងារគ្រប់គ្រងបំណុលជំពាក់ដេប៉ូដៃគូ (កាត់បំណុលតាំងពី Departed & Telegram រាយមុខទំនិញ)
// ==========================================================================
var cachedDepotDebtsBreakdown = {};

// 📥 ១. ទាញយក និងគណនាបំណុលដេប៉ូ (កាត់តាំងពី Departed ឬ Delivered)
async function fetchPartnerDepotDebts() {
  var container = document.getElementById('depotDebtsCardsContainer');
  var grandTotalEl = document.getElementById('depotDebtsGrandTotalText');
  if (!container) return;

  container.innerHTML = '<div class="card text-center py-8 italic text-slate-400 text-xs bg-white"><i class="fas fa-spinner fa-spin mr-1 text-rose-600"></i> កំពុងគណនាបំណុលជំពាក់ដេប៉ូដៃគូ...</div>';

  try {
    if (typeof loadDepotsFromSupabase === 'function') {
      await loadDepotsFromSupabase();
    }
    if (!allProducts || allProducts.length === 0) {
      const { data: prods } = await supabaseClient.from('products').select('*');
      if (prods) allProducts = prods;
    }

    const { data: depotSettings } = await supabaseClient
      .from('settings')
      .select('key, value')
      .like('key', 'DEPOT_%');

    var prodDepotMap = {};
    (depotSettings || []).forEach(function(r) {
      prodDepotMap[r.key.replace('DEPOT_', '')] = r.value;
    });

    // ⚡ កាត់ចូលបំណុលដេប៉ូតាំងពីពេលអ្នកដឹកចុច «ចេញដំណើរ (Departed)» ឬ «ដឹកដល់ (Delivered)»
    const { data: activeOrders, error: ordErr } = await supabaseClient
      .from('orders')
      .select('order_id, items, customer_name, created_at, status')
      .in('status', ['Departed', 'Delivered', 'EnRoute']);

    if (ordErr) throw ordErr;

    const { data: depotExpenses, error: expErr } = await supabaseClient
      .from('expenses')
      .select('amount, note, currency, created_at')
      .eq('category', 'ទូទាត់ថ្លៃដើមដេប៉ូដៃគូ');

    if (expErr) throw expErr;

    var rateUSD = (typeof exchangeRateUSD !== 'undefined') ? exchangeRateUSD : 4100;
    var rateTHB = (typeof exchangeRateTHB !== 'undefined') ? exchangeRateTHB : 115;

    cachedDepotDebtsBreakdown = {};

    (activeOrders || []).forEach(function(ord) {
      var itemParts = String(ord.items || '').split(',');
      itemParts.forEach(function(partStr) {
        var str = partStr.trim();
        if (!str) return;

        var m = str.match(/^(.*)\s+x\s*(\d+(?:\.\d+)?)$/i);
        var rawName = m ? m[1].trim() : str;
        var qty = m ? parseFloat(m[2].trim() || 1) : 1;
        if (isNaN(qty) || qty <= 0) qty = 1;

        var cleanName = rawName
          .replace(/🎁\s*\[Free\]/gi, '')
          .replace(/\[Free\]/gi, '')
          .replace(/\[កាដូថែម Free\]/gi, '')
          .replace(/🛢️/gi, '')
          .trim();

        var matchedProd = (allProducts || []).find(function(p) {
          return p.name.trim().toLowerCase() === cleanName.toLowerCase();
        });

        if (matchedProd) {
          var depotId = prodDepotMap[matchedProd.id] || 'DEPOT_KC';
          var depotObj = (activePartnerDepots || []).find(d => d.id === depotId);

          if (depotObj && !depotObj.isInternal && depotObj.payTerms === 'CREDIT') {
            var rawCost = parseFloat(matchedProd.cost || 0);
            var costCurr = (matchedProd.currency || 'KHR').toUpperCase();
            var costKhr = rawCost;
            if (costCurr === 'USD') costKhr = Math.round(rawCost * rateUSD);
            else if (costCurr === 'THB') costKhr = Math.round(rawCost * rateTHB);

            var lineCost = costKhr * qty;

            if (!cachedDepotDebtsBreakdown[depotId]) {
              cachedDepotDebtsBreakdown[depotId] = {
                depot: depotObj,
                items: [],
                totalSourced: 0,
                totalPaid: 0,
                netDebt: 0
              };
            }

            // 🔒 មិនរក្សាទុកឈ្មោះភ្ញៀវឡើយ ដើម្បីរក្សាការសម្ងាត់
            cachedDepotDebtsBreakdown[depotId].items.push({
              orderId: ord.order_id,
              productName: cleanName,
              qty: qty,
              costKhr: lineCost,
              date: ord.created_at
            });
            cachedDepotDebtsBreakdown[depotId].totalSourced += lineCost;
          }
        }
      });
    });

    (depotExpenses || []).forEach(function(e) {
      var noteText = e.note || '';
      for (var dId in cachedDepotDebtsBreakdown) {
        if (noteText.includes(dId) || noteText.includes(cachedDepotDebtsBreakdown[dId].depot.name)) {
          var amt = parseFloat(e.amount || 0);
          if (e.currency === 'USD') amt = Math.round(amt * rateUSD);
          else if (e.currency === 'THB') amt = Math.round(amt * rateTHB);
          cachedDepotDebtsBreakdown[dId].totalPaid += amt;
        }
      }
    });

    var grandTotalDepotDebt = 0;
    var listForUI = [];

    for (var dKey in cachedDepotDebtsBreakdown) {
      var info = cachedDepotDebtsBreakdown[dKey];
      var remaining = Math.max(0, info.totalSourced - info.totalPaid);
      info.netDebt = remaining;
      grandTotalDepotDebt += remaining;

      if (remaining > 0) {
        listForUI.push(info);
      }
    }

    if (grandTotalEl) {
      grandTotalEl.innerText = '៛ ' + grandTotalDepotDebt.toLocaleString();
    }

    renderDepotDebtsCardsUI(listForUI);

  } catch(err) {
    container.innerHTML = '<div class="p-4 text-center text-red-500 font-bold text-xs bg-white">កំហុសគណនាបំណុលដេប៉ូ៖ ' + err.message + '</div>';
  }
}

// 📋 ២. បង្ហាញកាតដេប៉ូ និងភ្ជាប់ប៊ូតុង Telegram ផ្ទៀងផ្ទាត់
function renderDepotDebtsCardsUI(list) {
  var container = document.getElementById('depotDebtsCardsContainer');
  if (!container) return;

  if (list.length === 0) {
    container.innerHTML = '<div class="card p-8 text-center text-emerald-700 font-bold bg-emerald-50 border border-emerald-200 rounded-3xl space-y-2 col-span-full">' +
      '<div class="w-14 h-14 mx-auto rounded-2xl bg-emerald-100 text-emerald-600 flex items-center justify-center text-2xl shadow-inner"><i class="fas fa-circle-check"></i></div>' +
      '<b class="text-slate-800 text-sm block">អបអរសាទរ! យើងគ្មានជំពាក់ប្រាក់ថ្លៃដើមដេប៉ូដៃគូណាមួយឡើយ</b>' +
      '<p class="text-xs text-slate-400">រាល់ទំនិញដែលដកជំពាក់ពីដេប៉ូនានា ត្រូវបានទូទាត់សងរួចរាល់ទាំងអស់។</p>' +
    '</div>';
    return;
  }

  var html = '';
  list.forEach(function(info) {
    var d = info.depot;
    var cleanPhone = String(d.phone || '').replace(/[^0-9]/g, '');
    var safeDepotName = String(d.name || '').replace(/'/g, "\\'");

    html += '<div class="card p-4 shadow-md border-l-4 border-rose-500 bg-white rounded-2xl space-y-3 mb-0 hover:shadow-lg transition">' +
      '<div class="flex justify-between items-start border-b border-slate-100 pb-2.5">' +
        '<div>' +
          '<b class="text-sm font-black text-slate-900 flex items-center gap-1.5"><i class="fas fa-shop-lock text-rose-600"></i> ' + d.name + '</b>' +
          '<div class="text-[10px] text-slate-500 font-bold mt-0.5">' +
            (d.phone ? ('📞 ' + d.phone) : '') +
            (d.location ? (' | 📍 ' + d.location) : '') +
          '</div>' +
        '</div>' +
        '<div class="text-right">' +
          '<span class="text-[10px] font-bold text-slate-400 block uppercase">បំណុលត្រូវសង</span>' +
          '<b class="text-base sm:text-lg font-black text-rose-700">៛ ' + info.netDebt.toLocaleString() + '</b>' +
        '</div>' +
      '</div>' +

      '<div class="p-2.5 bg-rose-50/60 rounded-xl border border-rose-200 text-xs space-y-1 text-slate-700">' +
        '<div class="flex justify-between"><span>ថ្លៃដើមទំនិញបានដកសរុប (+)៖</span><b>៛ ' + info.totalSourced.toLocaleString() + '</b></div>' +
        '<div class="flex justify-between text-emerald-800"><span>ប្រាក់បានសងដេប៉ូរួច (-)៖</span><b>-៛ ' + info.totalPaid.toLocaleString() + '</b></div>' +
        '<div class="flex justify-between text-rose-950 font-black border-t border-rose-200 pt-1"><span>បំណុលនៅសល់ (=)៖</span><span class="text-rose-700">៛ ' + info.netDebt.toLocaleString() + '</span></div>' +
      '</div>' +

      '<div class="flex flex-wrap items-center justify-between gap-1.5 pt-0.5 text-xs">' +
        '<div class="flex items-center gap-1.5">' +
          (cleanPhone ? '<a href="tel:' + cleanPhone + '" class="px-2.5 py-1.5 bg-green-50 hover:bg-green-100 text-green-800 border border-green-200 rounded-xl font-bold flex items-center gap-1 shadow-2xs active:scale-95 transition" style="text-decoration:none;"><i class="fas fa-phone text-green-600"></i> ខលដេប៉ូ</a>' : '') +
          
          // 💬 ប៊ូតុង Telegram ផ្ញើតារាងរាយមុខទំនិញលម្អិតទៅដេប៉ូ
          '<button type="button" onclick="sendDepotStatementTelegram(\'' + d.id + '\')" class="px-2.5 py-1.5 bg-sky-50 hover:bg-sky-100 text-sky-900 border border-sky-300 rounded-xl font-bold flex items-center gap-1 shadow-2xs active:scale-95 transition" title="ផ្ញើតារាងរាយមុខទំនិញទៅ Telegram ម្ចាស់ដេប៉ូ">' +
            '<i class="fab fa-telegram text-sky-600"></i> Telegram' +
          '</button>' +

          '<button type="button" onclick="openDepotDebtBreakdownModal(\'' + d.id + '\')" class="px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-bold border shadow-2xs active:scale-95 transition flex items-center gap-1"><i class="fas fa-list-ul"></i> មើលមុខទំនិញ</button>' +
        '</div>' +

        '<button type="button" onclick="settleDepotDebtAction(\'' + d.id + '\', ' + info.netDebt + ', \'' + safeDepotName + '\')" class="px-3.5 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl font-black shadow-xs flex items-center gap-1 active:scale-95 transition">' +
          '<i class="fas fa-hand-holding-dollar text-xs"></i> ទូទាត់សងដេប៉ូ' +
        '</button>' +
      '</div>' +
    '</div>';
  });

  container.innerHTML = html;
}

// 💬 ៣. មុខងារបង្កើតសារ Telegram ទី ២ (រាយមុខទំនិញលម្អិត ១ ជួរៗ គ្មានឈ្មោះភ្ញៀវ & ឱ្យគេផ្ទៀងផ្ទាត់សិន)
function sendDepotStatementTelegram(depotId) {
  var info = cachedDepotDebtsBreakdown[depotId];
  if (!info) return;

  var d = info.depot;
  var cleanPhone = String(d.phone || '').replace(/[^0-9]/g, '');
  if (!cleanPhone) {
    if (typeof kcAlert === 'function') {
      kcAlert({ title: "ខ្វះលេខទូរស័ព្ទ", message: "ដេប៉ូនេះមិនមានលេខទូរស័ព្ទសម្រាប់ Telegram ឡើយ!", type: "warning" });
    } else {
      showToast("ដេប៉ូនេះមិនមានលេខទូរស័ព្ទឡើយ!", "error");
    }
    return;
  }

  var intlPhone = cleanPhone.startsWith('0') ? ('855' + cleanPhone.substring(1)) : ('855' + cleanPhone);
  var dateKhNow = new Date().toLocaleDateString('km-KH');

  var itemsLines = '';
  info.items.forEach(function(itm, idx) {
    var dateStr = new Date(itm.date).toLocaleString('km-KH', { 
      timeZone: 'Asia/Phnom_Penh', 
      dateStyle: 'short', 
      timeStyle: 'short' 
    });
    // 🔒 រាយ ១ ជួរៗ មានម៉ោង និងកូដ Order តែគ្មានឈ្មោះភ្ញៀវឡើយ
    itemsLines += (idx + 1) + ". " + itm.productName + " x " + itm.qty + " = ៛ " + Number(itm.costKhr).toLocaleString() + "\n" +
                  "    (កូដ: " + itm.orderId + " | ម៉ោង: " + dateStr + ")\n";
  });

  var tgMsg = "🏢 [KC WATER - តារាងផ្ទៀងផ្ទាត់ថ្លៃដើមទំនិញដេប៉ូ]\n" +
              "🏪 ដេប៉ូ៖ " + d.name + "\n" +
              "📅 កាលបរិច្ឆេទ៖ " + dateKhNow + "\n" +
              "━━━━━━━━━━━━━━━━━━━━\n" +
              "📦 បញ្ជីមុខទំនិញដែលបានដក (រាយលម្អិតតាមជើង)៖\n" +
              (itemsLines || "គ្មានមុខទំនិញ\n") +
              "━━━━━━━━━━━━━━━━━━━━\n" +
              "💰 សរុបថ្លៃដើមទំនិញបានដក (+)៖ ៛ " + Number(info.totalSourced).toLocaleString() + "\n" +
              "💵 ប្រាក់បានសងពីមុន (-)៖ -៛ " + Number(info.totalPaid).toLocaleString() + "\n" +
              "🔴 បំណុលនៅសល់ជាក់ស្ដែង (=)៖ ៛ " + Number(info.netDebt).toLocaleString() + "\n" +
              "━━━━━━━━━━━━━━━━━━━━\n" +
              "👉 សូមបងជួយពិនិត្យផ្ទៀងផ្ទាត់បញ្ជីទំនិញខាងលើ! សូមអរគុណ 🙏";

  var tgUrl = "https://t.me/+" + intlPhone + "?text=" + encodeURIComponent(tgMsg);
  window.open(tgUrl, '_blank');
}

// 🔍 ៤. ផ្ទាំង Pop-up មើលមុខទំនិញដែលបានដក (លុបឈ្មោះភ្ញៀវចេញ)
function openDepotDebtBreakdownModal(depotId) {
  var info = cachedDepotDebtsBreakdown[depotId];
  if (!info) return;

  var existing = document.getElementById('depotBreakdownModal');
  if (existing) existing.remove();

  var rowsHtml = '';
  info.items.forEach(function(itm, idx) {
    var dateStr = new Date(itm.date).toLocaleString('km-KH', { 
      timeZone: 'Asia/Phnom_Penh', 
      dateStyle: 'short', 
      timeStyle: 'short' 
    });
    // 🔒 បង្ហាញកូដ Order តែគ្មានឈ្មោះភ្ញៀវឡើយ
    rowsHtml += '<tr class="border-b text-xs">' +
      '<td class="p-2 text-center text-[10px]">' + (idx + 1) + '</td>' +
      '<td class="p-2 text-[10px] text-slate-500 whitespace-nowrap">' + dateStr + '</td>' +
      '<td class="p-2 font-bold text-slate-800">' + itm.productName + '<br><small class="text-slate-400 font-normal">កូដ: ' + itm.orderId + '</small></td>' +
      '<td class="p-2 text-center font-bold text-blue-700">' + itm.qty + '</td>' +
      '<td class="p-2 text-right font-black text-rose-700 whitespace-nowrap">៛ ' + itm.costKhr.toLocaleString() + '</td>' +
    '</tr>';
  });

  var modalHtml = '<div id="depotBreakdownModal" class="fixed inset-0 z-[8000] flex items-center justify-center p-3 sm:p-4 overflow-y-auto">' +
    '<div class="fixed inset-0 bg-slate-950/70 backdrop-blur-xs" onclick="document.getElementById(\'depotBreakdownModal\').remove()"></div>' +
    '<div class="bg-white rounded-3xl shadow-2xl z-10 w-full max-w-md p-5 space-y-3.5 text-center relative border border-slate-100 animate-in zoom-in-95 duration-200 my-auto max-h-[90dvh] flex flex-col">' +
      '<div class="flex justify-between items-center border-b pb-2">' +
        '<div class="text-left">' +
          '<h3 class="font-black text-slate-900 text-sm flex items-center gap-1.5"><i class="fas fa-boxes-stacked text-rose-600"></i> ទំនិញដកពី [' + info.depot.name + ']</h3>' +
          '<p class="text-[10px] text-slate-500 font-bold mt-0.5">បញ្ជីទំនិញដែលបានដកជំពាក់កន្លងមក</p>' +
        '</div>' +
        '<button type="button" onclick="document.getElementById(\'depotBreakdownModal\').remove()" class="text-slate-400 hover:text-slate-700 text-lg font-bold">&times;</button>' +
      '</div>' +
      '<div class="flex-1 overflow-y-auto rounded-2xl border border-slate-200">' +
        '<table class="w-full text-left text-xs border-collapse"><thead class="sticky top-0 bg-slate-100 text-slate-700 font-bold border-b"><tr><th class="p-2 text-center w-8">ល.រ</th><th class="p-2 text-[10px]">កាលបរិច្ឆេទ</th><th class="p-2">ទំនិញ</th><th class="p-2 text-center">ចំនួន</th><th class="p-2 text-right">ថ្លៃដើម</th></tr></thead><tbody>' + (rowsHtml || '<tr><td colspan="5" class="p-4 text-center text-slate-400 italic">គ្មានទំនិញ</td></tr>') + '</tbody></table>' +
      '</div>' +
      '<button type="button" onclick="document.getElementById(\'depotBreakdownModal\').remove()" class="w-full py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-xs transition">បិទ</button>' +
    '</div>' +
  '</div>';

  document.body.insertAdjacentHTML('beforeend', modalHtml);
}


// 💵 ៤. មុខងារទូទាត់សងដេប៉ូដៃគូ (កត់ត្រាចូល Expenses & ផ្ញើ Telegram)
async function settleDepotDebtAction(depotId, remainingDebt, depotName) {
  if (remainingDebt <= 0) {
    if (typeof kcAlert === 'function') {
      await kcAlert({ title: "គ្មានបំណុល", message: "អ្នកមិនមានជំពាក់ប្រាក់ដេប៉ូ [" + depotName + "] ឡើយ!", type: "info" });
    }
    return;
  }

  // ក. ប្រើ kcPrompt សួរចំនួនប្រាក់ដែលបានសងដេប៉ូជាក់ស្តែង
  var val = await kcPrompt({
    title: "ទូទាត់សងដេប៉ូ៖ " + depotName,
    message: "បំណុលនៅជំពាក់ដេប៉ូសរុប៖ ៛ " + Number(remainingDebt).toLocaleString() + "\nសូមបញ្ចូលចំនួនទឹកប្រាក់ដែលត្រូវសងដេប៉ូ (៛)៖",
    defaultValue: remainingDebt,
    confirmText: "យល់ព្រមសង",
    inputType: "number"
  });

  if (val === null || val === "") return;
  var paidAmount = parseFloat(val);
  if (isNaN(paidAmount) || paidAmount <= 0) {
    showToast("សូមបញ្ចូលចំនួនទឹកប្រាក់ធំជាង ០!", "error");
    return;
  }

  // ខ. បញ្ជាក់ការទូទាត់តាម kcConfirm
  var ok = await kcConfirm({
    title: "បញ្ជាក់ការសងប្រាក់ដេប៉ូ",
    message: "តើអ្នកពិតជាបានប្រគល់ប្រាក់ចំនួន ៛ " + Number(paidAmount).toLocaleString() + " ទៅកាន់ [" + depotName + "] រួចរាល់មែនទេ? ប្រព័ន្ធនឹងកត់ត្រាចូលតារាងចំណាយ (Expenses) ស្វ័យប្រវត្តិ។",
    type: "info",
    confirmText: "យល់ព្រមទូទាត់"
  });

  if (!ok) return;

  try {
    // គ. កត់ត្រាចូលតារាង Expenses ក្នុង Supabase
    const { error: insErr } = await supabaseClient
      .from('expenses')
      .insert([{
        expense_id: "EXP-DEPOT-" + Date.now(),
        category: "ទូទាត់ថ្លៃដើមដេប៉ូដៃគូ",
        amount: paidAmount,
        currency: "KHR",
        note: "ទូទាត់ថ្លៃដើមជំពាក់ដេប៉ូ៖ " + depotName + " [ID: " + depotId + "]",
        admin_name: currentUser.fullName || "Admin"
      }]);

    if (insErr) throw insErr;

    // ឃ. ផ្ញើសារដំណឹង Telegram ទៅកាន់ថៅកែ
    try {
      var timeKhNow = new Date().toLocaleString('km-KH', { 
        timeZone: 'Asia/Phnom_Penh', 
        dateStyle: 'short', 
        timeStyle: 'short' 
      });

      var tgMsg = "🏬 <b>[KC WATER - ទូទាត់ថ្លៃដើមសងដេប៉ូដៃគូរួចរាល់]</b>\n\n" +
                  "🏢 <b>ដេប៉ូដៃគូ៖</b> <b>" + depotName + "</b>\n" +
                  "💰 <b>ប្រាក់បានសង៖</b> <b>៛ " + Number(paidAmount).toLocaleString() + "</b>\n" +
                  "✍️ <b>អ្នកកត់ត្រា៖</b> " + (currentUser.fullName || "Admin") + "\n" +
                  "🕒 <b>ម៉ោង៖</b> " + timeKhNow;

      if (typeof sendTelegramAlert === 'function') {
        sendTelegramAlert(tgMsg);
      }
    } catch(tgE) {}

    // ង. រៀបចំសារ និងបង្ហាញផ្ទាំងជូនដំណឹង + ប៊ូតុងផ្ញើ Telegram ទៅម្ចាស់ដេប៉ូផ្ទាល់
    var info = (typeof cachedDepotDebtsBreakdown !== 'undefined' && cachedDepotDebtsBreakdown[depotId]) ? cachedDepotDebtsBreakdown[depotId] : null;
    var depotObj = (info && info.depot) ? info.depot : ((typeof activePartnerDepots !== 'undefined') ? activePartnerDepots.find(function(x) { return x.id === depotId; }) : null);
    var cleanDepotPhone = depotObj ? String(depotObj.phone || '').replace(/[^0-9]/g, '') : '';
    var newRemainingDebt = Math.max(0, parseFloat(remainingDebt || 0) - paidAmount);

    if (cleanDepotPhone && typeof kcConfirm === 'function') {
      var dateKhDepot = new Date().toLocaleString('km-KH', {
        timeZone: 'Asia/Phnom_Penh',
        dateStyle: 'short',
        timeStyle: 'short'
      });
      var depotOwnerTgMsg = "💵 [KC WATER - ជូនដំណឹងការទូទាត់ប្រាក់រួចរាល់]\n" +
                            "🏪 ដេប៉ូ៖ " + depotName + "\n" +
                            "🕒 ម៉ោង៖ " + dateKhDepot + "\n" +
                            "━━━━━━━━━━━━━━━━━━━━\n" +
                            "📌 បំណុលមុនទូទាត់៖ ៛ " + Number(remainingDebt).toLocaleString() + "\n" +
                            "✅ ប្រាក់បានទូទាត់សងលើកនេះ៖ ៛ " + Number(paidAmount).toLocaleString() + "\n" +
                            (newRemainingDebt > 0
                              ? ("🔴 បំណុលនៅសល់៖ ៛ " + Number(newRemainingDebt).toLocaleString() + "\n")
                              : "🎉 ស្ថានភាព៖ ទូទាត់ដាច់រួចរាល់ (សល់ 0 ៛) ✅\n") +
                            "━━━━━━━━━━━━━━━━━━━━\n" +
                            "✍️ អ្នកទូទាត់៖ " + (currentUser.fullName || "Admin") + "\n" +
                            "🙏 សូមបងជួយពិនិត្យទទួលប្រាក់ផង អរគុណ!";

      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(depotOwnerTgMsg);
        }
      } catch(cErr) {}

      var sendTgToDepot = await kcConfirm({
        title: "ទូទាត់ជោគជ័យ! 🎉",
        message: "បានកត់ត្រាការសងប្រាក់ចំនួន ៛ " + Number(paidAmount).toLocaleString() + " ជូនដេប៉ូ [" + depotName + "] រួចរាល់!" + (newRemainingDebt > 0 ? ("\n🔴 បំណុលនៅសល់៖ ៛ " + Number(newRemainingDebt).toLocaleString()) : "\n✅ ទូទាត់ដាច់រួចរាល់ (សល់ 0 ៛)") + "\n\n📲 តើអ្នកចង់បើក Telegram ផ្ញើដំណឹងទូទាត់នេះទៅម្ចាស់ដេប៉ូ (" + depotObj.phone + ") ឥឡូវនេះទេ?",
        type: "success",
        confirmText: "📲 ផ្ញើ Telegram ប្រាប់ម្ចាស់ដេប៉ូ",
        cancelText: "រួចរាល់ (បិទ)"
      });

      if (sendTgToDepot) {
        var intlDepotPhone = cleanDepotPhone.startsWith('0')
          ? ('855' + cleanDepotPhone.substring(1))
          : (cleanDepotPhone.startsWith('855') ? cleanDepotPhone : ('855' + cleanDepotPhone));
        var tgDirectUrl = "https://t.me/+" + intlDepotPhone + "?text=" + encodeURIComponent(depotOwnerTgMsg);
        var tgAppScheme = "tg://resolve?phone=" + intlDepotPhone + "&text=" + encodeURIComponent(depotOwnerTgMsg);
        var win = window.open(tgDirectUrl, '_blank');
        if (!win || win.closed || typeof win.closed === 'undefined') {
          window.location.href = tgAppScheme;
        }
        showToast("កំពុងបើក Telegram ទៅកាន់ម្ចាស់ដេប៉ូ " + depotObj.phone + "...", "info");
      }
    } else if (typeof kcAlert === 'function') {
      await kcAlert({
        title: "ទូទាត់ជោគជ័យ! 🎉",
        message: "បានកត់ត្រាការសងប្រាក់ចំនួន ៛ " + Number(paidAmount).toLocaleString() + " ជូនដេប៉ូ [" + depotName + "] ចូលក្នុងបញ្ជីចំណាយរួចរាល់!",
        type: "success"
      });
    } else {
      showToast("បានទូទាត់សងដេប៉ូជោគជ័យ!", "success");
    }

    // ច. ទាញទិន្នន័យបញ្ជីជំពាក់ឡើងវិញភ្លាមៗ
    fetchPartnerDepotDebts();

  } catch(err) {
    if (typeof kcAlert === 'function') {
      await kcAlert({ title: "កំហុស", message: err.message, type: "danger" });
    } else {
      showToast("កំហុស៖ " + err.message, "error");
    }
  }
}
