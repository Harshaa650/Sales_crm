import { useState, useEffect } from "react";
import useSupabaseData from "./hooks/useSupabaseData";
import { isSupabaseConfigured } from "./lib/supabase";
import Sidebar from "./components/Sidebar";
import ChatPanel from "./components/ChatPanel";
import PipelineView from "./components/PipelineView";
import DealsView from "./components/DealsView";
import CallsView from "./components/CallsView";
import ApiKeyModal from "./components/ApiKeyModal";
import SupabaseModal from "./components/SupabaseModal";
import DashboardView from "./components/DashboardView";
import RevenueView from "./components/RevenueView";
import ContactsView from "./components/ContactsView";
import TasksView from "./components/TasksView";
import AnalyzeCallView from "./components/AnalyzeCallView";
import styles from "./App.module.css";

const VIEW_LABELS = {
  dashboard:   "Command Center",
  chat:        "AI Assistant",
  revenue:     "Revenue & Forecast",
  pipeline:    "Pipeline Board",
  deals:       "Deals",
  calls:       "Calls",
  contacts:    "Contacts & Accounts",
  tasks:       "Tasks & Follow-ups",
  analyzeCall: "Analyze Call",
};

export default function App() {
  const [view, setView]                     = useState("dashboard");
  const [apiKey, setApiKey]                 = useState(() => localStorage.getItem("gemini_key") || "");
  const [showApiModal, setShowApiModal]     = useState(false);
  const [showSbModal, setShowSbModal]       = useState(false);
  const [prefillDeal, setPrefillDeal]       = useState(null);
  const [prefillTranscript, setPrefillTranscript] = useState(null);
  const [activeDeal, setActiveDeal]         = useState(null);

  // ── Supabase / data layer ─────────────────────────────
  const db = useSupabaseData();

  useEffect(() => { if (!apiKey) setShowApiModal(true); }, []);

  function saveKey(k) { localStorage.setItem("gemini_key", k); setApiKey(k); }

  function handleDealClick(deal) {
    setActiveDeal(deal.id);
    setPrefillDeal(deal);
    setView("chat");
  }

  function handleAskAI(deal) { setPrefillDeal(deal); setView("chat"); }

  function handleSbSave() { db.refetch(); }

  return (
    <div className={styles.app}>
      <Sidebar
        activeView={view}
        deals={db.deals}
        onViewChange={v => { setView(v); setPrefillDeal(null); setPrefillTranscript(null); }}
        onDealClick={handleDealClick}
        activeDeal={activeDeal}
      />

      <div className={styles.main}>
        {/* Topbar */}
        <div className={styles.topbar}>
          <div className={styles.breadcrumb}>
            <span className={styles.breadHome}>SalesIQ</span>
            <span className={styles.breadSep}>/</span>
            <span className={styles.breadCurrent}>{VIEW_LABELS[view]}</span>
          </div>
          <div className={styles.topbarActions}>
            {/* Supabase status */}
            <div
              className={styles.apiStatus}
              style={{ marginRight: 8 }}
              onClick={() => setShowSbModal(true)}
              title="Configure Supabase"
            >
              <span
                className={`${styles.apiDot} ${db.connected ? styles.apiConnected : db.schemaError ? styles.apiWarning : styles.apiDisconnected}`}
              />
              <span>{db.connected ? "Supabase live" : db.schemaError ? "Schema needed" : "Demo data"}</span>
              <span className={styles.apiEdit}>⚙</span>
            </div>

            {/* Gemini status */}
            <div className={styles.apiStatus} onClick={() => setShowApiModal(true)}>
              <span className={`${styles.apiDot} ${apiKey ? styles.apiConnected : styles.apiDisconnected}`} />
              <span>{apiKey ? "Gemini connected" : "No API key"}</span>
              <span className={styles.apiEdit}>⚙</span>
            </div>
          </div>
        </div>

        {/* Loading banner */}
        {db.loading && (
          <div className={styles.loadingBanner}>
            <span className={styles.loadingDot} />
            Syncing with Supabase…
          </div>
        )}

        {/* Schema setup banner — shown when DB is reachable but tables don't exist yet */}
        {db.schemaError && !db.loading && (
          <div className={styles.schemaBanner}>
            <span className={styles.schemaIcon}>⚠</span>
            <div className={styles.schemaText}>
              <strong>Database tables not found.</strong>
              {" "}Open the Supabase modal, copy the SQL schema, and run it in your{" "}
              <strong>Supabase SQL Editor</strong> — then click Reconnect.
            </div>
            <div className={styles.schemaBtns}>
              <button className={styles.schemaBtn} onClick={() => setShowSbModal(true)}>Open Setup</button>
              <button className={styles.schemaReconnect} onClick={() => db.refetch()}>Reconnect</button>
            </div>
          </div>
        )}

        {/* Views */}
        <div className={styles.content}>
          {view === "dashboard" && (
            <DashboardView
              deals={db.deals}
              tasks={db.tasks}
              activities={db.activities}
              reps={db.reps}
              metrics={db.metrics}
              onNavigate={setView}
            />
          )}
          {view === "chat" && (
            <ChatPanel
              apiKey={apiKey}
              prefillDeal={prefillDeal}
              prefillTranscript={prefillTranscript}
            />
          )}
          {view === "revenue" && <RevenueView deals={db.deals} metrics={db.metrics} />}
          {view === "pipeline" && (
            <PipelineView
              deals={db.deals}
              onDealClick={handleDealClick}
              onUpdateDeal={db.updateDeal}
            />
          )}
          {view === "deals" && (
            <DealsView
              deals={db.deals}
              reps={db.reps}
              onAskAI={handleAskAI}
              onAddDeal={db.addDeal}
              onUpdateDeal={db.updateDeal}
              onDeleteDeal={db.deleteDeal}
            />
          )}
          {view === "calls" && <CallsView deals={db.deals} onAskAI={handleAskAI} />}
          {view === "contacts" && (
            <ContactsView
              contacts={db.contacts}
              accounts={db.accounts}
              onAddContact={db.addContact}
              onUpdateContact={db.updateContact}
              onDeleteContact={db.deleteContact}
              onAddAccount={db.addAccount}
              onUpdateAccount={db.updateAccount}
              onDeleteAccount={db.deleteAccount}
            />
          )}
          {view === "tasks" && (
            <TasksView
              deals={db.deals}
              tasks={db.tasks}
              reps={db.reps}
              onAddTask={db.addTask}
              onToggleTask={db.toggleTask}
              onDeleteTask={db.deleteTask}
            />
          )}
          {view === "analyzeCall" && (
            <AnalyzeCallView
              apiKey={apiKey}
              onChatWithTranscript={t => { setPrefillTranscript(t); setView("chat"); }}
            />
          )}
        </div>
      </div>

      {showApiModal && (
        <ApiKeyModal current={apiKey} onSave={saveKey} onClose={() => setShowApiModal(false)} />
      )}
      {showSbModal && (
        <SupabaseModal
          connected={db.connected}
          onSave={handleSbSave}
          onClose={() => setShowSbModal(false)}
        />
      )}
    </div>
  );
}
