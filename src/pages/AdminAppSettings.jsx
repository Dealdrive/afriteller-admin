import { useState, useEffect } from 'react';
import {
  adminGetAppSettingsBranding,
  adminUpdateAppSettingsBranding,
  adminGetAppSettingsContact,
  adminUpdateAppSettingsContact,
  adminGetAppSettingsLegal,
  adminUpdateAppSettingsLegal,
  adminGetFAQs,
  adminCreateFAQ,
  adminUpdateFAQ,
  adminDeleteFAQ,
} from '@/api/adminApiServices';
import {
  Settings,
  Save,
  Mail,
  Phone,
  MapPin,
  MessageCircle,
  Palette,
  FileText,
  HelpCircle,
  Plus,
  Trash2,
  Edit2,
  RefreshCw,
  Share2,
} from 'lucide-react';
import { toast } from 'react-toastify';

export default function AdminAppSettings() {
  const [activeTab, setActiveTab] = useState('contact');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Branding state
  const [branding, setBranding] = useState({
    name: 'Afriteller',
    logoUrl: '',
    primaryColor: '#0f4c35',
    secondaryColor: '#00C896',
    tagline: '',
  });

  // Contact & Socials state
  const [contact, setContact] = useState({
    email: '',
    phone: '',
    whatsapp: '',
    address: '',
    x: '',
    instagram: '',
    facebook: '',
    tiktok: '',
    youtube: '',
  });

  // Legal state
  const [legal, setLegal] = useState({
    termsConditions: '',
    privacyPolicy: '',
  });

  // FAQs state
  const [faqs, setFaqs] = useState([]);
  const [faqModal, setFaqModal] = useState({ open: false, isEdit: false, id: null, question: '', answer: '', category: 'general' });

  const loadAll = async () => {
    setLoading(true);
    try {
      const [brandRes, contactRes, legalRes, faqRes] = await Promise.allSettled([
        adminGetAppSettingsBranding(),
        adminGetAppSettingsContact(),
        adminGetAppSettingsLegal(),
        adminGetFAQs(),
      ]);

      if (brandRes.status === 'fulfilled' && brandRes.value?.data) {
        setBranding(brandRes.value.data);
      }
      if (contactRes.status === 'fulfilled' && contactRes.value?.data) {
        setContact(contactRes.value.data);
      }
      if (legalRes.status === 'fulfilled' && legalRes.value?.data) {
        setLegal(legalRes.value.data);
      }
      if (faqRes.status === 'fulfilled' && faqRes.value?.data) {
        setFaqs(Array.isArray(faqRes.value.data) ? faqRes.value.data : []);
      }
    } catch {
      toast.error('Failed to load application settings');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const handleSaveBranding = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await adminUpdateAppSettingsBranding(branding);
      toast.success('Branding settings saved successfully');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update branding');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveContact = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await adminUpdateAppSettingsContact(contact);
      toast.success('Contact & social media details updated');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update contact info');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveLegal = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await adminUpdateAppSettingsLegal({ termsConditions: legal.termsConditions, privacyPolicy: legal.privacyPolicy });
      toast.success('Terms & Privacy policy updated');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update legal copy');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveFAQ = async (e) => {
    e.preventDefault();
    try {
      if (faqModal.isEdit) {
        await adminUpdateFAQ(faqModal.id, {
          question: faqModal.question,
          answer: faqModal.answer,
          category: faqModal.category,
        });
        toast.success('FAQ updated');
      } else {
        await adminCreateFAQ({
          question: faqModal.question,
          answer: faqModal.answer,
          category: faqModal.category,
        });
        toast.success('New FAQ added');
      }
      setFaqModal({ open: false, isEdit: false, id: null, question: '', answer: '', category: 'general' });
      const res = await adminGetFAQs();
      if (res?.data) setFaqs(res.data);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save FAQ');
    }
  };

  const handleDeleteFAQ = async (id) => {
    if (!window.confirm('Are you sure you want to delete this FAQ?')) return;
    try {
      await adminDeleteFAQ(id);
      setFaqs((prev) => prev.filter((f) => f._id !== id));
      toast.success('FAQ deleted');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete FAQ');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2.5">
            <Settings className="text-emerald-600" size={28} />
            Application Settings & Configuration
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Branding, customer support hotlines, social links, legal policies, and FAQ center
          </p>
        </div>
        <button
          onClick={loadAll}
          disabled={loading}
          className="inline-flex items-center gap-2 px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold rounded-xl border border-slate-300 transition cursor-pointer"
        >
          <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
          <span>Refresh</span>
        </button>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200 pb-3">
        {[
          { id: 'contact', label: 'Contact & Support', icon: Phone },
          { id: 'branding', label: 'Branding & Theme', icon: Palette },
          { id: 'legal', label: 'Legal & Policies', icon: FileText },
          { id: 'faq', label: 'Help & FAQs', icon: HelpCircle },
        ].map((t) => {
          const Icon = t.icon;
          const isActive = activeTab === t.id;
          return (
            <button
              key={t.id}
              onClick={() => setActiveTab(t.id)}
              className={`px-4 py-2 text-xs font-bold rounded-xl transition flex items-center gap-2 cursor-pointer ${
                isActive
                  ? 'bg-emerald-500/10 text-emerald-600 border border-emerald-500/20 shadow-sm'
                  : 'text-slate-500 hover:text-slate-900 hover:bg-slate-50'
              }`}
            >
              <Icon size={14} />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* Tab: Contact & Support */}
      {activeTab === 'contact' && (
        <form onSubmit={handleSaveContact} className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xl space-y-5 max-w-3xl">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-500 mb-1.5 flex items-center gap-1.5">
                <Mail size={14} className="text-emerald-600" />
                Support Email
              </label>
              <input
                type="email"
                value={contact.email || ''}
                onChange={(e) => setContact({ ...contact, email: e.target.value })}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-slate-900 text-sm focus:outline-none focus:border-emerald-500"
                placeholder="support@afriteller.com"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase text-slate-500 mb-1.5 flex items-center gap-1.5">
                <Phone size={14} className="text-emerald-600" />
                Inbound Phone Hotline
              </label>
              <input
                type="text"
                value={contact.phone || ''}
                onChange={(e) => setContact({ ...contact, phone: e.target.value })}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-slate-900 text-sm focus:outline-none focus:border-emerald-500"
                placeholder="+234 1 800 AFRI"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase text-slate-500 mb-1.5 flex items-center gap-1.5">
              <MessageCircle size={14} className="text-emerald-600" />
              WhatsApp Priority Support Desk
            </label>
            <input
              type="text"
              value={contact.whatsapp || ''}
              onChange={(e) => setContact({ ...contact, whatsapp: e.target.value })}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-slate-900 text-sm focus:outline-none focus:border-emerald-500"
              placeholder="+234 800 123 4567"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase text-slate-500 mb-1.5 flex items-center gap-1.5">
              <MapPin size={14} className="text-emerald-600" />
              Headquarters Physical Address
            </label>
            <textarea
              rows={2}
              value={contact.address || ''}
              onChange={(e) => setContact({ ...contact, address: e.target.value })}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-slate-900 text-sm focus:outline-none focus:border-emerald-500"
              placeholder="12 Admiralty Way, Lekki Phase 1, Lagos, Nigeria"
            />
          </div>

          <div className="pt-2 border-t border-slate-200">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3 flex items-center gap-1.5">
              <Share2 size={14} className="text-blue-600" />
              Social Media Handles (Without @)
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
              <div>
                <label className="text-[11px] text-slate-500 block mb-1">X (Twitter)</label>
                <input
                  type="text"
                  value={contact.x || ''}
                  onChange={(e) => setContact({ ...contact, x: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 text-xs"
                  placeholder="afriteller"
                />
              </div>
              <div>
                <label className="text-[11px] text-slate-500 block mb-1">Instagram</label>
                <input
                  type="text"
                  value={contact.instagram || ''}
                  onChange={(e) => setContact({ ...contact, instagram: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 text-xs"
                  placeholder="afriteller_app"
                />
              </div>
              <div>
                <label className="text-[11px] text-slate-500 block mb-1">Facebook</label>
                <input
                  type="text"
                  value={contact.facebook || ''}
                  onChange={(e) => setContact({ ...contact, facebook: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 text-xs"
                  placeholder="afriteller"
                />
              </div>
            </div>
          </div>

          <div className="pt-2 flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-xl flex items-center gap-2 shadow-lg shadow-emerald-500/20 transition cursor-pointer"
            >
              <Save size={16} />
              <span>{saving ? 'Saving...' : 'Save Contact Settings'}</span>
            </button>
          </div>
        </form>
      )}

      {/* Tab: Branding */}
      {activeTab === 'branding' && (
        <form onSubmit={handleSaveBranding} className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xl space-y-5 max-w-2xl">
          <div>
            <label className="block text-xs font-semibold uppercase text-slate-500 mb-1.5">Application Brand Name</label>
            <input
              type="text"
              value={branding.name || ''}
              onChange={(e) => setBranding({ ...branding, name: e.target.value })}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-slate-900 text-sm focus:outline-none focus:border-emerald-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase text-slate-500 mb-1.5">Tagline</label>
            <input
              type="text"
              value={branding.tagline || ''}
              onChange={(e) => setBranding({ ...branding, tagline: e.target.value })}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-slate-900 text-sm focus:outline-none focus:border-emerald-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase text-slate-500 mb-1.5">App Logo URL</label>
            <input
              type="url"
              value={branding.logoUrl || ''}
              onChange={(e) => setBranding({ ...branding, logoUrl: e.target.value })}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-slate-900 text-sm focus:outline-none focus:border-emerald-500"
              placeholder="https://..."
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-500 mb-1.5">Primary Theme Color</label>
              <div className="flex items-center gap-3">
                <input
                  type="color"
                  value={branding.primaryColor || '#0f4c35'}
                  onChange={(e) => setBranding({ ...branding, primaryColor: e.target.value })}
                  className="w-10 h-10 rounded-lg cursor-pointer bg-transparent border-0"
                />
                <input
                  type="text"
                  value={branding.primaryColor || '#0f4c35'}
                  onChange={(e) => setBranding({ ...branding, primaryColor: e.target.value })}
                  className="flex-1 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 font-mono text-xs"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase text-slate-500 mb-1.5">Secondary Accent Color</label>
              <div className="flex items-center gap-3">
                <input
                  type="color"
                  value={branding.secondaryColor || '#00C896'}
                  onChange={(e) => setBranding({ ...branding, secondaryColor: e.target.value })}
                  className="w-10 h-10 rounded-lg cursor-pointer bg-transparent border-0"
                />
                <input
                  type="text"
                  value={branding.secondaryColor || '#00C896'}
                  onChange={(e) => setBranding({ ...branding, secondaryColor: e.target.value })}
                  className="flex-1 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 font-mono text-xs"
                />
              </div>
            </div>
          </div>

          <div className="pt-2 flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-xl flex items-center gap-2 shadow-lg shadow-emerald-500/20 transition cursor-pointer"
            >
              <Save size={16} />
              <span>{saving ? 'Saving...' : 'Save Branding Theme'}</span>
            </button>
          </div>
        </form>
      )}

      {/* Tab: Legal & Policies */}
      {activeTab === 'legal' && (
        <form onSubmit={handleSaveLegal} className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xl space-y-5 max-w-3xl">
          <div>
            <label className="block text-xs font-semibold uppercase text-slate-500 mb-1.5">
              Terms & Conditions Agreement (Markdown or Plain Text)
            </label>
            <textarea
              rows={8}
              value={legal.termsConditions || ''}
              onChange={(e) => setLegal({ ...legal, termsConditions: e.target.value })}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-slate-900 font-mono text-xs focus:outline-none focus:border-emerald-500"
              placeholder="Terms and conditions copy..."
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase text-slate-500 mb-1.5">
              Privacy Policy & NDPR Compliance Statement
            </label>
            <textarea
              rows={8}
              value={legal.privacyPolicy || ''}
              onChange={(e) => setLegal({ ...legal, privacyPolicy: e.target.value })}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-slate-900 font-mono text-xs focus:outline-none focus:border-emerald-500"
              placeholder="Privacy policy copy..."
            />
          </div>

          <div className="pt-2 flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-xl flex items-center gap-2 shadow-lg shadow-emerald-500/20 transition cursor-pointer"
            >
              <Save size={16} />
              <span>{saving ? 'Saving...' : 'Publish Legal Policies'}</span>
            </button>
          </div>
        </form>
      )}

      {/* Tab: FAQs */}
      {activeTab === 'faq' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-slate-900">Customer Help & FAQ Articles</h3>
            <button
              onClick={() => setFaqModal({ open: true, isEdit: false, id: null, question: '', answer: '', category: 'general' })}
              className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-xl flex items-center gap-1.5 shadow-md cursor-pointer"
            >
              <Plus size={14} />
              <span>Add FAQ</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {faqs.length === 0 ? (
              <div className="col-span-2 text-center py-8 text-slate-400 text-sm bg-white border border-slate-200 rounded-2xl">
                No FAQs published yet. Click Add FAQ to create your first article.
              </div>
            ) : (
              faqs.map((f) => (
                <div key={f._id} className="bg-white border border-slate-200 rounded-2xl p-5 shadow-lg flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded bg-slate-100 text-emerald-600">
                        {f.category || 'general'}
                      </span>
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => setFaqModal({ open: true, isEdit: true, id: f._id, question: f.question, answer: f.answer, category: f.category || 'general' })}
                          className="p-1.5 text-slate-500 hover:text-slate-900 rounded-lg hover:bg-slate-100"
                        >
                          <Edit2 size={13} />
                        </button>
                        <button
                          onClick={() => handleDeleteFAQ(f._id)}
                          className="p-1.5 text-red-600 hover:text-red-700 rounded-lg hover:bg-red-500/10"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </div>
                    <h4 className="text-sm font-bold text-slate-900 mb-2">{f.question}</h4>
                    <p className="text-xs text-slate-500 whitespace-pre-line line-clamp-4">{f.answer}</p>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Modal for Add / Edit FAQ */}
          {faqModal.open && (
            <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
              <form onSubmit={handleSaveFAQ} className="bg-white border border-slate-200 rounded-2xl p-6 max-w-lg w-full space-y-4 shadow-2xl">
                <h3 className="text-base font-bold text-slate-900">
                  {faqModal.isEdit ? 'Edit FAQ Article' : 'Create New FAQ Article'}
                </h3>

                <div>
                  <label className="text-xs font-semibold text-slate-500 block mb-1">Category</label>
                  <select
                    value={faqModal.category}
                    onChange={(e) => setFaqModal({ ...faqModal, category: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 text-xs"
                  >
                    <option value="general">General</option>
                    <option value="wallet">Wallet & Deposits</option>
                    <option value="crypto">Crypto Swaps</option>
                    <option value="bills">Bill Payments & VTU</option>
                    <option value="loans">Loans</option>
                    <option value="savings">Savings Vaults</option>
                  </select>
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-500 block mb-1">Question</label>
                  <input
                    type="text"
                    required
                    value={faqModal.question}
                    onChange={(e) => setFaqModal({ ...faqModal, question: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 text-sm focus:outline-none focus:border-emerald-500"
                    placeholder="How do I withdraw funds?"
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-500 block mb-1">Answer</label>
                  <textarea
                    rows={4}
                    required
                    value={faqModal.answer}
                    onChange={(e) => setFaqModal({ ...faqModal, answer: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-slate-900 text-xs focus:outline-none focus:border-emerald-500"
                    placeholder="To withdraw funds, navigate to..."
                  />
                </div>

                <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-200">
                  <button
                    type="button"
                    onClick={() => setFaqModal({ open: false, isEdit: false, id: null, question: '', answer: '', category: 'general' })}
                    className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-xl"
                  >
                    Save FAQ
                  </button>
                </div>
              </form>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
