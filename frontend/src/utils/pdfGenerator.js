export function generateNotesPdf(title, subject) {
  const cleanTitle = (title || "Study Notes").replace(/[()\\]/g, "");
  const cleanSubj = (subject || "General").replace(/[()\\]/g, "");
  const dateStr = new Date().toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
  
  const pdfString = `%PDF-1.4
1 0 obj
<< /Type /Catalog /Pages 2 0 R >>
endobj
2 0 obj
<< /Type /Pages /Kids [3 0 R] /Count 1 >>
endobj
3 0 obj
<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>
endobj
4 0 obj
<< /Length 580 >>
stream
BT
/F1 22 Tf
50 720 Td
(GLORIOUS ACADEMY - STUDY MATERIAL) Tj
/F1 14 Tf
0 -36 Td
(${cleanTitle}) Tj
/F1 11 Tf
0 -26 Td
(Subject: ${cleanSubj}  |  Session: 2026-2027  |  Date: ${dateStr}) Tj
0 -30 Td
(--------------------------------------------------------------------------------------------------) Tj
0 -24 Td
(1. CHAPTER OVERVIEW & CORE CONCEPTS) Tj
0 -18 Td
(   Comprehensive summary of foundational formulas, definitions, and theory.) Tj
0 -24 Td
(2. FORMULAS & HIGH-YIELD DERIVATIONS) Tj
0 -18 Td
(   Key equations, constant values, and standard exam models.) Tj
0 -24 Td
(3. SOLVED ILLUSTRATIONS & EXEMPLAR PROBLEMS) Tj
0 -18 Td
(   Step-by-step solutions to frequent board & competitive exam problems.) Tj
0 -24 Td
(4. PRACTICE QUESTION BANK & SELF-ASSESSMENT) Tj
0 -18 Td
(   Graded problems for rigorous testing and rapid revision.) Tj
0 -35 Td
(Published and certified by Glorious Academy Faculty Team.) Tj
ET
endstream
endobj
5 0 obj
<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>
endobj
xref
0 6
0000000000 65535 f 
0000000009 00000 n 
0000000058 00000 n 
0000000115 00000 n 
0000000228 00000 n 
0000000860 00000 n 
trailer
<< /Size 6 /Root 1 0 R >>
startxref
930
%%EOF`;

  return new Blob([pdfString], { type: "application/pdf" });
}
