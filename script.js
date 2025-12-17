let users = JSON.parse(localStorage.getItem('km_users')) || [];
let applications = JSON.parse(localStorage.getItem('km_apps')) || [];
let credits = JSON.parse(localStorage.getItem('km_credits')) || [];
// ===== ADMIN DASHBOARD STATISTIKA =====

// Kechiktirilgan kreditlar soni
const lateCreditsCount = credits.filter(c => c.paidMonths < c.months).length;

// HTML ga chiqarish
const lateCreditsEl = document.getElementById('lateCredits');
if (lateCreditsEl) {
  lateCreditsEl.innerText = lateCreditsCount;
}

let notifications = JSON.parse(localStorage.getItem('km_notifs')) || {};
let chatMessages = JSON.parse(localStorage.getItem('km_chat')) || {};
let payments = JSON.parse(localStorage.getItem('km_payments')) || [];
let currentUser = null;

// Default foydalanuvchilar
if (users.length === 0) {
  users = [
    { username: "admin", password: "123", fullName: "Administrator", role: "admin" },
    { username: "client", password: "123", fullName: "Ali Valiev", role: "client" }
  ];
  localStorage.setItem('km_users', JSON.stringify(users));
}

// Login/Ro'yxatdan o'tish toggle
document.getElementById('toggleLink').onclick = () => {
  const isLogin = document.getElementById('authBtn').textContent === 'Kirish';
  document.getElementById('fullNameGroup').style.display = isLogin ? 'block' : 'none';
  document.getElementById('authBtn').textContent = isLogin ? "Ro'yxatdan o'tish" : "Kirish";
  document.getElementById('toggleLink').textContent = isLogin ? "Kirish" : "Ro'yxatdan o'tish";
};

// Kirish va ro'yxatdan o'tish
document.getElementById('authBtn').onclick = () => {
  const u = document.getElementById('username').value.trim();
  const p = document.getElementById('password').value.trim();
  if (!u || !p) return alert("Login va parol kiriting!");

  if (document.getElementById('authBtn').textContent.includes('Kirish')) {
    const user = users.find(x => x.username === u && x.password === p);
    if (user) {
      sessionStorage.setItem('km_user', JSON.stringify(user));
      location.reload();
    } else {
      alert("Login yoki parol xato!");
    }
  } else {
    const name = document.getElementById('fullName').value.trim();
    if (!name) return alert("Ism familya kiriting!");
    if (users.some(x => x.username === u)) return alert("Bu login band!");
    users.push({ username: u, password: p, fullName: name, role: "client" });
    localStorage.setItem('km_users', JSON.stringify(users));
    alert("Muvaffaqiyatli ro'yxatdan o'tdingiz!");
    document.getElementById('toggleLink').click();
    updateAdminStats();
  }
};

// Dashboard yuklanishi
currentUser = JSON.parse(sessionStorage.getItem('km_user'));
if (currentUser) {
  document.getElementById('authPage').style.display = 'none';
  document.getElementById('dashboard').style.display = 'block';
  document.getElementById('adminPayments').style.display = 'flex';
  document.getElementById('welcomeUser').textContent = currentUser.fullName;

  // Rolga qarab menyular
  if (currentUser.role === 'admin') {
    ['adminPending', 'adminRemind', 'adminChat', 'adminDirect', 'adminActive', 'adminPaymentHistory','adminPayments'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.style.display = 'flex';
    });
    document.querySelector('[data-section="apply"]').style.display = 'none';
    document.querySelector('[data-section="chat"]').style.display = 'none';
    document.querySelector('[data-section="payments"]').style.display = 'none';
    document.querySelector('[data-section="mycredits"]')?.style.setProperty('display', 'none');
  document.querySelector('[data-section="notifications"]')?.style.setProperty('display', 'none');
    document.getElementById('totalClientsCard').style.display = 'block';
    document.getElementById('todayIncomeCard').style.display = 'block';
    document.getElementById('lateCreditsCard').style.display = 'block';
    document.getElementById('totalIncomeCard').style.display = 'block';
    loadRemindClients();
    loadChatClients();
    // Jami mijozlar
    document.getElementById('totalClients').innerText = users.filter(u => u.role === 'client').length;

    // Bugungi tushum
    const today = new Date().toLocaleDateString('uz-UZ');
    const todayIncome = payments
      .filter(p => p.date === today)
      .reduce((sum, p) => sum + p.amount, 0);
    document.getElementById('todayIncome').innerText = todayIncome.toLocaleString() + " so‘m";

    // Kechiktirilgan to‘lovlar (to‘lanmagan oylar bor)
    const lateCredits = credits.filter(c => c.paidMonths < c.months).length;
    document.getElementById('lateCredits').innerText = lateCredits;

    // Umumiy tushum
    const totalIncome = payments.reduce((sum, p) => sum + p.amount, 0);
    document.getElementById('totalIncome').innerText = totalIncome.toLocaleString() + " so‘m";
  } else {
    ['adminPending', 'adminRemind', 'adminChat', 'adminDirect', 'adminActive', 'adminPaymentHistory','adminPayments'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.style.display = 'none';
    });
  }

  // Navigatsiya — hammasi yuklanadi
  document.querySelectorAll('.nav-item').forEach(item => {
    item.onclick = () => {
      document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
      item.classList.add('active');
      document.querySelectorAll('.section').forEach(s => s.classList.remove('active'));
      const sectionId = item.dataset.section;
      const section = document.getElementById(sectionId);
      if (section) section.classList.add('active');

      // Bo'limlarni yuklash
      if (sectionId === 'home') loadHome();
      if (sectionId === 'mycredits') loadMyCredits();
      if (sectionId === 'pending') loadPending();
      if (sectionId === 'active') {
  showCredits('all'); // Barchasini ko‘rsatish
}
      if (sectionId === 'chat') loadChat();
      if (sectionId === 'notifications') loadNotifications();
      if (sectionId === 'payments') loadPayments();
      if (sectionId === 'paymenthistory') loadPaymentHistory();
      if (sectionId === 'remind') loadRemindClients();
      if (sectionId === 'adminpayments') loadAdminPaymentClients();
      if (sectionId === 'adminchat') loadChatClients();
          if (sectionId === 'adminpayments') {
      if (currentUser.role === 'admin') {
        loadAdminPaymentClients();
      }
    }
    };
  });

  loadHome();
  updateNotifBadge();
}

