import { useState, useEffect } from 'react';
import { supabase } from '../supabaseClient';
import { Printer, QrCode } from 'lucide-react';

export default function PrintQRPage() {
  const [equipments, setEquipments] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchEquipments = async () => {
      const { data } = await supabase
        .from('equipments')
        .select('*')
        .order('asset_code', { ascending: true });
      if (data) setEquipments(data);
      setLoading(false);
    };
    fetchEquipments();
  }, []);

  const baseUrl = window.location.origin;

  return (
    <div>
      <div className="bg-white rounded-xl shadow-sm p-5 mb-6 border border-gray-100 flex flex-wrap items-center justify-between gap-4 print:hidden">
        <div className="flex items-center gap-2.5">
          <QrCode className="h-6 w-6 text-blue-600" />
          <div>
            <h1 className="text-lg font-bold text-gray-800">พิมพ์ป้าย QR Code ครุภัณฑ์</h1>
            <p className="text-xs text-gray-500">สแกนเพื่อเปิดหน้าแจ้งซ่อมพร้อมกรอกรหัสครุภัณฑ์อัตโนมัติ</p>
          </div>
        </div>

        <button
          onClick={() => window.print()}
          className="bg-blue-600 hover:bg-blue-700 text-white font-semibold px-5 py-2.5 rounded-lg flex items-center gap-2 shadow-sm transition"
        >
          <Printer className="h-5 w-5" /> สั่งพิมพ์ป้ายทั้งหมด (Print / PDF)
        </button>
      </div>

      {loading ? (
        <div className="text-center py-10 text-gray-500">กำลังโหลดรายการครุภัณฑ์...</div>
      ) : equipments.length === 0 ? (
        <div className="bg-white rounded-xl p-8 text-center text-gray-500 border border-gray-100">
          ยังไม่มีข้อมูลครุภัณฑ์ กรุณาเพิ่มข้อมูลครุภัณฑ์ในหน้าจัดการระบบก่อน
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4 print:grid-cols-3 print:gap-3">
          {equipments.map((eq) => {
            const reportUrl = `${baseUrl}/?asset=${encodeURIComponent(eq.asset_code)}`;
            const qrImageUrl = `https://api.qrserver.com/v1/create-qr-code/?size=180x180&data=${encodeURIComponent(reportUrl)}`;

            return (
              <div
                key={eq.id}
                className="bg-white border-2 border-gray-800 rounded-xl p-4 flex flex-col items-center text-center break-inside-avoid"
              >
                <span className="text-[11px] font-bold uppercase tracking-wider text-blue-700 mb-1">
                  แจ้งซ่อมครุภัณฑ์ IT
                </span>
                <img
                  src={qrImageUrl}
                  alt={`QR ${eq.asset_code}`}
                  className="w-32 h-32 my-1"
                />
                <p className="font-mono font-bold text-base text-gray-900 mt-1">{eq.asset_code}</p>
                <p className="text-xs text-gray-600 font-medium">{eq.room}</p>
                <p className="text-[10px] text-gray-400 mt-1">สแกน QR Code เพื่อแจ้งปัญหา</p>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}