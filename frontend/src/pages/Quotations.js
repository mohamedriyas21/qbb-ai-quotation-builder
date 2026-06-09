import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/axios';

const STATUSES = ['Draft', 'Sent', 'Approved', 'Rejected'];
const badgeClass = s => ({ Draft: 'badge-draft', Sent: 'badge-sent', Approved: 'badge-approved', Rejected: 'badge-rejected' }[s] || 'badge-draft');

export default function Quotations({ lang }) {
  const [quotations, setQuotations] = useState([]);
  const [clients, setClients] = useState([]);
  const [modal, setModal] = useState(false);
  const [form, setForm] = useState({ title: '', client_id: '', status: 'Draft', language: 'en', notes: '' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();
  const ar = lang === 'ar';
  const t = (en, a) => ar ? a : en;

  const load = () => {
    Promise.all([api.get('/quotations'), api.get('/clients')])
      .then(([q, c]) => { setQuotations(q.data); setClients(c.data); })
      .catch(() => {});
  };
  useEffect(() => { load(); }, []);

  const save = async (e) => {
    e.preventDefault(); setError(''); setLoading(true);
    try {
      const r = await api.post('/quotations', form);
      setModal(false); navigate(`/quotations/${r.data.id}`);
    } catch (err) { setError(err.response?.data?.error || 'Failed'); }
    finally { setLoading(false); }
  };

  const del = async (id, e) => {
    e.stopPropagation();
    if (!window.confirm(ar ? 'حذف هذا العرض؟' : 'Delete this quotation?')) return;
    await api.delete(`/quotations/${id}`).catch(() => {});
    load();
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <div className="page-title">{t('Quotations', 'عروض الأسعار')}</div>
          <div className="page-subtitle">{t('Create and manage quotations', 'إنشاء وإدارة عروض الأسعار')}</div>
        </div>
        <button className="btn btn-primary" onClick={() => { setForm({ title: '', client_id: '', status: 'Draft', language: ar ? 'ar' : 'en', notes: '' }); setError(''); setModal(true); }}>
          + {t('New Quotation', 'عرض سعر جديد')}
        </button>
      </div>

      <div className="page-content">
        {quotations.length === 0 ? (
          <div className="empty-state"><div className="empty-icon">📋</div><p>{t('No quotations yet.', 'لا توجد عروض أسعار بعد')}</p></div>
        ) : (
          <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
            <div className="table-wrap">
              <table>
                <thead><tr>
                  <th>#</th>
                  <th>{t('Title', 'العنوان')}</th>
                  <th>{t('Client', 'العميل')}</th>
                  <th>{t('Status', 'الحالة')}</th>
                  <th>{t('Total', 'المجموع')}</th>
                  <th>{t('Language', 'اللغة')}</th>
                  <th>{t('Date', 'التاريخ')}</th>
                  <th>{t('Actions', 'إجراءات')}</th>
                </tr></thead>
                <tbody>
                  {quotations.map(q => (
                    <tr key={q.id} style={{ cursor: 'pointer' }} onClick={() => navigate(`/quotations/${q.id}`)}>
                      <td style={{ color: 'var(--text3)', fontFamily: 'monospace' }}>#{q.id}</td>
                      <td style={{ fontWeight: 500 }}>{q.title}</td>
                      <td>{q.client_name || <span style={{ color: 'var(--text3)' }}>—</span>}</td>
                      <td><span className={`badge ${badgeClass(q.status)}`}>{q.status}</span></td>
                      <td className="font-mono">{q.total_amount > 0 ? `$${q.total_amount.toFixed(2)}` : '—'}</td>
                      <td><span className="badge badge-draft">{q.language === 'ar' ? '🇸🇦 AR' : '🇺🇸 EN'}</span></td>
                      <td style={{ color: 'var(--text3)' }}>{new Date(q.created_at).toLocaleDateString()}</td>
                      <td onClick={e => e.stopPropagation()}><div className="actions">
                        <button className="btn btn-secondary btn-xs" onClick={() => navigate(`/quotations/${q.id}`)}>👁️</button>
                        <button className="btn btn-danger btn-xs" onClick={e => del(q.id, e)}>🗑️</button>
                      </div></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {modal && (
        <div className="modal-overlay" onClick={() => setModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-title">{t('New Quotation', 'عرض سعر جديد')}</div>
              <button className="close-btn" onClick={() => setModal(false)}>×</button>
            </div>
            <form onSubmit={save}>
              <div className="modal-body">
                <div className="form-group">
                  <label>{t('Title *', 'العنوان *')}</label>
                  <input value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} placeholder={t('e.g. Website Development for Client X', 'مثال: تطوير موقع للعميل...')} required />
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label>{t('Client', 'العميل')}</label>
                    <select value={form.client_id} onChange={e => setForm({ ...form, client_id: e.target.value })}>
                      <option value="">{t('— Select client —', '— اختر عميلاً —')}</option>
                      {clients.map(c => <option key={c.id} value={c.id}>{c.name} {c.company ? `(${c.company})` : ''}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label>{t('Status', 'الحالة')}</label>
                    <select value={form.status} onChange={e => setForm({ ...form, status: e.target.value })}>
                      {STATUSES.map(s => <option key={s}>{s}</option>)}
                    </select>
                  </div>
                </div>
                <div className="form-group">
                  <label>{t('Language', 'لغة العرض')}</label>
                  <select value={form.language} onChange={e => setForm({ ...form, language: e.target.value })}>
                    <option value="en">{t('English', 'الإنجليزية')}</option>
                    <option value="ar">{t('Arabic', 'العربية')}</option>
                  </select>
                </div>
                <div className="form-group">
                  <label>{t('Notes', 'ملاحظات')}</label>
                  <textarea value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} />
                </div>
                {error && <div className="error-msg">{error}</div>}
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setModal(false)}>{t('Cancel', 'إلغاء')}</button>
                <button type="submit" className="btn btn-primary" disabled={loading}>
                  {loading ? <><span className="spinner"></span></> : t('Create', 'إنشاء')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