// === FUNKSIYALAR ===

function loadHome() {
  const myCredits = credits.filter(c => c.clientId === currentUser.username);

  // Umumiy qarz (hamma uchun hisoblanadi)
  const totalDebt = myCredits.reduce((sum, c) => {
    const monthly = Math.round(c.amount / c.months);
    const paid = monthly * c.paidMonths;
    return sum + (c.amount - paid);
  }, 0);
  const totalDebtEl = document.getElementById('totalDebt');
  if (totalDebtEl) totalDebtEl.textContent = totalDebt.toLocaleString() + " so‘m";

  // Admin bo‘lsa — admin statistikasi
  if (currentUser.role === 'admin') {
    updateAdminStats();
    return;
  }

  // MIJOZ UCHUN — qolgan kartochkalarni to‘ldirish
  if (myCredits.length === 0) {
    const nextPaymentDateEl = document.getElementById('nextPaymentDate');
    if (nextPaymentDateEl) nextPaymentDateEl.innerText = '—';
    const nextMonthlyPaymentEl = document.getElementById('nextMonthlyPayment');
    if (nextMonthlyPaymentEl) nextMonthlyPaymentEl.innerText = '0 so‘m';
    const paidMonthsProgressEl = document.getElementById('paidMonthsProgress');
    if (paidMonthsProgressEl) paidMonthsProgressEl.innerText = '0 / 0';
    const paidMonthsBar = document.getElementById('paidMonthsBar');
    if (paidMonthsBar) paidMonthsBar.style.width = '0%';
    const totalPaidAmountEl = document.getElementById('totalPaidAmount');
    if (totalPaidAmountEl) totalPaidAmountEl.innerText = '0 so‘m';
    return;
  }

  const activeCredit = myCredits.find(c => c.paidMonths < c.months) || myCredits[0];
  const monthly = Math.round(activeCredit.amount / activeCredit.months);

  // Keyingi to‘lov sanasi
  const startDate = new Date(activeCredit.startDate);
  const nextMonthIndex = startDate.getMonth() + activeCredit.paidMonths + 1;
  const nextYear = startDate.getFullYear() + Math.floor(nextMonthIndex / 12);
  const nextMonth = nextMonthIndex % 12;
  const nextPaymentDate = new Date(nextYear, nextMonth, 5);

  const nextPaymentDateEl = document.getElementById('nextPaymentDate');
  if (nextPaymentDateEl) nextPaymentDateEl.innerText = nextPaymentDate.toLocaleDateString('uz-UZ');

  const nextMonthlyPaymentEl = document.getElementById('nextMonthlyPayment');
  if (nextMonthlyPaymentEl) nextMonthlyPaymentEl.innerText = monthly.toLocaleString() + " so‘m";

  // Progress
  const progress = (activeCredit.paidMonths / activeCredit.months) * 100;
  const paidMonthsProgressEl = document.getElementById('paidMonthsProgress');
  if (paidMonthsProgressEl) paidMonthsProgressEl.innerText = `${activeCredit.paidMonths} / ${activeCredit.months}`;
  const paidMonthsBar = document.getElementById('paidMonthsBar');
  if (paidMonthsBar) paidMonthsBar.style.width = progress + '%';

  // Jami to‘langan
  const totalPaid = monthly * activeCredit.paidMonths;
  const totalPaidAmountEl = document.getElementById('totalPaidAmount');
  if (totalPaidAmountEl) totalPaidAmountEl.innerText = totalPaid.toLocaleString() + " so‘m";
}

function submitApplication() {
  const amount = +document.getElementById('applyAmount').value;
  const months = +document.getElementById('applyMonths').value;
  const purpose = document.getElementById('applyPurpose').value.trim() || "Kredit";
  if (!amount || !months) return alert("Summa va muddatni kiriting!");

  const newApp = {
    id: applications.length ? Math.max(...applications.map(a => a.id)) + 1 : 1,
    clientId: currentUser.username,
    amount, months, purpose,
    status: "pending",
    date: new Date().toLocaleDateString('uz-UZ')
  };
  applications.push(newApp);
  localStorage.setItem('km_apps', JSON.stringify(applications));
  alert("Ariza muvaffaqiyatli yuborildi!");
  document.getElementById('applyAmount').value = '';
  document.getElementById('applyMonths').value = '';
  document.getElementById('applyPurpose').value = '';
}


function loadPending() {
  const tbody = document.querySelector('#pendingTable tbody');
  tbody.innerHTML = '';
  applications.filter(a => a.status === 'pending').forEach(a => {
    const client = users.find(u => u.username === a.clientId);
    tbody.innerHTML += `<tr><td>${a.id}</td><td>${client?.fullName || a.clientId}</td><td>${a.amount.toLocaleString()}</td><td>${a.months}</td><td>${a.purpose}</td><td>${a.date}</td><td><button class="btn-small btn-success" onclick="approveApp(${a.id})">Qabul</button> <button class="btn-small btn-danger" onclick="rejectApp(${a.id})">Rad etish</button></td></tr>`;
  });
}

