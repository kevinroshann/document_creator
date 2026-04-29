from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from pydantic import BaseModel
from typing import List, Optional
import tempfile, os, io, re, base64

from docx import Document
from docx.shared import Pt, Inches, Cm, RGBColor
from docx.enum.section import WD_SECTION_START
from docx.enum.text import WD_ALIGN_PARAGRAPH, WD_TAB_ALIGNMENT
from docx.enum.table import WD_TABLE_ALIGNMENT
from docx.oxml.ns import qn
from docx.oxml import OxmlElement
import copy

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# ── Data Models ────────────────────────────────────────────────────────────────

class Student(BaseModel):
    name: str
    reg_no: str

class Subsection(BaseModel):
    title: str
    content: str

class Section(BaseModel):
    title: str
    content: str
    subsections: List[Subsection] = []

class Chapter(BaseModel):
    title: str
    content: str
    sections: List[Section] = []

class Figure(BaseModel):
    caption: str
    chapter: int
    image_base64: Optional[str] = None

class TableEntry(BaseModel):
    caption: str
    chapter: int
    image_base64: Optional[str] = None

class ReportData(BaseModel):
    project_title: str
    students: List[Student]
    month_year: str
    guide_name: str
    hod_name: str
    coordinator_name: str
    abstract_text: str
    chapters: List[Chapter]
    figures: List[Figure] = []
    tables: List[TableEntry] = []

# ── Helpers ────────────────────────────────────────────────────────────────────

COLLEGE = "SCHOOL OF ENGINEERING, CUSAT"
DEPT    = "Division of Electronics Engineering"
DEGREE  = "B.Tech in Electronics and Communication Engineering"
FOOTER_TEXT = "Division of Electronics Engg, SOE CUSAT"

def set_font(run, name="Times New Roman", size=12, bold=False, italic=False, color=None):
    run.font.name = name
    run.font.size = Pt(size)
    run.font.bold = bold
    run.font.italic = italic
    if color:
        run.font.color.rgb = RGBColor(*color)

def add_paragraph(doc, text="", align=WD_ALIGN_PARAGRAPH.LEFT, bold=False,
                  italic=False, size=12, space_before=6, space_after=6,
                  font="Times New Roman", color=None, style=None):
    if style:
        try:
            p = doc.add_paragraph(style=style)
        except:
            p = doc.add_paragraph()
    else:
        p = doc.add_paragraph()
        
    p.alignment = align
    p.paragraph_format.space_before = Pt(space_before)
    p.paragraph_format.space_after  = Pt(space_after)
    if text:
        run = p.add_run(text)
        set_font(run, font, size, bold, italic, color)
    return p

def add_heading(doc, text, level=1, size=14, align=WD_ALIGN_PARAGRAPH.CENTER, underline=False, outline_level=None):
    p = doc.add_paragraph()
    p.alignment = align
    p.paragraph_format.space_before = Pt(12)
    p.paragraph_format.space_after  = Pt(8)
    
    if outline_level is not None:
        pPr = p._p.get_or_add_pPr()
        outlineLvl = OxmlElement('w:outlineLvl')
        outlineLvl.set(qn('w:val'), str(outline_level))
        pPr.append(outlineLvl)
        
    run = p.add_run(text)
    run.font.bold = True
    run.font.size = Pt(size)
    run.font.name = "Times New Roman"
    run.font.underline = underline
    return p

def add_page_break(doc):
    doc.add_page_break()

def set_page_margins(section, top=1, bottom=1, left=1.25, right=1):
    section.top_margin    = Inches(top)
    section.bottom_margin = Inches(bottom)
    section.left_margin   = Inches(left)
    section.right_margin  = Inches(right)

def add_footer(doc, text=FOOTER_TEXT):
    for i, section in enumerate(doc.sections):
        footer = section.footer
        footer.is_linked_to_previous = False
        p = footer.paragraphs[0] if footer.paragraphs else footer.add_paragraph()
        p.clear()
        
        p.paragraph_format.tab_stops.add_tab_stop(Inches(6.0), WD_TAB_ALIGNMENT.RIGHT)
        
        run = p.add_run(text)
        run.font.size = Pt(9)
        run.font.name = "Times New Roman"
        run.font.italic = True
        
        if i > 0:
            p.add_run('\tPage ')
            
            run_pg = p.add_run()
            run_pg.font.size = Pt(9)
            run_pg.font.name = "Times New Roman"
            fldSimple = OxmlElement('w:fldSimple')
            fldSimple.set(qn('w:instr'), 'PAGE')
            run_pg._r.append(fldSimple)

