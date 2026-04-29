import React, { useState } from 'react';
import { Download, Loader2 } from 'lucide-react';
import EditorPane from './EditorPane';
import PreviewPane from './PreviewPane';
import { FIXED_CHAPTERS, FIXED_METADATA } from './constants';

export default function App() {
  const [activeTab, setActiveTab] = useState('cover');
  
  // Cover Page State
  const [projectTitle, setProjectTitle] = useState('Smart Attendance System Using Face Recognition');
  const [students, setStudents] = useState([
    { name: 'John Doe', reg_no: '20116001' },
    { name: 'Jane Smith', reg_no: '20116002' }
  ]);
  const [monthYear, setMonthYear] = useState('May 2025');

  // Certificate State
  const [guideName, setGuideName] = useState('Dr. Priya Rajan');
  const [hodName, setHodName] = useState('Prof. Suresh Kumar');

  // Acknowledgement State
  const [coordinatorName, setCoordinatorName] = useState('Dr. Anitha Krishnan');

  // Abstract State
  const [abstractText, setAbstractText] = useState('');

  // Chapters State
  const [chapters, setChapters] = useState(
    FIXED_CHAPTERS.map(ch => ({ 
      title: ch.title, 
      content: '', 
      sections: ch.sections.map(secTitle => ({
        title: secTitle,
        content: '',
        subsections: []
      }))
    }))
  );

  // Figures & Tables
  const [figures, setFigures] = useState([]);
  const [tables, setTables] = useState([]);

  const [loading, setLoading] = useState(false);

  const handleDownload = async () => {
    setLoading(true);
    
    // Clean up empty fields if necessary
    const cleanedStudents = students.filter(s => s.name.trim());
    const cleanedFigures = figures.filter(f => f.caption.trim());
    const cleanedTables = tables.filter(t => t.caption.trim());

    const payload = {
      project_title: projectTitle,
      students: cleanedStudents,
      month_year: monthYear,
      guide_name: guideName,
      hod_name: hodName,
      coordinator_name: coordinatorName,
      abstract_text: abstractText,
      chapters: chapters,
      figures: cleanedFigures,
      tables: cleanedTables
    };

    try {
      const res = await fetch('http://localhost:8001/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      
      if (!res.ok) {
        const err = await res.json().catch(() => ({ detail: 'Server error' }));
        throw new Error(err.detail);
      }
      
      const blob = await res.blob();
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `report_${projectTitle.replace(/[^a-z0-9]/gi, '_').slice(0, 40)}.docx`;
      a.click();
      URL.revokeObjectURL(a.href);
    } catch (err) {
      alert(`Error: ${err.message}. Make sure the backend is running on port 8001.`);
    } finally {
      setLoading(false);
    }
  };

  const appState = {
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
  };

  return (
    <>
      <header className="app-header">
        <div className="app-header-left">
          <div className="app-logo">📄</div>
          <div className="app-title">
            <h1>ReportForge</h1>
            <p>Academic Project Report Generator — SOE CUSAT</p>
          </div>
        </div>
      </header>

      <main className="main-content">
        <EditorPane
          activeTab={activeTab}
          setActiveTab={setActiveTab}
          {...appState}
        />

        <div className="preview-pane glass-panel">
          <div className="preview-header">
            <div className="preview-title">Live Preview</div>
            <button 
              className="btn-primary" 
              onClick={handleDownload}
              disabled={loading}
            >
              {loading ? <Loader2 className="spinner" size={16} /> : <Download size={16} />}
              {loading ? 'Generating...' : 'Download Report (.docx)'}
            </button>
          </div>
          <PreviewPane {...appState} />
        </div>
      </main>
    </>
  );
}
