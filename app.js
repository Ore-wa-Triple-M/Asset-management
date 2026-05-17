// ── Auth Guard ─────────────────────────────────────────────
(function() {
  const user = localStorage.getItem('av_user');
  if (!user) {
      window.location.href = 'signin.html';
  }
})();

async function refreshData() {
    try {
        const { data: assets, error } = await supabase
            .from('assets')
            .select('*')
            .order('created_at', { ascending: false }); // Latest first

        if (error) throw error;

        // 1. Update Dashboard & Sidebar Counters
        const total = assets.length;
        const available = assets.filter(a => a.status === 'Available').length;
        const assigned = assets.filter(a => a.status === 'Assigned').length;
        const maintenance = assets.filter(a => a.status === 'Under Maintenance').length;

        document.getElementById('s-total').innerText = total;
        document.getElementById('s-available').innerText = available;
        document.getElementById('s-assigned').innerText = assigned;
        document.getElementById('s-maintenance').innerText = maintenance;
        document.getElementById('nav-total').innerText = total;
        

        // 2. Fix "Recent Assets" Section
        const recentList = document.getElementById('recent-assets-list');
        if (recentList) {
            const recent = assets.slice(0, 5); // Get top 5
            recentList.innerHTML = recent.map(asset => `
                <div class="recent-item">
                    <div class="recent-info">
                        <strong>${asset.name}</strong>
                        <span>${asset.category}</span>
                    </div>
                    <span class="badge badge--${asset.status.toLowerCase().replace(/\s+/g, '-')}">${asset.status}</span>
                </div>
            `).join('');
        }

        // 3. Populate Main Table
        renderTable(assets);

    } catch (err) {
        console.error("Bug in refreshData:", err.message);
        toast("Failed to sync with Vault", "error");
    }
}

// Helper to keep table rendering clean
function renderTable(data) {
    const tbody = document.getElementById('assets-tbody');
    if (!tbody) return;

    tbody.innerHTML = data.map(asset => `
        <tr>
            <td class="asset-id">#${asset.id}</td>
            <td class="asset-name">${asset.name}</td>
            <td><span class="chip">${asset.category}</span></td>
            <td class="mono">${asset.serial_number || '—'}</td>
            <td>${asset.assigned_to || '—'}</td>
            <td><span class="badge badge--${asset.status.toLowerCase().replace(/\s+/g, '-')}">${asset.status}</span></td>
            <td>${asset.location || '—'}</td>
            <td>${asset.warranty_date || '—'}</td>
            <td>
                <div class="action-group">
                    <button class="btn btn--icon btn--ghost" onclick="openEditModal(${asset.id})">✏️</button>
                    <button class="btn btn--icon btn--danger" onclick="confirmDelete(${asset.id})">🗑️</button>
                </div>
            </td>
        </tr>
    `).join('');
    document.getElementById('tbl-count').innerText =
    `${data.length} records`;
}







  function openAddModal() {
    currentEditId = null; // Ensure we aren't in 'edit mode'
    document.getElementById('modal-title').innerText = "Add New Asset";
    document.getElementById('asset-form').reset();
    document.getElementById('asset-modal').classList.add('modal--open');
  }
  
  function closeModal(modalId) {
    document.getElementById(modalId).classList.remove('modal--open');
  }






  let currentEditId = null;

async function handleSaveAsset() {
  const form = document.getElementById('asset-form');
  const formData = new FormData(form);
  const assetData = Object.fromEntries(formData.entries());

  const saveBtn = document.getElementById('save-btn');
  saveBtn.disabled = true;
  saveBtn.innerText = "Saving...";

  let result;
  if (currentEditId) {
    // Update existing
    result = await supabase.from('assets').update(assetData).eq('id', currentEditId);
  } else {
    // Create new
    result = await supabase.from('assets').insert([assetData]);
  }

  if (result.error) {
    toast("Save failed!", "error");
  } else {
    toast("Asset saved successfully!", "success");
    closeModal('asset-modal');
    refreshData();
    form.reset();
  }
  
  saveBtn.disabled = false;
  saveBtn.innerText = "💾 Save Asset";
}




