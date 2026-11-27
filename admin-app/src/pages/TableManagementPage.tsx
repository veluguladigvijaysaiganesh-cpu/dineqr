import React, { useEffect, useState, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import { dbClient, RestaurantTable } from 'shared';
import QRCode from 'qrcode';
import {
  Plus,
  QrCode,
  Download,
  Printer,
  RefreshCw,
  Trash2,
  Edit2,
  Users,
  CheckCircle,
  AlertCircle,
  X,
  ExternalLink,
  Sparkles,
  Smartphone,
  Laptop,
  Copy,
  Check,
  Wifi
} from 'lucide-react';

export const TableManagementPage: React.FC = () => {
  const { currentRestaurant } = useAuth();
  const [tables, setTables] = useState<RestaurantTable[]>([]);
  const [loading, setLoading] = useState(true);

  // Network IP detection
  const [lanIp, setLanIp] = useState<string>(
    typeof window !== 'undefined' && window.location.hostname !== 'localhost'
      ? window.location.hostname
      : '192.168.29.16'
  );
  const [hostMode, setHostMode] = useState<'lan' | 'localhost' | 'custom'>('lan');
  const [customHost, setCustomHost] = useState<string>('');
  const [copied, setCopied] = useState(false);

  // Modal states
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [newTableNumber, setNewTableNumber] = useState('');
  const [newSection, setNewSection] = useState('Main Dining');
  const [newCapacity, setNewCapacity] = useState(4);

  // QR Modal & Print Preview
  const [selectedTableForQR, setSelectedTableForQR] = useState<RestaurantTable | null>(null);
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [qrMenuUrl, setQrMenuUrl] = useState<string>('');

  const printAreaRef = useRef<HTMLDivElement>(null);

  const loadTables = async () => {
    if (!currentRestaurant) return;
    try {
      const data = await dbClient.getTables(currentRestaurant.id);
      setTables(data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTables();
    dbClient.getNetworkIp().then(net => {
      if (net.ip && net.ip !== 'localhost') {
        setLanIp(net.ip);
      }
    }).catch(err => console.warn('Network IP fetch err:', err));
  }, [currentRestaurant?.id]);

  // Compute effective host
  const getEffectiveHost = () => {
    if (hostMode === 'lan') return lanIp;
    if (hostMode === 'localhost') return 'localhost';
    return customHost.trim() || lanIp;
  };

  // Generate QR Code when a table is selected or host mode changes
  useEffect(() => {
    if (!selectedTableForQR || !currentRestaurant) return;

    const host = getEffectiveHost();
    const customerPort = '5173';
    const baseUrl = `http://${host}:${customerPort}`;
    const targetUrl = `${baseUrl}/menu/${currentRestaurant.slug}?table=${selectedTableForQR.qr_code_token}`;
    setQrMenuUrl(targetUrl);

    QRCode.toDataURL(targetUrl, {
      width: 400,
      margin: 2,
      color: {
        dark: '#1c1917',
        light: '#ffffff'
      }
    })
      .then(url => setQrDataUrl(url))
      .catch(err => console.error(err));
  }, [selectedTableForQR, currentRestaurant, hostMode, lanIp, customHost]);

  const handleCopyUrl = () => {
    if (!qrMenuUrl) return;
    navigator.clipboard.writeText(qrMenuUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleAddTable = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTableNumber.trim() || !currentRestaurant) return;

    await dbClient.addTable({
      restaurant_id: currentRestaurant.id,
      table_number: newTableNumber.trim(),
      section_name: newSection,
      capacity: newCapacity,
      status: 'available',
      is_active: true
    });

    setNewTableNumber('');
    setIsAddModalOpen(false);
    loadTables();
  };

  const handleDeleteTable = async (tableId: string) => {
    if (!confirm('Are you sure you want to delete this table?')) return;
    await dbClient.deleteTable(tableId);
    loadTables();
  };

  const handleRegenerateToken = async (table: RestaurantTable) => {
    if (!confirm(`Regenerate QR token for ${table.table_number}? Old printed QR codes will stop working.`)) return;
    const newToken = await dbClient.regenerateTableToken(table.id);
    const updated = { ...table, qr_code_token: newToken };
    setSelectedTableForQR(updated);
    loadTables();
  };

  const handleDownloadQR = () => {
    if (!qrDataUrl || !selectedTableForQR) return;
    const link = document.createElement('a');
    link.download = `QR_${currentRestaurant?.slug}_${selectedTableForQR.table_number.replace(/\s+/g, '_')}.png`;
    link.href = qrDataUrl;
    link.click();
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-stone-900 tracking-tight flex items-center gap-2">
            <span>Dining Tables & QR Code Management</span>
          </h1>
          <p className="text-xs text-stone-500 mt-0.5">
            Configure dining tables, view live occupancy status, and generate printable QR code stands for {currentRestaurant?.name}.
          </p>
        </div>

        <button
          onClick={() => setIsAddModalOpen(true)}
          className="px-4 py-2 bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold rounded-xl shadow-md shadow-orange-600/20 transition flex items-center gap-1.5 self-start"
        >
          <Plus className="w-4 h-4" />
          <span>Add New Table</span>
        </button>
      </div>

      {/* Mobile Phone Wi-Fi & LAN IP Info Banner */}
      <div className="bg-gradient-to-r from-orange-50 to-amber-50 border border-orange-200 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-sm">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-orange-600 text-white flex items-center justify-center flex-shrink-0 shadow-md">
            <Smartphone className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h4 className="text-xs font-black text-stone-900 uppercase tracking-wide">
                Mobile Phone QR Scanning Ready
              </h4>
              <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold border border-emerald-300 flex items-center gap-1">
                <Wifi className="w-2.5 h-2.5 text-emerald-600" />
                LAN IP: {lanIp}
              </span>
            </div>
            <p className="text-[11px] text-stone-600 mt-0.5 leading-relaxed">
              When scanning QR codes with a phone camera, ensure your phone is connected to the same Wi-Fi network. All QR codes encode <code className="bg-white px-1.5 py-0.5 rounded border border-orange-200 text-orange-700 font-mono font-bold">http://{lanIp}:5173</code> so they open seamlessly on mobile browsers!
            </p>
          </div>
        </div>

        <button
          onClick={() => {
            const url = `http://${lanIp}:5173`;
            navigator.clipboard.writeText(url);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
          }}
          className="px-3 py-2 bg-white hover:bg-orange-50 text-stone-700 border border-orange-200 rounded-xl text-xs font-bold transition flex items-center gap-1.5 flex-shrink-0 shadow-sm"
        >
          {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5 text-orange-600" />}
          <span>{copied ? 'Copied!' : 'Copy Mobile URL'}</span>
        </button>
      </div>

      {/* Tables Grid */}
      {loading ? (
        <div className="py-20 text-center space-y-3">
          <div className="w-10 h-10 border-4 border-orange-500 border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-xs font-bold text-stone-600">Loading Dining Tables...</p>
        </div>
      ) : tables.length === 0 ? (
        <div className="bg-white rounded-3xl p-12 text-center border border-stone-200 shadow-sm space-y-3">
          <QrCode className="w-12 h-12 text-stone-300 mx-auto" />
          <h3 className="font-extrabold text-base text-stone-800">No tables configured</h3>
          <p className="text-xs text-stone-400">
            Click Add New Table above to set up tables and generate QR codes.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {tables.map(tbl => {
            const isOccupied = tbl.status === 'occupied';
            const isReserved = tbl.status === 'reserved';

            return (
              <div
                key={tbl.id}
                className="bg-white rounded-2xl p-5 border border-stone-200 shadow-sm hover:shadow-md transition flex flex-col justify-between space-y-4"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-stone-400 block">
                        {tbl.section_name || 'Main Dining'}
                      </span>
                      <h3 className="text-xl font-black text-stone-900 mt-0.5">
                        {tbl.table_number}
                      </h3>
                    </div>

                    <span className={`px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider ${
                      isOccupied
                        ? 'bg-amber-100 text-amber-800 border border-amber-300'
                        : isReserved
                        ? 'bg-blue-100 text-blue-800 border border-blue-300'
                        : 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                    }`}>
                      {tbl.status}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5 text-xs text-stone-500">
                    <Users className="w-3.5 h-3.5 text-stone-400" />
                    <span>Seating Capacity: <strong>{tbl.capacity} Persons</strong></span>
                  </div>

                  <div className="bg-stone-50 p-2 rounded-xl text-[11px] text-stone-400 truncate font-mono border border-stone-100">
                    Token: {tbl.qr_code_token}
                  </div>
                </div>

                {/* Card Action Buttons */}
                <div className="pt-3 border-t border-stone-100 flex items-center justify-between gap-2">
                  <button
                    onClick={() => setSelectedTableForQR(tbl)}
                    className="flex-1 py-2 bg-stone-900 hover:bg-stone-800 text-white rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 shadow-sm"
                  >
                    <QrCode className="w-4 h-4 text-orange-400" />
                    <span>View QR Code</span>
                  </button>

                  <button
                    onClick={() => handleDeleteTable(tbl.id)}
                    className="p-2 text-stone-400 hover:text-red-600 rounded-xl hover:bg-red-50"
                    title="Delete Table"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* QR Code Inspection & Print Stand Modal */}
      {selectedTableForQR && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4 animate-scaleUp max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b pb-3">
              <div>
                <h3 className="font-black text-lg text-stone-900">
                  {selectedTableForQR.table_number} QR Code
                </h3>
                <p className="text-xs text-stone-500">
                  {currentRestaurant?.name} • {selectedTableForQR.section_name}
                </p>
              </div>
              <button
                onClick={() => setSelectedTableForQR(null)}
                className="text-stone-400 hover:text-stone-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Target Host Mode Selector for Phone vs PC */}
            <div className="bg-stone-100 p-1.5 rounded-2xl flex items-center gap-1 text-xs">
              <button
                onClick={() => setHostMode('lan')}
                className={`flex-1 py-1.5 px-2 rounded-xl font-bold flex items-center justify-center gap-1 transition ${
                  hostMode === 'lan'
                    ? 'bg-white text-orange-600 shadow-sm'
                    : 'text-stone-600 hover:text-stone-900'
                }`}
              >
                <Smartphone className="w-3.5 h-3.5" />
                <span>Phone Wi-Fi (LAN)</span>
              </button>

              <button
                onClick={() => setHostMode('localhost')}
                className={`flex-1 py-1.5 px-2 rounded-xl font-bold flex items-center justify-center gap-1 transition ${
                  hostMode === 'localhost'
                    ? 'bg-white text-orange-600 shadow-sm'
                    : 'text-stone-600 hover:text-stone-900'
                }`}
              >
                <Laptop className="w-3.5 h-3.5" />
                <span>PC (localhost)</span>
              </button>

              <button
                onClick={() => setHostMode('custom')}
                className={`py-1.5 px-2.5 rounded-xl font-bold flex items-center justify-center gap-1 transition ${
                  hostMode === 'custom'
                    ? 'bg-white text-orange-600 shadow-sm'
                    : 'text-stone-600 hover:text-stone-900'
                }`}
              >
                <span>Custom</span>
              </button>
            </div>

            {hostMode === 'custom' && (
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="Enter custom IP (e.g. 192.168.1.50)"
                  value={customHost}
                  onChange={(e) => setCustomHost(e.target.value)}
                  className="flex-1 p-2 text-xs border border-stone-200 rounded-xl"
                />
              </div>
            )}

            {/* Printable Table Stand Card Preview */}
            <div
              id="printable-qr-area"
              ref={printAreaRef}
              className="bg-stone-50 border-2 border-dashed border-stone-300 rounded-3xl p-6 text-center space-y-4 shadow-inner"
            >
              {/* Restaurant Branding on Stand */}
              <div className="space-y-1">
                <div className="w-12 h-12 rounded-xl overflow-hidden mx-auto shadow-md border border-white">
                  <img
                    src={currentRestaurant?.logo_url}
                    alt={currentRestaurant?.name}
                    className="w-full h-full object-cover"
                  />
                </div>
                <h4 className="font-black text-base text-stone-900 tracking-tight">
                  {currentRestaurant?.name}
                </h4>
                <p className="text-[11px] text-stone-500">
                  Scan to View Menu & Order
                </p>
              </div>

              {/* QR Canvas / Image */}
              <div className="bg-white p-3 rounded-2xl shadow-md inline-block border border-stone-200">
                {qrDataUrl ? (
                  <img
                    src={qrDataUrl}
                    alt={`QR Code for ${selectedTableForQR.table_number}`}
                    className="w-48 h-48 mx-auto"
                  />
                ) : (
                  <div className="w-48 h-48 flex items-center justify-center text-xs text-stone-400">
                    Generating QR...
                  </div>
                )}
              </div>

              {/* Table Pill on Stand */}
              <div className="inline-block bg-orange-600 text-white font-black text-sm px-5 py-1.5 rounded-full shadow-md">
                {selectedTableForQR.table_number}
              </div>

              <div className="text-[10px] text-stone-400 max-w-xs mx-auto">
                No app install needed • Open your mobile camera and scan the QR code to order food directly to this table.
              </div>
            </div>

            {/* URL Display with Copy & Open */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[11px] font-bold text-stone-500">
                <span className="flex items-center gap-1">
                  <Wifi className="w-3 h-3 text-emerald-500" />
                  Encoded Link ({hostMode === 'lan' ? '📱 Mobile Wi-Fi Scan' : '💻 Localhost'}):
                </span>
                <span className="text-[10px] text-stone-400">Port 5173</span>
              </div>
              <div className="bg-stone-100 p-2.5 rounded-xl text-[11px] text-stone-700 font-mono break-all flex items-center justify-between gap-2 border border-stone-200">
                <span className="truncate">{qrMenuUrl}</span>
                <div className="flex items-center gap-1 flex-shrink-0">
                  <button
                    onClick={handleCopyUrl}
                    className="p-1.5 rounded-lg bg-white hover:bg-stone-50 text-stone-700 border border-stone-200 transition shadow-xs flex items-center gap-1 text-[10px] font-bold"
                    title="Copy URL"
                  >
                    {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copied ? 'Copied!' : 'Copy'}</span>
                  </button>
                  <a
                    href={qrMenuUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="p-1.5 rounded-lg bg-white hover:bg-stone-50 text-orange-600 border border-stone-200 transition shadow-xs"
                    title="Open in new tab"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="grid grid-cols-3 gap-2 pt-1">
              <button
                onClick={handleDownloadQR}
                className="py-2.5 px-3 bg-stone-900 hover:bg-stone-800 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download</span>
              </button>

              <button
                onClick={handlePrint}
                className="py-2.5 px-3 bg-orange-600 hover:bg-orange-700 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition shadow"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print Stand</span>
              </button>

              <button
                onClick={() => handleRegenerateToken(selectedTableForQR)}
                className="py-2.5 px-3 border border-stone-300 hover:bg-stone-50 text-stone-700 rounded-xl text-xs font-bold flex items-center justify-center gap-1 transition"
                title="Regenerate secure token"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Regen</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add Table Modal */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-sm w-full p-5 space-y-4 shadow-2xl animate-scaleUp">
            <h3 className="font-black text-base text-stone-900">Add Dining Table</h3>
            <form onSubmit={handleAddTable} className="space-y-3 text-xs">
              <div>
                <label className="font-bold text-stone-700 block mb-1">Table Number / Label</label>
                <input
                  type="text"
                  required
                  value={newTableNumber}
                  onChange={(e) => setNewTableNumber(e.target.value)}
                  placeholder="e.g. Table 05 or VIP 02"
                  className="w-full p-2.5 rounded-xl border border-stone-200 bg-stone-50 focus:outline-none focus:border-orange-500"
                />
              </div>

              <div>
                <label className="font-bold text-stone-700 block mb-1">Section</label>
                <select
                  value={newSection}
                  onChange={(e) => setNewSection(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-stone-200 bg-stone-50"
                >
                  <option value="Main Dining">Main Dining</option>
                  <option value="Terrace Garden">Terrace Garden</option>
                  <option value="Private Lounge">Private Lounge</option>
                  <option value="Bar & High Tables">Bar & High Tables</option>
                </select>
              </div>

              <div>
                <label className="font-bold text-stone-700 block mb-1">Seating Capacity</label>
                <input
                  type="number"
                  min="1"
                  max="50"
                  required
                  value={newCapacity}
                  onChange={(e) => setNewCapacity(parseInt(e.target.value) || 4)}
                  className="w-full p-2.5 rounded-xl border border-stone-200 bg-stone-50"
                />
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="flex-1 py-2 border rounded-xl text-stone-600 font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2 bg-orange-600 text-white rounded-xl font-bold"
                >
                  Create & Generate QR
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

