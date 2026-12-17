import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../supabaseClient';
import {
  Wrench,
  CheckCircle2,
  Clock,
  XCircle,
  Save,
  Filter,
  ZoomIn,
  X,
  History,
  RotateCcw,
} from 'lucide-react';

export default function TechDashboard() {
  const [tickets, setTickets] = useState([]);
  const [activeView, setActiveView] = useState('active'); // 'active' | 'history'
  const [filterStatus, setFilterStatus] = useState('all');
  const [loading, setLoading] = useState(true);
  const [notes, setNotes] = useState({});
  const [savingId, setSavingId] = useState(null);
  const [previewImage, setPreviewImage] = useState(null);

  const fetchTickets = useCallback(async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('tickets')
      .select('*')
      .order('created_at', { ascending: false });

    if (!error && data) {
      setTickets(data);
      const initialNotes = {};
      data.forEach((t) => {
        initialNotes[t.id] = t.tech_note || '';
      });
      setNotes(initialNotes);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    let active = true;
    const load = async () => {
      if (active) await fetchTickets();
    };
    load();
    return () => {
      active = false;
    };
  }, [fetchTickets]);

  useEffect(() => {
    if (!previewImage) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') setPreviewImage(null);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [previewImage]);

  const handleUpdateTicket = async (ticket, newStatus) => {
    setSavingId(ticket.id);
    const updatedNote = notes[ticket.id] ?? '';

    try {
      const { error } = await supabase
        .from('tickets')
        .update({
          status: newStatus,
          tech_note: updatedNote,
        })
        .eq('id', ticket.id);

      if (error) throw error;

      // หากซ่อมเสร็จสิ้น ให้ปรับสถานะครุภัณฑ์กลับเป็นพร้อมใช้งาน (normal)
      if (newStatus === 'completed' && ticket.asset_code) {
        await supabase
          .from('equipments')
          .update({ status: 'normal' })
          .eq('asset_code', ticket.asset_code);
      }

      // หากกู้คืนงานกลับมากำลังซ่อม ให้ปรับสถานะครุภัณฑ์เป็น broken
      if (newStatus === 'in_progress' && ticket.asset_code) {
        await supabase
          .from('equipments')
          .update({ status: 'broken' })
          .eq('asset_code', ticket.asset_code);
      }

      await fetchTickets();
    } catch (err) {
      alert('อัปเดตสถานะไม่สำเร็จ: ' + err.message);
    } finally {
      setSavingId(null);
    }
  };

  // แยกกลุ่มงานที่ยังไม่เสร็จ กับ ประวัติแจ้งซ่อม (เสร็จสิ้น / ยกเลิก)
  const activeTickets = tickets.filter(
    (t) => t.status === 'pending' || t.status === 'in_progress'
  );
  const historyTickets = tickets.filter(
    (t) => t.status === 'completed' || t.status === 'cancelled'
  );

  const stats = {
    pending: tickets.filter((t) => t.status === 'pending').length,
    in_progress: tickets.filter((t) => t.status === 'in_progress').length,
    completed: tickets.filter((t) => t.status === 'completed').length,
    cancelled: tickets.filter((t) => t.status === 'cancelled').length,
  };

  const baseList = activeView === 'active' ? activeTickets : historyTickets;
  const filteredTickets =
    filterStatus === 'all'
      ? baseList
      : baseList.filter((t) => t.status === filterStatus);

  const handleSwitchView = (view) => {
    setActiveView(view);
    setFilterStatus('all');
  };

  return (
    <div className="space-y-6">
      {/* สรุปจำนวนงาน */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-4 flex items-center justify-between">
          <div>
            <p className="text-sm text-yellow-700 font-medium">รอดำเนินการ</p>
            <p className="text-2xl font-bold text-yellow-900">{stats.pending} งาน</p>
          </div>
          <Clock className="h-8 w-8 text-yellow-500" />
        </div>
        <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 flex items-center justify-between">
          <div>
            <p className="text-sm text-blue-700 font-medium">กำลังซ่อมบำรุง</p>
            <p className="text-2xl font-bold text-blue-900">{stats.in_progress} งาน</p>
          </div>
          <Wrench className="h-8 w-8 text-blue-500" />
        </div>
        <div className="bg-green-50 border border-green-200 rounded-xl p-4 flex items-center justify-between">
          <div>
            <p className="text-sm text-green-700 font-medium">ซ่อมเสร็จสิ้น (ในประวัติ)</p>
            <p className="text-2xl font-bold text-green-900">{stats.completed} งาน</p>
          </div>
          <CheckCircle2 className="h-8 w-8 text-green-500" />
        </div>
      </div>

      {/* แท็บสลับ งานที่ต้องทำ / ประวัติแจ้งซ่อม + ตัวกรอง */}
      <div className="bg-white rounded-xl shadow-sm p-4 border border-gray-100 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 bg-gray-100 p-1 rounded-lg">
          <button
            type="button"
            onClick={() => handleSwitchView('active')}
            className={`px-3.5 py-1.5 rounded-md text-sm font-medium flex items-center gap-1.5 transition cursor-pointer ${activeView === 'active'
                ? 'bg-white text-blue-600 shadow-sm'
                : 'text-gray-600 hover:text-gray-900'
              }`}
          >
            <Wrench className="h-4 w-4" />
            งานซ่อมที่ต้องทำ ({activeTickets.length})
          </button>
          <button
            type="button"
            onClick={() => handleSwitchView('history')}
            className={`px-3.5 py-1.5 rounded-md text-sm font-medium flex items-center gap-1.5 transition cursor-pointer ${activeView === 'history'
                ? 'bg-white text-green-700 shadow-sm'
                : 'text-gray-600 hover:text-gray-900'
              }`}
          >
            <History className="h-4 w-4" />
            ประวัติแจ้งซ่อม ({historyTickets.length})
          </button>
        </div>

        <div className="flex items-center gap-2">
          <Filter className="h-4 w-4 text-gray-400" />
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="border border-gray-300 rounded-lg px-3 py-1.5 text-sm outline-none focus:ring-2 focus:ring-blue-500"
          >
            {activeView === 'active' ? (
              <>
                <option value="all">ทั้งหมด ({activeTickets.length})</option>
                <option value="pending">รอดำเนินการ ({stats.pending})</option>
                <option value="in_progress">กำลังซ่อม ({stats.in_progress})</option>
              </>
            ) : (
              <>
                <option value="all">ทั้งหมด ({historyTickets.length})</option>
                <option value="completed">ซ่อมเสร็จสิ้น ({stats.completed})</option>
                <option value="cancelled">ยกเลิก ({stats.cancelled})</option>
              </>
            )}
          </select>
        </div>
      </div>

      {/* รายการงานซ่อม */}
      {loading ? (
        <div className="text-center py-10 text-gray-500">กำลังโหลดรายการงานซ่อม...</div>
      ) : filteredTickets.length === 0 ? (
        <div className="bg-white rounded-xl p-8 text-center text-gray-500 border border-gray-100">
          {activeView === 'active'
            ? 'ไม่มีงานซ่อมค้างอยู่ เยี่ยมมาก!'
            : 'ยังไม่มีรายการในประวัติแจ้งซ่อม'}
        </div>
      ) : (
        <div className="space-y-4">
          {filteredTickets.map((ticket) => {
            const contactValue = ticket.contact || ticket.contact_info || '-';
            return (
              <div
                key={ticket.id}
                className="bg-white rounded-xl shadow-sm p-5 border border-gray-100"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-gray-100">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="font-mono font-bold text-blue-600 bg-blue-50 px-2.5 py-1 rounded text-sm">
                      {ticket.ticket_code}
                    </span>
                    <span className="font-bold text-gray-800">
                      รหัสครุภัณฑ์: {ticket.asset_code}
                    </span>
                    <span className="text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded">
                      {ticket.category}
                    </span>
                    {ticket.status === 'completed' && (
                      <span className="text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded font-medium">
                        ซ่อมเสร็จสิ้น
                      </span>
                    )}
                    {ticket.status === 'cancelled' && (
                      <span className="text-xs bg-red-100 text-red-700 px-2 py-0.5 rounded font-medium">
                        ยกเลิก
                      </span>
                    )}
                  </div>
                  <span className="text-xs text-gray-400">
                    แจ้งเมื่อ: {new Date(ticket.created_at).toLocaleString('th-TH')}
                  </span>
                </div>

                <div className="mt-3 grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                  <div>
                    <p className="font-medium text-gray-700">อาการเสีย / สถานที่:</p>
                    <p className="text-gray-600 mt-0.5 bg-gray-50 p-2.5 rounded-lg">
                      {ticket.description}
                    </p>
                    <p className="text-xs text-gray-500 mt-2">
                      ผู้แจ้ง:{' '}
                      <span className="font-medium text-gray-700">
                        {ticket.reporter_name}
                      </span>{' '}
                      | ติดต่อ:{' '}
                      <span className="font-medium text-gray-700">
                        {contactValue}
                      </span>
                    </p>

                    {ticket.image_url && (
                      <div className="mt-3">
                        <p className="text-xs font-medium text-gray-600 mb-1.5">
                          รูปภาพอาการเสียที่แนบมา:
                        </p>
                        <button
                          type="button"
                          onClick={() =>
                            setPreviewImage({
                              url: ticket.image_url,
                              code: ticket.ticket_code,
                            })
                          }
                          className="group relative inline-flex items-center rounded-lg overflow-hidden border border-gray-200 hover:border-blue-400 transition cursor-zoom-in bg-slate-50"
                          title="คลิกเพื่อดูรูปขนาดใหญ่"
                        >
                          <img
                            src={ticket.image_url}
                            alt={`รูปภาพอาการเสีย ${ticket.ticket_code}`}
                            className="h-28 w-auto max-w-[220px] object-contain"
                          />
                          <span className="absolute inset-0 bg-black/0 group-hover:bg-black/25 transition flex items-center justify-center">
                            <span className="opacity-0 group-hover:opacity-100 transition inline-flex items-center gap-1 bg-black/70 text-white text-xs px-2 py-1 rounded-md">
                              <ZoomIn className="h-3.5 w-3.5" /> ขยายรูป
                            </span>
                          </span>
                        </button>
                      </div>
                    )}
                  </div>

                  <div className="space-y-2">
                    <label className="block font-medium text-gray-700">
                      บันทึกการซ่อม / อะไหล่ที่เปลี่ยน (Tech Note):
                    </label>
                    <textarea
                      rows="2"
                      value={notes[ticket.id] ?? ''}
                      onChange={(e) =>
                        setNotes({ ...notes, [ticket.id]: e.target.value })
                      }
                      placeholder="ระบุรายละเอียดการแก้ไข เช่น เปลี่ยนสาย LAN, ลง Windows ใหม่..."
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                    />

                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      {activeView === 'active' ? (
                        <>
                          <button
                            disabled={savingId === ticket.id}
                            onClick={() => handleUpdateTicket(ticket, 'in_progress')}
                            className={`px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1 transition cursor-pointer ${ticket.status === 'in_progress'
                                ? 'bg-blue-600 text-white'
                                : 'bg-blue-50 text-blue-700 hover:bg-blue-100'
                              }`}
                          >
                            <Wrench className="h-3.5 w-3.5" /> กำลังซ่อม
                          </button>

                          <button
                            disabled={savingId === ticket.id}
                            onClick={() => handleUpdateTicket(ticket, 'completed')}
                            className="px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1 transition cursor-pointer bg-green-50 text-green-700 hover:bg-green-100"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" /> ซ่อมเสร็จสิ้น
                          </button>

                          <button
                            disabled={savingId === ticket.id}
                            onClick={() => handleUpdateTicket(ticket, 'cancelled')}
                            className="px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1 transition cursor-pointer bg-red-50 text-red-700 hover:bg-red-100"
                          >
                            <XCircle className="h-3.5 w-3.5" /> ยกเลิก
                          </button>
                        </>
                      ) : (
                        <button
                          disabled={savingId === ticket.id}
                          onClick={() => handleUpdateTicket(ticket, 'in_progress')}
                          className="px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1 transition cursor-pointer bg-yellow-50 text-yellow-800 hover:bg-yellow-100"
                        >
                          <RotateCcw className="h-3.5 w-3.5" /> นำกลับมาซ่อมใหม่
                        </button>
                      )}

                      <button
                        disabled={savingId === ticket.id}
                        onClick={() => handleUpdateTicket(ticket, ticket.status)}
                        className="ml-auto bg-gray-800 hover:bg-gray-900 text-white px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1 cursor-pointer"
                      >
                        <Save className="h-3.5 w-3.5" /> บันทึกโน้ต
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal ขยายรูปภาพอาการเสีย */}
      {previewImage && (
        <div
          className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4"
          onClick={() => setPreviewImage(null)}
        >
          <div
            className="relative max-w-4xl max-h-[90vh] bg-white rounded-2xl p-3 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-2 mb-2 border-b border-gray-100">
              <span className="text-xs font-semibold text-gray-700">
                รูปภาพอาการเสีย {previewImage.code ? `(${previewImage.code})` : ''}
              </span>
              <button
                type="button"
                onClick={() => setPreviewImage(null)}
                className="w-7 h-7 rounded-full bg-gray-100 hover:bg-gray-200 text-gray-700 flex items-center justify-center transition cursor-pointer"
                title="ปิด (Esc)"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <img
              src={previewImage.url}
              alt="รูปภาพอาการเสียขนาดใหญ่"
              className="max-w-full max-h-[78vh] rounded-lg object-contain mx-auto bg-slate-50"
            />
          </div>
        </div>
      )}
    </div>
  );
}