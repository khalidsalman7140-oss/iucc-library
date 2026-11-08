// Authentication & User Management
const AUTH_KEY = 'iucc_auth_user';
const VERIFICATION_CODES = {};

let currentUser = null;

const generateCode = () => {
  return Math.floor(100000 + Math.random() * 900000).toString();
};

const showAuthModal = () => {
  document.getElementById('authModal').classList.add('active');
};

const hideAuthModal = () => {
  document.getElementById('authModal').classList.remove('active');
};

const switchAuthTab = (tab) => {
  document.querySelectorAll('.auth-tab').forEach(t => t.classList.remove('active'));
  document.querySelectorAll('.auth-form').forEach(f => f.classList.remove('active'));
  document.querySelector(`[data-tab="${tab}"]`).classList.add('active');
  document.getElementById(`${tab}Form`).classList.add('active');
};

const sendVerificationCode = async (email) => {
  const code = generateCode();
  VERIFICATION_CODES[email] = { code, timestamp: Date.now() };

  // Simulate sending code (in production, this would be an API call)
  await new Promise(r => setTimeout(r, 1000));

  // Show code in toast for demo purposes
  showToast(`رمز التحقق: ${code} (تم إرساله إلى ${email})`, 'success');

  // Show verification input
  document.getElementById('verificationSection').style.display = 'block';
  document.getElementById('sendCodeBtn').style.display = 'none';
  document.getElementById('verifyBtn').style.display = 'inline-flex';

  return code;
};

const verifyCode = (email, code) => {
  const record = VERIFICATION_CODES[email];
  if (!record) return false;
  if (Date.now() - record.timestamp > 10 * 60 * 1000) return false; // 10 min expiry
  return record.code === code;
};

const registerUser = async (name, email, code) => {
  if (!verifyCode(email, code)) {
    showToast('رمز التحقق غير صحيح أو منتهي الصلاحية', 'error');
    return false;
  }

  try {
    const userId = await IUCC_DB.addUser({
      name,
      email,
      avatar: `https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&background=0ea5e9&color=fff&size=128`,
      specialty: '',
      level: ''
    });

    const user = await IUCC_DB.getUserById(userId);
    loginUser(user);
    showToast('تم إنشاء الحساب بنجاح! مرحباً بك', 'success');
    hideAuthModal();
    return true;
  } catch (err) {
    showToast(err.message || 'حدث خطأ أثناء التسجيل', 'error');
    return false;
  }
};

const loginUser = (user) => {
  currentUser = user;
  localStorage.setItem(AUTH_KEY, JSON.stringify(user));
  updateAuthUI();
};

const logoutUser = () => {
  currentUser = null;
  localStorage.removeItem(AUTH_KEY);
  updateAuthUI();
  showToast('تم تسجيل الخروج بنجاح', 'success');
};

const loadUserFromStorage = () => {
  const stored = localStorage.getItem(AUTH_KEY);
  if (stored) {
    currentUser = JSON.parse(stored);
    updateAuthUI();
  }
};

const updateAuthUI = () => {
  const authBtn = document.getElementById('authBtn');
  const userMenu = document.getElementById('userMenu');

  if (currentUser) {
    if (authBtn) authBtn.style.display = 'none';
    if (userMenu) {
      userMenu.style.display = 'flex';
      userMenu.innerHTML = `
        <button class="nav-link" onclick="showUserProfile()" style="gap:0.5rem">
          <img src="${currentUser.avatar}" style="width:28px;height:28px;border-radius:50%;object-fit:cover">
          <span>${currentUser.name.split(' ')[0]}</span>
        </button>
        <button class="nav-link" onclick="logoutUser()" title="تسجيل الخروج">
          <span>🚪</span>
        </button>
      `;
    }
  } else {
    if (authBtn) authBtn.style.display = 'inline-flex';
    if (userMenu) userMenu.style.display = 'none';
  }
};

const showUserProfile = async () => {
  if (!currentUser) return;

  const userFiles = await IUCC_DB.getItemsByIndex('files', 'uploader', currentUser.name);
  const activities = await IUCC_DB.getRecentActivities();
  const userActivities = activities.filter(a => a.userId === currentUser.id || a.userName === currentUser.name);

  const modal = document.getElementById('profileModal');
  modal.querySelector('.modal-body').innerHTML = `
    <div style="text-align:center;margin-bottom:1.5rem">
      <img src="${currentUser.avatar}" style="width:80px;height:80px;border-radius:50%;object-fit:cover;margin-bottom:0.75rem;border:3px solid var(--primary)">
      <h3 style="font-size:1.25rem;font-weight:800">${currentUser.name}</h3>
      <p style="color:var(--gray-500);font-size:0.9rem">${currentUser.email}</p>
    </div>
    <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:1rem;margin-bottom:1.5rem">
      <div style="text-align:center;padding:1rem;background:var(--gray-50);border-radius:var(--radius)">
        <div style="font-size:1.5rem;font-weight:900;color:var(--primary)">${userFiles.length}</div>
        <div style="font-size:0.8rem;color:var(--gray-500)">ملفات مرفوعة</div>
      </div>
      <div style="text-align:center;padding:1rem;background:var(--gray-50);border-radius:var(--radius)">
        <div style="font-size:1.5rem;font-weight:900;color:var(--success)">${currentUser.downloads || 0}</div>
        <div style="font-size:0.8rem;color:var(--gray-500)">تنزيلات</div>
      </div>
      <div style="text-align:center;padding:1rem;background:var(--gray-50);border-radius:var(--radius)">
        <div style="font-size:1.5rem;font-weight:900;color:var(--secondary)">${userActivities.length}</div>
        <div style="font-size:0.8rem;color:var(--gray-500)">نشاطات</div>
      </div>
    </div>
    <h4 style="font-weight:700;margin-bottom:0.75rem">آخر الملفات المرفوعة</h4>
    ${userFiles.length === 0 ? '<p style="color:var(--gray-400);text-align:center;padding:1rem">لم ترفع أي ملفات بعد</p>' : 
      `<div style="display:flex;flex-direction:column;gap:0.5rem">
        ${userFiles.slice(0, 5).map(f => `
          <div style="display:flex;align-items:center;gap:0.75rem;padding:0.75rem;background:var(--gray-50);border-radius:var(--radius-sm)">
            <span style="font-size:1.25rem">${getFileIcon(f.type)}</span>
            <div style="flex:1">
              <div style="font-weight:700;font-size:0.9rem">${f.name}</div>
              <div style="font-size:0.75rem;color:var(--gray-400)">${f.specialtyName} • ${f.categoryName}</div>
            </div>
            <span class="badge badge-blue">${f.downloads || 0} ⬇</span>
          </div>
        `).join('')}
      </div>`
    }
  `;
  modal.classList.add('active');
};

const getFileIcon = (type) => {
  const icons = { pdf: '📄', doc: '📝', docx: '📝', zip: '📦', rar: '📦', image: '🖼️', jpg: '🖼️', png: '🖼️', mp4: '🎬', mp3: '🎵' };
  return icons[type] || '📎';
};

// Initialize auth on load
document.addEventListener('DOMContentLoaded', () => {
  loadUserFromStorage();
});

window.AUTH = {
  showAuthModal,
  hideAuthModal,
  switchAuthTab,
  sendVerificationCode,
  verifyCode,
  registerUser,
  loginUser,
  logoutUser,
  get currentUser() { return currentUser; }
};
