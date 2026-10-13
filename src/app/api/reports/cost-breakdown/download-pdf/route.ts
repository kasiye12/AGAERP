import { NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';

export async function GET() {
  try {
    const filePath = path.join(process.cwd(), 'public', 'reports', '30-column-budget-cost-breakdown-report.pdf');

    if (!fs.existsSync(filePath)) {
      return NextResponse.json(
        { error: 'Cost Breakdown PDF report template not found.' },
        { status: 404 }
      );
    }

    const pdfBuffer = fs.readFileSync(filePath);

    const headers = new Headers();
    headers.set('Content-Type', 'application/pdf');
    headers.set(
      'Content-Disposition',
      'attachment; filename="30_Column_Budget_Cost_Breakdown_Report.pdf"'
    );
    headers.set('Content-Length', pdfBuffer.length.toString());
    headers.set('Cache-Control', 'no-store, no-cache, must-revalidate');

    return new Response(new Uint8Array(pdfBuffer), {
      status: 200,
      headers,
    });
  } catch (error) {
    console.error('Error serving Cost Breakdown PDF:', error);
    return NextResponse.json(
      { error: 'Failed to generate downloadable PDF report' },
      { status: 500 }
    );
  }
}
