import {
  AlignmentType,
  BorderStyle,
  Document,
  HeadingLevel,
  Packer,
  Paragraph,
  TextRun,
} from 'docx';
import { ResumeRecord } from '../src/types.ts';
import { SECTION_LABELS } from '../src/data/templates.ts';

function cleanHex(hex: string, fallback = '1E293B'): string {
  const cleaned = (hex || '').replace('#', '').trim();
  return /^[0-9A-Fa-f]{6}$/.test(cleaned) ? cleaned : fallback;
}

export async function generateResumeDocx(resume: ResumeRecord): Promise<Buffer> {
  const { personal, sections, design } = resume;
  const headingHex = cleanHex(design.headingColor, '0F172A');
  const accentHex = cleanHex(design.accentColor, '2563EB');

  const children: Paragraph[] = [];

  // Header
  children.push(
    new Paragraph({
      alignment: AlignmentType.LEFT,
      spacing: { after: 60 },
      children: [
        new TextRun({
          text: personal.fullName || 'Your Name',
          bold: true,
          size: 36,
          color: headingHex,
          font: design.fontFamily,
        }),
      ],
    })
  );

  if (personal.professionalTitle) {
    children.push(
      new Paragraph({
        spacing: { after: 80 },
        children: [
          new TextRun({
            text: personal.professionalTitle,
            bold: true,
            size: 22,
            color: accentHex,
            font: design.fontFamily,
          }),
        ],
      })
    );
  }

  const contactParts = [
    personal.email,
    personal.phone,
    personal.location,
    personal.linkedin,
    personal.github,
    personal.portfolio,
  ].filter(Boolean);

  if (contactParts.length > 0) {
    children.push(
      new Paragraph({
        spacing: { after: 180 },
        border: {
          bottom: { color: accentHex, space: 6, style: BorderStyle.SINGLE, size: 6 },
        },
        children: [
          new TextRun({
            text: contactParts.join('  •  '),
            size: 18,
            color: '475569',
            font: design.fontFamily,
          }),
        ],
      })
    );
  }

  const addSectionHeading = (title: string) => {
    children.push(
      new Paragraph({
        heading: HeadingLevel.HEADING_2,
        spacing: { before: 200, after: 80 },
        border: {
          bottom: { color: 'CBD5E1', space: 4, style: BorderStyle.SINGLE, size: 4 },
        },
        children: [
          new TextRun({
            text: title.toUpperCase(),
            bold: true,
            size: 22,
            color: accentHex,
            font: design.fontFamily,
          }),
        ],
      })
    );
  };

  const hidden = new Set(sections.hiddenSections || []);
  for (const key of sections.sectionOrder) {
    if (hidden.has(key)) continue;

    if (key === 'summary' && sections.summary.trim()) {
      addSectionHeading(SECTION_LABELS.summary);
      children.push(
        new Paragraph({
          spacing: { after: 120 },
          children: [new TextRun({ text: sections.summary, size: 20, font: design.fontFamily })],
        })
      );
    } else if (key === 'objective' && sections.objective.trim()) {
      addSectionHeading(SECTION_LABELS.objective);
      children.push(
        new Paragraph({
          spacing: { after: 120 },
          children: [new TextRun({ text: sections.objective, size: 20, font: design.fontFamily })],
        })
      );
    } else if ((key === 'experience' || key === 'internships' || key === 'volunteer') && sections[key].length > 0) {
      addSectionHeading(SECTION_LABELS[key]);
      for (const item of sections[key]) {
        children.push(
          new Paragraph({
            spacing: { before: 80, after: 40 },
            children: [
              new TextRun({ text: `${item.role} — ${item.company}`, bold: true, size: 21, color: headingHex, font: design.fontFamily }),
              new TextRun({
                text: `   (${[item.startDate, item.current ? 'Present' : item.endDate].filter(Boolean).join(' – ')})`,
                size: 18,
                color: '64748B',
                font: design.fontFamily,
              }),
            ],
          })
        );
        if (item.location) {
          children.push(
            new Paragraph({
              spacing: { after: 40 },
              children: [new TextRun({ text: item.location, italics: true, size: 18, color: '64748B', font: design.fontFamily })],
            })
          );
        }
        for (const bullet of item.bullets.filter(Boolean)) {
          children.push(
            new Paragraph({
              bullet: { level: 0 },
              spacing: { after: 40 },
              children: [new TextRun({ text: bullet, size: 20, font: design.fontFamily })],
            })
          );
        }
      }
    } else if (key === 'education' && sections.education.length > 0) {
      addSectionHeading(SECTION_LABELS.education);
      for (const edu of sections.education) {
        children.push(
          new Paragraph({
            spacing: { before: 80, after: 30 },
            children: [
              new TextRun({ text: `${edu.degree}${edu.field ? ` in ${edu.field}` : ''}`, bold: true, size: 21, color: headingHex, font: design.fontFamily }),
              new TextRun({ text: ` — ${edu.institution}`, size: 20, font: design.fontFamily }),
            ],
          })
        );
        children.push(
          new Paragraph({
            spacing: { after: 60 },
            children: [
              new TextRun({
                text: [edu.startDate && edu.endDate ? `${edu.startDate} – ${edu.endDate}` : edu.endDate, edu.grade, edu.location]
                  .filter(Boolean)
                  .join('  •  '),
                size: 18,
                color: '64748B',
                font: design.fontFamily,
              }),
            ],
          })
        );
      }
    } else if (key === 'projects' && sections.projects.length > 0) {
      addSectionHeading(SECTION_LABELS.projects);
      for (const proj of sections.projects) {
        children.push(
          new Paragraph({
            spacing: { before: 80, after: 30 },
            children: [
              new TextRun({ text: proj.name, bold: true, size: 21, color: headingHex, font: design.fontFamily }),
              ...(proj.role ? [new TextRun({ text: ` · ${proj.role}`, size: 19, color: accentHex, font: design.fontFamily })] : []),
            ],
          })
        );
        if (proj.technologies) {
          children.push(
            new Paragraph({
              spacing: { after: 40 },
              children: [new TextRun({ text: `Technologies: ${proj.technologies}`, italics: true, size: 18, color: '475569', font: design.fontFamily })],
            })
          );
        }
        if (proj.description) {
          children.push(
            new Paragraph({
              spacing: { after: 40 },
              children: [new TextRun({ text: proj.description, size: 20, font: design.fontFamily })],
            })
          );
        }
        for (const bullet of proj.bullets.filter(Boolean)) {
          children.push(
            new Paragraph({
              bullet: { level: 0 },
              spacing: { after: 40 },
              children: [new TextRun({ text: bullet, size: 20, font: design.fontFamily })],
            })
          );
        }
      }
    } else if (key === 'technicalSkills' && sections.technicalSkills.length > 0) {
      addSectionHeading(SECTION_LABELS.technicalSkills);
      children.push(
        new Paragraph({
          spacing: { after: 100 },
          children: [new TextRun({ text: sections.technicalSkills.join('  •  '), size: 20, font: design.fontFamily })],
        })
      );
    } else if (key === 'softSkills' && sections.softSkills.length > 0) {
      addSectionHeading(SECTION_LABELS.softSkills);
      children.push(
        new Paragraph({
          spacing: { after: 100 },
          children: [new TextRun({ text: sections.softSkills.join('  •  '), size: 20, font: design.fontFamily })],
        })
      );
    } else if (key === 'certifications' && sections.certifications.length > 0) {
      addSectionHeading(SECTION_LABELS.certifications);
      for (const cert of sections.certifications) {
        children.push(
          new Paragraph({
            bullet: { level: 0 },
            spacing: { after: 40 },
            children: [
              new TextRun({ text: cert.name, bold: true, size: 20, font: design.fontFamily }),
              new TextRun({ text: ` — ${cert.issuer}${cert.date ? ` (${cert.date})` : ''}`, size: 19, color: '475569', font: design.fontFamily }),
            ],
          })
        );
      }
    } else if (key === 'achievements' && sections.achievements.length > 0) {
      addSectionHeading(SECTION_LABELS.achievements);
      for (const ach of sections.achievements.filter(Boolean)) {
        children.push(
          new Paragraph({
            bullet: { level: 0 },
            spacing: { after: 40 },
            children: [new TextRun({ text: ach, size: 20, font: design.fontFamily })],
          })
        );
      }
    } else if (key === 'languages' && sections.languages.length > 0) {
      addSectionHeading(SECTION_LABELS.languages);
      children.push(
        new Paragraph({
          spacing: { after: 100 },
          children: [
            new TextRun({
              text: sections.languages.map((l) => `${l.name} (${l.proficiency})`).join('  •  '),
              size: 20,
              font: design.fontFamily,
            }),
          ],
        })
      );
    } else if (key === 'publications' && sections.publications.length > 0) {
      addSectionHeading(SECTION_LABELS.publications);
      for (const pub of sections.publications) {
        children.push(
          new Paragraph({
            bullet: { level: 0 },
            spacing: { after: 40 },
            children: [
              new TextRun({ text: pub.title, bold: true, size: 20, font: design.fontFamily }),
              new TextRun({ text: ` — ${pub.publisher}${pub.date ? ` (${pub.date})` : ''}`, size: 19, color: '475569', font: design.fontFamily }),
            ],
          })
        );
      }
    } else if (key === 'references' && sections.references.length > 0) {
      addSectionHeading(SECTION_LABELS.references);
      for (const ref of sections.references) {
        children.push(
          new Paragraph({
            spacing: { after: 50 },
            children: [
              new TextRun({ text: `${ref.name} — ${ref.title}, ${ref.company}`, bold: true, size: 20, font: design.fontFamily }),
              new TextRun({ text: ref.contact ? ` (${ref.contact})` : '', size: 19, color: '475569', font: design.fontFamily }),
            ],
          })
        );
      }
    }
  }

  const doc = new Document({
    sections: [
      {
        properties: {
          page: {
            margin: {
              top: 720,
              right: 720,
              bottom: 720,
              left: 720,
            },
          },
        },
        children,
      },
    ],
  });

  return await Packer.toBuffer(doc);
}
