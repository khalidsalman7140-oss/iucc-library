// IUCC Library - Main Application
const SPECIALTIES = [
  { id: 'ai', name: 'الذكاء الاصطناعي', icon: '🤖', color: '#0ea5e9', desc: 'تعلم الآلة، التعلم العميق، معالجة اللغات الطبيعية، الرؤية الحاسوبية' },
  { id: 'cyber', name: 'الأمن السيبراني', icon: '🛡️', color: '#ef4444', desc: 'حماية الشبكات، اختبار الاختراق، التحقيق الجنائي الرقمي، التشفير' },
  { id: 'it', name: 'تقنية المعلومات', icon: '💻', color: '#10b981', desc: 'برمجة الويب، قواعد البيانات، إدارة الأنظمة، الحوسبة السحابية' },
  { id: 'decor', name: 'التصميم الداخلي', icon: '🏠', color: '#f59e0b', desc: 'تصميم المساحات، الديكور الداخلي، الألوان والإضاءة، المواد والتشطيبات' },
  { id: 'graphic', name: 'التصميم الجرافيكي', icon: '🎨', color: '#8b5cf6', desc: 'تصميم الهوية البصرية، UI/UX، التصميم الإعلاني، الجرافيك المتحرك' },
  { id: 'network', name: 'شبكات الحاسوب', icon: '🌐', color: '#06b6d4', desc: 'تصميم الشبكات، بروتوكولات الاتصال، أمن الشبكات، إدارة البنية التحتية' },
  { id: 'database', name: 'إدارة قواعد البيانات', icon: '🗄️', color: '#ec4899', desc: 'SQL، NoSQL، إدارة البيانات، تحليل البيانات، Big Data' },
  { id: 'software', name: 'هندسة البرمجيات', icon: '⚙️', color: '#6366f1', desc: 'تحليل النظم، تصميم البرمجيات، اختبار البرمجيات، إدارة المشاريع' },
  { id: 'multimedia', name: 'الوسائط المتعددة', icon: '🎬', color: '#f97316', desc: 'تحرير الفيديو، المونتاج، التصميم الصوتي، الرسوم المتحركة' },
  { id: 'web', name: 'تطوير الويب', icon: '🌐', color: '#14b8a6', desc: 'Frontend، Backend، Full Stack، تطوير تطبيقات الويب التقدمية' }
];

const CATEGORIES = [
  { id: 'all', name: 'الكل', icon: '📁' },
  { id: 'books', name: 'الكتب', icon: '📚' },
  { id: 'summaries', name: 'الملخصات', icon: '📝' },
  { id: 'exams', name: 'نماذج الاختبارات', icon: '📋' },
  { id: 'images', name: 'الصور', icon: '🖼️' },
  { id: 'archives', name: 'الملفات المضغوطة', icon: '📦' },
  { id: 'videos', name: 'الفيديوهات', icon: '🎬' },
  { id: 'audio', name: 'الصوتيات', icon: '🎵' }
];

const FILE_TYPES = {
  pdf: { icon: '📄', color: '#ef4444', label: 'PDF' },
  doc: { icon: '📝', color: '#3b82f6', label: 'Word' },
  docx: { icon: '📝', color: '#3b82f6', label: 'Word' },
  zip: { icon: '📦', color: '#f59e0b', label: 'ZIP' },
  rar: { icon: '📦', color: '#f59e0b', label: 'RAR' },
  image: { icon: '🖼️', color: '#10b981', label: 'صورة' },
  jpg: { icon: '🖼️', color: '#10b981', label: 'JPG' },
  png: { icon: '🖼️', color: '#10b981', label: 'PNG' },
  mp4: { icon: '🎬', color: '#8b5cf6', label: 'فيديو' },
  mp3: { icon: '🎵', color: '#ec4899', label: 'صوت' }
};

let currentSpecialty = null;
let currentCategory = 'all';
let adminTapCount = 0;
let adminTapTimer = null;
let deferredPrompt = null;

