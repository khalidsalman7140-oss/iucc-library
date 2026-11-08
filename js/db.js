// IUCC Library Database Manager
const DB_NAME = 'IUCC_Library_DB';
const DB_VERSION = 1;

let db = null;

const initDB = () => {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      db = request.result;
      resolve(db);
    };

    request.onupgradeneeded = (event) => {
      const database = event.target.result;

      // Files store
      if (!database.objectStoreNames.contains('files')) {
        const filesStore = database.createObjectStore('files', { keyPath: 'id', autoIncrement: true });
        filesStore.createIndex('specialty', 'specialty', { unique: false });
        filesStore.createIndex('category', 'category', { unique: false });
        filesStore.createIndex('uploader', 'uploader', { unique: false });
        filesStore.createIndex('createdAt', 'createdAt', { unique: false });
      }

      // Users store
      if (!database.objectStoreNames.contains('users')) {
        const usersStore = database.createObjectStore('users', { keyPath: 'id', autoIncrement: true });
        usersStore.createIndex('email', 'email', { unique: true });
        usersStore.createIndex('createdAt', 'createdAt', { unique: false });
      }

      // Stats store
      if (!database.objectStoreNames.contains('stats')) {
        const statsStore = database.createObjectStore('stats', { keyPath: 'key' });
      }

      // Activities store
      if (!database.objectStoreNames.contains('activities')) {
        const actStore = database.createObjectStore('activities', { keyPath: 'id', autoIncrement: true });
        actStore.createIndex('userId', 'userId', { unique: false });
        actStore.createIndex('timestamp', 'timestamp', { unique: false });
      }
    };
  });
};

// Generic CRUD operations
const addItem = (storeName, data) => {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    const store = tx.objectStore(storeName);
    const request = store.add(data);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
};

const getAllItems = (storeName) => {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readonly');
    const store = tx.objectStore(storeName);
    const request = store.getAll();
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
};

const getItemsByIndex = (storeName, indexName, value) => {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readonly');
    const store = tx.objectStore(storeName);
    const index = store.index(indexName);
    const request = index.getAll(value);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
};

const deleteItem = (storeName, id) => {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    const store = tx.objectStore(storeName);
    const request = store.delete(id);
    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
  });
};

const updateItem = (storeName, data) => {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    const store = tx.objectStore(storeName);
    const request = store.put(data);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
};

// Stats operations
const getStat = async (key) => {
  const tx = db.transaction('stats', 'readonly');
  const store = tx.objectStore('stats');
  return new Promise((resolve, reject) => {
    const req = store.get(key);
    req.onsuccess = () => resolve(req.result ? req.result.value : 0);
    req.onerror = () => reject(req.error);
  });
};

const setStat = async (key, value) => {
  const tx = db.transaction('stats', 'readwrite');
  const store = tx.objectStore('stats');
  return new Promise((resolve, reject) => {
    const req = store.put({ key, value });
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });
};

const incrementStat = async (key, amount = 1) => {
  const current = await getStat(key);
  await setStat(key, current + amount);
};

// File operations with blob storage
const addFile = async (fileData) => {
  const id = await addItem('files', fileData);
  await incrementStat('totalFiles');
  await incrementStat(`files_${fileData.specialty}`);
  await addActivity({
    type: 'upload',
    userId: fileData.uploaderId || 'anonymous',
    userName: fileData.uploader || 'زائر',
    fileName: fileData.name,
    specialty: fileData.specialty,
    timestamp: new Date().toISOString()
  });
  return id;
};

const getFilesBySpecialtyAndCategory = async (specialty, category) => {
  const allFiles = await getItemsByIndex('files', 'specialty', specialty);
  if (category === 'all') return allFiles;
  return allFiles.filter(f => f.category === category);
};

const deleteFile = async (id) => {
  await deleteItem('files', id);
  await incrementStat('totalFiles', -1);
};

// User operations
const addUser = async (userData) => {
  const existing = await getUserByEmail(userData.email);
  if (existing) throw new Error('البريد الإلكتروني مسجل مسبقاً');
  const id = await addItem('users', {
    ...userData,
    createdAt: new Date().toISOString(),
    isAdmin: false,
    uploads: 0,
    downloads: 0
  });
  await incrementStat('totalUsers');
  return id;
};

const getUserByEmail = async (email) => {
  const tx = db.transaction('users', 'readonly');
  const store = tx.objectStore('users');
  const index = store.index('email');
  return new Promise((resolve, reject) => {
    const req = index.get(email);
    req.onsuccess = () => resolve(req.result || null);
    req.onerror = () => reject(req.error);
  });
};

const getUserById = async (id) => {
  const tx = db.transaction('users', 'readonly');
  const store = tx.objectStore('users');
  return new Promise((resolve, reject) => {
    const req = store.get(id);
    req.onsuccess = () => resolve(req.result || null);
    req.onerror = () => reject(req.error);
  });
};