function approveApp(id) {
  const app = applications.find(a => a.id === id);
  if (!app) return;
  app.status = "approved";
  const newCredit = {
    id: credits.length ? Math.max(...credits.map(c => c.id)) + 1 : 1,
    clientId: app.clientId,
    amount: app.amount,
    months: app.months,
    startDate: new Date().toISOString().split('T')[0],
    paidMonths: 0
  };
  credits.push(newCredit);
  localStorage.setItem('km_apps', JSON.stringify(applications));
  localStorage.setItem('km_credits', JSON.stringify(credits));
  alert("Ariza tasdiqlandi!");
  loadPending();
  updateAdminStats();
}

function rejectApp(id) {
  const app = applications.find(a => a.id === id);
  if (app) app.status = "rejected";
  localStorage.setItem('km_apps', JSON.stringify(applications));
  alert("Ariza rad etildi!");
  loadPending();
}

function loadMyCredits() {
  const container = document.getElementById('myCreditsList');
  container.innerHTML = '';
  const myCredits = credits.filter(cr => cr.clientId === currentUser.username);
  if (myCredits.length === 0) {
    container.innerHTML = '<p style="text-align:center; color:#888;">Hozircha kredit yo‘q</p>';
    return;
  }
  myCredits.forEach(cr => {
    const monthly = Math.round(cr.amount / cr.months);
    const remaining = cr.amount - (monthly * cr.paidMonths);
    container.innerHTML += `   

      
    
      <div class="card">
        <h3>Kredit #${cr.id}</h3>
        <p><strong>Summa:</strong> ${cr.amount.toLocaleString()} so‘m</p>
        <p><strong>Muddat:</strong> ${cr.months} oy (${cr.paidMonths} oy to‘landi)</p>
        <p><strong>Qolgan qarz:</strong> <span style="color:#ef4444; font-weight:700;">${remaining.toLocaleString()} so‘m</span></p>
        <p><strong>Oylik to‘lov:</strong> ${monthly.toLocaleString()} so‘m</p>
        <button class="btn-full" style="background:#6366f1; margin-top:15px;" onclick="generateContract(${cr.id})">
          <i class="fas fa-file-contract"></i> Shartnoma PDF chiqarish
        </button>
      </div>`;
  });
}

function loadActiveCredits(searchQuery = '') {
  log('loadActiveCredits() chaqirildi');
  const container = document.getElementById('activeCreditsList');
  if (!container) return;
  container.innerHTML = '';

  let filteredCredits = credits;

  if (searchQuery.trim() !== '') {
    const lowerQuery = searchQuery.toLowerCase();
    filteredCredits = credits.filter(cr => {
      const client = users.find(u => u.username === cr.clientId);
      return client && client.username.toLowerCase().includes(lowerQuery);
    });
  }


  
  if (filteredCredits.length === 0) {
    container.innerHTML = '<div class="card" style="text-align:center; padding:60px; color:#888;"><i class="fas fa-search" style="font-size:60px; opacity:0.3;"></i><p>Hech narsa topilmadi</p></div>';
    return;
  }

  filteredCredits.forEach(cr => {
    const client = users.find(u => u.username === cr.clientId);
    const monthly = Math.round(cr.amount / cr.months);
    const remaining = cr.amount - (monthly * cr.paidMonths);
    container.innerHTML += `
      <div class="card">
        <h3>Kredit #${cr.id} — ${client?.fullName || cr.clientId} <small>(${cr.clientId})</small></h3>
        <p><strong>Summa:</strong> ${cr.amount.toLocaleString()} so‘m</p>
        <p><strong>Muddat:</strong> ${cr.months} oy (${cr.paidMonths} oy to‘landi)</p>
        <p><strong>Qolgan qarz:</strong> <span style="color:#ef4444; font-weight:700;">${remaining.toLocaleString()} so‘m</span></p>
        <p><strong>Oylik to‘lov:</strong> ${monthly.toLocaleString()} so‘m</p>
        <p><strong>Boshlanish:</strong> ${cr.startDate}</p>

        <button class="btn-full" style="background:#6366f1; margin-top:15px;" onclick="generateContract(${cr.id})">
          <i class="fas fa-file-contract"></i> Shartnoma PDF chiqarish
        </button>
      </div>`;
  });
}

function searchActiveCredits() {
  const input = document.getElementById('activeSearchInput');
  if (!input) return;
  const query = input.value.trim();
  loadActiveCredits(query);
}



let currentCreditFilter = 'all'; // Default: barchasi

function filterCreditsByStatus(status) {
  currentCreditFilter = status;
  loadActiveCredits(); // Ro‘yxatni yangilash
}


function loadNotifications() {
  const container = document.getElementById('notificationsList');
  container.innerHTML = '';
  const myNotifs = notifications[currentUser.username] || [];
  if (myNotifs.length === 0) {
    container.innerHTML = `<div class="card" style="text-align:center; padding:70px; color:#888;"><i class="fas fa-bell-slash" style="font-size:60px; opacity:0.3;"></i><p>Hozircha xabarnoma yo‘q</p></div>`;
    updateNotifBadge(0);
    return;
  }
  myNotifs.slice().reverse().forEach(notif => {
    const isUnread = !notif.read;
    container.innerHTML += `
      <div class="card" style="border-left:5px solid ${isUnread ? '#6366f1' : '#10b981'}; background:${isUnread ? '#eef2ff' : 'white'}; margin-bottom:12px;">
        <div style="display:flex; justify-content:space-between; align-items:start;">
          <div style="flex:1;">
            <p style="margin:0 0 8px 0; font-weight:${isUnread ? '700' : '500'};">${notif.msg}</p>
            <small style="color:#64748b;"><i class="fas fa-clock"></i> ${notif.date} ${notif.time ? '• ' + notif.time : ''}</small>
          </div>
          ${isUnread ? '<span style="background:#ef4444; color:white; padding:5px 12px; border-radius:30px; font-size:12px; font-weight:700;">YANGI</span>' : ''}
        </div>
      </div>`;
  });
  myNotifs.forEach(n => n.read = true);
  notifications[currentUser.username] = myNotifs;
  localStorage.setItem('km_notifs', JSON.stringify(notifications));
  updateNotifBadge(0);
}