// Toast notifications
const showToast = (message, type = 'info') => {
  const container = document.getElementById('toastContainer');
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  const icons = { success: '✅', error: '❌', warning: '⚠️', info: 'ℹ️' };
  toast.innerHTML = `<span>${icons[type] || 'ℹ️'}</span><span>${message}</span>`;
  container.appendChild(toast);
  setTimeout(() => toast.remove(), 4000);
};

// Initialize App
document.addEventListener('DOMContentLoaded', async () => {
  await IUCC_DB.initDB();
  await IUCC_DB.seedDemoData();
  await incrementVisits();

  renderSpecialties();
  renderStats();
  setupEventListeners();
  setupPWA();
  setupAdminAccess();
  setupSearch();

  // Check URL hash for routing
  handleRoute();
  window.addEventListener('hashchange', handleRoute);
});

const handleRoute = () => {
  const hash = window.location.hash.slice(1);
  if (hash === 'admin') {
    showAdminLogin();
  } else if (hash === 'achievements') {
    // achievements page is separate HTML
  } else if (hash.startsWith('specialty/')) {
    const specId = hash.split('/')[1];
    openSpecialty(specId);
  } else {
    showHome();
  }
};

const incrementVisits = async () => {
  await IUCC_DB.incrementStat('totalVisits');
};

// Render Specialties Grid
const renderSpecialties = () => {
  const grid = document.getElementById('specsGrid');
  if (!grid) return;

  grid.innerHTML = SPECIALTIES.map((spec, i) => `
    <div class="spec-card animate-fadeInUp" style="animation-delay:${i * 0.05}s" onclick="openSpecialty('${spec.id}')">
      <div class="spec-icon" style="background:linear-gradient(135deg, ${spec.color}20, ${spec.color}10);color:${spec.color}">
        ${spec.icon}
      </div>
      <h3>${spec.name}</h3>
      <p>${spec.desc}</p>
      <div class="spec-meta">
        <span>📚 <span id="count-${spec.id}">جارٍ التحميل...</span></span>
        <span>⬇️ تنزيل مجاني</span>
      </div>
    </div>
  `).join('');

  // Update file counts
  SPECIALTIES.forEach(async spec => {
    const files = await IUCC_DB.getItemsByIndex('files', 'specialty', spec.id);
    const el = document.getElementById(`count-${spec.id}`);
    if (el) el.textContent = `${files.length} ملف`;
  });
};

// Render Hero Stats
const renderStats = async () => {
  const totalFiles = await IUCC_DB.getStat('totalFiles');
  const totalUsers = await IUCC_DB.getStat('totalUsers');
  const totalVisits = await IUCC_DB.getStat('totalVisits');

  const filesEl = document.getElementById('statFiles');
  const usersEl = document.getElementById('statUsers');
  const visitsEl = document.getElementById('statVisits');

  if (filesEl) filesEl.textContent = totalFiles;
  if (usersEl) usersEl.textContent = totalUsers;
  if (visitsEl) visitsEl.textContent = totalVisits;
};

// Open Specialty Page
const openSpecialty = async (specId) => {
  const spec = SPECIALTIES.find(s => s.id === specId);
  if (!spec) return;

  currentSpecialty = specId;
  currentCategory = 'all';

  // Hide home, show specialty
  document.getElementById('homePage').style.display = 'none';
  document.getElementById('specialtyPage').classList.add('active');

  // Update header
  document.getElementById('specTitle').textContent = spec.name;
  document.getElementById('specIcon').textContent = spec.icon;
  document.getElementById('specDesc').textContent = spec.desc;
  document.getElementById('specColor').style.background = `linear-gradient(135deg, ${spec.color}, ${spec.color}dd)`;

  renderCategoryTabs();
  await renderFiles();

  window.scrollTo({ top: 0, behavior: 'smooth' });
};

const showHome = () => {
  document.getElementById('homePage').style.display = 'block';
  document.getElementById('specialtyPage').classList.remove('active');
  currentSpecialty = null;
  window.scrollTo({ top: 0, behavior: 'smooth' });
};

