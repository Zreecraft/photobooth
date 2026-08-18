import { api } from './apiService';

const TEMPLATES_KEY = 'photobrut_templates';
const CATEGORIES_KEY = 'photobrut_categories';

function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
}

function read(key) {
  try { return JSON.parse(localStorage.getItem(key)) || []; }
  catch { return []; }
}

function write(key, data) {
  try {
    localStorage.setItem(key, JSON.stringify(data));
  } catch (error) {
    // PERBAIKAN: Menambahkan handle error jika LocalStorage penuh
    console.error("Error menyimpan ke LocalStorage:", error);
    if (error.name === 'QuotaExceededError') {
      alert("Penyimpanan browser penuh! Hapus beberapa template lama untuk menyimpan yang baru.");
    }
    throw error;
  }
}

// ── Templates ──
export async function getTemplates() {
  try {
    return await api.get('/templates');
  } catch {
    return read(TEMPLATES_KEY);
  }
}

export async function getTemplateById(id) {
  try {
    return await api.get(`/templates/${id}`);
  } catch {
    const tpls = await getTemplates();
    return tpls.find(t => t.id == id) || null;
  }
}

export async function getTemplatesByCategory(categoryId) {
  const all = await getTemplates();
  return all.filter(t => (t.category_id || t.categoryId) == categoryId);
}

export async function saveTemplate(tpl) {
  const toBase64 = async (val) => {
    if (!val) return null;
    if (val.startsWith('data:')) {
      const parts = val.split(',');
      return parts[1] || null;
    }
    if (val.startsWith('http')) {
      try {
        const res = await fetch(val);
        const blob = await res.blob();
        return await new Promise((resolve) => {
          const reader = new FileReader();
          reader.onloadend = () => {
            const b64 = reader.result.split(',')[1];
            resolve(b64 || null);
          };
          reader.readAsDataURL(blob);
        });
      } catch {
        return null;
      }
    }
    return null;
  };

  const body = {
    name: tpl.name,
    description: tpl.description,
    category_id: tpl.categoryId || tpl.category_id || null,
    paper_size_label: tpl.paperSize?.label || tpl.paper_size_label,
    paper_width: tpl.paperSize?.width || tpl.paper_width || 1200,
    paper_height: tpl.paperSize?.height || tpl.paper_height || 1800,
    orientation: tpl.orientation || 'portrait',
    photo_slots: tpl.photoSlots || tpl.photo_slots || 4,
    ai_prompt: tpl.aiPrompt || tpl.ai_prompt,
    ai_provider: tpl.aiProvider || tpl.ai_provider || null,
    bg_image_data: await toBase64(tpl.backgroundImage || tpl.bg_image_path),
    frame_image_data: await toBase64(tpl.frameImage || tpl.frame_image_path),
    thumbnail_data: await toBase64(tpl.thumbnail || tpl.thumbnail_path),
    elements: (tpl.manualElements || tpl.elements || []).map((el, idx) => ({
      type: el.type,
      x: Math.round(el.x),
      y: Math.round(el.y),
      width: Math.round(el.width),
      height: Math.round(el.height),
      rotation: el.rotation || 0,
      sort_order: el.zIndex || idx,
      props_json: {
        order: el.order,
        src: el.src,
        qrDataUrl: el.qrDataUrl,
        qrValue: el.qrValue,
      },
    })),
  };

  try {
    if (tpl.id) {
      return await api.put(`/templates/${tpl.id}`, body);
    }
    return await api.post('/templates', body);
  } catch {
    const all = read(TEMPLATES_KEY);
    const now = new Date().toISOString();
    if (tpl.id) {
      const idx = all.findIndex(t => t.id === tpl.id);
      if (idx >= 0) { all[idx] = { ...all[idx], ...tpl, updatedAt: now }; }
      else { all.push({ ...tpl, createdAt: now, updatedAt: now }); }
    } else {
      all.push({ ...tpl, id: uid(), createdAt: now, updatedAt: now });
    }
    write(TEMPLATES_KEY, all);
    return all;
  }
}

export async function deleteTemplate(id) {
  try {
    return await api.del(`/templates/${id}`);
  } catch {
    const all = read(TEMPLATES_KEY).filter(t => t.id !== id);
    write(TEMPLATES_KEY, all);
    return all;
  }
}

// ── Categories ──
export async function getCategories() {
  try {
    return await api.get('/categories');
  } catch {
    return read(CATEGORIES_KEY);
  }
}

export async function getCategoryById(id) {
  try {
    return await api.get(`/categories/${id}`);
  } catch {
    const cats = await getCategories();
    return cats.find(c => c.id == id) || null;
  }
}

export async function saveCategory(cat) {
  try {
    const body = { name: cat.name, sort_order: cat.sort_order || 0 };
    if (cat.id) {
      return await api.put(`/categories/${cat.id}`, body);
    }
    return await api.post('/categories', body);
  } catch {
    const all = read(CATEGORIES_KEY);
    const now = new Date().toISOString();
    let savedCat = { ...cat };
    if (cat.id) {
      const idx = all.findIndex(c => c.id === cat.id);
      if (idx >= 0) {
        all[idx] = { ...all[idx], ...cat, updatedAt: now };
        savedCat = all[idx];
      }
    } else {
      savedCat = { ...cat, id: uid(), createdAt: now, updatedAt: now };
      all.push(savedCat);
    }
    write(CATEGORIES_KEY, all);
    return savedCat;
  }
}

export async function deleteCategory(id) {
  try {
    return await api.del(`/categories/${id}`);
  } catch {
    const all = read(CATEGORIES_KEY).filter(c => c.id !== id);
    write(CATEGORIES_KEY, all);
    return all;
  }
}