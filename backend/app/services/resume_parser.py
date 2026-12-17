import fitz  # PyMuPDF


def extract_text_from_pdf(file_bytes: bytes) -> str:
    doc = fitz.open(stream=file_bytes, filetype="pdf")
    text_parts = [page.get_text("text") for page in doc]
    doc.close()
    full_text = "\n".join(text_parts).strip()
    return full_text[:3000]