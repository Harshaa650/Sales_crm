import { useState } from "react";
import styles from "./TasksView.module.css";

const P_COLOR = { Critical:"#f87171", High:"#fbbf24", Medium:"#38bdf8", Low:"#7e8fa8" };
const T_ICON  = { Call:"📞", Email:"✉️", Meeting:"📅", Document:"📄" };
const PRIORITIES = ["Critical","High","Medium","Low"];
const TYPES = ["Email","Call","Meeting","Document"];

function TaskForm({ initial, deals, reps, onSave, onClose, title }) {
  const [form, setForm] = useState(initial || {
    title:"", dealId:"", assignee: reps?.[0]?.name || "", due:"", priority:"Medium", type:"Email"
  });
  function set(k,v) { setForm(f=>({...f,[k]:v})); }
  function submit(e) { e.preventDefault(); onSave(form); }
  return (
    <div className={styles.formOverlay}>
      <div className={styles.formBox}>
        <div className={styles.formHeader}><h3>{title}</h3><button className={styles.closeBtn} onClick={onClose}>×</button></div>
        <form onSubmit={submit} className={styles.form}>
          <div className={styles.ff}>
            <label>Task Title</label>
            <input type="text" required value={form.title} onChange={e=>set("title",e.target.value)} placeholder="e.g. Follow up with customer"/>
          </div>
          <div className={styles.formGrid2}>
            <div className={styles.ff}>
              <label>Linked Deal</label>
              <select value={form.dealId} onChange={e=>set("dealId",e.target.value)}>
                <option value="">— No deal —</option>
                {deals.map(d=><option key={d.id} value={d.id}>{d.company}</option>)}
              </select>
            </div>
            <div className={styles.ff}>
              <label>Assignee</label>
              <select value={form.assignee} onChange={e=>set("assignee",e.target.value)}>
                {reps.map(r=><option key={r.name} value={r.name}>{r.name}</option>)}
                <option value="Unassigned">Unassigned</option>
              </select>
            </div>
            <div className={styles.ff}>
              <label>Due Date</label>
              <input type="date" required value={form.due} onChange={e=>set("due",e.target.value)}/>
            </div>
            <div className={styles.ff}>
              <label>Priority</label>
              <select value={form.priority} onChange={e=>set("priority",e.target.value)}>
                {PRIORITIES.map(p=><option key={p} value={p}>{p}</option>)}
              </select>
            </div>
            <div className={styles.ff}>
              <label>Type</label>
              <select value={form.type} onChange={e=>set("type",e.target.value)}>
                {TYPES.map(t=><option key={t} value={t}>{t}</option>)}
              </select>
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

export default function TasksView({ deals = [], tasks = [], reps = [], onAddTask, onToggleTask, onDeleteTask }) {
  const [filter, setFilter]    = useState("all");
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving]    = useState(false);
  const [error, setError]      = useState(null);

  const filters = [
    { id: "all",      label: "All",      count: tasks.length },
    { id: "open",     label: "Open",     count: tasks.filter(t=>!t.done).length },
    { id: "critical", label: "Critical", count: tasks.filter(t=>t.priority==="Critical"&&!t.done).length },
    { id: "done",     label: "Done",     count: tasks.filter(t=>t.done).length },
  ];

  const visible = tasks.filter(t => {
    if (filter === "open")     return !t.done;
    if (filter === "critical") return t.priority === "Critical" && !t.done;
    if (filter === "done")     return t.done;
    return true;
  });

  const getDeal = id => deals.find(d => d.id === id);

  async function handleToggle(id) {
    setSaving(true); setError(null);
    try { await onToggleTask(id); }
    catch(e) { setError(e.message); }
    finally { setSaving(false); }
  }

  async function handleAdd(data) {
    setSaving(true); setError(null);
    try { await onAddTask(data); setShowForm(false); }
    catch(e) { setError(e.message); }
    finally { setSaving(false); }
  }

  async function handleDelete(id) {
    if (!confirm("Delete this task?")) return;
    setSaving(true); setError(null);
    try { await onDeleteTask(id); }
    catch(e) { setError(e.message); }
    finally { setSaving(false); }
  }

  return (
    <div className={styles.view}>
      <div className={styles.header}>
        <h1 className={styles.title}>Tasks &amp; Follow-ups</h1>
        <div className={styles.headerRight}>
          <div className={styles.filters}>
            {filters.map(f => (
              <button key={f.id} className={`${styles.filter} ${filter===f.id?styles.active:""}`} onClick={()=>setFilter(f.id)}>
                {f.label} <span className={styles.filterCount}>{f.count}</span>
              </button>
            ))}
          </div>
          <button className={styles.addBtn} onClick={()=>setShowForm(true)}>+ Task</button>
        </div>
      </div>

      {error && <div className={styles.errorBanner}>{error}</div>}

      {/* Summary row */}
      <div className={styles.summary}>
        {[
          { label:"Critical",  count:tasks.filter(t=>t.priority==="Critical"&&!t.done).length, color:"#f87171" },
          { label:"High",      count:tasks.filter(t=>t.priority==="High"&&!t.done).length, color:"#fbbf24" },
          { label:"Completed", count:tasks.filter(t=>t.done).length, color:"#34d399" },
          { label:"Total Open",count:tasks.filter(t=>!t.done).length, color:"#4f8eff" },
        ].map(s => (
          <div key={s.label} className={styles.summaryCard}>
            <span className={styles.summaryVal} style={{color:s.color}}>{s.count}</span>
            <span className={styles.summaryLabel}>{s.label}</span>
          </div>
        ))}
      </div>

      <div className={styles.taskList}>
        {visible.map(task => {
          const deal = getDeal(task.dealId);
          return (
            <div key={task.id} className={`${styles.taskCard} ${task.done?styles.taskDone:""}`}>
              <button className={`${styles.checkbox} ${task.done?styles.checked:""}`} onClick={()=>handleToggle(task.id)} disabled={saving}>
                {task.done && <svg viewBox="0 0 12 12" fill="none" width="10" height="10"><path d="M2 6l3 3 5-5" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/></svg>}
              </button>
              <span className={styles.typeIcon}>{T_ICON[task.type]}</span>
              <div className={styles.taskBody}>
                <p className={styles.taskTitle}>{task.title}</p>
                <div className={styles.taskMeta}>
                  <span>{task.assignee}</span>
                  <span>·</span>
                  <span>Due {task.due}</span>
                  {deal && <><span>·</span><span className={styles.taskDeal}>{deal.company}</span></>}
                </div>
              </div>
              <div className={styles.taskRight}>
                <span className={styles.priority} style={{color:P_COLOR[task.priority],background:P_COLOR[task.priority]+"18",borderColor:P_COLOR[task.priority]+"40"}}>
                  {task.priority}
                </span>
                <span className={styles.taskType}>{task.type}</span>
                <button className={styles.deleteTaskBtn} onClick={()=>handleDelete(task.id)} disabled={saving} title="Delete task">×</button>
              </div>
            </div>
          );
        })}
        {visible.length === 0 && <div className={styles.empty}>No tasks in this view ✓</div>}
      </div>

      {showForm && (
        <TaskForm title="New Task" deals={deals} reps={reps} onSave={handleAdd} onClose={()=>setShowForm(false)} />
      )}
    </div>
  );
}
