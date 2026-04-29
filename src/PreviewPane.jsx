import React, { useState, useEffect, useRef } from 'react';
import { FIXED_METADATA } from './constants';

function x(s) {
  return String(s || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function ph(t) {
  return `<span class="doc-placeholder">${t}</span>`;
}

function d(v, fb) {
  const text = v ? x(v).replace(/\n/g, '<br/>') : ph(fb || "—");
  return text;
}

let pageCounter = 1;

function PrevPage({ label, children, hidePageNum = false, isChapter = false }) {
  let currentPg = "";
  if (!hidePageNum && isChapter) {
    currentPg = pageCounter++;
  }
  return (
    <div className="page-wrap">
      <div className="page-label">{label}</div>
      <div className="doc-page">
        {children}
        <div className="doc-footer">
          <span style={{ float: 'left' }}>{FIXED_METADATA.footerText}</span>
          {!hidePageNum && currentPg && <span style={{ float: 'right' }}>Page {currentPg}</span>}
        </div>
      </div>
    </div>
  );
}

export default function PreviewPane(props) {
  const {
    projectTitle, students, monthYear,
    guideName, hodName, coordinatorName,
    abstractText, chapters, figures, tables
  } = props;

  const { college, department, degree } = FIXED_METADATA;
  const containerRef = useRef(null);
  const [scale, setScale] = useState(1);

  // Auto-fit A4 scaling logic
  useEffect(() => {
    const handleResize = () => {
      if (containerRef.current) {
        const width = containerRef.current.clientWidth;
        // .preview-content has 32px padding = 64px total
        const available = width - 64;
        if (available < 794) {
          setScale(available / 794);
        } else {
          setScale(1);
        }
      }
    };
    window.addEventListener('resize', handleResize);
    const observer = new ResizeObserver(handleResize);
    if (containerRef.current) observer.observe(containerRef.current);
    handleResize();
    
    return () => {
      window.removeEventListener('resize', handleResize);
      observer.disconnect();
    };
  }, []);

  pageCounter = 1;

  const validStudents = students.filter(s => s.name.trim() || s.reg_no.trim());
  const validFigures = figures.filter(f => f.caption.trim() || f.image_base64);
  const validTables = tables.filter(t => t.caption.trim() || t.image_base64);

  const getProcessedHtml = (content, placeholder) => {
    let html = d(content, placeholder);
    
    html = html.replace(/\[\[FIG (\d+)\]\]/gi, (match, num) => {
      const idx = parseInt(num) - 1;
      const fig = figures[idx];
      if (fig && fig.image_base64) {
        return `<div style="text-align: center; margin: 24px 0;">
          <img src="${fig.image_base64}" style="max-width: 100%; max-height: 400px; object-fit: contain;" />
          <div style="font-size: 13px; font-style: italic; margin-top: 8px;">Fig ${num}: ${fig.caption}</div>
        </div>`;
      } else if (fig) {
        return `<div style="text-align: center; margin: 24px 0;">
          <div style="background: #f8fafc; border: 1px dashed #cbd5e1; height: 100px; display: flex; align-items: center; justify-content: center; font-size: 12px; color: #94a3b8;">[ Image Placeholder ]</div>
          <div style="font-size: 13px; font-style: italic; margin-top: 8px;">Fig ${num}: ${fig.caption}</div>
        </div>`;
      }
      return match;
    });

    html = html.replace(/\[\[TABLE (\d+)\]\]/gi, (match, num) => {
      const idx = parseInt(num) - 1;
      const tbl = tables[idx];
      if (tbl && tbl.image_base64) {
        return `<div style="text-align: center; margin: 24px 0;">
          <div style="font-size: 13px; font-weight: bold; margin-bottom: 8px;">Table ${num}: ${tbl.caption}</div>
          <img src="${tbl.image_base64}" style="max-width: 100%; max-height: 400px; object-fit: contain;" />
        </div>`;
      } else if (tbl) {
        return `<div style="text-align: center; margin: 24px 0;">
          <div style="font-size: 13px; font-weight: bold; margin-bottom: 8px;">Table ${num}: ${tbl.caption}</div>
          <div style="background: #f8fafc; border: 1px dashed #cbd5e1; height: 100px; display: flex; align-items: center; justify-content: center; font-size: 12px; color: #94a3b8;">[ Table Placeholder ]</div>
        </div>`;
      }
      return match;
    });

    return html;
  };

  return (
    <div className="preview-content" ref={containerRef}>
      <div style={{ zoom: scale, transformOrigin: 'top center' }}>
        {/* Cover Page */}
        <PrevPage label="Page 1 — Cover" hidePageNum>
          <div className="doc-body doc-center doc-bold" style={{ fontSize: '16px', marginBottom: '4px' }}>{college}</div>
          <div className="doc-body doc-center doc-bold">{department}</div>
          <div className="doc-body doc-center doc-italic" style={{ marginBottom: '24px' }}>{degree}</div>
          <div className="doc-line"></div>
          <div className="doc-gap"></div>
          
          <div className="doc-body doc-center">PROJECT REPORT ON</div>
          <div className="doc-gap-sm"></div>
          <div className="doc-h1" style={{ fontSize: '18px', margin: '12px 0' }}>{d(projectTitle, "Project Title")}</div>
          <div className="doc-gap"></div>
          
          <div className="doc-body doc-center doc-italic" style={{ fontSize: '12px' }}>
            Submitted in partial fulfillment of the requirements for the award of the degree of
          </div>
          <div className="doc-body doc-center doc-bold" style={{ margin: '8px 0' }}>{degree}</div>
          <div className="doc-gap"></div>
          
          <div className="doc-body doc-center">Submitted by</div>
          <div className="doc-gap-sm"></div>
          <table style={{ width: '100%', borderCollapse: 'collapse', marginTop: '16px' }}>
            <tbody>
              {validStudents.length > 0 ? (
                validStudents.map((s, i) => (
                  <tr key={i}>
                    <td style={{ textAlign: 'center', padding: '6px 20px', fontSize: '14px', fontWeight: 'bold' }}>{d(s.name, "Student Name")}</td>
                    <td style={{ textAlign: 'center', padding: '6px 20px', fontSize: '14px' }}>{d(s.reg_no, "Reg No")}</td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td style={{ textAlign: 'center', padding: '6px 20px', fontSize: '14px' }}>{ph("Student Name")}</td>
                  <td style={{ textAlign: 'center', padding: '6px 20px', fontSize: '14px' }}>{ph("Reg No")}</td>
                </tr>
              )}
            </tbody>
          </table>
          
          <div className="doc-gap"></div>
          <div className="doc-line"></div>
          <div className="doc-body doc-center doc-bold" style={{ marginTop: '16px' }}>{d(monthYear, "Month Year")}</div>
        </PrevPage>

        {/* Certificate Page */}
        <PrevPage label="Page 2 — Certificate" hidePageNum>
          <div className="doc-h1 doc-underline" style={{ marginBottom: '30px' }}>CERTIFICATE</div>
          <div className="doc-body doc-justify" style={{ marginTop: '16px' }}>
            This is to certify that the project report entitled "<strong>{d(projectTitle, "Project Title")}</strong>" is a bonafide record of the project work done by <strong>{validStudents.map(s => s.name).join(", ") || ph("Student Names")}</strong> (Register Numbers: {validStudents.map(s => s.reg_no).join(", ") || ph("Reg Nos")}) in partial fulfillment of the requirements for the award of the degree of <em>{degree}</em> during the academic year {d(monthYear, "Month Year")}. The project work was carried out under our supervision and guidance.
          </div>
          <table className="sig-table" style={{ marginTop: '80px' }}>
            <tbody>
              <tr>
                <td>
                  <div className="doc-body doc-bold">Project Guide</div>
                  <div className="doc-gap" style={{ height: '50px' }}></div>
                  <div className="doc-body">{d(guideName, "Guide Name")}</div>
                </td>
                <td>
                  <div className="doc-body doc-bold">Head of Department</div>
                  <div className="doc-gap" style={{ height: '50px' }}></div>
                  <div className="doc-body">{d(hodName, "HOD Name")}</div>
                </td>
              </tr>
            </tbody>
          </table>
        </PrevPage>

        {/* Acknowledgement Page */}
        <PrevPage label="Page 3 — Acknowledgement" hidePageNum>
          <div className="doc-h1 doc-underline" style={{ marginBottom: '30px' }}>ACKNOWLEDGEMENT</div>
          <div className="doc-body doc-justify">
            We, <strong>{validStudents.map(s => s.name).join(", ") || ph("Student Names")}</strong>, express our sincere gratitude to <strong>{d(guideName, "Guide Name")}</strong>, our project guide, for the invaluable guidance and support throughout this project. We also thank <strong>{d(coordinatorName, "Coordinator Name")}</strong>, Project Coordinator, for timely assistance. We are grateful to <strong>{d(hodName, "HOD Name")}</strong>, Head of the Department, for the encouragement and facilities provided. We extend our thanks to all faculty members and staff of {department}, {college}. Finally, we thank our family and friends for their constant support.
          </div>
        </PrevPage>

        {/* Abstract Page */}
        <PrevPage label="Page 4 — Abstract" hidePageNum>
          <div className="doc-h1 doc-underline" style={{ marginBottom: '24px' }}>ABSTRACT</div>
          <div className="doc-body doc-bold" style={{ marginBottom: '12px' }}>Title: {d(projectTitle, "Project Title")}</div>
          <div className="doc-body doc-justify" dangerouslySetInnerHTML={{ __html: d(abstractText, "Write your abstract in the editor on the left...") }} />
        </PrevPage>

        {/* Table of Contents */}
        <PrevPage label="Page 5 — Table of Contents" hidePageNum>
          <div className="doc-h1 doc-underline" style={{ marginBottom: '24px' }}>TABLE OF CONTENTS</div>
          <div className="doc-body doc-italic" style={{ color: '#64748b', fontSize: '13px', textAlign: 'center', marginBottom: 20 }}>
            (Note: Visual page numbers are estimated here for previewing purposes. The final downloaded document uses dynamically accurate Word fields.)
          </div>
          <div className="toc-row"><span>Certificate</span><span className="toc-dots"></span><span>i</span></div>
          <div className="toc-row"><span>Acknowledgement</span><span className="toc-dots"></span><span>ii</span></div>
          <div className="toc-row"><span>Abstract</span><span className="toc-dots"></span><span>iii</span></div>
          <div className="toc-row"><span>List of Figures</span><span className="toc-dots"></span><span>iv</span></div>
          <div className="toc-row"><span>List of Tables</span><span className="toc-dots"></span><span>v</span></div>
          <div className="doc-gap-sm"></div>
          {chapters.map((ch, i) => {
            const estimatedPage = 1 + (i * 2); // Extremely rough estimate for preview UI
            return (
              <React.Fragment key={`toc-ch-${i}`}>
                <div className="toc-row" style={{ fontWeight: 'bold', marginTop: '8px' }}>
                  <span>{i + 1}. {ch.title}</span><span className="toc-dots"></span><span>{estimatedPage}</span>
                </div>
                {ch.sections.map((sec, sIdx) => (
                  <React.Fragment key={`toc-sec-${sIdx}`}>
                    <div className="toc-row toc-indent">
                      <span>{i + 1}.{sIdx + 1} {sec.title}</span><span className="toc-dots"></span><span>{estimatedPage}</span>
                    </div>
                    {sec.subsections && sec.subsections.map((sub, ssIdx) => (
                      <div key={`toc-sub-${ssIdx}`} className="toc-row toc-indent-2">
                        <span>{i + 1}.{sIdx + 1}.{ssIdx + 1} {d(sub.title, "Subsection")}</span><span className="toc-dots"></span><span>{estimatedPage}</span>
                      </div>
                    ))}
                  </React.Fragment>
                ))}
              </React.Fragment>
            );
          })}
        </PrevPage>

        {/* Chapters */}
        {chapters.map((ch, i) => (
          <PrevPage key={`prev-chap-${i}`} label={`Chapter ${i + 1} — ${ch.title}`} isChapter>
            <div className="doc-h2">CHAPTER {i + 1}</div>
            <div className="doc-h1" style={{ marginBottom: '24px' }}>{ch.title.toUpperCase()}</div>
            {ch.content && <div className="doc-body doc-justify" dangerouslySetInnerHTML={{ __html: getProcessedHtml(ch.content, "Chapter introduction...") }} />}
            
            {ch.sections.map((sec, sIdx) => (
              <div key={`sec-${sIdx}`} style={{marginTop: '24px'}}>
                <div className="doc-h3" style={{ fontSize: '15px', textAlign: 'left', marginBottom: '8px' }}>{i + 1}.{sIdx + 1} {sec.title}</div>
                <div className="doc-body doc-justify" dangerouslySetInnerHTML={{ __html: getProcessedHtml(sec.content, "Section content goes here.") }} />
                
                {sec.subsections && sec.subsections.map((sub, ssIdx) => (
                  <div key={`sub-${ssIdx}`} style={{marginTop: '16px'}}>
                    <div className="doc-h3" style={{ fontSize: '14px', textAlign: 'left', marginBottom: '8px' }}>{i + 1}.{sIdx + 1}.{ssIdx + 1} {d(sub.title, "Subsection Title")}</div>
                    <div className="doc-body doc-justify" dangerouslySetInnerHTML={{ __html: getProcessedHtml(sub.content, "Subsection content goes here.") }} />
                  </div>
                ))}
              </div>
            ))}
          </PrevPage>
        ))}
      </div>
    </div>
  );
}
