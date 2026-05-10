const API = {
  auth: '/api/auth/login',
  medicines: '/api/medicines',
  customers: '/api/customers',
  bills: '/api/bills',
  reports: '/api/reports/summary',
  medicineBackup: '/api/medicines/backup',
  fullBackup: '/api/backup/all'
};

const LOW_STOCK_THRESHOLD = 10;

document.addEventListener('DOMContentLoaded', () => {
  if (sessionStorage.getItem('storageAdmin') !== 'true') {
    window.location.replace('/login.html');
    return;
  }

  if (window.M && M.AutoInit) {
    M.AutoInit();
  }

  const dom = bindDom();
  const currency = new Intl.NumberFormat(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  let medicines = [];
  let customers = [];
  let bills = [];

  function bindDom() {
    return {
      appView: document.getElementById('appView'),
      logoutBtn: document.getElementById('logoutBtn'),
      statusBar: document.getElementById('statusBar'),
      tabs: document.querySelectorAll('.module-tab'),
      modules: document.querySelectorAll('.module'),
      medicineCount: document.getElementById('medicineCount'),
      customerCount: document.getElementById('customerCount'),
      lowStockCount: document.getElementById('lowStockCount'),
      expiredCount: document.getElementById('expiredCount'),
      inventoryValue: document.getElementById('inventoryValue'),
      totalRevenue: document.getElementById('totalRevenue'),
      medTable: document.querySelector('#medTable tbody'),
      medicineEmpty: document.getElementById('medicineEmpty'),
      medicineResultLabel: document.getElementById('medicineResultLabel'),
      medForm: document.getElementById('medForm'),
      formTitle: document.getElementById('formTitle'),
      medId: document.getElementById('medId'),
      name: document.getElementById('name'),
      category: document.getElementById('category'),
      batchNumber: document.getElementById('batchNumber'),
      expiryDate: document.getElementById('expiryDate'),
      quantity: document.getElementById('quantity'),
      price: document.getElementById('price'),
      supplier: document.getElementById('supplier'),
      storageLocation: document.getElementById('storageLocation'),
      searchInput: document.getElementById('searchInput'),
      searchBtn: document.getElementById('searchBtn'),
      showAllMedicinesBtn: document.getElementById('showAllMedicinesBtn'),
      refreshMedicinesBtn: document.getElementById('refreshMedicinesBtn'),
      addMedicineBtn: document.getElementById('addMedicineBtn'),
      saveMedicineBtn: document.getElementById('saveMedicineBtn'),
      medicineFormMessage: document.getElementById('medicineFormMessage'),
      medicineModal: document.getElementById('medicineModal'),
      closeMedicineModalBtn: document.getElementById('closeMedicineModalBtn'),
      resetBtn: document.getElementById('resetBtn'),
      stockTable: document.querySelector('#stockTable tbody'),
      lowStockBtn: document.getElementById('lowStockBtn'),
      nearExpiryDate: document.getElementById('nearExpiryDate'),
      nearExpiryBtn: document.getElementById('nearExpiryBtn'),
      customerTable: document.querySelector('#customerTable tbody'),
      customerForm: document.getElementById('customerForm'),
      customerFormTitle: document.getElementById('customerFormTitle'),
      customerId: document.getElementById('customerId'),
      customerName: document.getElementById('customerName'),
      customerPhone: document.getElementById('customerPhone'),
      customerEmail: document.getElementById('customerEmail'),
      customerAddress: document.getElementById('customerAddress'),
      customerResetBtn: document.getElementById('customerResetBtn'),
      billTable: document.querySelector('#billTable tbody'),
      billForm: document.getElementById('billForm'),
      billCustomer: document.getElementById('billCustomer'),
      billMedicine: document.getElementById('billMedicine'),
      billQuantity: document.getElementById('billQuantity'),
      paymentMethod: document.getElementById('paymentMethod'),
      paymentStatus: document.getElementById('paymentStatus'),
      lowStockReport: document.getElementById('lowStockReport'),
      expiryReport: document.getElementById('expiryReport'),
      recentBillsReport: document.getElementById('recentBillsReport'),
      refreshReportsBtn: document.getElementById('refreshReportsBtn'),
      backupBtn: document.getElementById('backupBtn'),
      fullBackupBtn: document.getElementById('fullBackupBtn')
    };
  }

  async function fetchData(url, opts = {}) {
    const res = await fetch(url, opts);
    const type = res.headers.get('Content-Type') || '';
    const body = type.includes('application/json') ? await res.json() : await res.text();
    if (!res.ok) {
      throw new Error(formatError(body, res.statusText));
    }
    return body;
  }

  function formatError(body, fallback) {
    if (!body) {
      return fallback;
    }
    if (typeof body === 'string') {
      return body;
    }
    return body.message || body.error || Object.values(body).join(', ');
  }

  function setStatus(message, isError = false) {
    dom.statusBar.textContent = message;
    dom.statusBar.classList.toggle('error', isError);
  }

  function toast(message) {
    if (window.M && M.toast) {
      M.toast({ html: message, displayLength: 2400 });
    }
  }

  loadAll();

  dom.logoutBtn.addEventListener('click', () => {
    sessionStorage.removeItem('storageAdmin');
    window.location.href = '/login.html';
  });

  dom.tabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      activateTab(tab.dataset.tab);
    });
  });

  function activateTab(tabName) {
    dom.tabs.forEach((item) => item.classList.toggle('active', item.dataset.tab === tabName));
    dom.modules.forEach((module) => module.classList.toggle('active', module.id === tabName));
  }

  async function loadAll() {
    setStatus('Loading system data...');
    try {
      await Promise.all([loadMedicines(), loadCustomers(), loadBills(), loadReports()]);
      setStatus('System data loaded.');
    } catch (error) {
      setStatus(error.message, true);
    }
  }

  async function loadMedicines(label = 'Showing all medicines') {
    medicines = await fetchData(API.medicines);
    renderMedicines(medicines, label);
    renderStock(medicines);
    populateMedicineSelect();
    updateLocalSummary();
  }

  async function loadCustomers() {
    customers = await fetchData(API.customers);
    renderCustomers(customers);
    populateCustomerSelect();
    updateLocalSummary();
  }

  async function loadBills() {
    bills = await fetchData(API.bills);
    renderBills(bills);
    updateLocalSummary();
  }

  async function loadReports() {
    const report = await fetchData(API.reports);
    renderReports(report);
    updateReportSummary(report);
  }

  function updateLocalSummary() {
    const today = startOfToday();
    const lowStock = medicines.filter((item) => number(item.quantity) < LOW_STOCK_THRESHOLD).length;
    const expired = medicines.filter((item) => item.expiryDate && new Date(`${item.expiryDate}T00:00:00`) < today).length;
    const value = medicines.reduce((sum, item) => sum + number(item.quantity) * number(item.price), 0);
    const revenue = bills.reduce((sum, bill) => sum + number(bill.totalAmount), 0);

    dom.medicineCount.textContent = medicines.length;
    dom.customerCount.textContent = customers.length;
    dom.lowStockCount.textContent = lowStock;
    dom.expiredCount.textContent = expired;
    dom.inventoryValue.textContent = currency.format(value);
    dom.totalRevenue.textContent = currency.format(revenue);
  }

  function updateReportSummary(report) {
    dom.medicineCount.textContent = report.medicineCount ?? medicines.length;
    dom.customerCount.textContent = report.customerCount ?? customers.length;
    dom.lowStockCount.textContent = report.lowStockCount ?? 0;
    dom.expiredCount.textContent = report.expiredCount ?? 0;
    dom.inventoryValue.textContent = currency.format(number(report.inventoryValue));
    dom.totalRevenue.textContent = currency.format(number(report.totalRevenue));
  }

  function renderMedicines(items, label) {
    dom.medTable.replaceChildren();
    dom.medicineResultLabel.textContent = label;
    dom.medicineEmpty.hidden = items.length > 0;
    items.forEach((item) => {
      const row = document.createElement('tr');
      appendCell(row, item.name, 'medicine-name');
      appendCell(row, item.category || '-');
      appendCell(row, item.batchNumber || '-');
      appendExpiryCell(row, item.expiryDate);
      appendStockCell(row, item.quantity);
      appendCell(row, item.supplier || '-');
      appendCell(row, item.storageLocation || '-');
      appendCell(row, currency.format(number(item.price)));
      appendActions(row, item.id, 'medicine');
      dom.medTable.appendChild(row);
    });
  }

  function renderStock(items) {
    dom.stockTable.replaceChildren();
    items.forEach((item) => {
      const row = document.createElement('tr');
      appendCell(row, item.name, 'medicine-name');
      appendStockCell(row, item.quantity);
      appendExpiryCell(row, item.expiryDate);
      appendCell(row, item.storageLocation || '-');
      appendCell(row, stockStatus(item));
      dom.stockTable.appendChild(row);
    });
  }

  function renderCustomers(items) {
    dom.customerTable.replaceChildren();
    items.forEach((customer) => {
      const row = document.createElement('tr');
      appendCell(row, customer.name);
      appendCell(row, customer.phone || '-');
      appendCell(row, customer.email || '-');
      appendCell(row, customer.address || '-');
      appendActions(row, customer.id, 'customer');
      dom.customerTable.appendChild(row);
    });
  }

  function renderBills(items) {
    dom.billTable.replaceChildren();
    items.forEach((bill) => {
      const row = document.createElement('tr');
      appendCell(row, formatDateTime(bill.billedAt));
      appendCell(row, bill.customerName || 'Walk-in Customer');
      appendCell(row, bill.medicineName || '-');
      appendCell(row, bill.quantity);
      appendCell(row, `${bill.paymentMethod || '-'} / ${bill.paymentStatus || '-'}`);
      appendCell(row, currency.format(number(bill.totalAmount)));
      dom.billTable.appendChild(row);
    });
  }

  function renderReports(report) {
    renderList(dom.lowStockReport, report.lowStockItems || [], (item) => [
      item.name,
      `${item.quantity || 0} left`
    ]);
    renderList(dom.expiryReport, report.expiringSoonItems || [], (item) => [
      item.name,
      item.expiryDate || '-'
    ]);
    renderList(dom.recentBillsReport, report.recentBills || [], (bill) => [
      bill.customerName || 'Walk-in Customer',
      currency.format(number(bill.totalAmount))
    ]);
  }

  function renderList(target, items, mapper) {
    target.replaceChildren();
    if (!items.length) {
      const empty = document.createElement('li');
      empty.textContent = 'No records found';
      target.appendChild(empty);
      return;
    }
    items.forEach((item) => {
      const [left, right] = mapper(item);
      const li = document.createElement('li');
      const title = document.createElement('strong');
      const meta = document.createElement('span');
      title.textContent = left;
      meta.textContent = right;
      li.append(title, meta);
      target.appendChild(li);
    });
  }

  function appendCell(row, value, className) {
    const cell = document.createElement('td');
    cell.textContent = value ?? '';
    if (className) {
      cell.className = className;
    }
    row.appendChild(cell);
  }

  function appendExpiryCell(row, value) {
    const cell = document.createElement('td');
    cell.textContent = value || '-';
    const state = expiryClass(value);
    if (state) {
      cell.classList.add(state);
    }
    row.appendChild(cell);
  }

  function appendStockCell(row, quantity) {
    const cell = document.createElement('td');
    const chip = document.createElement('span');
    const count = number(quantity);
    chip.className = `stock-chip ${count === 0 ? 'stock-empty' : count < LOW_STOCK_THRESHOLD ? 'stock-low' : 'stock-ok'}`;
    chip.textContent = count;
    cell.appendChild(chip);
    row.appendChild(cell);
  }

  function appendActions(row, id, type) {
    const cell = document.createElement('td');
    const actions = document.createElement('div');
    actions.className = 'row-actions';
    actions.appendChild(actionButton(id, type, 'edit', 'edit', 'Edit', 'blue darken-2'));
    actions.appendChild(actionButton(id, type, 'delete', 'delete', 'Delete', 'red darken-2'));
    cell.appendChild(actions);
    row.appendChild(cell);
  }

  function actionButton(id, type, action, icon, title, color) {
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.id = id;
    button.dataset.type = type;
    button.dataset.action = action;
    button.className = `btn-small ${color}`;
    button.title = title;
    button.setAttribute('aria-label', title);
    const iconEl = document.createElement('i');
    iconEl.className = 'material-icons';
    iconEl.textContent = icon;
    button.appendChild(iconEl);
    return button;
  }

  dom.medForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    const payload = {
      name: dom.name.value.trim(),
      category: dom.category.value,
      batchNumber: dom.batchNumber.value.trim(),
      expiryDate: dom.expiryDate.value || null,
      quantity: parseInt(dom.quantity.value || '0', 10),
      supplier: dom.supplier.value.trim(),
      storageLocation: dom.storageLocation.value.trim(),
      price: parseFloat(dom.price.value || '0')
    };
    if (!payload.name) {
      showMedicineFormMessage('Medicine name is required.');
      dom.name.focus();
      return;
    }
    try {
      const isUpdate = Boolean(dom.medId.value);
      showMedicineFormMessage('');
      dom.saveMedicineBtn.disabled = true;
      dom.saveMedicineBtn.innerHTML = '<i class="material-icons left">hourglass_top</i>Saving';
      await fetchData(isUpdate ? `${API.medicines}/${dom.medId.value}` : API.medicines, {
        method: isUpdate ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      closeMedicineModal();
      resetMedicineForm();
      toast(isUpdate ? 'Medicine updated' : 'Medicine added');
      try {
        await Promise.all([loadMedicines(), loadReports()]);
        setStatus(isUpdate ? 'Medicine updated.' : 'Medicine added.');
      } catch (refreshError) {
        setStatus(`Medicine saved, but refresh failed: ${refreshError.message}`, true);
      }
    } catch (error) {
      showMedicineFormMessage(error.message);
      setStatus(error.message, true);
    } finally {
      dom.saveMedicineBtn.disabled = false;
      dom.saveMedicineBtn.innerHTML = '<i class="material-icons left">save</i>Save Medicine';
    }
  });

  dom.medTable.addEventListener('click', async (event) => {
    const button = event.target.closest('button');
    if (!button) {
      return;
    }
    const id = button.dataset.id;
    if (button.dataset.action === 'edit') {
      const item = medicines.find((medicine) => String(medicine.id) === String(id));
      if (item) {
        populateMedicineForm(item);
      }
    }
    if (button.dataset.action === 'delete' && confirm('Delete this medicine?')) {
      try {
        await fetchData(`${API.medicines}/${id}`, { method: 'DELETE' });
        await Promise.all([loadMedicines(), loadReports()]);
        toast('Medicine deleted');
      } catch (error) {
        setStatus(error.message, true);
      }
    }
  });

  function populateMedicineForm(item) {
    dom.medId.value = item.id || '';
    dom.name.value = item.name || '';
    dom.category.value = item.category || 'General';
    dom.batchNumber.value = item.batchNumber || '';
    dom.expiryDate.value = item.expiryDate || '';
    dom.quantity.value = item.quantity || 0;
    dom.price.value = number(item.price).toFixed(2);
    dom.supplier.value = item.supplier || '';
    dom.storageLocation.value = item.storageLocation || '';
    dom.formTitle.textContent = 'Edit Medicine';
    openMedicineModal();
    dom.name.focus();
  }

  function resetMedicineForm() {
    dom.medId.value = '';
    dom.medForm.reset();
    dom.category.value = 'Tablet';
    dom.quantity.value = 0;
    dom.price.value = '0.00';
    dom.formTitle.textContent = 'Add Medicine';
    showMedicineFormMessage('');
  }

  function showMedicineFormMessage(message) {
    if (dom.medicineFormMessage) {
      dom.medicineFormMessage.textContent = message;
    }
  }

  function openMedicineModal() {
    dom.medicineModal.hidden = false;
    setTimeout(() => dom.name.focus(), 0);
  }

  function closeMedicineModal() {
    dom.medicineModal.hidden = true;
  }

  dom.addMedicineBtn.addEventListener('click', () => {
    resetMedicineForm();
    openMedicineModal();
  });
  dom.saveMedicineBtn.addEventListener('click', () => {
    if (dom.medForm.requestSubmit) {
      dom.medForm.requestSubmit();
    }
  });
  dom.closeMedicineModalBtn.addEventListener('click', closeMedicineModal);
  dom.medicineModal.addEventListener('click', (event) => {
    if (event.target === dom.medicineModal) {
      closeMedicineModal();
    }
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !dom.medicineModal.hidden) {
      closeMedicineModal();
    }
  });

  dom.resetBtn.addEventListener('click', resetMedicineForm);
  dom.refreshMedicinesBtn.addEventListener('click', () => loadMedicines());
  dom.showAllMedicinesBtn.addEventListener('click', () => {
    dom.searchInput.value = '';
    renderMedicines(medicines, 'Showing all medicines');
  });
  dom.searchBtn.addEventListener('click', runMedicineSearch);
  dom.searchInput.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      runMedicineSearch();
    }
  });

  async function runMedicineSearch() {
    const query = dom.searchInput.value.trim();
    if (!query) {
      renderMedicines(medicines, 'Showing all medicines');
      return;
    }
    const results = await fetchData(`${API.medicines}/search?q=${encodeURIComponent(query)}`);
    renderMedicines(results, `Search results for "${query}"`);
  }

  dom.lowStockBtn.addEventListener('click', async () => {
    const items = await fetchData(`${API.medicines}/lowstock?threshold=${LOW_STOCK_THRESHOLD}`);
    renderStock(items);
    setStatus(`Showing ${items.length} low stock item${items.length === 1 ? '' : 's'}.`);
  });

  dom.nearExpiryBtn.addEventListener('click', async () => {
    if (!dom.nearExpiryDate.value) {
      setStatus('Pick an expiry date first.', true);
      return;
    }
    const items = await fetchData(`${API.medicines}/nearexpiry?before=${encodeURIComponent(dom.nearExpiryDate.value)}`);
    renderStock(items);
    setStatus(`Showing ${items.length} near expiry item${items.length === 1 ? '' : 's'}.`);
  });

  dom.customerForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    const payload = {
      name: dom.customerName.value.trim(),
      phone: dom.customerPhone.value.trim(),
      email: dom.customerEmail.value.trim(),
      address: dom.customerAddress.value.trim()
    };
    if (!payload.name) {
      setStatus('Customer name is required.', true);
      return;
    }
    try {
      const isUpdate = Boolean(dom.customerId.value);
      await fetchData(isUpdate ? `${API.customers}/${dom.customerId.value}` : API.customers, {
        method: isUpdate ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      resetCustomerForm();
      await Promise.all([loadCustomers(), loadReports()]);
      toast(isUpdate ? 'Customer updated' : 'Customer registered');
    } catch (error) {
      setStatus(error.message, true);
    }
  });

  dom.customerTable.addEventListener('click', async (event) => {
    const button = event.target.closest('button');
    if (!button) {
      return;
    }
    const id = button.dataset.id;
    if (button.dataset.action === 'edit') {
      const customer = customers.find((item) => String(item.id) === String(id));
      if (customer) {
        populateCustomerForm(customer);
      }
    }
    if (button.dataset.action === 'delete' && confirm('Delete this customer?')) {
      try {
        await fetchData(`${API.customers}/${id}`, { method: 'DELETE' });
        await Promise.all([loadCustomers(), loadReports()]);
        toast('Customer deleted');
      } catch (error) {
        setStatus(error.message, true);
      }
    }
  });

  function populateCustomerForm(customer) {
    dom.customerId.value = customer.id || '';
    dom.customerName.value = customer.name || '';
    dom.customerPhone.value = customer.phone || '';
    dom.customerEmail.value = customer.email || '';
    dom.customerAddress.value = customer.address || '';
    dom.customerFormTitle.textContent = 'Edit Customer';
  }

  function resetCustomerForm() {
    dom.customerId.value = '';
    dom.customerForm.reset();
    dom.customerFormTitle.textContent = 'Add Customer';
  }

  dom.customerResetBtn.addEventListener('click', resetCustomerForm);

  dom.billForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    const customerId = dom.billCustomer.value ? parseInt(dom.billCustomer.value, 10) : null;
    const payload = {
      customerId,
      medicineId: parseInt(dom.billMedicine.value, 10),
      quantity: parseInt(dom.billQuantity.value || '1', 10),
      paymentMethod: dom.paymentMethod.value,
      paymentStatus: dom.paymentStatus.value
    };
    try {
      await fetchData(API.bills, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      dom.billForm.reset();
      dom.billQuantity.value = 1;
      await Promise.all([loadMedicines(), loadBills(), loadReports()]);
      toast('Bill created and stock updated');
    } catch (error) {
      setStatus(error.message, true);
    }
  });

  function populateCustomerSelect() {
    dom.billCustomer.replaceChildren(option('', 'Walk-in Customer'));
    customers.forEach((customer) => dom.billCustomer.appendChild(option(customer.id, customer.name)));
  }

  function populateMedicineSelect() {
    dom.billMedicine.replaceChildren();
    medicines
      .filter((medicine) => number(medicine.quantity) > 0)
      .forEach((medicine) => {
        dom.billMedicine.appendChild(option(medicine.id, `${medicine.name} (${medicine.quantity} in stock)`));
      });
  }

  function option(value, label) {
    const item = document.createElement('option');
    item.value = value;
    item.textContent = label;
    return item;
  }

  dom.refreshReportsBtn.addEventListener('click', loadReports);

  dom.backupBtn.addEventListener('click', async () => {
    try {
      const text = await fetchData(API.medicineBackup);
      downloadFile('medicines_backup.csv', text, 'text/csv');
      toast('Medicine CSV backup downloaded');
    } catch (error) {
      setStatus(error.message, true);
    }
  });

  dom.fullBackupBtn.addEventListener('click', async () => {
    try {
      const data = await fetchData(API.fullBackup);
      downloadFile('medical_storage_backup.json', JSON.stringify(data, null, 2), 'application/json');
      toast('Full JSON backup downloaded');
    } catch (error) {
      setStatus(error.message, true);
    }
  });

  function downloadFile(fileName, content, type) {
    const blob = new Blob([content], { type });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  }

  function stockStatus(item) {
    if (number(item.quantity) === 0) {
      return 'Out of stock';
    }
    if (number(item.quantity) < LOW_STOCK_THRESHOLD) {
      return 'Low stock';
    }
    if (expiryClass(item.expiryDate) === 'expiry-expired') {
      return 'Expired';
    }
    if (expiryClass(item.expiryDate) === 'expiry-soon') {
      return 'Expiring soon';
    }
    return 'Available';
  }

  function expiryClass(value) {
    if (!value) {
      return '';
    }
    const expiry = new Date(`${value}T00:00:00`);
    const today = startOfToday();
    if (expiry < today) {
      return 'expiry-expired';
    }
    const days = (expiry - today) / 86400000;
    return days <= 30 ? 'expiry-soon' : '';
  }

  function startOfToday() {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return today;
  }

  function number(value) {
    return Number(value || 0);
  }

  function formatDateTime(value) {
    if (!value) {
      return '-';
    }
    return new Date(value).toLocaleString();
  }
});
