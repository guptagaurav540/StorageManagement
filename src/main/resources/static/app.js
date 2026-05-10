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
      billItems: document.getElementById('billItems'),
      addBillItemBtn: document.getElementById('addBillItemBtn'),
      billDetailModal: document.getElementById('billDetailModal'),
      closeBillDetailModalBtn: document.getElementById('closeBillDetailModalBtn'),
      billDetailTitle: document.getElementById('billDetailTitle'),
      billDetailMeta: document.getElementById('billDetailMeta'),
      billDetailCustomer: document.getElementById('billDetailCustomer'),
      billDetailTotal: document.getElementById('billDetailTotal'),
      billDetailItems: document.getElementById('billDetailItems'),
      legacyBillMedicine: document.getElementById('billMedicine'),
      legacyBillQuantity: document.getElementById('billQuantity'),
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

  function replaceChildrenSafe(target, ...children) {
    if (target) {
      target.replaceChildren(...children);
    }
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

  ensureBillItemControls();
  bindBillItemControls();
  resetBillItems();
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
    replaceChildrenSafe(dom.medTable);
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
    replaceChildrenSafe(dom.stockTable);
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
    replaceChildrenSafe(dom.customerTable);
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
    replaceChildrenSafe(dom.billTable);
    items.forEach((bill) => {
      const row = document.createElement('tr');
      appendBillViewAction(row, bill.id);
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
    if (!target) {
      return;
    }
    replaceChildrenSafe(target);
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

  function appendBillViewAction(row, id) {
    const cell = document.createElement('td');
    const actions = document.createElement('div');
    actions.className = 'row-actions';
    actions.appendChild(actionButton(id, 'bill', 'view', 'visibility', 'View bill details', 'blue darken-2'));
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
    if (event.key === 'Escape' && dom.billDetailModal && !dom.billDetailModal.hidden) {
      closeBillDetailModal();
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

  dom.billTable.addEventListener('click', (event) => {
    const button = event.target.closest('button[data-type="bill"][data-action="view"]');
    if (!button) {
      return;
    }
    const bill = bills.find((item) => String(item.id) === button.dataset.id);
    if (bill) {
      openBillDetailModal(bill);
    }
  });

  function openBillDetailModal(bill) {
    if (!dom.billDetailModal) {
      setStatus(describeBillForStatus(bill));
      return;
    }

    dom.billDetailTitle.textContent = `Bill #${bill.id || '-'}`;
    dom.billDetailMeta.textContent = `${formatDateTime(bill.billedAt)} | ${bill.paymentMethod || '-'} / ${bill.paymentStatus || '-'}`;
    dom.billDetailCustomer.textContent = bill.customerName || 'Walk-in Customer';
    dom.billDetailTotal.textContent = currency.format(number(bill.totalAmount));
    replaceChildrenSafe(dom.billDetailItems);
    parseBillItems(bill).forEach((item) => {
      const row = document.createElement('tr');
      appendCell(row, item.name);
      appendCell(row, item.quantity || '-');
      dom.billDetailItems.appendChild(row);
    });
    dom.billDetailModal.hidden = false;
  }

  function closeBillDetailModal() {
    if (dom.billDetailModal) {
      dom.billDetailModal.hidden = true;
    }
  }

  function parseBillItems(bill) {
    if (Array.isArray(bill.items) && bill.items.length) {
      return bill.items.map((item) => ({
        name: item.medicineName || item.name || 'Medicine',
        quantity: item.quantity
      }));
    }

    const summary = bill.medicineName || '-';
    return summary.split(',').map((part) => {
      const trimmed = part.trim();
      const match = trimmed.match(/^(.*)\s+x\s+(\d+)$/i);
      return {
        name: match ? match[1].trim() : trimmed,
        quantity: match ? match[2] : bill.quantity
      };
    });
  }

  function describeBillForStatus(bill) {
    const items = parseBillItems(bill).map((item) => `${item.name} x ${item.quantity || '-'}`).join(', ');
    return `Purchased medicines: ${items}`;
  }

  if (dom.closeBillDetailModalBtn) {
    dom.closeBillDetailModalBtn.addEventListener('click', closeBillDetailModal);
  }
  if (dom.billDetailModal) {
    dom.billDetailModal.addEventListener('click', (event) => {
      if (event.target === dom.billDetailModal) {
        closeBillDetailModal();
      }
    });
  }

  dom.billForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    const customerId = dom.billCustomer.value ? parseInt(dom.billCustomer.value, 10) : null;
    const payload = {
      customerId,
      items: collectBillItems(),
      paymentMethod: dom.paymentMethod.value,
      paymentStatus: dom.paymentStatus.value
    };
    if (!payload.items.length) {
      setStatus('Add at least one medicine to create a bill.', true);
      return;
    }
    const stockError = validateBillStock(payload.items);
    if (stockError) {
      setStatus(stockError, true);
      return;
    }
    try {
      await createBill(payload);
      dom.billForm.reset();
      resetBillItems();
      await Promise.all([loadMedicines(), loadBills(), loadReports()]);
      toast('Bill created and stock updated');
    } catch (error) {
      setStatus(error.message, true);
    }
  });

  async function createBill(payload) {
    if (payload.items.length === 1) {
      const item = payload.items[0];
      await postBill({
        customerId: payload.customerId,
        medicineId: item.medicineId,
        quantity: item.quantity,
        paymentMethod: payload.paymentMethod,
        paymentStatus: payload.paymentStatus
      });
      return;
    }

    try {
      await postBill(payload);
    } catch (error) {
      if (!error.message.includes('Medicine is required')) {
        throw error;
      }
      for (const item of payload.items) {
        await postBill({
          customerId: payload.customerId,
          medicineId: item.medicineId,
          quantity: item.quantity,
          paymentMethod: payload.paymentMethod,
          paymentStatus: payload.paymentStatus
        });
      }
    }
  }

  async function postBill(payload) {
    return fetchData(API.bills, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
  }

  function populateCustomerSelect() {
    replaceChildrenSafe(dom.billCustomer, option('', 'Walk-in Customer'));
    if (!dom.billCustomer) {
      return;
    }
    customers.forEach((customer) => dom.billCustomer.appendChild(option(customer.id, customer.name)));
  }

  function populateMedicineSelect() {
    getBillItemsContainer()?.querySelectorAll('.bill-medicine').forEach((select) => {
      const selected = select.value;
      fillMedicineSelect(select);
      if ([...select.options].some((item) => item.value === selected)) {
        select.value = selected;
      }
    });
  }

  function resetBillItems() {
    const billItems = getBillItemsContainer();
    if (!billItems) {
      return;
    }
    replaceChildrenSafe(billItems);
    addBillItemRow();
  }

  function addBillItemRow() {
    const billItems = getBillItemsContainer();
    if (!billItems) {
      setStatus('Billing form is not ready. Refresh the page and try again.', true);
      return;
    }
    const row = document.createElement('div');
    row.className = 'bill-item-row';

    const medicineSelect = document.createElement('select');
    medicineSelect.className = 'browser-default bill-medicine';
    medicineSelect.required = true;
    fillMedicineSelect(medicineSelect);

    const quantityInput = document.createElement('input');
    quantityInput.className = 'bill-quantity';
    quantityInput.type = 'number';
    quantityInput.min = '1';
    quantityInput.value = '1';

    const removeButton = document.createElement('button');
    removeButton.type = 'button';
    removeButton.className = 'btn-flat icon-action bill-item-remove';
    removeButton.title = 'Remove medicine';
    removeButton.setAttribute('aria-label', 'Remove medicine');
    const icon = document.createElement('i');
    icon.className = 'material-icons';
    icon.textContent = 'delete';
    removeButton.appendChild(icon);
    removeButton.addEventListener('click', () => {
      if (billItems.children.length > 1) {
        row.remove();
      } else {
        medicineSelect.value = '';
        quantityInput.value = '1';
      }
    });

    row.append(medicineSelect, quantityInput, removeButton);
    billItems.appendChild(row);
  }

  function fillMedicineSelect(select) {
    replaceChildrenSafe(select, option('', 'Select medicine'));
    medicines
      .filter((medicine) => number(medicine.quantity) > 0)
      .forEach((medicine) => {
        select.appendChild(option(medicine.id, `${medicine.name} (${medicine.quantity} in stock)`));
      });
  }

  function collectBillItems() {
    const billItems = getBillItemsContainer();
    if (!billItems) {
      return [];
    }
    return [...billItems.querySelectorAll('.bill-item-row')]
      .map((row) => ({
        medicineId: parseInt(row.querySelector('.bill-medicine').value, 10),
        quantity: parseInt(row.querySelector('.bill-quantity').value || '1', 10)
      }))
      .filter((item) => Number.isInteger(item.medicineId) && item.quantity > 0);
  }

  function validateBillStock(items) {
    const requested = new Map();
    items.forEach((item) => requested.set(item.medicineId, (requested.get(item.medicineId) || 0) + item.quantity));
    for (const [medicineId, quantity] of requested.entries()) {
      const medicine = medicines.find((item) => number(item.id) === medicineId);
      const available = medicine ? number(medicine.quantity) : 0;
      if (quantity > available) {
        return `Insufficient stock for ${medicine ? medicine.name : 'selected medicine'}. Available quantity: ${available}`;
      }
    }
    return '';
  }

  function option(value, label) {
    const item = document.createElement('option');
    item.value = value;
    item.textContent = label;
    return item;
  }

  function ensureBillItemControls() {
    if (!dom.billForm || dom.billItems) {
      return;
    }

    const heading = document.createElement('div');
    heading.className = 'bill-items-heading';
    const label = document.createElement('span');
    label.textContent = 'Medicines';

    const addButton = document.createElement('button');
    addButton.id = 'addBillItemBtn';
    addButton.type = 'button';
    addButton.className = 'btn-flat icon-action';
    addButton.title = 'Add medicine';
    addButton.setAttribute('aria-label', 'Add medicine');
    const icon = document.createElement('i');
    icon.className = 'material-icons';
    icon.textContent = 'add';
    addButton.appendChild(icon);

    const items = document.createElement('div');
    items.id = 'billItems';
    items.className = 'bill-items';

    heading.append(label, addButton);
    const anchor = dom.legacyBillMedicine?.previousElementSibling || dom.paymentMethod?.previousElementSibling;
    if (anchor) {
      dom.billForm.insertBefore(heading, anchor);
      dom.billForm.insertBefore(items, anchor);
    } else {
      dom.billForm.append(heading, items);
    }

    [dom.legacyBillMedicine, dom.legacyBillQuantity].forEach((element) => {
      if (!element) {
        return;
      }
      const oldLabel = dom.billForm.querySelector(`label[for="${element.id}"]`);
      if (oldLabel) {
        oldLabel.hidden = true;
      }
      element.hidden = true;
    });

    dom.billItems = items;
    dom.addBillItemBtn = addButton;
  }

  function bindBillItemControls() {
    const addButton = document.getElementById('addBillItemBtn');
    if (addButton) {
      dom.addBillItemBtn = addButton;
    }
    if (dom.billForm) {
      dom.billForm.addEventListener('click', (event) => {
        if (event.target.closest('#addBillItemBtn')) {
          event.preventDefault();
          addBillItemRow();
        }
      });
    }
  }

  function getBillItemsContainer() {
    dom.billItems = document.getElementById('billItems');
    return dom.billItems;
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
