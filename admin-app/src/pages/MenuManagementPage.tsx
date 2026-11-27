import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { dbClient, MenuItem, FoodCategory, formatINR } from 'shared';
import {
  Plus,
  Edit2,
  Trash2,
  Search,
  Filter,
  Flame,
  Clock,
  Sparkles,
  CheckCircle,
  X,
  Tag,
  AlertCircle
} from 'lucide-react';

export const MenuManagementPage: React.FC = () => {
  const { currentRestaurant } = useAuth();
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [categories, setCategories] = useState<FoodCategory[]>([]);
  const [loading, setLoading] = useState(true);

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [vegFilter, setVegFilter] = useState<'all' | 'veg' | 'non-veg'>('all');

  // Modal State
  const [editingItem, setEditingItem] = useState<Partial<MenuItem> | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');

  // Image Presets for quick selection
  const imagePresets = [
    { label: 'Biryani', url: 'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?w=500' },
    { label: 'Paneer Tikka', url: 'https://images.unsplash.com/photo-1599488615731-7e5c2823ff28?w=500' },
    { label: 'Curry / Gravy', url: 'https://images.unsplash.com/photo-1588166524941-3bf61a9c41db?w=500' },
    { label: 'Naan / Bread', url: 'https://images.unsplash.com/photo-1601050690597-df0568f70950?w=500' },
    { label: 'Noodles / Chinese', url: 'https://images.unsplash.com/photo-1612927601601-6638404737ce?w=500' },
    { label: 'Dessert', url: 'https://images.unsplash.com/photo-1596797038530-2c107229654b?w=500' },
    { label: 'Beverage / Drink', url: 'https://images.unsplash.com/photo-1513558161293-cdaf765ed2fd?w=500' }
  ];

  const loadData = async () => {
    if (!currentRestaurant) return;
    try {
      const [items, cats] = await Promise.all([
        dbClient.getMenuItems(currentRestaurant.id),
        dbClient.getCategories(currentRestaurant.id)
      ]);
      setMenuItems(items);
      setCategories(cats);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [currentRestaurant?.id]);

  const handleToggleStock = async (item: MenuItem) => {
    const updated = await dbClient.updateMenuItem(item.id, { is_available: !item.is_available });
    setMenuItems(prev => prev.map(m => m.id === item.id ? updated : m));
  };

  const handleDeleteItem = async (itemId: string) => {
    if (!confirm('Are you sure you want to delete this food item?')) return;
    await dbClient.deleteMenuItem(itemId);
    setMenuItems(prev => prev.filter(m => m.id !== itemId));
  };

  const handleOpenAddModal = () => {
    setEditingItem({
      restaurant_id: currentRestaurant?.id,
      category_id: categories[0]?.id || '',
      name: '',
      description: '',
      price: 250,
      image_url: imagePresets[0].url,
      is_veg: true,
      is_available: true,
      preparation_time_minutes: 15,
      discount_percent: 0,
      is_featured: false,
      spiciness_level: 'medium'
    });
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (item: MenuItem) => {
    setEditingItem({ ...item });
    setIsModalOpen(true);
  };

  const handleSaveItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingItem || !currentRestaurant) return;

    if (editingItem.id) {
      const updated = await dbClient.updateMenuItem(editingItem.id, editingItem);
      setMenuItems(prev => prev.map(m => m.id === updated.id ? updated : m));
    } else {
      const created = await dbClient.addMenuItem(editingItem as any);
      setMenuItems(prev => [...prev, created]);
    }
    setIsModalOpen(false);
  };

  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCategoryName.trim() || !currentRestaurant) return;

    const slug = newCategoryName.toLowerCase().replace(/\s+/g, '-');
    const created = await dbClient.addCategory({
      restaurant_id: currentRestaurant.id,
      name: newCategoryName.trim(),
      slug,
      display_order: categories.length + 1,
      is_active: true
    });
    setCategories(prev => [...prev, created]);
    setNewCategoryName('');
    setIsCategoryModalOpen(false);
  };

  // Filtered menu
  const filtered = menuItems.filter(item => {
    if (selectedCategory !== 'all' && item.category_id !== selectedCategory) return false;
    if (vegFilter === 'veg' && !item.is_veg) return false;
    if (vegFilter === 'non-veg' && item.is_veg) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return item.name.toLowerCase().includes(q) || item.description.toLowerCase().includes(q);
    }
    return true;
  });

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-stone-900 tracking-tight">
            Food Menu Management
          </h1>
          <p className="text-xs text-stone-500 mt-0.5">
            Manage food pricing, availability, categories, and preparation rules. Changes reflect immediately on customer menus.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setIsCategoryModalOpen(true)}
            className="px-3.5 py-2 bg-white hover:bg-stone-50 border border-stone-200 text-stone-700 text-xs font-bold rounded-xl transition shadow-xs"
          >
            + Add Category
          </button>
          <button
            onClick={handleOpenAddModal}
            className="px-4 py-2 bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold rounded-xl shadow-md shadow-orange-600/20 transition flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            <span>Add Food Item</span>
          </button>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white p-4 rounded-2xl border border-stone-200 shadow-sm space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          {/* Categories Pill Bar */}
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            <button
              onClick={() => setSelectedCategory('all')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex-shrink-0 ${
                selectedCategory === 'all'
                  ? 'bg-stone-900 text-white shadow-xs'
                  : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
              }`}
            >
              All Categories ({menuItems.length})
            </button>
            {categories.map(c => (
              <button
                key={c.id}
                onClick={() => setSelectedCategory(c.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex-shrink-0 ${
                  selectedCategory === c.id
                    ? 'bg-stone-900 text-white shadow-xs'
                    : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
                }`}
              >
                {c.name}
              </button>
            ))}
          </div>

          {/* Search box */}
          <div className="relative w-full sm:w-64 flex-shrink-0">
            <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search dishes..."
              className="w-full pl-9 pr-3 py-1.5 bg-stone-50 border border-stone-200 rounded-xl text-xs text-stone-900 focus:outline-none focus:border-orange-500"
            />
          </div>
        </div>

        {/* Dietary filter */}
        <div className="flex items-center justify-between text-xs pt-2 border-t border-stone-100">
          <span className="text-stone-400 font-medium">Dietary:</span>
          <div className="flex gap-1">
            <button
              onClick={() => setVegFilter('all')}
              className={`px-2.5 py-1 rounded-lg text-xs font-semibold ${vegFilter === 'all' ? 'bg-stone-200 text-stone-900' : 'text-stone-500'}`}
            >
              All
            </button>
            <button
              onClick={() => setVegFilter('veg')}
              className={`px-2.5 py-1 rounded-lg text-xs font-semibold ${vegFilter === 'veg' ? 'bg-emerald-100 text-emerald-800' : 'text-stone-500'}`}
            >
              Pure Veg
            </button>
            <button
              onClick={() => setVegFilter('non-veg')}
              className={`px-2.5 py-1 rounded-lg text-xs font-semibold ${vegFilter === 'non-veg' ? 'bg-red-100 text-red-800' : 'text-stone-500'}`}
            >
              Non-Veg
            </button>
          </div>
        </div>
      </div>

      {/* Menu Items Table / Grid */}
      {loading ? (
        <div className="py-20 text-center space-y-3">
          <div className="w-10 h-10 border-4 border-orange-500 border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-xs font-bold text-stone-600">Loading Menu...</p>
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white rounded-3xl p-12 text-center border border-stone-200">
          <p className="text-sm font-bold text-stone-600">No dishes found in this category.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map(item => (
            <div
              key={item.id}
              className={`bg-white rounded-2xl p-4 border transition-all flex flex-col justify-between shadow-sm hover:shadow-md ${
                !item.is_available ? 'opacity-60 border-stone-200 bg-stone-50/50' : 'border-stone-200'
              }`}
            >
              <div className="space-y-3">
                <div className="flex gap-3">
                  <div className="relative w-20 h-20 rounded-xl overflow-hidden bg-stone-100 flex-shrink-0">
                    <img
                      src={item.image_url}
                      alt={item.name}
                      className="w-full h-full object-cover"
                    />
                    {item.discount_percent ? (
                      <span className="absolute top-1 left-1 bg-red-600 text-white font-black text-[9px] px-1 rounded">
                        {item.discount_percent}%
                      </span>
                    ) : null}
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span
                        className={`w-3 h-3 border-2 rounded-xs flex items-center justify-center flex-shrink-0 ${
                          item.is_veg ? 'border-emerald-600' : 'border-red-600'
                        }`}
                      >
                        <span className={`w-1.5 h-1.5 rounded-full ${item.is_veg ? 'bg-emerald-600' : 'bg-red-600'}`} />
                      </span>
                      <h4 className="font-bold text-stone-900 text-sm truncate">
                        {item.name}
                      </h4>
                    </div>

                    <p className="text-xs text-stone-500 line-clamp-2 mt-1">
                      {item.description}
                    </p>

                    <div className="mt-2 flex items-baseline gap-2">
                      <span className="font-black text-sm text-stone-900">
                        {formatINR(item.price)}
                      </span>
                      <div className="flex items-center gap-1 text-[11px] text-stone-400 font-medium">
                        <Clock className="w-3 h-3" />
                        <span>{item.preparation_time_minutes}m</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Bottom Action Controls */}
              <div className="mt-4 pt-3 border-t border-stone-100 flex items-center justify-between">
                {/* Available / Out of Stock toggle */}
                <button
                  onClick={() => handleToggleStock(item)}
                  className={`px-3 py-1 rounded-lg text-xs font-bold transition flex items-center gap-1.5 ${
                    item.is_available
                      ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                      : 'bg-red-50 text-red-700 hover:bg-red-100'
                  }`}
                >
                  <span className={`w-2 h-2 rounded-full ${item.is_available ? 'bg-emerald-500' : 'bg-red-500'}`} />
                  <span>{item.is_available ? 'In Stock' : 'Out of Stock'}</span>
                </button>

                <div className="flex items-center gap-1">
                  <button
                    onClick={() => handleOpenEditModal(item)}
                    className="p-1.5 rounded-lg text-stone-500 hover:bg-stone-100 hover:text-stone-900"
                    title="Edit Item"
                  >
                    <Edit2 className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => handleDeleteItem(item.id)}
                    className="p-1.5 rounded-lg text-stone-400 hover:bg-red-50 hover:text-red-600"
                    title="Delete Item"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add / Edit Dish Modal */}
      {isModalOpen && editingItem && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl max-h-[90vh] overflow-y-auto space-y-4 animate-scaleUp">
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="text-lg font-black text-stone-900">
                {editingItem.id ? 'Edit Food Item' : 'Add New Food Item'}
              </h3>
              <button onClick={() => setIsModalOpen(false)} className="text-stone-400 hover:text-stone-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveItem} className="space-y-4 text-xs">
              <div>
                <label className="font-bold text-stone-700 block mb-1">Item Name</label>
                <input
                  type="text"
                  required
                  value={editingItem.name || ''}
                  onChange={(e) => setEditingItem({ ...editingItem, name: e.target.value })}
                  placeholder="e.g. Hyderabadi Dum Biryani"
                  className="w-full p-2.5 rounded-xl border border-stone-200 bg-stone-50 focus:outline-none focus:border-orange-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-stone-700 block mb-1">Category</label>
                  <select
                    value={editingItem.category_id || ''}
                    onChange={(e) => setEditingItem({ ...editingItem, category_id: e.target.value })}
                    className="w-full p-2.5 rounded-xl border border-stone-200 bg-stone-50"
                  >
                    {categories.map(c => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="font-bold text-stone-700 block mb-1">Price in ₹</label>
                  <input
                    type="number"
                    min="0"
                    step="5"
                    required
                    value={editingItem.price ?? ''}
                    onChange={(e) => setEditingItem({ ...editingItem, price: parseFloat(e.target.value) || 0 })}
                    className="w-full p-2.5 rounded-xl border border-stone-200 bg-stone-50"
                  />
                </div>
              </div>

              <div>
                <label className="font-bold text-stone-700 block mb-1">Description</label>
                <textarea
                  rows={2}
                  value={editingItem.description || ''}
                  onChange={(e) => setEditingItem({ ...editingItem, description: e.target.value })}
                  placeholder="Ingredients, preparation style..."
                  className="w-full p-2.5 rounded-xl border border-stone-200 bg-stone-50"
                />
              </div>

              <div>
                <label className="font-bold text-stone-700 block mb-1">Food Image URL</label>
                <input
                  type="url"
                  required
                  value={editingItem.image_url || ''}
                  onChange={(e) => setEditingItem({ ...editingItem, image_url: e.target.value })}
                  className="w-full p-2.5 rounded-xl border border-stone-200 bg-stone-50"
                />
                {/* Image Presets */}
                <div className="mt-1.5 flex flex-wrap gap-1">
                  <span className="text-[10px] text-stone-400 mr-1">Presets:</span>
                  {imagePresets.map(p => (
                    <button
                      type="button"
                      key={p.label}
                      onClick={() => setEditingItem({ ...editingItem, image_url: p.url })}
                      className="text-[10px] bg-stone-100 hover:bg-orange-100 text-stone-600 hover:text-orange-700 px-2 py-0.5 rounded"
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="font-bold text-stone-700 block mb-1">Prep Time (mins)</label>
                  <input
                    type="number"
                    min="1"
                    max="120"
                    value={editingItem.preparation_time_minutes ?? 15}
                    onChange={(e) => setEditingItem({ ...editingItem, preparation_time_minutes: parseInt(e.target.value) || 15 })}
                    className="w-full p-2 rounded-xl border border-stone-200 bg-stone-50"
                  />
                </div>

                <div>
                  <label className="font-bold text-stone-700 block mb-1">Discount %</label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    value={editingItem.discount_percent ?? 0}
                    onChange={(e) => setEditingItem({ ...editingItem, discount_percent: parseFloat(e.target.value) || 0 })}
                    className="w-full p-2 rounded-xl border border-stone-200 bg-stone-50"
                  />
                </div>

                <div>
                  <label className="font-bold text-stone-700 block mb-1">Spice Level</label>
                  <select
                    value={editingItem.spiciness_level || 'medium'}
                    onChange={(e) => setEditingItem({ ...editingItem, spiciness_level: e.target.value as any })}
                    className="w-full p-2 rounded-xl border border-stone-200 bg-stone-50"
                  >
                    <option value="mild">Mild</option>
                    <option value="medium">Medium</option>
                    <option value="spicy">Spicy</option>
                  </select>
                </div>
              </div>

              <div className="flex items-center gap-6 pt-1">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editingItem.is_veg ?? true}
                    onChange={(e) => setEditingItem({ ...editingItem, is_veg: e.target.checked })}
                    className="w-4 h-4 rounded text-orange-600 focus:ring-orange-500"
                  />
                  <span className="font-bold text-stone-800">Pure Veg</span>
                </label>

                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editingItem.is_featured ?? false}
                    onChange={(e) => setEditingItem({ ...editingItem, is_featured: e.target.checked })}
                    className="w-4 h-4 rounded text-orange-600 focus:ring-orange-500"
                  />
                  <span className="font-bold text-stone-800">Chef's Special / Featured</span>
                </label>
              </div>

              <div className="flex gap-2 pt-3 border-t">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="flex-1 py-2.5 border rounded-xl text-stone-600 font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 bg-orange-600 hover:bg-orange-700 text-white rounded-xl font-bold shadow-md shadow-orange-600/20"
                >
                  Save Item
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Category Modal */}
      {isCategoryModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-sm w-full p-5 space-y-4 shadow-2xl animate-scaleUp">
            <h3 className="font-black text-base text-stone-900">Add Menu Category</h3>
            <form onSubmit={handleAddCategory} className="space-y-3 text-xs">
              <div>
                <label className="font-bold text-stone-700 block mb-1">Category Name</label>
                <input
                  type="text"
                  required
                  value={newCategoryName}
                  onChange={(e) => setNewCategoryName(e.target.value)}
                  placeholder="e.g. Sizzlers & Grills"
                  className="w-full p-2.5 rounded-xl border border-stone-200 bg-stone-50 focus:outline-none focus:border-orange-500"
                />
              </div>
              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsCategoryModalOpen(false)}
                  className="flex-1 py-2 border rounded-xl text-stone-600 font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2 bg-orange-600 text-white rounded-xl font-bold"
                >
                  Create
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

