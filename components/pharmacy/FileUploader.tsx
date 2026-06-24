"use client";

import { useState, useRef } from "react";

type UploadedFile = {
  id: string;
  fileName: string;
  fileType: string;
  fileSize: number;
  filePath: string;
  parsedData: string;
  createdAt: string;
};

interface Props {
  userId: string;
  transactionId?: string;
  onUpload?: (file: UploadedFile) => void;
}

export default function FileUploader({ userId, transactionId, onUpload }: Props) {
  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploaded, setUploaded] = useState<UploadedFile[]>([]);
  const [error, setError] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  const handleFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setError("");
    setUploading(true);

    for (const file of Array.from(files)) {
      try {
        const fd = new FormData();
        fd.append("userId", userId);
        fd.append("file", file);
        if (transactionId) fd.append("transactionId", transactionId);

        const res = await fetch("/api/pharmacy/upload", { method: "POST", body: fd });
        const data = await res.json();

        if (!res.ok) throw new Error(data.error || "Yükleme başarısız");
        setUploaded((prev) => [...prev, data.file]);
        onUpload?.(data.file);
      } catch (e: any) {
        setError(e.message);
      }
    }
    setUploading(false);
  };

  return (
    <div className="space-y-3">
      <div
        onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => { e.preventDefault(); setDragging(false); handleFiles(e.dataTransfer.files); }}
        onClick={() => inputRef.current?.click()}
        className={`border-2 border-dashed rounded-xl p-6 text-center cursor-pointer transition-all ${
          dragging ? "border-emerald-500 bg-emerald-50" : "border-gray-300 hover:border-emerald-400 hover:bg-gray-50"
        }`}
      >
        <input
          ref={inputRef}
          type="file"
          multiple
          accept=".pdf,.xlsx,.xls,.csv,.png,.jpg,.jpeg"
          className="hidden"
          onChange={(e) => handleFiles(e.target.files)}
        />
        <div className="text-3xl mb-2">{uploading ? "⏳" : "📎"}</div>
        <p className="text-sm font-semibold text-gray-700">
          {uploading ? "Yükleniyor..." : "Dosya sürükle veya tıkla"}
        </p>
        <p className="text-xs text-gray-400 mt-1">PDF, Excel (.xlsx), CSV, Resim desteklenir</p>
      </div>

      {error && <p className="text-sm text-red-600 bg-red-50 rounded-lg px-3 py-2">{error}</p>}

      {uploaded.length > 0 && (
        <div className="space-y-2">
          {uploaded.map((f) => (
            <div key={f.id} className="flex items-center gap-3 bg-emerald-50 rounded-lg px-3 py-2">
              <span className="text-lg">
                {f.fileType === "pdf" ? "📄" : f.fileType === "xlsx" || f.fileType === "xls" ? "📊" : f.fileType === "csv" ? "📝" : "🖼️"}
              </span>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-gray-800 truncate">{f.fileName}</p>
                <p className="text-xs text-gray-500">{(f.fileSize / 1024).toFixed(1)} KB</p>
              </div>
              <a
                href={f.filePath}
                target="_blank"
                rel="noreferrer"
                className="text-xs text-emerald-600 hover:underline font-medium"
                onClick={(e) => e.stopPropagation()}
              >
                Görüntüle
              </a>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
