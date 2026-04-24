import React, { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  ChevronRight, Loader2, Sparkles,
  CheckCircle2, Beaker, Calculator, Globe, HeartPulse,
  ArrowLeft, BookOpen,
  Zap, Download,
  BrainCircuit, MessageSquare, Paintbrush, Heart, ClipboardCheck
} from 'lucide-react';
import { upfPrograms } from './data/upfData';
import { getOrientationStream } from './services/aiService';
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';
import uitLogo from './assets/uit-logo.png';
import upfLogo from './assets/upf-logo.png';
import jsPDF from 'jspdf';

function cn(...inputs) {
  return twMerge(clsx(inputs));
}

// Helper: load image as base64 for jsPDF
function loadImageAsBase64(src) {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = img.naturalWidth;
      canvas.height = img.naturalHeight;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0);
      resolve(canvas.toDataURL('image/png'));
    };
    img.src = src;
  });
}

// Parse the AI result text into structured sections
function parseResult(text) {
  const sections = { analysis: "", recommendations: [], advice: "" };
  if (!text) return sections;
  const lines = text.split('\n');
  lines.forEach(line => {
    const cleanLine = line.replace(/\*\*/g, '').replace(/[🎯🚀💡]/g, '').trim();
    if (!cleanLine) return;
    if (cleanLine.includes("Analyse Flash")) {
      sections.analysis = cleanLine.split(":").slice(1).join(":").trim() || cleanLine;
    } else if (cleanLine.match(/^\d\./)) {
      sections.recommendations.push(cleanLine);
    } else if (cleanLine.includes("Conseil d'Expert")) {
      sections.advice = cleanLine.split(":").slice(1).join(":").trim() || cleanLine;
    }
  });
  return sections;
}

