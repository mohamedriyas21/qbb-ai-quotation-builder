import { useEffect, useState } from 'react';
import api from '../api/axios';

const empty = { name: '', company: '', email: '', phone: '', notes: '' };

export default function Clients({ lang }) {
  const [clients, setClients] = useState([]);
  const [modal, setModal] = useState(false);
  const [form, setForm] = useState(empty);
  const [editing, setEditing] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const ar = lang === 'ar';

  const load = () => api.get('/clients').then(r => setClients(r.data)).catch(() => {});
  useEffect(() => { load(); }, []);

  const openNew = () => { setForm(empty); setEditing(null); setError(''); setModal(true); };
  const openEdit = c => { setForm(c); setEditing(c.id); setError(''); setModal(true); };

  const save = async (e) => {
    e.preventDefault(); setError(''); setLoading(true);
    try {
      if (editing) await api.put(`/clients/${editing}`, form);
      else await api.post('/clients', form);
      setModal(false); load();
    } catch (err) { setError(err.response?.data?.error || 'Failed'); }
    finally { setLoading(false); }
  };

  const del = async (id) => {
    if (!window.confirm(ar ? 'هل أنت متأكد؟' : 'Delete this client?')) return;
    await api.delete(`/clients/${id}`).catch(() => {});
    load();
  };

  const t = (en, a) => ar ? a : en;

  return (
    <div>
      <div className="page-header">
        <div>
          <div className="page-title">{t('Clients', 'العملاء')}</div>
          <div className="page-subtitle">{t('Manage your client list', 'إدارة قائمة العملاء')}</div>
        </div>
        <button className="btn btn-primary" onClick={openNew}>+ {t('Add Client', 'إضافة عميل')}</button>
      </div>

      <div className="page-content">
        {clients.length === 0 ? (
          <div className="empty-state"><div className="empty-icon">👥</div><p>{t('No clients yet. Add your first client!', 'لا يوجد عملاء بعد')}</p></div>
        ) : (
          <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
            <div className="table-wrap">
              <table>
                <thead><tr>
                  <th>{t('Name', 'الاسم')}</th>
                  <th>{t('Company', 'الشركة')}</th>
                  <th>{t('Email', 'البريد')}</th>
                  <th>{t('Phone', 'الهاتف')}</th>
                  <th>{t('Actions', 'إجراءات')}</th>
                </tr></thead>
                <tbody>
                  {clients.map(c => (
                    <tr key={c.id}>
                      <td style={{ fontWeight: 500 }}>{c.name}</td>
                      <td>{c.company || <span style={{ color: 'var(--text3)' }}>—</span>}</td>
                      <td style={{ color: 'var(--accent)' }}>{c.email || '—'}</td>
                      <td style={{ color: 'var(--text2)' }}>{c.phone || '—'}</td>
                      <td><div className="actions">
                        <button className="btn btn-secondary btn-xs" onClick={() => openEdit(c)}>✏️ {t('Edit', 'تعديل')}</button>
                        <button className="btn btn-danger btn-xs" onClick={() => del(c.id)}>🗑️ {t('Delete', 'حذف')}</button>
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
              <div className="modal-title">{editing ? t('Edit Client', 'تعديل عميل') : t('New Client', 'عميل جديد')}</div>
              <button className="close-btn" onClick={() => setModal(false)}>×</button>
            </div>
            <form onSubmit={save}>
              <div className="modal-body">
                <div className="form-row">
                  <div className="form-group">
                    <label>{t('Name *', 'الاسم *')}</label>
                    <input value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} required />
                  </div>
                  <div className="form-group">
                    <label>{t('Company', 'الشركة')}</label>
                    <input value={form.company || ''} onChange={e => setForm({ ...form, company: e.target.value })} />
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label>{t('Email', 'البريد الإلكتروني')}</label>
                    <input type="email" value={form.email || ''} onChange={e => setForm({ ...form, email: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label>{t('Phone', 'رقم الهاتف')}</label>
                    <input value={form.phone || ''} onChange={e => setForm({ ...form, phone: e.target.value })} />
                  </div>
                </div>
                <div className="form-group">
                  <label>{t('Notes', 'ملاحظات')}</label>
                  <textarea value={form.notes || ''} onChange={e => setForm({ ...form, notes: e.target.value })} />
                </div>
                {error && <div className="error-msg">{error}</div>}
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setModal(false)}>{t('Cancel', 'إلغاء')}</button>
                <button type="submit" className="btn btn-primary" disabled={loading}>
                  {loading ? <><span className="spinner"></span></> : t('Save', 'حفظ')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
