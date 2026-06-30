const expenseCategories = [
  "Arriendo / Dividendo",
  "Gasto común",
  "Colegiaturas",
  "Supermercado / Feria",
  "Servicios básicos",
  "Transporte",
  "Salud",
  "Mascotas",
  "Ahorro",
  "Ocio",
  "Otros gastos",
];

const incomeCategories = [
  "Sueldo",
  "Honorarios",
  "Pensión",
  "Bono",
  "Arriendo recibido",
  "Otros ingresos",
];

const quickExpenses = [
  ["Arriendo / Dividendo", "AD"],
  ["Gasto común", "GC"],
  ["Colegiaturas", "CO"],
  ["Supermercado / Feria", "SF"],
  ["Servicios básicos", "SB"],
  ["Transporte", "TR"],
  ["Salud", "SA"],
  ["Ahorro", "AH"],
];

const storageKey = "finanzas-familia-v1";
const formatter = new Intl.NumberFormat("es-CL", {
  style: "currency",
  currency: "CLP",
  maximumFractionDigits: 0,
});

const state = loadState();
let currentType = "expense";
let editingMonth = monthKey(new Date());

const el = {
  monthInput: document.querySelector("#monthInput"),
  prevMonth: document.querySelector("#prevMonth"),
  nextMonth: document.querySelector("#nextMonth"),
  balanceAmount: document.querySelector("#balanceAmount"),
  incomeAmount: document.querySelector("#incomeAmount"),
  expenseAmount: document.querySelector("#expenseAmount"),
  spentPercent: document.querySelector("#spentPercent"),
  remainingAmount: document.querySelector("#remainingAmount"),
  spentBar: document.querySelector("#spentBar"),
  expenseType: document.querySelector("#expenseType"),
  incomeType: document.querySelector("#incomeType"),
  entryForm: document.querySelector("#entryForm"),
  description: document.querySelector("#description"),
  amount: document.querySelector("#amount"),
  date: document.querySelector("#date"),
  category: document.querySelector("#category"),
  person: document.querySelector("#person"),
  submitButton: document.querySelector("#submitButton"),
  quickGrid: document.querySelector("#quickGrid"),
  categoryList: document.querySelector("#categoryList"),
  personList: document.querySelector("#personList"),
  movementList: document.querySelector("#movementList"),
  typeFilter: document.querySelector("#typeFilter"),
  exportCsv: document.querySelector("#exportCsv"),
  addPersonButton: document.querySelector("#addPersonButton"),
  personDialog: document.querySelector("#personDialog"),
  newPersonName: document.querySelector("#newPersonName"),
  savePerson: document.querySelector("#savePerson"),
  peopleChips: document.querySelector("#peopleChips"),
  emptyState: document.querySelector("#emptyState"),
};

function loadState() {
  const fallback = {
    people: ["Familia", "Persona 1", "Persona 2"],
    movements: sampleMovements(),
  };

  try {
    const saved = JSON.parse(localStorage.getItem(storageKey));
    if (!saved || !Array.isArray(saved.movements) || !Array.isArray(saved.people)) {
      return fallback;
    }
    return saved;
  } catch {
    return fallback;
  }
}

function sampleMovements() {
  const today = new Date();
  const base = monthKey(today);
  return [
    createMovement("expense", "Arriendo", 650000, `${base}-05`, "Arriendo / Dividendo", "Familia"),
    createMovement("expense", "Supermercado", 125000, `${base}-08`, "Supermercado / Feria", "Familia"),
    createMovement("income", "Sueldo", 1200000, `${base}-01`, "Sueldo", "Persona 1"),
  ];
}

function saveState() {
  localStorage.setItem(storageKey, JSON.stringify(state));
}

function createMovement(type, description, amount, date, category, person) {
  return {
    id: crypto.randomUUID(),
    type,
    description,
    amount: Number(amount),
    date,
    category,
    person,
  };
}

function monthKey(date) {
  const value = date instanceof Date ? date : new Date(`${date}T00:00:00`);
  return `${value.getFullYear()}-${String(value.getMonth() + 1).padStart(2, "0")}`;
}