function updateNotifBadge() {
  const bellItem = document.querySelector('[data-section="notifications"]');
  if (!bellItem || !currentUser) return;
  const badge = bellItem.querySelector('.notif-badge');
  const unread = (notifications[currentUser.username] || []).filter(n => !n.read).length;
  if (unread > 0) {
    if (!badge) {
      const newBadge = document.createElement('span');
      newBadge.className = 'notif-badge';
      newBadge.textContent = unread > 9 ? '9+' : unread;
      bellItem.style.position = 'relative';
      bellItem.appendChild(newBadge);
    } else {
      badge.textContent = unread > 9 ? '9+' : unread;
    }
  } else if (badge) {
    badge.remove();
  }
}

// Chat (mijoz)
function loadChat() {
  const m = document.getElementById('chatMessages');
  m.innerHTML = '';
  const msgs = chatMessages[currentUser.username] || [];
  msgs.forEach(msg => {
    const d = document.createElement('div');
    d.className = `message ${msg.from === currentUser.username ? 'client' : 'admin'}`;
    d.innerHTML = `${msg.msg}<small>${msg.time}</small>`;
    m.appendChild(d);
  });
  m.scrollTop = m.scrollHeight;
}

function sendMessage() {
  const i = document.getElementById('chatInput');
  const msg = i.value.trim();
  if (!msg) return;
  if (!chatMessages[currentUser.username]) chatMessages[currentUser.username] = [];
  const t = new Date().toLocaleTimeString('uz-UZ', { hour: '2-digit', minute: '2-digit' });
  chatMessages[currentUser.username].push({ from: currentUser.username, to: 'admin', msg, time: t });
  localStorage.setItem('km_chat', JSON.stringify(chatMessages));
  i.value = '';
  loadChat();
}

// Admin chat funksiyalari
let currentChatClient = null;

function loadChatClients() {
  const select = document.getElementById('chatClientSelect');
  if (!select) return;
  select.innerHTML = '<option value="">Mijoz tanlang</option>';
  users.filter(u => u.role === 'client').forEach(u => {
    select.innerHTML += `<option value="${u.username}">${u.fullName}</option>`;
  });
}

function loadAdminChat(clientUsername) {
  currentChatClient = clientUsername;
  const container = document.getElementById('adminChatContainer');
  const messages = document.getElementById('adminChatMessages');
  if (!container || !messages) return;
  container.style.display = clientUsername ? 'flex' : 'none';
  messages.innerHTML = '';
  const msgs = chatMessages[clientUsername] || [];
  msgs.forEach(msg => {
    const div = document.createElement('div');
    div.className = `message ${msg.from === 'admin' ? 'admin' : 'client'}`;
    div.innerHTML = `${msg.msg}<small>${msg.time}</small>`;
    messages.appendChild(div);
  });
  messages.scrollTop = messages.scrollHeight;
}

function sendAdminMessage() {
  const input = document.getElementById('adminChatInput');
  const msg = input.value.trim();
  if (!msg || !currentChatClient) return;
  if (!chatMessages[currentChatClient]) chatMessages[currentChatClient] = [];
  const time = new Date().toLocaleTimeString('uz-UZ', { hour: '2-digit', minute: '2-digit' });
  chatMessages[currentChatClient].push({ from: 'admin', to: currentChatClient, msg, time });
  localStorage.setItem('km_chat', JSON.stringify(chatMessages));
  input.value = '';
  loadAdminChat(currentChatClient);
}

// Eslatma yuborish
function loadRemindClients() {
  const select = document.getElementById('remindClient');
  const autoList = document.getElementById('autoRemindList');
  if (!select || !autoList) return;

  select.innerHTML = '<option value="">Mijoz tanlang</option>';
  autoList.innerHTML = '';

  const today = new Date();
  let hasAuto = false;

  users.filter(u => u.role === 'client').forEach(u => {
    select.innerHTML += `<option value="${u.username}">${u.fullName}</option>`;
  });

  // Faol kreditlarni tekshirish
  credits.forEach(credit => {
    if (credit.paidMonths >= credit.months) return; // To‘liq to‘langan

    const client = users.find(u => u.username === credit.clientId);
    if (!client) return;

    // Taxminiy to‘lov sanasi: kredit berilgan sana + (paidMonths + 1) oy
    const startDate = new Date(credit.startDate);
    const nextPaymentDate = new Date(startDate);
    nextPaymentDate.setMonth(startDate.getMonth() + credit.paidMonths + 1);

    const daysLeft = Math.ceil((nextPaymentDate - today) / (1000 * 60 * 60 * 24));

    if (daysLeft <= 3 && daysLeft > 0) {
      hasAuto = true;
      const monthly = Math.round(credit.amount / credit.months);

      autoList.innerHTML += `
        <div class="card" style="background:#fffbeb; border-left:5px solid #f59e0b; margin-bottom:12px;">
          <div style="display:flex; justify-content:space-between; align-items:center;">
            <div>
              <strong>${client.fullName} (${client.username})</strong><br>
              Kredit #${credit.id} • Oylik to‘lov: ${monthly.toLocaleString()} so‘m<br>
              Keyingi to‘lov: ${nextPaymentDate.toLocaleDateString('uz-UZ')} (${daysLeft} kun qoldi)
            </div>
            <button class="btn-full" style="background:#f59e0b;" onclick="sendAutoReminder('${client.username}', ${credit.id}, ${monthly})">
              Eslatma yuborish
            </button>
          </div>
        </div>`;
    }
  });

  if (!hasAuto) {
    autoList.innerHTML = '<p style="color:#888; text-align:center; padding:20px;">Hozircha eslatma kerak bo‘lgan mijoz yo‘q</p>';
  }
}

