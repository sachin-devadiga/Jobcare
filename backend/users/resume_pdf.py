"""Branded PDF resume generation from an EmployeeProfile.

Rendered with reportlab (already a project dependency) using the JobCare
brand palette: navy #13294B headings, gold #D4A944 accents, white body.
Native-script content (Hindi/Kannada/etc.) is supported via Noto Sans when
the font file is available.
"""
import os
from io import BytesIO

from django.conf import settings
from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.units import mm
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.platypus import (
    HRFlowable, Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle,
)

NAVY = colors.HexColor('#13294B')
GOLD = colors.HexColor('#D4A944')
GREY = colors.HexColor('#5A6472')
LIGHT = colors.HexColor('#F4F6F8')


def _font_name():
    for fp in (
        settings.BASE_DIR / 'static' / 'fonts' / 'NotoSans-Regular.ttf',
        settings.BASE_DIR.parent / 'frontend_mobile' / 'assets' / 'fonts' / 'NotoSans-Regular.ttf',
    ):
        if os.path.exists(fp):
            try:
                pdfmetrics.registerFont(TTFont('NotoSans', str(fp)))
                return 'NotoSans'
            except Exception:
                continue
    return 'Helvetica'


def generate_resume_pdf(profile, user) -> bytes:
    """Render the employee profile to a branded PDF and return the bytes."""
    buffer = BytesIO()
    doc = SimpleDocTemplate(
        buffer, pagesize=A4,
        rightMargin=16 * mm, leftMargin=16 * mm,
        topMargin=14 * mm, bottomMargin=14 * mm,
        title=f"Resume - {profile.full_name or user.first_name or 'JobCare User'}",
        author='JobCare',
    )
    font = _font_name()

    name_style = ParagraphStyle('Name', fontName=font, fontSize=20, leading=24,
                                textColor=NAVY, spaceAfter=4)
    contact_style = ParagraphStyle('Contact', fontName=font, fontSize=9.5, leading=13,
                                   textColor=GREY)
    section_style = ParagraphStyle('Section', fontName=font, fontSize=12, leading=15,
                                   textColor=NAVY, spaceBefore=12, spaceAfter=6)
    body_style = ParagraphStyle('Body', fontName=font, fontSize=10, leading=14,
                                textColor=colors.HexColor('#1E2836'))
    item_style = ParagraphStyle('Item', fontName=font, fontSize=10, leading=14,
                                textColor=colors.HexColor('#1E2836'),
                                bulletIndent=2, leftIndent=10)

    elements = []

    # Header block — navy band with name and contact info
    full_name = profile.full_name or getattr(user, 'get_full_name', lambda: '')() or 'JobCare Candidate'
    contact_bits = []
    if getattr(user, 'email', ''):
        contact_bits.append(user.email)
    if getattr(user, 'phone_number', ''):
        contact_bits.append(str(user.phone_number))
    location_bits = [b for b in (profile.city, profile.state) if b]
    if location_bits:
        contact_bits.append(', '.join(location_bits))
    if profile.expected_salary:
        contact_bits.append(f"Expected salary: ₹{profile.expected_salary:,.0f}/month")

    header_table = Table(
        [[
            Paragraph(full_name, name_style),
            Paragraph('<br/>'.join(contact_bits) or 'JobCare Candidate', contact_style),
        ]],
        colWidths=[None, 70 * mm],
    )
    header_table.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, -1), LIGHT),
        ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
        ('LEFTPADDING', (0, 0), (-1, -1), 10),
        ('RIGHTPADDING', (0, 0), (-1, -1), 10),
        ('TOPPADDING', (0, 0), (-1, -1), 10),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 10),
        ('LINEBELOW', (0, 0), (-1, -1), 2, GOLD),
    ]))
    elements.append(header_table)

    def section(title):
        elements.append(Paragraph(title, section_style))
        elements.append(HRFlowable(width='100%', thickness=1, color=GOLD, spaceAfter=6))

    # Summary line
    summary_bits = []
    if profile.experience_years:
        years = float(profile.experience_years)
        summary_bits.append(f"{years:g} year{'s' if years != 1 else ''} experience")
    if profile.skills:
        summary_bits.append(', '.join(str(s) for s in profile.skills[:8]))
    if summary_bits:
        elements.append(Spacer(1, 8))
        elements.append(Paragraph(' • '.join(summary_bits), body_style))

    # Work experience
    experiences = profile.experiences or []
    if experiences:
        section('Work Experience')
        for exp in experiences:
            if isinstance(exp, dict):
                line = '<b>{}</b>'.format(exp.get('title') or exp.get('company') or 'Role')
                company = exp.get('company')
                if exp.get('title') and company:
                    line += f' — {company}'
                if exp.get('duration') or exp.get('years'):
                    line += f" ({exp.get('duration') or exp.get('years')})"
                details = exp.get('description') or exp.get('details') or ''
                elements.append(Paragraph(line, body_style))
                if details:
                    elements.append(Paragraph(str(details), item_style))
                elements.append(Spacer(1, 4))
            elif isinstance(exp, str):
                elements.append(Paragraph(exp, item_style))

    # Education
    education = profile.education or []
    if education:
        section('Education')
        for edu in education:
            if isinstance(edu, dict):
                line = '<b>{}</b>'.format(edu.get('degree') or edu.get('level') or 'Education')
                if edu.get('institution') or edu.get('school'):
                    line += f" — {edu.get('institution') or edu.get('school')}"
                if edu.get('year'):
                    line += f" ({edu['year']})"
                elements.append(Paragraph(line, item_style))
            elif isinstance(edu, str):
                elements.append(Paragraph(edu, item_style))

    # Certificates
    certificates = profile.certificates or []
    if certificates:
        section('Certificates')
        for cert in certificates:
            elements.append(Paragraph(str(cert if not isinstance(cert, dict) else cert.get('name', '')), item_style))

    # Skills
    if profile.skills:
        section('Skills')
        elements.append(Paragraph(' • '.join(str(s) for s in profile.skills), body_style))

    # Languages
    if profile.languages:
        section('Languages')
        elements.append(Paragraph(' • '.join(str(l) for l in profile.languages), body_style))

    # Availability
    if getattr(profile, 'availability', ''):
        section('Availability')
        elements.append(Paragraph(str(profile.availability), body_style))

    # Preferred locations
    preferred = profile.preferred_job_categories or []
    if preferred:
        section('Preferred Job Categories')
        elements.append(Paragraph(' • '.join(str(p) for p in preferred), body_style))

    # Footer
    elements.append(Spacer(1, 18))
    footer_style = ParagraphStyle('Footer', fontName=font, fontSize=8, leading=10,
                                  textColor=GREY, alignment=1)
    elements.append(HRFlowable(width='100%', thickness=0.5, color=colors.HexColor('#D8DEE6')))
    elements.append(Spacer(1, 4))
    elements.append(Paragraph('Generated with JobCare — jobs that speak your language', footer_style))

    doc.build(elements)
    return buffer.getvalue()
