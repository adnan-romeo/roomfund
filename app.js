const WEEKLY_CONTRIBUTION = 50;

const elements = {
  authGate: document.getElementById("authGate"),
  appShell: document.getElementById("appShell"),
  loginForm: document.getElementById("loginForm"),
  loginRole: document.getElementById("loginRole"),
  loginUsername: document.getElementById("loginUsername"),
  loginPassword: document.getElementById("loginPassword"),
  logoutBtn: document.getElementById("logoutBtn"),
  sessionUser: document.getElementById("sessionUser"),
  adminToggle: document.getElementById("adminToggle"),
  summaryCards: document.getElementById("summaryCards"),
  weeklyPanel: document.getElementById("weeklyPanel"),
  memberId: document.getElementById("memberId"),
  paymentAmount: document.getElementById("paymentAmount"),
  paymentDate: document.getElementById("paymentDate"),
  paymentAccount: document.getElementById("paymentAccount"),
  paymentMethod: document.getElementById("paymentMethod"),
  paymentTxId: document.getElementById("paymentTxId"),
  paymentNote: document.getElementById("paymentNote"),
  paymentForm: document.getElementById("paymentForm"),
  expenseTitle: document.getElementById("expenseTitle"),
  expenseAmount: document.getElementById("expenseAmount"),
  expenseDate: document.getElementById("expenseDate"),
  expenseCategory: document.getElementById("expenseCategory"),
  expensePaidBy: document.getElementById("expensePaidBy"),
  expenseNote: document.getElementById("expenseNote"),
  expenseForm: document.getElementById("expenseForm"),
  approvalsList: document.getElementById("approvalsList"),
  approvalHint: document.getElementById("approvalHint"),
  historyList: document.getElementById("historyList"),
  historyTypeFilter: document.getElementById("historyTypeFilter"),
  historyMemberFilter: document.getElementById("historyMemberFilter"),
  exportBtn: document.getElementById("exportBtn"),
  importInput: document.getElementById("importInput"),
  resetBtn: document.getElementById("resetBtn"),
  rowTemplate: document.getElementById("rowTemplate"),
};

const appState = {
  session: null,
  members: [],
  payments: [],
  expenses: [],
};

function toDateInputValue(date) {
  const offset = date.getTimezoneOffset() * 60000;
  return new Date(date.getTime() - offset).toISOString().slice(0, 10);
}

function formatTaka(value) {
  return `৳${Number(value || 0).toLocaleString("en-BD")}`;
}

function getMemberName(memberId) {
  return appState.members.find((member) => String(member.id) === String(memberId))?.name || "Unknown";
}

async function api(path, options = {}) {
  const response = await fetch(path, {
    headers: { "Content-Type": "application/json" },
    ...options,
  });

  const data = await response.json().catch(() => ({ success: false, message: "Invalid response" }));
  if (!response.ok || data.success === false) {
    throw new Error(data.message || "Request failed");
  }
  return data;
}

function toast(message) {
  const existingToast = document.querySelector(".toast");
  if (existingToast) {
    existingToast.remove();
  }
  const toastNode = document.createElement("div");
  toastNode.className = "toast";
  toastNode.textContent = message;
  document.body.appendChild(toastNode);
  setTimeout(() => toastNode.remove(), 2200);
}

function getLastFriday(date = new Date()) {
  const current = new Date(date);
  current.setHours(0, 0, 0, 0);
  const day = current.getDay();
  const diff = day >= 5 ? day - 5 : day + 2;
  current.setDate(current.getDate() - diff);
  return current;
}

function isAdmin() {
  return appState.session?.role === "admin";
}

function syncAdminToggle() {
  elements.adminToggle.checked = isAdmin();
  elements.adminToggle.disabled = true;
  elements.approvalHint.textContent = isAdmin() ? "Approve or reject requests below" : "Only admin can manage requests";
}

function renderMemberOptions() {
  const memberOptions = appState.members.map((member) => `<option value="${member.id}">${member.name}</option>`).join("");
  elements.memberId.innerHTML = memberOptions;
  elements.expensePaidBy.innerHTML = `<option value="">Shared Expense</option>${memberOptions}`;
  elements.historyMemberFilter.innerHTML = `<option value="all">All Members</option>${memberOptions}`;
}