def setup_custom_styles(doc):
    for i in range(1, 5):
        try:
            style = doc.styles[f'Heading {i}']
            style.font.name = "Times New Roman"
            style.font.color.rgb = RGBColor(0, 0, 0)
            if i == 3: # Used for Figures
                style.font.size = Pt(11)
                style.font.italic = True
                style.font.bold = False
            elif i == 4: # Used for Tables
                style.font.size = Pt(11)
                style.font.bold = True
                style.font.italic = False
            else:
                style.font.bold = True
        except KeyError:
            pass

def insert_dynamic_toc(doc, instruction):
    p = doc.add_paragraph()
    run = p.add_run()
    
    fldChar1 = OxmlElement('w:fldChar')
    fldChar1.set(qn('w:fldCharType'), 'begin')
    
    instrText = OxmlElement('w:instrText')
    instrText.set(qn('xml:space'), 'preserve')
    instrText.text = instruction
    
    fldChar2 = OxmlElement('w:fldChar')
    fldChar2.set(qn('w:fldCharType'), 'separate')
    
    fldChar3 = OxmlElement('w:fldChar')
    fldChar3.set(qn('w:fldCharType'), 'end')
    
    run._r.append(fldChar1)
    run._r.append(instrText)
    run._r.append(fldChar2)
    run._r.append(fldChar3)
    
    add_paragraph(doc, "(Right-Click -> 'Update Field' to generate page numbers in MS Word)", italic=True, size=10)

def set_update_fields_on_open(doc):
    settings = doc.settings.element
    updateFields = OxmlElement('w:updateFields')
    updateFields.set(qn('w:val'), 'true')
    settings.append(updateFields)

# ── Inline Media Parser ────────────────────────────────────────────────────────

def process_inline_media(doc, text, figures, tables):
    lines = text.split('\n')
    for line in lines:
        line = line.strip()
        if not line:
            continue
            
        fig_match = re.match(r'^\[\[FIG\s+(\d+)\]\]$', line, re.IGNORECASE)
        tbl_match = re.match(r'^\[\[TABLE\s+(\d+)\]\]$', line, re.IGNORECASE)
        
        if fig_match:
            idx = int(fig_match.group(1)) - 1
            if 0 <= idx < len(figures):
                f = figures[idx]
                if f.image_base64:
                    try:
                        img_data = base64.b64decode(f.image_base64.split(",")[1] if "," in f.image_base64 else f.image_base64)
                        img_stream = io.BytesIO(img_data)
                        p = doc.add_paragraph()
                        p.alignment = WD_ALIGN_PARAGRAPH.CENTER
                        r = p.add_run()
                        r.add_picture(img_stream, width=Inches(5.5))
                    except Exception as e:
                        print("Error adding figure image:", e)
                
                # Use Heading 3 for LOF
                p_cap = add_paragraph(doc, f"Fig {idx + 1}: {f.caption}", align=WD_ALIGN_PARAGRAPH.CENTER, style='Heading 3')
                p_cap.paragraph_format.space_before = Pt(4)
                p_cap.paragraph_format.space_after = Pt(12)
            continue
            
        if tbl_match:
            idx = int(tbl_match.group(1)) - 1
            if 0 <= idx < len(tables):
                t = tables[idx]
                # Use Heading 4 for LOT
                p_cap = add_paragraph(doc, f"Table {idx + 1}: {t.caption}", align=WD_ALIGN_PARAGRAPH.CENTER, style='Heading 4')
                p_cap.paragraph_format.space_before = Pt(12)
                p_cap.paragraph_format.space_after = Pt(4)
                
                if t.image_base64:
                    try:
                        img_data = base64.b64decode(t.image_base64.split(",")[1] if "," in t.image_base64 else t.image_base64)
                        img_stream = io.BytesIO(img_data)
                        p = doc.add_paragraph()
                        p.alignment = WD_ALIGN_PARAGRAPH.CENTER
                        r = p.add_run()
                        r.add_picture(img_stream, width=Inches(5.5))
                    except Exception as e:
                        print("Error adding table image:", e)
            continue
            
        add_paragraph(doc, line, size=12, align=WD_ALIGN_PARAGRAPH.JUSTIFY, space_before=0, space_after=8)


# ── Page Builders ──────────────────────────────────────────────────────────────

