import { useCallback, useState } from 'react';

export default function FileUploader({ onFile, accept = '.pdf', label = 'Upload PDF' }) {
  const [dragging, setDragging] = useState(false);
  const [fileName, setFileName] = useState('');

  const handleFile = (file) => {
    if (!file) return;
    setFileName(file.name);
    onFile(file);
  };

  const onDrop = useCallback(
    (e) => {
      e.preventDefault();
      setDragging(false);
      const file = e.dataTransfer.files[0];
      handleFile(file);
    },
    [onFile]
  );

  const onDragOver = (e) => {
    e.preventDefault();
    setDragging(true);
  };

  const onDragLeave = () => setDragging(false);

  return (
    <div
      onDrop={onDrop}
      onDragOver={onDragOver}
      onDragLeave={onDragLeave}
      className={`relative border-2 border-dashed rounded-xl p-8 text-center transition-all duration-200 cursor-pointer ${
        dragging
          ? 'border-indigo-500 bg-indigo-500/10'
          : fileName
          ? 'border-emerald-500/50 bg-emerald-500/5'
          : 'border-slate-700 hover:border-slate-500 hover:bg-white/[0.02]'
      }`}
      onClick={() => document.getElementById('file-input-hidden').click()}
    >
      <input
        id="file-input-hidden"
        type="file"
        accept={accept}
        className="hidden"
        onChange={(e) => handleFile(e.target.files[0])}
      />

      {fileName ? (
        <>
          <div className="w-10 h-10 mx-auto mb-3 rounded-full bg-emerald-500/20 flex items-center justify-center text-xl">
            ✓
          </div>
          <p className="text-emerald-400 font-medium text-sm">{fileName}</p>
          <p className="text-slate-500 text-xs mt-1">Click to change file</p>
        </>
      ) : (
        <>
          <div className="w-10 h-10 mx-auto mb-3 rounded-full bg-slate-800 flex items-center justify-center text-xl">
            ↑
          </div>
          <p className="text-slate-300 font-medium text-sm">{label}</p>
          <p className="text-slate-500 text-xs mt-1">Drag & drop or click to browse · PDF only · Max 20MB</p>
        </>
      )}
    </div>
  );
}