// Render Category Tabs
const renderCategoryTabs = () => {
  const container = document.getElementById('categoryTabs');
  if (!container) return;

  container.innerHTML = CATEGORIES.map(cat => `
    <button class="category-tab ${cat.id === currentCategory ? 'active' : ''}" onclick="switchCategory('${cat.id}')">
      <span>${cat.icon}</span>
      <span>${cat.name}</span>
    </button>
  `).join('');
};

const switchCategory = async (catId) => {
  currentCategory = catId;
  renderCategoryTabs();
  await renderFiles();
};

// Render Files
const renderFiles = async () => {
  const grid = document.getElementById('filesGrid');
  if (!grid) return;

  grid.innerHTML = '<div class="loading-spinner"></div>';

  const files = await IUCC_DB.getFilesBySpecialtyAndCategory(currentSpecialty, currentCategory);

  if (files.length === 0) {
    grid.innerHTML = `
      <div class="empty-state" style="grid-column:1/-1">
        <span class="empty-state-icon">📂</span>
        <h3>لا توجد ملفات في هذا القسم</h3>
        <p>كن أول من يرفع ملفاً في هذا التخصص</p>
        <button class="btn btn-primary btn-lg" onclick="showUploadModal()" style="margin-top:1rem">
          <span>⬆️</span> رفع ملف جديد
        </button>
      </div>
    `;
    return;
  }

  grid.innerHTML = files.map((file, i) => {
    const typeInfo = FILE_TYPES[file.type] || { icon: '📎', color: '#64748b', label: 'ملف' };
    const spec = SPECIALTIES.find(s => s.id === file.specialty);
    const cat = CATEGORIES.find(c => c.id === file.category);

    return `
      <div class="file-card animate-fadeInUp" style="animation-delay:${i * 0.05}s">
        <div class="file-type-icon" style="background:${typeInfo.color}15;color:${typeInfo.color}">
          ${typeInfo.icon}
        </div>
        <h4>${file.name}</h4>
        <div class="file-meta">
          <span class="badge badge-blue">${typeInfo.label}</span>
          <span>${file.size}</span>
          <span>⬇️ ${file.downloads || 0}</span>
        </div>
        <p style="color:var(--gray-500);font-size:0.85rem;margin:0.5rem 0">${file.description || ''}</p>
        <div class="file-meta" style="margin-bottom:0.75rem">
          <span>👤 ${file.uploader || 'غير معروف'}</span>
          <span>📅 ${new Date(file.createdAt).toLocaleDateString('ar-SA')}</span>
        </div>
        <div class="file-actions">
          <button class="btn btn-primary btn-sm" onclick="downloadFile(${file.id})">
            <span>⬇️</span> تنزيل
          </button>
          <button class="btn btn-secondary btn-sm" onclick="readFile(${file.id})">
            <span>👁️</span> قراءة
          </button>
          ${AUTH.currentUser && (AUTH.currentUser.isAdmin || file.uploaderId === AUTH.currentUser.id) ? 
            `<button class="btn btn-danger btn-sm" onclick="deleteFile(${file.id})">
              <span>🗑️</span>
            </button>` : ''}
        </div>
      </div>
    `;
  }).join('');
};

// File Operations
const downloadFile = async (fileId) => {
  const tx = db.transaction('files', 'readonly');
  const store = tx.objectStore('files');
  const file = await new Promise((resolve, reject) => {
    const req = store.get(fileId);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });

  if (!file || !file.blob) {
    showToast('الملف غير متوفر للتنزيل (سيتم ربطه بقاعدة البيانات)', 'warning');
    return;
  }

  const url = URL.createObjectURL(file.blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = file.name + '.' + file.type;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);

  file.downloads = (file.downloads || 0) + 1;
  await IUCC_DB.updateItem('files', file);
  await IUCC_DB.incrementStat('totalDownloads');

  showToast('تم بدء التنزيل بنجاح', 'success');
  await renderFiles();
};

