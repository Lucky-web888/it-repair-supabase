import { useState } from 'react';
import { supabase } from '../supabaseClient';
import { MessageSquare, Send, CheckCircle2, Phone, MapPin, Clock } from 'lucide-react';

export default function ContactPage() {
  const [senderName, setSenderName] = useState('');
  const [contact, setContact] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    const { error } = await supabase.from('messages').insert([
      {
        sender_name: senderName,
        contact,
        message
      }
    ]);

    setLoading(false);
    if (!error) {
      setSent(true);
      setSenderName('');
      setContact('');
      setMessage('');
    } else {
      alert('ไม่สามารถส่งข้อความได้: ' + error.message);
    }
  };

  return (
    <div className="max-w-4xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-6">
      <div className="bg-blue-600 text-white rounded-xl p-6 shadow-md flex flex-col justify-between">
        <div>
          <h2 className="text-xl font-bold mb-2">ศูนย์คอมพิวเตอร์และโสตฯ</h2>
          <p className="text-blue-100 text-sm mb-6">
            หากพบปัญหาเร่งด่วนเกี่ยวกับระบบเครือข่ายหรืออุปกรณ์การเรียนการสอน สามารถติดต่อได้ตามช่องทางด้านล่าง
          </p>

          <div className="space-y-4 text-sm">
            <div className="flex items-start gap-3">
              <MapPin className="h-5 w-5 text-blue-200 shrink-0" />
              <span>อาคารปฏิบัติการคอมพิวเตอร์ ชั้น 1 วิทยาลัยอาชีวศึกษานครปฐม</span>
            </div>
            <div className="flex items-center gap-3">
              <Phone className="h-5 w-5 text-blue-200 shrink-0" />
              <span>โทรภายใน: 104 / 034-252-790</span>
            </div>
            <div className="flex items-start gap-3">
              <Clock className="h-5 w-5 text-blue-200 shrink-0" />
              <span>จันทร์ - ศุกร์ เวลา 08.00 - 16.30 น.</span>
            </div>
          </div>
        </div>

        <div className="mt-8 pt-4 border-t border-blue-500 text-xs text-blue-200">
          ระบบแจ้งซ่อมครุภัณฑ์ IT ออนไลน์
        </div>
      </div>

      <div className="md:col-span-2 bg-white rounded-xl shadow-md p-6 border border-gray-100">
        <div className="flex items-center gap-2 mb-4">
          <MessageSquare className="h-6 w-6 text-blue-600" />
          <h2 className="text-xl font-bold text-gray-800">ส่งข้อความถึงเจ้าหน้าที่</h2>
        </div>

        {sent && (
          <div className="mb-4 p-4 bg-green-50 border border-green-200 text-green-700 rounded-lg flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm">
              <CheckCircle2 className="h-5 w-5 shrink-0" />
              <span>ส่งข้อความเรียบร้อยแล้ว เจ้าหน้าที่จะตรวจสอบและติดต่อกลับโดยเร็วที่สุด</span>
            </div>
            <button onClick={() => setSent(false)} className="text-xs underline ml-2">ปิด</button>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">ชื่อผู้ติดต่อ</label>
            <input
              type="text"
              required
              value={senderName}
              onChange={(e) => setSenderName(e.target.value)}
              placeholder="ระบุชื่อ-นามสกุล หรือแผนกวิชา"
              className="w-full px-3.5 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">เบอร์โทรศัพท์ / Line / อีเมล</label>
            <input
              type="text"
              required
              value={contact}
              onChange={(e) => setContact(e.target.value)}
              placeholder="ช่องทางให้เจ้าหน้าที่ติดต่อกลับ"
              className="w-full px-3.5 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">ข้อความ / เรื่องที่ต้องการสอบถาม</label>
            <textarea
              rows="4"
              required
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="พิมพ์รายละเอียดข้อความที่นี่..."
              className="w-full px-3.5 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="bg-blue-600 hover:bg-blue-700 text-white font-semibold px-6 py-2.5 rounded-lg flex items-center gap-2 transition disabled:opacity-50"
          >
            <Send className="h-4 w-4" />
            {loading ? 'กำลังส่ง...' : 'ส่งข้อความ'}
          </button>
        </form>
      </div>
    </div>
  );
}