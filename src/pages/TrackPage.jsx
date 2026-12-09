import { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { supabase } from '../supabaseClient';
import { Search, Clock, Wrench, CheckCircle2, XCircle, FileText } from 'lucide-react';

export default function TrackPage() {
  const [searchParams] = useSearchParams();
  const [keyword, setKeyword] = useState(searchParams.get('code') || '');
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);

  const fetchRecentTickets = useCallback(async () => {
    const { data } = await supabase
      .from('tickets')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(10);
    if (data) setTickets(data);
  }, []);

  const handleSearch = useCallback(async (e, overrideKeyword) => {
    if (e) e.preventDefault();
    const queryText = (overrideKeyword ?? keyword).trim().toUpperCase();
    if (!queryText) {
      fetchRecentTickets();
      setSearched(false);
      return;
    }

    setLoading(true);
    setSearched(true);

    const { data, error } = await supabase
      .from('tickets')
      .select('*')
      .or(`ticket_code.ilike.%${queryText}%,asset_code.ilike.%${queryText}%`)
      .order('created_at', { ascending: false });

    if (!error && data) {
      setTickets(data);
    }
    setLoading(false);
  }, [keyword, fetchRecentTickets]);

  useEffect(() => {
    let active = true;
    const init = async () => {
      const codeParam = searchParams.get('code');
      if (codeParam) {
        await handleSearch(null, codeParam);
      } else if (active) {
        await fetchRecentTickets();
      }
    };
    init();
    return () => { active = false; };
  }, [searchParams, handleSearch, fetchRecentTickets]);

  const getStatusBadge = (status) => {
    switch (status) {
      case 'pending':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800">
            <Clock className="h-3.5 w-3.5" /> รอดำเนินการ
          </span>
        );
      case 'in_progress':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
            <Wrench className="h-3.5 w-3.5" /> กำลังซ่อม
          </span>
        );
      case 'completed':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">
            <CheckCircle2 className="h-3.5 w-3.5" /> ซ่อมเสร็จสิ้น
          </span>
        );
      case 'cancelled':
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
        <h1 className="text-xl font-bold text-gray-800 mb-2">ติดตามสถานะงานซ่อม</h1>
        <p className="text-sm text-gray-500 mb-4">ค้นหาด้วยรหัสใบแจ้งซ่อม (เช่น TK-261209-1234) หรือ รหัสครุภัณฑ์ (เช่น PC-LAB1-01)</p>

        <form onSubmit={handleSearch} className="flex gap-2">
          <div className="relative flex-1">
            <Search className="h-5 w-5 text-gray-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              placeholder="กรอกรหัสใบแจ้งซ่อม หรือ รหัสครุภัณฑ์..."
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none uppercase"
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
      </div>

      {/* รายการผลลัพธ์ */}
      <div className="space-y-4">
        <h2 className="text-sm font-semibold text-gray-600">
          {searched ? `ผลการค้นหา (${tickets.length} รายการ)` : 'รายการแจ้งซ่อมล่าสุดในระบบ'}
        </h2>

        {tickets.length === 0 ? (
          <div className="bg-white rounded-xl p-8 text-center text-gray-500 border border-gray-100">
            ไม่พบข้อมูลรายการแจ้งซ่อมที่ค้นหา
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