function sendAutoReminder(clientUsername, creditId, amount) {
  const client = users.find(u => u.username === clientUsername);
  if (!client) return;

  const defaultMessage = `Hurmatli ${client.fullName}!\n\nSizning Kredit #${creditId} bo‘yicha keyingi oylik to‘lovingiz yaqinlashmoqda.\nTo‘lov summasi: ${amount.toLocaleString()} so‘m\nIltimos, vaqtida to‘lovni amalga oshiring.\n\nRahmat!`;

  if (!notifications[clientUsername]) notifications[clientUsername] = [];
  notifications[clientUsername].push({
    msg: defaultMessage,
    date: new Date().toLocaleDateString('uz-UZ'),
    time: new Date().toLocaleTimeString('uz-UZ', { hour: '2-digit', minute: '2-digit' }),
    read: false
  });

  localStorage.setItem('km_notifs', JSON.stringify(notifications));
  alert(`Eslatma ${client.fullName} ga yuborildi!`);
  loadRemindClients(); // Ro‘yxatni yangilash
  updateNotifBadge();
}

function sendReminder() {
  const clientUsername = document.getElementById('remindClient').value;
  let messageText = document.getElementById('remindMessage').value.trim();

  if (!clientUsername) return alert("Mijoz tanlang!");

  const client = users.find(u => u.username === clientUsername);
  if (!client) return alert("Mijoz topilmadi!");

  if (messageText === '') {
    messageText = `Hurmatli ${client.fullName}!\n\nTo‘lov vaqti yaqinlashmoqda. Iltimos, o‘z vaqtida to‘lovni amalga oshiring.\n\nRahmat!`;
  }

  if (!notifications[clientUsername]) notifications[clientUsername] = [];
  notifications[clientUsername].push({
    msg: messageText,
    date: new Date().toLocaleDateString('uz-UZ'),
    time: new Date().toLocaleTimeString('uz-UZ', { hour: '2-digit', minute: '2-digit' }),
    read: false
  });

  localStorage.setItem('km_notifs', JSON.stringify(notifications));
  alert("Eslatma yuborildi!");
  document.getElementById('remindMessage').value = '';
  updateNotifBadge();
}

// To'g'ridan kredit berish
function directCredit() {
  const client = document.getElementById('directClient').value.trim();
  const amount = +document.getElementById('directAmount').value;
  const months = +document.getElementById('directMonths').value;
  if (!client || !amount || !months) return alert("Barcha maydonlarni to'ldiring!");
  if (!users.find(u => u.username === client)) return alert("Bunday mijoz yo‘q!");
  const newId = credits.length ? Math.max(...credits.map(c => c.id)) + 1 : 1;
  credits.push({
    id: newId,
    clientId: client,
    amount, months,
    startDate: new Date().toISOString().split('T')[0],
    paidMonths: 0
  });
  localStorage.setItem('km_credits', JSON.stringify(credits));
  alert("Kredit muvaffaqiyatli berildi!");
  updateAdminStats();
}

// To'lov qilish
function loadPayments() {
  const container = document.getElementById('paymentCreditsList');
  container.innerHTML = '';
  const myActiveCredits = credits.filter(c => c.clientId === currentUser.username && c.paidMonths < c.months);
  if (myActiveCredits.length === 0) {
    container.innerHTML = `<div class="card" style="text-align:center; padding:60px; color:#888;"><i class="fas fa-check-circle" style="font-size:60px; opacity:0.3; color:#10b981;"></i><p>Faol kredit yo‘q yoki barcha to‘lovlar amalga oshirilgan</p></div>`;
    return;
  }
  myActiveCredits.forEach(credit => {
    const monthlyPayment = Math.round(credit.amount / credit.months);
    const remaining = credit.amount - (monthlyPayment * credit.paidMonths);
    const progress = (credit.paidMonths / credit.months) * 100;
    container.innerHTML += `
      <div class="card">
        <div style="display:flex; justify-content:space-between; align-items:start;">
          <div>
            <h3>Kredit #${credit.id}</h3>
            <p><strong>Jami summa:</strong> ${credit.amount.toLocaleString()} so‘m</p>
            <p><strong>Muddat:</strong> ${credit.months} oy (${credit.paidMonths} oy to‘landi)</p>
            <p><strong>Qolgan qarz:</strong> <span style="color:#ef4444; font-weight:700;">${remaining.toLocaleString()} so‘m</span></p>
          </div>
          <div style="text-align:right;">
            <p>Oylik to‘lov:</p>
            <h2 style="color:var(--primary);">${monthlyPayment.toLocaleString()} so‘m</h2>
          </div>
        </div>
        <div style="margin:20px 0;">
          <div style="background:#e2e8f0; border-radius:10px; height:12px; overflow:hidden;">
            <div style="width:${progress}%; height:100%; background:var(--success); transition:width 0.6s ease;"></div>
          </div>
          <small style="color:#64748b;">${Math.round(progress)}% to‘landi</small>
        </div>
        <button class="btn-full" style="background:var(--success);" onclick="makePayment(${credit.id})">
          <i class="fas fa-credit-card"></i> Oylik to‘lovni amalga oshirish
        </button>
      </div>`;
  });
}

