import { useState } from "react";
import styles from "./ContactsView.module.css";

const SENT_COLOR = { "Very Positive":"#34d399","Positive":"#4f8eff","Neutral":"#fbbf24","Tense":"#f87171" };
const SENTIMENTS = ["Very Positive", "Positive", "Neutral", "Tense"];

function ContactForm({ initial, onSave, onClose, title }) {
  const [form, setForm] = useState(initial || {
    name:"", title_:"", company:"", email:"", phone:"", sentiment:"Neutral", notes:""
  });
  function set(k, v) { setForm(f => ({...f, [k]:v})); }
  function submit(e) {
    e.preventDefault();
    onSave({ name:form.name, title:form.title_, company:form.company, email:form.email, phone:form.phone, sentiment:form.sentiment, notes:form.notes, lastContact:new Date().toISOString().split("T")[0] });
  }
  return (
    <div className={styles.formOverlay}>
      <div className={styles.formBox}>
        <div className={styles.formHeader}><h3>{title}</h3><button className={styles.closeBtn} onClick={onClose}>×</button></div>
        <form onSubmit={submit} className={styles.form}>
          {[["Name","text","name",true],["Job Title","text","title_",false],["Company","text","company",false],["Email","email","email",false],["Phone","tel","phone",false]].map(([label,type,key,req])=>(
            <div key={key} className={styles.ff}>
              <label>{label}</label>
              <input type={type} required={req} value={form[key]||""} onChange={e=>set(key,e.target.value)} placeholder={label}/>
            </div>
          ))}
          <div className={styles.ff}>
            <label>Sentiment</label>
            <select value={form.sentiment} onChange={e=>set("sentiment",e.target.value)}>
              {SENTIMENTS.map(s=><option key={s} value={s}>{s}</option>)}
            </select>
          </div>
          <div className={styles.ff}>
            <label>Notes</label>
            <textarea rows={3} value={form.notes||""} onChange={e=>set("notes",e.target.value)} placeholder="Notes…"/>
          </div>
          <div className={styles.formFooter}>
            <button type="button" className={styles.cancelBtn} onClick={onClose}>Cancel</button>
            <button type="submit" className={styles.saveBtn}>Save</button>
          </div>
        </form>
      </div>
    </div>
  );
}

