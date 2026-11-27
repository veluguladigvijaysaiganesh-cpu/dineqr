import React from 'react';
import { RestaurantTable } from 'shared';
import { QrCode, AlertTriangle, CheckCircle } from 'lucide-react';
import { Link } from 'react-router-dom';

interface TableBannerProps {
  table: RestaurantTable | null;
  restaurantSlug: string;
}

export const TableBanner: React.FC<TableBannerProps> = ({ table, restaurantSlug }) => {
  if (table) {
    return (
      <div className="bg-emerald-50 border-b border-emerald-100 px-4 py-2 flex items-center justify-between text-xs text-emerald-900">
        <div className="flex items-center gap-2">
          <CheckCircle className="w-4 h-4 text-emerald-600 flex-shrink-0" />
          <span>
            Ordering for <strong className="font-bold text-emerald-800">{table.table_number}</strong> ({table.section_name || 'Dining Area'})
          </span>
        </div>
        <Link
          to={`/scan?restaurant=${restaurantSlug}`}
          className="text-emerald-700 hover:text-emerald-900 font-semibold underline text-[11px]"
        >
          Change Table
        </Link>
      </div>
    );
  }

  return (
    <div className="bg-amber-50 border-b border-amber-200 px-4 py-2.5 flex items-center justify-between text-xs text-amber-900">
      <div className="flex items-center gap-2">
        <AlertTriangle className="w-4 h-4 text-amber-600 flex-shrink-0" />
        <span>
          No table identified. Scan your table QR to place orders.
        </span>
      </div>
      <Link
        to={`/scan?restaurant=${restaurantSlug}`}
        className="inline-flex items-center gap-1 bg-amber-600 text-white px-2.5 py-1 rounded-lg font-bold text-[11px] hover:bg-amber-700 shadow-sm"
      >
        <QrCode className="w-3 h-3" />
        <span>Scan QR</span>
      </Link>
    </div>
  );
};