const readFile = async (fileId) => {
  const tx = db.transaction('files', 'readonly');
  const store = tx.objectStore('files');
  const file = await new Promise((resolve, reject) => {
    const req = store.get(fileId);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });

  if (!file || !file.blob) {
    showToast('الملف غير متوفر للعرض المباشر', 'warning');
    return;
  }

  const url = URL.createObjectURL(file.blob);

  if (file.type === 'pdf') {
    window.open(url, '_blank');
  } else if (['jpg', 'png', 'image'].includes(file.type)) {
    const modal = document.getElementById('imagePreviewModal');
    modal.querySelector('img').src = url;
    modal.classList.add('active');
  } else {
    showToast('نوع الملف غير مدعوم للعرض المباشر', 'warning');
  }
};

const deleteFile = async (fileId) => {
  if (!confirm('هل أنت متأكد من حذف هذا الملف؟')) return;
  await IUCC_DB.deleteFile(fileId);
  showToast('تم حذف الملف بنجاح', 'success');
  await renderFiles();
  renderSpecialties();
};

// Upload Modal
const showUploadModal = () => {
  if (!AUTH.currentUser) {
    showToast('يجب تسجيل الدخول أولاً لرفع الملفات', 'warning');
    AUTH.showAuthModal();
    return;
  }
  document.getElementById('uploadModal').classList.add('active');

  // Populate specialty select
  const specSelect = document.getElementById('uploadSpecialty');
  specSelect.innerHTML = SPECIALTIES.map(s => 
    `<option value="${s.id}" ${s.id === currentSpecialty ? 'selected' : ''}>${s.name}</option>`
  ).join('');
};

const hideUploadModal = () => {
  document.getElementById('uploadModal').classList.remove('active');
  document.getElementById('uploadForm').reset();
  document.getElementById('uploadPreview').innerHTML = '';
};

const handleFileSelect = (input) => {
  const preview = document.getElementById('uploadPreview');
  const file = input.files[0];
  if (!file) return;

  const typeInfo = FILE_TYPES[file.name.split('.').pop().toLowerCase()] || { icon: '📎', label: 'ملف' };

  preview.innerHTML = `
    <div style="display:flex;align-items:center;gap:1rem;padding:1rem;background:var(--gray-50);border-radius:var(--radius);margin-top:1rem">
      <span style="font-size:2rem">${typeInfo.icon}</span>
      <div style="flex:1">
        <div style="font-weight:700">${file.name}</div>
        <div style="font-size:0.85rem;color:var(--gray-500)">${typeInfo.label} • ${(file.size / 1024 / 1024).toFixed(2)} MB</div>
      </div>
    </div>
  `;
};

const handleUpload = async (e) => {
  e.preventDefault();

  const fileInput = document.getElementById('uploadFile');
  const file = fileInput.files[0];
  if (!file) {
    showToast('الرجاء اختيار ملف', 'error');
    return;
  }

  const btn = e.target.querySelector('button[type="submit"]');
  const originalText = btn.innerHTML;
  btn.innerHTML = '<span class="loading-spinner" style="width:16px;height:16px;border-width:2px;margin:0"></span> جارٍ الرفع...';
  btn.disabled = true;

  try {
    const blob = new Blob([await file.arrayBuffer()], { type: file.type });
    const ext = file.name.split('.').pop().toLowerCase();
    const typeMap = { pdf: 'pdf', doc: 'doc', docx: 'docx', zip: 'zip', rar: 'rar', jpg: 'image', jpeg: 'image', png: 'image', gif: 'image', mp4: 'mp4', mp3: 'mp3' };

    await IUCC_DB.addFile({
      name: document.getElementById('uploadName').value || file.name.replace(/\.[^/.]+$/, ''),
      specialty: document.getElementById('uploadSpecialty').value,
      category: document.getElementById('uploadCategory').value,
      type: typeMap[ext] || ext,
      size: (file.size / 1024 / 1024).toFixed(2) + ' MB',
      description: document.getElementById('uploadDesc').value || '',
      blob: blob,
      uploader: AUTH.currentUser.name,
      uploaderId: AUTH.currentUser.id,
      downloads: 0,
      createdAt: new Date().toISOString()
    });

    showToast('تم رفع الملف بنجاح! 🎉', 'success');
    hideUploadModal();

    if (currentSpecialty) {
      await renderFiles();
    }
    renderSpecialties();
    renderStats();
  } catch (err) {
    showToast('حدث خطأ أثناء الرفع: ' + err.message, 'error');
  } finally {
    btn.innerHTML = originalText;
    btn.disabled = false;
  }
};

