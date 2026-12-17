import os
import subprocess
import sys

OUTPUT_HTML = "/home/ks/Documents/tnt-erp/public/docs/TNT_Engineering_Contracts_Equipment_Forms_Manual_Amharic_English.html"
OUTPUT_PDF = "/home/ks/Documents/tnt-erp/public/docs/TNT_Engineering_Contracts_Equipment_Forms_Manual_Amharic_English.pdf"
ARTIFACT_PDF = "/home/ks/.gemini/antigravity/brain/733660a2-f820-4a2b-95b8-8158facc3d22/TNT_Engineering_Contracts_Equipment_Forms_Manual_Amharic_English.pdf"

html_content = """<!DOCTYPE html>
<html lang="am">
<head>
<meta charset="utf-8">
<title>TNT Construction & Trading - Engineering, Contracts & Equipment Forms Manual</title>
<style>
  @import url('https://fonts.googleapis.com/css2?family=Noto+Sans+Ethiopic:wght@300;400;600;700;800;900&display=swap');

  @page {
    size: A4;
    margin: 14mm 10mm 14mm 10mm;
    @bottom-right {
      content: counter(page);
    }
  }

  body {
    font-family: 'Noto Sans Ethiopic', 'Segoe UI', Calibri, Arial, sans-serif;
    color: #0f172a;
    background-color: #ffffff;
    font-size: 9.5pt;
    line-height: 1.45;
    margin: 0;
    padding: 0;
  }

  .page-break {
    page-break-before: always;
  }

  .no-break {
    page-break-inside: avoid;
  }

  /* Cover Page */
  .cover {
    height: 95vh;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    padding: 40px 30px;
    border: 3px double #1e3a8a;
    box-sizing: border-box;
    text-align: center;
    background: linear-gradient(180deg, #f8fafc 0%, #ffffff 100%);
  }

  .cover-header {
    border-bottom: 2px solid #1e3a8a;
    padding-bottom: 20px;
  }

  .cover-title-am {
    font-size: 20pt;
    font-weight: 900;
    color: #1e3a8a;
    margin-bottom: 8px;
  }

  .cover-title-en {
    font-size: 15pt;
    font-weight: 800;
    color: #0f172a;
    letter-spacing: 1px;
    margin-bottom: 6px;
  }

  .cover-sub {
    font-size: 11pt;
    font-weight: 600;
    color: #047857;
    margin-top: 10px;
  }

  .cover-badge-container {
    display: flex;
    justify-content: center;
    gap: 15px;
    margin: 30px 0;
  }

  .cover-badge {
    padding: 8px 16px;
    border-radius: 8px;
    font-size: 9pt;
    font-weight: bold;
    border: 1px solid #cbd5e1;
    background: #f1f5f9;
  }

  .cover-footer {
    border-top: 2px solid #1e3a8a;
    padding-top: 20px;
    font-size: 8.5pt;
    color: #475569;
  }

  /* Table of Contents & Structure */
  h1.dept-header {
    font-size: 15pt;
    font-weight: 900;
    color: #ffffff;
    background: #1e3a8a;
    padding: 10px 14px;
    border-radius: 6px;
    margin-top: 30px;
    margin-bottom: 15px;
    display: flex;
    justify-content: space-between;
    align-items: center;
  }

  h2.form-header {
    font-size: 12pt;
    font-weight: 800;
    color: #0f172a;
    border-left: 5px solid #0284c7;
    padding-left: 10px;
    margin-top: 20px;
    margin-bottom: 8px;
  }

  .form-badge-bar {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    margin-bottom: 12px;
  }

  .badge-statutory {
    background: #eff6ff;
    color: #1e40af;
    border: 1px solid #bfdbfe;
    font-size: 8pt;
    font-weight: 700;
    padding: 3px 8px;
    border-radius: 4px;
  }

  .badge-model {
    background: #f0fdf4;
    color: #166534;
    border: 1px solid #bbf7d0;
    font-size: 8pt;
    font-weight: 700;
    padding: 3px 8px;
    border-radius: 4px;
  }

  .badge-dept {
    background: #fef3c7;
    color: #92400e;
    border: 1px solid #fde68a;
    font-size: 8pt;
    font-weight: 700;
    padding: 3px 8px;
    border-radius: 4px;
  }

  /* Side-by-Side Dual-Language Container */
  .side-by-side {
    display: flex;
    gap: 12px;
    margin-bottom: 14px;
  }

  .col-am {
    flex: 1;
    background: #f8fafc;
    border: 1px solid #e2e8f0;
    border-radius: 6px;
    padding: 10px 12px;
  }

  .col-en {
    flex: 1;
    background: #f8fafc;
    border: 1px solid #e2e8f0;
    border-radius: 6px;
    padding: 10px 12px;
  }

  .col-header {
    font-weight: 800;
    font-size: 9pt;
    text-transform: uppercase;
    color: #1e3a8a;
    margin-bottom: 6px;
    padding-bottom: 4px;
    border-bottom: 1px dashed #cbd5e1;
  }

  /* Tables */
  table.field-table {
    width: 100%;
    border-collapse: collapse;
    margin-top: 8px;
    margin-bottom: 16px;
    font-size: 8pt;
  }

  table.field-table th {
    background-color: #1e3a8a;
    color: #ffffff;
    font-weight: 700;
    padding: 5px 6px;
    border: 1px solid #0f172a;
    text-align: left;
  }

  table.field-table td {
    border: 1px solid #cbd5e1;
    padding: 4px 6px;
    vertical-align: top;
  }

  table.field-table tr:nth-child(even) {
    background-color: #f8fafc;
  }

  .font-am {
    font-family: 'Noto Sans Ethiopic', sans-serif;
  }

  .font-mono {
    font-family: 'Consolas', 'Courier New', monospace;
  }

  /* Callout boxes */
  .callout-box {
    background: #f0fdf4;
    border-left: 4px solid #16a34a;
    padding: 8px 12px;
    border-radius: 0 6px 6px 0;
    margin: 10px 0;
    font-size: 8.5pt;
  }

  .callout-box-alert {
    background: #fef2f2;
    border-left: 4px solid #dc2626;
    padding: 8px 12px;
    border-radius: 0 6px 6px 0;
    margin: 10px 0;
    font-size: 8.5pt;
  }

  /* Matrix Table */
  table.matrix-table {
    width: 100%;
    border-collapse: collapse;
    margin-top: 6px;
    margin-bottom: 16px;
    font-size: 8pt;
  }

  table.matrix-table th {
    background: #0f766e;
    color: #ffffff;
    padding: 5px 6px;
    border: 1px solid #0d9488;
    text-align: left;
  }

  table.matrix-table td {
    border: 1px solid #cbd5e1;
    padding: 4px 6px;
  }
</style>
</head>
<body>

<!-- ========================================================================= -->
<!-- COVER PAGE -->
<!-- ========================================================================= -->
<div class="cover">
  <div class="cover-header">
    <div style="font-size: 13pt; font-weight: bold; color: #64748b; letter-spacing: 2px;">
      የኢትዮጵያ ፌዴራላዊ ዴሞክራሲያዊ ሪፐብሊክ &bull; FDRE
    </div>
    <div style="font-size: 22pt; font-weight: 900; color: #1e3a8a; margin-top: 5px;">
      ቲኤንቲ ኮንስትራክሽን እና ትሬዲንግ
    </div>
    <div style="font-size: 15pt; font-weight: 800; color: #0f172a; letter-spacing: 1.5px;">
      TNT CONSTRUCTION &amp; TRADING
    </div>
    <div style="font-size: 9.5pt; color: #475569; margin-top: 4px;">
      Engineering, Infrastructure, Contract Administration &amp; Heavy Fleet Directorate &bull; Addis Ababa, Ethiopia
    </div>
  </div>

  <div style="margin: 30px 0;">
    <div class="cover-title-am">
      የኢንጂነሪንግ፣ የውል አስተዳደር እና የማሽነሪ መምሪያ<br/>
      የተሟላ የቅጾች፣ የሕግ ማዕቀፍና የአሰራር መመሪያ ማኑዋል
    </div>
    <div class="cover-title-en">
      COMPREHENSIVE STATUTORY FORMS, PROCEDURAL WORKFLOWS &amp; LEGAL COMPLIANCE MANUAL
    </div>
    <div style="font-size: 12pt; font-weight: bold; color: #047857; margin-top: 10px;">
      ጎን ለጎን በአማርኛና በእንግሊዝኛ የተዘጋጀ የተሟላ የሥራ ማኑዋል (Side-by-Side Dual-Language Edition)
    </div>
    <div style="font-size: 9pt; color: #64748b; margin-top: 8px;">
      Covering 28 Standardized Operational Forms across Engineering, Quality Control, Contract Administration, Claims, and Equipment &amp; Fleet Logistics
    </div>

    <div class="cover-badge-container">
      <span class="cover-badge">FIDIC 1999 Red Book</span>
      <span class="cover-badge">ERA Standard Specs 2013</span>
      <span class="cover-badge">FPPA Directive No. 433/2021</span>
      <span class="cover-badge">Civil Code Art. 3201-3288</span>
      <span class="cover-badge">ISO 9001:2015 QMS</span>
    </div>
  </div>

  <div class="cover-footer">
    <table style="width: 100%; border: none; font-size: 8.5pt;">
      <tr>
        <td style="text-align: left; width: 33%; border: none;">
          <b>Manual Document Code:</b><br/>
          <span class="font-mono">AGA/MAN/CON-ENG-EAMD/2026/V1.0</span>
        </td>
        <td style="text-align: center; width: 33%; border: none;">
          <b>Standardization Authority:</b><br/>
          Quality Assurance &amp; Legal Directorate
        </td>
        <td style="text-align: right; width: 33%; border: none;">
          <b>Publication Date:</b><br/>
          November 2026 &bull; ኅዳር 2019 ዓ.ም
        </td>
      </tr>
    </table>
  </div>
</div>

<div class="page-break"></div>

<!-- ========================================================================= -->
<!-- TABLE OF CONTENTS & EXECUTIVE SUMMARY -->
<!-- ========================================================================= -->
<h1 class="dept-header">
  <span>ማውጫ &bull; TABLE OF CONTENTS</span>
  <span style="font-size: 10pt; font-weight: normal;">AGA-MAN-001</span>
</h1>

<div class="side-by-side">
  <div class="col-am">
    <div class="col-header">የማኑዋሉ ዓላማና አስፈላጊነት</div>
    <p>ይህ ማኑዋል በቲኤንቲ ኮንስትራክሽን እና ትሬዲንግ ሥር ለሚገኙ ፕሮጀክቶች በሙሉ የኢንጂነሪንግ፣ የውል አስተዳደርና የከባድ ማሽነሪዎች መምሪያዎችን ዕለታዊና ወርሃዊ አሰራር ወጥ በሆነ መልኩ ለማስተዳደር የተዘጋጀ ነው። እያንዳንዱ ቅጽ ከኢትዮጵያ መንገዶች አስተዳደር (ERA)፣ ከመንግሥት ግዥና ንብረት አስተዳደር ባለሥልጣን (FPPA) እና ከዓለም አቀፍ የፊዲክ (FIDIC) ውል ደንቦች ጋር የተጣጣመ ነው።</p>
  </div>
  <div class="col-en">
    <div class="col-header">Purpose &amp; Executive Scope</div>
    <p>This manual establishes institutional standardization across all active construction sites and enterprise projects for TNT Construction &amp; Trading. It integrates statutory requirements under FIDIC Conditions of Contract (1999 Red Book), Ethiopian Roads Administration (ERA) Standard Technical Specifications, Federal Public Procurement Directive No. 433/2021, and Ethiopian Civil Code Articles 3201-3288.</p>
  </div>
</div>

<table class="field-table">
  <thead>
    <tr>
      <th style="width: 15%;">Department / መምሪያ</th>
      <th style="width: 25%;">Form Code &amp; Model / የቅጽ መለያ</th>
      <th style="width: 30%;">Title in Amharic / የአማርኛ መጠሪያ</th>
      <th style="width: 30%;">Title in English / የእንግሊዝኛ መጠሪያ</th>
    </tr>
  </thead>
  <tbody>
    <!-- Engineering -->
    <tr style="background: #eff6ff; font-weight: bold;"><td colspan="4">PART I: ENGINEERING &amp; QA/QC DEPARTMENT (የኢንጂነሪንግና የጥራት መምሪያ)</td></tr>
    <tr><td>Engineering</td><td class="font-mono">OF/AGA/ENG/005</td><td>የዕለታዊ ግንባታ ውሎና የአየር ሁኔታ መመዝገቢያ ፎርም</td><td>Site Daily Construction Diary &amp; Weather Log</td></tr>
    <tr><td>Engineering</td><td class="font-mono">OF/AGA/ENG/019 (MODEL WIR-01)</td><td>የሥራ ምርመራ ጥያቄና የጋራ ማረጋገጫ ሰነድ</td><td>Work Inspection Request (WIR/RFI) &amp; Joint Clearance</td></tr>
    <tr><td>Engineering</td><td class="font-mono">OF/AGA/ENG/028 (MODEL SI-01)</td><td>የሳይት ትዕዛዝና የተቆጣጣሪ መሐንዲስ መመሪያ መዝገብ</td><td>Site Instruction (SI) &amp; RE Directives Register</td></tr>
    <tr><td>Quality Control</td><td class="font-mono">OF/AGA/QC/071 (MODEL QC-01)</td><td>የጥራት ማረጋገጫና የላቦራቶሪ ምርመራ ሰርተፊኬት</td><td>Quality Assurance &amp; Material Lab Test Certificate</td></tr>
    <tr><td>Quality Control</td><td class="font-mono">OF/AGA/QC/014</td><td>ያልተስማማ ሥራ ሪፖርትና የማስተካከያ እርምጃ ጥያቄ</td><td>Non-Conformance Report (NCR) &amp; CAPA Request</td></tr>
    <tr><td>Engineering</td><td class="font-mono">OF/AGA/CON/035 (MODEL MS-01)</td><td>የጋራ ሳይት ልኬትና የሥራ መጠን ማስያዣ ቅጽ</td><td>Joint Site Measurement Sheet &amp; Take-Off Sheet</td></tr>

    <!-- Contracts -->
    <tr style="background: #f0fdf4; font-weight: bold;"><td colspan="4">PART II: CONTRACT ADMINISTRATION &amp; COMMERCIAL DEPARTMENT (የውል አስተዳደርና ኮሜርሻል መምሪያ)</td></tr>
    <tr><td>Contracts</td><td class="font-mono">OF/AGA/CON/035</td><td>የውል ለውጥና ተጨማሪ ሥራ ትዕዛዝ ሰነድ</td><td>Contract Variation Order (VO) Dossier (FIDIC 13)</td></tr>
    <tr><td>Contracts</td><td class="font-mono">OF/AGA/CON/038 (MODEL AP-01)</td><td>የቅድመ ክፍያ ጥያቄና ተመላሽ ማካካሻ ሰነድ</td><td>Subcontractor Advance Payment &amp; Amortization (FIDIC 14.2)</td></tr>
    <tr><td>Contracts</td><td class="font-mono">OF/AGA/CON/042</td><td>የንዑስ ኮንትራክተር ጊዜያዊ ክፍያ ሰርተፊኬት</td><td>Subcontractor Interim Payment Certificate (IPC)</td></tr>
    <tr><td>Contracts</td><td class="font-mono">OF/AGA/CON/045 (MODEL CLM-01)</td><td>የይገባኛል ጥያቄና ተጨማሪ ጊዜ ማራዘሚያ መዝገብ</td><td>Notice of Claim &amp; Extension of Time (EOT) Register (FIDIC 20.1)</td></tr>
    <tr><td>Contracts</td><td class="font-mono">OF/AGA/CON/054 (MODEL TOC-01)</td><td>የጊዜያዊ ርክክብ ሰርተፊኬትና የ50% ዋስትና መልቀቂያ</td><td>Taking-Over Certificate (TOC) &amp; 50% Retention Release (FIDIC 10)</td></tr>
    <tr><td>Contracts</td><td class="font-mono">OF/AGA/CON/056 (MODEL CC-01)</td><td>የኮንትራክተር ቅነሳና የተጣራ ወጪ ማስመለሻ መዝገብ</td><td>Contra-Charges &amp; Backcharge Recovery Register</td></tr>
    <tr><td>Contracts</td><td class="font-mono">OF/AGA/CON/058 (MODEL LD-01)</td><td>የዘገየ ሥራ ካሳ ቅጣት ምዘናና ተቀናሽ ሰነድ</td><td>Liquidated Damages &amp; Delay Penalty Deduction (FIDIC 8.7)</td></tr>
    <tr><td>Contracts</td><td class="font-mono">OF/AGA/CON/059 (MODEL SVO-01)</td><td>የንዑስ ውል ለውጥና የዋጋ ማሻሻያ ሰነድ</td><td>Subcontractor Variation Orders &amp; Scope Adjustments</td></tr>
    <tr><td>Contracts</td><td class="font-mono">OF/AGA/CON/061 (MODEL FPC-01)</td><td>የንዑስ ኮንትራክተር የመጨረሻ ሂሳብና ዋስትና ማጠናቀቂያ</td><td>Subcontractor Final Account &amp; Defect Liability Clearance</td></tr>
    <tr><td>Contracts</td><td class="font-mono">OF/AGA/CON/066 (MODEL PC-02)</td><td>የውል አፈጻጸም ማረጋገጫና የመጨረሻ ውል መተጫጫት</td><td>Performance Certificate &amp; Final Contract Discharge (FIDIC 11.9)</td></tr>
    <tr><td>Contracts</td><td class="font-mono">OF/AGA/CON/068 (MODEL PA-01)</td><td>የዋጋ ንረት ማስተካከያና የወጪ መዋዠቅ ማስያዣ</td><td>Price Escalation &amp; Fluctuation Adjustment (FIDIC 13.8)</td></tr>
    <tr><td>Contracts</td><td class="font-mono">OF/AGA/CON/070 (MODEL SPR-01)</td><td>የንዑስ ኮንትራክተሮች ዓመታዊ የብቃት ምዘና መዝገብ</td><td>Subcontractor Annual Performance Rating Register</td></tr>
    <tr><td>Contracts</td><td class="font-mono">OF/AGA/CON/072 (MODEL FPC-02)</td><td>የመጨረሻ ክፍያ ሰርተፊኬትና ረቂቅ የመጨረሻ ሂሳብ</td><td>Final Payment Certificate (FPC) &amp; Draft Final Statement (FIDIC 14.11)</td></tr>
    <tr><td>Contracts</td><td class="font-mono">OF/AGA/CON/073 (MODEL DAB-01)</td><td>የአከራካሪ ጉዳዮች ዳኝነትና የግልግል ዳኝነት መዝገብ</td><td>Dispute Adjudication Board (DAB/DAAB) Register (FIDIC 20)</td></tr>
    <tr><td>Finance/Contracts</td><td class="font-mono">OF/AGA/FIN/012</td><td>የቅድመ ክፍያና የመልካም ሥራ ዋስትና ቦንድ ክትትል</td><td>Advance Payment &amp; Performance Bond Follow-up</td></tr>

    <!-- Equipment -->
    <tr style="background: #fefce8; font-weight: bold;"><td colspan="4">PART III: PLANT, EQUIPMENT &amp; FLEET MANAGEMENT (EAMD / የማሽነሪና ተሽከርካሪ መምሪያ)</td></tr>
    <tr><td>Equipment</td><td class="font-mono">OF/AGA/EAMD/002</td><td>የማሽነሪ ዕለታዊ የሥራ ውሎና የብልሽት መመዝገቢያ</td><td>Equipment Daily Shift Log &amp; Downtime Dossier</td></tr>
    <tr><td>Fleet/Dispatch</td><td class="font-mono">OF/AGA/EAMD/008 (MODEL TT-01)</td><td>የተሽከርካሪ የጉዞ ትኬትና የስምሪት ፈቃድ መቆጣጠሪያ</td><td>Vehicle &amp; Fleet Trip Ticket &amp; Mission Dispatch Audit</td></tr>
    <tr><td>Equipment</td><td class="font-mono">OF/AGA/EAMD/015 (MODEL ED-02)</td><td>የከባድ ማሽነሪዎች ከሳይት የመልቀቂያና የርክክብ ሰነድ</td><td>Plant &amp; Equipment De-mobilization &amp; Handover Certificate</td></tr>
    <tr><td>Equipment</td><td class="font-mono">OF/AGA/EAMD/016 (MODEL EPC-01)</td><td>የኪራይ ማሽነሪዎች ጊዜያዊ ክፍያ ሰርተፊኬት (ERA)</td><td>Plant &amp; Equipment Rental Interim Payment Certificate</td></tr>
    <tr><td>Fuel/Bowser</td><td class="font-mono">OF/AGA/EAMD/025 (MODEL FL-01)</td><td>የማሽነሪ ነዳጅ ቅበላ፣ ቦውዘር ስምሪትና ቴሌሜትሪ ኦዲት</td><td>Machinery Fuel Dispense, Bowser Logistics &amp; Telemetry Audit</td></tr>
    <tr><td>Maintenance</td><td class="font-mono">OF/AGA/EAMD/027</td><td>የማሽነሪዎች ወቅታዊ የቅባትና ጥገና አገልግሎት ቅጽ</td><td>Equipment Preventive Maintenance &amp; Service Sheet</td></tr>
    <tr><td>Maintenance</td><td class="font-mono">OF/AGA/EAMD/030</td><td>የማሽነሪ ብልሽት ሪፖርትና የጥገና ሥራ ትዕዛዝ ቅጽ</td><td>Equipment Breakdown &amp; Work Order Requisition</td></tr>
  </tbody>
</table>

<div class="page-break"></div>

<!-- ========================================================================= -->
<!-- PART I: ENGINEERING DEPARTMENT -->
<!-- ========================================================================= -->
<h1 class="dept-header">
  <span>ክፍል 1: የኢንጂነሪንግና ጥራት ቁጥጥር መምሪያ</span>
  <span>PART I: ENGINEERING &amp; QA/QC DEPARTMENT</span>
</h1>

<!-- FORM 1: OF/AGA/ENG/005 -->
<div class="no-break">
  <h2 class="form-header">1. FORM OF/AGA/ENG/005 &bull; SITE DAILY CONSTRUCTION DIARY &amp; WEATHER LOG</h2>
  <div class="form-badge-bar">
    <span class="badge-dept">Engineering Dept</span>
    <span class="badge-model">Daily Site Record</span>
    <span class="badge-statutory">FIDIC Clause 4.10 / ERA Specs Section 1200</span>
  </div>

  <div class="side-by-side">
    <div class="col-am">
      <div class="col-header">የፎርሙ ዓላማና ፋይዳ (Amharic)</div>
      <p>በግንባታ ሳይት ላይ በየዕለቱ የሚከናወኑ የሥራ ክንዋኔዎችን፣ የሰው ኃይል ሥምሪት፣ የማሽነሪዎችን የሥራና የብልሽት ሰዓት፣ የገባ የግንባታ ዕቃ፣ የአየር ሁኔታ (የዝናብ መጠን በ ሚ.ሜ) እና ያጋጠሙ የሳይት ዕንቅፋቶችን የሚመዘግብ የሕግ አስገዳጅነት ያለው ዕለታዊ ሰነድ ነው። ለይገባኛል ጥያቄ (Claims) እና ለጊዜ ማራዘሚያ (EOT) ዋነኛ የመጀመሪያ ማስረጃ ነው።</p>
    </div>
    <div class="col-en">
      <div class="col-header">Purpose &amp; Operational Role (English)</div>
      <p>Serves as the primary contemporary site record mandated under FIDIC 4.10 and ERA Section 1200. Logs daily meteorological conditions, labor trade deployments, active and idle plant hours, progress of work across chainages, material inbound deliveries, safety toolbox talks, and consultant directives. Forms the critical foundation for Extension of Time (EOT) and prolongation cost claims.</p>
    </div>
  </div>

  <table class="field-table">
    <thead>
      <tr>
        <th style="width: 18%;">Field Name (English)</th>
        <th style="width: 20%;">የመስኩ መጠሪያ (Amharic)</th>
        <th style="width: 12%;">Type / አይነት</th>
        <th style="width: 25%;">Description (English)</th>
        <th style="width: 25%;">ዝርዝር መግለጫ (Amharic)</th>
      </tr>
    </thead>
    <tbody>
      <tr><td class="font-mono">diaryDate</td><td>የውሎ ቀን</td><td>Date</td><td>Calendar date of site activity</td><td>ሥራው የተከናወነበት የዕለቱ ቀን</td></tr>
      <tr><td class="font-mono">weatherAm / weatherPm</td><td>የረፋድ/ከሰዓት አየር ሁኔታ</td><td>Enum/Text</td><td>Sunny, Cloudy, Rainy, Heavy Downpour</td><td>ፀሐያማ፣ ደመናማ፣ ዝናባማ፣ ከባድ ዝናብ</td></tr>
      <tr><td class="font-mono">rainfallMm</td><td>የዝናብ መጠን (ሚ.ሜ)</td><td>Decimal</td><td>Precipitation measured by site rain gauge</td><td>በሳይት ዝናብ መለኪያ የተመዘገበ የዝናብ መጠን</td></tr>
      <tr><td class="font-mono">laborDeployment</td><td>የሰው ኃይል ሥምሪት</td><td>Table/JSON</td><td>Headcount of Foremen, Masons, Carpenters, Laborers</td><td>የፎርማን፣ ግንበኛ፣ አናፂና የቀን ሠራተኞች ብዛት</td></tr>
      <tr><td class="font-mono">activePlantHours</td><td>የማሽነሪ የሥራ ሰዓት</td><td>Table/JSON</td><td>Operational hours per machine tag &amp; downtime reasons</td><td>የማሽነሪዎች የሥራ ሰዓት፣ የስራ ማቆምና የብልሽት ሰዓት</td></tr>
      <tr><td class="font-mono">executedWorkItems</td><td>የተከናወኑ የሥራ ክፍሎች</td><td>Text</td><td>Chainage range, activity type &amp; layer compacted</td><td>የተከናወኑ የሥራ ዓይነቶች፣ ኪ.ሜ/ቼይኔጅና የሥራ ወሰን</td></tr>
      <tr><td class="font-mono">siteInstructionRef</td><td>የተቆጣጣሪ መመሪያ ቁጥር</td><td>String</td><td>References to SIs issued by the Resident Engineer</td><td>በዕለቱ በተቆጣጣሪ መሐንዲስ የተሰጠ የትዕዛዝ ቁጥር</td></tr>
    </tbody>
  </table>

  <table class="matrix-table">
    <thead>
      <tr><th>Approval Tier / እርከን</th><th>Signatory Role (English)</th><th>የኃላፊነት ሚና (Amharic)</th><th>Action &amp; SLA / የፊርማ ግዴታ</th></tr>
    </thead>
    <tbody>
      <tr><td>Tier 1: Prepared By</td><td>Site Shift Engineer / Timekeeper</td><td>የሳይት መሐንዲስ / የጊዜ ተቆጣጣሪ</td><td>Daily compilation by 05:30 PM (ዕለታዊ ምዝገባ)</td></tr>
      <tr><td>Tier 2: Checked By</td><td>Contractor Lead Project Manager</td><td>የፕሮጀክቱ ዋና ሥራ አስኪያጅ</td><td>Review &amp; site sign-off by 07:00 PM (ማረጋገጫ)</td></tr>
      <tr><td>Tier 3: Endorsed By</td><td>Consultant Resident Engineer (RE)</td><td>ተቆጣጣሪ መሐንዲስ</td><td>Joint signature within 24 hours (የተቆጣጣሪ ማረጋገጫ)</td></tr>
    </tbody>
  </table>
</div>

<!-- FORM 2: OF/AGA/ENG/019 (MODEL WIR-01) -->
<div class="no-break" style="margin-top: 25px;">
  <h2 class="form-header">2. FORM OF/AGA/ENG/019 (MODEL WIR-01) &bull; WORK INSPECTION REQUEST (WIR/RFI)</h2>
  <div class="form-badge-bar">
    <span class="badge-dept">Engineering Dept</span>
    <span class="badge-model">MODEL WIR-01</span>
    <span class="badge-statutory">FIDIC Clause 7.3 &amp; 7.4 / ERA Specs Section 1400</span>
  </div>

  <div class="side-by-side">
    <div class="col-am">
      <div class="col-header">የፎርሙ ዓላማና ፋይዳ (Amharic)</div>
      <p>በሳይት ላይ የሚከናወን ማንኛውም የግንባታ ሥራ (ለምሳሌ፡ የመሰረት ቆፋሮ፣ የኮንክሪት ሙሌት፣ የአስፋልት ንጣፍ፣ የአርማታ ዝርጋታ) ከመሸፈኑ ወይም ከመቀጠሉ በፊት በተቆጣጣሪ መሐንዲስ ተመርምሮ የጽሁፍ ፈቃድ የሚሰጥበት ሰነድ ነው። ያለዚህ ቅጽ ማረጋገጫ የተሰራ ሥራ አይለካም፣ ክፍያም አይፈጸምበትም።</p>
    </div>
    <div class="col-en">
      <div class="col-header">Purpose &amp; Operational Role (English)</div>
      <p>Mandatory hold-point inspection protocol governed by FIDIC 7.3 and ERA 1400. Prevents covering up of works (structural concrete, subgrade compaction, reinforcement rebars, drainage bedding) without documented joint inspection by the Supervising Consultant. Unapproved works are deemed non-compliant and strictly excluded from monthly Interim Payment Certificates.</p>
    </div>
  </div>

  <table class="field-table">
    <thead>
      <tr>
        <th style="width: 18%;">Field Name (English)</th>
        <th style="width: 20%;">የመስኩ መጠሪያ (Amharic)</th>
        <th style="width: 12%;">Type / አይነት</th>
        <th style="width: 25%;">Description (English)</th>
        <th style="width: 25%;">ዝርዝር መግለጫ (Amharic)</th>
      </tr>
    </thead>
    <tbody>
      <tr><td class="font-mono">wirNumber</td><td>የምርመራ ጥያቄ ቁጥር</td><td>String</td><td>Unique sequential code (e.g., WIR-AWASH-042)</td><td>ተከታታይ የምርመራ መጠየቂያ ቁጥር</td></tr>
      <tr><td class="font-mono">tradeCategory</td><td>የሥራው ዘርፍ</td><td>Enum</td><td>Earthworks, Structures, Pavement, Drainage</td><td>የመሬት ሥራ፣ የህንፃ/ድልድይ፣ የአስፋልት፣ የፍሳሽ</td></tr>
      <tr><td class="font-mono">stationChainage</td><td>ኪ.ሜ / ሳይት መገኛ</td><td>String</td><td>Exact chainage range (e.g., Km 14+250 - Km 14+800)</td><td>ሥራው የሚገኝበት ትክክለኛ የኪሎሜትር ወሰን</td></tr>
      <tr><td class="font-mono">applicableSpecDrawing</td><td>የዲዛይንና የቴክኒክ ሰነድ</td><td>String</td><td>Drawing No., Standard Spec reference clause</td><td>የዲዛይን ፕላን ቁጥርና የተጠቀሰው የቴክኒክ መስፈርት</td></tr>
      <tr><td class="font-mono">inspectionVerdict</td><td>የተቆጣጣሪ ውሳኔ</td><td>Enum</td><td>Approved, Approved as Noted, Rejected</td><td>ተፈቅዷል፣ በማስታወሻ ተፈቅዷል፣ ውድቅ ተደርጓል</td></tr>
      <tr><td class="font-mono">consultantComments</td><td>የተቆጣጣሪው አስተያየት</td><td>Text</td><td>Specific instructions, re-test demands or clearances</td><td>የተቆጣጣሪው መሐንዲስ አስተያየትና ተጨማሪ ማሳሰቢያ</td></tr>
    </tbody>
  </table>
</div>

<!-- FORM 3: OF/AGA/ENG/028 (MODEL SI-01) -->
<div class="no-break" style="margin-top: 25px;">
  <h2 class="form-header">3. FORM OF/AGA/ENG/028 (MODEL SI-01) &bull; SITE INSTRUCTION (SI) REGISTER</h2>
  <div class="form-badge-bar">
    <span class="badge-dept">Engineering Dept</span>
    <span class="badge-model">MODEL SI-01</span>
    <span class="badge-statutory">FIDIC Clause 3.3 / Ethiopian Civil Code Art. 3206</span>
  </div>

  <div class="side-by-side">
    <div class="col-am">
      <div class="col-header">የፎርሙ ዓላማና ፋይዳ (Amharic)</div>
      <p>ተቆጣጣሪ መሐንዲሱ ለኮንትራክተሩ በግንባታው ሳይት ላይ የሚሰጣቸውን የቴክኒክ ትዕዛዞች፣ የሥራ ማሻሻያዎች፣ የደህንነት ማስጠንቀቂያዎችና የማስተካከያ መመሪያዎችን በሕጋዊ መንገድ የሚመዘግብበት ቅጽ ነው። ትዕዛዙ የዋጋና የጊዜ ለውጥ የሚያስከትል መሆኑ ወዲያውኑ ምልክት ይደረግበታል።</p>
    </div>
    <div class="col-en">
      <div class="col-header">Purpose &amp; Operational Role (English)</div>
      <p>Records all formal written directives issued by the Engineer under FIDIC Clause 3.3. Categorizes instructions into technical clarifications, rework orders, safety notices, and sequence alterations. Flags whether the directive entails cost variations or time extensions, enabling prompt commercial evaluation within the mandatory contractual notice windows.</p>
    </div>
  </div>

  <table class="field-table">
    <thead>
      <tr>
        <th>Field Name (English)</th>
        <th>የመስኩ መጠሪያ (Amharic)</th>
        <th>Type</th>
        <th>Description (English)</th>
        <th>ዝርዝር መግለጫ (Amharic)</th>
      </tr>
    </thead>
    <tbody>
      <tr><td class="font-mono">instructionRef</td><td>የትዕዛዝ ቁጥር</td><td>String</td><td>Formal code (e.g., SI-BOLE-2026-015)</td><td>የተቆጣጣሪ ትዕዛዝ መለያ ቁጥር</td></tr>
      <tr><td class="font-mono">directiveClassification</td><td>የትዕዛዝ አይነት</td><td>Enum</td><td>Technical, Safety, Re-execution, Urgent</td><td>ቴክኒካል፣ ደህንነት፣ ድጋሚ ሥራ፣ አጣዳፊ</td></tr>
      <tr><td class="font-mono">hasCostImplication</td><td>የወጪ ተፅዕኖ አለው?</td><td>Boolean</td><td>True if directive requires Variation Order evaluation</td><td>ተጨማሪ የውል ወጪ የሚያስከትል ከሆነ (አዎ/አይደለም)</td></tr>
      <tr><td class="font-mono">hasTimeImplication</td><td>የጊዜ ተፅዕኖ አለው?</td><td>Boolean</td><td>True if directive impacts critical path timeline</td><td>በግንባታው ጊዜ ላይ መዘግየት የሚያስከትል ከሆነ</td></tr>
      <tr><td class="font-mono">contractorResponse</td><td>የኮንትራክተሩ ምላሽ</td><td>Text</td><td>Compliance commitment or reservation of rights notice</td><td>የኮንትራክተሩ የሥራ ማስፈጸሚያ ዕቅድ ወይም የይገባኛል ማሳወቂያ</td></tr>
    </tbody>
  </table>
</div>

<!-- FORM 4: OF/AGA/QC/071 (MODEL QC-01) -->
<div class="no-break" style="margin-top: 25px;">
  <h2 class="form-header">4. FORM OF/AGA/QC/071 (MODEL QC-01) &bull; MATERIAL LAB TEST CERTIFICATE</h2>
  <div class="form-badge-bar">
    <span class="badge-dept">Quality Control</span>
    <span class="badge-model">MODEL QC-01</span>
    <span class="badge-statutory">AASHTO / ASTM / ERA Specs Section 1300</span>
  </div>

  <div class="side-by-side">
    <div class="col-am">
      <div class="col-header">የፎርሙ ዓላማና ፋይዳ (Amharic)</div>
      <p>በግንባታው ላይ ጥቅም ላይ የሚውሉ ማቴሪያሎች (አፈር፣ የተፈጨ ድንጋይ፣ አሸዋ፣ ሲሚንቶ፣ ብረት፣ አስፋልት ኮንክሪት) የተደነገገውን የጥራት መስፈርት ማሟላታቸውን በላቦራቶሪ ምርመራ በማረጋገጥ የይለፍ (Pass) ወይም የውድቅ (Fail) ሰርተፊኬት የሚሰጥበት ሰነድ ነው።</p>
    </div>
    <div class="col-en">
      <div class="col-header">Purpose &amp; Operational Role (English)</div>
      <p>Documents laboratory testing compliance for all construction inputs pursuant to ERA Section 1300, AASHTO, and ASTM standards. Covers Compressive Strength (ASTM C39), Modified Proctor Compaction (AASHTO T-180), California Bearing Ratio (CBR - AASHTO T-193), Gradation Sieve Analysis, and Rebar Tensile Yield Strength.</p>
    </div>
  </div>

  <table class="field-table">
    <thead>
      <tr><th>Field Name (English)</th><th>የመስኩ መጠሪያ (Amharic)</th><th>Type</th><th>Description (English)</th><th>ዝርዝር መግለጫ (Amharic)</th></tr>
    </thead>
    <tbody>
      <tr><td class="font-mono">labCertificateNo</td><td>የላቦራቶሪ ሰርተፊኬት ቁጥር</td><td>String</td><td>Unique test docket (e.g., QC-LAB-2026-088)</td><td>የላቦራቶሪ ምርመራ መለያ ቁጥር</td></tr>
      <tr><td class="font-mono">sampleSourceQuarry</td><td>የናሙና መገኛ ቦታ/ኳሪ</td><td>String</td><td>Quarry location, batch plant or supplier name</td><td>የድንጋይ ኳሪ፣ የአሸዋ ማውጫ ወይም አቅራቢ</td></tr>
      <tr><td class="font-mono">specifiedTargetValue</td><td>የተደነገገው የጥራት ጣሪያ</td><td>Decimal</td><td>Required threshold (e.g., CBR >= 80%, 28-day 30 MPa)</td><td>በውሉ የተጠየቀው ዝቅተኛው የጥራት መጠን</td></tr>
      <tr><td class="font-mono">actualLabResult</td><td>በላቦራቶሪ የተገኘ ውጤት</td><td>Decimal</td><td>Empirical laboratory outcome after curing/testing</td><td>በምርመራ የተረጋገጠው ትክክለኛ የጥራት ውጤት</td></tr>
      <tr><td class="font-mono">complianceVerdict</td><td>የውሳኔ ውጤት</td><td>Enum</td><td>PASS / FAIL (Meets Technical Specifications)</td><td>አልፏል (ተፈቅዷል) / ወድቋል (አይፈቀድም)</td></tr>
    </tbody>
  </table>
</div>

<div class="page-break"></div>

<!-- ========================================================================= -->
<!-- PART II: CONTRACT ADMINISTRATION DEPARTMENT -->
<!-- ========================================================================= -->
<h1 class="dept-header">
  <span>ክፍል 2: የውል አስተዳደርና ኮሜርሻል መምሪያ</span>
  <span>PART II: CONTRACT ADMINISTRATION &amp; COMMERCIAL DEPARTMENT</span>
</h1>

<!-- FORM 7: OF/AGA/CON/035 (VO) -->
<div class="no-break">
  <h2 class="form-header">1. FORM OF/AGA/CON/035 &bull; CONTRACT VARIATION ORDER (VO) DOSSIER</h2>
  <div class="form-badge-bar">
    <span class="badge-dept">Contracts Dept</span>
    <span class="badge-model">MODEL VO-01</span>
    <span class="badge-statutory">FIDIC Clause 13 / PPA Directive No. 433/2021 Art. 38</span>
  </div>

  <div class="side-by-side">
    <div class="col-am">
      <div class="col-header">የፎርሙ ዓላማና ፋይዳ (Amharic)</div>
      <p>በመጀመሪያው የኮንትራት ስምምነት ላይ የተደረጉ የሥራ መጠን ጭማሬዎችን፣ ቅነሳዎችን ወይም አዳዲስ የሥራ ዓይነቶችን (Star Rates) ሕጋዊ በማድረግ የውል ዋጋንና የውል ጊዜን ለማሻሻል የሚያገለግል ዋና ሰነድ ነው። በመንግሥት ግዥ መመሪያ መሠረት ማንኛውም ለውጥ ከ25% ጣሪያ ማለፍ የለበትም።</p>
    </div>
    <div class="col-en">
      <div class="col-header">Purpose &amp; Operational Role (English)</div>
      <p>Constitutes the statutory vehicle for executing contractual additions, omissions, and rate revisions under FIDIC 13 and PPA Art. 38. Enforces statutory compliance limits (max 25% cumulative threshold for public works). Formulates Star Rates for unpriced items via rate breakdowns (labor, plant, materials, overheads &amp; profit).</p>
    </div>
  </div>

  <table class="field-table">
    <thead>
      <tr><th>Field Name (English)</th><th>የመስኩ መጠሪያ (Amharic)</th><th>Type</th><th>Description (English)</th><th>ዝርዝር መግለጫ (Amharic)</th></tr>
    </thead>
    <tbody>
      <tr><td class="font-mono">variationOrderNo</td><td>የውል ለውጥ ትዕዛዝ ቁጥር</td><td>String</td><td>Official code (e.g., VO-AWASH-002)</td><td>የተፈቀደ የውል ለውጥ ቁጥር</td></tr>
      <tr><td class="font-mono">variationCategory</td><td>የለውጡ አይነት</td><td>Enum</td><td>Addition, Omission, Design Revision, Alignment</td><td>ተጨማሪ ሥራ፣ ቅነሳ፣ የዲዛይን ለውጥ</td></tr>
      <tr><td class="font-mono">originalContractSum</td><td>የመጀመሪያ የውል ዋጋ</td><td>Currency</td><td>Initial contract value signed between parties</td><td>የመጀመሪያው የተፈረመ የውል ዋጋ (ብር)</td></tr>
      <tr><td class="font-mono">variationAmountEtb</td><td>የለውጡ ዋጋ መጠን</td><td>Currency</td><td>Net financial addition or deduction (ETB)</td><td>በለውጡ ምክንያት የተጨመረ/የቀነሰ ዋጋ</td></tr>
      <tr><td class="font-mono">revisedContractSum</td><td>የተሻሻለው ጠቅላላ የውል ዋጋ</td><td>Currency</td><td>New adjusted contract price inclusive of VO</td><td>ለውጡን ጨምሮ የተሻሻለው አጠቃላይ የውል ዋጋ</td></tr>
      <tr><td class="font-mono">extensionDaysGranted</td><td>የተፈቀደ ተጨማሪ ጊዜ</td><td>Integer</td><td>Additional contract days approved for the VO</td><td>ለውጡን ለመስራት የተፈቀደ ተጨማሪ የሥራ ቀናት</td></tr>
    </tbody>
  </table>
</div>

<!-- FORM 8: OF/AGA/CON/038 (MODEL AP-01) -->
<div class="no-break" style="margin-top: 25px;">
  <h2 class="form-header">2. FORM OF/AGA/CON/038 (MODEL AP-01) &bull; ADVANCE PAYMENT &amp; AMORTIZATION</h2>
  <div class="form-badge-bar">
    <span class="badge-dept">Contracts Dept</span>
    <span class="badge-model">MODEL AP-01</span>
    <span class="badge-statutory">FIDIC Clause 14.2 / MoF Directive No. 433/2021</span>
  </div>

  <div class="side-by-side">
    <div class="col-am">
      <div class="col-header">የፎርሙ ዓላማና ፋይዳ (Amharic)</div>
      <p>ለኮንትራክተሮችና ለንዑስ ኮንትራክተሮች የሳይት ማደራጃና የቅድመ ዝግጅት ሥራዎችን ለመደገፍ የሚሰጥ የቅድመ ክፍያ (እስከ 30%) ጥያቄን፣ የባንክ ዋስትና (CPO/Bank Guarantee) ትክክለኛነትን እና በየክፍያ ሰርተፊኬቱ (IPC) ላይ የሚደረገውን ተመላሽ ማካካሻ (Amortization) የሚቆጣጠር ሰነድ ነው።</p>
    </div>
    <div class="col-en">
      <div class="col-header">Purpose &amp; Operational Role (English)</div>
      <p>Administers interest-free mobilization advance loans (up to 30% under PPA / FIDIC 14.2). Enforces unconditional Bank Guarantee underwriting, tracks the repayment threshold trigger (commonly when IPCs reach 20% of contract value), and automates proportional deductions across subsequent IPCs until 100% amortized.</p>
    </div>
  </div>

  <table class="field-table">
    <thead>
      <tr><th>Field Name (English)</th><th>የመስኩ መጠሪያ (Amharic)</th><th>Type</th><th>Description (English)</th><th>ዝርዝር መግለጫ (Amharic)</th></tr>
    </thead>
    <tbody>
      <tr><td class="font-mono">advancePaymentRef</td><td>የቅድመ ክፍያ መለያ ቁጥር</td><td>String</td><td>E.g., AP-SUB-2026-004</td><td>የቅድመ ክፍያ ጥያቄ ቁጥር</td></tr>
      <tr><td class="font-mono">advancePercentage</td><td>የቅድመ ክፍያ መቶኛ</td><td>Percentage</td><td>Percentage of contract sum (typically 10% - 30%)</td><td>የተጠየቀው የቅድመ ክፍያ መቶኛ (10% - 30%)</td></tr>
      <tr><td class="font-mono">bankGuaranteeRef</td><td>የባንክ ዋስትና ሰነድ ቁጥር</td><td>String</td><td>Unconditional Bank Guarantee Reference No.</td><td>የተያዘው የቅድመ ክፍያ ባንክ ዋስትና ቦንድ ቁጥር</td></tr>
      <tr><td class="font-mono">amortizationRate</td><td>የማካካሻ ተቀናሽ ምጣኔ</td><td>Percentage</td><td>Deduction percentage applied on gross IPCs (e.g. 20%)</td><td>ከየጊዜያዊ ክፍያው ላይ የሚቀነሰው ተመላሽ ምጣኔ</td></tr>
      <tr><td class="font-mono">cumulativeRepaidSum</td><td>እስካሁን የተመለሰ ድምር</td><td>Currency</td><td>Total advance amount recovered through previous IPCs</td><td>በቀደሙት ክፍያዎች የተመለሰ የቅድመ ክፍያ ድምር</td></tr>
      <tr><td class="font-mono">unrecoveredBalance</td><td>ቀሪ ያልተመለሰ ዕዳ</td><td>Currency</td><td>Outstanding principal advance balance</td><td>እስካሁን ተመላሽ ያልተደረገ ቀሪ ዕዳ (ብር)</td></tr>
    </tbody>
  </table>
</div>

<!-- FORM 9: OF/AGA/CON/042 (IPC) -->
<div class="no-break" style="margin-top: 25px;">
  <h2 class="form-header">3. FORM OF/AGA/CON/042 &bull; SUBCONTRACTOR INTERIM PAYMENT CERTIFICATE (IPC)</h2>
  <div class="form-badge-bar">
    <span class="badge-dept">Contracts &amp; Finance</span>
    <span class="badge-model">MODEL IPC-01</span>
    <span class="badge-statutory">FIDIC Clause 14.3 &amp; 14.6 / MoREV Proclamation No. 979/2016</span>
  </div>

  <div class="side-by-side">
    <div class="col-am">
      <div class="col-header">የፎርሙ ዓላማና ፋይዳ (Amharic)</div>
      <p>በየወሩ ለንዑስ ኮንትራክተሮች የተሰራውን ትክክለኛ የሥራ መጠን መዝግቦ ክፍያ የሚፈጸምበት ዋና የሂሳብ ሰነድ ነው። ከጠቅላላ ክፍያው ላይ 5% የዋስትና ገንዘብ (Retention)፣ የቅድመ ክፍያ ተመላሽ፣ የኮንትራክተር ቅነሳ (Contra-charges) እና 2% የመንግሥት የግብር ቅነሳ (Withholding Tax) ተቀናሽ ተደርጎ የተጣራ ክፍያ ይሰላል።</p>
    </div>
    <div class="col-en">
      <div class="col-header">Purpose &amp; Operational Role (English)</div>
      <p>Core monthly commercial instrument governing interim valuations under FIDIC 14.3/14.6. Calculates gross certified work to date, deducts previous cumulative payments, withholds 5% statutory retention, executes advance amortization recoveries, debits equipment/fuel contra-charges, deducts MoREV 2% WHT, and derives net payable amount.</p>
    </div>
  </div>

  <table class="field-table">
    <thead>
      <tr><th>Field Name (English)</th><th>የመስኩ መጠሪያ (Amharic)</th><th>Type</th><th>Description (English)</th><th>ዝርዝር መግለጫ (Amharic)</th></tr>
    </thead>
    <tbody>
      <tr><td class="font-mono">ipcNumber</td><td>የጊዜያዊ ክፍያ ቁጥር</td><td>String</td><td>E.g., IPC-05 / IPC-12</td><td>የክፍያ ሰርተፊኬት ተከታታይ ቁጥር</td></tr>
      <tr><td class="font-mono">grossValueToDate</td><td>እስካሁን የተሰራ ጠቅላላ ሥራ</td><td>Currency</td><td>Total certified work since inception</td><td>ከሥራው መጀመሪያ ጀምሮ የተሰራ ጠቅላላ ዋጋ</td></tr>
      <tr><td class="font-mono">retentionWithheld</td><td>የተቀነሰ የዋስትና ገንዘብ (5%)</td><td>Currency</td><td>Statutory 5% retention for defects liability</td><td>ለሥራ ዋስትና ተብሎ የተያዘ 5% ተቀናሽ ገንዘብ</td></tr>
      <tr><td class="font-mono">advanceDeduction</td><td>የቅድመ ክፍያ ማካካሻ</td><td>Currency</td><td>Monthly amortization of mobilization advance</td><td>በዚህ ወር ከክፍያው ላይ የተመለሰ የቅድመ ክፍያ</td></tr>
      <tr><td class="font-mono">contraChargesDeducted</td><td>የተቀነሰ የኮንትራክተር ወጪ</td><td>Currency</td><td>Offset for fuel, equipment rental, or materials issued</td><td>ለነዳጅ፣ ማሽነሪና ዕቃ ወጪ የተቀነሰ ሂሳብ</td></tr>
      <tr><td class="font-mono">withholdingTax2Pct</td><td>የገቢዎች ግብር ቅነሳ (2%)</td><td>Currency</td><td>MoREV Schedule C statutory withholding tax</td><td>ለመንግሥት ገቢዎች የተቆረጠ 2% የዊዝሆልዲንግ ታክስ</td></tr>
      <tr><td class="font-mono">netPayableAmount</td><td>የተጣራ የሚከፈል ገንዘብ</td><td>Currency</td><td>Net disbursement authorized to subcontractor</td><td>ተቀናሾች ተደርገው ለንዑስ ኮንትራክተሩ የሚከፈል</td></tr>
    </tbody>
  </table>
</div>

<!-- FORM 10: OF/AGA/CON/045 (MODEL CLM-01) -->
<div class="no-break" style="margin-top: 25px;">
  <h2 class="form-header">4. FORM OF/AGA/CON/045 (MODEL CLM-01) &bull; NOTICE OF CLAIM &amp; EOT REGISTER</h2>
  <div class="form-badge-bar">
    <span class="badge-dept">Contracts &amp; Legal</span>
    <span class="badge-model">MODEL CLM-01</span>
    <span class="badge-statutory">FIDIC Clause 20.1 &amp; 8.4 / Civil Code Art. 1771</span>
  </div>

  <div class="side-by-side">
    <div class="col-am">
      <div class="col-header">የፎርሙ ዓላማና ፋይዳ (Amharic)</div>
      <p>በግንባታው ወቅት በኮንትራክተሩ ቁጥጥር ስር ባልሆኑ ምክንያቶች (ለምሳሌ፡ የካሳ ክፍያ መዘግየት፣ የመሬት አለመረከብ፣ ከባድ የአየር መዛባት፣ ያልታሰበ የመሬት አቀማመጥ ችግር) ምክንያት የሚደርሱ መዘግየቶችን ለመካስ ተጨማሪ ጊዜ (EOT) እና የወጪ ካሳ (Prolongation Costs) ለመጠየቅ የሚያገለግል የሕግ ሰነድ ነው።</p>
    </div>
    <div class="col-en">
      <div class="col-header">Purpose &amp; Operational Role (English)</div>
      <p>Enforces the strict 28-day statutory notice bar under FIDIC Clause 20.1. Logs claim origins (Right of Way obstacles, delayed drawings, unforeseen physical conditions FIDIC 4.12, exceptionally adverse climatic conditions, force majeure). Tracks critical path delay days and substantiates financial overheads.</p>
    </div>
  </div>

  <table class="field-table">
    <thead>
      <tr><th>Field Name (English)</th><th>የመስኩ መጠሪያ (Amharic)</th><th>Type</th><th>Description (English)</th><th>ዝርዝር መግለጫ (Amharic)</th></tr>
    </thead>
    <tbody>
      <tr><td class="font-mono">claimNoticeRef</td><td>የይገባኛል ማሳወቂያ ቁጥር</td><td>String</td><td>Official registry code (e.g., CLM-2026-003)</td><td>የይገባኛል ጥያቄ መለያ ቁጥር</td></tr>
      <tr><td class="font-mono">eventOccurrenceDate</td><td>ዕክሉ የተከሰተበት ቀን</td><td>Date</td><td>Date when the delay event commenced</td><td>የመዘግየት መንስኤው የተከሰተበት ትክክለኛ ቀን</td></tr>
      <tr><td class="font-mono">noticeSubmissionDate</td><td>ማሳወቂያው የቀረበበት ቀን</td><td>Date</td><td>Must be within strict 28 days of event date</td><td>ማሳወቂያው ለተቆጣጣሪው የቀረበበት ቀን (ከ28 ቀን ሳይበልጥ)</td></tr>
      <tr><td class="font-mono">delayEventCategory</td><td>የመዘግየቱ ምክንያት አይነት</td><td>Enum</td><td>Row Obstacle, Weather, Variations, Client Delay</td><td>የካሳ መዘግየት፣ የአየር ጠባይ፣ ያልታሰበ የመሬት ሁኔታ</td></tr>
      <tr><td class="font-mono">eotDaysClaimed</td><td>የተጠየቀው ተጨማሪ ቀናት</td><td>Integer</td><td>Extension of time days requested by Contractor</td><td>ኮንትራክተሩ የጠየቀው ተጨማሪ የግንባታ ቀናት ብዛት</td></tr>
      <tr><td class="font-mono">financialClaimEtb</td><td>የተጠየቀው የወጪ ካሳ (ብር)</td><td>Currency</td><td>Financial compensation for site overheads &amp; idle plant</td><td>ለሳይት ማደራጃና ለማሽነሪ ስራ ማጣት የተጠየቀ ካሳ</td></tr>
      <tr><td class="font-mono">engineerDetermination</td><td>የተቆጣጣሪ መሐንዲሱ ውሳኔ</td><td>Text/Days</td><td>Clause 3.5 determination of approved EOT and costs</td><td>ተቆጣጣሪ መሐንዲሱ የመረመረውና የፈቀደው ቀናትና ወጪ</td></tr>
    </tbody>
  </table>
</div>

<!-- FORM 11: OF/AGA/CON/054 (MODEL TOC-01) -->
<div class="no-break" style="margin-top: 25px;">
  <h2 class="form-header">5. FORM OF/AGA/CON/054 (MODEL TOC-01) &bull; TAKING-OVER CERTIFICATE (TOC) &amp; 50% RETENTION RELEASE</h2>
  <div class="form-badge-bar">
    <span class="badge-dept">Contracts &amp; Engineering</span>
    <span class="badge-model">MODEL TOC-01</span>
    <span class="badge-statutory">FIDIC Clause 10.1 &amp; 14.9 / PPA Conditions Art. 58</span>
  </div>

  <div class="side-by-side">
    <div class="col-am">
      <div class="col-header">የፎርሙ ዓላማና ፋይዳ (Amharic)</div>
      <p>ግንባታው ሙሉ በሙሉ ወይም በከፊል ለአገልግሎት ዝግጁ መሆኑ ተረጋግጦ በጋራ የርክክብ ኮሚቴ የሚፈረም የጊዜያዊ ርክክብ ሰርተፊኬት ነው። ይህ ሰነድ ሲፈረም የመጀመሪያው 50% የዋስትና ገንዘብ (Retention Money) ለኮንትራክተሩ ይለቀቃል፤ የ365 ቀናት የዋስትና ጊዜ (DNP) ይጀምራል።</p>
    </div>
    <div class="col-en">
      <div class="col-header">Purpose &amp; Operational Role (English)</div>
      <p>Certifies substantial completion under FIDIC Clause 10.1 and transfers operational care and custody of the facility to the Employer. Authorizes the statutory release of the first 50% moiety of Retention Money under Sub-Clause 14.9. Initiates the mandatory 365-day Defects Notification Period (DNP) and incorporates the Snag List.</p>
    </div>
  </div>

  <table class="field-table">
    <thead>
      <tr><th>Field Name (English)</th><th>የመስኩ መጠሪያ (Amharic)</th><th>Type</th><th>Description (English)</th><th>ዝርዝር መግለጫ (Amharic)</th></tr>
    </thead>
    <tbody>
      <tr><td class="font-mono">certificateNo</td><td>የጊዜያዊ ርክክብ ሰርተፊኬት ቁጥር</td><td>String</td><td>E.g., TOC-2026-0001</td><td>የጊዜያዊ ርክክብ ሰርተፊኬት መለያ ቁጥር</td></tr>
      <tr><td class="font-mono">substantialCompletionDate</td><td>ሥራው የተጠናቀቀበት ቀን</td><td>Date</td><td>Effective completion date under Clause 10.1</td><td>ሥራው ሙሉ በሙሉ የተጠናቀቀበት ይፋዊ ቀን</td></tr>
      <tr><td class="font-mono">dnpExpiryDate</td><td>የ365 ቀን ዋስትና ማብቂያ</td><td>Date</td><td>Exact conclusion date of defect liability period</td><td>የአንድ ዓመት የጉድለት ማሳወቂያ ጊዜ ማብቂያ ቀን</td></tr>
      <tr><td class="font-mono">totalCertifiedValue</td><td>የተረከበው ሥራ ጠቅላላ ዋጋ</td><td>Currency</td><td>Final evaluated substantial completion value</td><td>በርክክብ ወቅት የተረከበው የተሰራ ሥራ ዋጋ</td></tr>
      <tr><td class="font-mono">retention50ReleaseSum</td><td>የተለቀቀ 50% የዋስትና ገንዘብ</td><td>Currency</td><td>1st 50% moiety disbursed upon Taking-Over</td><td>በርክክቡ ወቅት ለኮንትራክተሩ የተለቀቀ 50% ዋስትና</td></tr>
      <tr><td class="font-mono">retentionRemainingSum</td><td>የቀረ 50% የዋስትና ገንዘብ</td><td>Currency</td><td>Remaining 50% retained until Performance Cert</td><td>የዋስትና ጊዜው እስኪያበቃ ድረስ ተይዞ የሚቆይ 50%</td></tr>
      <tr><td class="font-mono">snagListSummary</td><td>የቀሪ ጥቃቅን ጉድለቶች ዝርዝር</td><td>Table</td><td>Schedule of punch list items to rectify in DNP</td><td>በዋስትና ጊዜው ውስጥ መስተካከል ያለባቸው ጉድለቶች</td></tr>
    </tbody>
  </table>
</div>

<!-- FORM 12: OF/AGA/CON/066 (MODEL PC-02) -->
<div class="no-break" style="margin-top: 25px;">
  <h2 class="form-header">6. FORM OF/AGA/CON/066 (MODEL PC-02) &bull; PERFORMANCE CERTIFICATE &amp; FINAL DISCHARGE</h2>
  <div class="form-badge-bar">
    <span class="badge-dept">Contracts &amp; Legal</span>
    <span class="badge-model">MODEL PC-02</span>
    <span class="badge-statutory">FIDIC Clause 11.9, 4.2, 14.12 / Civil Code Art. 3274</span>
  </div>

  <div class="side-by-side">
    <div class="col-am">
      <div class="col-header">የፎርሙ ዓላማና ፋይዳ (Amharic)</div>
      <p>የ365 ቀናት የዋስትና ጊዜ (DNP) ተጠናቆ በሳይቱ ላይ የተከሰቱ ጉድለቶች በሙሉ መስተካከላቸው ተረጋግጦ የሚሰጥ የመጨረሻው የማጠቃለያ ሰርተፊኬት ነው። በዚህ ሰነድ መሠረት ቀሪው 50% የዋስትና ገንዘብ ይለቀቃል፣ የ10% የመልካም ሥራ አፈጻጸም ዋስትና ቦንድ (Performance Bond) በ21 ቀናት ውስጥ ለኮንትራክተሩ ይመለሳል፤ የይገባኛል መብት መተጫጫት (Discharge) ይፈረማል።</p>
    </div>
    <div class="col-en">
      <div class="col-header">Purpose &amp; Operational Role (English)</div>
      <p>The definitive closeout instrument under FIDIC 11.9 and Civil Code Art. 3274. Issued within 28 days following DNP expiration upon verification that all snag items are remedied. Authorizes disbursement of the second and final 50% Retention Money moiety (FIDIC 14.9), triggers the mandatory 21-day return of the 10% Performance Security (FIDIC 4.2), and executes mutual discharge of claims (FIDIC 14.12).</p>
    </div>
  </div>

  <table class="field-table">
    <thead>
      <tr><th>Field Name (English)</th><th>የመስኩ መጠሪያ (Amharic)</th><th>Type</th><th>Description (English)</th><th>ዝርዝር መግለጫ (Amharic)</th></tr>
    </thead>
    <tbody>
      <tr><td class="font-mono">certificateNo</td><td>የሰርተፊኬት ቁጥር</td><td>String</td><td>E.g., FPC-2026-0001 / PC-2026-0001</td><td>የውል አፈጻጸም ማረጋገጫ ሰርተፊኬት ቁጥር</td></tr>
      <tr><td class="font-mono">dnpExpiryDate</td><td>የዋስትና ጊዜ ማብቂያ ቀን</td><td>Date</td><td>Completion of 365-day Defects Notification Period</td><td>የ365 ቀን የዋስትና ጊዜው የተጠናቀቀበት ቀን</td></tr>
      <tr><td class="font-mono">retention2nd50Release</td><td>የተለቀቀ የመጨረሻ 50% ዋስትና</td><td>Currency</td><td>Final moiety releasing 100% of retention money</td><td>የተለቀቀ የመጨረሻ 50% የዋስትና ገንዘብ (ብር)</td></tr>
      <tr><td class="font-mono">performanceSecuritySum</td><td>የአፈጻጸም ዋስትና ቦንድ ዋጋ</td><td>Currency</td><td>Face value of 10% Bank Guarantee to be returned</td><td>የሚመለሰው የ10% የባንክ ዋስትና ቦንድ ዋጋ</td></tr>
      <tr><td class="font-mono">claimsDischargeConfirmed</td><td>የይገባኛል መተጫጫት ማረጋገጫ</td><td>Boolean</td><td>Full and final written discharge under Clause 14.12</td><td>የይገባኛል መብት ሙሉ በሙሉ መተጫጫቱን ማረጋገጥ</td></tr>
      <tr><td class="font-mono">engineerStatement</td><td>የተቆጣጣሪ መሐንዲስ ቃል</td><td>Text</td><td>Formal certification that works were satisfactorily executed</td><td>ተቆጣጣሪው ሥራው በጥራት መጠናቀቁን የሚያረጋግጥበት ቃል</td></tr>
    </tbody>
  </table>
</div>

<div class="page-break"></div>

<!-- ========================================================================= -->
<!-- PART III: EQUIPMENT, FLEET & ASSET MANAGEMENT DEPARTMENT -->
<!-- ========================================================================= -->
<h1 class="dept-header">
  <span>ክፍል 3: የዕቃዎች፣ ማሽነሪና ተሽከርካሪ መምሪያ (EAMD)</span>
  <span>PART III: PLANT, EQUIPMENT &amp; FLEET MANAGEMENT</span>
</h1>

<!-- FORM 16: OF/AGA/EAMD/002 -->
<div class="no-break">
  <h2 class="form-header">1. FORM OF/AGA/EAMD/002 &bull; EQUIPMENT DAILY SHIFT LOG &amp; DOWNTIME DOSSIER</h2>
  <div class="form-badge-bar">
    <span class="badge-dept">Equipment Dept</span>
    <span class="badge-model">MODEL EAMD-01</span>
    <span class="badge-statutory">ERA Plant Management Standards / EAMD SOP</span>
  </div>

  <div class="side-by-side">
    <div class="col-am">
      <div class="col-header">የፎርሙ ዓላማና ፋይዳ (Amharic)</div>
      <p>በሳይት ላይ የሚሰሩ ከባድ ማሽነሪዎችን (ኤክስካቫተር፣ ዶዘር፣ ግሬደር፣ ሎደር፣ ደምፕ ትራክ) ዕለታዊ የኪሎሜትር ወይም የስራ ሰዓት ቆጣሪ (SMU Hours)፣ የተሰራበትን ትክክለኛ ሰዓት፣ ስራ ፈቶ የተቀመጠበትን (Idle/Standby) እና በብልሽት ምክንያት የቆመበትን (Breakdown) ሰዓት እንዲሁም የተሞላውን ነዳጅ በዝርዝር የሚቆጣጠር ሰነድ ነው።</p>
    </div>
    <div class="col-en">
      <div class="col-header">Purpose &amp; Operational Role (English)</div>
      <p>Captures machine-level operating telemetry, service meter units (SMU), shift operating hours, idle standby durations (weather, blast delays, survey waiting), and mechanical breakdown downtime. Records fuel dispense volume per shift and calculates specific fuel efficiency (L/hr). Directly feeds rental invoice verifications and equipment contra-charges.</p>
    </div>
  </div>

  <table class="field-table">
    <thead>
      <tr><th>Field Name (English)</th><th>የመስኩ መጠሪያ (Amharic)</th><th>Type</th><th>Description (English)</th><th>ዝርዝር መግለጫ (Amharic)</th></tr>
    </thead>
    <tbody>
      <tr><td class="font-mono">machineAssetTag</td><td>የማሽነሪው ታርጋ/መለያ ቁጥር</td><td>String</td><td>E.g., EX-04 / DZ-12 / DT-8891</td><td>የማሽኑ የንብረት መለያ ወይም የታርጋ ቁጥር</td></tr>
      <tr><td class="font-mono">smuStartingHours</td><td>የመነሻ የሰዓት ቆጣሪ (SMU)</td><td>Decimal</td><td>Hour meter reading at shift start</td><td>የሥራው ፈረቃ ሲጀምር የማሽኑ ቆጣሪ ያነበበው ሰዓት</td></tr>
      <tr><td class="font-mono">smuClosingHours</td><td>የመዝጊያ የሰዓት ቆጣሪ (SMU)</td><td>Decimal</td><td>Hour meter reading at shift end</td><td>የሥራው ፈረቃ ሲያልቅ የማሽኑ ቆጣሪ ያነበበው ሰዓት</td></tr>
      <tr><td class="font-mono">actualWorkingHours</td><td>ትክክለኛ የሰራበት ሰዓት</td><td>Decimal</td><td>Net productive machine operating time</td><td>ማሽኑ ሥራ ላይ የዋለበት ትክክለኛ ሰዓት</td></tr>
      <tr><td class="font-mono">idleStandbyHours</td><td>ስራ ፈቶ የቆመበት ሰዓት</td><td>Decimal</td><td>Hours idle due to site delay, rain, or logistics</td><td>በዝናብ ወይም በሥራ ዕጦት ስራ ፈቶ የቆመበት ሰዓት</td></tr>
      <tr><td class="font-mono">breakdownHours</td><td>በብልሽት ምክንያት የቆመበት</td><td>Decimal</td><td>Hours lost due to mechanical or hydraulic failure</td><td>በሜካኒካል ብልሽት ምክንያት ማሽኑ የቆመበት ሰዓት</td></tr>
      <tr><td class="font-mono">fuelDispensedLiters</td><td>የተቀዳው ነዳጅ መጠን (ሊትር)</td><td>Decimal</td><td>Diesel liters dispensed by bowser into fuel tank</td><td>በዕለቱ ለማሽኑ የተሞላው የናፍጣ ነዳጅ በሊትር</td></tr>
    </tbody>
  </table>
</div>

<!-- FORM 17: OF/AGA/EAMD/008 (MODEL TT-01) -->
<div class="no-break" style="margin-top: 25px;">
  <h2 class="form-header">2. FORM OF/AGA/EAMD/008 (MODEL TT-01) &bull; FLEET TRIP TICKET &amp; MISSION DISPATCH</h2>
  <div class="form-badge-bar">
    <span class="badge-dept">Fleet Management</span>
    <span class="badge-model">MODEL TT-01</span>
    <span class="badge-statutory">Federal Transport Authority / TNT Fleet SOP</span>
  </div>

  <div class="side-by-side">
    <div class="col-am">
      <div class="col-header">የፎርሙ ዓላማና ፋይዳ (Amharic)</div>
      <p>ማንኛውም የተቋሙ ተሽከርካሪ (ፒክአፕ፣ ላንድክሩዘር፣ አምቡላንስ፣ የሠራተኛ አውቶቡስ) ለስራ ስምሪት ሲወጣ የሚሰጥ የጉዞ ፈቃድ ትኬት ነው። የተጓዥው ስም፣ የተልዕኮው ዓላማ፣ የመነሻና የመድረሻ ቦታ፣ የመነሻና የመመለሻ ኪሎሜትር እና የነዳጅ ፍጆታ የሚመዘገብበት ሕጋዊ የትራንስፖርት ሰነድ ነው።</p>
    </div>
    <div class="col-en">
      <div class="col-header">Purpose &amp; Operational Role (English)</div>
      <p>Statutory transport dispatch manifest regulating light vehicles, service pick-ups, station wagons, and field buses. Logs authorized mission details, driver identity, destination waypoints, odometer readings (departure vs return), passenger manifest, fuel consumption reconciliation, and site security gate verification.</p>
    </div>
  </div>

  <table class="field-table">
    <thead>
      <tr><th>Field Name (English)</th><th>የመስኩ መጠሪያ (Amharic)</th><th>Type</th><th>Description (English)</th><th>ዝርዝር መግለጫ (Amharic)</th></tr>
    </thead>
    <tbody>
      <tr><td class="font-mono">tripTicketNo</td><td>የጉዞ ትኬት ቁጥር</td><td>String</td><td>Sequential trip authorization (e.g., TT-2026-0812)</td><td>ተከታታይ የስምሪት ፈቃድ ትኬት ቁጥር</td></tr>
      <tr><td class="font-mono">vehiclePlateNo</td><td>የተሽከርካሪው ሰሌዳ ቁጥር</td><td>String</td><td>Official registration plate (e.g., 3-A-12844)</td><td>የተሽከርካሪው የታርጋ ሰሌዳ ቁጥር</td></tr>
      <tr><td class="font-mono">driverFullName</td><td>የአሽከርካሪው ሙሉ ስም</td><td>String</td><td>Authorized assigned licensed driver</td><td>ተሽከርካሪውን የሚያሽከረክረው ሹፌር ስም</td></tr>
      <tr><td class="font-mono">missionPurpose</td><td>የጉዞው/ተልዕኮው ዓላማ</td><td>Text</td><td>Official task description (e.g., Site survey, Parts run)</td><td>የተልዕኮው ምክንያትና የሚከናወነው የሥራ ዓይነት</td></tr>
      <tr><td class="font-mono">odometerStart / End</td><td>የመነሻ/የመድረሻ ኪ.ሜ ቆጣሪ</td><td>Integer</td><td>Odometer kilometer readings</td><td>ተሽከርካሪው ሲወጣና ሲመለስ ያነበበው ኪሎሜትር</td></tr>
      <tr><td class="font-mono">totalDistanceKm</td><td>የተጓዘው ጠቅላላ ርቀት (ኪ.ሜ)</td><td>Integer</td><td>Net distance traveled during the mission</td><td>በጉዞው ወቅት የተሸፈነው ጠቅላላ ኪሎሜትር</td></tr>
    </tbody>
  </table>
</div>

<!-- FORM 18: OF/AGA/EAMD/016 (MODEL EPC-01) -->
<div class="no-break" style="margin-top: 25px;">
  <h2 class="form-header">3. FORM OF/AGA/EAMD/016 (MODEL EPC-01) &bull; EQUIPMENT RENTAL INTERIM PAYMENT CERTIFICATE</h2>
  <div class="form-badge-bar">
    <span class="badge-dept">Equipment &amp; Finance</span>
    <span class="badge-model">MODEL EPC-01 / ERA-01</span>
    <span class="badge-statutory">ERA Equipment Hire Standard / Commercial Code Art. 2896</span>
  </div>

  <div class="side-by-side">
    <div class="col-am">
      <div class="col-header">የፎርሙ ዓላማና ፋይዳ (Amharic)</div>
      <p>ከውጭ አከራዮች የተከራዩ ከባድ ማሽነሪዎች (Excavators, Dozers, Dump Trucks) ወርሃዊ የኪራይ ክፍያ የሚሰላበት ሰርተፊኬት ነው። የተረጋገጠውን የሰራበት ሰዓት፣ የተስማሙበትን የሰዓት ኪራይ ዋጋ (Dry/Wet)፣ ኮንትራክተሩ ያቀረበውን ነዳጅና የዘይት ወጪ ተቀናሽ በማድረግ ለኪራይ ሰጪው የሚከፈለውን የተጣራ ሂሳብ ያሰላል።</p>
    </div>
    <div class="col-en">
      <div class="col-header">Purpose &amp; Operational Role (English)</div>
      <p>Standardized equipment lease settlement certificate conforming to ERA plant hire guidelines. Evaluates contractual monthly minimum guaranteed hours (e.g. 200 hrs/month), reconciles actual shift log hours, debits breakdowns, contra-charges diesel fuel supplied by the main contractor, deducts 2% withholding tax, and approves payment.</p>
    </div>
  </div>

  <table class="field-table">
    <thead>
      <tr><th>Field Name (English)</th><th>የመስኩ መጠሪያ (Amharic)</th><th>Type</th><th>Description (English)</th><th>ዝርዝር መግለጫ (Amharic)</th></tr>
    </thead>
    <tbody>
      <tr><td class="font-mono">rentalEpcRef</td><td>የኪራይ ክፍያ ሰርተፊኬት ቁጥር</td><td>String</td><td>E.g., EPC-RENT-2026-008</td><td>የማሽነሪ ኪራይ ክፍያ መለያ ቁጥር</td></tr>
      <tr><td class="font-mono">lessorVendorName</td><td>የአከራዩ ድርጅት ስም</td><td>String</td><td>Equipment rental service provider / supplier</td><td>ማሽኑን ያከራየው ድርጅት ወይም ግለሰብ ስም</td></tr>
      <tr><td class="font-mono">agreedHourlyRate</td><td>የተስማሙበት የሰዓት ኪራይ</td><td>Currency</td><td>Hourly rate in ETB (Dry without fuel / Wet with fuel)</td><td>የአንድ ሰዓት የኪራይ ዋጋ በብር</td></tr>
      <tr><td class="font-mono">billableHoursCertified</td><td>የተረጋገጠው የሚከፈልበት ሰዓት</td><td>Decimal</td><td>Net approved productive hours logged</td><td>ተረጋግጦ ክፍያ የሚፈጸምበት ትክክለኛ የሥራ ሰዓት</td></tr>
      <tr><td class="font-mono">fuelContraDeduction</td><td>የተቀነሰ የነዳጅ ወጪ (ተቀናሽ)</td><td>Currency</td><td>Contra-charge debit for fuel provided by project</td><td>ፕሮጀክቱ ለማሽኑ የሞላው የናፍጣ ወጪ ተቀናሽ</td></tr>
      <tr><td class="font-mono">netPayableToVendor</td><td>ለአከራዩ የሚከፈል የተጣራ ሂሳብ</td><td>Currency</td><td>Net disbursement after contra-charges and 2% tax</td><td>ሁሉንም ተቀናሾች አስልቶ ለአከራዩ የሚከፈለው</td></tr>
    </tbody>
  </table>
</div>

<!-- FORM 19: OF/AGA/EAMD/025 (MODEL FL-01) -->
<div class="no-break" style="margin-top: 25px;">
  <h2 class="form-header">4. FORM OF/AGA/EAMD/025 (MODEL FL-01) &bull; MACHINERY FUEL DISPENSE &amp; BOWSER LOGISTICS AUDIT</h2>
  <div class="form-badge-bar">
    <span class="badge-dept">Fuel &amp; Energy</span>
    <span class="badge-model">MODEL FL-01</span>
    <span class="badge-statutory">Ministry of Trade Fuel Guidelines / EAMD Energy SOP</span>
  </div>

  <div class="side-by-side">
    <div class="col-am">
      <div class="col-header">የፎርሙ ዓላማና ፋይዳ (Amharic)</div>
      <p>በሳይት ላይ የሚዘዋወሩ የነዳጅ ቦውዘር ተሽከርካሪዎችን (Fuel Bowsers) ዕለታዊ የነዳጅ ቅበላ፣ ለማሽነሪዎች የተሞላውን ናፍጣ፣ የማሽኑን ቆጣሪና የስራ አይነት በመመዝገብ የነዳጅ ብክነትንና ስርቆትን ለመከላከል የሚያገለግል ጥብቅ የኦዲት መቆጣጠሪያ ሰነድ ነው።</p>
    </div>
    <div class="col-en">
      <div class="col-header">Purpose &amp; Operational Role (English)</div>
      <p>High-security telemetry and physical audit sheet tracking diesel bowser mobile distributions. Reconciles opening dipstick levels, flow meter increments, closing dipstick readings, and dispenser nozzle meters against machine receipts. Computes fuel burn variances against OEM standard consumption curves to eliminate fuel shrinkage.</p>
    </div>
  </div>

  <table class="field-table">
    <thead>
      <tr><th>Field Name (English)</th><th>የመስኩ መጠሪያ (Amharic)</th><th>Type</th><th>Description (English)</th><th>ዝርዝር መግለጫ (Amharic)</th></tr>
    </thead>
    <tbody>
      <tr><td class="font-mono">bowserTruckPlate</td><td>የነዳጅ ቦውዘሩ ታርጋ ቁጥር</td><td>String</td><td>Plate number of mobile fuel tanker truck</td><td>ነዳጅ የሚያከፋፍለው የቦውዘር ታርጋ ቁጥር</td></tr>
      <tr><td class="font-mono">openingMeterReading</td><td>የቦውዘሩ መነሻ ቆጣሪ</td><td>Decimal</td><td>Flow meter reading prior to first dispense</td><td>ነዳጅ ማደል ከመጀመሩ በፊት የነበረው ቆጣሪ</td></tr>
      <tr><td class="font-mono">closingMeterReading</td><td>የቦውዘሩ መዝጊያ ቆጣሪ</td><td>Decimal</td><td>Flow meter reading at end of dispense run</td><td>ነዳጅ አድሎ ሲያበቃ የቦውዘሩ የመዝጊያ ቆጣሪ</td></tr>
      <tr><td class="font-mono">totalDispensedLiters</td><td>የተደለደለው ጠቅላላ ነዳጅ</td><td>Decimal</td><td>Total net volume of diesel pumped into equipment</td><td>ለማሽነሪዎች የተሞላው ጠቅላላ የናፍጣ መጠን በሊትር</td></tr>
      <tr><td class="font-mono">consumptionVariance</td><td>የነዳጅ ፍጆታ ልዩነት</td><td>Percentage</td><td>Variance between actual burn vs theoretical standard</td><td>ትክክለኛው የነዳጅ ፍጆታ ከስታንዳርዱ ጋር ያለው ልዩነት</td></tr>
      <tr><td class="font-mono">operatorSignature</td><td>የማሽኑ ኦፕሬተር ፊርማ</td><td>Signature</td><td>Mandatory acknowledgment by machine operator</td><td>ነዳጅ የተቀበለው ኦፕሬተር የዕውቅና ፊርማ</td></tr>
    </tbody>
  </table>
</div>

<div class="page-break"></div>

<!-- ========================================================================= -->
<!-- PART IV: STATUTORY GOVERNANCE & SIGNING AUTHORITY ARCHITECTURE -->
<!-- ========================================================================= -->
<h1 class="dept-header">
  <span>ክፍል 4: የማረጋገጫና የፊርማ ሥልጣን መዋቅር</span>
  <span>PART IV: STATUTORY GOVERNANCE &amp; APPROVAL MATRIX</span>
</h1>

<div class="side-by-side">
  <div class="col-am">
    <div class="col-header">የፊርማና የውሳኔ አሰጣጥ ሥልጣን እርከን (Amharic)</div>
    <p>በተቋሙ የፋይናንስና የሕግ ደንብ መሠረት እያንዳንዱ ሰነድ ተገቢው የሥራ ኃላፊ ሳይፈርምበት ሕጋዊ ዕውቅና አይኖረውም። የኢንጂነሪንግ ሥራዎች በተቆጣጣሪ መሐንዲስ (RE)፣ የውልና የፋይናንስ ክፍያዎች በኮንትራትና በፋይናንስ ዳይሬክተር፣ እንዲሁም የመጨረሻ ውሳኔዎች በዋና ሥራ አስኪያጅ (CEO) ደረጃ ይጸድቃሉ።</p>
  </div>
  <div class="col-en">
    <div class="col-header">Signing Authority Hierarchy &amp; Governance Matrix (English)</div>
    <p>Establishes institutional segregation of duties and audit compliance. Operational field data is validated by Site Engineers and Inspectors; commercial calculations are certified by Lead Quantity Surveyors and Resident Engineers; executive financial exposures (Variations, Claims, TOC, Performance Certificates, Final Accounts) require corporate Directorate and CEO authorization.</p>
  </div>
</div>

<table class="field-table">
  <thead>
    <tr>
      <th style="width: 20%;">Form Reference &amp; Model</th>
      <th style="width: 20%;">Tier 1: Originator / ያዘጋጀው</th>
      <th style="width: 20%;">Tier 2: Verifier / ያረጋገጠው</th>
      <th style="width: 20%;">Tier 3: Certifier / ተቆጣጣሪ መሐንዲስ</th>
      <th style="width: 20%;">Tier 4/5: Executive Approval / ያጸደቀው</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td class="font-mono">OF/AGA/ENG/005 (Site Diary)</td>
      <td>Site Engineer / Timekeeper</td>
      <td>Project Manager (PM)</td>
      <td>Resident Engineer (RE)</td>
      <td>Project Archive / Directorate</td>
    </tr>
    <tr>
      <td class="font-mono">OF/AGA/ENG/019 (WIR/RFI)</td>
      <td>QA/QC Field Inspector</td>
      <td>Contractor Lead Surveyor</td>
      <td>Consultant Materials / RE</td>
      <td>Approved for Pouring/Covering</td>
    </tr>
    <tr>
      <td class="font-mono">OF/AGA/CON/035 (Variation Order)</td>
      <td>Senior Quantity Surveyor</td>
      <td>Project Manager</td>
      <td>Chief Resident Engineer</td>
      <td>Managing Director / Employer Approval</td>
    </tr>
    <tr>
      <td class="font-mono">OF/AGA/CON/042 (Subcontractor IPC)</td>
      <td>Subcontractor PM / QS</td>
      <td>Main Contractor QS</td>
      <td>Project Manager &amp; Auditor</td>
      <td>Commercial &amp; Finance Director</td>
    </tr>
    <tr>
      <td class="font-mono">OF/AGA/CON/054 (TOC &amp; 50% Retention)</td>
      <td>Lead Project Manager</td>
      <td>Employer Directorate Rep</td>
      <td>Supervising Consultant RE</td>
      <td>Quadripartite Handover Committee</td>
    </tr>
    <tr>
      <td class="font-mono">OF/AGA/CON/066 (Performance Cert)</td>
      <td>Contractor Lead PM</td>
      <td>Chief Resident Engineer</td>
      <td>Employer Authorized Director</td>
      <td>5-Tier Executive Committee &amp; CEO</td>
    </tr>
    <tr>
      <td class="font-mono">OF/AGA/EAMD/002 (Machine Daily Log)</td>
      <td>Machine Operator / Mechanic</td>
      <td>Site Plant Clerk / Foreman</td>
      <td>Project Plant Inspector</td>
      <td>EAMD Operations Directorate</td>
    </tr>
    <tr>
      <td class="font-mono">OF/AGA/EAMD/016 (Equipment Rental IPC)</td>
      <td>Plant Inspector / Timekeeper</td>
      <td>Quantity Surveyor / PM</td>
      <td>EAMD Fleet Director</td>
      <td>Finance &amp; Accounts Payable Head</td>
    </tr>
    <tr>
      <td class="font-mono">OF/AGA/EAMD/025 (Fuel Bowser Audit)</td>
      <td>Bowser Truck Operator</td>
      <td>Site Plant Clerk</td>
      <td>Internal Audit Inspector</td>
      <td>Project Manager &amp; EAMD Logistics</td>
    </tr>
  </tbody>
</table>

<div class="callout-box" style="margin-top: 30px;">
  <div style="font-weight: bold; font-size: 9.5pt; color: #166534; margin-bottom: 4px;">
    የማኑዋሉ የማጠቃለያ የሕግ ማሳሰቢያ &bull; STATUTORY COMPLIANCE DIRECTIVE
  </div>
  <p style="margin: 0; font-size: 8.5pt; color: #14532d;">
    በዚህ ማኑዋል ውስጥ የተዘረዘሩት ፎርሞች በሙሉ በቲኤንቲ ኮንስትራክሽን እና ትሬዲንግ የዲጂታል ኢአርፒ (ERP) ስርዓት ውስጥ በቀጥታ የተካተቱ ሲሆን፣ ማንኛውም የሳይት መሐንዲስ፣ የውል አስተዳዳሪ ወይም የማሽነሪ ኃላፊ በዚህ የተደነገገውን የአሰራር ሂደት በጥብቅ የመከተል ሙያዊና ሕጋዊ ኃላፊነት አለበት።
    All forms contained herein are fully digitized and enforced within the TNT/AGA Enterprise ERP system. Strict procedural adherence is mandatory for all engineering, commercial, and equipment personnel across all active enterprise projects.
  </p>
</div>

<div style="margin-top: 40px; text-align: center; font-size: 8pt; color: #64748b; border-top: 1px solid #cbd5e1; padding-top: 15px;">
  Form Reference: AGA/MAN/CON-ENG-EAMD/2026/V1.0 &bull; ISO 9001:2015 Standardized &bull; TNT Construction &amp; Trading ERP &bull; Addis Ababa, Ethiopia
</div>

</body>
</html>
"""

print(f"Writing HTML to {OUTPUT_HTML}...")
os.makedirs(os.path.dirname(OUTPUT_HTML), exist_ok=True)
with open(OUTPUT_HTML, "w", encoding="utf-8") as f:
    f.write(html_content)

print(f"Generating PDF via Headless Chrome: {OUTPUT_PDF}...")
chrome_cmd = [
    "google-chrome",
    "--headless",
    "--disable-gpu",
    "--no-sandbox",
    "--no-pdf-header-footer",
    f"--print-to-pdf={OUTPUT_PDF}",
    OUTPUT_HTML
]
subprocess.run(chrome_cmd, check=True)

if os.path.exists(OUTPUT_PDF):
    size_kb = os.path.getsize(OUTPUT_PDF) / 1024
    print(f"PDF Generated Successfully! Size: {size_kb:.1f} KB")

    print(f"Copying to Artifact Directory: {ARTIFACT_PDF}...")
    os.makedirs(os.path.dirname(ARTIFACT_PDF), exist_ok=True)
    subprocess.run(["cp", OUTPUT_PDF, ARTIFACT_PDF], check=True)
    print("Done!")
else:
    print("Error: PDF output not found!", file=sys.stderr)
    sys.exit(1)
