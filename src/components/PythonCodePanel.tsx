import {Check, Copy, Download, Terminal} from 'lucide-react';
import {useEffect, useState} from 'react';
import type {PythonBundleFile} from '../types/subscription';

export function PythonCodePanel() {
  const [files, setFiles] = useState<PythonBundleFile[]>([]);
  const [selectedName, setSelectedName] = useState<string>('app.py');
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    fetch('/api/python-files')
      .then((res) => res.json())
      .then((data: {files: PythonBundleFile[]}) => {
        setFiles(data.files || []);
        if (data.files?.length) {
          setSelectedName(data.files[0].filename);
        }
      })
      .finally(() => setLoading(false));
  }, []);

  const currentFile = files.find((f) => f.filename === selectedName) ?? files[0];

  const handleCopy = async () => {
    if (!currentFile) return;
    await navigator.clipboard.writeText(currentFile.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleDownload = (file: PythonBundleFile) => {
    const blob = new Blob([file.content], {type: 'text/plain;charset=utf-8'});
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = file.filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4">
      {/* Quick run instructions */}
      <div className="border border-slate-200 bg-white rounded-lg p-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-bold text-slate-900">Python + Streamlit 로컬 실행 프로젝트</h2>
            <p className="mt-1 text-xs text-slate-600 leading-relaxed">
              현재 웹 대시보드와 동일한 청약홈·LH 청약플러스 실시간 수집 로직을 Python 표준 라이브러리와 Streamlit으로 구현한 코드입니다.
              로컬 PC에서 아래 명령어로 바로 실행할 수 있습니다.
            </p>
          </div>
          <div className="flex items-center gap-2 rounded-md border border-slate-200 bg-slate-950 px-4 py-2.5 text-xs font-mono text-slate-100 shrink-0">
            <Terminal className="h-3.5 w-3.5 text-teal-400 shrink-0" />
            <span>cd python_streamlit && pip install -r requirements.txt && streamlit run app.py</span>
          </div>
        </div>
      </div>

      {/* File explorer + viewer */}
      <div className="grid grid-cols-1 lg:grid-cols-12 border border-slate-200 bg-white rounded-lg overflow-hidden">
        <div className="lg:col-span-3 border-b lg:border-b-0 lg:border-r border-slate-200 bg-slate-50 divide-y divide-slate-200">
          {loading ? (
            <div className="p-4 text-xs text-slate-500">파일 목록을 불러오는 중...</div>
          ) : (
            files.map((file) => {
              const active = file.filename === currentFile?.filename;
              return (
                <button
                  key={file.filename}
                  type="button"
                  onClick={() => setSelectedName(file.filename)}
                  className={`w-full text-left px-4 py-3.5 transition-colors cursor-pointer ${
                    active ? 'bg-white text-blue-700 font-semibold' : 'text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <div className="font-mono text-xs">{file.filename}</div>
                  <div className="mt-1 text-[11px] font-normal text-slate-500 line-clamp-2">
                    {file.description}
                  </div>
                </button>
              );
            })
          )}
        </div>

        <div className="lg:col-span-9 flex flex-col">
          {currentFile && (
            <>
              <div className="flex items-center justify-between gap-3 border-b border-slate-200 bg-white px-5 py-3">
                <div className="min-w-0">
                  <span className="font-mono text-xs font-bold text-slate-900">{currentFile.filename}</span>
                  <span className="ml-2 text-xs text-slate-500 hidden sm:inline">
                    {currentFile.description}
                  </span>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={handleCopy}
                    className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                  >
                    {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                    {copied ? '복사됨' : '복사'}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDownload(currentFile)}
                    className="inline-flex items-center gap-1.5 rounded-md bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 cursor-pointer"
                  >
                    <Download className="h-3.5 w-3.5" />
                    파일 저장
                  </button>
                </div>
              </div>

              <pre className="max-h-[620px] overflow-auto bg-slate-950 p-5 text-xs leading-relaxed text-slate-100 font-mono">
                <code>{currentFile.content}</code>
              </pre>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