let idToDelete = null;

function confirmDelete(id) {
  idToDelete = id;
  document.getElementById('confirm-modal').classList.add('modal--open');
}

document.getElementById('confirm-yes').onclick = async () => {
  const { error } = await supabase.from('assets').delete().eq('id', idToDelete);
  
  if (error) {
    toast("Delete failed", "error");
  } else {
    toast("Asset removed", "success");
    closeModal('confirm-modal');
    refreshData();
  }
};





  
  // Attach listeners to sidebar
  document.querySelectorAll('.nav-item[data-view]').forEach(item => {
    item.onclick = () => switchView(item.dataset.view);
  });



  function handleSearch() {
    const query = document.getElementById('search-input').value.toLowerCase();
    const category = document.getElementById('filter-category').value;
    const status = document.getElementById('filter-status').value;
  
    const rows = document.querySelectorAll('#assets-tbody tr');
  
    rows.forEach(row => {
      const text = row.innerText.toLowerCase();
      const rowCategory = row.cells[2].innerText;
      const rowStatus = row.cells[5].innerText;
  
      const matchesSearch = text.includes(query);
      const matchesCat = !category || rowCategory.includes(category);
      const matchesStat = !status || rowStatus.includes(status);
  
      row.style.display = (matchesSearch && matchesCat && matchesStat) ? '' : 'none';
    });
  }




  // This runs as soon as the page loads
window.onload = () => {
    refreshData(); // Fill the table with data
  };


  function toast(message, type = 'success') {
    const container = document.getElementById('toast-container');
    const t = document.createElement('div');
    
    // Style it based on your CSS variables
    t.style.background = type === 'success' ? 'var(--green)' : 'var(--red)';
    t.style.color = '#fff';
    t.style.padding = '12px 20px';
    t.style.borderRadius = 'var(--radius)';
    t.style.marginBottom = '10px';
    t.style.boxShadow = 'var(--shadow-lg)';
    t.style.fontSize = '13px';
    t.style.fontWeight = '600';
    t.style.animation = 'fadeUp 0.3s ease';
    
    t.innerText = message;
    container.appendChild(t);
    
    // Remove it after 3 seconds
    setTimeout(() => {
      t.style.opacity = '0';
      setTimeout(() => t.remove(), 300);
    }, 3000);
  }









// --- NAVIGATION & FILTERING ---
async function switchView(viewName) {
    // UI switching
    document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
    document.getElementById(`view-${viewName}`).classList.add('active');

    document.querySelectorAll('.nav-item').forEach(item => {
        item.classList.toggle('active', item.dataset.view === viewName);
    });

    // Update Topbar Title
    const titles = { dashboard: "Dashboard", assets: "All Assets", assigned: "Assigned", maintenance: "Maintenance", warranty: "Warranty" };
    document.getElementById('topbar-title').innerText = titles[viewName] || "AssetVault";

    // Dynamic filtering for sub-views
    const { data: assets } = await supabase.from('assets').select('*');
    if (viewName === 'assigned') renderTableData('assigned-tbody', assets.filter(a => a.status === 'Assigned'));
    if (viewName === 'maintenance') renderTableData('maint-tbody', assets.filter(a => a.status === 'Under Maintenance'));
}

function renderTableData(targetId, data) {
    const tbody = document.getElementById(targetId);
    if (!tbody) return;

    if (data.length === 0) {
        tbody.innerHTML = '<tr><td colspan="9" style="text-align:center;padding:20px;">No records found.</td></tr>';
        return;
    }

    tbody.innerHTML = data.map(asset => `
        <tr>
            <td class="asset-id">#${asset.id}</td>
            <td class="asset-name">${asset.name}</td>
            <td><span class="chip">${asset.category}</span></td>
            <td class="mono">${asset.serial_number || '—'}</td>
            <td>${asset.assigned_to || '—'}</td>
            <td><span class="badge badge--${asset.status.toLowerCase().replace(/\s+/g, '-')}">${asset.status}</span></td>
            <td>${asset.location || '—'}</td>
            <td>${asset.warranty_date || '—'}</td>
            <td>
                <div class="action-group">
                    <button class="btn btn--icon btn--ghost" onclick="openEditModal(${asset.id})">✏️</button>
                    <button class="btn btn--icon btn--danger" onclick="confirmDelete(${asset.id})">🗑️</button>
                </div>
            </td>
        </tr>
    `).join('');
}