function renderSummary() {
  const approvedPayments = appState.payments.filter((payment) => payment.status === "approved");
  const totalSavings = approvedPayments.reduce((sum, payment) => sum + Number(payment.amount), 0);
  const totalExpenses = appState.expenses.reduce((sum, expense) => sum + Number(expense.amount), 0);
  const pendingCount = appState.payments.filter((payment) => payment.status === "pending").length;

  const cards = [
    ["Total Saved", formatTaka(totalSavings)],
    ["Total Expense", formatTaka(totalExpenses)],
    ["Current Balance", formatTaka(totalSavings - totalExpenses)],
    ["Pending Approvals", String(pendingCount)],
  ];

  elements.summaryCards.innerHTML = cards
    .map(([title, value]) => `<article class="card"><h3>${title}</h3><strong>${value}</strong></article>`)
    .join("");

  const lastFriday = getLastFriday();
  const nextFriday = new Date(lastFriday);
  nextFriday.setDate(nextFriday.getDate() + 7);

  const weekSavings = approvedPayments
    .filter((payment) => {
      const d = new Date(payment.payment_date || payment.date);
      return d >= lastFriday && d < nextFriday;
    })
    .reduce((sum, payment) => sum + Number(payment.amount), 0);

  const expectedWeekly = appState.members.length * WEEKLY_CONTRIBUTION;
  const memberStats = appState.members.map((member) => {
    const saved = approvedPayments
      .filter((payment) => String(payment.member_id || payment.memberId) === String(member.id))
      .reduce((sum, payment) => sum + Number(payment.amount), 0);
    return `<li>${member.name}: <strong>${formatTaka(saved)}</strong> (${Math.floor(saved / WEEKLY_CONTRIBUTION)} weeks)</li>`;
  });

  elements.weeklyPanel.innerHTML = `
    <h2>Weekly Collection Health</h2>
    <p class="hint">Expected this Friday: <strong>${formatTaka(expectedWeekly)}</strong> • Collected this week: <strong>${formatTaka(weekSavings)}</strong> • Gap: <strong>${formatTaka(Math.max(0, expectedWeekly - weekSavings))}</strong></p>
    <ul>${memberStats.join("")}</ul>
  `;
}

function renderApprovals() {
  const pending = appState.payments.filter((payment) => payment.status === "pending");
  if (!pending.length) {
    elements.approvalsList.innerHTML = `<div class="row-item"><div>No pending requests.</div></div>`;
    return;
  }

  elements.approvalsList.innerHTML = "";
  pending.forEach((payment) => {
    const memberId = payment.member_id || payment.memberId;
    const date = payment.payment_date || payment.date;
    const row = elements.rowTemplate.content.firstElementChild.cloneNode(true);
    row.innerHTML = `
      <div>
        <div><strong>${getMemberName(memberId)}</strong> requested <strong>${formatTaka(payment.amount)}</strong></div>
        <div class="row-meta">${date} • ${payment.payment_method || payment.method} • ${payment.account_number || payment.account} ${payment.transaction_id || payment.txId ? `• TxID: ${payment.transaction_id || payment.txId}` : ""}</div>
        ${payment.note ? `<div class="row-meta">Note: ${payment.note}</div>` : ""}
      </div>
      <div class="row-actions">
        <button class="secondary" data-action="approve" data-id="${payment.id}" ${!isAdmin() ? "disabled" : ""}>Approve</button>
        <button class="danger" data-action="reject" data-id="${payment.id}" ${!isAdmin() ? "disabled" : ""}>Reject</button>
      </div>
    `;
    elements.approvalsList.appendChild(row);
  });
}

function renderHistory() {
  const typeFilter = elements.historyTypeFilter.value;
  const memberFilter = elements.historyMemberFilter.value;

  const paymentRows = appState.payments
    .filter(() => typeFilter === "all" || typeFilter === "payment")
    .filter((payment) => memberFilter === "all" || String(payment.member_id || payment.memberId) === memberFilter)
    .map((payment) => ({
      date: payment.payment_date || payment.date,
      html: `
      <div>
        <div><strong>Payment</strong> • ${getMemberName(payment.member_id || payment.memberId)} • <strong>${formatTaka(payment.amount)}</strong></div>
        <div class="row-meta">${payment.payment_method || payment.method} • ${payment.account_number || payment.account} ${payment.transaction_id || payment.txId ? `• TxID: ${payment.transaction_id || payment.txId}` : ""}</div>
      </div>
      <span class="pill ${payment.status}">${payment.status}</span>
      `,
    }));

  const expenseRows = appState.expenses
    .filter(() => typeFilter === "all" || typeFilter === "expense")
    .filter((expense) => memberFilter === "all" || String(expense.paid_by_member_id || "") === memberFilter)
    .map((expense) => ({
      date: expense.expense_date,
      html: `
      <div>
        <div><strong>Expense</strong> • ${expense.title} • <strong>${formatTaka(expense.amount)}</strong></div>
        <div class="row-meta">${expense.category} • Paid by ${expense.paid_by_member_id ? getMemberName(expense.paid_by_member_id) : "Shared"}${expense.note ? ` • ${expense.note}` : ""}</div>
      </div>
      <span class="pill approved">recorded</span>
      `,
    }));

  const rows = [...paymentRows, ...expenseRows].sort((a, b) => (a.date < b.date ? 1 : -1));
  if (!rows.length) {
    elements.historyList.innerHTML = `<div class="row-item"><div>No ledger items for this filter.</div></div>`;
    return;
  }

  elements.historyList.innerHTML = "";
  rows.forEach((item) => {
    const row = elements.rowTemplate.content.firstElementChild.cloneNode(true);
    row.innerHTML = item.html;
    elements.historyList.appendChild(row);
  });
}

