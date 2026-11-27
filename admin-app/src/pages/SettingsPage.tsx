import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { dbClient, Restaurant, RestaurantSettings } from 'shared';
import { Save, CheckCircle2, Store, Clock, Percent, Volume2, ChefHat, Sparkles } from 'lucide-react';

export const SettingsPage: React.FC = () => {
  const { currentRestaurant, switchRestaurant } = useAuth();
  const [restaurantData, setRestaurantData] = useState<Partial<Restaurant>>({});
  const [settingsData, setSettingsData] = useState<Partial<RestaurantSettings>>({});
  const [loading, setLoading] = useState(true);
  const [savedSuccess, setSavedSuccess] = useState(false);

  useEffect(() => {
    async function load() {
      if (!currentRestaurant) return;
      try {
        const s = await dbClient.getSettings(currentRestaurant.id);
        setRestaurantData({ ...currentRestaurant });
        setSettingsData(s);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [currentRestaurant?.id]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentRestaurant) return;

    try {
      const updatedRest = await dbClient.updateRestaurant(currentRestaurant.id, restaurantData);
      const updatedSettings = await dbClient.updateSettings(currentRestaurant.id, settingsData);

      setRestaurantData(updatedRest);
      setSettingsData(updatedSettings);
      setSavedSuccess(true);
      setTimeout(() => setSavedSuccess(false), 4000);
    } catch (err) {
      console.error('Save settings error:', err);
    }
  };

  if (loading) {
    return (
      <div className="py-20 text-center space-y-3">
        <div className="w-10 h-10 border-4 border-orange-500 border-t-transparent rounded-full animate-spin mx-auto" />
        <p className="text-xs font-bold text-stone-600">Loading Restaurant Settings...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-black text-stone-900 tracking-tight">
            Restaurant & Kitchen Settings
          </h1>
          <p className="text-xs text-stone-500 mt-0.5">
            Branding, operational hours, tax rules, and preparation concurrency logic.
          </p>
        </div>

        {savedSuccess && (
          <div className="bg-emerald-600 text-white px-3.5 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 shadow animate-fadeIn">
            <CheckCircle2 className="w-4 h-4" />
            <span>Settings Saved!</span>
          </div>
        )}
      </div>

      <form onSubmit={handleSave} className="space-y-6 text-xs">
        {/* Restaurant Profile Card */}
        <div className="bg-white rounded-2xl p-6 border border-stone-200 shadow-sm space-y-4">
          <h3 className="font-extrabold text-sm text-stone-900 flex items-center gap-2">
            <Store className="w-4 h-4 text-orange-600" />
            <span>Restaurant Identity & Branding</span>
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="font-bold text-stone-700 block mb-1">Restaurant Name</label>
              <input
                type="text"
                required
                value={restaurantData.name || ''}
                onChange={(e) => setRestaurantData({ ...restaurantData, name: e.target.value })}
                className="w-full p-2.5 rounded-xl border border-stone-200 bg-stone-50 focus:outline-none focus:border-orange-500"
              />
            </div>

            <div>
              <label className="font-bold text-stone-700 block mb-1">Tagline / Subheading</label>
              <input
                type="text"
                value={restaurantData.tagline || ''}
                onChange={(e) => setRestaurantData({ ...restaurantData, tagline: e.target.value })}
                className="w-full p-2.5 rounded-xl border border-stone-200 bg-stone-50"
              />
            </div>
          </div>

          <div>
            <label className="font-bold text-stone-700 block mb-1">Full Physical Address</label>
            <input
              type="text"
              value={restaurantData.address || ''}
              onChange={(e) => setRestaurantData({ ...restaurantData, address: e.target.value })}
              className="w-full p-2.5 rounded-xl border border-stone-200 bg-stone-50"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="font-bold text-stone-700 block mb-1">Contact Phone</label>
              <input
                type="text"
                value={restaurantData.phone || ''}
                onChange={(e) => setRestaurantData({ ...restaurantData, phone: e.target.value })}
                className="w-full p-2.5 rounded-xl border border-stone-200 bg-stone-50"
              />
            </div>

            <div>
              <label className="font-bold text-stone-700 block mb-1">Contact Email</label>
              <input
                type="email"
                value={restaurantData.email || ''}
                onChange={(e) => setRestaurantData({ ...restaurantData, email: e.target.value })}
                className="w-full p-2.5 rounded-xl border border-stone-200 bg-stone-50"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="font-bold text-stone-700 block mb-1">Logo Image URL</label>
              <input
                type="url"
                value={restaurantData.logo_url || ''}
                onChange={(e) => setRestaurantData({ ...restaurantData, logo_url: e.target.value })}
                className="w-full p-2.5 rounded-xl border border-stone-200 bg-stone-50"
              />
            </div>

            <div>
              <label className="font-bold text-stone-700 block mb-1">Cover Banner URL</label>
              <input
                type="url"
                value={restaurantData.cover_image_url || ''}
                onChange={(e) => setRestaurantData({ ...restaurantData, cover_image_url: e.target.value })}
                className="w-full p-2.5 rounded-xl border border-stone-200 bg-stone-50"
              />
            </div>
          </div>
        </div>

        {/* Taxes & Financial Rules */}
        <div className="bg-white rounded-2xl p-6 border border-stone-200 shadow-sm space-y-4">
          <h3 className="font-extrabold text-sm text-stone-900 flex items-center gap-2">
            <Percent className="w-4 h-4 text-orange-600" />
            <span>Taxes & Service Charges</span>
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="font-bold text-stone-700 block mb-1">GST Tax Rate (%)</label>
              <input
                type="number"
                min="0"
                max="28"
                step="0.5"
                value={restaurantData.tax_rate ?? 5}
                onChange={(e) => setRestaurantData({ ...restaurantData, tax_rate: parseFloat(e.target.value) || 0 })}
                className="w-full p-2.5 rounded-xl border border-stone-200 bg-stone-50"
              />
              <span className="text-[10px] text-stone-400">Standard restaurant GST is 5.0%</span>
            </div>

            <div>
              <label className="font-bold text-stone-700 block mb-1">Service Charge (%)</label>
              <input
                type="number"
                min="0"
                max="20"
                step="0.5"
                value={restaurantData.service_charge_rate ?? 0}
                onChange={(e) => setRestaurantData({ ...restaurantData, service_charge_rate: parseFloat(e.target.value) || 0 })}
                className="w-full p-2.5 rounded-xl border border-stone-200 bg-stone-50"
              />
              <span className="text-[10px] text-stone-400">Optional (0% if none)</span>
            </div>

            <div>
              <label className="font-bold text-stone-700 block mb-1">Currency Code & Symbol</label>
              <div className="flex gap-2">
                <input
                  type="text"
                  disabled
                  value="INR"
                  className="w-1/2 p-2.5 rounded-xl border border-stone-200 bg-stone-100 font-bold text-stone-600"
                />
                <input
                  type="text"
                  disabled
                  value="₹"
                  className="w-1/2 p-2.5 rounded-xl border border-stone-200 bg-stone-100 font-bold text-stone-600"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Kitchen Concurrency & Preparation Formula */}
        <div className="bg-white rounded-2xl p-6 border border-stone-200 shadow-sm space-y-4">
          <h3 className="font-extrabold text-sm text-stone-900 flex items-center gap-2">
            <ChefHat className="w-4 h-4 text-orange-600" />
            <span>Kitchen Concurrency & Dynamic Prep Rules</span>
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="font-bold text-stone-700 block mb-1">
                Kitchen Concurrency Capacity (Slots)
              </label>
              <input
                type="number"
                min="1"
                max="12"
                value={settingsData.kitchen_concurrency_slots ?? 4}
                onChange={(e) => setSettingsData({ ...settingsData, kitchen_concurrency_slots: parseInt(e.target.value) || 4 })}
                className="w-full p-2.5 rounded-xl border border-stone-200 bg-stone-50"
              />
              <span className="text-[10px] text-stone-400">
                How many dishes kitchen staff can cook simultaneously.
              </span>
            </div>

            <div>
              <label className="font-bold text-stone-700 block mb-1">
                Staging & Plating Buffer (Minutes)
              </label>
              <input
                type="number"
                min="0"
                max="30"
                value={settingsData.default_prep_buffer_minutes ?? 5}
                onChange={(e) => setSettingsData({ ...settingsData, default_prep_buffer_minutes: parseInt(e.target.value) || 5 })}
                className="w-full p-2.5 rounded-xl border border-stone-200 bg-stone-50"
              />
              <span className="text-[10px] text-stone-400">
                Extra minutes for plating and table delivery transition.
              </span>
            </div>
          </div>

          <div className="pt-2 flex items-center gap-6">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={settingsData.sound_notification_enabled ?? true}
                onChange={(e) => setSettingsData({ ...settingsData, sound_notification_enabled: e.target.checked })}
                className="w-4 h-4 rounded text-orange-600"
              />
              <span className="font-bold text-stone-800">Enable Sound Notifications for New Orders</span>
            </label>

            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={settingsData.auto_accept_orders ?? false}
                onChange={(e) => setSettingsData({ ...settingsData, auto_accept_orders: e.target.checked })}
                className="w-4 h-4 rounded text-orange-600"
              />
              <span className="font-bold text-stone-800">Auto-Accept Incoming Orders</span>
            </label>
          </div>
        </div>

        {/* Save Button */}
        <div className="flex justify-end">
          <button
            type="submit"
            className="px-6 py-3 bg-orange-600 hover:bg-orange-700 text-white rounded-xl text-xs font-black shadow-lg shadow-orange-600/30 transition flex items-center gap-2"
          >
            <Save className="w-4 h-4" />
            <span>Save All Settings</span>
          </button>
        </div>
      </form>
    </div>
  );
};