function dateInMonth(month) {
  const today = new Date();
  const lastDay = new Date(`${month}-01T00:00:00`);
  lastDay.setMonth(lastDay.getMonth() + 1, 0);
  const day = month === monthKey(today) ? Math.min(today.getDate(), lastDay.getDate()) : 1;
  return `${month}-${String(day).padStart(2, "0")}`;
}

function toNumber(value) {
  return Number(String(value).replace(/[^\d]/g, "")) || 0;
}

function setType(type) {
  currentType = type;
  el.expenseType.classList.toggle("active", type === "expense");
  el.incomeType.classList.toggle("active", type === "income");
  el.submitButton.textContent = type === "expense" ? "Agregar gasto" : "Agregar ingreso";
  renderCategories();
}

function renderCategories() {
  const categories = currentType === "expense" ? expenseCategories : incomeCategories;
  el.category.innerHTML = categories.map((category) => `<option>${category}</option>`).join("");
}

function renderPeople() {
  el.person.innerHTML = state.people.map((person) => `<option>${person}</option>`).join("");
  el.peopleChips.innerHTML = state.people
    .map(
      (person) => `
        <span class="chip">
          ${person}
          <button type="button" data-person="${person}" aria-label="Eliminar ${person}">x</button>
        </span>
      `,
    )
    .join("");
}

function renderQuickButtons() {
  el.quickGrid.innerHTML = quickExpenses
    .map(
      ([name, initials]) => `
        <button class="quick-button" type="button" data-category="${name}">
          <span class="quick-icon">${initials}</span>
          <span>${name}</span>
        </button>
      `,
    )
    .join("");
}

function visibleMovements() {
  return state.movements
    .filter((movement) => monthKey(movement.date) === editingMonth)
    .filter((movement) => el.typeFilter.value === "all" || movement.type === el.typeFilter.value)
    .sort((a, b) => b.date.localeCompare(a.date));
}

function monthMovements() {
  return state.movements.filter((movement) => monthKey(movement.date) === editingMonth);
}

function totalsFor(movements) {
  return movements.reduce(
    (totals, movement) => {
      totals[movement.type] += movement.amount;
      return totals;
    },
    { income: 0, expense: 0 },
  );
}

function renderSummary() {
  const totals = totalsFor(monthMovements());
  const balance = totals.income - totals.expense;
  const spent = totals.income > 0 ? Math.min(100, Math.round((totals.expense / totals.income) * 100)) : 0;

  el.incomeAmount.textContent = formatter.format(totals.income);
  el.expenseAmount.textContent = formatter.format(totals.expense);
  el.balanceAmount.textContent = formatter.format(balance);
  el.spentPercent.textContent = `${spent}% usado`;
  el.remainingAmount.textContent = `${formatter.format(balance)} disponible`;
  el.spentBar.style.width = `${spent}%`;
}

function groupAmounts(movements, key) {
  const grouped = new Map();
  movements.forEach((movement) => {
    grouped.set(movement[key], (grouped.get(movement[key]) || 0) + movement.amount);
  });
  return [...grouped.entries()].sort((a, b) => b[1] - a[1]);
}

function renderBars(container, rows, total) {
  if (!rows.length) {
    container.innerHTML = `<p class="movement-meta">Sin datos por ahora.</p>`;
    return;
  }

  container.innerHTML = rows
    .map(([name, amount]) => {
      const width = total > 0 ? Math.max(4, Math.round((amount / total) * 100)) : 0;
      return `
        <div class="bar">
          <div class="bar-head">
            <span>${name}</span>
            <span>${formatter.format(amount)}</span>
          </div>
          <div class="bar-track"><div class="bar-fill" style="width: ${width}%"></div></div>
        </div>
      `;
    })
    .join("");
}

function renderBreakdown() {
  const expenses = monthMovements().filter((movement) => movement.type === "expense");
  const totalExpense = expenses.reduce((sum, movement) => sum + movement.amount, 0);
  renderBars(el.categoryList, groupAmounts(expenses, "category"), totalExpense);
  renderBars(el.personList, groupAmounts(monthMovements(), "person"), totalsFor(monthMovements()).income + totalExpense);
}