function makePayment(creditId) {
  log('Mijoz to‘lov qilmoqchi', { creditId });
  const credit = credits.find(c => c.id === creditId);
  if (!credit || credit.clientId !== currentUser.username || credit.paidMonths >= credit.months) return alert("Xato!");
  const monthlyPayment = Math.round(credit.amount / credit.months);
  if (!confirm(`${monthlyPayment.toLocaleString()} so‘m to‘lov qilasizmi?`)) return;
  credit.paidMonths += 1;
  payments.push({
    id: payments.length ? Math.max(...payments.map(p => p.id)) + 1 : 1,
    creditId: credit.id,
    clientId: currentUser.username,
    amount: monthlyPayment,
    date: new Date().toLocaleDateString('uz-UZ'),
    time: new Date().toLocaleTimeString('uz-UZ', { hour: '2-digit', minute: '2-digit' })
  });
  localStorage.setItem('km_credits', JSON.stringify(credits));
  localStorage.setItem('km_payments', JSON.stringify(payments));

  if (!notifications[currentUser.username]) notifications[currentUser.username] = [];
  notifications[currentUser.username].push({
    msg: `Kredit #${credit.id} bo‘yicha ${monthlyPayment.toLocaleString()} so‘m to‘lov amalga oshirildi!`,
    date: new Date().toLocaleDateString('uz-UZ'),
    time: new Date().toLocaleTimeString('uz-UZ', { hour: '2-digit', minute: '2-digit' }),
    read: false
  });
  localStorage.setItem('km_notifs', JSON.stringify(notifications));

  alert("To‘lov muvaffaqiyatli!");
  loadPayments();
  loadHome();
  updateNotifBadge();
  updateAdminStats();
  log('To‘lov muvaffaqiyatli!', { creditId }, 'success');
}

function loadPaymentHistory() {
  const tbody = document.querySelector('#paymentHistoryTable tbody');
  tbody.innerHTML = '';
  if (payments.length === 0) {
    tbody.innerHTML = `<tr><td colspan="5" style="text-align:center; padding:40px; color:#888;">Hozircha to‘lov yo‘q</td></tr>`;
    return;
  }
  [...payments].reverse().forEach(p => {
    const client = users.find(u => u.username === p.clientId);
    tbody.innerHTML += `<tr><td>${p.date} ${p.time}</td><td>${client?.fullName || p.clientId}</td><td>#${p.creditId}</td><td><strong style="color:var(--success);">${p.amount.toLocaleString()} so‘m</strong></td><td>Oylik to‘lov</td></tr>`;
  });
}

function logout() {
  sessionStorage.removeItem('km_user');
  location.reload();
}
// Admin uchun: Mijozlar ro'yxatini yuklash (to'lov uchun)
function loadAdminPaymentClients() {
  const select = document.getElementById('adminPaymentClient');
  select.innerHTML = '<option value="">Mijoz tanlang</option>';
  users.filter(u => u.role === 'client').forEach(u => {
    select.innerHTML += `<option value="${u.username}">${u.fullName}</option>`;
  });
}

// Tanlangan mijozning faol kreditlarini ko'rsatish
function loadAdminPaymentCredits(clientUsername) {
  const container = document.getElementById('adminPaymentCreditsList');
  container.innerHTML = '';

  if (!clientUsername) {
    container.innerHTML = '<p style="color:#888; text-align:center; padding:40px;">Mijoz tanlang</p>';
    return;
  }

  const clientCredits = credits.filter(c => c.clientId === clientUsername && c.paidMonths < c.months);

  if (clientCredits.length === 0) {
    container.innerHTML = '<p style="color:#888; text-align:center; padding:40px;">Bu mijozda faol kredit yo‘q yoki hammasi to‘langan</p>';
    return;
  }

  clientCredits.forEach(credit => {
    const monthlyPayment = Math.round(credit.amount / credit.months);
    const remaining = credit.amount - (monthlyPayment * credit.paidMonths);
    const progress = (credit.paidMonths / credit.months) * 100;

    container.innerHTML += `
      <div class="card" style="margin-top:20px;">
        <h3>Kredit #${credit.id} — ${users.find(u => u.username === clientUsername)?.fullName || clientUsername}</h3>
        <p><strong>Jami summa:</strong> ${credit.amount.toLocaleString()} so‘m</p>
        <p><strong>Muddat:</strong> ${credit.months} oy (${credit.paidMonths} oy to‘landi)</p>
        <p><strong>Qolgan qarz:</strong> <span style="color:#ef4444; font-weight:700;">${remaining.toLocaleString()} so‘m</span></p>
        <p><strong>Oylik to‘lov:</strong> ${monthlyPayment.toLocaleString()} so‘m</p>

        <div style="margin:20px 0;">
          <div style="background:#e2e8f0; border-radius:10px; height:12px; overflow:hidden;">
            <div style="width:${progress}%; height:100%; background:var(--success); transition:width 0.6s ease;"></div>
          </div>
          <small style="color:#64748b;">${Math.round(progress)}% to‘landi</small>
        </div>

        <button class="btn-full" style="background:var(--success);" onclick="adminMakePayment(${credit.id}, '${clientUsername}')">
          <i class="fas fa-check"></i> Ushbu oylik to‘lovni qabul qilish
        </button>
      </div>
    `;
  });
}

// Admin mijoz nomidan to‘lov qilishi
function adminMakePayment(creditId, clientUsername) {
  const credit = credits.find(c => c.id === creditId);
  if (!credit || credit.clientId !== clientUsername || credit.paidMonths >= credit.months) {
    return alert("Xato yoki kredit allaqachon to‘liq to‘langan!");
  }

  const monthlyPayment = Math.round(credit.amount / credit.months);

  if (!confirm(`${users.find(u => u.username === clientUsername)?.fullName || clientUsername} nomidan ${monthlyPayment.toLocaleString()} so‘m to‘lovni qabul qilasizmi?`)) {
    return;
  }

  credit.paidMonths += 1;

  payments.push({
    id: payments.length ? Math.max(...payments.map(p => p.id)) + 1 : 1,
    creditId: credit.id,
    clientId: clientUsername,
    amount: monthlyPayment,
    date: new Date().toLocaleDateString('uz-UZ'),
    time: new Date().toLocaleTimeString('uz-UZ', { hour: '2-digit', minute: '2-digit' })
  });

  localStorage.setItem('km_credits', JSON.stringify(credits));
  localStorage.setItem('km_payments', JSON.stringify(payments));

  // Mijozga xabarnoma
  if (!notifications[clientUsername]) notifications[clientUsername] = [];
  notifications[clientUsername].push({
    msg: `Kredit #${credit.id} bo‘yicha ${monthlyPayment.toLocaleString()} so‘m to‘lov qabul qilindi! Rahmat!`,
    date: new Date().toLocaleDateString('uz-UZ'),
    time: new Date().toLocaleTimeString('uz-UZ', { hour: '2-digit', minute: '2-digit' }),
    read: false
  });
  localStorage.setItem('km_notifs', JSON.stringify(notifications));

  alert("To‘lov muvaffaqiyatli qabul qilindi!");
  loadAdminPaymentCredits(clientUsername);
  loadPaymentHistory(); // Tarixni yangilash
  updateNotifBadge();
  updateAdminStats();
}
// ===== ADMIN DASHBOARD STATISTIKA =====

