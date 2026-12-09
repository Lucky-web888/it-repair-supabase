import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../supabaseClient';
import { Wrench, CheckCircle2, Clock, XCircle, Save, Filter } from 'lucide-react';

export default function TechDashboard() {
  const [tickets, setTickets] = useState([]);
  const [filterStatus, setFilterStatus] = useState('all');
  const [loading, setLoading] = useState(true);
  const [notes, setNotes] = useState({});
  const [savingId, setSavingId] = useState(null);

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
    return () => { active = false; };
  }, [fetchTickets]);

  const handleUpdateTicket = async (ticket, newStatus) => {
    setSavingId(ticket.id);
    const updatedNote = notes[ticket.id] ?? '';

    try {
      const { error } = await supabase
        .from('tickets')
        .update({
          status: newStatus,
          tech_note: updatedNote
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

      await fetchTickets();
    } catch (err) {
      alert('อัปเดตสถานะไม่สำเร็จ: ' + err.message);
    } finally {
      setSavingId(null);
    }
  };

  const filteredTickets = filterStatus === 'all'
    ? tickets
    : tickets.filter((t) => t.status === filterStatus);

  const stats = {
    pending: tickets.filter((t) => t.status === 'pending').length,
    in_progress: tickets.filter((t) => t.status === 'in_progress').length,
    completed: tickets.filter((t) => t.status === 'completed').length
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
            <p className="text-sm text-green-700 font-medium">ซ่อมเสร็จสิ้น</p>
            <p className="text-2xl font-bold text-green-900">{stats.completed} งาน</p>
          </div>
          <CheckCircle2 className="h-8 w-8 text-green-500" />
        </div>
      </div>

      {/* ตัวกรองสถานะ */}
      <div className="bg-white rounded-xl shadow-sm p-4 border border-gray-100 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-lg font-bold text-gray-800 flex items-center gap-2">
          <Wrench className="h-5 w-5 text-blue-600" /> รายการงานซ่อมสำหรับช่าง
        </h1>
        <div className="flex items-center gap-2">
          <Filter className="h-4 w-4 text-gray-400" />
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="border border-gray-300 rounded-lg px-3 py-1.5 text-sm outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="all">ทั้งหมด ({tickets.length})</option>
            <option value="pending">รอดำเนินการ ({stats.pending})</option>
            <option value="in_progress">กำลังซ่อม ({stats.in_progress})</option>
            <option value="completed">ซ่อมเสร็จสิ้น ({stats.completed})</option>
            <option value="cancelled">ยกเลิก</option>
          </select>
        </div>
      </div>

      {/* รายการงานซ่อม */}
      {loading ? (
        <div className="text-center py-10 text-gray-500">กำลังโหลดรายการงานซ่อม...</div>
      ) : filteredTickets.length === 0 ? (
        <div className="bg-white rounded-xl p-8 text-center text-gray-500 border border-gray-100">
          ไม่มีรายการงานซ่อมในหมวดหมู่นี้
        </div>
      ) : (
        <div className="space-y-4">
          {filteredTickets.map((ticket) => (
            <div key={ticket.id} className="bg-white rounded-xl shadow-sm p-5 border border-gray-100">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-gray-100">
                <div className="flex items-center gap-2.5">
                  <span className="font-mono font-bold text-blue-600 bg-blue-50 px-2.5 py-1 rounded text-sm">
                    {ticket.ticket_code}
                  </span>
                  <span className="font-bold text-gray-800">รหัสครุภัณฑ์: {ticket.asset_code}</span>
                  <span className="text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded">{ticket.category}</span>
                </div>
                <span className="text-xs text-gray-400">
                  แจ้งเมื่อ: {new Date(ticket.created_at).toLocaleString('th-TH')}
                </span>
              </div>

              <div className="mt-3 grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                <div>
                  <p className="font-medium text-gray-700">อาการเสีย / สถานที่:</p>
                  <p className="text-gray-600 mt-0.5 bg-gray-50 p-2.5 rounded-lg">{ticket.description}</p>
                  <p className="text-xs text-gray-500 mt-2">
                    ผู้แจ้ง: <span className="font-medium text-gray-700">{ticket.reporter_name}</span> | ติดต่อ: <span className="font-medium text-gray-700">{ticket.contact}</span>
                  </p>
                </div>

                <div className="space-y-2">
                  <label className="block font-medium text-gray-700">บันทึกการซ่อม / อะไหล่ที่เปลี่ยน (Tech Note):</label>
                  <textarea
                    rows="2"
                    value={notes[ticket.id] ?? ''}
                    onChange={(e) => setNotes({ ...notes, [ticket.id]: e.target.value })}
                    placeholder="ระบุรายละเอียดการแก้ไข เช่น เปลี่ยนสาย LAN, ลง Windows ใหม่..."
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                  />

                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <button
                      disabled={savingId === ticket.id}
                      onClick={() => handleUpdateTicket(ticket, 'in_progress')}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1 transition ${
                        ticket.status === 'in_progress'
                          ? 'bg-blue-600 text-white'
                          : 'bg-blue-50 text-blue-700 hover:bg-blue-100'
                      }`}
                    >
                      <Wrench className="h-3.5 w-3.5" /> กำลังซ่อม
                    </button>

                    <button
                      disabled={savingId === ticket.id}
                      onClick={() => handleUpdateTicket(ticket, 'completed')}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1 transition ${
                        ticket.status === 'completed'
                          ? 'bg-green-600 text-white'
                          : 'bg-green-50 text-green-700 hover:bg-green-100'
                      }`}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" /> ซ่อมเสร็จสิ้น
                    </button>

                    <button
                      disabled={savingId === ticket.id}
                      onClick={() => handleUpdateTicket(ticket, 'cancelled')}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1 transition ${
                        ticket.status === 'cancelled'
                          ? 'bg-red-600 text-white'
                          : 'bg-red-50 text-red-700 hover:bg-red-100'
                      }`}
                    >
                      <XCircle className="h-3.5 w-3.5" /> ยกเลิก
                    </button>

                    <button
                      disabled={savingId === ticket.id}
                      onClick={() => handleUpdateTicket(ticket, ticket.status)}
                      className="ml-auto bg-gray-800 hover:bg-gray-900 text-white px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1"
                    >
                      <Save className="h-3.5 w-3.5" /> บันทึกโน้ต
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}