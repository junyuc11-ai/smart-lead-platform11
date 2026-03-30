const STORAGE_KEY = "leadvault-static-v1";
const today = new Date().toISOString().slice(0, 10);

const sampleLeads = [
  {
    id: crypto.randomUUID(),
    name: "宏发五金贸易",
    contactName: "陈老板",
    phone: "0161234567",
    region: "Skudai",
    industry: "五金",
    source: "Google Maps",
    followUpDate: today,
    status: "new",
    notes: "华人沟通顺，适合中午后拨打。",
    createdAt: today
  },
  {
    id: crypto.randomUUID(),
    name: "顺利海鲜饭店",
    contactName: "刘姐",
    phone: "0128889999",
    region: "Molek",
    industry: "餐饮",
    source: "Referral",
    followUpDate: today,
    status: "appointment",
    notes: "已答应下周 review。",
    createdAt: today
  },
  {
    id: crypto.randomUUID(),
    name: "兴旺包装批发",
    contactName: "王先生",
    phone: "0186677889",
    region: "Permas Jaya",
    industry: "批发",
    source: "WhatsApp",
    followUpDate: "",
    status: "contacted",
    notes: "已初步接触，等老板回覆。",
    createdAt: today
  },
  {
    id: crypto.randomUUID(),
    name: "百利轮胎中心",
    contactName: "林老板",
    phone: "0135558888",
    region: "Taman Daya",
    industry: "汽车服务",
    source: "Manual",
    followUpDate: "",
    status: "closed",
    notes: "已经成交，后续可要求 referral。",
    createdAt: today
  },
  {
    id: crypto.randomUUID(),
    name: "金成文具书局",
    contactName: "黄小姐",
    phone: "0147878787",
    region: "Kulai",
    industry: "零售",
    source: "Google Maps",
    followUpDate: today,
    status: "lost",
    notes: "暂时没有需求，半年后再试。",
    createdAt: today
  }
];

const statusMap = {
  new: "待联系",
  contacted: "已联系",
  appointment: "已预约",
  closed: "已成交",
  lost: "未成交"
};

const appState = {
  currentView: "dashboard",
  leads: loadLeads(),
  filters: {
    keyword: "",
    region: "",
    status: "all"
  }
};

const statsGrid = document.getElementById("statsGrid");
const dueList = document.getElementById("dueList");
const leadTableBody = document.getElementById("leadTableBody");
const pipelineGrid = document.getElementById("pipelineGrid");
const todayTasks = document.getElementById("todayTasks");
const templateBox = document.getElementById("templateBox");
const pageTitle = document.getElementById("pageTitle");
const leadForm = document.getElementById("leadForm");
const searchInput = document.getElementById("searchInput");
const regionFilter = document.getElementById("regionFilter");
const statusFilter = document.getElementById("statusFilter");
const exportBtn = document.getElementById("exportBtn");
const loadSampleBtn = document.getElementById("loadSampleBtn");
const resetBtn = document.getElementById("resetBtn");
const clearBtn = document.getElementById("clearBtn");
const downloadJsonBtn = document.getElementById("downloadJsonBtn");
const importJsonInput = document.getElementById("importJsonInput");

bindEvents();
renderAll();

function loadLeads() {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) return structuredClone(sampleLeads);
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : structuredClone(sampleLeads);
  } catch {
    return structuredClone(sampleLeads);
  }
}

function saveLeads() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(appState.leads));
}

function bindEvents() {
  document.querySelectorAll(".nav-btn").forEach((btn) => {
    btn.addEventListener("click", () => switchView(btn.dataset.view));
  });

  leadForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const formData = new FormData(leadForm);
    const lead = Object.fromEntries(formData.entries());
    const nextLead = {
      id: crypto.randomUUID(),
      ...lead,
      createdAt: today
    };
    appState.leads.unshift(nextLead);
    saveLeads();
    leadForm.reset();
    renderAll();
    switchView("leads");
  });

  searchInput.addEventListener("input", (e) => {
    appState.filters.keyword = e.target.value.trim().toLowerCase();
    renderLeadsTable();
  });

  regionFilter.addEventListener("input", (e) => {
    appState.filters.region = e.target.value.trim().toLowerCase();
    renderLeadsTable();
  });

  statusFilter.addEventListener("change", (e) => {
    appState.filters.status = e.target.value;
    renderLeadsTable();
  });

  exportBtn.addEventListener("click", exportCSV);
  loadSampleBtn.addEventListener("click", () => {
    appState.leads = structuredClone(sampleLeads);
    saveLeads();
    renderAll();
  });

  resetBtn.addEventListener("click", () => {
    if (!confirm("要恢复成示范资料吗？当前资料会被覆盖。")) return;
    appState.leads = structuredClone(sampleLeads);
    saveLeads();
    renderAll();
  });

  clearBtn.addEventListener("click", () => {
    if (!confirm("确定要清空全部资料吗？")) return;
    appState.leads = [];
    saveLeads();
    renderAll();
  });

  downloadJsonBtn.addEventListener("click", () => {
    downloadFile(`leadvault-backup-${today}.json`, JSON.stringify(appState.leads, null, 2), "application/json");
  });

  importJsonInput.addEventListener("change", async (event) => {
    const [file] = event.target.files;
    if (!file) return;
    const text = await file.text();
    try {
      const data = JSON.parse(text);
      if (!Array.isArray(data)) throw new Error("Invalid format");
      appState.leads = data;
      saveLeads();
      renderAll();
      alert("JSON 已成功汇入。");
    } catch {
      alert("JSON 格式不正确，无法汇入。")
    }
    event.target.value = "";
  });

  document.body.addEventListener("click", (event) => {
    const btn = event.target.closest("button[data-action]");
    if (!btn) return;
    const { action, id, status } = btn.dataset;
    if (action === "delete") deleteLead(id);
    if (action === "copy") copyTemplate(id);
    if (action === "status") updateStatus(id, status);
  });
}