// Search
const setupSearch = () => {
  const input = document.getElementById('searchInput');
  const results = document.getElementById('searchResults');

  if (!input) return;

  let debounceTimer;
  input.addEventListener('input', (e) => {
    clearTimeout(debounceTimer);
    const query = e.target.value.trim();

    if (query.length < 2) {
      results.classList.remove('active');
      return;
    }

    debounceTimer = setTimeout(() => performSearch(query), 300);
  });

  document.addEventListener('click', (e) => {
    if (!input.contains(e.target) && !results.contains(e.target)) {
      results.classList.remove('active');
    }
  });
};

const performSearch = async (query) => {
  const results = document.getElementById('searchResults');
  const allFiles = await IUCC_DB.getAllItems('files');

  const filtered = allFiles.filter(f => 
    f.name.toLowerCase().includes(query.toLowerCase()) ||
    (f.description && f.description.toLowerCase().includes(query.toLowerCase()))
  ).slice(0, 10);

  if (filtered.length === 0) {
    results.innerHTML = '<div style="padding:1rem;color:var(--gray-400);text-align:center">لا توجد نتائج</div>';
  } else {
    results.innerHTML = filtered.map(f => {
      const spec = SPECIALTIES.find(s => s.id === f.specialty);
      const typeInfo = FILE_TYPES[f.type] || { icon: '📎' };
      return `
        <div class="search-result-item" onclick="openSpecialty('${f.specialty}'); document.getElementById('searchResults').classList.remove('active')">
          <span style="font-size:1.25rem">${typeInfo.icon}</span>
          <div style="flex:1">
            <div style="font-weight:700;font-size:0.9rem">${f.name}</div>
            <div style="font-size:0.75rem;color:var(--gray-400)">${spec ? spec.name : f.specialty} • ${f.size}</div>
          </div>
        </div>
      `;
    }).join('');
  }

  results.classList.add('active');
};

// Admin Access - 17 taps + secret code
const setupAdminAccess = () => {
  const secretArea = document.getElementById('secretTapArea');
  if (!secretArea) return;

  secretArea.addEventListener('click', () => {
    adminTapCount++;

    if (adminTapTimer) clearTimeout(adminTapTimer);
    adminTapTimer = setTimeout(() => { adminTapCount = 0; }, 3000);

    if (adminTapCount >= 17) {
      adminTapCount = 0;
      showAdminLogin();
    }
  });
};

const showAdminLogin = () => {
  document.getElementById('adminLoginOverlay').classList.add('active');
};

const hideAdminLogin = () => {
  document.getElementById('adminLoginOverlay').classList.remove('active');
  document.getElementById('adminPass').value = '';
};

const verifyAdmin = () => {
  const pass = document.getElementById('adminPass').value;
  if (pass === 'Khalid salman 714094812') {
    hideAdminLogin();
    window.location.href = 'admin.html';
  } else {
    showToast('رمز الدخول غير صحيح', 'error');
  }
};

// PWA
const setupPWA = () => {
  // Register service worker
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('/sw.js').catch(err => console.log('SW registration failed:', err));
  }

  // Install prompt
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPrompt = e;
    document.getElementById('pwaBanner').classList.add('active');
  });

  // Hide banner when installed
  window.addEventListener('appinstalled', () => {
    document.getElementById('pwaBanner').classList.remove('active');
    deferredPrompt = null;
  });
};

