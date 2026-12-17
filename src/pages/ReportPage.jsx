import { useState } from "react";
import { Link } from "react-router-dom";
import { supabase } from "../supabaseClient";
import { Wrench, ImagePlus, X, CheckCircle2, Copy, Check, ArrowRight } from "lucide-react";

const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB
const ALLOWED_TYPES = ["image/jpeg", "image/jpg", "image/png"];
const STORAGE_KEY = "it_repair_my_ticket_codes";

function saveTicketCodeToLocal(code) {
  try {
    const cleanCode = (code || "").trim().toUpperCase();
    if (!cleanCode) return;
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    const existing = Array.isArray(parsed) ? parsed : [];
    const next = [...new Set([cleanCode, ...existing])].slice(0, 20);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // ignore storage errors
  }
}

export default function ReportPage() {
  const [assetCode, setAssetCode] = useState("");
  const [category, setCategory] = useState("ฮาร์ดแวร์ / เปิดไม่ติด / จอฟ้า");
  const [description, setDescription] = useState("");
  const [reporterName, setReporterName] = useState("");
  const [contactInfo, setContactInfo] = useState("");

  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [createdTicketCode, setCreatedTicketCode] = useState("");
  const [copied, setCopied] = useState(false);

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    setErrorMsg("");
    if (!file) return;

    if (!ALLOWED_TYPES.includes(file.type)) {
      setErrorMsg("รองรับเฉพาะไฟล์รูปภาพ JPG, JPEG หรือ PNG เท่านั้นครับ");
      e.target.value = "";
      return;
    }

    if (file.size > MAX_FILE_SIZE) {
      setErrorMsg("ขนาดไฟล์รูปภาพต้องไม่เกิน 5MB ครับ");
      e.target.value = "";
      return;
    }

    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
  };

  const handleRemoveImage = () => {
    setImageFile(null);
    setImagePreview("");
    setErrorMsg("");
  };

  const generateTicketCode = () => {
    const now = new Date();
    const yy = String(now.getFullYear()).slice(-2);
    const mm = String(now.getMonth() + 1).padStart(2, "0");
    const dd = String(now.getDate()).padStart(2, "0");
    const rand = Math.floor(1000 + Math.random() * 9000);
    return `TK-${yy}${mm}${dd}-${rand}`;
  };

  const handleCopyCode = async () => {
    if (!createdTicketCode) return;
    try {
      await navigator.clipboard.writeText(createdTicketCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg("");

    if (!assetCode.trim() || !description.trim() || !reporterName.trim() || !contactInfo.trim()) {
      setErrorMsg("กรุณากรอกข้อมูลที่มีเครื่องหมาย * ให้ครบถ้วนครับ");
      return;
    }

    setSubmitting(true);
    try {
      let uploadedImageUrl = null;

      if (imageFile) {
        const ext = imageFile.name.split(".").pop()?.toLowerCase() || "jpg";
        const filePath = `tickets/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;

        const { error: uploadError } = await supabase.storage
          .from("repair-images")
          .upload(filePath, imageFile, {
            cacheControl: "3600",
            upsert: false,
          });

        if (uploadError) throw uploadError;

        const { data: publicUrlData } = supabase.storage
          .from("repair-images")
          .getPublicUrl(filePath);

        uploadedImageUrl = publicUrlData?.publicUrl || null;
      }

      const ticketCode = generateTicketCode();

      const { error: insertError } = await supabase.from("tickets").insert([
        {
          ticket_code: ticketCode,
          asset_code: assetCode.trim(),
          category,
          description: description.trim(),
          reporter_name: reporterName.trim(),
          contact: contactInfo.trim(),
          contact_info: contactInfo.trim(),
          image_url: uploadedImageUrl,
          status: "รอดำเนินการ",
        },
      ]);

      if (insertError) throw insertError;

      saveTicketCodeToLocal(ticketCode);
      setCopied(false);
      setCreatedTicketCode(ticketCode);
      setAssetCode("");
      setDescription("");
      setReporterName("");
      setContactInfo("");
      handleRemoveImage();
    } catch (err) {
      console.error(err);
      setErrorMsg("เกิดข้อผิดพลาดในการส่งเรื่องแจ้งซ่อม: " + (err.message || "ลองใหม่อีกครั้ง"));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 py-10 px-4">
      <div className="max-w-2xl mx-auto bg-white rounded-2xl shadow-sm border border-slate-100 p-6 sm:p-8">
        <div className="flex items-start gap-3.5 pb-5 border-b border-slate-100">
          <div className="w-11 h-11 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
            <Wrench className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900">
              แจ้งซ่อมคอมพิวเตอร์และครุภัณฑ์ IT
            </h1>
            <p className="text-sm text-slate-500 mt-0.5">
              กรอกข้อมูลอาการเสียเพื่อส่งเรื่องให้เจ้าหน้าที่ฝ่ายโสตฯ / ศูนย์คอมพิวเตอร์
            </p>
          </div>
        </div>

        {createdTicketCode && (
          <div className="mt-5 p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 flex items-start gap-3">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
            <div className="text-sm flex-1">
              <p className="font-semibold">ส่งเรื่องแจ้งซ่อมเรียบร้อยแล้ว!</p>
              <div className="mt-1.5 flex flex-wrap items-center gap-2">
                <span>รหัสใบแจ้งซ่อมของคุณคือ</span>
                <span className="font-mono font-bold underline bg-white/80 px-2 py-0.5 rounded border border-emerald-200">
                  {createdTicketCode}
                </span>
                <button
                  type="button"
                  onClick={handleCopyCode}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-medium transition cursor-pointer"
                >
                  {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  {copied ? "คัดลอกแล้ว" : "คัดลอก"}
                </button>
              </div>
              <p className="mt-2 text-xs text-emerald-700">
                ระบบบันทึกรหัสนี้ไว้ในรายการของฉันบนเบราว์เซอร์นี้แล้ว
              </p>
              <div className="mt-2.5">
                <Link
                  to={`/track?code=${encodeURIComponent(createdTicketCode)}`}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-900 hover:underline"
                >
                  <span>ไปหน้าติดตามสถานะของฉัน</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          </div>
        )}

        {errorMsg && (
          <div className="mt-5 p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">
            {errorMsg}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-5">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              รหัสครุภัณฑ์ <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={assetCode}
              onChange={(e) => setAssetCode(e.target.value)}
              placeholder="เช่น PC-LAB1-01 (หรือสแกน QR CODE ข้างเครื่อง)"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              ประเภทปัญหา
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="ฮาร์ดแวร์ / เปิดไม่ติด / จอฟ้า">ฮาร์ดแวร์ / เปิดไม่ติด / จอฟ้า</option>
              <option value="ซอฟต์แวร์ / ลงโปรแกรม / ระบบปฏิบัติการ">ซอฟต์แวร์ / ลงโปรแกรม / ระบบปฏิบัติการ</option>
              <option value="เครือข่าย / อินเทอร์เน็ต / Wi-Fi">เครือข่าย / อินเทอร์เน็ต / Wi-Fi</option>
              <option value="อุปกรณ์ต่อพ่วง / เครื่องพิมพ์ / โปรเจคเตอร์">อุปกรณ์ต่อพ่วง / เครื่องพิมพ์ / โปรเจคเตอร์</option>
              <option value="อื่นๆ">อื่นๆ</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              รายละเอียดอาการเสียและสถานที่/ห้อง <span className="text-red-500">*</span>
            </label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="ระบุอาการเสียอย่างละเอียด เช่น เครื่องเปิดติดแต่ภาพไม่ขึ้นจอ ห้องปฏิบัติการคอมพิวเตอร์ 2..."
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          {/* ช่องแนบรูปภาพ / ถ่ายภาพอาการเสีย (เพิ่มเติม) */}
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              แนบรูปภาพ / ถ่ายภาพอาการเสีย (เพิ่มเติม)
            </label>

            {!imagePreview ? (
              <label className="flex flex-col items-center justify-center w-full border-2 border-dashed border-slate-300 hover:border-blue-400 hover:bg-blue-50/30 rounded-xl py-6 px-4 cursor-pointer transition">
                <div className="flex items-center gap-2 text-slate-700 font-medium text-sm">
                  <ImagePlus className="w-4 h-4 text-blue-600" />
                  <span>คลิกเพื่ออัปโหลดรูปภาพ หรือ ถ่ายภาพอาการเสีย</span>
                </div>
                <span className="text-xs text-slate-400 mt-1">
                  รองรับไฟล์ JPG, JPEG, PNG (ขนาดไม่เกิน 5MB)
                </span>
                <input
                  type="file"
                  accept="image/jpeg,image/jpg,image/png"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </label>
            ) : (
              <div className="relative rounded-xl border border-slate-200 overflow-hidden bg-slate-50 p-3">
                <button
                  type="button"
                  onClick={handleRemoveImage}
                  className="absolute top-2 right-2 w-7 h-7 rounded-full bg-red-600 text-white flex items-center justify-center shadow hover:bg-red-700"
                  title="ลบรูปภาพ"
                >
                  <X className="w-4 h-4" />
                </button>
                <img
                  src={imagePreview}
                  alt="ตัวอย่างรูปภาพอาการเสีย"
                  className="max-h-60 mx-auto rounded-lg object-contain"
                />
                <p className="text-xs text-slate-500 text-center mt-2 truncate">
                  {imageFile?.name}
                </p>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                ชื่อ-นามสกุล ผู้แจ้ง <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={reporterName}
                onChange={(e) => setReporterName(e.target.value)}
                placeholder="เช่น นายสมชาย ใจดี (ปวส.2)"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                เบอร์โทร / Line ID ติดต่อกลับ <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={contactInfo}
                onChange={(e) => setContactInfo(e.target.value)}
                placeholder="เช่น 08x-xxx-xxxx"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white font-semibold text-sm transition cursor-pointer"
          >
            {submitting ? "กำลังส่งเรื่องและอัปโหลดรูปภาพ..." : "ส่งเรื่องแจ้งซ่อม"}
          </button>
        </form>
      </div>
    </div>
  );
}