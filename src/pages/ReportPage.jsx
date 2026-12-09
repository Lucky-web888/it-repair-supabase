import { useState, useEffect } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { supabase } from '../supabaseClient';
import { Wrench, CheckCircle2, Search, AlertCircle, Monitor } from 'lucide-react';

export default function ReportPage() {
  const [searchParams] = useSearchParams();
  const [assetCode, setAssetCode] = useState(searchParams.get('asset') || '');
  const [equipmentInfo, setEquipmentInfo] = useState(null);
  const [category, setCategory] = useState('ฮาร์ดแวร์ / เปิดไม่ติด');
  const [description, setDescription] = useState('');
  const [reporterName, setReporterName] = useState('');
  const [contact, setContact] = useState('');
  
  const [loading, setLoading] = useState(false);
  const [submittedTicket, setSubmittedTicket] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchEquipment = async () => {
      if (!assetCode.trim()) {
        setEquipmentInfo(null);
        return;
      }
      const { data } = await supabase
        .from('equipments')
        .select('*')
        .eq('asset_code', assetCode.trim().toUpperCase())
        .maybeSingle();

      setEquipmentInfo(data || null);
    };

    const timer = setTimeout(fetchEquipment, 400);
    return () => clearTimeout(timer);
  }, [assetCode]);

  const generateTicketCode = () => {
    const dateStr = new Date().toISOString().slice(2, 10).replace(/-/g, '');
    const randomNum = Math.floor(1000 + Math.random() * 9000);
    return `TK-${dateStr}-${randomNum}`;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    const newTicketCode = generateTicketCode();
    const formattedAsset = assetCode.trim().toUpperCase();

    try {
      const { error: ticketError } = await supabase.from('tickets').insert([
        {
          ticket_code: newTicketCode,
          asset_code: formattedAsset,
          category,
          description,
          reporter_name: reporterName,
          contact,
          status: 'pending',
          tech_note: ''
        }
      ]);

      if (ticketError) throw ticketError;

      if (equipmentInfo) {
        await supabase
          .from('equipments')
          .update({ status: 'broken' })
          .eq('asset_code', formattedAsset);
      }

      setSubmittedTicket(newTicketCode);
    } catch (err) {
      setError('เกิดข้อผิดพลาดในการส่งข้อมูล: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setSubmittedTicket(null);
    setAssetCode('');
    setEquipmentInfo(null);
    setDescription('');
    setReporterName('');
    setContact('');
  };

  if (submittedTicket) {
    return (
      <div className="max-w-lg mx-auto bg-white rounded-xl shadow-md p-8 text-center border border-green-100">
        <CheckCircle2 className="h-16 w-16 text-green-500 mx-auto mb-4" />
        <h2 className="text-2xl font-bold text-gray-800 mb-2">ส่งเรื่องแจ้งซ่อมสำเร็จ!</h2>
        <p className="text-gray-600 mb-4">กรุณาบันทึกรหัสใบแจ้งซ่อมด้านล่างเพื่อใช้ติดตามสถานะ</p>
        
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
          <span className="text-xs text-blue-600 font-semibold block">รหัสใบแจ้งซ่อมของคุณ</span>
          <span className="text-2xl font-mono font-bold text-blue-800 tracking-wider">{submittedTicket}</span>
        </div>

        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <Link
            to={`/track?code=${submittedTicket}`}
            className="bg-blue-600 hover:bg-blue-700 text-white px-5 py-2.5 rounded-lg font-medium flex items-center justify-center gap-2"
          >
            <Search className="h-4 w-4" /> ติดตามสถานะงานนี้
          </Link>
          <button
            onClick={resetForm}
            className="bg-gray-100 hover:bg-gray-200 text-gray-700 px-5 py-2.5 rounded-lg font-medium"
          >
            แจ้งซ่อมรายการอื่น
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto bg-white rounded-xl shadow-md p-6 sm:p-8 border border-gray-100">
      <div className="flex items-center gap-3 mb-6 pb-4 border-b">
        <div className="bg-blue-100 p-2.5 rounded-lg text-blue-600">
          <Wrench className="h-6 w-6" />
        </div>
        <div>
          <h1 className="text-xl font-bold text-gray-800">แจ้งซ่อมคอมพิวเตอร์และครุภัณฑ์ IT</h1>
          <p className="text-sm text-gray-500">กรอกข้อมูลอาการเสียเพื่อส่งเรื่องให้เจ้าหน้าที่ฝ่ายโสตฯ / ศูนย์คอมพิวเตอร์</p>
        </div>
      </div>

      {error && (
        <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-600 rounded-lg text-sm flex items-center gap-2">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            รหัสครุภัณฑ์ <span className="text-red-500">*</span>
          </label>
          <input
            type="text"
            required
            value={assetCode}
            onChange={(e) => setAssetCode(e.target.value)}
            placeholder="เช่น PC-LAB1-01 (หรือสแกน QR Code ข้างเครื่อง)"
            className="w-full px-3.5 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none uppercase"
          />
          {equipmentInfo && (
            <div className="mt-2 p-3 bg-blue-50 border border-blue-200 rounded-lg text-sm text-blue-800 flex items-start gap-2.5">
              <Monitor className="h-5 w-5 text-blue-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold">พบข้อมูลครุภัณฑ์: ห้อง {equipmentInfo.room}</p>
                <p className="text-xs text-blue-700 mt-0.5">สเปก/รายละเอียด: {equipmentInfo.spec || '-'}</p>
              </div>
            </div>
          )}
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">ประเภทปัญหา</label>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="w-full px-3.5 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none bg-white"
          >
            <option value="ฮาร์ดแวร์ / เปิดไม่ติด">ฮาร์ดแวร์ / เปิดไม่ติด / จอฟ้า</option>
            <option value="ซอฟต์แวร์ / ลงโปรแกรม">ซอฟต์แวร์ / ลงโปรแกรม / ไวรัส</option>
            <option value="อินเทอร์เน็ต / ระบบเครือข่าย">อินเทอร์เน็ต / Wi-Fi / สาย LAN</option>
            <option value="อุปกรณ์ต่อพ่วง (เมาส์/คีย์บอร์ด/ปริ้นเตอร์)">อุปกรณ์ต่อพ่วง (เมาส์ / คีย์บอร์ด / ปริ้นเตอร์)</option>
            <option value="โปรเจคเตอร์ / ระบบเสียงห้องเรียน">โปรเจคเตอร์ / ระบบเสียงห้องเรียน</option>
            <option value="อื่นๆ">อื่นๆ</option>
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            รายละเอียดอาการเสียและสถานที่/ห้อง <span className="text-red-500">*</span>
          </label>
          <textarea
            rows="3"
            required
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="ระบุอาการเสียอย่างละเอียด เช่น เครื่องเปิดติดแต่ภาพไม่ขึ้นจอ ห้องปฏิบัติการคอมพิวเตอร์ 2..."
            className="w-full px-3.5 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              ชื่อ-นามสกุล ผู้แจ้ง <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              required
              value={reporterName}
              onChange={(e) => setReporterName(e.target.value)}
              placeholder="เช่น นายสมชาย ใจดี (ปวส.2)"
              className="w-full px-3.5 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              เบอร์โทร / Line ID ติดต่อกลับ <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              required
              value={contact}
              onChange={(e) => setContact(e.target.value)}
              placeholder="เช่น 08x-xxx-xxxx"
              className="w-full px-3.5 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2.5 rounded-lg transition disabled:opacity-50 mt-2"
        >
          {loading ? 'กำลังส่งข้อมูล...' : 'ส่งเรื่องแจ้งซ่อม'}
        </button>
      </form>
    </div>
  );
}