function switchView(view) {
  appState.currentView = view;
  document.querySelectorAll(".nav-btn").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.view === view);
  });
  document.querySelectorAll(".panel").forEach((panel) => {
    panel.classList.toggle("active", panel.id === `view-${view}`);
  });
  const titles = {
    dashboard: "总览",
    leads: "顾客名单",
    pipeline: "跟进管道",
    tasks: "今日任务",
    settings: "数据工具"
  };
  pageTitle.textContent = titles[view] || "LeadVault";
}

function renderAll() {
  saveLeads();
  renderStats();
  renderDueList();
  renderLeadsTable();
  renderPipeline();
  renderTasks();
}

function renderStats() {
  const total = appState.leads.length;
  const appointment = countByStatus("appointment");
  const closed = countByStatus("closed");
  const lost = countByStatus("lost");
  const successRate = total ? Math.round((closed / total) * 100) : 0;

  const cards = [
    { title: "总顾客数", value: total, hint: "系统内全部名单" },
    { title: "待预约", value: appointment, hint: "已进入预约阶段" },
    { title: "成交数", value: closed, hint: "已成功成交" },
    { title: "未成交", value: lost, hint: "后续可再养名单" },
    { title: "成交成功率", value: `${successRate}%`, hint: "按当前总名单估算" }
  ];

  statsGrid.innerHTML = cards.map((card) => `
    <article class="stat-card">
      <h3>${card.title}</h3>
      <strong>${card.value}</strong>
      <p>${card.hint}</p>
    </article>
  `).join("");
}

function renderDueList() {
  const due = appState.leads
    .filter((lead) => lead.followUpDate && lead.followUpDate <= today)
    .sort((a, b) => (a.followUpDate || "").localeCompare(b.followUpDate || ""));

  if (!due.length) {
    dueList.innerHTML = `<div class="empty-box">目前没有今天到期的跟进名单。</div>`;
    return;
  }

  dueList.innerHTML = due.map((lead) => `
    <article class="list-item">
      <div>
        <h4>${escapeHtml(lead.name)}</h4>
        <p class="muted">${escapeHtml(lead.contactName || "未填称呼")} · ${escapeHtml(lead.phone)} · ${escapeHtml(lead.followUpDate)}</p>
      </div>
      <span class="status-chip status-${lead.status}">${statusMap[lead.status]}</span>
    </article>
  `).join("");
}

function renderLeadsTable() {
  const rows = filteredLeads();
  if (!rows.length) {
    leadTableBody.innerHTML = `<tr><td colspan="8"><div class="empty-box">没有符合筛选条件的名单。</div></td></tr>`;
    return;
  }

  leadTableBody.innerHTML = rows.map((lead) => `
    <tr>
      <td><strong>${escapeHtml(lead.name)}</strong><br><span class="muted">${escapeHtml(lead.source || "-")}</span></td>
      <td>${escapeHtml(lead.contactName || "-")}</td>
      <td>${escapeHtml(lead.phone)}</td>
      <td>${escapeHtml(lead.region)}</td>
      <td>${escapeHtml(lead.industry)}</td>
      <td><span class="status-chip status-${lead.status}">${statusMap[lead.status]}</span></td>
      <td>${escapeHtml(lead.followUpDate || "-")}</td>
      <td>
        <div class="actions-row">
          <button class="action-btn" data-action="status" data-status="contacted" data-id="${lead.id}">已联系</button>
          <button class="action-btn" data-action="status" data-status="appointment" data-id="${lead.id}">约到</button>
          <button class="action-btn" data-action="status" data-status="closed" data-id="${lead.id}">成交</button>
          <button class="action-btn" data-action="copy" data-id="${lead.id}">复制话术</button>
          <button class="action-btn" data-action="delete" data-id="${lead.id}">删除</button>
        </div>
      </td>
    </tr>
  `).join("");
}

