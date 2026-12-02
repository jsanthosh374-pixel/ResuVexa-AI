import { jsPDF } from 'jspdf';
import { ResumeRecord } from '../types';
import { SECTION_LABELS } from '../data/templates';

function hexToRgb(hex: string): [number, number, number] {
  const clean = (hex || '').replace('#', '').trim();
  if (!/^[0-9A-Fa-f]{6}$/.test(clean)) return [15, 23, 42];
  return [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16),
  ];
}

function mapPdfFont(fontName: string): 'helvetica' | 'times' | 'courier' {
  const serifFonts = ['Georgia', 'Merriweather', 'Lora', 'Source Serif 4', 'Playfair Display'];
  if (serifFonts.includes(fontName)) return 'times';
  return 'helvetica';
}

export function exportResumeToPdf(resume: ResumeRecord) {
  const { personal, sections, design } = resume;
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const pageWidth = 210;
  const pageHeight = 297;
  const margin = Math.max(10, Math.min(28, design.margins || 18));
  const contentWidth = pageWidth - margin * 2;
  const pdfFont = mapPdfFont(design.fontFamily);
  const [headR, headG, headB] = hexToRgb(design.headingColor);
  const [accR, accG, accB] = hexToRgb(design.accentColor);
  const bodySize = Math.max(8.5, Math.min(12, design.bodySize || 10));
  const headingSize = Math.max(10.5, Math.min(15, design.headingSize || 12));
  const lineHeight = bodySize * 0.3527 * (design.lineSpacing || 1.4);

  let y = margin;

  const ensureSpace = (needed: number) => {
    if (y + needed > pageHeight - margin) {
      doc.addPage();
      y = margin;
    }
  };

  // Header
  doc.setFont(pdfFont, 'bold');
  doc.setFontSize(20);
  doc.setTextColor(headR, headG, headB);
  doc.text(personal.fullName || 'Your Name', margin, y + 4);
  y += 9;

  if (personal.professionalTitle) {
    doc.setFont(pdfFont, 'bold');
    doc.setFontSize(11.5);
    doc.setTextColor(accR, accG, accB);
    doc.text(personal.professionalTitle, margin, y + 2);
    y += 6;
  }

  const contacts = [
    personal.email,
    personal.phone,
    personal.location,
    personal.linkedin,
    personal.github,
    personal.portfolio,
  ].filter(Boolean);

  if (contacts.length > 0) {
    doc.setFont(pdfFont, 'normal');
    doc.setFontSize(8.8);
    doc.setTextColor(71, 85, 105);
    const contactLines = doc.splitTextToSize(contacts.join('  |  '), contentWidth);
    doc.text(contactLines, margin, y + 1);
    y += contactLines.length * 4.2 + 2;
  }

  doc.setDrawColor(accR, accG, accB);
  doc.setLineWidth(0.5);
  doc.line(margin, y, pageWidth - margin, y);
  y += 6;

  const drawSectionTitle = (label: string) => {
    ensureSpace(12);
    y += Math.max(2, (design.sectionSpacing || 12) * 0.25);
    doc.setFont(pdfFont, 'bold');
    doc.setFontSize(headingSize * 0.88);
    doc.setTextColor(accR, accG, accB);
    doc.text(label.toUpperCase(), margin, y);
    y += 2;
    doc.setDrawColor(203, 213, 225);
    doc.setLineWidth(0.3);
    doc.line(margin, y, pageWidth - margin, y);
    y += 4.5;
  };

  const drawWrappedText = (text: string, indent = 0, bold = false, color: [number, number, number] = [30, 41, 59], size = bodySize) => {
    doc.setFont(pdfFont, bold ? 'bold' : 'normal');
    doc.setFontSize(size);
    doc.setTextColor(...color);
    const lines = doc.splitTextToSize(text, contentWidth - indent);
    for (const line of lines) {
      ensureSpace(lineHeight + 1);
      doc.text(line, margin + indent, y);
      y += lineHeight;
    }
  };

  const hidden = new Set(sections.hiddenSections || []);
  for (const key of sections.sectionOrder) {
    if (hidden.has(key)) continue;

    if (key === 'summary' && sections.summary.trim()) {
      drawSectionTitle(SECTION_LABELS.summary);
      drawWrappedText(sections.summary.trim());
      y += 2;
    } else if (key === 'objective' && sections.objective.trim()) {
      drawSectionTitle(SECTION_LABELS.objective);
      drawWrappedText(sections.objective.trim());
      y += 2;
    } else if ((key === 'experience' || key === 'internships' || key === 'volunteer') && sections[key].length > 0) {
      drawSectionTitle(SECTION_LABELS[key]);
      for (const item of sections[key]) {
        ensureSpace(12);
        const dates = [item.startDate, item.current ? 'Present' : item.endDate].filter(Boolean).join(' – ');
        drawWrappedText(`${item.role} — ${item.company}`, 0, true, [headR, headG, headB], bodySize + 0.4);
        if (dates || item.location) {
          drawWrappedText([dates, item.location].filter(Boolean).join('  ·  '), 0, false, [100, 116, 139], bodySize - 0.8);
        }
        for (const bullet of item.bullets.filter(Boolean)) {
          drawWrappedText(`•  ${bullet}`, 3, false, [30, 41, 59], bodySize);
        }
        y += 2;
      }
    } else if (key === 'education' && sections.education.length > 0) {
      drawSectionTitle(SECTION_LABELS.education);
      for (const edu of sections.education) {
        ensureSpace(10);
        drawWrappedText(`${edu.degree}${edu.field ? ` in ${edu.field}` : ''} — ${edu.institution}`, 0, true, [headR, headG, headB]);
        const meta = [edu.startDate && edu.endDate ? `${edu.startDate} – ${edu.endDate}` : edu.endDate, edu.grade, edu.location].filter(Boolean).join('  ·  ');
        if (meta) drawWrappedText(meta, 0, false, [100, 116, 139], bodySize - 0.8);
        y += 1.5;
      }
    } else if (key === 'projects' && sections.projects.length > 0) {
      drawSectionTitle(SECTION_LABELS.projects);
      for (const proj of sections.projects) {
        ensureSpace(12);
        drawWrappedText(`${proj.name}${proj.role ? ` · ${proj.role}` : ''}`, 0, true, [headR, headG, headB]);
        if (proj.technologies) {
          drawWrappedText(`Stack: ${proj.technologies}`, 0, false, [71, 85, 105], bodySize - 0.6);
        }
        if (proj.description) drawWrappedText(proj.description);
        for (const bullet of proj.bullets.filter(Boolean)) {
          drawWrappedText(`•  ${bullet}`, 3);
        }
        y += 2;
      }
    } else if (key === 'technicalSkills' && sections.technicalSkills.length > 0) {
      drawSectionTitle(SECTION_LABELS.technicalSkills);
      drawWrappedText(sections.technicalSkills.join('  •  '));
      y += 1.5;
    } else if (key === 'softSkills' && sections.softSkills.length > 0) {
      drawSectionTitle(SECTION_LABELS.softSkills);
      drawWrappedText(sections.softSkills.join('  •  '));
      y += 1.5;
    } else if (key === 'certifications' && sections.certifications.length > 0) {
      drawSectionTitle(SECTION_LABELS.certifications);
      for (const cert of sections.certifications) {
        drawWrappedText(`•  ${cert.name} — ${cert.issuer}${cert.date ? ` (${cert.date})` : ''}`, 2);
      }
      y += 1.5;
    } else if (key === 'achievements' && sections.achievements.length > 0) {
      drawSectionTitle(SECTION_LABELS.achievements);
      for (const ach of sections.achievements.filter(Boolean)) {
        drawWrappedText(`•  ${ach}`, 2);
      }
      y += 1.5;
    } else if (key === 'languages' && sections.languages.length > 0) {
      drawSectionTitle(SECTION_LABELS.languages);
      drawWrappedText(sections.languages.map((l) => `${l.name} (${l.proficiency})`).join('  •  '));
      y += 1.5;
    } else if (key === 'publications' && sections.publications.length > 0) {
      drawSectionTitle(SECTION_LABELS.publications);
      for (const pub of sections.publications) {
        drawWrappedText(`•  ${pub.title} — ${pub.publisher}${pub.date ? ` (${pub.date})` : ''}`, 2);
      }
      y += 1.5;
    } else if (key === 'references' && sections.references.length > 0) {
      drawSectionTitle(SECTION_LABELS.references);
      for (const ref of sections.references) {
        drawWrappedText(`${ref.name} — ${ref.title}, ${ref.company}${ref.contact ? ` (${ref.contact})` : ''}`);
      }
      y += 1.5;
    }
  }

  const safeTitle = (resume.title || 'ResuVexa_Resume').replace(/[^a-zA-Z0-9_-]+/g, '_');
  doc.save(`${safeTitle}.pdf`);
}