window.onload = () => {
    refreshData();
    // Attach sidebar listeners
    document.querySelectorAll('.nav-item[data-view]').forEach(item => {
        item.onclick = () => switchView(item.dataset.view);
    });
};



//Edit function
async function openEditModal(id) {

    currentEditId = id;

    const { data, error } = await supabase
        .from('assets')
        .select('*')
        .eq('id', id)
        .single();

    if (error) {
        toast("Failed to load asset", "error");
        return;
    }

    const form = document.getElementById('asset-form');

    form.name.value = data.name;
    form.category.value = data.category;
    form.serial_number.value = data.serial_number;
    form.assigned_to.value = data.assigned_to;
    form.status.value = data.status;
    form.location.value = data.location;
    form.purchase_date.value = data.purchase_date;
    form.warranty_date.value = data.warranty_date;
    form.notes.value = data.notes;

    document.getElementById('modal-title').innerText =
        "Edit Asset";

    document.getElementById('asset-modal')
        .classList.add('modal--open');
}



//Export function
async function handleExportCSV() {

    try {

        const { data: assets, error } = await supabase
            .from('assets')
            .select('*');

        if (error) throw error;

        const formatted = assets.map(asset => ({
            ID: asset.id,
            Name: asset.name,
            Category: asset.category,
            Serial_Number: asset.serial_number,
            Assigned_To: asset.assigned_to,
            Status: asset.status,
            Location: asset.location,
            Purchase_Date: asset.purchase_date,
            Warranty_Date: asset.warranty_date,
            Notes: asset.notes
        }));

        const worksheet =
            XLSX.utils.json_to_sheet(formatted);

        const workbook =
            XLSX.utils.book_new();

        XLSX.utils.book_append_sheet(
            workbook,
            worksheet,
            "Assets"
        );

        XLSX.writeFile(
            workbook,
            "AssetVault_Report.xlsx"
        );

        toast("Spreadsheet exported!", "success");

    } catch (err) {

        console.error(err);

        toast("Export failed", "error");
    }
}


//dashbord filling logic

async function loadDashboardData() {

  // FETCH ALL ASSETS
  const { data: assets, error } = await supabase
      .from('assets')
      .select('*');

  if (error) {
      console.error("Dashboard error:", error);
      return;
  }

  // ===============================
  // STATUS BREAKDOWN
  // ===============================

  const statusCounts = {};

  assets.forEach(asset => {
      const status = asset.status || "Unknown";

      if (!statusCounts[status]) {
          statusCounts[status] = 0;
      }

      statusCounts[status]++;
  });

  const statusList = document.getElementById("status-breakdown");
  statusList.innerHTML = "";

  Object.entries(statusCounts).forEach(([status, count]) => {

      const li = document.createElement("li");

      li.innerHTML = `
          <span>${status}</span>
          <strong>${count}</strong>
      `;

      statusList.appendChild(li);
  });

  // ===============================
  // TOP CATEGORIES
  // ===============================

  const categoryCounts = {};

  assets.forEach(asset => {
      const category = asset.category || "Other";

      if (!categoryCounts[category]) {
          categoryCounts[category] = 0;
      }

      categoryCounts[category]++;
  });

  const categoryBars = document.getElementById("category-bars");
  categoryBars.innerHTML = "";

  const maxCount = Math.max(...Object.values(categoryCounts));

  Object.entries(categoryCounts).forEach(([category, count]) => {

      const percent = (count / maxCount) * 100;

      const div = document.createElement("div");

      div.innerHTML = `
          <p>${category} (${count})</p>

          <div class="bar-bg">
              <div class="bar-fill" style="width:${percent}%"></div>
          </div>
      `;

      categoryBars.appendChild(div);
  });
}

// RUN IT
loadDashboardData();