import { useState } from "react";
import styles from "./DealsView.module.css";

const STAGE_COLOR = {
  "Qualification": "#4f8eff", "Demo": "#a78bfa", "Proposal": "#38bdf8",
  "Negotiation": "#fbbf24", "Closed Won": "#34d399", "Closed Lost": "#f87171"
};
const STAGES = ["Qualification", "Demo", "Proposal", "Negotiation", "Closed Won", "Closed Lost"];

function fmt(n) {
  if (n >= 1000000) return `$${(n/1000000).toFixed(1)}M`;
  if (n >= 1000)    return `$${(n/1000).toFixed(0)}K`;
  return `$${n}`;
}

function DealFormModal({ initial, reps = [], onClose, onSave, title }) {
  const [form, setForm] = useState(initial || {
    company:"", contact:"", value:"", stage:"Qualification", closeDate:"",
    owner: reps[0]?.name || "Unassigned", probability:50, notes:"", tags:""
  });
  function set(k,v) { setForm(f=>({...f,[k]:v})); }
  function submit(e) {
    e.preventDefault();
    onSave({
      company:  form.company,
      contact:  form.contact,
      value:    parseInt(form.value,10)||0,
      stage:    form.stage,
      closeDate:form.closeDate,
      owner:    form.owner,
      probability: parseInt(form.probability,10)||50,
      notes:    form.notes,
      tags:     form.tags ? form.tags.split(",").map(t=>t.trim()).filter(Boolean) : [],
      name:     `${form.company} — ${form.stage}`,
    });
  }
  return (
    <div className={styles.overlay}>
      <div className={styles.modal}>
        <div className={styles.modalHeader}><h2>{title}</h2><button className={styles.closeBtn} onClick={onClose}>×</button></div>
        <form className={styles.form} onSubmit={submit}>
          <div className={styles.fieldGrid}>
            {[
              ["Company Name","text","company",true,"Acme Corp"],
              ["Contact Person","text","contact",true,"Jane Doe"],
              ["Deal Value ($)","number","value",true,"50000"],
              ["Expected Close Date","date","closeDate",true,""],
            ].map(([label,type,key,req,ph])=>(
              <div key={key} className={styles.field}>
                <label>{label}</label>
                <input type={type} required={req} value={form[key]||""} onChange={e=>set(key,e.target.value)} placeholder={ph}/>
              </div>
            ))}
            <div className={styles.field}>
              <label>Stage</label>
              <select value={form.stage} onChange={e=>set("stage",e.target.value)}>
                {STAGES.map(s=><option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div className={styles.field}>
              <label>Owner</label>
              <select value={form.owner} onChange={e=>set("owner",e.target.value)}>
                {reps.map(r=><option key={r.name} value={r.name}>{r.name}</option>)}
                <option value="Unassigned">Unassigned</option>
              </select>
            </div>
            <div className={styles.field}>
              <label>Win Probability (%)</label>
              <input type="number" min="0" max="100" value={form.probability} onChange={e=>set("probability",e.target.value)}/>
            </div>
            <div className={styles.field}>
              <label>Tags (comma-separated)</label>
              <input type="text" value={form.tags||""} onChange={e=>set("tags",e.target.value)} placeholder="Enterprise, High-value"/>
            </div>
            <div className={`${styles.field} ${styles.fieldFull}`}>
              <label>Notes</label>
              <textarea rows={3} value={form.notes||""} onChange={e=>set("notes",e.target.value)} placeholder="Deal notes…"/>
            </div>
          </div>
          <div className={styles.footer}>
            <button type="button" className={styles.cancelBtn} onClick={onClose}>Cancel</button>
            <button type="submit" className={styles.saveBtn}>Save Deal</button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function DealsView({ onAskAI, deals = [], reps = [], onAddDeal, onUpdateDeal, onDeleteDeal }) {
  const [selected, setSelected] = useState(null);
  const [filter, setFilter]     = useState("All");
  const [showForm, setShowForm] = useState(false); // "add" | "edit" | false
  const [saving, setSaving]     = useState(false);
  const [error, setError]       = useState(null);

  const stages = ["All", ...STAGES];
  const filtered = filter === "All" ? deals : deals.filter(d => d.stage === filter);

  async function handleAdd(data) {
    setSaving(true); setError(null);
    try { const r = await onAddDeal(data); setSelected(r); setShowForm(false); }
    catch(e) { setError(e.message); }
    finally { setSaving(false); }
  }

  async function handleUpdate(data) {
    setSaving(true); setError(null);
    try { const r = await onUpdateDeal(selected.id, data); setSelected(r||{...selected,...data}); setShowForm(false); }
    catch(e) { setError(e.message); }
    finally { setSaving(false); }
  }

  async function handleDelete(id) {
    if (!confirm("Delete this deal?")) return;
    setSaving(true); setError(null);
    try { await onDeleteDeal(id); setSelected(null); }
    catch(e) { setError(e.message); }
    finally { setSaving(false); }
  }

  return (
    <div className={styles.view}>
      {/* Left: deal table */}
      <div className={styles.tablePane}>
        <div className={styles.tableHeader}>
          <h1 className={styles.title}>Deals</h1>
          <div className={styles.filtersWrapper}>
            <div className={styles.filters}>
              {stages.map(s => (
                <button
                  key={s}
                  className={`${styles.filterBtn} ${filter === s ? styles.filterActive : ""}`}
                  onClick={() => setFilter(s)}
                >{s}</button>
              ))}
            </div>
            <button className={styles.newDealBtn} onClick={() => setShowForm("add")}>+ New Deal</button>
          </div>
        </div>

        {error && <div className={styles.errorBanner}>{error}</div>}

        <div className={styles.table}>
          <div className={styles.tableHead}>
            <span>Company</span>
            <span>Stage</span>
            <span>Value</span>
            <span>Close</span>
            <span>Owner</span>
          </div>
          <div className={styles.tableBody}>
            {filtered.map(deal => (
              <button
                key={deal.id}
                className={`${styles.tableRow} ${selected?.id === deal.id ? styles.rowActive : ""}`}
                onClick={() => setSelected(deal)}
              >
                <span className={styles.colCompany}>
                  <span className={styles.companyInit}>{deal.company[0]}</span>
                  <span>
                    <strong>{deal.company}</strong>
                    <small>{deal.contact}</small>
                  </span>
                </span>
                <span>
                  <span
                    className={styles.stagePill}
                    style={{
                      color: STAGE_COLOR[deal.stage],
                      borderColor: STAGE_COLOR[deal.stage] + "55",
                      background: STAGE_COLOR[deal.stage] + "18"
                    }}
                  >
                    {deal.stage}
                  </span>
                </span>
                <span className={styles.valCell}>{fmt(deal.value)}</span>
                <span className={styles.dateCell}>{deal.closeDate}</span>
                <span className={styles.ownerCell}>{deal.owner}</span>
              </button>
            ))}
            {filtered.length === 0 && (
              <div className={styles.emptyRow}>No deals found. Click "+ New Deal" to add one.</div>
            )}
          </div>
        </div>
      </div>

      {/* Right: deal detail */}
      {selected && (
        <div className={styles.detailPane}>
          <div className={styles.detailHeader}>
            <div className={styles.detailInit}>{selected.company[0]}</div>
            <div>
              <h2 className={styles.detailName}>{selected.company}</h2>
              <p className={styles.detailContact}>{selected.contact} · {selected.owner}</p>
            </div>
          </div>

          <div className={styles.detailStats}>
            <div className={styles.stat}>
              <span className={styles.statVal}>{fmt(selected.value)}</span>
              <span className={styles.statLabel}>Deal value</span>
            </div>
            <div className={styles.stat}>
              <span className={styles.statVal}>{selected.probability}%</span>
              <span className={styles.statLabel}>Win prob</span>
            </div>
            <div className={styles.stat}>
              <span className={styles.statVal}>{selected.daysInStage}d</span>
              <span className={styles.statLabel}>In stage</span>
            </div>
          </div>

          <div className={styles.detailSection}>
            <p className={styles.detailSectionLabel}>Stage</p>
            <span
              className={styles.stagePill}
              style={{
                color: STAGE_COLOR[selected.stage],
                borderColor: STAGE_COLOR[selected.stage] + "55",
                background: STAGE_COLOR[selected.stage] + "18"
              }}
            >
              {selected.stage}
            </span>
          </div>

          <div className={styles.detailSection}>
            <p className={styles.detailSectionLabel}>Notes</p>
            <p className={styles.detailNotes}>{selected.notes || "No notes."}</p>
          </div>

          {selected.activities?.length > 0 && (
            <div className={styles.detailSection}>
              <p className={styles.detailSectionLabel}>Activities</p>
              <div className={styles.activities}>
                {selected.activities.map((a, i) => (
                  <div key={i} className={styles.activity}>
                    <span className={styles.activityDot} />
                    <span>{a}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {selected.tags?.length > 0 && (
            <div className={styles.detailSection}>
              <p className={styles.detailSectionLabel}>Tags</p>
              <div className={styles.tags}>
                {selected.tags.map((t, i) => (
                  <span key={i} className={styles.tag}>{t}</span>
                ))}
              </div>
            </div>
          )}

          <div className={styles.detailActions}>
            <button className={styles.editBtn} onClick={() => setShowForm("edit")}>Edit Deal</button>
            <button className={styles.deleteBtn} onClick={() => handleDelete(selected.id)} disabled={saving}>Delete</button>
          </div>

          <button
            className={styles.askAIBtn}
            onClick={() => onAskAI(selected)}
          >
            <svg viewBox="0 0 16 16" fill="none" width="15" height="15">
              <circle cx="8" cy="8" r="7" stroke="currentColor" strokeWidth="1.5"/>
              <path d="M5 8.5C5 6.567 6.343 5 8 5s3 1.567 3 3.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
              <circle cx="8" cy="11" r="1" fill="currentColor"/>
            </svg>
            Ask AI about this deal
          </button>
        </div>
      )}

      {showForm === "add" && (
        <DealFormModal title="Add New Deal" reps={reps} onClose={() => setShowForm(false)} onSave={handleAdd} />
      )}
      {showForm === "edit" && selected && (
        <DealFormModal
          title="Edit Deal"
          reps={reps}
          initial={{
            company:selected.company, contact:selected.contact,
            value:String(selected.value), stage:selected.stage,
            closeDate:selected.closeDate, owner:selected.owner,
            probability:selected.probability, notes:selected.notes,
            tags: Array.isArray(selected.tags) ? selected.tags.join(", ") : ""
          }}
          onClose={() => setShowForm(false)}
          onSave={handleUpdate}
        />
      )}
    </div>
  );
}
