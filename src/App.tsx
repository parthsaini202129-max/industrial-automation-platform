import { useEffect, useMemo, useState, type FormEvent } from 'react'
import type { Session } from '@supabase/supabase-js'
import { Building2, ClipboardList, Factory, LayoutDashboard, LogOut, Plus, Search, Users, CalendarClock, BriefcaseBusiness, Cog, Wrench } from 'lucide-react'
import { hasSupabaseConfig, supabase } from './lib/supabase'
import type { Tables } from './lib/database.types'

type Company = Tables<'companies'>
type Lead = Tables<'leads'>
type Enquiry = Tables<'enquiries'>
type Followup = Tables<'followups'>
type Asset = Tables<'industrial_assets'>
type WorkOrder = Tables<'maintenance_work_orders'>
type View = 'overview' | 'leads' | 'enquiries' | 'followups' | 'assets' | 'maintenance'

const leadStatuses = ['new', 'contacted', 'qualified', 'proposal', 'negotiation', 'won', 'lost', 'on_hold']
const enquiryStatuses = ['open', 'in_progress', 'waiting', 'quoted', 'closed', 'cancelled']

export default function App() {
  const [session, setSession] = useState<Session | null>(null)
  const [loading, setLoading] = useState(true)
  const [companies, setCompanies] = useState<Company[]>([])
  const [companyId, setCompanyId] = useState('')
  const [leads, setLeads] = useState<Lead[]>([])
  const [enquiries, setEnquiries] = useState<Enquiry[]>([])
  const [followups, setFollowups] = useState<Followup[]>([])
  const [assets, setAssets] = useState<Asset[]>([])
  const [workOrders, setWorkOrders] = useState<WorkOrder[]>([])
  const [view, setView] = useState<View>('overview')
  const [search, setSearch] = useState('')
  const [notice, setNotice] = useState('')
  const [authEmail, setAuthEmail] = useState('')
  const [authPassword, setAuthPassword] = useState('')
  const [companyName, setCompanyName] = useState('')
  const [businessType, setBusinessType] = useState('Industrial Automation')
  const [industry, setIndustry] = useState('')
  const [showLeadForm, setShowLeadForm] = useState(false)
  const [showEnquiryForm, setShowEnquiryForm] = useState(false)
  const [showFollowupForm, setShowFollowupForm] = useState(false)
  const [showAssetForm, setShowAssetForm] = useState(false)
  const [showWorkOrderForm, setShowWorkOrderForm] = useState(false)
  const [leadForm, setLeadForm] = useState({ company_name: '', industry: '', industrial_area: '', website: '', address: '', city: 'Jaipur', state: 'Rajasthan', source: 'Website', priority: 'normal', estimated_value: '', notes: '' })
  const [enquiryForm, setEnquiryForm] = useState({ subject: '', details: '', enquiry_type: 'automation', lead_id: '' })
  const [followupForm, setFollowupForm] = useState({ lead_id: '', due_at: '', channel: 'call', notes: '' })
  const [assetForm, setAssetForm] = useState({ asset_code: '', name: '', category: 'machine', manufacturer: '', model: '', serial_number: '', location: '', status: 'running', commissioned_on: '', notes: '' })
  const [workOrderForm, setWorkOrderForm] = useState({ asset_id: '', title: '', description: '', priority: 'normal', scheduled_for: '' })

  useEffect(() => {
    if (!supabase) { setLoading(false); return }
    supabase.auth.getSession().then(({ data }) => { setSession(data.session); setLoading(false) })
    const { data } = supabase.auth.onAuthStateChange((_event, next) => setSession(next))
    return () => data.subscription.unsubscribe()
  }, [])

  useEffect(() => {
    if (!session || !supabase) { setCompanies([]); setLeads([]); setCompanyId(''); return }
    void loadCompanies()
  }, [session])

  useEffect(() => {
    if (companyId) void loadWorkspace(companyId)
    else { setLeads([]); setEnquiries([]); setFollowups([]); setAssets([]); setWorkOrders([]) }
  }, [companyId])

  async function loadCompanies() {
    if (!supabase) return
    const { data, error } = await supabase.from('companies').select('*').order('created_at')
    if (error) { setNotice(error.message); return }
    setCompanies(data ?? [])
    setCompanyId(current => current && data?.some(c => c.id === current) ? current : data?.[0]?.id ?? '')
  }

  async function loadWorkspace(id: string) {
    if (!supabase) return
    const [l, e, f, a, w] = await Promise.all([
      supabase.from('leads').select('*').eq('company_id', id).order('created_at', { ascending: false }),
      supabase.from('enquiries').select('*').eq('company_id', id).order('created_at', { ascending: false }),
      supabase.from('followups').select('*').eq('company_id', id).order('due_at', { ascending: true }),
      supabase.from('industrial_assets').select('*').eq('company_id', id).order('created_at', { ascending: false }),
      supabase.from('maintenance_work_orders').select('*').eq('company_id', id).order('scheduled_for', { ascending: true }),
    ])
    if (l.error) setNotice(l.error.message); else setLeads(l.data ?? [])
    if (e.error) setNotice(e.error.message); else setEnquiries(e.data ?? [])
    if (f.error) setNotice(f.error.message); else setFollowups(f.data ?? [])
    if (a.error) setNotice(a.error.message); else setAssets(a.data ?? [])
    if (w.error) setNotice(w.error.message); else setWorkOrders(w.data ?? [])
  }

  async function signIn(event: FormEvent) {
    event.preventDefault()
    if (!supabase) return
    const { error } = await supabase.auth.signInWithPassword({ email: authEmail, password: authPassword })
    setNotice(error ? error.message : 'Signed in successfully.')
  }

  async function signUp() {
    if (!supabase) return
    const { error } = await supabase.auth.signUp({ email: authEmail, password: authPassword })
    setNotice(error ? error.message : 'Account created. Check your email if confirmation is enabled.')
  }

  async function createCompany(event: FormEvent) {
    event.preventDefault()
    if (!supabase || !companyName.trim() || !session) return
    const { data, error } = await supabase.from('companies').insert({ name: companyName.trim(), business_type: businessType, industry: industry.trim() || null, created_by: session.user.id }).select('id').single()
    if (error) { setNotice(error.message); return }
    const membership = await supabase.from('company_members').insert({ company_id: data.id, user_id: session.user.id, role: 'owner' })
    if (membership.error) { setNotice(membership.error.message); return }
    setCompanyName(''); setIndustry(''); setNotice('Company workspace created.')
    await loadCompanies()
    setCompanyId(data.id)
  }

  async function createLead(event: FormEvent) {
    event.preventDefault()
    if (!supabase || !companyId || !session || !leadForm.company_name.trim()) return
    const payload = { ...leadForm, company_id: companyId, created_by: session.user.id, estimated_value: leadForm.estimated_value ? Number(leadForm.estimated_value) : null }
    const { error } = await supabase.from('leads').insert(payload)
    if (error) { setNotice(error.message); return }
    setLeadForm({ company_name: '', industry: '', industrial_area: '', website: '', address: '', city: 'Jaipur', state: 'Rajasthan', source: 'Website', priority: 'normal', estimated_value: '', notes: '' })
    setShowLeadForm(false); setNotice('Industrial prospect saved.')
    await loadWorkspace(companyId)
  }

  async function updateLeadStatus(id: string, status: string) {
    if (!supabase || !companyId) return
    const { error } = await supabase.from('leads').update({ status, updated_at: new Date().toISOString() }).eq('id', id).eq('company_id', companyId)
    if (error) setNotice(error.message); else { setNotice('Lead status updated.'); await loadWorkspace(companyId) }
  }

  async function createEnquiry(event: FormEvent) {
    event.preventDefault()
    if (!supabase || !companyId || !session || !enquiryForm.subject.trim()) return
    const { error } = await supabase.from('enquiries').insert({ ...enquiryForm, company_id: companyId, lead_id: enquiryForm.lead_id || null, created_by: session.user.id })
    if (error) { setNotice(error.message); return }
    setEnquiryForm({ subject: '', details: '', enquiry_type: 'automation', lead_id: '' }); setShowEnquiryForm(false); setNotice('Customer enquiry saved.')
    await loadWorkspace(companyId)
  }

  async function updateEnquiryStatus(id: string, status: string) {
    if (!supabase || !companyId) return
    const { error } = await supabase.from('enquiries').update({ status, updated_at: new Date().toISOString() }).eq('id', id).eq('company_id', companyId)
    if (error) setNotice(error.message); else { setNotice('Enquiry updated.'); await loadWorkspace(companyId) }
  }

  async function createFollowup(event: FormEvent) {
    event.preventDefault()
    if (!supabase || !companyId || !session || !followupForm.due_at) return
    const { error } = await supabase.from('followups').insert({ ...followupForm, company_id: companyId, lead_id: followupForm.lead_id || null, due_at: new Date(followupForm.due_at).toISOString(), created_by: session.user.id })
    if (error) { setNotice(error.message); return }
    setFollowupForm({ lead_id: '', due_at: '', channel: 'call', notes: '' }); setShowFollowupForm(false); setNotice('Follow-up scheduled.')
    await loadWorkspace(companyId)
  }

  async function updateFollowupStatus(id: string, status: string) {
    if (!supabase || !companyId) return
    const { error } = await supabase.from('followups').update({ status }).eq('id', id).eq('company_id', companyId)
    if (error) setNotice(error.message); else { setNotice('Follow-up updated.'); await loadWorkspace(companyId) }
  }

  async function createAsset(event: FormEvent) {
    event.preventDefault()
    if (!supabase || !companyId || !session || !assetForm.asset_code.trim() || !assetForm.name.trim()) return
    const { error } = await supabase.from('industrial_assets').insert({
      ...assetForm, company_id: companyId, created_by: session.user.id,
      commissioned_on: assetForm.commissioned_on || null,
    })
    if (error) { setNotice(error.message); return }
    setAssetForm({ asset_code: '', name: '', category: 'machine', manufacturer: '', model: '', serial_number: '', location: '', status: 'running', commissioned_on: '', notes: '' })
    setShowAssetForm(false); setNotice('Industrial asset registered.')
    await loadWorkspace(companyId)
  }

  async function updateAssetStatus(id: string, status: string) {
    if (!supabase || !companyId) return
    const { error } = await supabase.from('industrial_assets').update({ status, updated_at: new Date().toISOString() }).eq('id', id).eq('company_id', companyId)
    if (error) setNotice(error.message); else { setNotice('Asset status updated.'); await loadWorkspace(companyId) }
  }

  async function createWorkOrder(event: FormEvent) {
    event.preventDefault()
    if (!supabase || !companyId || !session || !workOrderForm.asset_id || !workOrderForm.title.trim()) return
    const { error } = await supabase.from('maintenance_work_orders').insert({
      ...workOrderForm, company_id: companyId, created_by: session.user.id,
      scheduled_for: workOrderForm.scheduled_for ? new Date(workOrderForm.scheduled_for).toISOString() : null,
    })
    if (error) { setNotice(error.message); return }
    setWorkOrderForm({ asset_id: '', title: '', description: '', priority: 'normal', scheduled_for: '' })
    setShowWorkOrderForm(false); setNotice('Maintenance work order created.')
    await loadWorkspace(companyId)
  }

  async function updateWorkOrderStatus(id: string, status: string) {
    if (!supabase || !companyId) return
    const { error } = await supabase.from('maintenance_work_orders').update({
      status, completed_at: status === 'completed' ? new Date().toISOString() : null, updated_at: new Date().toISOString(),
    }).eq('id', id).eq('company_id', companyId)
    if (error) setNotice(error.message); else { setNotice('Work order updated.'); await loadWorkspace(companyId) }
  }

  const visibleLeads = useMemo(() => leads.filter(l => [l.company_name, l.industry, l.industrial_area, l.city, l.website].some(v => v?.toLowerCase().includes(search.toLowerCase()))), [leads, search])
  const openFollowups = followups.filter(f => f.status === 'pending').length
  const pipelineValue = leads.reduce((sum, l) => sum + Number(l.estimated_value ?? 0), 0)
  const leadName = (id: string | null) => leads.find(l => l.id === id)?.company_name ?? 'General'
  const assetName = (id: string) => assets.find(a => a.id === id)?.name ?? 'Asset'
  const openWorkOrders = workOrders.filter(w => !['completed','cancelled'].includes(w.status)).length

  if (loading) return <main className="center-screen">Loading workspace…</main>
  if (!hasSupabaseConfig) return <main className="setup-screen"><div className="setup-card"><div className="brand-mark"><Factory /></div><p className="eyebrow">FORGEFLOW / SETUP</p><h1>Connect your workspace</h1><p className="muted">Set the Supabase project URL and publishable key in environment variables. Never put a secret or service-role key in the browser.</p><pre>VITE_SUPABASE_URL=…<br/>VITE_SUPABASE_PUBLISHABLE_KEY=…</pre><p className="muted small">No demo records are loaded.</p></div></main>
  if (!session) return <main className="auth-screen"><form className="auth-card" onSubmit={signIn}><div className="brand-mark"><Factory /></div><p className="eyebrow">FORGEFLOW PLATFORM</p><h1>Welcome back</h1><p className="muted">Sign in or create your workspace account.</p><label>Email<input type="email" required value={authEmail} onChange={e => setAuthEmail(e.target.value)} /></label><label>Password<input type="password" minLength={8} required value={authPassword} onChange={e => setAuthPassword(e.target.value)} /></label><button className="primary" type="submit">Sign in</button><button className="secondary" type="button" onClick={() => void signUp()}>Create account</button>{notice && <p className="notice">{notice}</p>}</form></main>

  return <div className="app-shell"><aside className="sidebar"><div className="brand"><div className="brand-mark"><Factory /></div><div><strong>ForgeFlow</strong><span>INDUSTRIAL OS</span></div></div><nav>
    <button className={view === 'overview' ? 'nav-item active' : 'nav-item'} onClick={() => setView('overview')}><LayoutDashboard size={18}/> Overview</button>
    <button className={view === 'leads' ? 'nav-item active' : 'nav-item'} onClick={() => setView('leads')}><Users size={18}/> Industrial leads</button>
    <button className={view === 'enquiries' ? 'nav-item active' : 'nav-item'} onClick={() => setView('enquiries')}><BriefcaseBusiness size={18}/> Enquiries</button>
    <button className={view === 'followups' ? 'nav-item active' : 'nav-item'} onClick={() => setView('followups')}><CalendarClock size={18}/> Follow-ups</button>
    <button className={view === 'assets' ? 'nav-item active' : 'nav-item'} onClick={() => setView('assets')}><Cog size={18}/> Asset register</button>
    <button className={view === 'maintenance' ? 'nav-item active' : 'nav-item'} onClick={() => setView('maintenance')}><Wrench size={18}/> Maintenance</button>
  </nav><div className="side-bottom"><span className="status-dot"/> Connected account<div className="account">{session.user.email}</div><button className="logout" onClick={() => void supabase?.auth.signOut()}><LogOut size={16}/> Sign out</button></div></aside>
  <main className="main"><header className="topbar"><div><p className="eyebrow">FORGEFLOW / {view.toUpperCase()}</p><h1>{view === 'overview' ? 'Industrial workspace' : view === 'leads' ? 'Industrial leads' : view === 'enquiries' ? 'Customer enquiries' : view === 'followups' ? 'Follow-up schedule' : view === 'assets' ? 'Industrial asset register' : 'Maintenance work orders'}</h1></div><div className="top-actions"><select aria-label="Company workspace" value={companyId} onChange={e => setCompanyId(e.target.value)}><option value="">Select company</option>{companies.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select>{view === 'leads' && <button className="primary compact" disabled={!companyId} onClick={() => setShowLeadForm(true)}><Plus size={16}/> Add prospect</button>}{view === 'enquiries' && <button className="primary compact" disabled={!companyId} onClick={() => setShowEnquiryForm(true)}><Plus size={16}/> Add enquiry</button>}{view === 'followups' && <button className="primary compact" disabled={!companyId} onClick={() => setShowFollowupForm(true)}><Plus size={16}/> Schedule</button>}{view === 'assets' && <button className="primary compact" disabled={!companyId} onClick={() => setShowAssetForm(true)}><Plus size={16}/> Register asset</button>}{view === 'maintenance' && <button className="primary compact" disabled={!companyId || !assets.length} onClick={() => setShowWorkOrderForm(true)}><Plus size={16}/> New work order</button>}</div></header>
  {notice && <div className="notice-banner" role="status">{notice}<button onClick={() => setNotice('')}>Dismiss</button></div>}
  {!companies.length ? <section className="empty-panel"><Building2 size={28}/><h2>Create your first company</h2><p className="muted">Create a workspace for your lead-generation or factory client business.</p><form className="inline-form" onSubmit={createCompany}><input placeholder="Company / business name" required value={companyName} onChange={e => setCompanyName(e.target.value)}/><select value={businessType} onChange={e => setBusinessType(e.target.value)}><option>Industrial Automation</option><option>Factory / Manufacturing</option><option>Lead Generation</option><option>Engineering Services</option><option>Other</option></select><input placeholder="Industry (optional)" value={industry} onChange={e => setIndustry(e.target.value)}/><button className="primary" type="submit">Create workspace</button></form></section> : <>
  {view === 'overview' && <><section className="stats-grid"><article className="stat-card"><span>Total prospects</span><strong>{leads.length}</strong><small>All lead records</small></article><article className="stat-card"><span>Active enquiries</span><strong>{enquiries.filter(e => !['closed','cancelled'].includes(e.status)).length}</strong><small>Open customer requirements</small></article><article className="stat-card"><span>Pending follow-ups</span><strong>{openFollowups}</strong><small>Scheduled actions</small></article><article className="stat-card"><span>Pipeline value</span><strong>{pipelineValue.toLocaleString('en-IN', { maximumFractionDigits: 0 })}</strong><small>Estimated value · INR</small></article><article className="stat-card"><span>Registered assets</span><strong>{assets.length}</strong><small>Factory equipment</small></article><article className="stat-card"><span>Open maintenance</span><strong>{openWorkOrders}</strong><small>Work orders in progress</small></article></section><section className="panel"><div className="panel-head"><div><h2>Recent industrial prospects</h2><p className="muted">Companies and factories in your sales pipeline</p></div><button className="secondary" onClick={() => setView('leads')}>View all leads</button></div><LeadTable leads={leads.slice(0,6)} onStatus={updateLeadStatus}/></section><section className="panel second-panel"><div className="panel-head"><div><h2>Upcoming follow-ups</h2><p className="muted">Next scheduled customer actions</p></div><button className="secondary" onClick={() => setView('followups')}>View schedule</button></div><FollowupList rows={followups.slice(0,5)} leadName={leadName} onStatus={updateFollowupStatus}/></section><section className="panel second-panel"><div className="panel-head"><div><h2>Factory asset register</h2><p className="muted">Equipment and machine status</p></div><button className="secondary" onClick={() => setView('assets')}>View assets</button></div><AssetTable rows={assets.slice(0,5)} onStatus={updateAssetStatus}/></section><section className="panel second-panel"><div className="panel-head"><div><h2>Maintenance work orders</h2><p className="muted">Scheduled and active maintenance tasks</p></div><button className="secondary" onClick={() => setView('maintenance')}>View work orders</button></div><WorkOrderList rows={workOrders.slice(0,5)} assetName={assetName} onStatus={updateWorkOrderStatus}/></section></>}
  {view === 'leads' && <section className="panel"><div className="panel-head"><div><h2>Prospect directory</h2><p className="muted">{leads.length} records in this company workspace</p></div><div className="search-box"><Search size={16}/><input placeholder="Search company, industry, area…" value={search} onChange={e => setSearch(e.target.value)}/></div></div><LeadTable leads={visibleLeads} onStatus={updateLeadStatus}/></section>}
  {view === 'enquiries' && <section className="panel"><div className="panel-head"><div><h2>Customer requirements</h2><p className="muted">Track automation, ERP, CRM and service enquiries</p></div></div>{!enquiries.length ? <Empty label="No enquiries recorded yet."/> : <div className="table-wrap"><table><thead><tr><th>Enquiry</th><th>Type</th><th>Related lead</th><th>Status</th><th>Created</th></tr></thead><tbody>{enquiries.map(e => <tr key={e.id}><td><strong>{e.subject}</strong><small>{e.details || 'No details'}</small></td><td>{e.enquiry_type}</td><td>{leadName(e.lead_id)}</td><td><select className="status" value={e.status} onChange={x => void updateEnquiryStatus(e.id,x.target.value)}>{enquiryStatuses.map(s => <option key={s} value={s}>{s.replace('_',' ')}</option>)}</select></td><td>{new Date(e.created_at).toLocaleDateString()}</td></tr>)}</tbody></table></div>}</section>}
  {view === 'followups' && <section className="panel"><div className="panel-head"><div><h2>Follow-up schedule</h2><p className="muted">Calls, WhatsApp, email, meetings and factory visits</p></div></div><FollowupList rows={followups} leadName={leadName} onStatus={updateFollowupStatus}/></section>}
  {view === 'assets' && <section className="panel"><div className="panel-head"><div><h2>Industrial equipment</h2><p className="muted">Register and maintain your company's factory assets</p></div><div className="search-box"><Search size={16}/><input placeholder="Search asset register…" value={search} onChange={e => setSearch(e.target.value)}/></div></div><AssetTable rows={assets.filter(a => [a.name,a.asset_code,a.category,a.manufacturer,a.location].some(v => v?.toLowerCase().includes(search.toLowerCase())))} onStatus={updateAssetStatus}/></section>}
  {view === 'maintenance' && <section className="panel"><div className="panel-head"><div><h2>Maintenance work orders</h2><p className="muted">Plan, assign and track equipment maintenance</p></div></div><WorkOrderList rows={workOrders} assetName={assetName} onStatus={updateWorkOrderStatus}/></section>}
  </>}
  </main>
  {showLeadForm && <div className="modal-backdrop"><form className="modal wide-modal" onSubmit={createLead}><div className="panel-head"><h2>New industrial prospect</h2><button type="button" className="icon-button" onClick={() => setShowLeadForm(false)}>×</button></div><div className="form-row"><label>Factory / company name *<input required value={leadForm.company_name} onChange={e => setLeadForm({...leadForm,company_name:e.target.value})}/></label><label>Industry<input value={leadForm.industry} onChange={e => setLeadForm({...leadForm,industry:e.target.value})}/></label></div><div className="form-row"><label>Industrial area<input value={leadForm.industrial_area} onChange={e => setLeadForm({...leadForm,industrial_area:e.target.value})}/></label><label>Website<input type="url" placeholder="https://" value={leadForm.website} onChange={e => setLeadForm({...leadForm,website:e.target.value})}/></label></div><label>Address<input value={leadForm.address} onChange={e => setLeadForm({...leadForm,address:e.target.value})}/></label><div className="form-row"><label>City<input value={leadForm.city} onChange={e => setLeadForm({...leadForm,city:e.target.value})}/></label><label>State<input value={leadForm.state} onChange={e => setLeadForm({...leadForm,state:e.target.value})}/></label></div><div className="form-row"><label>Lead source<select value={leadForm.source} onChange={e => setLeadForm({...leadForm,source:e.target.value})}><option>Website</option><option>Referral</option><option>Phone</option><option>LinkedIn</option><option>Trade show</option><option>Other</option></select></label><label>Priority<select value={leadForm.priority} onChange={e => setLeadForm({...leadForm,priority:e.target.value})}><option>low</option><option>normal</option><option>high</option><option>urgent</option></select></label></div><label>Estimated project value (INR)<input type="number" min="0" step="1" value={leadForm.estimated_value} onChange={e => setLeadForm({...leadForm,estimated_value:e.target.value})}/></label><label>Notes<textarea rows={3} value={leadForm.notes} onChange={e => setLeadForm({...leadForm,notes:e.target.value})}/></label><div className="modal-actions"><button className="secondary" type="button" onClick={() => setShowLeadForm(false)}>Cancel</button><button className="primary" type="submit">Save prospect</button></div></form></div>}
  {showEnquiryForm && <div className="modal-backdrop"><form className="modal" onSubmit={createEnquiry}><div className="panel-head"><h2>New customer enquiry</h2><button type="button" className="icon-button" onClick={() => setShowEnquiryForm(false)}>×</button></div><label>Subject *<input required value={enquiryForm.subject} onChange={e => setEnquiryForm({...enquiryForm,subject:e.target.value})}/></label><label>Enquiry type<select value={enquiryForm.enquiry_type} onChange={e => setEnquiryForm({...enquiryForm,enquiry_type:e.target.value})}><option value="automation">Automation</option><option value="erp">ERP</option><option value="crm">CRM</option><option value="consulting">Consulting</option><option value="support">Support</option><option value="other">Other</option></select></label><label>Related lead<select value={enquiryForm.lead_id} onChange={e => setEnquiryForm({...enquiryForm,lead_id:e.target.value})}><option value="">No linked lead</option>{leads.map(l => <option key={l.id} value={l.id}>{l.company_name}</option>)}</select></label><label>Details<textarea rows={4} value={enquiryForm.details} onChange={e => setEnquiryForm({...enquiryForm,details:e.target.value})}/></label><div className="modal-actions"><button className="secondary" type="button" onClick={() => setShowEnquiryForm(false)}>Cancel</button><button className="primary" type="submit">Save enquiry</button></div></form></div>}
  {showFollowupForm && <div className="modal-backdrop"><form className="modal" onSubmit={createFollowup}><div className="panel-head"><h2>Schedule follow-up</h2><button type="button" className="icon-button" onClick={() => setShowFollowupForm(false)}>×</button></div><label>Related lead<select value={followupForm.lead_id} onChange={e => setFollowupForm({...followupForm,lead_id:e.target.value})}><option value="">General follow-up</option>{leads.map(l => <option key={l.id} value={l.id}>{l.company_name}</option>)}</select></label><label>Date and time *<input type="datetime-local" required value={followupForm.due_at} onChange={e => setFollowupForm({...followupForm,due_at:e.target.value})}/></label><label>Channel<select value={followupForm.channel} onChange={e => setFollowupForm({...followupForm,channel:e.target.value})}><option value="call">Call</option><option value="whatsapp">WhatsApp</option><option value="email">Email</option><option value="meeting">Meeting</option><option value="visit">Factory visit</option><option value="other">Other</option></select></label><label>Notes<textarea rows={3} value={followupForm.notes} onChange={e => setFollowupForm({...followupForm,notes:e.target.value})}/></label><div className="modal-actions"><button className="secondary" type="button" onClick={() => setShowFollowupForm(false)}>Cancel</button><button className="primary" type="submit">Schedule</button></div></form></div>}
  {showAssetForm && <div className="modal-backdrop"><form className="modal wide-modal" onSubmit={createAsset}><div className="panel-head"><h2>Register factory asset</h2><button type="button" className="icon-button" onClick={() => setShowAssetForm(false)}>×</button></div><div className="form-row"><label>Asset code *<input required value={assetForm.asset_code} onChange={e => setAssetForm({...assetForm,asset_code:e.target.value})}/></label><label>Asset name *<input required value={assetForm.name} onChange={e => setAssetForm({...assetForm,name:e.target.value})}/></label></div><div className="form-row"><label>Category<input value={assetForm.category} onChange={e => setAssetForm({...assetForm,category:e.target.value})}/></label><label>Manufacturer<input value={assetForm.manufacturer} onChange={e => setAssetForm({...assetForm,manufacturer:e.target.value})}/></label></div><div className="form-row"><label>Model<input value={assetForm.model} onChange={e => setAssetForm({...assetForm,model:e.target.value})}/></label><label>Serial number<input value={assetForm.serial_number} onChange={e => setAssetForm({...assetForm,serial_number:e.target.value})}/></label></div><div className="form-row"><label>Location<input value={assetForm.location} onChange={e => setAssetForm({...assetForm,location:e.target.value})}/></label><label>Commissioned on<input type="date" value={assetForm.commissioned_on} onChange={e => setAssetForm({...assetForm,commissioned_on:e.target.value})}/></label></div><label>Current status<select value={assetForm.status} onChange={e => setAssetForm({...assetForm,status:e.target.value})}><option value="running">Running</option><option value="stopped">Stopped</option><option value="maintenance">Maintenance</option><option value="offline">Offline</option></select></label><label>Notes<textarea rows={3} value={assetForm.notes} onChange={e => setAssetForm({...assetForm,notes:e.target.value})}/></label><div className="modal-actions"><button className="secondary" type="button" onClick={() => setShowAssetForm(false)}>Cancel</button><button className="primary" type="submit">Save asset</button></div></form></div>}
  {showWorkOrderForm && <div className="modal-backdrop"><form className="modal" onSubmit={createWorkOrder}><div className="panel-head"><h2>New maintenance work order</h2><button type="button" className="icon-button" onClick={() => setShowWorkOrderForm(false)}>×</button></div><label>Factory asset *<select required value={workOrderForm.asset_id} onChange={e => setWorkOrderForm({...workOrderForm,asset_id:e.target.value})}><option value="">Select asset</option>{assets.map(a => <option key={a.id} value={a.id}>{a.asset_code} — {a.name}</option>)}</select></label><label>Work order title *<input required value={workOrderForm.title} onChange={e => setWorkOrderForm({...workOrderForm,title:e.target.value})}/></label><label>Priority<select value={workOrderForm.priority} onChange={e => setWorkOrderForm({...workOrderForm,priority:e.target.value})}><option value="low">Low</option><option value="normal">Normal</option><option value="high">High</option><option value="urgent">Urgent</option></select></label><label>Scheduled for<input type="datetime-local" value={workOrderForm.scheduled_for} onChange={e => setWorkOrderForm({...workOrderForm,scheduled_for:e.target.value})}/></label><label>Description<textarea rows={3} value={workOrderForm.description} onChange={e => setWorkOrderForm({...workOrderForm,description:e.target.value})}/></label><div className="modal-actions"><button className="secondary" type="button" onClick={() => setShowWorkOrderForm(false)}>Cancel</button><button className="primary" type="submit">Create work order</button></div></form></div>}
  </div>
}

function LeadTable({ leads, onStatus }: { leads: Lead[]; onStatus: (id:string,status:string)=>void }) {
  if (!leads.length) return <Empty label="No prospects found. Add your first industrial lead."/>
  return <div className="table-wrap"><table><thead><tr><th>Factory / company</th><th>Industry / location</th><th>Priority</th><th>Value (INR)</th><th>Pipeline stage</th><th>Added</th></tr></thead><tbody>{leads.map(l => <tr key={l.id}><td><strong>{l.company_name}</strong><small>{l.website || l.address || 'No website / address'}</small></td><td>{l.industry || '—'}<small>{[l.industrial_area,l.city,l.state].filter(Boolean).join(', ')}</small></td><td><span className={'priority priority-'+l.priority}>{l.priority}</span></td><td>{l.estimated_value == null ? '—' : Number(l.estimated_value).toLocaleString('en-IN')}</td><td><select className="status" value={l.status} onChange={e => onStatus(l.id,e.target.value)}>{leadStatuses.map(s => <option key={s} value={s}>{s.replace('_',' ')}</option>)}</select></td><td>{new Date(l.created_at).toLocaleDateString()}</td></tr>)}</tbody></table></div>
}

function FollowupList({ rows, leadName, onStatus }: { rows: Followup[]; leadName: (id:string|null)=>string; onStatus:(id:string,status:string)=>void }) {
  if (!rows.length) return <Empty label="No follow-ups scheduled."/>
  return <div className="table-wrap"><table><thead><tr><th>Due</th><th>Lead</th><th>Channel</th><th>Notes</th><th>Status</th></tr></thead><tbody>{rows.map(f => <tr key={f.id}><td>{new Date(f.due_at).toLocaleString()}</td><td>{leadName(f.lead_id)}</td><td>{f.channel}</td><td>{f.notes || f.outcome || '—'}</td><td><select className="status" value={f.status} onChange={e => onStatus(f.id,e.target.value)}><option value="pending">pending</option><option value="done">done</option><option value="missed">missed</option><option value="cancelled">cancelled</option></select></td></tr>)}</tbody></table></div>
}


function AssetTable({ rows, onStatus }: { rows: Asset[]; onStatus: (id:string,status:string)=>void }) {
  if (!rows.length) return <Empty label="No factory assets registered yet."/>
  return <div className="table-wrap"><table><thead><tr><th>Asset</th><th>Category / maker</th><th>Location</th><th>Serial / model</th><th>Status</th></tr></thead><tbody>{rows.map(a => <tr key={a.id}><td><strong>{a.name}</strong><small>{a.asset_code}</small></td><td>{a.category}<small>{a.manufacturer || 'Manufacturer not set'}</small></td><td>{a.location || '—'}</td><td>{a.serial_number || '—'}<small>{a.model || ''}</small></td><td><select className="status" value={a.status} onChange={e => onStatus(a.id,e.target.value)}><option value="running">running</option><option value="stopped">stopped</option><option value="maintenance">maintenance</option><option value="offline">offline</option></select></td></tr>)}</tbody></table></div>
}

function WorkOrderList({ rows, assetName, onStatus }: { rows: WorkOrder[]; assetName:(id:string)=>string; onStatus:(id:string,status:string)=>void }) {
  if (!rows.length) return <Empty label="No maintenance work orders created yet."/>
  return <div className="table-wrap"><table><thead><tr><th>Work order</th><th>Asset</th><th>Priority</th><th>Scheduled</th><th>Status</th></tr></thead><tbody>{rows.map(w => <tr key={w.id}><td><strong>{w.title}</strong><small>{w.description || 'No description'}</small></td><td>{assetName(w.asset_id)}</td><td><span className={'priority priority-'+w.priority}>{w.priority}</span></td><td>{w.scheduled_for ? new Date(w.scheduled_for).toLocaleString() : 'Unscheduled'}</td><td><select className="status" value={w.status} onChange={e => onStatus(w.id,e.target.value)}><option value="planned">planned</option><option value="in_progress">in progress</option><option value="blocked">blocked</option><option value="completed">completed</option><option value="cancelled">cancelled</option></select></td></tr>)}</tbody></table></div>
}

function Empty({ label }: { label:string }) { return <div className="empty-state"><ClipboardList size={25}/><p>{label}</p></div> }
