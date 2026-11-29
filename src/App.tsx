import { useEffect, useMemo, useState, type FormEvent } from 'react'
import type { Session } from '@supabase/supabase-js'
import { Activity, Building2, Factory, LayoutDashboard, LogOut, Plus, Search, Users } from 'lucide-react'
import { hasSupabaseConfig, supabase } from './lib/supabase'

type Company = { id: string; name: string; industry: string | null }
type Lead = { id: string; name: string; company_name: string | null; email: string | null; phone: string | null; status: string; source: string | null; created_at: string }

const statuses = ['new', 'contacted', 'qualified', 'won', 'lost']

export default function App() {
  const [session, setSession] = useState<Session | null>(null)
  const [loading, setLoading] = useState(true)
  const [companies, setCompanies] = useState<Company[]>([])
  const [companyId, setCompanyId] = useState('')
  const [leads, setLeads] = useState<Lead[]>([])
  const [search, setSearch] = useState('')
  const [notice, setNotice] = useState('')
  const [authEmail, setAuthEmail] = useState('')
  const [authPassword, setAuthPassword] = useState('')
  const [companyName, setCompanyName] = useState('')
  const [industry, setIndustry] = useState('')
  const [leadName, setLeadName] = useState('')
  const [leadEmail, setLeadEmail] = useState('')
  const [leadPhone, setLeadPhone] = useState('')
  const [leadOrg, setLeadOrg] = useState('')
  const [leadSource, setLeadSource] = useState('Website')
  const [showLeadForm, setShowLeadForm] = useState(false)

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
    if (companyId) void loadLeads(companyId)
    else setLeads([])
  }, [companyId])

  async function loadCompanies() {
    if (!supabase) return
    const { data, error } = await supabase.from('companies').select('id,name,industry').order('created_at')
    if (error) { setNotice(error.message); return }
    setCompanies(data ?? [])
    setCompanyId(current => current && data?.some(c => c.id === current) ? current : data?.[0]?.id ?? '')
  }

  async function loadLeads(id: string) {
    if (!supabase) return
    const { data, error } = await supabase.from('leads').select('id,name,company_name,email,phone,status,source,created_at').eq('company_id', id).order('created_at', { ascending: false })
    if (error) { setNotice(error.message); return }
    setLeads(data ?? [])
  }

  async function signIn(event: FormEvent) {
    event.preventDefault()
    if (!supabase) return
    const { error } = await supabase.auth.signInWithPassword({ email: authEmail, password: authPassword })
    setNotice(error ? error.message : 'Signed in successfully.')
  }

  async function signUp(event: FormEvent) {
    event.preventDefault()
    if (!supabase) return
    const { error } = await supabase.auth.signUp({ email: authEmail, password: authPassword })
    setNotice(error ? error.message : 'Account created. Check your email if confirmation is enabled.')
  }

  async function createCompany(event: FormEvent) {
    event.preventDefault()
    if (!supabase || !companyName.trim()) return
    const { data, error } = await supabase.from('companies').insert({ name: companyName.trim(), industry: industry.trim() || null, owner_id: session?.user.id }).select('id').single()
    if (error) { setNotice(error.message); return }
    const membership = await supabase.from('company_members').insert({ company_id: data.id, user_id: session!.user.id, role: 'owner' })
    if (membership.error) { setNotice(membership.error.message); return }
    setCompanyName(''); setIndustry(''); setNotice('Company workspace created.')
    await loadCompanies()
    setCompanyId(data.id)
  }

  async function createLead(event: FormEvent) {
    event.preventDefault()
    if (!supabase || !companyId || !leadName.trim()) return
    const { error } = await supabase.from('leads').insert({ company_id: companyId, name: leadName.trim(), email: leadEmail.trim() || null, phone: leadPhone.trim() || null, company_name: leadOrg.trim() || null, source: leadSource, created_by: session?.user.id })
    if (error) { setNotice(error.message); return }
    setLeadName(''); setLeadEmail(''); setLeadPhone(''); setLeadOrg(''); setShowLeadForm(false); setNotice('Lead saved.')
    await loadLeads(companyId)
  }

  async function updateStatus(id: string, status: string) {
    if (!supabase || !companyId) return
    const { error } = await supabase.from('leads').update({ status }).eq('id', id).eq('company_id', companyId)
    if (error) setNotice(error.message)
    else { setNotice('Lead status updated.'); await loadLeads(companyId) }
  }

  const visibleLeads = useMemo(() => leads.filter(l => [l.name, l.company_name, l.email, l.phone].some(v => v?.toLowerCase().includes(search.toLowerCase()))), [leads, search])
  const counts = useMemo(() => statuses.reduce<Record<string, number>>((a, s) => ({ ...a, [s]: leads.filter(l => l.status === s).length }), {}), [leads])

  if (loading) return <main className="center-screen">Loading workspace…</main>
  if (!hasSupabaseConfig) return <main className="setup-screen"><div className="setup-card"><div className="brand-mark"><Factory /></div><p className="eyebrow">FORGEFLOW / SETUP</p><h1>Connect your workspace</h1><p className="muted">Add your Supabase project URL and publishable key to the local environment before signing in. No secret or service-role key belongs in the browser.</p><pre>VITE_SUPABASE_URL=…<br/>VITE_SUPABASE_PUBLISHABLE_KEY=…</pre><p className="muted small">See README.md for setup instructions. No demo records are loaded.</p></div></main>
  if (!session) return <main className="auth-screen"><form className="auth-card" onSubmit={signIn}><div className="brand-mark"><Factory /></div><p className="eyebrow">FORGEFLOW PLATFORM</p><h1>Welcome back</h1><p className="muted">Sign in or create your workspace account.</p><label>Email<input type="email" required value={authEmail} onChange={e => setAuthEmail(e.target.value)} /></label><label>Password<input type="password" minLength={8} required value={authPassword} onChange={e => setAuthPassword(e.target.value)} /></label><button className="primary" type="submit">Sign in</button><button className="secondary" type="button" onClick={e => { e.preventDefault(); void signUp(new Event('submit') as unknown as FormEvent) }}>Create account</button>{notice && <p className="notice">{notice}</p>}</form></main>

  return <div className="app-shell"><aside className="sidebar"><div className="brand"><div className="brand-mark"><Factory /></div><div><strong>ForgeFlow</strong><span>INDUSTRIAL OS</span></div></div><nav><a className="active"><LayoutDashboard size={18}/> Overview</a><a><Users size={18}/> CRM & Leads</a><a><Activity size={18}/> Operations <em>Later</em></a><a><Factory size={18}/> Factory systems <em>Later</em></a></nav><div className="side-bottom"><span className="status-dot"/> Connected account<div className="account">{session.user.email}</div><button className="logout" onClick={() => void supabase?.auth.signOut()}><LogOut size={16}/> Sign out</button></div></aside><main className="main"><header className="topbar"><div><p className="eyebrow">WORKSPACE / CRM</p><h1>Lead management</h1></div><div className="top-actions"><select aria-label="Company workspace" value={companyId} onChange={e => setCompanyId(e.target.value)}><option value="">Select company</option>{companies.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select><button className="primary compact" disabled={!companyId} onClick={() => setShowLeadForm(true)}><Plus size={16}/> Add lead</button></div></header>
  {notice && <div className="notice-banner" role="status">{notice}<button onClick={() => setNotice('')}>Dismiss</button></div>}
  <section className="stats-grid"><article className="stat-card"><span>Total leads</span><strong>{leads.length}</strong><small>Current workspace</small></article>{statuses.slice(0,3).map(s => <article className="stat-card" key={s}><span>{s[0].toUpperCase()+s.slice(1)}</span><strong>{counts[s]}</strong><small>Lead pipeline</small></article>)}</section>
  {!companies.length ? <section className="empty-panel"><Building2 size={28}/><h2>Create your first company</h2><p className="muted">Each company gets its own isolated CRM workspace.</p><form className="inline-form" onSubmit={createCompany}><input placeholder="Company name" required value={companyName} onChange={e => setCompanyName(e.target.value)}/><input placeholder="Industry (optional)" value={industry} onChange={e => setIndustry(e.target.value)}/><button className="primary" type="submit">Create workspace</button></form></section> : <section className="panel"><div className="panel-head"><div><h2>Leads</h2><p className="muted">Manage prospects and customer enquiries</p></div><div className="search-box"><Search size={16}/><input placeholder="Search leads…" value={search} onChange={e => setSearch(e.target.value)}/></div></div>{!visibleLeads.length ? <div className="empty-state"><Users size={25}/><p>{leads.length ? 'No leads match your search.' : 'No leads in this workspace yet.'}</p><button className="secondary" onClick={() => setShowLeadForm(true)}>Add your first lead</button></div> : <div className="table-wrap"><table><thead><tr><th>Contact</th><th>Company</th><th>Source</th><th>Status</th><th>Added</th></tr></thead><tbody>{visibleLeads.map(l => <tr key={l.id}><td><strong>{l.name}</strong><small>{l.email || l.phone || 'No contact details'}</small></td><td>{l.company_name || '—'}</td><td>{l.source || '—'}</td><td><select className={'status status-'+l.status} value={l.status} onChange={e => void updateStatus(l.id, e.target.value)}>{statuses.map(s => <option key={s} value={s}>{s}</option>)}</select></td><td>{new Date(l.created_at).toLocaleDateString()}</td></tr>)}</tbody></table></div>}</section>}
  {showLeadForm && <div className="modal-backdrop"><form className="modal" onSubmit={createLead}><div className="panel-head"><h2>New lead</h2><button type="button" className="icon-button" onClick={() => setShowLeadForm(false)}>×</button></div><label>Contact name *<input required value={leadName} onChange={e => setLeadName(e.target.value)}/></label><label>Company<input value={leadOrg} onChange={e => setLeadOrg(e.target.value)}/></label><div className="form-row"><label>Email<input type="email" value={leadEmail} onChange={e => setLeadEmail(e.target.value)}/></label><label>Phone<input value={leadPhone} onChange={e => setLeadPhone(e.target.value)}/></label></div><label>Lead source<select value={leadSource} onChange={e => setLeadSource(e.target.value)}><option>Website</option><option>Referral</option><option>Phone</option><option>Trade show</option><option>Other</option></select></label><div className="modal-actions"><button className="secondary" type="button" onClick={() => setShowLeadForm(false)}>Cancel</button><button className="primary" type="submit">Save lead</button></div></form></div>}
  </main></div>
}