import { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { supabase } from '../supabaseClient';
import { Search, Clock, Wrench, CheckCircle2, XCircle, FileText, Trash2 } from 'lucide-react';

const STORAGE_KEY = 'it_repair_my_ticket_codes';

function loadSavedCodes() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveTicketCodes(codes) {
  try {
    const unique = [...new Set(codes.map((c) => c.trim().toUpperCase()).filter(Boolean))].slice(0, 20);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(unique));
  } catch {
    // ignore storage quota errors
  }
}

export default function TrackPage() {
  const [searchParams] = useSearchParams();
  const [keyword, setKeyword] = useState(searchParams.get('code') || '');
  const [tickets, setTickets] = useState([]);
  const [savedCodes, setSavedCodes] = useState(() => loadSavedCodes());
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const [notice, setNotice] = useState('');

  const fetchMyTicketsByCodes = useCallback(async (codes) => {
    const cleanCodes = [...new Set(codes.map((c) => c.trim().toUpperCase()).filter(Boolean))];
    if (cleanCodes.length === 0) {
      setTickets([]);
      return;
    }

    setLoading(true);
    const { data, error } = await supabase
      .from('tickets')
      .select('*')
      .in('ticket_code', cleanCodes)
      .order('created_at', { ascending: false });

    if (!error && data) {
      setTickets(data);
    }
    setLoading(false);
  }, []);

  const handleSearch = useCallback(async (e, overrideKeyword) => {
    if (e) e.preventDefault();
    const rawInput = (overrideKeyword ?? keyword).trim();
    setNotice('');

    if (!rawInput) {
      setSearched(false);
      await fetchMyTicketsByCodes(savedCodes);
      return;
    }

    setLoading(true);
    setSearched(true);

    const upperCode = rawInput.toUpperCase();
    const isTicketCode = /^TK-\d{6}-\d{4}$/.test(upperCode);

    let query = supabase.from('tickets').select('*');

    if (isTicketCode) {
      query = query.eq('ticket_code', upperCode);
    } else {
      // ค้นหาด้วยเบอร์โทร / Line ID ของผู้แจ้งแบบตรงตัว
      query = query.or(`contact_info.eq.${rawInput},contact.eq.${rawInput}`);
    }

    const { data, error } = await query.order('created_at', { ascending: false });

    if (!error && data) {
      setTickets(data);
      if (data.length > 0) {
        const foundCodes = data.map((row) => row.ticket_code).filter(Boolean);
        const nextCodes = [...new Set([...foundCodes, ...savedCodes])];
        saveTicketCodes(nextCodes);
        setSavedCodes(nextCodes);
      }
    }
    setLoading(false);
  }, [keyword, fetchMyTicketsByCodes, savedCodes]);

  useEffect(() => {
    const codeParam = searchParams.get('code');
    if (codeParam) {
      setKeyword(codeParam);
      handleSearch(null, codeParam);
    } else {
      fetchMyTicketsByCodes(savedCodes);
    }
  }, [searchParams, handleSearch, fetchMyTicketsByCodes, savedCodes]);

  const handleClearMyHistory = () => {
    localStorage.removeItem(STORAGE_KEY);
    setSavedCodes([]);
    setTickets([]);
    setSearched(false);
    setNotice('ล้างรายการติดตามของเครื่องนี้แล้ว สามารถกรอกรหัสใบแจ้งซ่อมหรือเบอร์โทรเพื่อค้นหาใหม่ได้ครับ');
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'pending':
      case 'รอดำเนินการ':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800">
            <Clock className="h-3.5 w-3.5" /> รอดำเนินการ
          </span>
        );
      case 'in_progress':
      case 'กำลังซ่อม':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
            <Wrench className="h-3.5 w-3.5" /> กำลังซ่อม
          </span>
        );
      case 'completed':
      case 'ซ่อมเสร็จสิ้น':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">
            <CheckCircle2 className="h-3.5 w-3.5" /> ซ่อมเสร็จสิ้น
          </span>
        );
      case 'cancelled':
      case 'ยกเลิก / ซ่อมไม่ได้':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-red-100 text-red-800">
            <XCircle className="h-3.5 w-3.5" /> ยกเลิก / ซ่อมไม่ได้
          </span>
        );
      default:
        return status;
    }
  };

  return (
    <div className="max-w-4xl mx-auto">
      <div className="bg-white rounded-xl shadow-md p-6 mb-6 border border-gray-100">
        <h1 className="text-xl font-bold text-gray-800 mb-2">ติดตามสถานะงานซ่อมของฉัน</h1>
        <p className="text-sm text-gray-500 mb-4">
          กรอกรหัสใบแจ้งซ่อมของตัวเอง (เช่น TK-261217-4580) หรือเบอร์โทร / Line ID ที่ใช้แจ้งเพื่อดูเฉพาะรายการของคุณ
        </p>

        <form onSubmit={handleSearch} className="flex gap-2">
          <div className="relative flex-1">
            <Search className="h-5 w-5 text-gray-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              placeholder="กรอกรหัสใบแจ้งซ่อม (TK-...) หรือ เบอร์โทร / Line ID..."
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2 rounded-lg font-medium transition"
          >
            {loading ? 'กำลังค้นหา...' : 'ค้นหา'}
          </button>
        </form>

        {notice && (
          <p className="mt-3 text-xs text-blue-700 bg-blue-50 border border-blue-100 rounded-lg px-3 py-2">
            {notice}
          </p>
        )}
      </div>

      {/* รายการผลลัพธ์ */}
      <div className="space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-gray-600">
            {searched
              ? `ผลการค้นหาของคุณ (${tickets.length} รายการ)`
              : `รายการแจ้งซ่อมของฉัน (${tickets.length} รายการ)`}
          </h2>

          {tickets.length > 0 && !searched && (
            <button
              type="button"
              onClick={handleClearMyHistory}
              className="inline-flex items-center gap-1 text-xs text-gray-500 hover:text-red-600 transition"
            >
              <Trash2 className="h-3.5 w-3.5" /> ล้างประวัติเครื่องนี้
            </button>
          )}
        </div>

        {tickets.length === 0 ? (
          <div className="bg-white rounded-xl p-8 text-center text-gray-500 border border-gray-100">
            {searched
              ? 'ไม่พบรายการแจ้งซ่อมที่ตรงกับรหัสใบแจ้งซ่อมหรือเบอร์โทร/Line ID ที่ระบุ'
              : 'ยังไม่มีรายการที่บันทึกไว้ในเครื่องนี้ กรุณากรอกรหัสใบแจ้งซ่อม (TK-...) หรือเบอร์โทร/Line ID ของคุณเพื่อตรวจสอบสถานะครับ'}
          </div>
        ) : (
          tickets.map((item) => (
            <div key={item.id} className="bg-white rounded-xl shadow-sm p-5 border border-gray-100 hover:border-blue-200 transition">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-gray-100">
                <div className="flex items-center gap-3">
                  <span className="font-mono font-bold text-blue-600 bg-blue-50 px-2.5 py-1 rounded text-sm">
                    {item.ticket_code}
                  </span>
                  <span className="font-semibold text-gray-800">ครุภัณฑ์: {item.asset_code}</span>
                </div>
                {getStatusBadge(item.status)}
              </div>

              <div className="mt-3 grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
                <div>
                  <p className="text-gray-500">ประเภทปัญหา: <span className="text-gray-800 font-medium">{item.category}</span></p>
                  <p className="text-gray-500 mt-1">อาการเสีย: <span className="text-gray-800">{item.description}</span></p>
                </div>
                <div>
                  <p className="text-gray-500">ผู้แจ้ง: <span className="text-gray-800">{item.reporter_name}</span></p>
                  <p className="text-gray-500 mt-1">
                    วันที่แจ้ง: <span className="text-gray-800">{new Date(item.created_at).toLocaleString('th-TH')}</span>
                  </p>
                </div>
              </div>

              {item.image_url && (
                <div className="mt-3">
                  <img
                    src={item.image_url}
                    alt={`รูปภาพอาการเสีย ${item.ticket_code}`}
                    className="max-h-56 rounded-lg border border-gray-200 object-contain bg-slate-50"
                  />
                </div>
              )}

              {item.tech_note && (
                <div className="mt-3 p-3 bg-gray-50 rounded-lg border border-gray-200 text-sm flex items-start gap-2">
                  <FileText className="h-4 w-4 text-blue-600 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-semibold text-gray-700">บันทึกจากช่างซ่อม: </span>
                    <span className="text-gray-600">{item.tech_note}</span>
                  </div>
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}