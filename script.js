// Firebase Config
const firebaseConfig = {
  apiKey: "AIzaSyDDtR8gFfi5y_TdTW2BxMgFrtCRXLcGetc",
  authDomain: "credit-manager-6e9eb.firebaseapp.com",
  projectId: "credit-manager-6e9eb"
};

firebase.initializeApp(firebaseConfig);
const auth = firebase.auth();
const db = firebase.firestore();

let userId = null;
let credits = [];
let selectedId = null;
let chart;

// 🔐 SIGNUP
function signup() {
  const email = document.getElementById('email').value;
  const pass = document.getElementById('password').value;

  auth.createUserWithEmailAndPassword(email, pass)
    .then(() => alert("Signup Success"))
    .catch(err => alert(err.message));
}

// 🔐 LOGIN
function login() {
  const email = document.getElementById('email').value;
  const pass = document.getElementById('password').value;

  auth.signInWithEmailAndPassword(email, pass)
    .then(res => {
      userId = res.user.uid;
      document.getElementById('authSection').style.display = "none";
      document.getElementById('app').style.display = "block";
      loadData();
    })
    .catch(err => alert(err.message));
}

// ☁️ SAVE
function save() {
  if (!userId) return;
  db.collection("users").doc(userId).set({ credits });
}

// ☁️ LOAD
function loadData() {
  db.collection("users").doc(userId).get().then(doc => {
    if (doc.exists) credits = doc.data().credits || [];
    renderDropdown();
  });
}

// ➕ ADD CREDIT ACCOUNT
function addCredit() {
  const title = document.getElementById('creditTitle').value;
  if (!title) return;

  credits.push({
    id: Date.now(),
    title,
    balance: 0,
    transactions: [],
    notes: ''
  });

  document.getElementById('creditTitle').value = '';
  save();
  renderDropdown();
}

// 🔽 DROPDOWN
function renderDropdown() {
  const d = document.getElementById('creditDropdown');
  d.innerHTML = '<option value="">Select Account</option>';

  credits.forEach(c => {
    d.innerHTML += `<option value="${c.id}">${c.title}</option>`;
  });
}

// 🎯 SELECT ACCOUNT
function selectCredit(id) {
  selectedId = Number(id);
  renderAll();
  renderChart();
}

// 💰 ADD MONEY
function addMoney() {
  const amount = Number(document.getElementById('amount').value);
  const c = getSelected();

  if (!c || amount <= 0) return;

  c.balance += amount;

  c.transactions.push({
    type: 'credit',
    amount: amount,
    desc: 'Added Money'
  });

  clearInputs();
  save();
  renderAll();
  renderChart();
}

// 💸 SPEND MONEY
function spendMoney() {
  const amount = Number(document.getElementById('amount').value);
  const desc = document.getElementById('desc').value;

  const c = getSelected();

  if (!c || amount <= 0 || !desc) return;

  if (c.balance < amount) {
    alert("Insufficient Balance");
    return;
  }

  c.balance -= amount;

  c.transactions.push({
    type: 'debit',
    amount: amount,
    desc: desc
  });

  clearInputs();
  save();
  renderAll();
  renderChart();
}

// 📝 NOTES
function saveNotes() {
  const c = getSelected();
  if (!c) return;

  c.notes = document.getElementById('notes').value;
  save();
  alert("Notes Saved");
}

// 📊 RENDER DATA
function renderAll() {
  const c = getSelected();
  if (!c) return;

  let added = 0;
  let spent = 0;

  c.transactions.forEach(t => {
    if (t.type === 'credit') added += t.amount;
    else if (t.type === 'debit') spent += t.amount;
  });

  document.getElementById('balance').innerText = c.balance;
  document.getElementById('added').innerText = added;
  document.getElementById('spent').innerText = spent;

  const list = document.getElementById('transactions');
  list.innerHTML = '';

  c.transactions.slice().reverse().forEach(t => {
    list.innerHTML += `
      <li class="list-group-item">
        ${t.type === 'credit' ? '➕' : '➖'} ₹${t.amount} - ${t.desc || ''}
      </li>
    `;
  });
}

// 📊 CHART
function renderChart() {
  const c = getSelected();
  if (!c) return;

  let credit = 0, debit = 0;

  c.transactions.forEach(t => {
    if (t.type === 'credit') credit += t.amount;
    else debit += t.amount;
  });

  if (chart) chart.destroy();

  chart = new Chart(document.getElementById('myChart'), {
    type: 'doughnut',
    data: {
      labels: ['Added', 'Spent'],
      datasets: [{
        data: [credit, debit]
      }]
    }
  });
}

// 🧾 PRINT PDF
function printPDF() {
  const c = getSelected();
  if (!c) return;

  let content = `
    <h2>${c.title}</h2>
    <p><b>Balance:</b> ₹${c.balance}</p>
    <p><b>Transactions:</b></p>
    <ul>
  `;

  c.transactions.forEach(t => {
    content += `<li>${t.type} - ₹${t.amount} - ${t.desc || ''}</li>`;
  });

  content += `</ul>`;

  const win = window.open('', '', 'width=800,height=600');
  win.document.write(content);
  win.print();
}

// 🔧 HELPERS
function getSelected() {
  return credits.find(c => c.id === selectedId);
}

function clearInputs() {
  document.getElementById('amount').value = '';
  document.getElementById('desc').value = '';
}