const installPWA = async () => {
  if (!deferredPrompt) return;
  deferredPrompt.prompt();
  const { outcome } = await deferredPrompt.userChoice;
  if (outcome === 'accepted') {
    document.getElementById('pwaBanner').classList.remove('active');
  }
  deferredPrompt = null;
};

// Event Listeners
const setupEventListeners = () => {
  // Upload form
  const uploadForm = document.getElementById('uploadForm');
  if (uploadForm) uploadForm.addEventListener('submit', handleUpload);

  // Header scroll
  window.addEventListener('scroll', () => {
    const header = document.querySelector('.header');
    if (window.scrollY > 50) header.classList.add('scrolled');
    else header.classList.remove('scrolled');
  });

  // Mobile menu
  const mobileBtn = document.getElementById('mobileMenuBtn');
  const navLinks = document.getElementById('navLinks');
  if (mobileBtn) {
    mobileBtn.addEventListener('click', () => {
      navLinks.classList.toggle('active');
    });
  }

  // Drag and drop for upload
  const uploadSection = document.querySelector('.upload-section');
  if (uploadSection) {
    ['dragenter', 'dragover', 'dragleave', 'drop'].forEach(eventName => {
      uploadSection.addEventListener(eventName, (e) => {
        e.preventDefault();
        e.stopPropagation();
      });
    });
    ['dragenter', 'dragover'].forEach(eventName => {
      uploadSection.addEventListener(eventName, () => uploadSection.classList.add('dragover'));
    });
    ['dragleave', 'drop'].forEach(eventName => {
      uploadSection.addEventListener(eventName, () => uploadSection.classList.remove('dragover'));
    });
    uploadSection.addEventListener('drop', (e) => {
      const files = e.dataTransfer.files;
      if (files.length > 0) {
        document.getElementById('uploadFile').files = files;
        handleFileSelect(document.getElementById('uploadFile'));
      }
    });
  }
};

// Close modals on overlay click
document.addEventListener('click', (e) => {
  if (e.target.classList.contains('modal-overlay')) {
    e.target.classList.remove('active');
  }
});

// Expose functions globally
window.openSpecialty = openSpecialty;
window.showHome = showHome;
window.switchCategory = switchCategory;
window.showUploadModal = showUploadModal;
window.hideUploadModal = hideUploadModal;
window.handleFileSelect = handleFileSelect;
window.downloadFile = downloadFile;
window.readFile = readFile;
window.deleteFile = deleteFile;
window.showAuthModal = () => AUTH.showAuthModal();
window.hideAuthModal = () => AUTH.hideAuthModal();
window.switchAuthTab = (tab) => AUTH.switchAuthTab(tab);
window.sendVerificationCode = () => {
  const email = document.getElementById('regEmail').value;
  if (!email || !email.includes('@')) {
    showToast('الرجاء إدخال بريد إلكتروني صحيح', 'error');
    return;
  }
  AUTH.sendVerificationCode(email);
};
window.handleRegister = async (e) => {
  e.preventDefault();
  const name = document.getElementById('regName').value;
  const email = document.getElementById('regEmail').value;
  const code = document.getElementById('regCode').value;
  if (!name || !email || !code) {
    showToast('الرجاء تعبئة جميع الحقول', 'error');
    return;
  }
  await AUTH.registerUser(name, email, code);
};
window.handleLogin = async (e) => {
  e.preventDefault();
  const email = document.getElementById('loginEmail').value;
  const user = await IUCC_DB.getUserByEmail(email);
  if (user) {
    AUTH.loginUser(user);
    showToast('تم تسجيل الدخول بنجاح', 'success');
    AUTH.hideAuthModal();
  } else {
    showToast('البريد الإلكتروني غير مسجل', 'error');
  }
};
window.showUserProfile = showUserProfile;
window.logoutUser = () => AUTH.logoutUser();
window.showAdminLogin = showAdminLogin;
window.hideAdminLogin = hideAdminLogin;
window.verifyAdmin = verifyAdmin;
window.installPWA = installPWA;
window.showToast = showToast;