// Jami kreditlar
document.getElementById('totalCredits').innerText = credits.length;

// Mijozlar soni
document.getElementById('totalClients').innerText =
  users.filter(u => u.role === 'client').length;

// Kechiktirilgan kreditlar (to‘lanmagan oylar bor)

document.getElementById('lateCredits').innerText = lateCreditsCount;

// Bugungi tushum
const today = new Date().toLocaleDateString('uz-UZ');
const todayIncome = payments
  .filter(p => p.date === today)
  .reduce((sum, p) => sum + Number(p.amount), 0);

document.getElementById('todayIncome').innerText =
  todayIncome.toLocaleString() + " so‘m";



// Admin dashboard statistikasini yangilash funksiyasi
function updateAdminStats() {
  if (currentUser.role !== 'admin') return;

  // Jami mijozlar
  const totalClientsEl = document.getElementById('totalClients');
  if (totalClientsEl) {
    totalClientsEl.innerText = users.filter(u => u.role === 'client').length;
  }

  // Jami kreditlar
  const totalCreditsEl = document.getElementById('totalCredits');
  if (totalCreditsEl) {
    totalCreditsEl.innerText = credits.length;
  }

  // Kechiktirilgan kreditlar
  const lateCreditsCount = credits.filter(c => c.paidMonths < c.months).length;
  const lateCreditsEl = document.getElementById('lateCredits');
  if (lateCreditsEl) {
    lateCreditsEl.innerText = lateCreditsCount;
  }

  // Bugungi tushum
  const today = new Date().toLocaleDateString('uz-UZ');
  const todayIncome = payments
    .filter(p => p.date === today)
    .reduce((sum, p) => sum + p.amount, 0);
  const todayIncomeEl = document.getElementById('todayIncome');
  if (todayIncomeEl) {
    todayIncomeEl.innerText = todayIncome.toLocaleString() + " so‘m";
  }

  // Umumiy tushum (agar bo‘lsa)
  const totalIncomeEl = document.getElementById('totalIncome');
  if (totalIncomeEl) {
    const totalIncome = payments.reduce((sum, p) => sum + p.amount, 0);
    totalIncomeEl.innerText = totalIncome.toLocaleString() + " so‘m";
  }
}


// Admin statistikasini yangilash funksiyasi
function updateAdminStats() {
  if (currentUser.role !== 'admin') return;

  // Jami mijozlar
  const totalClientsEl = document.getElementById('totalClients');
  if (totalClientsEl) {
    totalClientsEl.innerText = users.filter(u => u.role === 'client').length;
  }

  // Jami kreditlar
  const totalCreditsEl = document.getElementById('totalCredits');
  if (totalCreditsEl) {
    totalCreditsEl.innerText = credits.length;
  }

  // Kechiktirilgan kreditlar
  const lateCreditsCount = credits.filter(c => c.paidMonths < c.months).length;
  const lateCreditsEl = document.getElementById('lateCredits');
  if (lateCreditsEl) {
    lateCreditsEl.innerText = lateCreditsCount;
  }

  // Bugungi tushum
  const today = new Date().toLocaleDateString('uz-UZ');
  const todayIncome = payments
    .filter(p => p.date === today)
    .reduce((sum, p) => sum + p.amount, 0);
  const todayIncomeEl = document.getElementById('todayIncome');
  if (todayIncomeEl) {
    todayIncomeEl.innerText = todayIncome.toLocaleString() + " so‘m";
  }

  // Umumiy tushum — mana bu qism muhim!
  const totalIncomeEl = document.getElementById('totalIncome');
  if (totalIncomeEl) {
    const totalIncome = payments.reduce((sum, p) => sum + p.amount, 0);
    totalIncomeEl.innerText = totalIncome.toLocaleString() + " so‘m";
  }
}









function generateContract(creditId) {
  const credit = credits.find(c => c.id === creditId);
  if (!credit) {
    alert("Kredit topilmadi!");
    return;
  }

  const client = users.find(u => u.username === credit.clientId);
  if (!client) {
    alert("Mijoz topilmadi!");
    return;
  }

  // jsPDF ni ishlatish
  const { jsPDF } = window.jspdf;
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4'
  });

  // Sarlavha
  doc.setFontSize(22);
  doc.text("KREDIT SHARTNOMASI", 105, 30, { align: "center" });

  doc.setFontSize(12);
  doc.text(`Shartnoma raqami: #${credit.id}`, 20, 50);
  doc.text(`Mijoz: ${client.fullName}`, 20, 60);
  doc.text(`Login: ${client.username}`, 20, 70);
  doc.text(`Kredit summasi: ${credit.amount.toLocaleString()} so‘m`, 20, 80);
  doc.text(`Muddat: ${credit.months} oy`, 20, 90);
  doc.text(`Oylik to‘lov: ${Math.round(credit.amount / credit.months).toLocaleString()} so‘m`, 20, 100);
  doc.text(`Berilgan sana: ${credit.startDate}`, 20, 110);
  doc.text(`To‘langan oylar: ${credit.paidMonths} oy`, 20, 120);

  doc.setFontSize(11);
  doc.text("Ushbu shartnoma KreditMonitor Pro tizimi orqali avtomatik yaratildi.", 20, 140);
  doc.text("Mijoz har oyda belgilangan summada to‘lovni amalga oshirishga majburdir.", 20, 150);
  doc.text("Kechikkan to‘lovlar uchun jarima qo‘llanilishi mumkin.", 20, 160);

  doc.setFontSize(12);
  doc.text(`Shartnoma tuzilgan sana: ${new Date().toLocaleDateString('uz-UZ')}`, 20, 200);

  doc.text("Mijoz imzosi: _______________________", 20, 230);
  doc.text("Admin imzosi: _______________________", 120, 230);

  // Faylni yuklab olish
  doc.save(`Kredit_shartnoma_${credit.id}_${client.username}.pdf`);
}