function renderPipeline() {
  const columns = ["new", "contacted", "appointment", "closed", "lost"];
  pipelineGrid.innerHTML = columns.map((status) => {
    const items = appState.leads.filter((lead) => lead.status === status);
    return `
      <section class="pipeline-column">
        <h3>${statusMap[status]}</h3>
        <p>${items.length} 笔</p>
        <div class="stack-list">
          ${items.length ? items.map((lead) => `
            <article class="list-item">
              <div>
                <h4>${escapeHtml(lead.name)}</h4>
                <p class="muted">${escapeHtml(lead.region)} · ${escapeHtml(lead.industry)}<br>${escapeHtml(lead.phone)}</p>
              </div>
            </article>
          `).join("") : `<div class="empty-box">暂无资料</div>`}
        </div>
      </section>
    `;
  }).join("");
}

function renderTasks() {
  const priority = appState.leads
    .slice()
    .sort((a, b) => scoreLead(b) - scoreLead(a))
    .slice(0, 6);

  if (!priority.length) {
    todayTasks.innerHTML = `<div class="empty-box">目前没有任务。</div>`;
  } else {
    todayTasks.innerHTML = priority.map((lead, index) => `
      <article class="task-card">
        <h4>${index + 1}. ${escapeHtml(lead.name)}</h4>
        <p>${escapeHtml(lead.contactName || "未填称呼")} · ${escapeHtml(lead.phone)} · 建议动作：${escapeHtml(nextAction(lead))}</p>
      </article>
    `).join("");
  }

  const topLead = priority[0];
  templateBox.textContent = topLead ? generateMessage(topLead) : "暂无可推荐的话术。";
}

function filteredLeads() {
  return appState.leads.filter((lead) => {
    const haystack = `${lead.name} ${lead.contactName} ${lead.phone} ${lead.region} ${lead.industry} ${lead.notes}`.toLowerCase();
    const keywordOk = !appState.filters.keyword || haystack.includes(appState.filters.keyword);
    const regionOk = !appState.filters.region || lead.region.toLowerCase().includes(appState.filters.region);
    const statusOk = appState.filters.status === "all" || lead.status === appState.filters.status;
    return keywordOk && regionOk && statusOk;
  });
}

function updateStatus(id, status) {
  appState.leads = appState.leads.map((lead) => {
    if (lead.id !== id) return lead;
    return {
      ...lead,
      status,
      followUpDate: status === "contacted" ? today : lead.followUpDate
    };
  });
  renderAll();
}

function deleteLead(id) {
  if (!confirm("确定删除这笔名单？")) return;
  appState.leads = appState.leads.filter((lead) => lead.id !== id);
  renderAll();
}

function copyTemplate(id) {
  const lead = appState.leads.find((item) => item.id === id);
  if (!lead) return;
  navigator.clipboard.writeText(generateMessage(lead))
    .then(() => alert("话术已复制。"))
    .catch(() => alert("复制失败，请手动复制。"));
}

function scoreLead(lead) {
  let score = 0;
  if (lead.phone) score += 20;
  if (lead.contactName) score += 10;
  if (lead.followUpDate && lead.followUpDate <= today) score += 25;
  if (lead.status === "appointment") score += 30;
  if (lead.status === "contacted") score += 18;
  if (lead.status === "new") score += 15;
  if (lead.status === "closed") score -= 5;
  return score;
}

function nextAction(lead) {
  if (lead.status === "new") return "先 WhatsApp 试探，再电话跟进";
  if (lead.status === "contacted") return "今天补 follow up，推动预约";
  if (lead.status === "appointment") return "确认见面时间与需求重点";
  if (lead.status === "closed") return "索取 referral 并建立转介绍";
  return "隔一段时间再养名单";
}

function generateMessage(lead) {
  const name = lead.contactName || "老板";
  return `Hi ${name}，你好，我这边想跟你简单认识一下。\n\n我是做客户保障规划服务的，刚好经过 ${lead.region} 一带，也有在接触 ${lead.industry} 行业的老板。\n\n想问你这几天会不会方便给我 10 分钟，我想简单和你做个认识，也顺便看看有没有适合你的保障整理建议。\n\n如果你方便，我这边可以配合你的时间。`;
}

function exportCSV() {
  const headers = ["店名", "称呼", "电话", "地区", "行业", "来源", "状态", "跟进日期", "备注"];
  const rows = appState.leads.map((lead) => [
    lead.name,
    lead.contactName || "",
    lead.phone,
    lead.region,
    lead.industry,
    lead.source,
    statusMap[lead.status],
    lead.followUpDate || "",
    (lead.notes || "").replace(/\n/g, " ")
  ]);
  const csv = [headers, ...rows]
    .map((row) => row.map((value) => `"${String(value).replace(/"/g, '""')}"`).join(","))
    .join("\n");
  downloadFile(`leadvault-${today}.csv`, csv, "text/csv;charset=utf-8;");
}

function downloadFile(filename, content, mimeType) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function countByStatus(status) {
  return appState.leads.filter((lead) => lead.status === status).length;
}

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}
