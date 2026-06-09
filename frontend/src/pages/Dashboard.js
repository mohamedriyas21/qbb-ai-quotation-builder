import { useEffect, useState } from 'react';
import api from '../api/axios';

export default function Dashboard({ lang }) {
  const [data, setData] = useState({ quotations: [], clients: [] });
  const ar = lang === 'ar';

  useEffect(() => {
    Promise.all([api.get('/quotations'), api.get('/clients')])
      .then(([q, c]) => setData({ quotations: q.data, clients: c.data }))
      .catch(() => {});
  }, []);

  const q = data.quotations;
  const stats = [
    { icon: '📋', value: q.length, label: ar ? 'إجمالي عروض الأسعار' : 'Total Quotations' },
    { icon: '✅', value: q.filter(x => x.status === 'Approved').length, label: ar ? 'معتمدة' : 'Approved' },
    { icon: '📤', value: q.filter(x => x.status === 'Sent').length, label: ar ? 'مُرسَلة' : 'Sent' },
    { icon: '👥', value: data.clients.length, label: ar ? 'العملاء' : 'Clients' },
  ];

  const recent = q.slice(0, 6);
  const statusClass = s => ({ Draft:'badge-draft', Sent:'badge-sent', Approved:'badge-approved', Rejected:'badge-rejected' }[s] || 'badge-draft');

  return (
    <div>
      <div className="page-header">
        <div>
          <div className="page-title">{ar ? 'لوحة التحكم' : 'Dashboard'}</div>
          <div className="page-subtitle">{ar ? 'مرحباً بك في منشئ عروض الأسعار' : 'Welcome to AI Quotation Builder'}</div>
        </div>
      </div>
      <div className="page-content">
        <div className="stats-grid">
          {stats.map((s, i) => (
            <div className="stat-card" key={i}>
              <div className="stat-icon">{s.icon}</div>
              <div className="stat-value">{s.value}</div>
              <div className="stat-label">{s.label}</div>
            </div>
          ))}
        </div>
        <div className="card">
          <div className="card-header">
            <div className="card-title">{ar ? 'آخر عروض الأسعار' : 'Recent Quotations'}</div>
          </div>
          {recent.length === 0 ? (
            <div className="empty-state"><div className="empty-icon">📋</div><p>{ar ? 'لا توجد عروض أسعار بعد' : 'No quotations yet'}</p></div>
          ) : (
            <div className="table-wrap">
              <table>
                <thead><tr>
                  <th>{ar ? 'العنوان' : 'Title'}</th>
                  <th>{ar ? 'العميل' : 'Client'}</th>
                  <th>{ar ? 'الحالة' : 'Status'}</th>
                  <th>{ar ? 'المبلغ' : 'Amount'}</th>
                  <th>{ar ? 'التاريخ' : 'Date'}</th>
                </tr></thead>
                <tbody>
                  {recent.map(q => (
                    <tr key={q.id}>
                      <td>{q.title}</td>
                      <td>{q.client_name || <span style={{ color: 'var(--text3)' }}>—</span>}</td>
                      <td><span className={`badge ${statusClass(q.status)}`}>{q.status}</span></td>
                      <td className="font-mono">{q.total_amount > 0 ? `$${q.total_amount.toFixed(2)}` : '—'}</td>
                      <td style={{ color: 'var(--text3)' }}>{new Date(q.created_at).toLocaleDateString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