def build_cover_page(doc, data: ReportData):
    section = doc.sections[0]
    set_page_margins(section)
    add_paragraph(doc, COLLEGE, align=WD_ALIGN_PARAGRAPH.CENTER, bold=True, size=16, space_before=24, space_after=4)
    add_paragraph(doc, DEPT,    align=WD_ALIGN_PARAGRAPH.CENTER, bold=True, size=13, space_before=0, space_after=4)
    add_paragraph(doc, DEGREE,  align=WD_ALIGN_PARAGRAPH.CENTER, italic=True, size=12, space_before=0, space_after=20)

    add_paragraph(doc, "PROJECT REPORT ON", align=WD_ALIGN_PARAGRAPH.CENTER, size=12, space_before=8, space_after=4)
    add_heading(doc, data.project_title.upper(), size=16, align=WD_ALIGN_PARAGRAPH.CENTER)

    add_paragraph(doc, "", space_before=20, space_after=4)
    add_paragraph(doc, "Submitted in partial fulfillment of the requirements for the award of the degree of", align=WD_ALIGN_PARAGRAPH.CENTER, italic=True, size=11, space_before=0, space_after=4)
    add_paragraph(doc, DEGREE, align=WD_ALIGN_PARAGRAPH.CENTER, bold=True, size=12, space_before=0, space_after=20)

    add_paragraph(doc, "Submitted by", align=WD_ALIGN_PARAGRAPH.CENTER, size=12, space_before=8, space_after=8)

    tbl = doc.add_table(rows=len(data.students), cols=2)
    tbl.alignment = WD_TABLE_ALIGNMENT.CENTER
    for i, s in enumerate(data.students):
        row = tbl.rows[i]
        c0 = row.cells[0]; c0.text = s.name
        c1 = row.cells[1]; c1.text = s.reg_no
        for cell in [c0, c1]:
            for p in cell.paragraphs:
                p.alignment = WD_ALIGN_PARAGRAPH.CENTER
                for run in p.runs:
                    run.font.size = Pt(12)
                    run.font.name = "Times New Roman"

    add_paragraph(doc, "", space_before=20)
    add_paragraph(doc, data.month_year, align=WD_ALIGN_PARAGRAPH.CENTER, bold=True, size=12)

def build_certificate_page(doc, data: ReportData):
    add_page_break(doc)
    add_heading(doc, "CERTIFICATE", size=16, underline=True, outline_level=0)
    add_paragraph(doc, "", space_before=12)

    student_names = ", ".join(s.name for s in data.students)
    reg_nos = ", ".join(s.reg_no for s in data.students)

    cert_text = (
        f"This is to certify that the project report entitled \"{data.project_title}\" "
        f"is a bonafide record of the project work done by {student_names} "
        f"(Register Numbers: {reg_nos}) in partial fulfillment of the requirements "
        f"for the award of the degree of {DEGREE} during the academic year {data.month_year}. "
        f"The project work was carried out under our supervision and guidance."
    )
    add_paragraph(doc, cert_text, size=12, space_before=0, space_after=24, align=WD_ALIGN_PARAGRAPH.JUSTIFY)
    add_paragraph(doc, "", space_before=32)

    tbl = doc.add_table(rows=2, cols=2)
    tbl.alignment = WD_TABLE_ALIGNMENT.CENTER
    labels = [["Project Guide", "Head of Department"], [data.guide_name, data.hod_name]]
    for r, row_data in enumerate(labels):
        for c, cell_text in enumerate(row_data):
            cell = tbl.cell(r, c)
            cell.text = cell_text
            for p in cell.paragraphs:
                p.alignment = WD_ALIGN_PARAGRAPH.CENTER
                for run in p.runs:
                    run.font.size = Pt(12)
                    run.font.name = "Times New Roman"
                    run.font.bold = (r == 0)

def build_acknowledgement_page(doc, data: ReportData):
    add_page_break(doc)
    add_heading(doc, "ACKNOWLEDGEMENT", size=16, underline=True, outline_level=0)
    add_paragraph(doc, "", space_before=8)

    student_names = ", ".join(s.name for s in data.students)
    ack_text = (
        f"We, {student_names}, express our sincere gratitude to {data.guide_name}, "
        f"our project guide, for the invaluable guidance, encouragement, and support "
        f"throughout the project. We also thank {data.coordinator_name}, Project Coordinator, "
        f"for the timely assistance and coordination.\n\n"
        f"We are grateful to {data.hod_name}, Head of the Department of Electronics Engineering, "
        f"for the encouragement and facilities provided. We also extend our thanks to all the "
        f"faculty members and staff of the Division of Electronics Engineering, SOE CUSAT, "
        f"for their support and cooperation.\n\n"
        f"Finally, we thank our family and friends for their constant support and motivation "
        f"throughout the project."
    )
    add_paragraph(doc, ack_text, size=12, align=WD_ALIGN_PARAGRAPH.JUSTIFY, space_before=0, space_after=8)