const ResultReport = ({ text }) => {
  const sections = parseResult(text);
  if (!text) return null;

  return (
    <div className="space-y-8 md:space-y-12">
      {sections.analysis && (
        <div style={{ backgroundColor: '#f0f7ff', borderLeft: '4px solid #2563eb' }} className="p-6 md:p-8 rounded-r-xl">
          <h4 style={{ color: '#2563eb' }} className="text-[9px] font-black uppercase tracking-widest mb-3">🎯 Analyse Flash</h4>
          <p style={{ color: '#1e3a8a' }} className="text-lg md:text-xl font-bold leading-tight italic">"{sections.analysis}"</p>
        </div>
      )}
      {sections.recommendations.length > 0 && (
        <div className="space-y-6">
          <h4 style={{ color: '#cbd5e1' }} className="text-[9px] font-black uppercase tracking-widest">🚀 Recommandations</h4>
          <div className="grid gap-4">
            {sections.recommendations.map((rec, i) => {
              const [header, ...descParts] = rec.split(":");
              const desc = descParts.join(":").trim();
              const [title, faculty] = header.replace(/^\d\.\s*/, "").split("-");
              return (
                <div key={i} style={{ border: '1px solid #f1f5f9', backgroundColor: '#ffffff' }} className="p-6 md:p-7 rounded-xl shadow-sm">
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-2 mb-3">
                    <h5 style={{ color: '#2563eb' }} className="text-base md:text-lg font-bold">{title?.trim()}</h5>
                    {faculty && (
                      <span style={{ backgroundColor: '#eff6ff', color: '#1e40af' }} className="text-[8px] uppercase font-black px-2 py-1 rounded tracking-tighter shrink-0">
                        {faculty.trim()}
                      </span>
                    )}
                  </div>
                  <p style={{ color: '#64748b' }} className="text-xs md:text-sm leading-relaxed">{desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      )}
      {sections.advice && (
        <div style={{ backgroundColor: '#1e3a8a' }} className="text-white p-7 md:p-10 rounded-2xl shadow-xl">
          <h4 style={{ color: '#93c5fd' }} className="text-[9px] font-black uppercase tracking-widest mb-3">💡 Conseil d'Expert</h4>
          <p className="text-base md:text-xl font-medium opacity-95 leading-relaxed">{sections.advice}</p>
        </div>
      )}
    </div>
  );
};

const FORM_OPTIONS = {
  bacTypes: [
    { label: "Sciences Physiques", value: "PC", icon: Beaker },
    { label: "Sciences Mathématiques", value: "SM", icon: Calculator },
    { label: "SVT", value: "SVT", icon: HeartPulse },
    { label: "Sciences Économiques", value: "Eco", icon: BookOpen },
    { label: "Technique", value: "Tech", icon: Sparkles },
    { label: "Lettres / Humaines", value: "Lettres", icon: Globe }
  ],
  gradeRanges: [
    { label: "Excellent (16-20)", value: "16-20" },
    { label: "Très Bien (14-16)", value: "14-16" },
    { label: "Bien (12-14)", value: "12-14" },
    { label: "Passable (10-12)", value: "10-12" }
  ],
  interests: [
    { label: "Coder & Inventer", value: "Code" },
    { label: "Soigner & Aider", value: "Santé" },
    { label: "Gérer & Entreprendre", value: "Business" },
    { label: "Dessiner & Concevoir", value: "Design" },
    { label: "Défendre & Conseiller", value: "Droit" },
    { label: "Analyser & Rechercher", value: "Recherche" }
  ],
  talents: [
    { label: "Logique & Chiffres", value: "Maths", icon: BrainCircuit },
    { label: "Communication & Influence", value: "Speech", icon: MessageSquare },
    { label: "Créativité & Design", value: "Art", icon: Paintbrush },
    { label: "Empathie & Soin", value: "Empathy", icon: Heart },
    { label: "Organisation & Rigueur", value: "Admin", icon: ClipboardCheck }
  ],
  careerGoals: [
    { label: "Innover dans un Lab Tech", value: "Tech" },
    { label: "Sauver des vies (Médecine)", value: "Médical" },
    { label: "Diriger des projets", value: "Management" },
    { label: "Concevoir les villes", value: "Architecture" },
    { label: "Influencer la loi", value: "Politique" },
    { label: "Lancer une Startup", value: "Entrepreneur" }
  ]
};

const QUESTIONS = [
  { id: 1, title: "Votre série du Baccalauréat ?", key: "bacType", options: FORM_OPTIONS.bacTypes },
  { id: 2, title: "Votre niveau académique actuel ?", key: "grades", options: FORM_OPTIONS.gradeRanges },
  { id: 3, title: "Qu'est-ce qui booste votre curiosité ?", key: "interests", options: FORM_OPTIONS.interests, multi: true },
  { id: 4, title: "Votre plus grand talent naturel ?", key: "talent", options: FORM_OPTIONS.talents },
  { id: 5, title: "Quel est votre job de rêve ?", key: "ambitions", options: FORM_OPTIONS.careerGoals }
];

export default function App() {
  const [step, setStep] = useState("form");
  const [qIdx, setQIdx] = useState(0);
  const [loading, setLoading] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [result, setResult] = useState("");
  const [formData, setFormData] = useState({
    bacType: '', grades: '', interests: [], talent: '', ambitions: ''
  });

  const handleSelection = (val) => {
    const key = QUESTIONS[qIdx].key;
    if (QUESTIONS[qIdx].multi) {
      const current = formData.interests;
      const next = current.includes(val) ? current.filter(i => i !== val) : [...current, val];
      setFormData({ ...formData, interests: next });
    } else {
      setFormData({ ...formData, [key]: val });
      if (qIdx < QUESTIONS.length - 1) setTimeout(() => setQIdx(qIdx + 1), 300);
    }
  };

  const handleSubmit = async () => {
    setLoading(true);
    setResult("");
    setStep("result");
    try {
      const stream = getOrientationStream({
        ...formData,
        interests: formData.interests.join(", ")
      });
      for await (const chunk of stream) {
        setResult(prev => prev + chunk);
      }
    } catch (error) {
      alert("Erreur de connexion.");
    } finally {
      setLoading(false);
    }
  };

  // ─── Native jsPDF generation — compact single-page ───
  const downloadPDF = async () => {
    setIsExporting(true);
    try {
      const pdf = new jsPDF('p', 'mm', 'a4');
      const pageW = pdf.internal.pageSize.getWidth();   // 210
      const pageH = pdf.internal.pageSize.getHeight();   // 297
      const margin = 18;
      const contentW = pageW - margin * 2;
      let y = margin;

      // Load logos
      const [upfB64, uitB64] = await Promise.all([
        loadImageAsBase64(upfLogo),
        loadImageAsBase64(uitLogo)
      ]);

      // ── Helper: wrap text and return lines ──
      const wrapText = (text, maxW, fontSize) => {
        pdf.setFontSize(fontSize);
        return pdf.splitTextToSize(text, maxW);
      };

      // ════════════════════════════════════════
      //  HEADER: Logos on top
      // ════════════════════════════════════════
      const upfLogoH = 14;
      const upfLogoW = upfLogoH * 1.8;
      const uitLogoH = 10;
      const uitLogoW = uitLogoH * 3.2;

      pdf.addImage(upfB64, 'PNG', margin, y, upfLogoW, upfLogoH);
      pdf.addImage(uitB64, 'PNG', pageW - margin - uitLogoW, y + 2, uitLogoW, uitLogoH);
      y += upfLogoH + 8;

      // Title
      pdf.setFont('helvetica', 'bold');
      pdf.setFontSize(16);
      pdf.setTextColor(30, 58, 138);
      pdf.text("RAPPORT D'ORIENTATION", pageW / 2, y, { align: 'center' });
      y += 6;

      pdf.setFontSize(9);
      pdf.setTextColor(37, 99, 235);
      pdf.text("PROSPECTIVE ACADÉMIQUE", pageW / 2, y, { align: 'center' });
      y += 5;

      pdf.setFontSize(7);
      pdf.setTextColor(148, 163, 184);
      pdf.text(`Généré le ${new Date().toLocaleDateString()} •UPF University`, pageW / 2, y, { align: 'center' });
      y += 6;

      // Divider
      pdf.setDrawColor(220, 230, 240);
      pdf.setLineWidth(0.3);
      pdf.line(margin, y, pageW - margin, y);
      y += 8;

      // ── Parse result ──
      const sections = parseResult(result);

      // ════════════════════════════════════════
      //  ANALYSE FLASH
      // ════════════════════════════════════════
      if (sections.analysis) {
        const analysisLines = wrapText(`"${sections.analysis}"`, contentW - 14, 10);
        const blockH = analysisLines.length * 5 + 14;

        pdf.setFillColor(240, 247, 255);
        pdf.roundedRect(margin, y, contentW, blockH, 2, 2, 'F');

        pdf.setFillColor(37, 99, 235);
        pdf.rect(margin, y, 1.5, blockH, 'F');

        pdf.setFont('helvetica', 'bold');
        pdf.setFontSize(6);
        pdf.setTextColor(37, 99, 235);
        pdf.text("ANALYSE FLASH", margin + 8, y + 7);

        pdf.setFont('helvetica', 'bolditalic');
        pdf.setFontSize(10);
        pdf.setTextColor(30, 58, 138);
        pdf.text(analysisLines, margin + 8, y + 13);

        y += blockH + 8;
      }

      // ════════════════════════════════════════
      //  RECOMMANDATIONS
      // ════════════════════════════════════════
      if (sections.recommendations.length > 0) {
        pdf.setFont('helvetica', 'bold');
        pdf.setFontSize(6);
        pdf.setTextColor(203, 213, 225);
        pdf.text("RECOMMANDATIONS", margin, y);
        y += 6;

        sections.recommendations.forEach((rec) => {
          const [header, ...descParts] = rec.split(":");
          const desc = descParts.join(":").trim();
          const [title, faculty] = header.replace(/^\d\.\s*/, "").split("-");

          const titleText = (title || "").trim();
          const facultyText = (faculty || "").trim();
          const descLines = desc ? wrapText(desc, contentW - 14, 8.5) : [];
          const blockH = 16 + descLines.length * 4;

          // Card
          pdf.setFillColor(255, 255, 255);
          pdf.setDrawColor(235, 240, 245);
          pdf.setLineWidth(0.2);
          pdf.roundedRect(margin, y, contentW, blockH, 2, 2, 'FD');

          // Title
          pdf.setFont('helvetica', 'bold');
          pdf.setFontSize(10);
          pdf.setTextColor(37, 99, 235);
          pdf.text(titleText, margin + 6, y + 9);

          // Faculty badge
          if (facultyText) {
            pdf.setFont('helvetica', 'bold');
            pdf.setFontSize(5.5);
            pdf.setTextColor(30, 64, 175);
            const tw = pdf.getTextWidth(facultyText.toUpperCase());
            const badgeX = pageW - margin - 6 - tw;
            pdf.setFillColor(239, 246, 255);
            pdf.roundedRect(badgeX - 2, y + 4, tw + 4, 7, 1, 1, 'F');
            pdf.text(facultyText.toUpperCase(), badgeX, y + 9);
          }

          // Description
          if (descLines.length > 0) {
            pdf.setFont('helvetica', 'normal');
            pdf.setFontSize(8.5);
            pdf.setTextColor(100, 116, 139);
            pdf.text(descLines, margin + 6, y + 15);
          }

          y += blockH + 4;
        });
      }

      // ════════════════════════════════════════
      //  CONSEIL D'EXPERT
      // ════════════════════════════════════════
      if (sections.advice) {
        y += 2;
        const adviceLines = wrapText(sections.advice, contentW - 14, 9);
        const blockH = adviceLines.length * 5 + 16;

        pdf.setFillColor(30, 58, 138);
        pdf.roundedRect(margin, y, contentW, blockH, 3, 3, 'F');

        pdf.setFont('helvetica', 'bold');
        pdf.setFontSize(6);
        pdf.setTextColor(147, 197, 253);
        pdf.text("CONSEIL D'EXPERT", margin + 8, y + 9);

        pdf.setFont('helvetica', 'normal');
        pdf.setFontSize(9);
        pdf.setTextColor(255, 255, 255);
        pdf.text(adviceLines, margin + 8, y + 16);

        y += blockH;
      }

      // ════════════════════════════════════════
      //  FOOTER
      // ════════════════════════════════════════
      const footerY = pageH - 10;
      pdf.setFont('helvetica', 'normal');
      pdf.setFontSize(6);
      pdf.setTextColor(180, 190, 200);
      pdf.text("© 2026 UPF University • Powered by UIT club", pageW / 2, footerY, { align: 'center' });

      pdf.save(`Orientation_UPF_${new Date().toLocaleDateString('fr-FR')}.pdf`);
    } catch (error) {
      console.error("PDF Export Error:", error);
      alert("Erreur lors de la génération du PDF.");
    } finally {
      setIsExporting(false);
    }
  };

  const currentQ = QUESTIONS[qIdx];

  return (
    <div className="min-h-screen bg-white text-[#1e3a8a] font-outfit">
      {/* Navbar */}
      <nav className="fixed top-0 w-full bg-white/90 backdrop-blur-md border-b border-slate-100 z-50 h-20 flex items-center px-4 md:px-6">
        <div className="max-w-7xl mx-auto w-full flex justify-between items-center h-full">
          <div className="flex items-center cursor-pointer" onClick={() => { setStep("form"); setQIdx(0); setResult(""); }}>
            <img src={upfLogo} alt="UPF Logo" className="h-8 md:h-10 w-auto" />
          </div>
          <div className="flex items-center">
            <img src={uitLogo} alt="UIT Logo" className="h-7 md:h-9 w-auto" />
          </div>
        </div>
      </nav>

      <main className="pt-28 md:pt-32 pb-24 px-5 md:px-10 max-w-4xl mx-auto min-h-screen flex flex-col">
        <AnimatePresence mode="wait">
          {step === "form" && (
            <motion.div key={qIdx} initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -15 }} className="flex-1 flex flex-col justify-center">
              <div className="mb-10 text-center">
                <span style={{ color: '#2563eb' }} className="text-[10px] font-black uppercase tracking-[0.4em] mb-4 block">Question {qIdx + 1}</span>
                <h2 className="text-3xl md:text-5xl font-semibold text-[#1e3a8a] tracking-tight leading-[1.1] italic">{currentQ.title}</h2>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 max-w-2xl mx-auto w-full">
                {currentQ.options.map(opt => {
                  const isSelected = currentQ.multi ? formData.interests.includes(opt.label) : formData[currentQ.key] === opt.label;
                  return (
                    <button
                      key={opt.value}
                      onClick={() => handleSelection(opt.label)}
                      style={{ 
                        backgroundColor: isSelected ? '#f0f7ff' : '#ffffff',
                        borderColor: isSelected ? '#2563eb' : '#f1f5f9'
                      }}
                      className={cn(
                        "flex items-center gap-4 px-6 py-5 rounded-xl border transition-all duration-300 text-left relative group",
                        isSelected ? "text-[#2563eb] shadow-sm" : "text-slate-500 hover:border-slate-300"
                      )}
                    >
                      {opt.icon && <opt.icon size={22} className={cn(isSelected ? "text-[#2563eb]" : "text-slate-300 group-hover:text-slate-400")} />}
                      <span className="font-bold text-[12px] md:text-[13px] uppercase tracking-wider">{opt.label}</span>
                    </button>
                  );
                })}
              </div>
              <div className="mt-14 flex justify-between items-center max-w-2xl mx-auto w-full">
                <button onClick={() => setQIdx(Math.max(0, qIdx - 1))} disabled={qIdx === 0} style={{ color: '#cbd5e1' }} className="text-[10px] font-black uppercase disabled:opacity-0 flex items-center gap-2">
                  <ArrowLeft size={14} /> Précédent
                </button>
                {qIdx === QUESTIONS.length - 1 && !currentQ.multi ? (
                  <button onClick={handleSubmit} disabled={!formData.ambitions} style={{ backgroundColor: '#1e3a8a' }} className="px-10 py-4 text-white rounded-full text-[10px] font-black uppercase tracking-widest flex items-center gap-2 shadow-xl shadow-blue-900/10 hover:bg-[#2563eb]">
                    Finaliser <Zap size={14} />
                  </button>
                ) : currentQ.multi && (
                  <button onClick={() => setQIdx(qIdx + 1)} disabled={formData.interests.length === 0} style={{ backgroundColor: '#1e3a8a' }} className="px-10 py-3.5 text-white rounded-full text-[10px] font-black uppercase tracking-widest flex items-center gap-2 hover:bg-[#2563eb]">
                    Continuer <ChevronRight size={14} />
                  </button>
                )}
              </div>
            </motion.div>
          )}

          {step === "result" && (
            <motion.div key="result" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="w-full">
              <div className="mb-10 flex flex-col md:flex-row justify-between items-start md:items-end gap-6 border-b border-slate-100 pb-8">
                <div>
                  <h2 className="text-3xl md:text-4xl font-bold text-[#1e3a8a]">Rapport de Prospective.</h2>
                  <p style={{ color: '#94a3b8' }} className="text-sm mt-1">{loading ? "Analyse en cours..." : "Dossier prêt."}</p>
                </div>
                <div className="flex w-full md:w-auto gap-4">
                  {!loading && result && (
                    <button onClick={downloadPDF} disabled={isExporting} style={{ backgroundColor: '#f0f7ff', color: '#2563eb' }} className="px-7 py-3.5 rounded-full text-[10px] font-black uppercase tracking-widest hover:bg-[#2563eb] hover:text-white transition-all flex items-center justify-center gap-2 flex-1 md:flex-none">
                      {isExporting ? <Loader2 className="animate-spin" size={14} /> : <Download size={14} />}
                      {isExporting ? "Export..." : "Télécharger PDF"}
                    </button>
                  )}
                  <button onClick={() => { setStep("form"); setQIdx(0); setResult(""); }} style={{ color: '#cbd5e1' }} className="text-[10px] font-black uppercase px-2 hover:text-[#1e3a8a]">Nouveau</button>
                </div>
              </div>
              
              <div className="bg-white max-w-3xl mx-auto">
                <div className="p-4 md:p-10">
                  <ResultReport text={result} />
                </div>
                {loading && !result && (
                  <div className="flex flex-col items-center py-20">
                    <Loader2 className="animate-spin mb-4 text-slate-200" size={24} />
                    <p style={{ color: '#cbd5e1' }} className="text-[9px] uppercase font-black tracking-widest italic">Interrogation du moteur Llama-3.1...</p>
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>
      <footer style={{ backgroundColor: '#f8fafc' }} className="py-12 border-t mt-10">
        <div className="max-w-7xl mx-auto px-6 flex flex-col md:flex-row justify-between items-center gap-8 opacity-40">
          <div className="flex items-center gap-4 grayscale">
            <img src={upfLogo} alt="UPF" className="h-6 w-auto" />
            <img src={uitLogo} alt="UIT" className="h-5 w-auto" />
          </div>
          <p style={{ color: '#cbd5e1' }} className="font-bold text-[8px] uppercase tracking-[0.3em]">
            &copy; 2026 UPF • DÉPARTEMENT ADMISSION • POWERED BY UIT
          </p>
        </div>
      </footer>
    </div>
  );
}
