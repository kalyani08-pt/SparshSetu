
from reportlab.lib.pagesizes import A4
from reportlab.lib import colors
from reportlab.pdfgen import canvas
from reportlab.lib.utils import simpleSplit
from io import BytesIO


def create_application_pdf(output_path, form_data):

    pdf = canvas.Canvas(
        output_path,
        pagesize=A4
    )

    width, height = A4

    pdf.setTitle("SparshSetu Application Form")
    pdf.setAuthor("SparshSetu")

    # HEADER
    pdf.setFillColor(
        colors.HexColor("#2563EB")
    )

    pdf.rect(
        0,
        height - 125,
        width,
        125,
        fill=1,
        stroke=0
    )

    pdf.setFillColor(colors.white)
    pdf.setFont("Helvetica-Bold", 25)

    pdf.drawString(
        45,
        height - 55,
        "SparshSetu"
    )

    pdf.setFont("Helvetica", 13)

    pdf.drawString(
        45,
        height - 82,
        "Application Information Form"
    )

    # APPLICATION DETAILS
    fields = [
        ("Full Name", "name"),
        ("Date of Birth", "dob"),
        ("Gender", "gender"),
        ("Address", "address"),
        ("Document Number", "id_number")
    ]

    y = height - 170

    for label, field in fields:

        value = str(
            form_data.get(field, "") or ""
        ).strip()

        value = value[:500] or "Not provided"

        lines = simpleSplit(
            value,
            "Helvetica",
            11,
            width - 110
        )

        required_height = 45 + len(lines) * 15

        if y - required_height < 100:
            pdf.showPage()
            y = height - 55

        pdf.setFillColor(
            colors.HexColor("#64748B")
        )

        pdf.setFont("Helvetica-Bold", 10)

        pdf.drawString(
            50,
            y,
            label.upper()
        )

        y -= 22

        pdf.setFillColor(
            colors.HexColor("#1E293B")
        )

        pdf.setFont("Helvetica", 11)

        for line in lines:

            pdf.drawString(50, y, line)
            y -= 15

        y -= 8

        pdf.setStrokeColor(
            colors.HexColor("#E2E8F0")
        )

        pdf.line(
            50,
            y,
            width - 50,
            y
        )

        y -= 28

    # FOOTER
    pdf.setFillColor(
        colors.HexColor("#64748B")
    )

    pdf.setFont("Helvetica-Oblique", 9)

    pdf.drawString(
        50,
        65,
        "Generated using SparshSetu Document Portal."
    )

    pdf.drawString(
        50,
        50,
        "OCR-extracted information must be reviewed by the user."
    )

    pdf.save()

    return output_path


# GENERATE PDF WITHOUT STORING IT ON THE SERVER
def generate_pdf_buffer(form_data):

    buffer = BytesIO()

    create_application_pdf(
        buffer,
        form_data
    )

    buffer.seek(0)

    return buffer
