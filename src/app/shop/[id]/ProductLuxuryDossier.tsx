"use client";

import { useState } from "react";
import {
  Award,
  ShieldCheck,
  FileCheck,
  ZoomIn,
  History,
  FileText,
  ExternalLink,
  X,
  Sparkles,
  Check,
} from "lucide-react";

interface ProvenanceItem {
  era_period: string;
  custodian: string;
  location?: string;
  description?: string;
}

interface ProductLuxuryDossierProps {
  conditionGrade?: string;
  conditionNotes?: string;
  certLab?: string;
  certNumber?: string;
  certPdfUrl?: string;
  hallmarkStamp?: string;
  hallmarkMacroUrl?: string;
  assayOffice?: string;
  provenanceHistory?: ProvenanceItem[];
}

export default function ProductLuxuryDossier({
  conditionGrade = "Pristine / Unworn (Vault Perfect)",
  conditionNotes,
  certLab = "GIA / Zurich Assay",
  certNumber = "GIA-2890192",
  certPdfUrl,
  hallmarkStamp = "750 Swiss Assay Certified",
  hallmarkMacroUrl,
  assayOffice = "Zurich Central European Assay",
  provenanceHistory = [],
}: ProductLuxuryDossierProps) {
  const [certModalOpen, setCertModalOpen] = useState(false);
  const [macroLoupeOpen, setMacroLoupeOpen] = useState(false);

  return (
    <div className="pdp-luxury-dossier-root my-8 p-6 rounded-2xl border border-amber-500/30 bg-[#0A0E17]/95 text-white shadow-2xl space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400">
            <Award className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-bold uppercase tracking-wider text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded border border-amber-500/20">
                Atelier Dossier
              </span>
              <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
                Swiss Assay Verified
              </span>
            </div>
            <h3 className="text-base font-serif font-bold text-white tracking-wide mt-0.5">
              Luxury Lot Dossier &amp; Provenance
            </h3>
          </div>
        </div>

        <div className="text-xs text-slate-400">
          Ref No: <span className="font-mono text-amber-300 font-bold">{certNumber}</span>
        </div>
      </div>

      {/* 2-Column Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Left Column: Condition & Microscopic Notes */}
        <div className="space-y-4">
          <div className="p-4 rounded-xl border border-slate-800 bg-[#0E1524]/60 space-y-2">
            <span className="text-xs font-bold text-amber-400 uppercase tracking-wider flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4" />
              Condition &amp; Microscopic Rating
            </span>
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
              <strong className="text-sm font-bold text-white">{conditionGrade}</strong>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed pt-1">
              {conditionNotes ||
                "Prong security verified by master goldsmiths under 20x stereomicroscopy. Zero stone chips or stress fractures. Assay hallmark stamp fully crisp and legible."}
            </p>
          </div>

          {/* Laboratory Certificate Card */}
          <div className="p-4 rounded-xl border border-slate-800 bg-[#0E1524]/60 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-amber-400 uppercase tracking-wider flex items-center gap-1.5">
                <FileCheck className="w-4 h-4" />
                Gemological Certification
              </span>
              <span className="text-[10px] text-emerald-400 font-bold bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
                Official Report
              </span>
            </div>

            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-400">Certifying Authority:</span>
              <strong className="text-white">{certLab}</strong>
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-400">Certificate Report ID:</span>
              <span className="font-mono font-bold text-amber-300">{certNumber}</span>
            </div>

            {/* Certificate PDF Button */}
            {certPdfUrl ? (
              <button
                type="button"
                onClick={() => setCertModalOpen(true)}
                className="w-full mt-2 py-2 px-3 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/30 text-amber-300 text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <FileText className="w-3.5 h-3.5" />
                <span>View Official Laboratory Certificate (PDF)</span>
              </button>
            ) : (
              <div className="text-[11px] text-slate-400 italic bg-slate-900/40 p-2 rounded border border-slate-800">
                Assay certificate archived in vault; physical copy provided with delivery.
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Hallmark Stamp Loupe & Custody History */}
        <div className="space-y-4">
          {/* Hallmark Card */}
          <div className="p-4 rounded-xl border border-slate-800 bg-[#0E1524]/60 space-y-2.5">
            <span className="text-xs font-bold text-amber-400 uppercase tracking-wider flex items-center gap-1.5">
              <Sparkles className="w-4 h-4" />
              State Assay Hallmark Stamp
            </span>

            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-400">Assay Office:</span>
              <strong className="text-white">{assayOffice}</strong>
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-400">Hallmark Punch:</span>
              <span className="text-white font-mono">{hallmarkStamp}</span>
            </div>

            {/* Hallmark Macro Photo */}
            {hallmarkMacroUrl && (
              <div className="pt-2 flex items-center gap-3">
                <div
                  className="w-16 h-16 rounded-lg border border-slate-700 bg-black overflow-hidden relative cursor-pointer group shrink-0"
                  onClick={() => setMacroLoupeOpen(true)}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={hallmarkMacroUrl}
                    alt="Hallmark macro inspection"
                    className="w-full h-full object-cover group-hover:scale-110 transition duration-300"
                  />
                  <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition">
                    <ZoomIn className="w-4 h-4 text-white" />
                  </div>
                </div>
                <div className="text-xs">
                  <span className="font-bold text-white block">Macro Assay Photo</span>
                  <span className="text-[11px] text-slate-400 block">
                    Verified hallmark stamp under polarized laboratory lighting.
                  </span>
                  <button
                    type="button"
                    onClick={() => setMacroLoupeOpen(true)}
                    className="text-[10px] text-amber-400 hover:underline mt-1 font-semibold"
                  >
                    Click to view 40x macro loupe →
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Historical Provenance Timeline */}
          <div className="p-4 rounded-xl border border-slate-800 bg-[#0E1524]/60 space-y-2.5">
            <span className="text-xs font-bold text-amber-400 uppercase tracking-wider flex items-center gap-1.5">
              <History className="w-4 h-4" />
              Provenance &amp; Custody History
            </span>

            {Array.isArray(provenanceHistory) && provenanceHistory.length > 0 ? (
              <div className="space-y-2.5 pt-1">
                {provenanceHistory.map((item, idx) => (
                  <div key={idx} className="flex items-start gap-3 text-xs border-l-2 border-amber-500/40 pl-3">
                    <span className="font-mono text-amber-400 font-bold shrink-0">{item.era_period}</span>
                    <div>
                      <strong className="text-white block">{item.custodian}</strong>
                      <span className="text-[11px] text-slate-400 block">{item.location}</span>
                      {item.description && (
                        <p className="text-[10px] text-slate-400 italic mt-0.5">{item.description}</p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="space-y-2 pt-1">
                <div className="flex items-start gap-3 text-xs border-l-2 border-amber-500/40 pl-3">
                  <span className="font-mono text-amber-400 font-bold shrink-0">Present</span>
                  <div>
                    <strong className="text-white block">Central Gold Reserve &amp; Atelier Vault</strong>
                    <span className="text-[11px] text-slate-400 block">Zurich, Switzerland</span>
                  </div>
                </div>
                <div className="flex items-start gap-3 text-xs border-l-2 border-amber-500/20 pl-3">
                  <span className="font-mono text-slate-500 font-bold shrink-0">Origination</span>
                  <div>
                    <strong className="text-slate-300 block">Master Goldsmith Foundry</strong>
                    <span className="text-[11px] text-slate-500 block">Direct Atelier Cast &amp; Assay Stamped</span>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ================= CERTIFICATE PDF LIGHTBOX MODAL ================= */}
      {certModalOpen && certPdfUrl && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/90 backdrop-blur-md animate-fadeIn"
          onClick={() => setCertModalOpen(false)}
        >
          <div
            className="w-full max-w-4xl h-[85vh] rounded-2xl border border-amber-500/30 bg-[#0A0E17] p-5 shadow-2xl flex flex-col space-y-3 relative"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-800 pb-2">
              <div className="flex items-center gap-2">
                <FileText className="w-4 h-4 text-amber-400" />
                <h4 className="text-sm font-bold text-white">
                  Official Laboratory Certificate — {certLab} ({certNumber})
                </h4>
              </div>
              <div className="flex items-center gap-2">
                <a
                  href={certPdfUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="py-1 px-3 rounded-lg border border-slate-700 bg-slate-800 hover:bg-slate-700 text-xs text-white font-bold transition flex items-center gap-1.5"
                >
                  <ExternalLink className="w-3 h-3" />
                  <span>Open in New Tab</span>
                </a>
                <button
                  type="button"
                  onClick={() => setCertModalOpen(false)}
                  className="p-1 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 bg-black rounded-xl overflow-hidden border border-slate-800">
              <iframe
                src={certPdfUrl}
                title="Laboratory Certificate"
                className="w-full h-full border-none"
              />
            </div>
          </div>
        </div>
      )}

      {/* ================= HALLMARK MACRO LOUPE MODAL ================= */}
      {macroLoupeOpen && hallmarkMacroUrl && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/90 backdrop-blur-md animate-fadeIn"
          onClick={() => setMacroLoupeOpen(false)}
        >
          <div
            className="max-w-2xl rounded-2xl border border-amber-500/30 bg-[#0A0E17] p-4 shadow-2xl space-y-3 relative text-center"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-800 pb-2">
              <span className="text-xs font-bold text-amber-400">Assay Hallmark Microscopic Inspection</span>
              <button
                type="button"
                onClick={() => setMacroLoupeOpen(false)}
                className="p-1 rounded hover:bg-slate-800 text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="rounded-xl overflow-hidden border border-slate-700 bg-black">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={hallmarkMacroUrl}
                alt="Hallmark stamp macro"
                className="w-full max-h-[60vh] object-contain mx-auto"
              />
            </div>
            <p className="text-xs text-slate-400">{hallmarkStamp} — {assayOffice}</p>
          </div>
        </div>
      )}
    </div>
  );
}
