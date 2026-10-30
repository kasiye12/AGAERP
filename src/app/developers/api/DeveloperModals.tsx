"use client";

import { useState } from "react";
import {
  createToken,
  revokeToken,
  deleteToken,
  createWebhookEndpoint,
  toggleWebhookStatus,
  deleteWebhookEndpoint,
  testWebhookDelivery,
} from "./actions";
import {
  Key,
  Shield,
  Copy,
  Check,
  Plus,
  Trash2,
  AlertTriangle,
  Play,
  Send,
  Webhook,
  Radio,
  CheckCircle2,
  Power,
  RefreshCw,
  Terminal,
  ExternalLink,
} from "lucide-react";

export function NewApiTokenModal({ onCreated }: { onCreated?: () => void }) {
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [generatedToken, setGeneratedToken] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const formData = new FormData(e.currentTarget);
    const res = await createToken(formData);

    setLoading(false);
    if (res.success && res.token) {
      setGeneratedToken(res.token);
      if (onCreated) onCreated();
    } else {
      setError(res.message || "Failed to create API key");
    }
  }

  function handleCopy() {
    if (generatedToken) {
      navigator.clipboard.writeText(generatedToken);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  }

  function handleClose() {
    setIsOpen(false);
    setGeneratedToken(null);
    setError(null);
  }

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className="inline-flex items-center px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-semibold shadow-sm transition-all"
      >
        <Plus className="w-4 h-4 mr-2" />
        Generate New API Key
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-2xl w-full max-w-lg overflow-hidden text-left">
            <div className="p-6 border-b border-slate-100 dark:border-slate-800 flex justify-between items-center bg-slate-50 dark:bg-slate-800/50">
              <div>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Key className="w-5 h-5 text-blue-600" />
                  Generate Enterprise API Key
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Provision cryptographically secure bearer token under Proclamation No. 1072/2018.
                </p>
              </div>
              <button
                type="button"
                onClick={handleClose}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                ✕
              </button>
            </div>

            {generatedToken ? (
              <div className="p-6 space-y-4">
                <div className="p-4 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 rounded-lg">
                  <div className="flex items-center gap-2 text-emerald-800 dark:text-emerald-300 font-semibold text-sm mb-1">
                    <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                    API Key Created Successfully!
                  </div>
                  <p className="text-xs text-emerald-700 dark:text-emerald-400">
                    Copy this key immediately. For security reasons, it will never be displayed in full again.
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Your Bearer Token
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      readOnly
                      value={generatedToken}
                      className="w-full px-3 py-2 text-xs font-mono bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white select-all"
                    />
                    <button
                      onClick={handleCopy}
                      className="px-3 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors shrink-0"
                    >
                      {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                      {copied ? "Copied" : "Copy"}
                    </button>
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex justify-end">
                  <button
                    onClick={handleClose}
                    className="px-5 py-2 text-sm font-semibold bg-slate-900 hover:bg-slate-800 dark:bg-slate-800 dark:hover:bg-slate-700 text-white rounded-lg"
                  >
                    Done
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="p-6 space-y-4">
                {error && (
                  <div className="p-3 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-rose-700 dark:text-rose-300 rounded-lg text-sm flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 flex-shrink-0" />
                    <span>{error}</span>
                  </div>
                )}

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Application / Client Name *
                  </label>
                  <input
                    type="text"
                    name="name"
                    required
                    placeholder="e.g. Addis Ababa Municipality GIS Bridge, Biometric Clocks"
                    className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">
                    Permission Scopes (Granular Access)
                  </label>
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <label className="flex items-center gap-2 p-2 rounded border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/50 cursor-pointer">
                      <input type="checkbox" name="scopes" value="read:projects" defaultChecked className="rounded text-blue-600" />
                      <span>read:projects</span>
                    </label>
                    <label className="flex items-center gap-2 p-2 rounded border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/50 cursor-pointer">
                      <input type="checkbox" name="scopes" value="read:hr" defaultChecked className="rounded text-blue-600" />
                      <span>read:hr</span>
                    </label>
                    <label className="flex items-center gap-2 p-2 rounded border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/50 cursor-pointer">
                      <input type="checkbox" name="scopes" value="read:materials" defaultChecked className="rounded text-blue-600" />
                      <span>read:materials</span>
                    </label>
                    <label className="flex items-center gap-2 p-2 rounded border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/50 cursor-pointer">
                      <input type="checkbox" name="scopes" value="read:equipment" defaultChecked className="rounded text-blue-600" />
                      <span>read:equipment</span>
                    </label>
                    <label className="flex items-center gap-2 p-2 rounded border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/50 cursor-pointer">
                      <input type="checkbox" name="scopes" value="write:attendance" className="rounded text-blue-600" />
                      <span>write:attendance</span>
                    </label>
                    <label className="flex items-center gap-2 p-2 rounded border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/50 cursor-pointer">
                      <input type="checkbox" name="scopes" value="write:finance" className="rounded text-blue-600" />
                      <span>write:finance</span>
                    </label>
                  </div>
                </div>

                <div className="mt-6 flex justify-end gap-3 pt-4 border-t border-slate-100 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={handleClose}
                    className="px-4 py-2 text-sm font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={loading}
                    className="px-5 py-2 text-sm font-semibold bg-blue-600 hover:bg-blue-700 text-white rounded-lg shadow-sm disabled:opacity-50"
                  >
                    {loading ? "Generating..." : "Generate Key"}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </>
  );
}

export function NewWebhookModal({ onCreated }: { onCreated?: () => void }) {
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const formData = new FormData(e.currentTarget);
    const res = await createWebhookEndpoint(formData);

    setLoading(false);
    if (res.success) {
      setIsOpen(false);
      if (onCreated) onCreated();
    } else {
      setError(res.message || "Failed to configure webhook");
    }
  }

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className="inline-flex items-center px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-sm font-semibold shadow-sm transition-all"
      >
        <Webhook className="w-4 h-4 mr-2" />
        Register Webhook Endpoint
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-2xl w-full max-w-lg overflow-hidden text-left">
            <div className="p-6 border-b border-slate-100 dark:border-slate-800 flex justify-between items-center bg-slate-50 dark:bg-slate-800/50">
              <div>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Webhook className="w-5 h-5 text-emerald-600" />
                  Register Outbound Webhook
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Deliver real-time JSON payloads secured with SHA-256 HMAC signatures.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              {error && (
                <div className="p-3 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-rose-700 dark:text-rose-300 rounded-lg text-sm flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 flex-shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Endpoint Name / Receiver *
                </label>
                <input
                  type="text"
                  name="name"
                  required
                  placeholder="e.g. Telegram Operational Bot, Slack Bot, ERP Cloud"
                  className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Destination URL (HTTPS Recommended) *
                </label>
                <input
                  type="url"
                  name="url"
                  required
                  placeholder="https://api.yourdomain.com/webhooks/aga"
                  className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">
                  Subscribed Event Topics *
                </label>
                <div className="space-y-2 text-xs">
                  <label className="flex items-center gap-2 p-2 rounded border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/50 cursor-pointer">
                    <input type="checkbox" name="events" value="project.milestone_reached" defaultChecked className="rounded text-emerald-600" />
                    <div>
                      <span className="font-semibold text-slate-900 dark:text-white">project.milestone_reached</span>
                      <p className="text-[11px] text-slate-500">Triggered on CPM task completion or IPC submission</p>
                    </div>
                  </label>
                  <label className="flex items-center gap-2 p-2 rounded border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/50 cursor-pointer">
                    <input type="checkbox" name="events" value="inventory.low_stock" defaultChecked className="rounded text-emerald-600" />
                    <div>
                      <span className="font-semibold text-slate-900 dark:text-white">inventory.low_stock</span>
                      <p className="text-[11px] text-slate-500">Triggered when cement, rebar or bitumen falls below reorder level</p>
                    </div>
                  </label>
                  <label className="flex items-center gap-2 p-2 rounded border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/50 cursor-pointer">
                    <input type="checkbox" name="events" value="contract.certificate_issued" defaultChecked className="rounded text-emerald-600" />
                    <div>
                      <span className="font-semibold text-slate-900 dark:text-white">contract.certificate_issued</span>
                      <p className="text-[11px] text-slate-500">Triggered upon payment certificate approval or disbursement</p>
                    </div>
                  </label>
                  <label className="flex items-center gap-2 p-2 rounded border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/50 cursor-pointer">
                    <input type="checkbox" name="events" value="safety.critical_hazard" defaultChecked className="rounded text-emerald-600" />
                    <div>
                      <span className="font-semibold text-slate-900 dark:text-white">safety.critical_hazard</span>
                      <p className="text-[11px] text-slate-500">Immediate broadcast of HSE emergency site safety notices</p>
                    </div>
                  </label>
                </div>
              </div>

              <div className="mt-6 flex justify-end gap-3 pt-4 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="px-4 py-2 text-sm font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="px-5 py-2 text-sm font-semibold bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg shadow-sm disabled:opacity-50"
                >
                  {loading ? "Registering..." : "Register Webhook"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

export function RevokeTokenButton({ id, name }: { id: string; name: string }) {
  const [loading, setLoading] = useState(false);

  async function handleRevoke() {
    if (!confirm(`Are you sure you want to revoke API key "${name}"? External systems using it will immediately receive HTTP 401 Unauthorized.`)) {
      return;
    }
    setLoading(true);
    await revokeToken(id);
    setLoading(false);
  }

  return (
    <button
      onClick={handleRevoke}
      disabled={loading}
      className="text-amber-600 hover:text-amber-800 dark:hover:text-amber-400 text-xs font-semibold px-2 py-1 rounded bg-amber-50 dark:bg-amber-950/40 hover:bg-amber-100 transition-colors disabled:opacity-50"
    >
      {loading ? "Revoking..." : "Revoke"}
    </button>
  );
}

export function DeleteTokenButton({ id, name }: { id: string; name: string }) {
  const [loading, setLoading] = useState(false);

  async function handleDelete() {
    if (!confirm(`Permanently delete token "${name}"? This action cannot be undone.`)) {
      return;
    }
    setLoading(true);
    await deleteToken(id);
    setLoading(false);
  }

  return (
    <button
      onClick={handleDelete}
      disabled={loading}
      className="p-1 text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 rounded transition-colors disabled:opacity-50"
      title="Delete Token"
    >
      <Trash2 className="w-3.5 h-3.5" />
    </button>
  );
}

export function ToggleWebhookButton({
  id,
  isActive,
}: {
  id: string;
  isActive: boolean;
}) {
  const [loading, setLoading] = useState(false);

  async function handleToggle() {
    setLoading(true);
    await toggleWebhookStatus(id, !isActive);
    setLoading(false);
  }

  return (
    <button
      onClick={handleToggle}
      disabled={loading}
      className={`inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-md transition-colors disabled:opacity-50 ${
        isActive
          ? "bg-emerald-50 text-emerald-700 hover:bg-emerald-100 dark:bg-emerald-950/40 dark:text-emerald-300"
          : "bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-400"
      }`}
    >
      <Power className="w-3 h-3" />
      {loading ? "Updating..." : isActive ? "Active" : "Paused"}
    </button>
  );
}

export function DeleteWebhookButton({ id, name }: { id: string; name: string }) {
  const [loading, setLoading] = useState(false);

  async function handleDelete() {
    if (!confirm(`Permanently delete webhook endpoint "${name}"?`)) {
      return;
    }
    setLoading(true);
    await deleteWebhookEndpoint(id);
    setLoading(false);
  }

  return (
    <button
      onClick={handleDelete}
      disabled={loading}
      className="p-1 text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 rounded transition-colors disabled:opacity-50"
      title="Delete Webhook"
    >
      <Trash2 className="w-3.5 h-3.5" />
    </button>
  );
}

export function TestWebhookButton({
  endpointId,
  endpointName,
}: {
  endpointId: string;
  endpointName: string;
}) {
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  async function handleTest() {
    setLoading(true);
    setFeedback(null);
    const res = await testWebhookDelivery(endpointId, "project.milestone_reached");
    setLoading(false);
    if (res.success) {
      setFeedback("Dispatched 200 OK");
      setTimeout(() => setFeedback(null), 3000);
    } else {
      setFeedback("Failed");
      setTimeout(() => setFeedback(null), 3000);
    }
  }

  return (
    <button
      onClick={handleTest}
      disabled={loading}
      className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-md bg-blue-50 hover:bg-blue-100 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300 transition-colors disabled:opacity-50"
      title={`Simulate test ping to ${endpointName}`}
    >
      <Send className="w-3 h-3" />
      {loading ? "Sending..." : feedback || "Test Ping"}
    </button>
  );
}

export function EndpointTesterModal({ tokens }: { tokens: { id: string; name: string; token: string; isActive: boolean }[] }) {
  const [isOpen, setIsOpen] = useState(false);
  const [endpoint, setEndpoint] = useState("/api/v1/projects");
  const [selectedToken, setSelectedToken] = useState(tokens.find(t => t.isActive)?.token || "");
  const [loading, setLoading] = useState(false);
  const [statusCode, setStatusCode] = useState<number | null>(null);
  const [duration, setDuration] = useState<number | null>(null);
  const [responseJson, setResponseJson] = useState<string | null>(null);

  async function handleExecute() {
    setLoading(true);
    setStatusCode(null);
    setResponseJson(null);
    const start = performance.now();

    try {
      const res = await fetch(endpoint, {
        headers: {
          Authorization: `Bearer ${selectedToken}`,
        },
      });
      const end = performance.now();
      setDuration(Math.round(end - start));
      setStatusCode(res.status);

      const data = await res.json();
      setResponseJson(JSON.stringify(data, null, 2));
    } catch (err: any) {
      const end = performance.now();
      setDuration(Math.round(end - start));
      setStatusCode(500);
      setResponseJson(JSON.stringify({ error: err?.message || "Execution failed" }, null, 2));
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className="inline-flex items-center px-4 py-2 bg-slate-900 hover:bg-slate-800 dark:bg-slate-800 dark:hover:bg-slate-700 text-white rounded-lg text-sm font-semibold shadow-sm transition-all"
      >
        <Play className="w-4 h-4 mr-2 text-cyan-400" />
        Interactive API Console
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-2xl w-full max-w-3xl max-h-[90vh] overflow-y-auto text-left">
            <div className="p-6 border-b border-slate-100 dark:border-slate-800 flex justify-between items-center bg-slate-50 dark:bg-slate-800/50">
              <div>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Terminal className="w-5 h-5 text-blue-600" />
                  REST API Interactive Test Console
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Execute live requests with authenticated bearer tokens and inspect responses in real-time.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                ✕
              </button>
            </div>

            <div className="p-6 space-y-5">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="md:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Select Target Endpoint
                  </label>
                  <select
                    value={endpoint}
                    onChange={(e) => setEndpoint(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white font-mono"
                  >
                    <option value="/api/v1/projects">GET /api/v1/projects (Active Civil Works)</option>
                    <option value="/api/v1/hr/employees">GET /api/v1/hr/employees (Active Workforce)</option>
                    <option value="/api/v1/materials">GET /api/v1/materials (Materials Catalog & Stock)</option>
                    <option value="/api/v1/equipment">GET /api/v1/equipment (Machinery Fleet & Status)</option>
                    <option value="/api/v1/openapi.json">GET /api/v1/openapi.json (OpenAPI 3.0 Spec)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Authorization Key
                  </label>
                  <select
                    value={selectedToken}
                    onChange={(e) => setSelectedToken(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white font-mono text-xs"
                  >
                    {tokens.map((t) => (
                      <option key={t.id} value={t.token} disabled={!t.isActive}>
                        {t.name} ({t.isActive ? "Active" : "Revoked"})
                      </option>
                    ))}
                    <option value="invalid_token_test">Invalid Token (Test 401 Unauthorized)</option>
                  </select>
                </div>
              </div>

              <div className="flex items-center justify-between pt-2">
                <div className="flex items-center gap-2">
                  <span className="px-2 py-1 bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 rounded font-bold text-xs">
                    GET
                  </span>
                  <span className="text-xs font-mono text-slate-600 dark:text-slate-400">
                    {endpoint}
                  </span>
                </div>
                <button
                  onClick={handleExecute}
                  disabled={loading}
                  className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold shadow-sm flex items-center gap-2 transition-all disabled:opacity-50"
                >
                  {loading ? (
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Play className="w-3.5 h-3.5" />
                  )}
                  {loading ? "Executing..." : "Send Request"}
                </button>
              </div>

              {statusCode !== null && (
                <div className="space-y-2 pt-4 border-t border-slate-100 dark:border-slate-800">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                        Response Status:
                      </span>
                      <span
                        className={`text-xs font-bold px-2 py-0.5 rounded ${
                          statusCode === 200
                            ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                            : "bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300"
                        }`}
                      >
                        {statusCode} {statusCode === 200 ? "OK" : "ERROR"}
                      </span>
                    </div>
                    {duration !== null && (
                      <span className="text-xs font-mono text-slate-500">
                        Latency: {duration} ms
                      </span>
                    )}
                  </div>

                  <div className="bg-slate-950 p-4 rounded-lg font-mono text-xs text-emerald-400 overflow-x-auto max-h-72">
                    <pre>{responseJson}</pre>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
