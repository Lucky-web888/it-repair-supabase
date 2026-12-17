import { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { supabase } from '../supabaseClient';
import {
  Search,
  Wrench,
  CheckCircle2,
  Clock,
  XCircle,
  Save,
  ZoomIn,
  X,
  ShieldCheck,
  RefreshCw,
} from 'lucide-react';

const STORAGE_KEY = 'it_repair_my_ticket_codes';
const STAFF_ROLES = ['technician', 'tech', 'admin'];

function getSavedCodesFromLocal() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.map((c) => String(c).trim().toUpperCase()).filter(Boolean)
      : [];
  } catch {
    return [];
  }
}

function saveCodeToLocal(code) {
  try {
    const clean = String(code || '').trim().toUpperCase();
    if (!clean) return;
    const current = getSavedCodesFromLocal();
    const next = [...new Set([clean, ...current])].slice(0, 20);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // ignore storage errors
  }
}

function renderStatusBadge(status) {
  switch (status) {
    case 'in_progress':
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-700">
          <Wrench className="h-3.5 w-3.5" /> กำลังซ่อมบำรุง
        </span>
      );
    case 'completed':
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-green-100 text-green-700">
          <CheckCircle2 className="h-3.5 w-3.5" /> ซ่อมเสร็จสิ้น
        </span>
      );
    case 'cancelled':
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-red-100 text-red-700">
          <XCircle className="h-3.5 w-3.5" /> ยกเลิก
        </span>
      );
    case 'pending':
    default:
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800">
          <Clock className="h-3.5 w-3.5" /> รอดำเนินการ
        </span>
      );
  }
}

