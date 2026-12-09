import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../supabaseClient';
import { Monitor, Wrench, MessageSquare, Plus, Trash2, ShieldCheck } from 'lucide-react';
import TechDashboard from './TechDashboard';

export default function AdminDashboard() {
  const [activeTab, setActiveTab] = useState('tickets');
  const [equipments, setEquipments] = useState([]);
  const [messages, setMessages] = useState([]);

  const [assetCode, setAssetCode] = useState('');
  const [room, setRoom] = useState('');
  const [spec, setSpec] = useState('');
  const [loadingEq, setLoadingEq] = useState(false);

  const fetchEquipments = useCallback(async () => {
    const { data } = await supabase
      .from('equipments')
      .select('*')
      .order('asset_code', { ascending: true });
    if (data) setEquipments(data);
  }, []);

  const fetchMessages = useCallback(async () => {
    const { data } = await supabase
      .from('messages')
      .select('*')
      .order('created_at', { ascending: false });
    if (data) setMessages(data);
  }, []);

  useEffect(() => {
    let active = true;
    const loadData = async () => {
      if (active) {
        await fetchEquipments();
        await fetchMessages();
      }
    };
    loadData();
    return () => { active = false; };
  }, [fetchEquipments, fetchMessages]);

  const handleAddEquipment = async (e) => {
    e.preventDefault();
    setLoadingEq(true);

    const { error } = await supabase.from('equipments').insert([
      {
        asset_code: assetCode.trim().toUpperCase(),
        room: room.trim(),
        spec: spec.trim(),
        status: 'normal'
      }
    ]);

    setLoadingEq(false);
    if (!error) {
      setAssetCode('');
      setRoom('');
      setSpec('');
      fetchEquipments();
    } else {
      alert('ไม่สามารถเพิ่มครุภัณฑ์ได้ (รหัสอาจซ้ำ): ' + error.message);
    }
  };

  const handleDeleteEquipment = async (id) => {
    if (!confirm('ยืนยันการลบข้อมูลครุภัณฑ์นี้?')) return;
    await supabase.from('equipments').delete().eq('id', id);
    fetchEquipments();
  };

  const handleDeleteMessage = async (id) => {
    if (!confirm('ต้องการลบข้อความนี้ใช่หรือไม่?')) return;
    await supabase.from('messages').delete().eq('id', id);
    fetchMessages();
  };

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-xl shadow-sm p-5 border border-gray-100 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-2.5">
          <div className="bg-blue-600 text-white p-2 rounded-lg">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-gray-800">ระบบจัดการผู้ดูแลระบบ (Admin)</h1>
            <p className="text-xs text-gray-500">จัดการรายการแจ้งซ่อม ทะเบียนครุภัณฑ์ IT และข้อความติดต่อ</p>
          </div>
        </div>

        <div className="flex gap-2 bg-gray-100 p-1 rounded-lg">
          <button
            onClick={() => setActiveTab('tickets')}
            className={`px-4 py-2 rounded-md text-sm font-medium flex items-center gap-1.5 transition ${
              activeTab === 'tickets' ? 'bg-white text-blue-600 shadow-sm' : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            <Wrench className="h-4 w-4" /> งานซ่อมทั้งหมด
          </button>
          <button
            onClick={() => setActiveTab('equipments')}
            className={`px-4 py-2 rounded-md text-sm font-medium flex items-center gap-1.5 transition ${
              activeTab === 'equipments' ? 'bg-white text-blue-600 shadow-sm' : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            <Monitor className="h-4 w-4" /> ทะเบียนครุภัณฑ์ ({equipments.length})
          </button>
          <button
            onClick={() => setActiveTab('messages')}
            className={`px-4 py-2 rounded-md text-sm font-medium flex items-center gap-1.5 transition ${
              activeTab === 'messages' ? 'bg-white text-blue-600 shadow-sm' : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            <MessageSquare className="h-4 w-4" /> ข้อความติดต่อ ({messages.length})
          </button>
        </div>
      </div>

      {activeTab === 'tickets' && <TechDashboard />}

      {activeTab === 'equipments' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="bg-white rounded-xl shadow-sm p-5 border border-gray-100 h-fit">
            <h2 className="font-bold text-gray-800 mb-4 flex items-center gap-2">
              <Plus className="h-5 w-5 text-blue-600" /> เพิ่มครุภัณฑ์ใหม่
            </h2>
            <form onSubmit={handleAddEquipment} className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">รหัสครุภัณฑ์ *</label>
                <input
                  type="text"
                  required
                  value={assetCode}
                  onChange={(e) => setAssetCode(e.target.value)}
                  placeholder="เช่น PC-LAB1-01"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm uppercase outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">ห้อง / สถานที่ตั้ง *</label>
                <input
                  type="text"
                  required
                  value={room}
                  onChange={(e) => setRoom(e.target.value)}
                  placeholder="เช่น ห้องปฏิบัติการคอมฯ 1"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">สเปก / รายละเอียดอุปกรณ์</label>
                <textarea
                  rows="3"
                  value={spec}
                  onChange={(e) => setSpec(e.target.value)}
                  placeholder="เช่น Core i5, RAM 16GB, SSD 512GB..."
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <button
                type="submit"
                disabled={loadingEq}
                className="w-full bg-blue-600 hover:bg-blue-700 text-white font-medium py-2 rounded-lg text-sm transition"
              >
                {loadingEq ? 'กำลังบันทึก...' : '+ บันทึกครุภัณฑ์'}
              </button>
            </form>
          </div>

          <div className="lg:col-span-2 bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-gray-50 border-b text-xs font-semibold text-gray-600 uppercase">
                    <th className="py-3 px-4">รหัสครุภัณฑ์</th>
                    <th className="py-3 px-4">ห้อง / สถานที่</th>
                    <th className="py-3 px-4">รายละเอียด</th>
                    <th className="py-3 px-4">สถานะ</th>
                    <th className="py-3 px-4 text-right">จัดการ</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 text-sm">
                  {equipments.map((eq) => (
                    <tr key={eq.id} className="hover:bg-gray-50">
                      <td className="py-3 px-4 font-mono font-bold text-blue-600">{eq.asset_code}</td>
                      <td className="py-3 px-4">{eq.room}</td>
                      <td className="py-3 px-4 text-gray-500 text-xs max-w-xs truncate">{eq.spec || '-'}</td>
                      <td className="py-3 px-4">
                        {eq.status === 'broken' ? (
                          <span className="px-2 py-0.5 rounded-full text-xs bg-red-100 text-red-700 font-medium">แจ้งซ่อมอยู่</span>
                        ) : (
                          <span className="px-2 py-0.5 rounded-full text-xs bg-green-100 text-green-700 font-medium">ปกติ</span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <button
                          onClick={() => handleDeleteEquipment(eq.id)}
                          className="text-red-500 hover:text-red-700 p-1"
                          title="ลบครุภัณฑ์"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                  {equipments.length === 0 && (
                    <tr>
                      <td colSpan="5" className="py-8 text-center text-gray-400">ยังไม่มีข้อมูลครุภัณฑ์ในระบบ</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'messages' && (
        <div className="space-y-3">
          {messages.length === 0 ? (
            <div className="bg-white rounded-xl p-8 text-center text-gray-500 border border-gray-100">
              ยังไม่มีข้อความติดต่อเข้ามา
            </div>
          ) : (
            messages.map((msg) => (
              <div key={msg.id} className="bg-white rounded-xl shadow-sm p-5 border border-gray-100 flex justify-between items-start gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-gray-800">{msg.sender_name}</span>
                    <span className="text-xs bg-blue-50 text-blue-700 px-2 py-0.5 rounded">ติดต่อ: {msg.contact}</span>
                    <span className="text-xs text-gray-400">{new Date(msg.created_at).toLocaleString('th-TH')}</span>
                  </div>
                  <p className="text-gray-600 text-sm mt-2">{msg.message}</p>
                </div>
                <button
                  onClick={() => handleDeleteMessage(msg.id)}
                  className="text-red-500 hover:text-red-700 p-1.5 rounded-lg hover:bg-red-50"
                  title="ลบข้อความ"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}