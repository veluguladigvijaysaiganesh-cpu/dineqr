import React, { useEffect, useState, useRef } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { dbClient, Restaurant, RestaurantTable } from 'shared';
import { Html5Qrcode } from 'html5-qrcode';
import {
  QrCode,
  ArrowLeft,
  Sparkles,
  Camera,
  Upload,
  AlertCircle,
  CheckCircle2,
  Table,
  RefreshCw
} from 'lucide-react';

export const ScanPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const preselectedRestaurantSlug = searchParams.get('restaurant') || 'royal-spice';

  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [selectedRestaurant, setSelectedRestaurant] = useState<Restaurant | null>(null);
  const [tables, setTables] = useState<RestaurantTable[]>([]);
  const [loading, setLoading] = useState(true);

  const [scanMode, setScanMode] = useState<'camera' | 'demo' | 'upload'>('demo');
  const [scanError, setScanError] = useState<string | null>(null);
  const [cameraActive, setCameraActive] = useState(false);
  const [customTokenInput, setCustomTokenInput] = useState('');

  const html5QrCodeRef = useRef<Html5Qrcode | null>(null);

  useEffect(() => {
    async function loadData() {
      try {
        const restList = await dbClient.getRestaurants();
        setRestaurants(restList);

        const currentRest = restList.find(r => r.slug === preselectedRestaurantSlug) || restList[0];
        if (currentRest) {
          setSelectedRestaurant(currentRest);
          const tableList = await dbClient.getTables(currentRest.id);
          setTables(tableList);
        }
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, [preselectedRestaurantSlug]);

  useEffect(() => {
    return () => {
      if (html5QrCodeRef.current && html5QrCodeRef.current.isScanning) {
        html5QrCodeRef.current.stop().catch(() => {});
      }
    };
  }, []);

  const handleQrSuccess = (decodedText: string) => {
    try {
      if (decodedText.includes('table=')) {
        const url = new URL(decodedText, window.location.origin);
        const tableToken = url.searchParams.get('table');
        if (tableToken) {
          const pathSegments = url.pathname.split('/');
          const slugFromPath = pathSegments[pathSegments.indexOf('menu') + 1] || selectedRestaurant?.slug || 'royal-spice';
          navigate(`/menu/${slugFromPath}?table=${tableToken}`);
          return;
        }
      }
    } catch {}

    if (selectedRestaurant) {
      navigate(`/menu/${selectedRestaurant.slug}?table=${decodedText.trim()}`);
    }
  };

  const startCameraScanner = async () => {
    setScanError(null);
    setScanMode('camera');

    try {
      const scannerId = 'camera-qr-reader';
      const qrScanner = new Html5Qrcode(scannerId);
      html5QrCodeRef.current = qrScanner;

      await qrScanner.start(
        { facingMode: 'environment' },
        { fps: 10, qrbox: { width: 220, height: 220 } },
        (decodedText) => {
          qrScanner.stop().catch(() => {});
          setCameraActive(false);
          handleQrSuccess(decodedText);
        },
        () => {}
      );
      setCameraActive(true);
    } catch (err: any) {
      console.warn('Camera scan error:', err);
      setCameraActive(false);
      setScanError('Camera access not granted or not available. Using test table selector.');
      setScanMode('demo');
    }
  };

  const stopCameraScanner = async () => {
    if (html5QrCodeRef.current && html5QrCodeRef.current.isScanning) {
      await html5QrCodeRef.current.stop().catch(() => {});
      setCameraActive(false);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const qrScanner = new Html5Qrcode('file-qr-reader');
      const result = await qrScanner.scanFile(file, true);
      handleQrSuccess(result);
    } catch (err) {
      setScanError('Could not detect a valid QR code in the uploaded image.');
    }
  };

  const handleSelectTable = (table: RestaurantTable) => {
    if (!selectedRestaurant) return;
    navigate(`/menu/${selectedRestaurant.slug}?table=${table.qr_code_token}`);
  };

  const handleCustomTokenSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customTokenInput.trim() || !selectedRestaurant) return;

    setScanError(null);
    try {
      const verifiedTable = await dbClient.getTableByToken(customTokenInput.trim());
      if (verifiedTable && verifiedTable.restaurant_id === selectedRestaurant.id) {
        navigate(`/menu/${selectedRestaurant.slug}?table=${verifiedTable.qr_code_token}`);
      } else {
        setScanError('QR code token not recognized for this restaurant.');
      }
    } catch {
      setScanError('Failed to verify QR token.');
    }
  };

  return (
    <div className="min-h-screen bg-stone-900 text-white flex flex-col justify-between p-4 sm:p-6">
      {/* Top Bar */}
      <div className="flex items-center justify-between max-w-md mx-auto w-full">
        <Link
          to="/"
          className="w-10 h-10 rounded-full bg-stone-800 flex items-center justify-center text-stone-300 hover:text-white"
        >
          <ArrowLeft className="w-5 h-5" />
        </Link>
        <span className="text-sm font-bold uppercase tracking-wider text-stone-400">
          Table QR Scanner
        </span>
        <div className="w-10" />
      </div>

      {/* Main Container */}
      <div className="max-w-md mx-auto w-full my-auto space-y-5">
        {/* Mode Selector Tabs */}
        <div className="bg-stone-800/90 p-1.5 rounded-2xl flex text-xs font-bold border border-stone-700">
          <button
            onClick={() => {
              stopCameraScanner();
              setScanMode('demo');
            }}
            className={`flex-1 py-2 rounded-xl flex items-center justify-center gap-1.5 transition ${
              scanMode === 'demo' ? 'bg-orange-600 text-white shadow' : 'text-stone-400 hover:text-white'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Test Tables</span>
          </button>

          <button
            onClick={startCameraScanner}
            className={`flex-1 py-2 rounded-xl flex items-center justify-center gap-1.5 transition ${
              scanMode === 'camera' ? 'bg-orange-600 text-white shadow' : 'text-stone-400 hover:text-white'
            }`}
          >
            <Camera className="w-3.5 h-3.5" />
            <span>Use Camera</span>
          </button>

          <button
            onClick={() => {
              stopCameraScanner();
              setScanMode('upload');
            }}
            className={`flex-1 py-2 rounded-xl flex items-center justify-center gap-1.5 transition ${
              scanMode === 'upload' ? 'bg-orange-600 text-white shadow' : 'text-stone-400 hover:text-white'
            }`}
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Upload QR</span>
          </button>
        </div>

        {scanError && (
          <div className="bg-red-950/80 border border-red-700 text-red-300 text-xs px-3.5 py-2.5 rounded-xl flex items-center gap-2">
            <AlertCircle className="w-4 h-4 flex-shrink-0 text-red-400" />
            <span>{scanError}</span>
          </div>
        )}

        {/* Live Camera Scanner View */}
        {scanMode === 'camera' && (
          <div className="bg-stone-800/90 border border-stone-700 rounded-3xl p-5 text-center space-y-3">
            <div id="camera-qr-reader" className="w-full rounded-2xl overflow-hidden bg-black aspect-square max-w-[280px] mx-auto" />
            <p className="text-xs text-stone-300">
              Align table QR code inside the viewfinder.
            </p>
          </div>
        )}

        {/* Upload QR Image View */}
        {scanMode === 'upload' && (
          <div className="bg-stone-800/90 border border-stone-700 rounded-3xl p-6 text-center space-y-4">
            <div id="file-qr-reader" className="hidden" />
            <div className="w-16 h-16 rounded-2xl bg-stone-700/80 text-orange-400 flex items-center justify-center mx-auto">
              <Upload className="w-8 h-8" />
            </div>
            <div>
              <h3 className="font-bold text-sm text-white">Upload QR Code Photo</h3>
              <p className="text-xs text-stone-400 mt-1">
                Select a photo or screenshot of a table QR code.
              </p>
            </div>
            <label className="inline-block py-2.5 px-5 bg-orange-600 hover:bg-orange-700 text-white rounded-xl text-xs font-bold cursor-pointer shadow">
              <span>Choose Image File</span>
              <input
                type="file"
                accept="image/*"
                onChange={handleFileUpload}
                className="hidden"
              />
            </label>
          </div>
        )}

        {/* Test Tables Grid Simulator (Demo Mode) */}
        {scanMode === 'demo' && (
          <div className="bg-stone-800/90 border border-stone-700 rounded-3xl p-5 text-left shadow-xl space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-xs font-bold text-orange-400">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Simulate Table Scan (Demo Mode)</span>
              </div>
              {selectedRestaurant && (
                <span className="text-[11px] text-stone-400 truncate max-w-[150px]">
                  {selectedRestaurant.name}
                </span>
              )}
            </div>

            <p className="text-xs text-stone-400">
              Select any table below to test the ordering workflow as if you scanned its table QR code:
            </p>

            <div className="grid grid-cols-2 gap-2 pt-1">
              {loading ? (
                <div className="col-span-2 text-center py-4 text-stone-500 text-xs">
                  Loading tables...
                </div>
              ) : (
                tables.map(tbl => (
                  <button
                    key={tbl.id}
                    onClick={() => handleSelectTable(tbl)}
                    className="p-3 rounded-xl bg-stone-700/80 hover:bg-orange-600/90 text-left transition group border border-stone-600/60 flex flex-col justify-between"
                  >
                    <div className="flex items-center justify-between w-full">
                      <span className="font-extrabold text-sm text-white group-hover:text-white">
                        {tbl.table_number}
                      </span>
                      <span className={`w-2 h-2 rounded-full ${
                        tbl.status === 'available' ? 'bg-emerald-400' : 'bg-amber-400'
                      }`} />
                    </div>
                    <div className="text-[11px] text-stone-400 group-hover:text-orange-100 mt-1">
                      Cap: {tbl.capacity} • {tbl.section_name || 'Dining'}
                    </div>
                  </button>
                ))
              )}
            </div>

            {/* Manual Token input option */}
            <form onSubmit={handleCustomTokenSubmit} className="pt-2 flex gap-2">
              <input
                type="text"
                value={customTokenInput}
                onChange={(e) => setCustomTokenInput(e.target.value)}
                placeholder="Or enter QR token (e.g. tb-rs-001)"
                className="flex-1 bg-stone-900 border border-stone-700 rounded-xl px-3 py-2 text-xs text-white placeholder-stone-500 focus:outline-none focus:border-orange-500"
              />
              <button
                type="submit"
                className="px-3.5 py-2 bg-orange-600 text-white rounded-xl text-xs font-bold hover:bg-orange-700"
              >
                Verify
              </button>
            </form>
          </div>
        )}
      </div>

      {/* Bottom hint */}
      <div className="max-w-md mx-auto w-full text-center text-xs text-stone-500 py-2">
        Scanning automatically connects to the server and loads table details.
      </div>
    </div>
  );
};
