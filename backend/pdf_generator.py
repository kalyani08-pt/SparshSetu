from reportlab.lib.pagesizes import A4
from reportlab.pdfgen import canvas

def create_application_pdf(output_path, form_data):
    pdf = canvas.Canvas(output_path, pagesize=A4)
    pdf.setFont("Helvetica-Bold", 16)
    pdf.drawString(150, 800, "SevaSetu Verified Application Form")

    pdf.setFont("Helvetica", 11)
    pdf.drawString(50, 750, f"Name: {form_data.get('name', '')}")
    pdf.drawString(50, 720, f"DOB: {form_data.get('dob', '')}")
    pdf.drawString(50, 690, f"Gender: {form_data.get('gender', '')}")
    pdf.drawString(50, 660, f"Address: {form_data.get('address', '')}")
    pdf.drawString(50, 630, f"ID Number: {form_data.get('id_number', '')}")

    pdf.setFont("Helvetica-Oblique", 9)
    pdf.drawString(50, 580, "Auto-filled and verified via SevaSetu AI Portal")
    pdf.save()
    return output_path