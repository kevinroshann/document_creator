import React from 'react';
import { FIXED_CHAPTERS } from './constants';
import { FileText, BookOpen, Image, Table, Users, Award, Heart, Plus, Trash2 } from 'lucide-react';

export default function EditorPane(props) {
  const {
    activeTab, setActiveTab,
    projectTitle, setProjectTitle,
    students, setStudents,
    monthYear, setMonthYear,
    guideName, setGuideName,
    hodName, setHodName,
    coordinatorName, setCoordinatorName,
    abstractText, setAbstractText,
    chapters, setChapters,
    figures, setFigures,
    tables, setTables
  } = props;

  const handleStudentChange = (idx, field, value) => {
    const newStus = [...students];
    newStus[idx][field] = value;
    setStudents(newStus);
  };
  const addStudent = () => setStudents([...students, { name: '', reg_no: '' }]);
  const removeStudent = (idx) => setStudents(students.filter((_, i) => i !== idx));

  const handleChapterChange = (cIdx, newContent) => {
    const newChaps = [...chapters];
    newChaps[cIdx].content = newContent;
    setChapters(newChaps);
  };

  const handleSectionChange = (cIdx, sIdx, newContent) => {
    const newChaps = [...chapters];
    newChaps[cIdx].sections[sIdx].content = newContent;
    setChapters(newChaps);
  };

  const handleSubsectionChange = (cIdx, sIdx, ssIdx, field, value) => {
    const newChaps = [...chapters];
    newChaps[cIdx].sections[sIdx].subsections[ssIdx][field] = value;
    setChapters(newChaps);
  };
  const addSubsection = (cIdx, sIdx) => {
    const newChaps = [...chapters];
    newChaps[cIdx].sections[sIdx].subsections.push({ title: '', content: '' });
    setChapters(newChaps);
  };
  const removeSubsection = (cIdx, sIdx, ssIdx) => {
    const newChaps = [...chapters];
    newChaps[cIdx].sections[sIdx].subsections.splice(ssIdx, 1);
    setChapters(newChaps);
  };

  const handleMediaUpload = (e, index, isFigure) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        const base64 = event.target.result;
        if (isFigure) {
          const newFigs = [...figures];
          newFigs[index].image_base64 = base64;
          setFigures(newFigs);
        } else {
          const newTabs = [...tables];
          newTabs[index].image_base64 = base64;
          setTables(newTabs);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const insertMediaTag = (tag, currentContent, setter) => {
    setter(currentContent + `\n${tag}\n`);
  };

  const MediaToolbar = ({ content, setContent }) => {
    if (figures.length === 0 && tables.length === 0) return null;
    return (
      <div style={{display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 6}}>
        {figures.map((f, i) => (
          <button key={`f-${i}`} className="btn-secondary" style={{padding: '3px 8px', fontSize: 11, background: '#f0fdf4', borderColor: '#bbf7d0', color: '#166534'}} onClick={() => insertMediaTag(`[[FIG ${i+1}]]`, content, setContent)}>
            🖼️ Insert Fig {i+1}
          </button>
        ))}
        {tables.map((t, i) => (
          <button key={`t-${i}`} className="btn-secondary" style={{padding: '3px 8px', fontSize: 11, background: '#eff6ff', borderColor: '#bfdbfe', color: '#1e40af'}} onClick={() => insertMediaTag(`[[TABLE ${i+1}]]`, content, setContent)}>
            📊 Insert Table {i+1}
          </button>
        ))}
      </div>
    );
  };

  return (
    <div className="editor-pane glass-panel">
      {/* Sidebar Navigation */}
      <div className="sidebar-tabs">
        <button className={`tab-btn ${activeTab === 'cover' ? 'active' : ''}`} onClick={() => setActiveTab('cover')}><Users size={16} /> Cover Page</button>
        <button className={`tab-btn ${activeTab === 'cert' ? 'active' : ''}`} onClick={() => setActiveTab('cert')}><Award size={16} /> Certificate</button>
        <button className={`tab-btn ${activeTab === 'ack' ? 'active' : ''}`} onClick={() => setActiveTab('ack')}><Heart size={16} /> Acknowledgement</button>
        <button className={`tab-btn ${activeTab === 'abstract' ? 'active' : ''}`} onClick={() => setActiveTab('abstract')}><FileText size={16} /> Abstract</button>
        
        <div style={{ margin: '16px 20px 8px', fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.5px', color: 'var(--text-secondary)', fontWeight: 600 }}>Chapters</div>
        {FIXED_CHAPTERS.map((ch, idx) => (
          <button key={`chap-${idx}`} className={`tab-btn ${activeTab === 'chapter-' + idx ? 'active' : ''}`} onClick={() => setActiveTab('chapter-' + idx)}>
            <BookOpen size={16} /> Ch {idx + 1}: {ch.title.split(' ')[0]}
          </button>
        ))}

        <div style={{ margin: '16px 20px 8px', fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.5px', color: 'var(--text-secondary)', fontWeight: 600 }}>Media</div>
        <button className={`tab-btn ${activeTab === 'figures' ? 'active' : ''}`} onClick={() => setActiveTab('figures')}><Image size={16} /> List of Figures</button>
        <button className={`tab-btn ${activeTab === 'tables' ? 'active' : ''}`} onClick={() => setActiveTab('tables')}><Table size={16} /> List of Tables</button>
      </div>

      {/* Editor Content Area */}
      <div className="editor-content animate-in" key={activeTab}>
        {activeTab === 'cover' && (
          <div className="textarea-wrapper">
            <div className="editor-header"><h2>Cover Page</h2><p>Basic project details and student information.</p></div>
            <label className="input-label">Project Title</label>
            <input type="text" className="text-input" value={projectTitle} onChange={e => setProjectTitle(e.target.value)} />
            
            <label className="input-label" style={{marginTop: 16}}>Students</label>
            {students.map((s, i) => (
              <div key={i} className="card-row">
                <div style={{display: 'flex', gap: 10}}>
                  <div style={{flex: 1}}><input type="text" className="text-input" placeholder="Name" value={s.name} onChange={e => handleStudentChange(i, 'name', e.target.value)} /></div>
                  <div style={{flex: 1}}><input type="text" className="text-input" placeholder="Reg No" value={s.reg_no} onChange={e => handleStudentChange(i, 'reg_no', e.target.value)} /></div>
                  <button className="icon-btn-danger" onClick={() => removeStudent(i)}><Trash2 size={16}/></button>
                </div>
              </div>
            ))}
            <button className="btn-secondary" onClick={addStudent} style={{marginBottom: 16}}><Plus size={14}/> Add Student</button>
            
            <label className="input-label">Month & Year</label>
            <input type="text" className="text-input" value={monthYear} onChange={e => setMonthYear(e.target.value)} />
          </div>
        )}

        {activeTab === 'cert' && (
          <div className="textarea-wrapper">
            <div className="editor-header"><h2>Certificate</h2><p>Signatories for the certificate.</p></div>
            <label className="input-label">Project Guide Name</label>
            <input type="text" className="text-input" value={guideName} onChange={e => setGuideName(e.target.value)} />
            <label className="input-label" style={{marginTop: 16}}>Head of Department</label>
            <input type="text" className="text-input" value={hodName} onChange={e => setHodName(e.target.value)} />
          </div>
        )}

        {activeTab === 'ack' && (
          <div className="textarea-wrapper">
            <div className="editor-header"><h2>Acknowledgement</h2><p>Specify the project coordinator.</p></div>
            <label className="input-label">Project Coordinator Name</label>
            <input type="text" className="text-input" value={coordinatorName} onChange={e => setCoordinatorName(e.target.value)} />
          </div>
        )}

        {activeTab === 'abstract' && (
          <div className="textarea-wrapper">
            <div className="editor-header"><h2>Abstract</h2><p>Project summary (150-250 words).</p></div>
            <textarea value={abstractText} onChange={(e) => setAbstractText(e.target.value)} />
          </div>
        )}

        {activeTab.startsWith('chapter-') && (() => {
          const cIdx = parseInt(activeTab.split('-')[1], 10);
          const chapter = chapters[cIdx];
          if (!chapter) return null;
          return (
            <div className="textarea-wrapper">
              <div className="editor-header">
                <h2>{cIdx + 1}. {chapter.title}</h2>
                <div style={{fontSize: 12, color: 'var(--text-secondary)', marginTop: 8}}>
                  <strong>Tip:</strong> Use the media buttons below the text areas to instantly insert a Figure or Table at your cursor!
                </div>
              </div>
              
              <label className="input-label">Chapter Introduction</label>
              <MediaToolbar content={chapter.content} setContent={v => handleChapterChange(cIdx, v)} />
              <textarea style={{minHeight: 100, marginBottom: 20}} placeholder={`Introductory content for Chapter ${cIdx + 1}...`} value={chapter.content} onChange={e => handleChapterChange(cIdx, e.target.value)} />
              
              {chapter.sections.map((sec, sIdx) => (
                <div key={`sec-${sIdx}`} className="section-card">
                  <h3 style={{fontSize: 14, fontWeight: 600, color: 'var(--text-primary)', marginBottom: 10}}>
                    {cIdx + 1}.{sIdx + 1} {sec.title}
                  </h3>
                  <MediaToolbar content={sec.content} setContent={v => handleSectionChange(cIdx, sIdx, v)} />
                  <textarea style={{minHeight: 120}} placeholder={`Content for ${sec.title}...`} value={sec.content} onChange={e => handleSectionChange(cIdx, sIdx, e.target.value)} />
                  
                  {/* Subsections */}
                  <div style={{marginTop: 16, paddingLeft: 16, borderLeft: '2px solid #e2e8f0'}}>
                    {sec.subsections.map((sub, ssIdx) => (
                      <div key={`sub-${ssIdx}`} style={{marginBottom: 16, background: '#fff', border: '1px solid #e2e8f0', borderRadius: 8, padding: 12}}>
                        <div style={{display: 'flex', gap: 10, marginBottom: 8}}>
                          <div style={{fontSize: 13, fontWeight: 600, paddingTop: 8, width: 45}}>{cIdx+1}.{sIdx+1}.{ssIdx+1}</div>
                          <div style={{flex: 1}}>
                            <input type="text" className="text-input" placeholder="Subsection Title" value={sub.title} onChange={e => handleSubsectionChange(cIdx, sIdx, ssIdx, 'title', e.target.value)} />
                          </div>
                          <button className="icon-btn-danger" onClick={() => removeSubsection(cIdx, sIdx, ssIdx)}><Trash2 size={16}/></button>
                        </div>
                        <MediaToolbar content={sub.content} setContent={v => handleSubsectionChange(cIdx, sIdx, ssIdx, 'content', v)} />
                        <textarea style={{minHeight: 80}} placeholder="Subsection content..." value={sub.content} onChange={e => handleSubsectionChange(cIdx, sIdx, ssIdx, 'content', e.target.value)} />
                      </div>
                    ))}
                    <button className="btn-secondary" onClick={() => addSubsection(cIdx, sIdx)}><Plus size={14}/> Add {cIdx+1}.{sIdx+1}.{sec.subsections.length + 1} Subsection</button>
                  </div>

                </div>
              ))}
            </div>
          );
        })()}

        {activeTab === 'figures' && (
          <div className="textarea-wrapper">
            <div className="editor-header"><h2>List of Figures</h2><p>Upload images here. To insert them into your text, use the Insert buttons in the chapter tabs!</p></div>
            {figures.map((fig, i) => (
              <div key={i} className="card-row">
                <div style={{display: 'flex', gap: 10, alignItems: 'center', marginBottom: 10}}>
                  <div style={{width: 70, textAlign: 'center', fontWeight: 'bold', color: '#86efac'}}>
                    [[FIG {i + 1}]]
                  </div>
                  <div style={{flex: 1}}><input type="text" className="text-input" placeholder="e.g. Block Diagram" value={fig.caption} onChange={e => {const n=[...figures]; n[i].caption=e.target.value; setFigures(n);}} /></div>
                  <button className="icon-btn-danger" onClick={() => setFigures(figures.filter((_, idx) => idx !== i))}><Trash2 size={16}/></button>
                </div>
                <div style={{display: 'flex', alignItems: 'center', gap: 10, paddingLeft: 80}}>
                  <input type="file" accept="image/*" onChange={(e) => handleMediaUpload(e, i, true)} style={{fontSize: 12, color: 'var(--text-secondary)'}} />
                  {fig.image_base64 && <span style={{fontSize: 11, color: '#10b981'}}>✓ Uploaded</span>}
                </div>
              </div>
            ))}
            <button className="btn-secondary" onClick={() => setFigures([...figures, {caption: '', image_base64: null}])}><Plus size={14}/> Add Figure</button>
          </div>
        )}

        {activeTab === 'tables' && (
          <div className="textarea-wrapper">
            <div className="editor-header"><h2>List of Tables</h2><p>Upload tables here. To insert them into your text, use the Insert buttons in the chapter tabs!</p></div>
            {tables.map((tbl, i) => (
              <div key={i} className="card-row">
                <div style={{display: 'flex', gap: 10, alignItems: 'center', marginBottom: 10}}>
                  <div style={{width: 90, textAlign: 'center', fontWeight: 'bold', color: '#93c5fd'}}>
                    [[TABLE {i + 1}]]
                  </div>
                  <div style={{flex: 1}}><input type="text" className="text-input" placeholder="e.g. Components List" value={tbl.caption} onChange={e => {const n=[...tables]; n[i].caption=e.target.value; setTables(n);}} /></div>
                  <button className="icon-btn-danger" onClick={() => setTables(tables.filter((_, idx) => idx !== i))}><Trash2 size={16}/></button>
                </div>
                <div style={{display: 'flex', alignItems: 'center', gap: 10, paddingLeft: 100}}>
                  <input type="file" accept="image/*" onChange={(e) => handleMediaUpload(e, i, false)} style={{fontSize: 12, color: 'var(--text-secondary)'}} />
                  {tbl.image_base64 && <span style={{fontSize: 11, color: '#10b981'}}>✓ Uploaded</span>}
                </div>
              </div>
            ))}
            <button className="btn-secondary" onClick={() => setTables([...tables, {caption: '', image_base64: null}])}><Plus size={14}/> Add Table</button>
          </div>
        )}
      </div>
    </div>
  );
}
