import {
  Download,
  FileText,
  Printer,
  X
} from 'lucide-react'
interface Props {
  handleExportCSV: () => void
  handlePrint: () => void
  onClose: () => void
}
export function ReportGeneratorHeader({ handleExportCSV, handlePrint, onClose }: Props) {  
return (<div
    style={{
      padding: '16px 24px',
      borderBottom: '1px solid #e2e8f0',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      background: '#f8fafc',
      gap: 12,
      flexWrap: 'wrap'
    }}
  >
    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
      <div
        style={{
          width: 38,
          height: 38,
          borderRadius: 8,
          background: '#0f172a',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: '#ffffff'
        }}
      >
        <FileText size={18} />
      </div>
      <div>
        <h2 style={{ fontSize: 16, fontWeight: 800, margin: 0, color: '#0f172a', letterSpacing: '-0.02em' }}>
          Official Report Generator (ව්‍යාපාරික වාර්තා සකසන්න)
        </h2>
        <p style={{ fontSize: 12, color: '#64748b', margin: '2px 0 0' }}>
          Generate, preview, print, or export executive-grade financial &amp; operational reports
        </p>
      </div>
    </div>

    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
      <button
        onClick={handleExportCSV}
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 6,
          padding: '7px 14px',
          borderRadius: 6,
          border: '1px solid #cbd5e1',
          background: '#ffffff',
          color: '#0f172a',
          fontSize: 12,
          fontWeight: 600,
          cursor: 'pointer',
          transition: 'all 0.15s ease'
        }}
      >
        <Download size={14} color="#0f172a" />
        <span>Export CSV</span>
      </button>

      <button
        onClick={handlePrint}
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 6,
          padding: '7px 16px',
          borderRadius: 6,
          border: 'none',
          background: '#0f172a',
          color: '#ffffff',
          fontSize: 12,
          fontWeight: 700,
          cursor: 'pointer',
          boxShadow: '0 1px 3px rgba(15, 23, 42, 0.2)',
          transition: 'all 0.15s ease'
        }}
      >
        <Printer size={14} />
        <span>Print Report / PDF</span>
      </button>

      <button
        onClick={onClose}
        style={{
          width: 32,
          height: 32,
          borderRadius: 6,
          border: '1px solid #e2e8f0',
          background: '#ffffff',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          cursor: 'pointer',
          color: '#64748b'
        }}
      >
        <X size={16} />
      </button>
    </div>
  </div>)
}