function renderMovements() {
  const movements = visibleMovements();
  if (!movements.length) {
    el.movementList.innerHTML = "";
    el.movementList.append(el.emptyState.content.cloneNode(true));
    return;
  }

  el.movementList.innerHTML = movements
    .map(
      (movement) => `
        <article class="movement-row">
          <div class="movement-main">
            <div class="movement-title">${movement.description}</div>
            <div class="movement-meta">${movement.date} · ${movement.category} · ${movement.person}</div>
          </div>
          <strong class="movement-amount ${movement.type}">
            ${movement.type === "income" ? "+" : "-"}${formatter.format(movement.amount)}
          </strong>
          <button class="delete-button" type="button" data-id="${movement.id}" aria-label="Eliminar ${movement.description}">x</button>
        </article>
      `,
    )
    .join("");
}

function renderAll() {
  el.monthInput.value = editingMonth;
  renderPeople();
  renderSummary();
  renderBreakdown();
  renderMovements();
}

function shiftMonth(direction) {
  const date = new Date(`${editingMonth}-02T00:00:00`);
  date.setMonth(date.getMonth() + direction);
  editingMonth = monthKey(date);
  el.date.value = dateInMonth(editingMonth);
  renderAll();
}

function downloadCsv() {
  const header = ["fecha", "tipo", "descripcion", "categoria", "persona", "monto"];
  const rows = state.movements
    .slice()
    .sort((a, b) => a.date.localeCompare(b.date))
    .map((movement) => [
      movement.date,
      movement.type === "income" ? "ingreso" : "gasto",
      movement.description,
      movement.category,
      movement.person,
      movement.amount,
    ]);
  const csv = [header, ...rows]
    .map((row) => row.map((cell) => `"${String(cell).replaceAll('"', '""')}"`).join(","))
    .join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "finanzas-familiares.csv";
  link.click();
  URL.revokeObjectURL(url);
}

function wireEvents() {
  el.expenseType.addEventListener("click", () => setType("expense"));
  el.incomeType.addEventListener("click", () => setType("income"));
  el.prevMonth.addEventListener("click", () => shiftMonth(-1));
  el.nextMonth.addEventListener("click", () => shiftMonth(1));
  el.monthInput.addEventListener("change", () => {
    editingMonth = el.monthInput.value || monthKey(new Date());
    renderAll();
  });
  el.typeFilter.addEventListener("change", renderMovements);
  el.exportCsv.addEventListener("click", downloadCsv);
  el.addPersonButton.addEventListener("click", () => el.personDialog.showModal());

  el.quickGrid.addEventListener("click", (event) => {
    const button = event.target.closest("[data-category]");
    if (!button) return;
    setType("expense");
    el.category.value = button.dataset.category;
    el.description.value = button.dataset.category;
    el.amount.focus();
  });

  el.amount.addEventListener("input", () => {
    const amount = toNumber(el.amount.value);
    el.amount.value = amount ? amount.toLocaleString("es-CL") : "";
  });

  el.entryForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const amount = toNumber(el.amount.value);
    if (!amount) return;

    state.movements.push(
      createMovement(
        currentType,
        el.description.value.trim(),
        amount,
        el.date.value,
        el.category.value,
        el.person.value,
      ),
    );
    saveState();
    el.entryForm.reset();
    el.date.value = dateInMonth(editingMonth);
    setType(currentType);
    renderAll();
  });

  el.movementList.addEventListener("click", (event) => {
    const button = event.target.closest("[data-id]");
    if (!button) return;
    state.movements = state.movements.filter((movement) => movement.id !== button.dataset.id);
    saveState();
    renderAll();
  });

  el.savePerson.addEventListener("click", () => {
    const name = el.newPersonName.value.trim();
    if (!name || state.people.includes(name)) return;
    state.people.push(name);
    el.newPersonName.value = "";
    saveState();
    renderAll();
  });

  el.peopleChips.addEventListener("click", (event) => {
    const button = event.target.closest("[data-person]");
    if (!button || state.people.length === 1) return;
    state.people = state.people.filter((person) => person !== button.dataset.person);
    state.movements.forEach((movement) => {
      if (movement.person === button.dataset.person) movement.person = state.people[0];
    });
    saveState();
    renderAll();
  });
}

function boot() {
  el.date.value = dateInMonth(editingMonth);
  renderCategories();
  renderQuickButtons();
  wireEvents();
  renderAll();

  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("./sw.js").catch(() => {});
  }
}

boot();