async function refreshData() {
  const [members, payments, expenses] = await Promise.all([
    api("api/members.php"),
    api("api/payments.php"),
    api("api/expenses.php"),
  ]);
  appState.members = members.data;
  appState.payments = payments.data;
  appState.expenses = expenses.data;
  renderMemberOptions();
  renderSummary();
  renderApprovals();
  renderHistory();
}

async function checkSession() {
  try {
    const sessionResponse = await api("api/session.php");
    appState.session = sessionResponse.data;
    elements.sessionUser.textContent = `Signed in: ${appState.session.username} (${appState.session.role})`;
    elements.authGate.classList.add("hidden");
    elements.appShell.classList.remove("hidden");
    syncAdminToggle();
    await refreshData();
  } catch {
    appState.session = null;
    elements.authGate.classList.remove("hidden");
    elements.appShell.classList.add("hidden");
  }
}

function setupEvents() {
  elements.loginForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    try {
      await api("api/login.php", {
        method: "POST",
        body: JSON.stringify({
          role: elements.loginRole.value,
          username: elements.loginUsername.value.trim(),
          password: elements.loginPassword.value,
        }),
      });
      toast("Login successful.");
      await checkSession();
    } catch (error) {
      toast(error.message);
    }
  });

  elements.logoutBtn.addEventListener("click", async () => {
    await api("api/logout.php", { method: "POST" });
    toast("Logged out.");
    await checkSession();
  });

  elements.paymentForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    try {
      await api("api/payments.php", {
        method: "POST",
        body: JSON.stringify({
          member_id: elements.memberId.value,
          amount: Number(elements.paymentAmount.value),
          payment_date: elements.paymentDate.value,
          account_number: elements.paymentAccount.value.trim(),
          payment_method: elements.paymentMethod.value,
          transaction_id: elements.paymentTxId.value.trim(),
          note: elements.paymentNote.value.trim(),
        }),
      });
      elements.paymentForm.reset();
      elements.paymentAmount.value = WEEKLY_CONTRIBUTION;
      elements.paymentDate.value = toDateInputValue(new Date());
      toast("Payment request submitted.");
      await refreshData();
    } catch (error) {
      toast(error.message);
    }
  });

  elements.approvalsList.addEventListener("click", async (event) => {
    const button = event.target.closest("button[data-id]");
    if (!button) {
      return;
    }
    try {
      await api("api/payment_action.php", {
        method: "POST",
        body: JSON.stringify({
          id: button.dataset.id,
          action: button.dataset.action,
        }),
      });
      toast("Request updated.");
      await refreshData();
    } catch (error) {
      toast(error.message);
    }
  });

  elements.expenseForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    try {
      await api("api/expenses.php", {
        method: "POST",
        body: JSON.stringify({
          title: elements.expenseTitle.value.trim(),
          amount: Number(elements.expenseAmount.value),
          expense_date: elements.expenseDate.value,
          category: elements.expenseCategory.value,
          paid_by_member_id: elements.expensePaidBy.value || null,
          note: elements.expenseNote.value.trim(),
        }),
      });
      elements.expenseForm.reset();
      elements.expenseDate.value = toDateInputValue(new Date());
      toast("Expense added.");
      await refreshData();
    } catch (error) {
      toast(error.message);
    }
  });

  elements.historyTypeFilter.addEventListener("change", renderHistory);
  elements.historyMemberFilter.addEventListener("change", renderHistory);

  elements.exportBtn.addEventListener("click", async () => {
    try {
      const result = await api("api/export.php");
      const blob = new Blob([JSON.stringify(result.data, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `room-fund-backup-${Date.now()}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (error) {
      toast(error.message);
    }
  });

  elements.importInput.addEventListener("change", async () => {
    const file = elements.importInput.files?.[0];
    if (!file) {
      return;
    }
    try {
      const payload = JSON.parse(await file.text());
      await api("api/import.php", { method: "POST", body: JSON.stringify(payload) });
      toast("Backup imported.");
      await refreshData();
    } catch (error) {
      toast(error.message || "Import failed");
    }
    elements.importInput.value = "";
  });

  elements.resetBtn.addEventListener("click", async () => {
    if (!window.confirm("Reset all room fund data?")) {
      return;
    }
    try {
      await api("api/reset.php", { method: "POST" });
      toast("Data reset complete.");
      await refreshData();
    } catch (error) {
      toast(error.message);
    }
  });
}

function init() {
  elements.paymentDate.value = toDateInputValue(new Date());
  elements.expenseDate.value = toDateInputValue(new Date());
  elements.paymentAmount.value = WEEKLY_CONTRIBUTION;
  setupEvents();
  checkSession();
}

init();
