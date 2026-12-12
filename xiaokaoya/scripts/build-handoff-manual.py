"""Create the concise Chinese PDF/TXT from the public Markdown manual."""
from pathlib import Path
import re
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.lib import colors
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.enums import TA_LEFT
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, PageBreak
from reportlab.lib.pagesizes import A4
from xml.sax.saxutils import escape

root = Path(__file__).resolve().parent.parent
source = root / 'docs/小考鸭-简明使用手册.md'
out = root / 'output/pdf'
out.mkdir(parents=True, exist_ok=True)
pdfmetrics.registerFont(TTFont('YaHei', 'C:/Windows/Fonts/msyh.ttc', subfontIndex=0))
green, gold = colors.HexColor('#365D4C'), colors.HexColor('#B38639')
body = ParagraphStyle('Body', fontName='YaHei', fontSize=10.5, leading=17, textColor=colors.HexColor('#34443C'), spaceAfter=9, wordWrap='CJK')
heading = ParagraphStyle('Heading', parent=body, fontSize=13, leading=20, textColor=green, spaceBefore=13, spaceAfter=6)
title = ParagraphStyle('Title', parent=body, fontSize=24, leading=32, textColor=green, spaceAfter=9)
subtitle = ParagraphStyle('Subtitle', parent=body, fontSize=9, leading=15, textColor=gold, spaceAfter=10)
story=[]
text=source.read_text(encoding='utf-8')
for block in re.split(r'\n\s*\n', text.strip()):
    if block=='---PAGE---': story.append(PageBreak())
    elif block.startswith('# '): story.append(Paragraph(escape(block[2:]), title))
    elif block.startswith('## '): story.append(Paragraph(escape(block[3:]), heading))
    else: story.append(Paragraph(escape(block).replace('\n','<br/>'), subtitle if block.startswith('0.10.') else body))

def footer(canvas, doc):
    canvas.setStrokeColor(colors.HexColor('#D9E3DA'))
    canvas.line(43, 40, A4[0]-43, 40)
    canvas.setFont('YaHei',8)
    canvas.setFillColor(green)
    canvas.drawString(43,27,'小考鸭 · 陪你慢慢成长')
    canvas.drawRightString(A4[0]-43,27,f'{doc.page} / 2')

pdf=out/'小考鸭-简明使用手册.pdf'
SimpleDocTemplate(str(pdf), pagesize=A4, rightMargin=43,leftMargin=43,topMargin=38,bottomMargin=53,title='小考鸭 · 简明使用手册',author='小考鸭').build(story,onFirstPage=footer,onLaterPages=footer)
plain=re.sub(r'^#{1,2} ', '', text, flags=re.M).replace('---PAGE---','')
(out/'小考鸭-简明使用手册.txt').write_text(plain,encoding='utf-8-sig')
from pypdf import PdfReader
reader=PdfReader(str(pdf))
assert len(reader.pages)==2, f'Expected 2 pages, got {len(reader.pages)}'
assert '学习时播放背景音乐' in ''.join(p.extract_text() for p in reader.pages)
print(str(pdf))
