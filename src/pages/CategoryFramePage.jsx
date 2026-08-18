import React, { useState, useEffect, useRef } from 'react';
import { Plus, Edit3, Trash2, Upload, X, GripVertical, FolderOpen } from 'lucide-react';
import { Header } from '../components/layout/Header';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Modal } from '../components/ui/Modal';
import { getCategories, saveCategory, deleteCategory } from '../services/storageService';
import { api } from '../services/apiService';

export function CategoryFramePage() {
  const [categories, setCategories] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [editCat, setEditCat] = useState(null);
  const [name, setName] = useState('');
  const [bannerImage, setBannerImage] = useState(null);
  const [errors, setErrors] = useState({});
  const fileInputRef = useRef(null);

  useEffect(() => { loadCategories(); }, []);

  const loadCategories = async () => {
    const cats = await getCategories();
    setCategories(cats);
  };

  const openAdd = () => {
    setEditCat(null); setName(''); setBannerImage(null); setErrors({});
    setShowModal(true);
  };

  const openEdit = (cat) => {
    setEditCat(cat); setName(cat.name);
    let url = null;
    if (cat.banner_path) {
      if (cat.banner_path.startsWith('data:') || cat.banner_path.startsWith('http')) {
        url = cat.banner_path;
      } else {
        url = api.getUrl(cat.banner_path);
      }
    }
    setBannerImage(url);
    setErrors({});
    setShowModal(true);
  };

  const handleUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!['image/png', 'image/jpeg', 'image/jpg'].includes(file.type)) {
      setErrors(p => ({ ...p, banner: 'Format harus PNG atau JPG' }));
      return;
    }
    setErrors(p => ({ ...p, banner: undefined }));
    const reader = new FileReader();
    reader.onload = ev => setBannerImage(ev.target.result);
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleSave = async () => {
    const err = {};
    if (!name.trim()) err.name = 'Nama category harus diisi';
    if (Object.keys(err).length) { setErrors(err); return; }

    try {
      const saved = await saveCategory({
        id: editCat?.id || undefined,
        name: name.trim(),
      });

      if (bannerImage && saved && saved.id) {
        if (bannerImage.startsWith('data:')) {
          const res = await fetch(bannerImage);
          const blob = await res.blob();
          const file = new File([blob], 'banner.png', { type: 'image/png' });
          await api.upload(`/categories/${saved.id}/banner`, file, 'file');
        }
      }

      await loadCategories();
      setShowModal(false);
    } catch (e) {
      setErrors({ save: e.message });
    }
  };

  const handleDelete = async (cat) => {
    if (!confirm(`Hapus category "${cat.name}"?`)) return;
    await deleteCategory(cat.id);
    await loadCategories();
  };

  const getBannerUrl = (cat) => {
    if (!cat.banner_path) return null;
    if (cat.banner_path.startsWith('data:') || cat.banner_path.startsWith('http')) return cat.banner_path;
    return api.getUrl(cat.banner_path);
  };

  return (
    <div className="h-screen flex flex-col bg-[#f0f4f8]">
      <Header title="Category Frame" />
      <div className="flex-1 overflow-y-auto p-7">
        <div className="flex items-center justify-between mb-5">
          <div />
          <Button onClick={openAdd}><Plus size={18} className="mr-1.5" /> Add Category</Button>
        </div>

        {/* Tip */}
        <div className="bg-[#eef6fb] border border-[#b6dff0] rounded-xl px-5 py-3.5 mb-6 flex items-center gap-3">
          <span className="text-[#0D7592] text-lg leading-none">💡</span>
          <p className="text-[13px] text-[#0D7592] font-medium leading-relaxed">Tip: Drag and drop categories to rearrange their order in the app.</p>
        </div>

        {categories.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-32">
            <div className="w-24 h-24 bg-white rounded-3xl flex items-center justify-center mb-6 shadow-sm border border-gray-100">
              <FolderOpen size={40} className="text-gray-300" />
            </div>
            <p className="text-gray-400 text-center text-sm max-w-xs leading-relaxed">
              Belum ada category. Klik <span className="font-semibold text-gray-500">+ Add Category</span> untuk membuat yang pertama.
            </p>
          </div>
        ) : (
          <div className="space-y-3 max-w-4xl">
            {categories.map(cat => (
              <div key={cat.id} className="bg-white rounded-xl border border-gray-200 px-4 py-3.5 flex items-center gap-4 hover:shadow-md transition-shadow group">
                <div className="text-gray-300 cursor-grab hover:text-gray-400 transition-colors shrink-0"><GripVertical size={18} /></div>
                <div className="w-12 h-12 rounded-lg overflow-hidden bg-gray-100 shrink-0">
                  {getBannerUrl(cat) ? (
                    <img src={getBannerUrl(cat)} alt={cat.name} className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center"><FolderOpen size={18} className="text-gray-300" /></div>
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="font-bold text-gray-900 text-[15px] leading-tight">{cat.name}</h3>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button onClick={() => openEdit(cat)} className="p-2 rounded-lg text-gray-400 hover:bg-amber-50 hover:text-amber-500 transition-colors" title="Edit">
                    <Edit3 size={16} />
                  </button>
                  <button onClick={() => handleDelete(cat)} className="p-2 rounded-lg text-gray-400 hover:bg-red-50 hover:text-red-500 transition-colors" title="Hapus">
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Modal Add/Edit Category */}
      <Modal isOpen={showModal} onClose={() => setShowModal(false)} title="Create Category Frame" subtitle="Add banner image and category name.">
        <div className="space-y-6">
          <div>
            <label className="block text-[13px] font-bold text-gray-900 mb-1">Category Name</label>
            <p className="text-[11px] text-gray-400 mb-2">This name will be displayed to your customers.</p>
            <Input value={name} error={errors.name} placeholder="e.g. Vintage Package"
              onChange={e => { setName(e.target.value); setErrors(p => ({ ...p, name: undefined })); }} />
          </div>

          <div>
            <label className="block text-[13px] font-bold text-gray-900 mb-1">Banner Image</label>
            <p className="text-[11px] text-gray-400 mb-2">Recommended size: 1200 x 628 px (JPG, PNG)</p>
            {bannerImage ? (
              <div className="relative group w-full max-w-sm">
                <img src={bannerImage} alt="Banner" className="w-full h-40 object-cover rounded-xl border border-gray-200" />
                <button onClick={() => setBannerImage(null)}
                  className="absolute top-2 right-2 p-1.5 bg-white/90 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity text-gray-500 hover:text-red-500">
                  <X size={14} />
                </button>
              </div>
            ) : (
              <label className="flex flex-col items-center justify-center w-full max-w-sm h-40 border-2 border-dashed border-gray-300 rounded-xl cursor-pointer hover:border-[#0D7592] hover:bg-[#0D7592]/5 transition-all">
                <Upload size={28} className="text-gray-300 mb-2" />
                <span className="text-sm text-gray-400">Upload Banner</span>
                <input ref={fileInputRef} type="file" accept="image/png,image/jpeg,image/jpg" className="hidden" onChange={handleUpload} />
              </label>
            )}
            {errors.banner && <p className="text-xs text-red-500 mt-1">{errors.banner}</p>}
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-gray-100">
            <Button variant="outline" onClick={() => setShowModal(false)}>Cancel</Button>
            <Button onClick={handleSave}>Save Category</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
