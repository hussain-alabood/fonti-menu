/* Fonti_nature — مخزن البيانات المشترك بين المنيو ولوحة الإدارة
   - على Netlify: يقرأ ويحفظ عبر /api (Netlify Blobs) فيشوف كل الزبائن نفس البيانات
   - بدون سيرفر (معاينة/فتح الملف محلياً): يحفظ في متصفحك فقط */
const Store = (() => {
  const LS = 'fonti_menu_v1';
  let mode = 'local';

  const seed = {
    settings: { whatsapp: '', instagram: '', snapchat: '', tiktok: '', currency: 'ر.س', currencyEn: 'SAR',
      noticeAr: 'منتجات طبيعية مختارة بعناية لبشرتك وشعرك', noticeEn: 'Carefully chosen natural products for your skin and hair' },
    categories: [
      { id: 'skin', ar: 'العناية بالبشرة', en: 'Skin care' },
      { id: 'hair', ar: 'العناية بالشعر', en: 'Hair care' },
      { id: 'oils', ar: 'الزيوت الطبيعية', en: 'Natural oils' },
      { id: 'soap', ar: 'الصابون الطبيعي', en: 'Natural soap' },
      { id: 'body', ar: 'العناية بالجسم', en: 'Body care' }
    ],
    products: [
      { id: 'p1', cat: 'skin', ar: 'سيروم فيتامين سي', en: 'Vitamin C serum', dAr: 'يوحّد لون البشرة ويمنحها نضارة، مناسب للاستخدام الصباحي.', dEn: 'Evens skin tone and adds glow. Best used in the morning.', price: 89, old: 110, badge: 'offer', img: '', avail: true },
      { id: 'p2', cat: 'skin', ar: 'غسول الوجه بماء الورد', en: 'Rose water face wash', dAr: 'غسول لطيف للاستخدام اليومي بخلاصة الورد الطائفي.', dEn: 'Gentle daily cleanser with Taif rose extract.', price: 45, old: 0, badge: 'best', img: '', avail: true },
      { id: 'p3', cat: 'skin', ar: 'ماسك الطين والعسل', en: 'Clay & honey mask', dAr: 'ينظف المسام بعمق ويرطب البشرة.', dEn: 'Deep-cleans pores while keeping skin soft.', price: 55, old: 0, badge: 'new', img: '', avail: true },
      { id: 'p4', cat: 'hair', ar: 'زيت الشعر بالإكليل', en: 'Rosemary hair oil', dAr: 'مزيج زيوت يقوي الشعر من الجذور.', dEn: 'An oil blend that strengthens hair from the roots.', price: 65, old: 0, badge: '', img: '', avail: true },
      { id: 'p5', cat: 'hair', ar: 'شامبو الأعشاب', en: 'Herbal shampoo', dAr: 'خالٍ من الكبريتات، مناسب لجميع أنواع الشعر.', dEn: 'Sulfate-free, for all hair types.', price: 49, old: 0, badge: '', img: '', avail: true },
      { id: 'p6', cat: 'oils', ar: 'زيت الأرغان المغربي', en: 'Moroccan argan oil', dAr: 'معصور على البارد، للبشرة والشعر.', dEn: 'Cold-pressed, for skin and hair.', price: 75, old: 0, badge: 'best', img: '', avail: true },
      { id: 'p7', cat: 'oils', ar: 'زيت الجوجوبا', en: 'Jojoba oil', dAr: 'خفيف وسريع الامتصاص.', dEn: 'Light and fast-absorbing.', price: 60, old: 0, badge: '', img: '', avail: false },
      { id: 'p8', cat: 'soap', ar: 'صابون الحليب والعسل', en: 'Milk & honey soap', dAr: 'مصنوع يدوياً، يرطّب ولا يجفف البشرة.', dEn: 'Handmade, moisturising and gentle.', price: 25, old: 0, badge: '', img: '', avail: true },
      { id: 'p9', cat: 'body', ar: 'زبدة الشيا للجسم', en: 'Shea body butter', dAr: 'ترطيب عميق للمناطق الجافة.', dEn: 'Deep moisture for dry areas.', price: 70, old: 85, badge: 'offer', img: '', avail: true }
    ]
  };

  const clone = o => JSON.parse(JSON.stringify(o));
  const fix = d => {
    d = d && typeof d === 'object' ? d : clone(seed);
    d.settings = Object.assign(clone(seed.settings), d.settings || {});
    d.categories = Array.isArray(d.categories) ? d.categories : [];
    d.products = Array.isArray(d.products) ? d.products : [];
    return d;
  };

  function loadLocal() {
    try { const s = localStorage.getItem(LS); if (s) return fix(JSON.parse(s)); } catch (e) {}
    return clone(seed);
  }

  async function load() {
    try {
      const r = await fetch('/api/menu', { cache: 'no-store' });
      if (r.ok && (r.headers.get('content-type') || '').includes('json')) {
        mode = 'server';
        const d = await r.json();
        return d && d.products ? fix(d) : clone(seed);
      }
    } catch (e) {}
    mode = 'local';
    return loadLocal();
  }

  async function save(data, key) {
    if (mode === 'server') {
      const r = await fetch('/api/menu', { method: 'PUT', headers: { 'content-type': 'application/json', 'x-admin-key': key }, body: JSON.stringify(data) });
      if (!r.ok) throw new Error(r.status === 401 ? 'كلمة المرور غير صحيحة' : 'تعذّر الحفظ');
      return;
    }
    try { localStorage.setItem(LS, JSON.stringify(data)); }
    catch (e) { throw new Error('مساحة المتصفح ممتلئة — جرّب صوراً أقل'); }
  }

  async function login(key) {
    if (mode === 'server') {
      const r = await fetch('/api/login', { method: 'POST', headers: { 'x-admin-key': key } });
      return r.ok;
    }
    return key === 'admin';
  }

  // تصغير الصورة قبل الرفع عشان الصفحة تفتح بسرعة
  function shrink(file, max = 900, q = 0.82) {
    return new Promise((res, rej) => {
      const url = URL.createObjectURL(file), im = new Image();
      im.onload = () => {
        const k = Math.min(1, max / Math.max(im.width, im.height));
        const c = document.createElement('canvas');
        c.width = Math.round(im.width * k); c.height = Math.round(im.height * k);
        const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height);
        x.drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(url);
        c.toBlob(b => b ? res(b) : rej(new Error('تعذّر قراءة الصورة')), 'image/jpeg', q);
      };
      im.onerror = () => rej(new Error('الملف ليس صورة'));
      im.src = url;
    });
  }

  async function upload(file, key) {
    const blob = await shrink(file, mode === 'server' ? 1000 : 600, mode === 'server' ? 0.82 : 0.72);
    if (mode === 'server') {
      const r = await fetch('/api/upload', { method: 'POST', headers: { 'content-type': 'image/jpeg', 'x-admin-key': key }, body: blob });
      if (!r.ok) throw new Error('تعذّر رفع الصورة');
      return (await r.json()).url;
    }
    return await new Promise(res => { const fr = new FileReader(); fr.onload = () => res(fr.result); fr.readAsDataURL(blob); });
  }

  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const safeImg = u => (typeof u === 'string' && (/^data:image\//.test(u) || /^\/api\/image\/[\w-]+$/.test(u) || /^https:\/\//.test(u))) ? u : '';
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

  return { load, save, login, upload, esc, safeImg, uid, get mode() { return mode; } };
})();