export default function TrackPage() {
  const [searchParams] = useSearchParams();
  const initialCodeFromUrl = (searchParams.get('code') || '').trim().toUpperCase();

  const [role, setRole] = useState(null);
  const [roleChecked, setRoleChecked] = useState(false);

  const [searchInput, setSearchInput] = useState(initialCodeFromUrl);
  const [statusFilter, setStatusFilter] = useState('all');
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [notes, setNotes] = useState({});
  const [savingId, setSavingId] = useState(null);
  const [previewImage, setPreviewImage] = useState(null);

  const isStaff = STAFF_ROLES.includes(String(role || '').toLowerCase());

  const populateNotes = useCallback((rows) => {
    const map = {};
    (rows || []).forEach((t) => {
      map[t.id] = t.tech_note || '';
    });
    setNotes(map);
  }, []);

  const fetchAllTicketsForStaff = useCallback(async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('tickets')
        .select('*')
        .order('created_at', { ascending: false });

      if (!error && data) {
        setTickets(data);
        populateNotes(data);
      }
    } finally {
      setLoading(false);
    }
  }, [populateNotes]);

  const fetchUserTickets = useCallback(
    async (queryText = '') => {
      setLoading(true);
      try {
        const cleanQuery = String(queryText || '').trim();
        const savedCodes = getSavedCodesFromLocal();
        const codesToLoad = cleanQuery
          ? [...new Set([cleanQuery.toUpperCase(), ...savedCodes])]
          : savedCodes;

        let collected = [];

        if (codesToLoad.length > 0) {
          const { data: byCode } = await supabase
            .from('tickets')
            .select('*')
            .in('ticket_code', codesToLoad)
            .order('created_at', { ascending: false });

          if (byCode) collected = [...byCode];
        }

        if (cleanQuery) {
          const { data: byContact } = await supabase
            .from('tickets')
            .select('*')
            .or(`contact.ilike.%${cleanQuery}%,contact_info.ilike.%${cleanQuery}%`)
            .order('created_at', { ascending: false });

          if (byContact) {
            const existingIds = new Set(collected.map((item) => item.id));
            byContact.forEach((row) => {
              if (!existingIds.has(row.id)) {
                collected.push(row);
                existingIds.add(row.id);
              }
            });
          }

          if (cleanQuery.toUpperCase().startsWith('TK-')) {
            const matched = collected.filter(
              (t) => String(t.ticket_code || '').toUpperCase() === cleanQuery.toUpperCase()
            );
            if (matched.length > 0) {
              saveCodeToLocal(cleanQuery.toUpperCase());
            }
          }
        }

        collected.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
        setTickets(collected);
        populateNotes(collected);
      } finally {
        setLoading(false);
      }
    },
    [populateNotes]
  );

  useEffect(() => {
    let active = true;

    const detectRole = async () => {
      try {
        const {
          data: { user },
        } = await supabase.auth.getUser();

        if (!active) return;

        if (user) {
          const { data: profile } = await supabase
            .from('profiles')
            .select('role')
            .eq('id', user.id)
            .maybeSingle();

          if (!active) return;
          const userRole = profile?.role || user.user_metadata?.role || null;
          setRole(userRole);
        } else {
          setRole(null);
        }
      } finally {
        if (active) setRoleChecked(true);
      }
    };

    detectRole();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!roleChecked) return;

    if (initialCodeFromUrl) {
      saveCodeToLocal(initialCodeFromUrl);
    }

    if (isStaff) {
      fetchAllTicketsForStaff();
    } else {
      fetchUserTickets(initialCodeFromUrl);
    }
  }, [roleChecked, isStaff, initialCodeFromUrl, fetchAllTicketsForStaff, fetchUserTickets]);

  useEffect(() => {
    if (!previewImage) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setPreviewImage(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [previewImage]);

  const handleSearchSubmit = async (e) => {
    e.preventDefault();
    if (isStaff) {
      await fetchAllTicketsForStaff();
    } else {
      await fetchUserTickets(searchInput);
    }
  };

  const handleUpdateTicket = async (ticket, newStatus) => {
    if (!isStaff) return;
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

      if (newStatus === 'completed' && ticket.asset_code) {
        await supabase
          .from('equipments')
          .update({ status: 'normal' })
          .eq('asset_code', ticket.asset_code);
      }

      await fetchAllTicketsForStaff();
    } catch (err) {
      alert('อัปเดตข้อมูลไม่สำเร็จ: ' + err.message);
    } finally {
      setSavingId(null);
    }
  };

  const visibleTickets = tickets.filter((t) => {
    const matchStatus = statusFilter === 'all' || t.status === statusFilter;
    if (!matchStatus) return false;

    if (!isStaff) return true;

    const q = searchInput.trim().toLowerCase();
    if (!q) return true;

    const contactStr = String(t.contact || t.contact_info || '').toLowerCase();
    return (
      String(t.ticket_code || '').toLowerCase().includes(q) ||
      String(t.asset_code || '').toLowerCase().includes(q) ||
      String(t.description || '').toLowerCase().includes(q) ||
      String(t.reporter_name || '').toLowerCase().includes(q) ||
      contactStr.includes(q)
    );
  });

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-bold text-gray-900">
              {isStaff ? 'รายการแจ้งซ่อมทั้งหมดและบันทึกปัญหา (ช่าง / ผู้ดูแล)' : 'ติดตามสถานะงานซ่อมของฉัน'}
            </h1>
            <p className="text-sm text-gray-500 mt-0.5">
              {isStaff
                ? 'ตรวจสอบอาการเสีย รูปภาพ แจ้งปัญหา/บันทึกการซ่อม (Tech Note) และอัปเดตสถานะใบแจ้งซ่อมได้ทันที'
                : 'กรอกรหัสใบแจ้งซ่อมของตัวเอง (เช่น TK-...) หรือเบอร์โทร / Line ID เพื่อดูเฉพาะรายการของคุณ'}
            </p>
          </div>

          {isStaff && (
            <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-200">
              <ShieldCheck className="h-4 w-4" />
              โหมดเจ้าหน้าที่ ({role})
            </div>
          )}
        </div>

        <form onSubmit={handleSearchSubmit} className="mt-5 flex flex-col sm:flex-row gap-2.5">
          <div className="relative flex-1">
            <Search className="h-4 w-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder={
                isStaff
                  ? 'ค้นหารหัส TK-..., รหัสครุภัณฑ์, อาการเสีย, ชื่อผู้แจ้ง หรือเบอร์โทร...'
                  : 'กรอกรหัสใบแจ้งซ่อม (TK-...) หรือ เบอร์โทร / Line ID...'
              }
              className="w-full pl-10 pr-4 py-2.5 border border-gray-300 rounded-xl text-sm focus:ring-2 focus:ring-blue-500 outline-none"
            />
          </div>

          {isStaff && (
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="border border-gray-300 rounded-xl px-3.5 py-2.5 text-sm bg-white focus:ring-2 focus:ring-blue-500 outline-none"
            >
              <option value="all">ทุกสถานะ ({tickets.length})</option>
              <option value="pending">รอดำเนินการ</option>
              <option value="in_progress">กำลังซ่อม</option>
              <option value="completed">ซ่อมเสร็จสิ้น</option>
              <option value="cancelled">ยกเลิก</option>
            </select>
          )}

          <button
            type="submit"
            className="inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition cursor-pointer"
          >
            {isStaff ? <RefreshCw className="h-4 w-4" /> : <Search className="h-4 w-4" />}
            {isStaff ? 'รีเฟรชข้อมูล' : 'ค้นหา'}
          </button>
        </form>
      </div>

      <div className="space-y-4">
        <h2 className="text-sm font-semibold text-gray-700">
          {isStaff
            ? `รายการแจ้งซ่อมทั้งหมด (${visibleTickets.length} รายการ)`
            : `รายการแจ้งซ่อมของฉัน (${visibleTickets.length} รายการ)`}
        </h2>

        {loading ? (
          <div className="bg-white rounded-2xl p-8 text-center text-gray-500 border border-gray-100">
            กำลังโหลดข้อมูลใบแจ้งซ่อม...
          </div>
        ) : visibleTickets.length === 0 ? (
          <div className="bg-white rounded-2xl p-8 text-center text-gray-500 border border-gray-100">
            {isStaff
              ? 'ไม่พบรายการแจ้งซ่อมที่ตรงกับเงื่อนไข'
              : 'ยังไม่มีรายการที่บันทึกไว้ในเครื่องนี้ กรุณากรอกรหัสใบแจ้งซ่อม (TK-...) หรือเบอร์โทร/Line ID ของคุณเพื่อตรวจสอบสถานะครับ'}
          </div>
        ) : (
          visibleTickets.map((ticket) => {
            const contactValue = ticket.contact || ticket.contact_info || '-';

            return (
              <div
                key={ticket.id}
                className="bg-white rounded-2xl shadow-sm p-5 border border-gray-100 space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-gray-100">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono font-bold text-blue-600 bg-blue-50 px-2.5 py-1 rounded text-sm">
                      {ticket.ticket_code}
                    </span>
                    <span className="font-bold text-gray-800 text-sm">
                      รหัสครุภัณฑ์: {ticket.asset_code}
                    </span>
                    <span className="text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded">
                      {ticket.category}
                    </span>
                  </div>

                  <div className="flex items-center gap-2.5">
                    {renderStatusBadge(ticket.status)}
                    <span className="text-xs text-gray-400">
                      {new Date(ticket.created_at).toLocaleString('th-TH')}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                  <div>
                    <p className="font-medium text-gray-700">อาการเสีย / สถานที่:</p>
                    <p className="text-gray-700 mt-1 bg-gray-50 p-3 rounded-xl">
                      {ticket.description}
                    </p>
                    <p className="text-xs text-gray-500 mt-2.5">
                      ผู้แจ้ง:{' '}
                      <span className="font-medium text-gray-700">{ticket.reporter_name}</span> | ติดต่อ:{' '}
                      <span className="font-medium text-gray-700">{contactValue}</span>
                    </p>

                    {ticket.image_url && (
                      <div className="mt-3">
                        <p className="text-xs font-medium text-gray-600 mb-1.5">
                          รูปภาพอาการเสีย:
                        </p>
                        <button
                          type="button"
                          onClick={() =>
                            setPreviewImage({ url: ticket.image_url, code: ticket.ticket_code })
                          }
                          className="group relative inline-flex items-center rounded-xl overflow-hidden border border-gray-200 hover:border-blue-400 transition cursor-zoom-in bg-slate-50"
                          title="คลิกเพื่อดูรูปขนาดใหญ่"
                        >
                          <img
                            src={ticket.image_url}
                            alt={`รูปอาการเสีย ${ticket.ticket_code}`}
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

                  {isStaff ? (
                    <div className="space-y-2.5">
                      <label className="block font-medium text-gray-700">
                        แจ้งปัญหา / บันทึกการซ่อมในใบแจ้งซ่อมนี้ (Tech Note):
                      </label>
                      <textarea
                        rows="3"
                        value={notes[ticket.id] ?? ''}
                        onChange={(e) => setNotes({ ...notes, [ticket.id]: e.target.value })}
                        placeholder="ระบุปัญหาที่พบระหว่างตรวจเช็ก หรือรายละเอียดการซ่อม เช่น เปลี่ยนสาย LAN, รออะไหล่..."
                        className="w-full px-3 py-2 border border-gray-300 rounded-xl text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                      />

                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        <button
                          type="button"
                          disabled={savingId === ticket.id}
                          onClick={() => handleUpdateTicket(ticket, 'in_progress')}
                          className={`px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1 transition cursor-pointer ${ticket.status === 'in_progress'
                              ? 'bg-blue-600 text-white'
                              : 'bg-blue-50 text-blue-700 hover:bg-blue-100'
                            }`}
                        >
                          <Wrench className="h-3.5 w-3.5" /> รับงาน / กำลังซ่อม
                        </button>

                        <button
                          type="button"
                          disabled={savingId === ticket.id}
                          onClick={() => handleUpdateTicket(ticket, 'completed')}
                          className={`px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1 transition cursor-pointer ${ticket.status === 'completed'
                              ? 'bg-green-600 text-white'
                              : 'bg-green-50 text-green-700 hover:bg-green-100'
                            }`}
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" /> ซ่อมเสร็จสิ้น
                        </button>

                        <button
                          type="button"
                          disabled={savingId === ticket.id}
                          onClick={() => handleUpdateTicket(ticket, 'cancelled')}
                          className={`px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1 transition cursor-pointer ${ticket.status === 'cancelled'
                              ? 'bg-red-600 text-white'
                              : 'bg-red-50 text-red-700 hover:bg-red-100'
                            }`}
                        >
                          <XCircle className="h-3.5 w-3.5" /> ยกเลิก
                        </button>

                        <button
                          type="button"
                          disabled={savingId === ticket.id}
                          onClick={() => handleUpdateTicket(ticket, ticket.status)}
                          className="ml-auto bg-gray-800 hover:bg-gray-900 text-white px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1 transition cursor-pointer"
                        >
                          <Save className="h-3.5 w-3.5" />
                          {savingId === ticket.id ? 'กำลังบันทึก...' : 'บันทึกโน้ต'}
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="bg-slate-50 rounded-xl p-3.5 border border-slate-100 h-fit">
                      <p className="text-xs font-semibold text-gray-700">
                        บันทึกการตรวจสอบ / การซ่อมจากเจ้าหน้าที่ (Tech Note):
                      </p>
                      <p className="text-sm text-gray-600 mt-1.5 whitespace-pre-line">
                        {ticket.tech_note ? ticket.tech_note : 'อยู่ระหว่างรอเจ้าหน้าที่ตรวจสอบและอัปเดตข้อมูล'}
                      </p>
                    </div>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>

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