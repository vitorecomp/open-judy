'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import { JudicialDocument, Case } from '@/lib/types';
import {
  FileText,
  Search,
  Plus,
  Upload,
  Table2,
  Globe,
  ExternalLink,
  Trash2,
  Eye,
  X,
  CheckCircle2,
  ShieldCheck,
  Layers,
  Calendar,
  Hash,
  Sparkles,
  Download,
  ArrowRight,
  AlertCircle,
} from 'lucide-react';

const DOCUMENT_TYPE_OPTIONS = [
  { id: 'ALL', label: 'Todos os Tipos' },
  { id: 'DOCUMENTO PDF', label: 'Documento PDF' },
  { id: 'PETICAO_INICIAL', label: 'Petição Inicial' },
  { id: 'CONTESTACAO', label: 'Contestação' },
  { id: 'LAUDO_PERICIAL', label: 'Laudo Pericial' },
  { id: 'SENTENCA', label: 'Sentença / Acórdão' },
  { id: 'DECISAO', label: 'Decisão / Despacho' },
  { id: 'ATA_AUDIENCIA', label: 'Termo de Audiência' },
  { id: 'PROVA_DOCUMENTAL', label: 'Prova Documental' },
];

function formatFileSize(bytes?: number | null): string {
  if (!bytes || bytes <= 0) return '—';
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  return `${(kb / 1024).toFixed(2)} MB`;
}

function formatDate(iso?: string | null): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}

function buildHighlightedSnippet(
  doc: JudicialDocument,
  query: string
): React.ReactNode {
  const rawSnippet =
    doc.searchSnippet ||
    doc.contentText ||
    doc.description ||
    `Documento PDF "${doc.title}" (${doc.filename}) custodiado e indexado no acervo eletrônico do tribunal.`;

  const cleanText = rawSnippet.replace(/\s+/g, ' ').trim();
  const q = query.trim();
  if (!q) {
    return cleanText.length > 280 ? `${cleanText.slice(0, 280)}...` : cleanText;
  }

  const lowerText = cleanText.toLowerCase();
  const lowerQ = q.toLowerCase();
  const matchIdx = lowerText.indexOf(lowerQ);

  let windowText = cleanText;
  if (matchIdx > 90) {
    const start = Math.max(0, matchIdx - 70);
    const end = Math.min(cleanText.length, matchIdx + q.length + 190);
    windowText = `${start > 0 ? '...' : ''}${cleanText.slice(start, end)}${
      end < cleanText.length ? '...' : ''
    }`;
  } else if (cleanText.length > 280) {
    windowText = `${cleanText.slice(0, 280)}...`;
  }

  const terms = q
    .split(/\s+/)
    .map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
    .filter((t) => t.length >= 2);

  if (terms.length === 0) return windowText;

  const regex = new RegExp(`(${terms.join('|')})`, 'gi');
  const parts = windowText.split(regex);

  return parts.map((part, idx) =>
    regex.test(part) ? (
      <mark
        key={idx}
        className="bg-amber-400/25 text-amber-200 font-semibold px-1 rounded"
      >
        {part}
      </mark>
    ) : (
      <React.Fragment key={idx}>{part}</React.Fragment>
    )
  );
}