// Activity operations
const addActivity = async (activity) => {
  await addItem('activities', activity);
};

const getRecentActivities = async (limit = 50) => {
  const all = await getAllItems('activities');
  return all.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp)).slice(0, limit);
};

// Initialize with demo data
const seedDemoData = async () => {
  const files = await getAllItems('files');
  if (files.length > 0) return;

  const demoFiles = [
    { name: 'مقدمة في الذكاء الاصطناعي', specialty: 'ai', category: 'books', type: 'pdf', size: '2.4 MB', description: 'كتاب شامل يغطي أساسيات الذكاء الاصطناعي والتعلم الآلي' },
    { name: 'شبكات عصبية اصطناعية', specialty: 'ai', category: 'books', type: 'pdf', size: '3.1 MB', description: 'شرح مفصل للشبكات العصبية وتطبيقاتها' },
    { name: 'ملخص مادة التعلم العميق', specialty: 'ai', category: 'summaries', type: 'pdf', size: '850 KB', description: 'ملخص شامل لجميع محاضرات التعلم العميق' },
    { name: 'نموذج اختبار نهائي - ذكاء اصطناعي', specialty: 'ai', category: 'exams', type: 'pdf', size: '1.2 MB', description: 'نموذج اختبار نهائي مع الحلول' },
    { name: 'مقدمة في الأمن السيبراني', specialty: 'cyber', category: 'books', type: 'pdf', size: '4.5 MB', description: 'أساسيات الأمن السيبراني وحماية الشبكات' },
    { name: 'اختبار اختراق أخلاقي', specialty: 'cyber', category: 'books', type: 'pdf', size: '5.2 MB', description: 'دليل شامل لاختبار الاختراق الأخلاقي' },
    { name: 'ملخص شبكات الحاسوب', specialty: 'cyber', category: 'summaries', type: 'pdf', size: '1.1 MB', description: 'ملخص شامل لشبكات الحاسوب والبروتوكولات' },
    { name: 'أساسيات قواعد البيانات', specialty: 'it', category: 'books', type: 'pdf', size: '3.8 MB', description: 'مقدمة في تصميم وإدارة قواعد البيانات' },
    { name: 'برمجة الويب المتقدمة', specialty: 'it', category: 'books', type: 'pdf', size: '2.9 MB', description: 'تطوير تطبيقات الويب باستخدام React وNode.js' },
    { name: 'ملخص هندسة البرمجيات', specialty: 'it', category: 'summaries', type: 'pdf', size: '920 KB', description: 'ملخص شامل لهندسة البرمجيات' },
    { name: 'مبادئ التصميم الداخلي', specialty: 'decor', category: 'books', type: 'pdf', size: '6.1 MB', description: 'أساسيات التصميم الداخلي والديكور' },
    { name: 'الألوان في التصميم الداخلي', specialty: 'decor', category: 'books', type: 'pdf', size: '4.3 MB', description: 'علم الألوان وتطبيقاته في الديكور' },
    { name: 'تصميم الجرافيك الاحترافي', specialty: 'graphic', category: 'books', type: 'pdf', size: '8.2 MB', description: 'تعلم Photoshop وIllustrator بشكل احترافي' },
    { name: 'UI/UX Design Principles', specialty: 'graphic', category: 'books', type: 'pdf', size: '3.5 MB', description: 'مبادئ تصميم واجهات المستخدم وتجربة المستخدم' },
    { name: 'نموذج اختبار تصميم جرافيك', specialty: 'graphic', category: 'exams', type: 'pdf', size: '1.5 MB', description: 'نموذج اختبار مع الحلول التفصيلية' },
    { name: 'صور توضيحية - مشاريع طلابية', specialty: 'ai', category: 'images', type: 'image', size: '12 MB', description: 'مجموعة صور لمشاريع طلابية في الذكاء الاصطناعي' },
    { name: 'ملفات مضغوطة - مصادر برمجية', specialty: 'it', category: 'archives', type: 'zip', size: '15 MB', description: 'ملف مضغوط يحتوي على أكواد ومصادر برمجية' },
  ];

  for (const file of demoFiles) {
    await addItem('files', {
      ...file,
      uploader: 'الباشمهندس خالد سلمان',
      uploaderId: 'admin',
      createdAt: new Date().toISOString(),
      downloads: Math.floor(Math.random() * 100) + 10
    });
  }

  await setStat('totalFiles', demoFiles.length);
  await setStat('totalUsers', 0);
  await setStat('totalVisits', 1);
  await setStat('totalDownloads', 0);

  console.log('✅ Demo data seeded');
};

// Export for use in other modules
window.IUCC_DB = {
  initDB,
  addFile,
  getAllItems,
  getFilesBySpecialtyAndCategory,
  deleteFile,
  addUser,
  getUserByEmail,
  getUserById,
  getStat,
  setStat,
  incrementStat,
  addActivity,
  getRecentActivities,
  seedDemoData,
  getItemsByIndex
};