function AccountForm({ initial, onSave, onClose, title }) {
  const [form, setForm] = useState(initial || {
    name:"", industry:"", size:"SMB", employees:"", arr:"", healthScore:"50", website:"", location:""
  });
  function set(k, v) { setForm(f => ({...f, [k]:v})); }
  function submit(e) {
    e.preventDefault();
    onSave({ name:form.name, industry:form.industry, size:form.size, employees:parseInt(form.employees)||0, arr:parseInt(form.arr)||0, healthScore:parseInt(form.healthScore)||50, website:form.website, location:form.location, since:new Date().toISOString().slice(0,7) });
  }
  return (
    <div className={styles.formOverlay}>
      <div className={styles.formBox}>
        <div className={styles.formHeader}><h3>{title}</h3><button className={styles.closeBtn} onClick={onClose}>×</button></div>
        <form onSubmit={submit} className={styles.form}>
          {[["Company Name","text","name",true],["Industry","text","industry",false],["Website","text","website",false],["Location","text","location",false]].map(([label,type,key,req])=>(
            <div key={key} className={styles.ff}>
              <label>{label}</label>
              <input type={type} required={req} value={form[key]||""} onChange={e=>set(key,e.target.value)} placeholder={label}/>
            </div>
          ))}
          <div className={styles.formGrid2}>
            <div className={styles.ff}>
              <label>Size</label>
              <select value={form.size} onChange={e=>set("size",e.target.value)}>
                {["SMB","Mid-market","Enterprise"].map(s=><option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div className={styles.ff}>
              <label>Health Score (0–100)</label>
              <input type="number" min="0" max="100" value={form.healthScore} onChange={e=>set("healthScore",e.target.value)}/>
            </div>
            <div className={styles.ff}>
              <label>Employees</label>
              <input type="number" min="0" value={form.employees} onChange={e=>set("employees",e.target.value)} placeholder="e.g. 500"/>
            </div>
            <div className={styles.ff}>
              <label>ARR ($)</label>
              <input type="number" min="0" value={form.arr} onChange={e=>set("arr",e.target.value)} placeholder="e.g. 120000"/>
            </div>
          </div>
          <div className={styles.formFooter}>
            <button type="button" className={styles.cancelBtn} onClick={onClose}>Cancel</button>
            <button type="submit" className={styles.saveBtn}>Save</button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function ContactsView({
  contacts = [], accounts = [],
  onAddContact, onUpdateContact, onDeleteContact,
  onAddAccount, onUpdateAccount, onDeleteAccount,
}) {
  const [view, setView]         = useState("contacts");
  const [selected, setSelected] = useState(null);
  const [search, setSearch]     = useState("");
  const [showForm, setShowForm] = useState(false);   // "add" | "edit" | false
  const [saving, setSaving]     = useState(false);
  const [error, setError]       = useState(null);

  const list = view === "contacts" ? contacts : accounts;
  const filtered = list.filter(c =>
    (c.name||"").toLowerCase().includes(search.toLowerCase()) ||
    (c.company||"").toLowerCase().includes(search.toLowerCase()) ||
    (c.industry||"").toLowerCase().includes(search.toLowerCase())
  );

  async function handleAddContact(data) {
    setSaving(true); setError(null);
    try { const r = await onAddContact(data); setSelected(r); setShowForm(false); }
    catch(e) { setError(e.message); }
    finally { setSaving(false); }
  }

  async function handleUpdateContact(data) {
    setSaving(true); setError(null);
    try { const r = await onUpdateContact(selected.id, data); setSelected(r||{...selected,...data}); setShowForm(false); }
    catch(e) { setError(e.message); }
    finally { setSaving(false); }
  }

  async function handleDeleteContact(id) {
    if (!confirm("Delete this contact?")) return;
    setSaving(true); setError(null);
    try { await onDeleteContact(id); setSelected(null); }
    catch(e) { setError(e.message); }
    finally { setSaving(false); }
  }

  async function handleAddAccount(data) {
    setSaving(true); setError(null);
    try { const r = await onAddAccount(data); setSelected(r); setShowForm(false); }
    catch(e) { setError(e.message); }
    finally { setSaving(false); }
  }

  async function handleUpdateAccount(data) {
    setSaving(true); setError(null);
    try { const r = await onUpdateAccount(selected.id, data); setSelected(r||{...selected,...data}); setShowForm(false); }
    catch(e) { setError(e.message); }
    finally { setSaving(false); }
  }

  async function handleDeleteAccount(id) {
    if (!confirm("Delete this account?")) return;
    setSaving(true); setError(null);
    try { await onDeleteAccount(id); setSelected(null); }
    catch(e) { setError(e.message); }
    finally { setSaving(false); }
  }

  return (
    <div className={styles.view}>
      <div className={styles.header}>
        <h1 className={styles.title}>Contacts &amp; Accounts</h1>
        <div className={styles.headerRight}>
          <div className={styles.tabs}>
            <button className={`${styles.tab} ${view==="contacts"?styles.active:""}`} onClick={()=>{setView("contacts");setSelected(null);}}>Contacts</button>
            <button className={`${styles.tab} ${view==="accounts"?styles.active:""}`} onClick={()=>{setView("accounts");setSelected(null);}}>Accounts</button>
          </div>
          <input className={styles.search} placeholder="Search…" value={search} onChange={e=>setSearch(e.target.value)} />
          <button className={styles.addBtn} onClick={()=>setShowForm("add")}>
            + {view === "contacts" ? "Contact" : "Account"}
          </button>
        </div>
      </div>

      {error && <div className={styles.errorBanner}>{error}</div>}

      <div className={styles.body}>
        <div className={styles.list}>
          {view === "contacts" ? filtered.map(c => (
            <button key={c.id} className={`${styles.contactRow} ${selected?.id===c.id?styles.rowActive:""}`} onClick={()=>setSelected(c)}>
              <div className={styles.avatar}>{c.name.split(" ").map(w=>w[0]).join("").slice(0,2)}</div>
              <div className={styles.contactInfo}>
                <p className={styles.contactName}>{c.name}</p>
                <p className={styles.contactSub}>{c.title} · {c.company}</p>
              </div>
              <span className={styles.sentDot} style={{background: SENT_COLOR[c.sentiment]||"#7e8fa8"}}/>
            </button>
          )) : filtered.map(acc => (
            <button key={acc.id} className={`${styles.contactRow} ${selected?.id===acc.id?styles.rowActive:""}`} onClick={()=>setSelected(acc)}>
              <div className={styles.avatar} style={{background:"rgba(79,142,255,0.15)",color:"var(--accent)"}}>{acc.name[0]}</div>
              <div className={styles.contactInfo}>
                <p className={styles.contactName}>{acc.name}</p>
                <p className={styles.contactSub}>{acc.industry} · {acc.size}</p>
              </div>
              <div className={styles.healthScore} style={{color: acc.healthScore>70?"#34d399":acc.healthScore>45?"#fbbf24":"#f87171"}}>{acc.healthScore}</div>
            </button>
          ))}
          {filtered.length === 0 && (
            <div className={styles.emptyList}>Nothing found. Click + to add.</div>
          )}
        </div>

        {selected && view === "contacts" && (
          <div className={styles.detail}>
            <div className={styles.detailHeader}>
              <div className={styles.bigAvatar}>{selected.name.split(" ").map(w=>w[0]).join("").slice(0,2)}</div>
              <div>
                <h2 className={styles.detailName}>{selected.name}</h2>
                <p className={styles.detailTitle}>{selected.title}</p>
                <p className={styles.detailCo}>{selected.company}</p>
              </div>
            </div>
            <div className={styles.sentRow}>
              <span className={styles.sentLabel}>Sentiment</span>
              <span className={styles.sentBadge} style={{color:SENT_COLOR[selected.sentiment],background:SENT_COLOR[selected.sentiment]+"18",borderColor:SENT_COLOR[selected.sentiment]+"44"}}>{selected.sentiment}</span>
            </div>
            <div className={styles.fields}>
              {[["Email",selected.email],["Phone",selected.phone],["Last Contact",selected.lastContact]].map(([l,v])=>(
                <div key={l} className={styles.field}><span className={styles.fieldLabel}>{l}</span><span className={styles.fieldVal}>{v||"—"}</span></div>
              ))}
            </div>
            <div className={styles.notesSection}>
              <p className={styles.notesLabel}>Notes</p>
              <p className={styles.notesText}>{selected.notes||"No notes."}</p>
            </div>
            <div className={styles.detailActions}>
              <button className={styles.editBtn} onClick={()=>setShowForm("edit")}>Edit</button>
              <button className={styles.deleteBtn} onClick={()=>handleDeleteContact(selected.id)} disabled={saving}>Delete</button>
            </div>
          </div>
        )}

        {selected && view === "accounts" && (
          <div className={styles.detail}>
            <div className={styles.detailHeader}>
              <div className={styles.bigAvatar} style={{background:"rgba(79,142,255,0.15)",color:"var(--accent)",fontSize:24}}>{selected.name[0]}</div>
              <div>
                <h2 className={styles.detailName}>{selected.name}</h2>
                <p className={styles.detailTitle}>{selected.industry} · {selected.size}</p>
                <p className={styles.detailCo}>{selected.location}</p>
              </div>
            </div>
            <div className={styles.accountStats}>
              {[
                {label:"Employees",val:selected.employees?.toLocaleString()},
                {label:"ARR",val:selected.arr>0?`$${(selected.arr/1000).toFixed(0)}K`:"—"},
                {label:"Since",val:selected.since},
                {label:"Health",val:`${selected.healthScore}/100`},
              ].map(s=>(
                <div key={s.label} className={styles.accStat}>
                  <span className={styles.accStatVal}>{s.val}</span>
                  <span className={styles.accStatLabel}>{s.label}</span>
                </div>
              ))}
            </div>
            <div className={styles.fields}>
              {[["Website",selected.website],["Contacts",selected.contacts?.join(", ")]].map(([l,v])=>(
                <div key={l} className={styles.field}><span className={styles.fieldLabel}>{l}</span><span className={styles.fieldVal}>{v||"—"}</span></div>
              ))}
            </div>
            <div className={styles.healthSection}>
              <div className={styles.healthTop}><span>Account Health Score</span><span style={{color:selected.healthScore>70?"#34d399":selected.healthScore>45?"#fbbf24":"#f87171",fontWeight:700}}>{selected.healthScore}/100</span></div>
              <div className={styles.healthTrack}><div className={styles.healthFill} style={{width:`${selected.healthScore}%`,background:selected.healthScore>70?"#34d399":selected.healthScore>45?"#fbbf24":"#f87171"}}/></div>
            </div>
            <div className={styles.detailActions}>
              <button className={styles.editBtn} onClick={()=>setShowForm("edit")}>Edit</button>
              <button className={styles.deleteBtn} onClick={()=>handleDeleteAccount(selected.id)} disabled={saving}>Delete</button>
            </div>
          </div>
        )}
      </div>

      {showForm === "add" && view === "contacts" && (
        <ContactForm title="New Contact" onSave={handleAddContact} onClose={()=>setShowForm(false)} />
      )}
      {showForm === "edit" && view === "contacts" && selected && (
        <ContactForm title="Edit Contact" initial={{name:selected.name,title_:selected.title,company:selected.company,email:selected.email,phone:selected.phone,sentiment:selected.sentiment,notes:selected.notes}} onSave={handleUpdateContact} onClose={()=>setShowForm(false)} />
      )}
      {showForm === "add" && view === "accounts" && (
        <AccountForm title="New Account" onSave={handleAddAccount} onClose={()=>setShowForm(false)} />
      )}
      {showForm === "edit" && view === "accounts" && selected && (
        <AccountForm title="Edit Account" initial={{name:selected.name,industry:selected.industry,size:selected.size,employees:selected.employees,arr:selected.arr,healthScore:selected.healthScore,website:selected.website,location:selected.location}} onSave={handleUpdateAccount} onClose={()=>setShowForm(false)} />
      )}
    </div>
  );
}