export default function DocumentsPage() {
  const router = useRouter();
  const [documents, setDocuments] = useState<JudicialDocument[]>([]);
  const [availableCases, setAvailableCases] = useState<Case[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedType, setSelectedType] = useState('ALL');
  const [viewMode, setViewMode] = useState<'TABLE' | 'GOOGLE'>('TABLE');

  // Upload PDF Modal state
  const [isUploadOpen, setIsUploadOpen] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [title, setTitle] = useState('');
  const [documentType, setDocumentType] = useState('DOCUMENTO PDF');
  const [description, setDescription] = useState('');
  const [selectedCaseId, setSelectedCaseId] = useState('');
  const [caseNumber, setCaseNumber] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const loadDocuments = useCallback(
    async (qVal?: string, typeVal?: string) => {
      setLoading(true);
      try {
        const list = await api.getDocuments({
          q: qVal !== undefined ? qVal : searchQuery,
          documentType: typeVal !== undefined ? typeVal : selectedType,
        });
        setDocuments(list);
      } catch (_) {
        setDocuments([]);
      } finally {
        setLoading(false);
      }
    },
    [searchQuery, selectedType]
  );

  useEffect(() => {
    let initialQ = '';
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const qParam = params.get('search') || params.get('q');
      if (qParam) {
        initialQ = qParam;
        setSearchQuery(qParam);
        setViewMode('GOOGLE');
      }
    }
    loadDocuments(initialQ, 'ALL');
    api
      .listCases()
      .then((list) => setAvailableCases(Array.isArray(list) ? list : []))
      .catch(() => setAvailableCases([]));
  }, [loadDocuments]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadDocuments(searchQuery, selectedType);
    }, 180);
    return () => clearTimeout(timer);
  }, [searchQuery, selectedType, loadDocuments]);

  useEffect(() => {
    if (!isUploadOpen) return;
    api
      .listCases()
      .then((list) => setAvailableCases(Array.isArray(list) ? list : []))
      .catch(() => setAvailableCases([]));
  }, [isUploadOpen]);

  const handleSelectFile = (file: File) => {
    setSelectedFile(file);
    setUploadError(null);
    if (!title.trim()) {
      const baseName = file.name.replace(/\.pdf$/i, '').replace(/[_-]+/g, ' ');
      setTitle(baseName);
    }
  };

  const handleSelectCase = (caseIdVal: string) => {
    setSelectedCaseId(caseIdVal);
    if (!caseIdVal) {
      setCaseNumber('');
      return;
    }
    const found = availableCases.find((c) => c.id === caseIdVal);
    if (found) {
      setCaseNumber(found.caseNumber || '');
    }
  };

  const handleUploadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFile) {
      setUploadError('Selecione um arquivo PDF para enviar.');
      return;
    }
    setIsUploading(true);
    setUploadError(null);
    try {
      const formData = new FormData();
      formData.append('file', selectedFile);
      formData.append(
        'title',
        title.trim() || selectedFile.name.replace(/\.pdf$/i, '')
      );
      formData.append('documentType', documentType);
      if (description.trim()) {
        formData.append('description', description.trim());
      }
      if (selectedCaseId.trim()) {
        formData.append('caseId', selectedCaseId.trim());
      }
      if (caseNumber.trim()) {
        formData.append('caseNumber', caseNumber.trim());
      }

      const created = await api.uploadDocument(formData);
      setIsUploadOpen(false);
      setSelectedFile(null);
      setTitle('');
      setDescription('');
      setSelectedCaseId('');
      setCaseNumber('');
      await loadDocuments(searchQuery, selectedType);
      if (created?.id) {
        router.push(`/documents/${created.id}`);
      }
    } catch (err: any) {
      setUploadError(err?.message || 'Falha ao enviar documento PDF.');
    } finally {
      setIsUploading(false);
    }
  };

  const handleDeleteDocument = async (id: string, docTitle: string) => {
    try {
      const ok = await api.deleteDocument(id);
      if (ok) {
        setDocuments((prev) => prev.filter((d) => d.id !== id));
      }
    } catch (_) {}
  };

  const filteredDocuments = documents.filter((d) => {
    const matchesType =
      selectedType === 'ALL' ||
      (d.documentType || '').toUpperCase() === selectedType.toUpperCase();
    const q = searchQuery.trim().toLowerCase();
    if (!q) return matchesType;
    const inTitle = (d.title || '').toLowerCase().includes(q);
    const inFile = (d.filename || '').toLowerCase().includes(q);
    const inText = (d.contentText || '').toLowerCase().includes(q);
    const inSnippet = (d.searchSnippet || '').toLowerCase().includes(q);
    const inDesc = (d.description || '').toLowerCase().includes(q);
    const inCase = (d.caseNumber || '').toLowerCase().includes(q);
    const inHash = (d.sha256Hash || '').toLowerCase().includes(q);
    return (
      matchesType &&
      (inTitle || inFile || inText || inSnippet || inDesc || inCase || inHash)
    );
  });

  const totalPagesCount = documents.reduce(
    (acc, d) => acc + (d.pageCount || 1),
    0
  );
  const linkedCasesCount = documents.filter((d) => Boolean(d.caseNumber)).length;

  return (
    <div className="w-full flex-1 flex flex-col space-y-6 animate-in fade-in">
      {/* ========================================================================= */}
      {/* Institutional Header Card */}
      {/* ========================================================================= */}
      <div className="bg-dark-card border border-dark-border rounded-lg p-5 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1 max-w-2xl">
          <div className="flex items-center gap-2 text-xs text-dark-muted">
            <Link href="/" className="hover:text-white transition-colors">
              Gabinete &amp; Expediente
            </Link>
            <span>/</span>
            <span className="text-white font-semibold">
              Documentos (document-service :8092)
            </span>
          </div>

          <h1 className="text-xl sm:text-2xl font-bold text-white tracking-tight flex items-center gap-2.5 font-serif">
            <FileText className="w-6 h-6 text-crimson" />
            <span>Acervo de Documentos Judiciais Digitais (PDF)</span>
          </h1>

          <p className="text-xs text-dark-muted leading-relaxed">
            Custódia digital com hash SHA-256, extração textual automática, pesquisa estilo Google e vínculo opcional a processos judiciais (1 Processo → N Documentos).
          </p>
        </div>

        <div className="flex items-center gap-3 flex-wrap">
          <div className="px-3.5 py-2 rounded-lg bg-dark-input border border-dark-border">
            <div className="text-[11px] text-dark-muted font-medium">
              Documentos PDF
            </div>
            <div className="text-sm font-bold text-white font-mono tabular-nums">
              {documents.length} {documents.length === 1 ? 'Arquivo' : 'Arquivos'}
            </div>
          </div>

          <div className="px-3.5 py-2 rounded-lg bg-dark-input border border-dark-border">
            <div className="text-[11px] text-dark-muted font-medium">
              Páginas Indexadas
            </div>
            <div className="text-sm font-bold text-emerald-400 font-mono tabular-nums">
              {totalPagesCount} págs
            </div>
          </div>

          <div className="px-3.5 py-2 rounded-lg bg-dark-input border border-dark-border">
            <div className="text-[11px] text-dark-muted font-medium">
              Com Processo Vinculado
            </div>
            <div className="text-sm font-bold text-amber-300 font-mono tabular-nums">
              {linkedCasesCount} / {documents.length}
            </div>
          </div>

          <button
            type="button"
            onClick={() => setIsUploadOpen(true)}
            className="flex items-center gap-2 px-4 py-2 rounded-lg bg-crimson hover:bg-crimson-dark text-white text-xs font-semibold transition-colors shadow-sm min-h-[38px]"
          >
            <Plus className="w-4 h-4" />
            <span>Adicionar Documento (PDF)</span>
          </button>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* Search Bar, Document Type Filter & View Mode Toggle (Tabela vs Google) */}
      {/* ========================================================================= */}
      <div className="bg-dark-card border border-dark-border rounded-lg p-4 space-y-3 shadow-sm">
        <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
          {/* Search Input */}
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-crimson absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                if (e.target.value.trim().length > 0 && viewMode === 'TABLE') {
                  // Keep user's selected mode, or let them switch freely
                }
              }}
              placeholder="Pesquisar no acervo de documentos PDF (título, conteúdo extraído do PDF, SHA-256 ou nº do processo)..."
              className="w-full pl-10 pr-9 py-2 bg-dark-input border border-dark-border rounded-lg text-xs text-white placeholder-dark-muted focus:outline-none focus:border-crimson transition-colors"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded text-dark-muted hover:text-white"
                title="Limpar pesquisa"
                aria-label="Limpar pesquisa"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* View Mode Switcher: Tabela vs Busca Estilo Google */}
          <div className="flex items-center gap-1.5 bg-dark-input p-1 rounded-lg border border-dark-border shrink-0">
            <button
              type="button"
              onClick={() => setViewMode('TABLE')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-colors ${
                viewMode === 'TABLE'
                  ? 'bg-crimson text-white shadow-sm'
                  : 'text-dark-muted hover:text-white'
              }`}
            >
              <Table2 className="w-3.5 h-3.5" />
              <span>Tabela</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('GOOGLE')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-colors ${
                viewMode === 'GOOGLE'
                  ? 'bg-crimson text-white shadow-sm'
                  : 'text-dark-muted hover:text-white'
              }`}
            >
              <Globe className="w-3.5 h-3.5" />
              <span>Busca Estilo Google</span>
            </button>
          </div>
        </div>

        {/* Document Type Filter Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pt-1">
          {DOCUMENT_TYPE_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setSelectedType(opt.id)}
              className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors whitespace-nowrap border ${
                selectedType === opt.id
                  ? 'bg-crimson/20 text-white border-crimson/50'
                  : 'bg-dark-input text-dark-muted hover:text-white border-dark-border'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* ========================================================================= */}
      {/* Main Content: Empty State / Table View / Google-Style Search View */}
      {/* ========================================================================= */}
      {loading ? (
        <div className="bg-dark-card border border-dark-border rounded-lg p-12 text-center text-xs text-dark-muted">
          Carregando documentos do microserviço <code>document-service</code>...
        </div>
      ) : filteredDocuments.length === 0 ? (
        <div className="bg-dark-card border border-dark-border rounded-lg p-12 text-center space-y-3">
          <div className="w-12 h-12 rounded-xl bg-crimson/10 border border-crimson/30 text-crimson flex items-center justify-center mx-auto">
            <FileText className="w-6 h-6" />
          </div>
          <h3 className="text-sm font-bold text-white">
            {searchQuery
              ? `Nenhum documento PDF encontrado para "${searchQuery}"`
              : 'Nenhum documento PDF cadastrado no acervo'}
          </h3>
          <p className="text-xs text-dark-muted max-w-md mx-auto">
            Envie um arquivo PDF para indexação automática do texto, geração de hash SHA-256 e consulta em tabela ou busca estilo Google. O vínculo com um processo é opcional.
          </p>
          <div className="pt-2">
            <button
              type="button"
              onClick={() => setIsUploadOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-crimson hover:bg-crimson-dark text-white text-xs font-semibold transition-colors"
            >
              <Upload className="w-4 h-4" />
              <span>Enviar Primeiro Documento PDF</span>
            </button>
          </div>
        </div>
      ) : viewMode === 'TABLE' ? (
        /* ===================================================================== */
        /* 1. TABLE VIEW (Visualização em Tabela) */
        /* ===================================================================== */
        <div className="bg-dark-card border border-dark-border rounded-lg overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="text-[11px] font-mono uppercase text-dark-muted border-b border-dark-border bg-dark-bg/40">
                  <th className="py-3 px-4 font-semibold">Documento PDF</th>
                  <th className="py-3 px-4 font-semibold">Tipo</th>
                  <th className="py-3 px-4 font-semibold">
                    Processo Vinculado (Opcional)
                  </th>
                  <th className="py-3 px-4 font-semibold">Páginas / Tamanho</th>
                  <th className="py-3 px-4 font-semibold">Hash SHA-256</th>
                  <th className="py-3 px-4 font-semibold">Inclusão</th>
                  <th className="py-3 px-4 font-semibold text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-dark-border/60 text-xs">
                {filteredDocuments.map((doc) => (
                  <tr
                    key={doc.id}
                    className="group hover:bg-dark-pill/30 transition-colors"
                  >
                    <td className="py-3.5 px-4">
                      <Link
                        href={`/documents/${doc.id}`}
                        className="flex items-start gap-2.5 group-hover:text-crimson transition-colors"
                      >
                        <span className="p-1.5 rounded-md bg-crimson/10 border border-crimson/30 text-crimson shrink-0 mt-0.5">
                          <FileText className="w-4 h-4" />
                        </span>
                        <div className="min-w-0">
                          <span className="font-bold text-white group-hover:text-crimson transition-colors block truncate max-w-xs">
                            {doc.title}
                          </span>
                          <span className="text-[11px] font-mono text-dark-muted block truncate max-w-xs">
                            {doc.filename}
                          </span>
                        </div>
                      </Link>
                    </td>

                    <td className="py-3.5 px-4">
                      <span className="px-2 py-0.5 rounded text-[11px] font-mono font-semibold bg-dark-input border border-dark-border text-slate-200">
                        {doc.documentType}
                      </span>
                    </td>

                    <td className="py-3.5 px-4">
                      {doc.caseNumber ? (
                        doc.caseId ? (
                          <Link
                            href={`/cases/${doc.caseId}`}
                            className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[11px] font-mono font-semibold bg-crimson/15 text-sky-200 border border-crimson/30 hover:bg-crimson/25 transition-colors"
                          >
                            <Layers className="w-3 h-3 text-crimson" />
                            <span>{doc.caseNumber}</span>
                          </Link>
                        ) : (
                          <span className="font-mono text-xs text-white tabular-nums">
                            {doc.caseNumber}
                          </span>
                        )
                      ) : (
                        <span className="text-[11px] font-mono text-dark-muted">
                          Sem processo vinculado
                        </span>
                      )}
                    </td>

                    <td className="py-3.5 px-4 font-mono text-[11px] text-slate-300 tabular-nums">
                      <div>{doc.pageCount || 1} pág(s)</div>
                      <div className="text-dark-muted">
                        {formatFileSize(doc.fileSize)}
                      </div>
                    </td>

                    <td className="py-3.5 px-4 font-mono text-[11px] text-dark-muted">
                      {doc.sha256Hash ? (
                        <span
                          title={`SHA-256: ${doc.sha256Hash}`}
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-dark-input border border-dark-border text-emerald-300"
                        >
                          <ShieldCheck className="w-3 h-3 text-emerald-400 shrink-0" />
                          <span>{doc.sha256Hash.slice(0, 12)}...</span>
                        </span>
                      ) : (
                        '—'
                      )}
                    </td>

                    <td className="py-3.5 px-4 font-mono text-[11px] text-dark-muted tabular-nums">
                      {formatDate(doc.createdAt)}
                    </td>

                    <td className="py-3.5 px-4 text-right">
                      <div className="inline-flex items-center justify-end gap-1.5">
                        <Link
                          href={`/documents/${doc.id}`}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-crimson hover:bg-crimson-dark text-white text-xs font-semibold transition-colors"
                          title="Abrir página de detalhes do documento"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>Detalhes</span>
                        </Link>
                        <a
                          href={api.getDocumentFileUrl(doc.id)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="p-1.5 rounded-md bg-dark-input hover:bg-dark-pill border border-dark-border text-slate-300 hover:text-white transition-colors"
                          title="Abrir PDF em nova aba"
                          aria-label={`Abrir PDF ${doc.title}`}
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                        <button
                          type="button"
                          onClick={() => handleDeleteDocument(doc.id, doc.title)}
                          className="p-1.5 rounded-md bg-dark-input hover:bg-dark-pill border border-dark-border text-dark-muted hover:text-rose-400 transition-colors"
                          title="Excluir documento"
                          aria-label={`Excluir documento ${doc.title}`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        /* ===================================================================== */
        /* 2. GOOGLE-STYLE SEARCH VIEW (Busca Estilo Google) */
        /* ===================================================================== */
        <div className="space-y-4">
          <div className="px-1 flex items-center justify-between text-xs text-dark-muted font-mono">
            <span>
              Aproximadamente <strong>{filteredDocuments.length}</strong>{' '}
              resultado(s) indexado(s) no acervo digital PDF
              {searchQuery.trim() ? ` para "${searchQuery.trim()}"` : ''}
            </span>
            <span>Índice Textual Full-Text • document-service :8092</span>
          </div>

          <div className="space-y-3">
            {filteredDocuments.map((doc) => (
              <div
                key={doc.id}
                className="bg-dark-card border border-dark-border hover:border-crimson/50 rounded-lg p-5 shadow-sm transition-colors space-y-2"
              >
                {/* Google-style URL / Breadcrumb line */}
                <div className="flex items-center justify-between gap-2 flex-wrap text-[11px] font-mono text-dark-muted">
                  <div className="flex items-center gap-1.5 truncate">
                    <span className="px-1.5 py-0.5 rounded bg-crimson/15 text-crimson font-bold border border-crimson/30">
                      PDF
                    </span>
                    <span className="text-emerald-400 truncate">
                      openjudy://acervo/documentos/{doc.filename}
                    </span>
                    <span>•</span>
                    <span>{doc.pageCount || 1} pág(s)</span>
                    <span>•</span>
                    <span>{formatFileSize(doc.fileSize)}</span>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {doc.matchCount && doc.matchCount > 0 ? (
                      <span className="px-2 py-0.5 rounded status-badge-warning border text-[11px] font-bold">
                        {doc.matchCount} ocorrência(s) no PDF
                      </span>
                    ) : null}
                    <span className="px-2 py-0.5 rounded bg-dark-input border border-dark-border text-slate-300">
                      {doc.documentType}
                    </span>
                  </div>
                </div>

                {/* Large Google-style clickable Document Title -> /documents/[id] */}
                <div>
                  <Link
                    href={`/documents/${doc.id}`}
                    className="text-base sm:text-lg font-bold text-sky-400 hover:underline font-serif inline-flex items-center gap-2"
                  >
                    <span>{doc.title}</span>
                    <ArrowRight className="w-4 h-4 text-crimson" />
                  </Link>
                </div>

                {/* Highlighted Text Snippet from PDF Content */}
                <p className="text-xs text-slate-300 leading-relaxed font-sans">
                  <span className="text-dark-muted font-mono mr-1.5">
                    {formatDate(doc.createdAt)} —
                  </span>
                  {buildHighlightedSnippet(doc, searchQuery)}
                </p>

                {/* Bottom Metadata & Quick Links Strip */}
                <div className="pt-2 border-t border-dark-border/60 flex items-center justify-between gap-3 flex-wrap text-[11px]">
                  <div className="flex items-center gap-3 flex-wrap font-mono text-dark-muted">
                    {doc.caseNumber ? (
                      <span className="text-amber-300 font-semibold">
                        Processo vinculado: {doc.caseNumber}
                      </span>
                    ) : (
                      <span>Sem processo vinculado (Opcional)</span>
                    )}
                    {doc.sha256Hash && (
                      <span className="inline-flex items-center gap-1 text-emerald-400">
                        <ShieldCheck className="w-3 h-3" />
                        <span>SHA-256: {doc.sha256Hash.slice(0, 16)}...</span>
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-3">
                    <Link
                      href={`/documents/${doc.id}`}
                      className="text-xs font-bold text-crimson hover:underline inline-flex items-center gap-1"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>Abrir Página de Detalhes</span>
                    </Link>
                    <a
                      href={api.getDocumentFileUrl(doc.id)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs font-semibold text-slate-300 hover:text-white inline-flex items-center gap-1"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>Visualizar PDF</span>
                    </a>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* Upload PDF Document Modal */}
      {/* ========================================================================= */}
      {isUploadOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-in fade-in">
          <div className="bg-dark-card border border-dark-border rounded-lg w-full max-w-lg overflow-hidden shadow-2xl">
            <div className="flex items-center justify-between p-4 border-b border-dark-border bg-dark-bg/60">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-crimson/10 border border-crimson/30 text-crimson flex items-center justify-center">
                  <Upload className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-white">
                    Adicionar Documento PDF ao Acervo
                  </h3>
                  <p className="text-xs text-dark-muted">
                    Extração automática de texto, hash SHA-256 e vínculo opcional a processo
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsUploadOpen(false)}
                className="p-2 rounded-lg text-dark-muted hover:text-white hover:bg-dark-pill transition-colors"
                aria-label="Fechar modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleUploadSubmit} className="p-5 space-y-4 text-xs">
              {uploadError && (
                <div className="p-3 rounded-lg status-badge-danger border flex items-center gap-2 text-xs">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{uploadError}</span>
                </div>
              )}

              {/* PDF File Dropzone */}
              <div>
                <label className="block text-slate-300 font-semibold mb-1">
                  Arquivo PDF *
                </label>
                <label className="border-2 border-dashed border-dark-border hover:border-crimson/60 rounded-lg p-5 flex flex-col items-center justify-center gap-2 cursor-pointer bg-dark-bg/40 hover:bg-dark-bg/80 transition-colors">
                  <FileText className="w-7 h-7 text-crimson" />
                  <div className="text-center">
                    <span className="text-white font-semibold block truncate max-w-xs">
                      {selectedFile
                        ? `${selectedFile.name} (${formatFileSize(selectedFile.size)})`
                        : 'Selecionar arquivo PDF no computador'}
                    </span>
                    <p className="text-[11px] text-dark-muted mt-0.5">
                      Somente arquivos .pdf • O texto será extraído e indexado automaticamente
                    </p>
                  </div>
                  <input
                    type="file"
                    accept="application/pdf,.pdf"
                    className="hidden"
                    onChange={(e) => {
                      if (e.target.files && e.target.files[0]) {
                        handleSelectFile(e.target.files[0]);
                      }
                    }}
                  />
                </label>
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">
                  Título do Documento *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Ex: Laudo Pericial Contábil — Apuração de Haveres"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full bg-dark-bg border border-dark-border rounded-lg px-3.5 py-2 text-white placeholder-dark-muted focus:outline-none focus:border-crimson"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">
                  Classificação / Tipo Documental
                </label>
                <select
                  value={documentType}
                  onChange={(e) => setDocumentType(e.target.value)}
                  aria-label="Selecionar tipo documental"
                  className="w-full bg-dark-bg border border-dark-border rounded-lg px-3.5 py-2 text-white focus:outline-none focus:border-crimson"
                >
                  {DOCUMENT_TYPE_OPTIONS.filter((o) => o.id !== 'ALL').map(
                    (opt) => (
                      <option key={opt.id} value={opt.id}>
                        {opt.label}
                      </option>
                    )
                  )}
                </select>
              </div>

              {/* Optional Process Link (1 Processo -> N Documentos) */}
              <div>
                <label className="block text-slate-300 font-semibold mb-1">
                  Processo Vinculado (Opcional — 1 Processo → N Documentos)
                </label>
                <select
                  value={selectedCaseId}
                  onChange={(e) => handleSelectCase(e.target.value)}
                  aria-label="Selecionar processo cadastrado (opcional)"
                  className="w-full bg-dark-bg border border-dark-border rounded-lg px-3.5 py-2 text-white focus:outline-none focus:border-crimson transition-colors"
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
                    Nenhum processo cadastrado no acervo no momento. O documento poderá ser vinculado posteriormente.
                  </p>
                )}
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">
                  Resumo / Observações (Opcional)
                </label>
                <textarea
                  rows={2}
                  placeholder="Anotações ou ementa sobre o documento PDF..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full bg-dark-bg border border-dark-border rounded-lg px-3.5 py-2 text-white placeholder-dark-muted focus:outline-none focus:border-crimson"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-dark-border">
                <button
                  type="button"
                  onClick={() => setIsUploadOpen(false)}
                  className="px-4 py-2 rounded-lg bg-dark-input hover:bg-dark-pill border border-dark-border text-slate-300 hover:text-white transition-colors"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={isUploading}
                  className="px-4 py-2 rounded-lg bg-crimson hover:bg-crimson-dark text-white font-bold shadow-sm disabled:opacity-50 transition-colors flex items-center gap-1.5"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>
                    {isUploading ? 'Enviando e Indexando...' : 'Adicionar PDF'}
                  </span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