def build_abstract_page(doc, data: ReportData):
    add_page_break(doc)
    add_heading(doc, "ABSTRACT", size=16, underline=True, outline_level=0)
    add_paragraph(doc, "", space_before=8)
    add_paragraph(doc, f"Title: {data.project_title}", bold=True, size=12, space_before=0, space_after=8)
    add_paragraph(doc, data.abstract_text, size=12, align=WD_ALIGN_PARAGRAPH.JUSTIFY, space_before=0, space_after=8)

def build_toc_pages(doc, data: ReportData):
    add_page_break(doc)
    add_heading(doc, "TABLE OF CONTENTS", size=16, underline=True)
    insert_dynamic_toc(doc, 'TOC \\o "1-3" \\h \\z \\u')

    if data.figures:
        add_page_break(doc)
        add_heading(doc, "LIST OF FIGURES", size=16, underline=True, outline_level=0)
        insert_dynamic_toc(doc, 'TOC \\t "Heading 3,1" \\h \\z \\u')

    if data.tables:
        add_page_break(doc)
        add_heading(doc, "LIST OF TABLES", size=16, underline=True, outline_level=0)
        insert_dynamic_toc(doc, 'TOC \\t "Heading 4,1" \\h \\z \\u')

def build_chapters(doc, data: ReportData):
    for ci, ch in enumerate(data.chapters, 1):
        if ci == 1:
            new_section = doc.add_section(WD_SECTION_START.NEW_PAGE)
            set_page_margins(new_section)
            sectPr = new_section._sectPr
            pgNumType = OxmlElement('w:pgNumType')
            pgNumType.set(qn('w:fmt'), 'decimal')
            pgNumType.set(qn('w:start'), '1')
            sectPr.append(pgNumType)
        else:
            add_page_break(doc)
            
        add_heading(doc, f"{ci}. {ch.title.upper()}", size=14, align=WD_ALIGN_PARAGRAPH.CENTER, outline_level=0)
        add_paragraph(doc, "", space_before=4)

        if ch.content:
            process_inline_media(doc, ch.content, data.figures, data.tables)

        for si, sec in enumerate(ch.sections, 1):
            add_heading(doc, f"{ci}.{si} {sec.title}", size=13, align=WD_ALIGN_PARAGRAPH.LEFT, outline_level=1)
            if sec.content:
                process_inline_media(doc, sec.content, data.figures, data.tables)
            
            for ssi, sub in enumerate(sec.subsections, 1):
                add_heading(doc, f"{ci}.{si}.{ssi} {sub.title}", size=12, align=WD_ALIGN_PARAGRAPH.LEFT, outline_level=2)
                if sub.content:
                    process_inline_media(doc, sub.content, data.figures, data.tables)

# ── Main Generator ─────────────────────────────────────────────────────────────

def generate_report(data: ReportData) -> bytes:
    doc = Document()
    
    style = doc.styles['Normal']
    style.font.name = "Times New Roman"
    style.font.size = Pt(12)
    
    setup_custom_styles(doc)

    # Set first section to lowerRoman
    sectPr = doc.sections[0]._sectPr
    pgNumType = OxmlElement('w:pgNumType')
    pgNumType.set(qn('w:fmt'), 'lowerRoman')
    pgNumType.set(qn('w:start'), '1')
    sectPr.append(pgNumType)

    build_cover_page(doc, data)
    build_certificate_page(doc, data)
    build_acknowledgement_page(doc, data)
    build_abstract_page(doc, data)
    
    build_toc_pages(doc, data)
    build_chapters(doc, data)

    add_footer(doc)
    set_update_fields_on_open(doc)

    buf = io.BytesIO()
    doc.save(buf)
    buf.seek(0)
    return buf.read()

# ── API Endpoint ───────────────────────────────────────────────────────────────

@app.post("/generate")
async def generate(data: ReportData):
    try:
        docx_bytes = generate_report(data)
        tmp = tempfile.NamedTemporaryFile(delete=False, suffix=".docx")
        tmp.write(docx_bytes)
        tmp.close()
        safe_title = "".join(c if c.isalnum() else "_" for c in data.project_title[:40])
        return FileResponse(
            tmp.name,
            media_type="application/vnd.openxmlformats-officedocument.wordprocessingml.document",
            filename=f"report_{safe_title}.docx",
            headers={"Content-Disposition": f'attachment; filename="report_{safe_title}.docx"'}
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/health")
def health():
    return {"status": "ok"}
