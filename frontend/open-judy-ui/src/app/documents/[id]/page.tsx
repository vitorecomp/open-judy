'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import { JudicialDocument, Case } from '@/lib/types';
import {
  ArrowLeft,
  FileText,
  Download,
  ExternalLink,
  Trash2,
  ShieldCheck,
  Layers,
  Search,
  Copy,
  Check,
  Save,
  Eye,
  AlignLeft,
} from 'lucide-react';

function formatFileSize(bytes?: number | null): string {
  if (!bytes || bytes <= 0) return '—';
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  return `${(kb / 1024).toFixed(2)} MB`;
}

function formatDateTime(iso?: string | null): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return `${d.toLocaleDateString('pt-BR')} às ${d.toLocaleTimeString('pt-BR')}`;
}

export default function DocumentDetailPage() {
  const params = useParams();
  const router = useRouter();
  const docId = (params?.id as string) || '';

  const [doc, setDoc] = useState<JudicialDocument | null>(null);
  const [availableCases, setAvailableCases] = useState<Case[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Viewer tab: 'PDF' | 'TEXT'
  const [viewerTab, setViewerTab] = useState<'PDF' | 'TEXT'>('PDF');
  const [inDocQuery, setInDocQuery] = useState('');
  const [copiedHash, setCopiedHash] = useState(false);

  // Editable metadata & optional Process link (1 Processo -> N Documentos)
  const [editTitle, setEditTitle] = useState('');
  const [editType, setEditType] = useState('DOCUMENTO PDF');
  const [editDescription, setEditDescription] = useState('');
  const [linkCaseId, setLinkCaseId] = useState('');
  const [linkCaseNumber, setLinkCaseNumber] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);

  const loadDocument = useCallback(async () => {
    if (!docId) return;
    setLoading(true);
    setError(null);
    try {
      const loaded = await api.getDocument(docId);
      setDoc(loaded);
      setEditTitle(loaded.title || '');
      setEditType(loaded.documentType || 'DOCUMENTO PDF');
      setEditDescription(loaded.description || '');
      setLinkCaseId(loaded.caseId || '');
      setLinkCaseNumber(loaded.caseNumber || '');
    } catch (e: any) {
      setError(e?.message || 'Documento não encontrado.');
    } finally {
      setLoading(false);
    }
  }, [docId]);

  useEffect(() => {
    loadDocument();
    api
      .listCases()
      .then((list) => setAvailableCases(Array.isArray(list) ? list : []))
      .catch(() => setAvailableCases([]));
  }, [loadDocument]);

  const handleCopyHash = () => {
    if (!doc?.sha256Hash) return;
    navigator.clipboard.writeText(doc.sha256Hash);
    setCopiedHash(true);
    setTimeout(() => setCopiedHash(false), 2000);
  };

  const handleSaveMetadata = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!doc) return;
    setIsSaving(true);
    setSaveMessage(null);
    try {
      const updated = await api.updateDocument(doc.id, {
        title: editTitle.trim() || doc.title,
        documentType: editType,
        description: editDescription.trim() || null,
        caseId: linkCaseId.trim() || null,
        caseNumber: linkCaseNumber.trim() || null,
      });
      setDoc(updated);
      setSaveMessage('Metadados e vínculo processual atualizados com sucesso!');
      setTimeout(() => setSaveMessage(null), 2500);
    } catch (err: any) {
      setSaveMessage(err?.message || 'Erro ao salvar alterações.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleUnlinkProcess = async () => {
    if (!doc) return;
    setLinkCaseId('');
    setLinkCaseNumber('');
    setIsSaving(true);
    try {
      const updated = await api.updateDocument(doc.id, {
        title: editTitle.trim() || doc.title,
        documentType: editType,
        description: editDescription.trim() || null,
        caseId: null,
        caseNumber: null,
      });
      setDoc(updated);
      setSaveMessage('Vínculo processual removido (documento sem processo).');
      setTimeout(() => setSaveMessage(null), 2500);
    } catch (_) {} finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!doc) return;
    const ok = await api.deleteDocument(doc.id);
    if (ok) {
      router.push('/documents');
    }
  };

  const renderHighlightedContent = () => {
    const raw =
      doc?.contentText ||
      doc?.description ||
      'Nenhum conteúdo textual extraído disponível para este PDF.';
    const q = inDocQuery.trim();
    if (!q) return raw;
    const escaped = q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(`(${escaped})`, 'gi');
    const parts = raw.split(regex);
    return parts.map((part, idx) =>
      regex.test(part) ? (
        <mark
          key={idx}
          className="bg-amber-400/30 text-amber-200 font-bold px-1 rounded"
        >
          {part}
        </mark>
      ) : (
        <React.Fragment key={idx}>{part}</React.Fragment>
      )
    );
  };

  if (loading) {
    return (
      <div className="w-full flex-1 flex items-center justify-center p-12 text-xs text-dark-muted">
        Carregando detalhes do documento PDF...
      </div>
    );
  }

  if (error || !doc) {
    return (
      <div className="w-full flex-1 flex flex-col items-center justify-center p-12 text-center space-y-4">
        <div className="w-12 h-12 rounded-xl bg-crimson/10 border border-crimson/30 text-crimson flex items-center justify-center">
          <FileText className="w-6 h-6" />
        </div>
        <h2 className="text-base font-bold text-white">
          {error || 'Documento PDF não encontrado'}
        </h2>
        <Link
          href="/documents"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-crimson hover:bg-crimson-dark text-white text-xs font-semibold transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Voltar para Documentos</span>
        </Link>
      </div>
    );
  }

  const fileUrl = api.getDocumentFileUrl(doc.id);
  const downloadUrl = api.getDocumentDownloadUrl(doc.id);

  return (
    <div className="w-full flex-1 flex flex-col space-y-5 animate-in fade-in">
      {/* ========================================================================= */}
      {/* Top Document Header Bar */}
      {/* ========================================================================= */}
      <div className="bg-dark-card border border-dark-border rounded-lg p-5 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-start gap-3 min-w-0">
          <Link
            href="/documents"
            className="p-2 rounded-lg bg-dark-input hover:bg-dark-pill border border-dark-border text-dark-muted hover:text-white transition-colors shrink-0 mt-0.5"
            title="Voltar para a lista de documentos"
            aria-label="Voltar para Documentos"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>

          <div className="space-y-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap text-[11px] font-mono">
              <span className="px-2 py-0.5 rounded bg-crimson/15 text-crimson border border-crimson/30 font-bold">
                PDF • {doc.documentType}
              </span>
              <span className="px-2 py-0.5 rounded status-badge-success border font-bold">
                {doc.status || 'INDEXADO'}
              </span>
              <span className="text-dark-muted">
                {doc.pageCount || 1} pág(s) • {formatFileSize(doc.fileSize)}
              </span>
              {doc.caseNumber ? (
                <span className="text-amber-300 font-semibold">
                  Processo: {doc.caseNumber}
                </span>
              ) : (
                <span className="text-dark-muted">
                  Sem processo vinculado (Opcional)
                </span>
              )}
            </div>

            <h1 className="text-lg sm:text-xl font-bold text-white font-serif truncate">
              {doc.title}
            </h1>

            <p className="text-xs font-mono text-dark-muted truncate">
              Arquivo: {doc.filename} • Incluído em {formatDateTime(doc.createdAt)}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap shrink-0">
          <a
            href={fileUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-dark-input hover:bg-dark-pill border border-dark-border text-xs font-semibold text-slate-200 hover:text-white transition-colors"
          >
            <ExternalLink className="w-3.5 h-3.5 text-crimson" />
            <span>Abrir PDF em Nova Aba</span>
          </a>

          <a
            href={downloadUrl}
            download={doc.filename}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-crimson hover:bg-crimson-dark text-xs font-semibold text-white transition-colors shadow-sm"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Baixar PDF</span>
          </a>

          <button
            type="button"
            onClick={handleDelete}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-dark-input hover:bg-dark-pill border border-dark-border text-xs font-semibold text-dark-muted hover:text-rose-400 transition-colors"
            title="Excluir documento"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Excluir</span>
          </button>
        </div>
      </div>

      {saveMessage && (
        <div className="p-3 rounded-lg status-badge-success border text-xs font-semibold flex items-center justify-between">
          <span>{saveMessage}</span>
          <button
            type="button"
            onClick={() => setSaveMessage(null)}
            className="text-[11px] underline"
          >
            Fechar
          </button>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 2-Column Workspace: PDF/Text Viewer (8 cols) + Metadata & Process Link (4 cols) */}
      {/* ========================================================================= */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left: Embedded PDF Viewer & Extracted Full-Text Tab (8/12) */}
        <div className="lg:col-span-8 bg-dark-card border border-dark-border rounded-lg overflow-hidden shadow-sm flex flex-col">
          <div className="p-3 border-b border-dark-border bg-dark-bg/50 flex items-center justify-between gap-3 flex-wrap">
            <div className="flex items-center gap-1.5 bg-dark-input p-1 rounded-lg border border-dark-border">
              <button
                type="button"
                onClick={() => setViewerTab('PDF')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-colors ${
                  viewerTab === 'PDF'
                    ? 'bg-crimson text-white shadow-sm'
                    : 'text-dark-muted hover:text-white'
                }`}
              >
                <Eye className="w-3.5 h-3.5" />
                <span>Visualizador do PDF</span>
              </button>
              <button
                type="button"
                onClick={() => setViewerTab('TEXT')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-colors ${
                  viewerTab === 'TEXT'
                    ? 'bg-crimson text-white shadow-sm'
                    : 'text-dark-muted hover:text-white'
                }`}
              >
                <AlignLeft className="w-3.5 h-3.5" />
                <span>Texto Extraído &amp; Indexado</span>
              </button>
            </div>

            {viewerTab === 'TEXT' && (
              <div className="relative flex-1 max-w-xs">
                <Search className="w-3.5 h-3.5 text-dark-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={inDocQuery}
                  onChange={(e) => setInDocQuery(e.target.value)}
                  placeholder="Localizar termo no texto extraído..."
                  className="w-full pl-8 pr-3 py-1.5 bg-dark-input border border-dark-border rounded-lg text-xs text-white placeholder-dark-muted focus:outline-none focus:border-crimson"
                />
              </div>
            )}
          </div>

          {viewerTab === 'PDF' ? (
            <iframe
              src={fileUrl}
              title={doc.title}
              className="w-full h-[720px] bg-dark-bg border-0"
            />
          ) : (
            <div className="p-6 max-h-[720px] overflow-y-auto bg-dark-bg/40 font-mono text-xs text-slate-200 whitespace-pre-wrap leading-relaxed">
              {renderHighlightedContent()}
            </div>
          )}
        </div>

        {/* Right: Process Link (Optional) & Digital Custody Metadata (4/12) */}
        <div className="lg:col-span-4 space-y-5">
          {/* Card 1: Optional Process Relationship (1 Processo -> N Documentos) */}
          <div className="bg-dark-card border border-dark-border rounded-lg p-4 shadow-sm space-y-3">
            <div className="flex items-center justify-between border-b border-dark-border pb-2.5">
              <div className="flex items-center gap-2">
                <Layers className="w-4 h-4 text-crimson" />
                <h2 className="text-xs font-bold uppercase tracking-wider text-white font-mono">
                  Vínculo com Processo (Opcional)
                </h2>
              </div>
              {doc.caseNumber && doc.caseId && (
                <Link
                  href={`/cases/${doc.caseId}`}
                  className="text-[11px] font-semibold text-crimson hover:underline"
                >
                  Abrir Autos →
                </Link>
              )}
            </div>

            <p className="text-[11px] text-dark-muted leading-relaxed">
              Um documento PDF pode existir de forma autônoma no acervo ou ser vinculado a um processo judicial (1 Processo → N Documentos).
            </p>

            <div className="space-y-2 text-xs">
              <div>
                <label className="block text-[11px] text-slate-300 font-semibold mb-1">
                  Processo Vinculado (Processos Cadastrados)
                </label>
                <select
                  value={linkCaseId}
                  onChange={(e) => {
                    const val = e.target.value;
                    setLinkCaseId(val);
                    if (!val) {
                      setLinkCaseNumber('');
                    } else {
                      const found = availableCases.find((c) => c.id === val);
                      if (found) setLinkCaseNumber(found.caseNumber || '');
                    }
                  }}
                  aria-label="Selecionar processo vinculado"
                  className="w-full bg-dark-input border border-dark-border rounded-lg px-3 py-2 text-white focus:outline-none focus:border-crimson transition-colors"
                >
                  <option value="">Sem processo vinculado (Opcional)</option>
                  {availableCases.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.caseNumber} {c.subject ? `— ${c.subject}` : ''}
                    </option>
                  ))}
                </select>
                {availableCases.length === 0 && (
                  <p className="text-[11px] text-dark-muted mt-1">
                    Nenhum processo cadastrado no momento.
                  </p>
                )}
              </div>

              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  disabled={isSaving}
                  onClick={() => handleSaveMetadata()}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-crimson hover:bg-crimson-dark text-white text-xs font-semibold transition-colors"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>{isSaving ? 'Salvando...' : 'Salvar Vínculo'}</span>
                </button>
                {doc.caseNumber && (
                  <button
                    type="button"
                    disabled={isSaving}
                    onClick={handleUnlinkProcess}
                    className="px-3 py-2 rounded-lg bg-dark-input hover:bg-dark-pill border border-dark-border text-xs text-dark-muted hover:text-white transition-colors"
                  >
                    Desvincular
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Card 2: Document Metadata & SHA-256 Digital Custody */}
          <form
            onSubmit={handleSaveMetadata}
            className="bg-dark-card border border-dark-border rounded-lg p-4 shadow-sm space-y-3 text-xs"
          >
            <div className="flex items-center gap-2 border-b border-dark-border pb-2.5">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              <h2 className="text-xs font-bold uppercase tracking-wider text-white font-mono">
                Metadados &amp; Custódia SHA-256
              </h2>
            </div>

            <div>
              <label className="block text-[11px] text-slate-300 font-semibold mb-1">
                Título do Documento
              </label>
              <input
                type="text"
                value={editTitle}
                onChange={(e) => setEditTitle(e.target.value)}
                className="w-full bg-dark-input border border-dark-border rounded-lg px-3 py-2 text-white focus:outline-none focus:border-crimson"
              />
            </div>

            <div>
              <label className="block text-[11px] text-slate-300 font-semibold mb-1">
                Classificação Documental
              </label>
              <input
                type="text"
                value={editType}
                onChange={(e) => setEditType(e.target.value)}
                className="w-full bg-dark-input border border-dark-border rounded-lg px-3 py-2 text-white font-mono focus:outline-none focus:border-crimson"
              />
            </div>

            <div>
              <label className="block text-[11px] text-slate-300 font-semibold mb-1">
                Resumo / Observações
              </label>
              <textarea
                rows={3}
                value={editDescription}
                onChange={(e) => setEditDescription(e.target.value)}
                placeholder="Sem descrição complementar..."
                className="w-full bg-dark-input border border-dark-border rounded-lg px-3 py-2 text-white placeholder-dark-muted focus:outline-none focus:border-crimson"
              />
            </div>

            <div className="pt-2 border-t border-dark-border/60 space-y-2 text-[11px] font-mono">
              <div className="flex justify-between gap-2">
                <span className="text-dark-muted">ID do Documento:</span>
                <span className="text-slate-200 truncate max-w-[180px]">
                  {doc.id}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-dark-muted">Arquivo Original:</span>
                <span className="text-slate-200 truncate max-w-[180px]">
                  {doc.filename}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-dark-muted">Páginas / Tamanho:</span>
                <span className="text-slate-200">
                  {doc.pageCount || 1} pág(s) • {formatFileSize(doc.fileSize)}
                </span>
              </div>
              {doc.sha256Hash && (
                <div className="space-y-1 pt-1">
                  <div className="flex items-center justify-between">
                    <span className="text-dark-muted">Hash SHA-256:</span>
                    <button
                      type="button"
                      onClick={handleCopyHash}
                      className="inline-flex items-center gap-1 text-emerald-400 hover:underline"
                    >
                      {copiedHash ? (
                        <>
                          <Check className="w-3 h-3" />
                          <span>Copiado</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3" />
                          <span>Copiar</span>
                        </>
                      )}
                    </button>
                  </div>
                  <div className="p-2 rounded bg-dark-bg border border-dark-border text-emerald-300 break-all text-[11px]">
                    {doc.sha256Hash}
                  </div>
                </div>
              )}
            </div>

            <button
              type="submit"
              disabled={isSaving}
              className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-crimson hover:bg-crimson-dark text-white text-xs font-semibold transition-colors"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{isSaving ? 'Salvando...' : 'Atualizar Metadados'}</span>
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