function getCreditStatus(credit) {
  if (credit.paidMonths >= credit.months) {
    return { text: "To‘langan", class: "status-paid" };
  }

  const today = new Date();
  const currentYear = today.getFullYear();
  const currentMonth = today.getMonth(); // 0-11
  const currentDay = today.getDate();

  // Bu oy uchun to‘lov sanasi: oyning 5-sanasi
  const dueDate = new Date(currentYear, currentMonth, 5);

  // Agar bugun 5-dan keyin bo‘lsa va bu oy hali to‘lanmagan bo‘lsa → kechikkan
  if (today > dueDate && credit.paidMonths < (currentMonth + currentYear * 12 - new Date(credit.startDate).getMonth() - new Date(credit.startDate).getFullYear() * 12 + 1)) {
    return { text: "Kechikkan", class: "status-late" };
  }

  // 5-kunga 5 kun yoki undan kam qolgan bo‘lsa
  const daysLeft = Math.ceil((dueDate - today) / (1000 * 60 * 60 * 24));
  if (daysLeft <= 5 && daysLeft > 0) {
    return { text: `${daysLeft} kun qoldi`, class: "status-soon" };
  }

  return { text: "Vaqtida", class: "status-on-time" };
}


// Yangi: Status tugmalari uchun filtr (mavjud loadActiveCredits() ni o‘zgartirmaydi)

function showCredits(filter) {
  const container = document.getElementById('activeCreditsList');
  if (!container) return;
  container.innerHTML = '';

  let filtered = credits;

  if (filter !== 'all') {
    filtered = credits.filter(cr => {
      const status = getCreditStatus(cr);
      if (filter === 'on-time') return status.class === 'status-on-time';
      if (filter === 'soon') return status.class === 'status-soon';
      if (filter === 'late') return status.class === 'status-late';
      if (filter === 'paid') return status.class === 'status-paid';
      return false;
    });
  }

  if (filtered.length === 0) {
    container.innerHTML = '<div class="card" style="text-align:center; padding:60px; color:#888;"><i class="fas fa-filter" style="font-size:60px; opacity:0.3;"></i><p>Hech narsa topilmadi</p></div>';
    return;
  }

  // Mavjud loadActiveCredits() dagi kartochka kodini nusxalab qo‘yish (sizning kartochkalaringiz bilan bir xil)
  filtered.forEach(cr => {
    const client = users.find(u => u.username === cr.clientId);
    const monthly = Math.round(cr.amount / cr.months);
    const remaining = cr.amount - (monthly * cr.paidMonths);
    const status = getCreditStatus(cr);

    container.innerHTML += `
      <div class="card">
        <div style="display:flex; justify-content:space-between; align-items:start;">
          <div>
            <h3>Kredit #${cr.id} — ${client?.fullName || cr.clientId} <small>(${cr.clientId})</small></h3>
            <p><strong>Summa:</strong> ${cr.amount.toLocaleString()} so‘m</p>
            <p><strong>Muddat:</strong> ${cr.months} oy (${cr.paidMonths} oy to‘landi)</p>
            <p><strong>Qolgan qarz:</strong> <span style="color:#ef4444; font-weight:700;">${remaining.toLocaleString()} so‘m</span></p>
          </div>
          <div>
            <span class="status-badge ${status.class}">${status.text}</span>
          </div>
        </div>

        <button class="btn-full" style="background:#6366f1; margin-top:15px;" onclick="generateContract(${cr.id})">
          <i class="fas fa-file-contract"></i> Shartnoma PDF chiqarish
        </button>
        ${cr.paidMonths < cr.months ? `
        <button class="btn-full" style="background:var(--success); margin-top:10px;" onclick="adminMakePayment(${cr.id}, '${cr.clientId}')">
          <i class="fas fa-check"></i> To‘lovni qabul qilish
        </button>` : ''}
      </div>`;
  });
}


// ===== DEBUGGING TIZIMI (qo‘shish shart!) =====
const DEBUG = true; // true qilib qo‘ying — ishlab chiqishda, keyin false qilishingiz mumkin

function log(message, data = null, type = 'info') {
  if (!DEBUG) return;

  const timestamp = new Date().toLocaleTimeString('uz-UZ');
  const prefix = `%c[DEBUG ${timestamp}]`;
  const styles = {
    info: 'color: #2563eb; font-weight: bold;',
    success: 'color: #16a34a; font-weight: bold;',
    warning: 'color: #d97706; font-weight: bold;',
    error: 'color: #dc2626; font-weight: bold; background: #fee2e2; padding: 2px 6px; border-radius: 4px;'
  };

  if (data !== null) {
    console.log(prefix + ` %c${message}`, styles.info, styles[type] || styles.info, data);
  } else {
    console.log(prefix + ` %c${message}`, styles.info, styles[type] || styles.info);
  }
}

// Xato tutish uchun global handler
window.addEventListener('error', (e) => {
  log('JS XATOLIK YUZ BERDI!', {
    message: e.message,
    file: e.filename,
    line: e.lineno,
    column: e.colno,
    error: e.error
  }, 'error');
});

window.addEventListener('unhandledrejection', (e) => {
  log('PROMISE XATOLIK!', e.reason, 'error');
});