import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../api/axios';

const STATUSES = ['Draft', 'Sent', 'Approved', 'Rejected'];
const badgeClass = s => ({ Draft: 'badge-draft', Sent: 'badge-sent', Approved: 'badge-approved', Rejected: 'badge-rejected' }[s] || 'badge-draft');
const emptyItem = { title: '', description: '', quantity: 1, unit_price: 0, estimated_hours: '' };

export default function QuotationDetail({ lang }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const ar = lang === 'ar';
  const t = (en, a) => ar ? a : en;

  const [q, setQ] = useState(null);
  const [clients, setClients] = useState([]);
  const [editQuote, setEditQuote] = useState(false);
  const [quoteForm, setQuoteForm] = useState({});
  const [itemModal, setItemModal] = useState(false);
  const [itemForm, setItemForm] = useState(emptyItem);
  const [editingItem, setEditingItem] = useState(null);
  const [aiText, setAiText] = useState('');
  const [aiResult, setAiResult] = useState(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState('');
  const [approving, setApproving] = useState(false);
  const [approveMsg, setApproveMsg] = useState('');
  const [savingItem, setSavingItem] = useState(false);
  const [savingQuote, setSavingQuote] = useState(false);
  const [error, setError] = useState('');

  const load = () => api.get(`/quotations/${id}`).then(r => setQ(r.data)).catch(() => navigate('/quotations'));
  useEffect(() => { load(); api.get('/clients').then(r => setClients(r.data)).catch(() => {}); }, [id]);

  // Save quotation edits
  const saveQuote = async (e) => {
    e.preventDefault(); setSavingQuote(true); setError('');
    try { await api.put(`/quotations/${id}`, quoteForm); setEditQuote(false); load(); }
    catch (err) { setError(err.response?.data?.error || 'Failed'); }
    finally { setSavingQuote(false); }
  };

  // Save item
  const saveItem = async (e) => {
    e.preventDefault(); setSavingItem(true); setError('');
    try {
      if (editingItem) await api.put(`/quotations/${id}/items/${editingItem}`, itemForm);
      else await api.post(`/quotations/${id}/items`, itemForm);
      setItemModal(false); setEditingItem(null); load();
    } catch (err) { setError(err.response?.data?.error || 'Failed'); }
    finally { setSavingItem(false); }
  };

  const openNewItem = () => { setItemForm(emptyItem); setEditingItem(null); setError(''); setItemModal(true); };
  const openEditItem = item => { setItemForm(item); setEditingItem(item.id); setError(''); setItemModal(true); };
  const delItem = async (itemId) => {
    if (!window.confirm(t('Delete this item?', 'حذف هذا البند؟'))) return;
    await api.delete(`/quotations/${id}/items/${itemId}`).catch(() => {});
    load();
  };

  // AI Draft
  const runAI = async () => {
    if (!aiText.trim()) return;
    setAiLoading(true); setAiError(''); setAiResult(null);
    try {
      const r = await api.post('/quotations/ai-draft', { client_request: aiText, language: q?.language || (ar ? 'ar' : 'en') });
      setAiResult(r.data);
    } catch (err) { setAiError(err.response?.data?.error || 'AI failed. Check your GROQ_API_KEY.'); }
    finally { setAiLoading(false); }
  };

  const addAIItem = async (item) => {
    await api.post(`/quotations/${id}/items`, { title: item.title, description: item.description, quantity: item.quantity || 1, unit_price: 0, estimated_hours: item.estimated_hours }).catch(() => {});
    load();
  };

  const addAllAIItems = async () => {
    for (const item of aiResult.suggested_items) await addAIItem(item);
    setAiResult(null); setAiText('');
  };

  // Approve
  const approve = async () => {
    if (!window.confirm(t('Approve this quotation? This will trigger the n8n webhook.', 'اعتماد هذا العرض؟ سيتم إرسال إشعار n8n.'))) return;
    setApproving(true); setApproveMsg('');
    try {
      const r = await api.post(`/quotations/${id}/approve`);
      setApproveMsg(r.data.webhook.sent ? '✅ Approved & n8n webhook sent!' : `✅ Approved! (Webhook: ${r.data.webhook.message})`);
      load();
    } catch (err) { setApproveMsg('❌ ' + (err.response?.data?.error || 'Failed')); }
    finally { setApproving(false); }
  };

  if (!q) return <div className="loading"><span className="spinner"></span> Loading...</div>;

  const total = q.items?.reduce((s, i) => s + (i.total || 0), 0) || 0;

  return (
    <div>
      <div className="page-header">
        <div>
          <button className="btn btn-secondary btn-sm" style={{ marginBottom: 8 }} onClick={() => navigate('/quotations')}>
            ← {t('Back to Quotations', 'العودة')}
          </button>
          <div className="page-title">{q.title}</div>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginTop: 6 }}>
            <span className={`badge ${badgeClass(q.status)}`}>{q.status}</span>
            <span style={{ color: 'var(--text3)', fontSize: 12 }}>{q.language === 'ar' ? '🇸🇦 Arabic' : '🇺🇸 English'}</span>
            {q.client_name && <span style={{ color: 'var(--text2)', fontSize: 12 }}>👤 {q.client_name}</span>}
          </div>
        </div>
        <div className="gap-2">
          {q.status !== 'Approved' && (
            <button className="btn btn-success" onClick={approve} disabled={approving}>
              {approving ? <><span className="spinner"></span></> : '✅'} {t('Approve', 'اعتماد')}
            </button>
          )}
          <button className="btn btn-secondary" onClick={() => { setQuoteForm({ title: q.title, client_id: q.client_id || '', status: q.status, language: q.language, notes: q.notes || '' }); setEditQuote(true); }}>
            ✏️ {t('Edit', 'تعديل')}
          </button>
        </div>
      </div>

      <div className="page-content" dir={ar ? 'rtl' : 'ltr'}>
        {approveMsg && <div className={approveMsg.startsWith('✅') ? 'success-msg' : 'error-msg'} style={{ marginBottom: 16 }}>{approveMsg}</div>}

        {/* AI Panel */}
        <div className="ai-panel" style={{ marginBottom: 20 }}>
          <div className="ai-header">
            <span className="ai-badge">AI</span>
            <span style={{ fontWeight: 600, fontSize: 14 }}>{t('AI Draft Generator', 'مولّد عروض الأسعار بالذكاء الاصطناعي')}</span>
          </div>
          <p style={{ fontSize: 12, color: 'var(--text2)', marginBottom: 10 }}>
            {t('Paste a client request below and AI will suggest quotation items.', 'الصق طلب العميل أدناه وسيقترح الذكاء الاصطناعي بنود العرض.')}
          </p>
          <textarea
            value={aiText}
            onChange={e => setAiText(e.target.value)}
            placeholder={t('e.g. Client needs a company website with 8 pages, contact form, blog, SEO setup, and hosting recommendation.', 'مثال: يحتاج العميل إلى موقع شركة بـ 8 صفحات...')}
            style={{ minHeight: 80, marginBottom: 10 }}
          />
          <button className="btn btn-primary btn-sm" onClick={runAI} disabled={aiLoading || !aiText.trim()}>
            {aiLoading ? <><span className="spinner"></span> {t('Generating...', 'جارٍ التوليد...')}</> : '🤖 ' + t('Generate Draft', 'توليد عرض')}
          </button>
          {aiError && <div className="error-msg" style={{ marginTop: 10 }}>{aiError}</div>}

          {aiResult && (
            <div className="ai-result">
              <div style={{ marginBottom: 12, padding: '8px 12px', background: 'var(--bg3)', borderRadius: 6, fontSize: 12, color: 'var(--text2)' }}>
                <strong style={{ color: 'var(--text)' }}>{aiResult.project_type}</strong> — {aiResult.summary}
              </div>

              <h4>{t('Suggested Items', 'البنود المقترحة')}</h4>
              {aiResult.suggested_items.map((item, i) => (
                <div className="ai-item" key={i}>
                  <div className="ai-item-info">
                    <div className="ai-item-title">{item.title}</div>
                    <div className="ai-item-desc">{item.description}</div>
                    {item.estimated_hours && <div className="ai-item-hours">⏱ {item.estimated_hours}h</div>}
                  </div>
                  <button className="btn btn-primary btn-xs" onClick={() => addAIItem(item)}>+ {t('Add', 'إضافة')}</button>
                </div>
              ))}

              {aiResult.questions_to_ask_client?.length > 0 && (
                <div style={{ marginTop: 12 }}>
                  <h4 style={{ marginBottom: 6 }}>{t('Questions to Ask Client', 'أسئلة للعميل')}</h4>
                  <ul className="questions-list">
                    {aiResult.questions_to_ask_client.map((q, i) => <li key={i}>{q}</li>)}
                  </ul>
                </div>
              )}

              <div style={{ marginTop: 12, display: 'flex', gap: 8 }}>
                <button className="btn btn-success btn-sm" onClick={addAllAIItems}>✅ {t('Add All Items', 'إضافة كل البنود')}</button>
                <button className="btn btn-secondary btn-sm" onClick={() => setAiResult(null)}>✕ {t('Dismiss', 'إغلاق')}</button>
              </div>
            </div>
          )}
        </div>

        {/* Items Table */}
        <div className="card">
          <div className="card-header">
            <div className="card-title">{t('Quotation Items', 'بنود العرض')}</div>
            <button className="btn btn-primary btn-sm" onClick={openNewItem}>+ {t('Add Item', 'إضافة بند')}</button>
          </div>

          {!q.items || q.items.length === 0 ? (
            <div className="empty-state"><div className="empty-icon">📦</div><p>{t('No items yet. Add manually or use AI above.', 'لا توجد بنود بعد. أضف يدوياً أو استخدم الذكاء الاصطناعي.')}</p></div>
          ) : (
            <div className="table-wrap">
              <table>
                <thead><tr>
                  <th>{t('Title', 'العنوان')}</th>
                  <th>{t('Description', 'الوصف')}</th>
                  <th>{t('Qty', 'الكمية')}</th>
                  <th>{t('Unit Price', 'سعر الوحدة')}</th>
                  <th>{t('Hours', 'الساعات')}</th>
                  <th>{t('Total', 'الإجمالي')}</th>
                  <th>{t('Actions', 'إجراءات')}</th>
                </tr></thead>
                <tbody>
                  {q.items.map(item => (
                    <tr key={item.id}>
                      <td style={{ fontWeight: 500 }}>{item.title}</td>
                      <td style={{ color: 'var(--text2)', fontSize: 12, maxWidth: 200 }}>{item.description || '—'}</td>
                      <td className="font-mono">{item.quantity}</td>
                      <td className="font-mono">${(item.unit_price || 0).toFixed(2)}</td>
                      <td className="font-mono">{item.estimated_hours || '—'}</td>
                      <td className="font-mono" style={{ fontWeight: 600 }}>${(item.total || 0).toFixed(2)}</td>
                      <td><div className="actions">
                        <button className="btn btn-secondary btn-xs" onClick={() => openEditItem(item)}>✏️</button>
                        <button className="btn btn-danger btn-xs" onClick={() => delItem(item.id)}>🗑️</button>
                      </div></td>
                    </tr>
                  ))}
                  <tr className="items-total-row">
                    <td colSpan={5} style={{ textAlign: ar ? 'left' : 'right' }}>{t('TOTAL', 'الإجمالي الكلي')}</td>
                    <td className="font-mono">${total.toFixed(2)}</td>
                    <td></td>
                  </tr>
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Quotation info card */}
        {q.notes && (
          <div className="card" style={{ marginTop: 16 }}>
            <div className="card-title" style={{ marginBottom: 8 }}>{t('Notes', 'ملاحظات')}</div>
            <p style={{ fontSize: 13, color: 'var(--text2)' }}>{q.notes}</p>
          </div>
        )}
      </div>

      {/* Edit Quotation Modal */}
      {editQuote && (
        <div className="modal-overlay" onClick={() => setEditQuote(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-title">{t('Edit Quotation', 'تعديل العرض')}</div>
              <button className="close-btn" onClick={() => setEditQuote(false)}>×</button>
            </div>
            <form onSubmit={saveQuote}>
              <div className="modal-body">
                <div className="form-group">
                  <label>{t('Title *', 'العنوان *')}</label>
                  <input value={quoteForm.title} onChange={e => setQuoteForm({ ...quoteForm, title: e.target.value })} required />
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label>{t('Client', 'العميل')}</label>
                    <select value={quoteForm.client_id} onChange={e => setQuoteForm({ ...quoteForm, client_id: e.target.value })}>
                      <option value="">{t('— No client —', '— بدون عميل —')}</option>
                      {clients.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label>{t('Status', 'الحالة')}</label>
                    <select value={quoteForm.status} onChange={e => setQuoteForm({ ...quoteForm, status: e.target.value })}>
                      {STATUSES.map(s => <option key={s}>{s}</option>)}
                    </select>
                  </div>
                </div>
                <div className="form-group">
                  <label>{t('Language', 'اللغة')}</label>
                  <select value={quoteForm.language} onChange={e => setQuoteForm({ ...quoteForm, language: e.target.value })}>
                    <option value="en">English</option>
                    <option value="ar">Arabic / العربية</option>
                  </select>
                </div>
                <div className="form-group">
                  <label>{t('Notes', 'ملاحظات')}</label>
                  <textarea value={quoteForm.notes} onChange={e => setQuoteForm({ ...quoteForm, notes: e.target.value })} />
                </div>
                {error && <div className="error-msg">{error}</div>}
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setEditQuote(false)}>{t('Cancel', 'إلغاء')}</button>
                <button type="submit" className="btn btn-primary" disabled={savingQuote}>
                  {savingQuote ? <span className="spinner"></span> : t('Save', 'حفظ')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Item Modal */}
      {itemModal && (
        <div className="modal-overlay" onClick={() => setItemModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-title">{editingItem ? t('Edit Item', 'تعديل البند') : t('Add Item', 'إضافة بند')}</div>
              <button className="close-btn" onClick={() => setItemModal(false)}>×</button>
            </div>
            <form onSubmit={saveItem}>
              <div className="modal-body">
                <div className="form-group">
                  <label>{t('Title *', 'العنوان *')}</label>
                  <input value={itemForm.title} onChange={e => setItemForm({ ...itemForm, title: e.target.value })} required />
                </div>
                <div className="form-group">
                  <label>{t('Description', 'الوصف')}</label>
                  <textarea value={itemForm.description || ''} onChange={e => setItemForm({ ...itemForm, description: e.target.value })} style={{ minHeight: 60 }} />
                </div>
                <div className="form-row-3">
                  <div className="form-group">
                    <label>{t('Quantity', 'الكمية')}</label>
                    <input type="number" min="0" step="0.01" value={itemForm.quantity}
                      onChange={e => setItemForm({ ...itemForm, quantity: parseFloat(e.target.value) || 0 })} />
                  </div>
                  <div className="form-group">
                    <label>{t('Unit Price ($)', 'سعر الوحدة ($)')}</label>
                    <input type="number" min="0" step="0.01" value={itemForm.unit_price}
                      onChange={e => setItemForm({ ...itemForm, unit_price: parseFloat(e.target.value) || 0 })} />
                  </div>
                  <div className="form-group">
                    <label>{t('Est. Hours', 'الساعات المقدرة')}</label>
                    <input type="number" min="0" step="0.5" value={itemForm.estimated_hours || ''}
                      onChange={e => setItemForm({ ...itemForm, estimated_hours: e.target.value })} />
                  </div>
                </div>
                <div style={{ padding: '10px 12px', background: 'var(--bg3)', borderRadius: 6, fontSize: 13 }}>
                  {t('Subtotal:', 'الإجمالي الفرعي:')} <strong className="font-mono">${((itemForm.quantity || 0) * (itemForm.unit_price || 0)).toFixed(2)}</strong>
                </div>
                {error && <div className="error-msg">{error}</div>}
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setItemModal(false)}>{t('Cancel', 'إلغاء')}</button>
                <button type="submit" className="btn btn-primary" disabled={savingItem}>
                  {savingItem ? <span className="spinner"></span> : t('Save Item', 'حفظ البند')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
