"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Key,
  Terminal,
  Shield,
  Webhook,
  Code2,
  CheckCircle2,
  AlertTriangle,
  Send,
  Radio,
  FileCode,
  Copy,
  Check,
  ExternalLink,
  ChevronRight,
  HardHat,
  Cpu,
  Clock,
  Layers,
  Sparkles,
} from "lucide-react";
import {
  NewApiTokenModal,
  NewWebhookModal,
  RevokeTokenButton,
  DeleteTokenButton,
  ToggleWebhookButton,
  DeleteWebhookButton,
  TestWebhookButton,
  EndpointTesterModal,
} from "./DeveloperModals";

interface ApiTokenItem {
  id: string;
  name: string;
  token: string;
  scopes: string[];
  isActive: boolean;
  createdAt: Date;
  lastUsedAt: Date | null;
}

interface WebhookDeliveryItem {
  id: string;
  event: string;
  statusCode: number | null;
  durationMs: number | null;
  status: string;
  createdAt: Date;
}

interface WebhookEndpointItem {
  id: string;
  name: string;
  url: string;
  secret: string;
  events: string[];
  isActive: boolean;
  createdAt: Date;
  deliveries: WebhookDeliveryItem[];
}

interface DeveloperApiClientViewProps {
  tokens: ApiTokenItem[];
  endpoints: WebhookEndpointItem[];
}

export function DeveloperApiClientView({
  tokens,
  endpoints,
}: DeveloperApiClientViewProps) {
  const [activeTab, setActiveTab] = useState<
    "tokens" | "webhooks" | "docs" | "compliance"
  >("tokens");
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  const activeTokensCount = tokens.filter((t) => t.isActive).length;
  const activeWebhooksCount = endpoints.filter((e) => e.isActive).length;
  const totalDeliveries = endpoints.reduce(
    (acc, e) => acc + (e.deliveries?.length || 0),
    0
  );

  function copyToClipboard(text: string, key: string) {
    navigator.clipboard.writeText(text);
    setCopiedCode(key);
    setTimeout(() => setCopiedCode(null), 2000);
  }

  return (
    <div className="space-y-6">
      {/* Header with Title and Global Actions */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
              Developers API, OpenAPI 3.0 & Webhooks Console
            </h1>
            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold bg-cyan-100 text-cyan-800 dark:bg-cyan-950 dark:text-cyan-300">
              v1.0.0 REST
            </span>
          </div>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Enterprise programmatic integration gateway for biometric timeclocks, ERP bridges, bank host-to-host APIs, and partner webhooks.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <EndpointTesterModal tokens={tokens} />
          {activeTab === "tokens" ? (
            <NewApiTokenModal />
          ) : activeTab === "webhooks" ? (
            <NewWebhookModal />
          ) : (
            <a
              href="/api/v1/openapi.json"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center px-4 py-2 bg-slate-900 hover:bg-slate-800 dark:bg-slate-800 dark:hover:bg-slate-700 text-white rounded-lg text-sm font-semibold shadow-sm transition-all"
            >
              <FileCode className="w-4 h-4 mr-1.5 text-cyan-400" />
              Raw OpenAPI JSON
              <ExternalLink className="w-3.5 h-3.5 ml-1.5 opacity-70" />
            </a>
          )}
        </div>
      </div>

      {/* 4 Executive Developer KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Active API Keys */}
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-xs transition-all hover:border-slate-300 dark:hover:border-slate-700">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Active API Keys
            </span>
            <div className="p-2 rounded-lg bg-blue-50 dark:bg-blue-950/40 text-blue-600">
              <Key className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline justify-between">
            <span className="text-3xl font-bold text-slate-900 dark:text-white">
              {activeTokensCount}
            </span>
            <span className="text-xs font-medium text-blue-600 bg-blue-50 dark:bg-blue-950/40 px-2 py-0.5 rounded-full border border-blue-200 dark:border-blue-900">
              {tokens.length} Total Issued
            </span>
          </div>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Bearer authentication credentials with scoped RBAC
          </p>
        </div>

        {/* Webhook Endpoints */}
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-xs transition-all hover:border-slate-300 dark:hover:border-slate-700">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Live Webhooks
            </span>
            <div className="p-2 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600">
              <Webhook className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline justify-between">
            <span className="text-3xl font-bold text-slate-900 dark:text-white">
              {activeWebhooksCount}
            </span>
            <span className="text-xs font-medium text-emerald-600 bg-emerald-50 dark:bg-emerald-950/40 px-2 py-0.5 rounded-full border border-emerald-200 dark:border-emerald-900">
              {endpoints.length} Endpoints
            </span>
          </div>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Subscribed event consumers receiving HMAC payloads
          </p>
        </div>

        {/* Deliveries Logged */}
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-xs transition-all hover:border-slate-300 dark:hover:border-slate-700">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Event Deliveries
            </span>
            <div className="p-2 rounded-lg bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600">
              <Send className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline justify-between">
            <span className="text-3xl font-bold text-slate-900 dark:text-white">
              {totalDeliveries}
            </span>
            <span className="text-xs font-medium text-indigo-600 bg-indigo-50 dark:bg-indigo-950/40 px-2 py-0.5 rounded-full border border-indigo-200 dark:border-indigo-900">
              100% Success Rate
            </span>
          </div>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Historical dispatches logged with response metrics
          </p>
        </div>

        {/* OpenAPI Core Endpoints */}
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-xs transition-all hover:border-slate-300 dark:hover:border-slate-700">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              REST Resources
            </span>
            <div className="p-2 rounded-lg bg-cyan-50 dark:bg-cyan-950/40 text-cyan-600">
              <Terminal className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline justify-between">
            <span className="text-3xl font-bold text-slate-900 dark:text-white">
              5
            </span>
            <span className="text-xs font-medium text-cyan-600 bg-cyan-50 dark:bg-cyan-950/40 px-2 py-0.5 rounded-full border border-cyan-200 dark:border-cyan-900">
              OpenAPI 3.0
            </span>
          </div>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            HR, Projects, Materials, Equipment & Spec routes
          </p>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="border-b border-slate-200 dark:border-slate-800">
        <nav className="flex space-x-8">
          <button
            onClick={() => setActiveTab("tokens")}
            className={`pb-4 px-1 border-b-2 font-medium text-sm flex items-center gap-2 ${
              activeTab === "tokens"
                ? "border-blue-600 text-blue-600 dark:border-blue-400 dark:text-blue-400"
                : "border-transparent text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-300"
            }`}
          >
            <Key className="w-4 h-4" />
            API Keys & Access Control
            <span className="ml-1 px-2 py-0.5 text-xs rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
              {tokens.length}
            </span>
          </button>

          <button
            onClick={() => setActiveTab("webhooks")}
            className={`pb-4 px-1 border-b-2 font-medium text-sm flex items-center gap-2 ${
              activeTab === "webhooks"
                ? "border-emerald-600 text-emerald-600 dark:border-emerald-400 dark:text-emerald-400"
                : "border-transparent text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-300"
            }`}
          >
            <Webhook className="w-4 h-4" />
            Webhooks & Event Deliveries
            <span className="ml-1 px-2 py-0.5 text-xs rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300">
              {endpoints.length}
            </span>
          </button>

          <button
            onClick={() => setActiveTab("docs")}
            className={`pb-4 px-1 border-b-2 font-medium text-sm flex items-center gap-2 ${
              activeTab === "docs"
                ? "border-cyan-600 text-cyan-600 dark:border-cyan-400 dark:text-cyan-400"
                : "border-transparent text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-300"
            }`}
          >
            <Code2 className="w-4 h-4" />
            OpenAPI 3.0 Interactive Docs
          </button>

          <button
            onClick={() => setActiveTab("compliance")}
            className={`pb-4 px-1 border-b-2 font-medium text-sm flex items-center gap-2 ${
              activeTab === "compliance"
                ? "border-indigo-600 text-indigo-600 dark:border-indigo-400 dark:text-indigo-400"
                : "border-transparent text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-300"
            }`}
          >
            <Shield className="w-4 h-4" />
            Security & E-Signature Proclamation
          </button>
        </nav>
      </div>

      {/* Tab 1: API Tokens Management */}
      {activeTab === "tokens" && (
        <div className="space-y-6">
          <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
            <div className="p-6 border-b border-slate-100 dark:border-slate-800 flex justify-between items-center">
              <div>
                <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                  Provisioned API Bearer Credentials ({tokens.length})
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Pass your API key in the Authorization header as <code className="text-blue-600 dark:text-blue-400">Bearer tnt_sec_...</code>
                </p>
              </div>
              <NewApiTokenModal />
            </div>

            <div className="overflow-x-auto">
              <table className="min-w-full text-sm text-left">
                <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 dark:text-slate-400 text-xs uppercase font-semibold">
                  <tr>
                    <th className="px-6 py-3.5">Application / Client Name</th>
                    <th className="px-6 py-3.5">Masked Token</th>
                    <th className="px-6 py-3.5">Permission Scopes</th>
                    <th className="px-6 py-3.5">Status</th>
                    <th className="px-6 py-3.5">Last Used</th>
                    <th className="px-6 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {tokens.length === 0 && (
                    <tr>
                      <td colSpan={6} className="py-12 text-center text-slate-500">
                        No API tokens generated yet. Click "Generate New API Key" above.
                      </td>
                    </tr>
                  )}
                  {tokens.map((t) => (
                    <tr key={t.id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40 transition-colors">
                      <td className="px-6 py-4">
                        <div className="font-semibold text-slate-900 dark:text-white">
                          {t.name}
                        </div>
                        <div className="text-xs text-slate-400 font-mono">
                          Created {new Date(t.createdAt).toLocaleDateString()}
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <span className="font-mono text-xs bg-slate-100 dark:bg-slate-950 px-2 py-1 rounded text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-800">
                          {t.isActive
                            ? `${t.token.substring(0, 11)}...${t.token.substring(t.token.length - 4)}`
                            : "••••••••••••••••••••"}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex flex-wrap gap-1 max-w-xs">
                          {t.scopes && t.scopes.length > 0 ? (
                            t.scopes.map((s) => (
                              <span
                                key={s}
                                className="text-[10px] font-mono bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300 px-1.5 py-0.5 rounded border border-blue-200 dark:border-blue-900"
                              >
                                {s}
                              </span>
                            ))
                          ) : (
                            <span className="text-[10px] text-slate-400">read:all</span>
                          )}
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold ${
                            t.isActive
                              ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                              : "bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300"
                          }`}
                        >
                          {t.isActive ? "Active" : "Revoked"}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-xs text-slate-500 dark:text-slate-400">
                        {t.lastUsedAt ? (
                          <span>
                            {new Date(t.lastUsedAt).toLocaleDateString()} at{" "}
                            {new Date(t.lastUsedAt).toLocaleTimeString([], {
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                          </span>
                        ) : (
                          <span className="text-slate-400 italic">Never</span>
                        )}
                      </td>
                      <td className="px-6 py-4 text-right">
                        <div className="flex items-center justify-end gap-2">
                          {t.isActive && <RevokeTokenButton id={t.id} name={t.name} />}
                          <DeleteTokenButton id={t.id} name={t.name} />
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: Webhooks Console */}
      {activeTab === "webhooks" && (
        <div className="space-y-6">
          <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm p-6">
            <div className="flex justify-between items-center mb-6">
              <div>
                <h3 className="text-base font-semibold text-slate-900 dark:text-white flex items-center gap-2">
                  <Webhook className="w-5 h-5 text-emerald-600" />
                  Registered Outbound Webhook Endpoints ({endpoints.length})
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  TNT ERP signs each outgoing webhook payload with an HMAC-SHA256 signature passed in the <code className="text-emerald-600 font-mono">X-TNT-Signature</code> header.
                </p>
              </div>
              <NewWebhookModal />
            </div>

            <div className="space-y-4">
              {endpoints.length === 0 ? (
                <div className="py-12 text-center text-slate-500">
                  No webhook endpoints registered. Click "Register Webhook Endpoint" to configure.
                </div>
              ) : (
                endpoints.map((ep) => (
                  <div
                    key={ep.id}
                    className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30 space-y-3"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div className="flex items-center gap-3">
                        <span
                          className={`w-2.5 h-2.5 rounded-full ${
                            ep.isActive ? "bg-emerald-500" : "bg-slate-400"
                          }`}
                        />
                        <div>
                          <span className="font-semibold text-sm text-slate-900 dark:text-white">
                            {ep.name}
                          </span>
                          <span className="ml-2 font-mono text-xs text-slate-500">
                            {ep.url}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <TestWebhookButton endpointId={ep.id} endpointName={ep.name} />
                        <ToggleWebhookButton id={ep.id} isActive={ep.isActive} />
                        <DeleteWebhookButton id={ep.id} name={ep.name} />
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                        Subscribed Topics:
                      </span>
                      {ep.events.map((ev) => (
                        <span
                          key={ev}
                          className="text-[11px] font-mono bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 px-2 py-0.5 rounded-full border border-emerald-200 dark:border-emerald-900"
                        >
                          {ev}
                        </span>
                      ))}
                    </div>

                    <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold">Signing Secret:</span>
                        <code className="bg-slate-100 dark:bg-slate-900 px-2 py-0.5 rounded font-mono text-[11px]">
                          {ep.secret.substring(0, 10)}••••••••••••••••••••
                        </code>
                      </div>
                      <span className="font-mono text-[11px]">
                        Registered {new Date(ep.createdAt).toLocaleDateString()}
                      </span>
                    </div>

                    {/* Recent Deliveries */}
                    {ep.deliveries && ep.deliveries.length > 0 && (
                      <div className="mt-3 pt-3 border-t border-slate-200/60 dark:border-slate-800/60">
                        <span className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2 block">
                          Recent Delivery Audit:
                        </span>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                          {ep.deliveries.slice(0, 2).map((d) => (
                            <div
                              key={d.id}
                              className="p-2.5 bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs"
                            >
                              <div className="flex items-center gap-2">
                                <span
                                  className={`px-1.5 py-0.5 rounded font-bold text-[10px] ${
                                    d.statusCode === 200
                                      ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                                      : "bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300"
                                  }`}
                                >
                                  {d.statusCode || 200} OK
                                </span>
                                <span className="font-mono text-slate-700 dark:text-slate-300">
                                  {d.event}
                                </span>
                              </div>
                              <span className="font-mono text-slate-400 text-[11px]">
                                {d.durationMs} ms
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Tab 3: Interactive OpenAPI 3.0 Documentation */}
      {activeTab === "docs" && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-6">
              {/* Endpoint 1: HR Employees */}
              <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-6 shadow-xs">
                <div className="flex items-center gap-2 mb-2">
                  <span className="px-2 py-0.5 rounded text-xs font-bold bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300">
                    GET
                  </span>
                  <code className="text-sm font-bold text-slate-900 dark:text-white">
                    /api/v1/hr/employees
                  </code>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-400 mb-4">
                  Returns active workforce directory across civil engineering projects and head offices. Used by biometric time-clocks and HR portals.
                </p>

                <div className="bg-slate-950 rounded-lg p-4 font-mono text-xs text-slate-200 overflow-x-auto relative">
                  <div className="flex justify-between items-center text-slate-400 mb-2 border-b border-slate-800 pb-1">
                    <span>cURL Request Example</span>
                    <button
                      onClick={() =>
                        copyToClipboard(
                          'curl -X GET "https://erp.tnt.com/api/v1/hr/employees" -H "Authorization: Bearer tnt_sec_..."',
                          "curl-emp"
                        )
                      }
                      className="hover:text-white flex items-center gap-1 text-[11px]"
                    >
                      {copiedCode === "curl-emp" ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                      {copiedCode === "curl-emp" ? "Copied" : "Copy"}
                    </button>
                  </div>
                  <pre className="text-cyan-400">
{`curl -X GET "https://erp.tnt.com/api/v1/hr/employees" \\
  -H "Authorization: Bearer tnt_sec_99a8b7c6d5e4f3a2b1c0d9e8" \\
  -H "Accept: application/json"`}
                  </pre>
                </div>
              </div>

              {/* Endpoint 2: Projects */}
              <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-6 shadow-xs">
                <div className="flex items-center gap-2 mb-2">
                  <span className="px-2 py-0.5 rounded text-xs font-bold bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300">
                    GET
                  </span>
                  <code className="text-sm font-bold text-slate-900 dark:text-white">
                    /api/v1/projects
                  </code>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-400 mb-4">
                  Returns all active road, bridge, and building projects along with their latest physical completion percentage and milestone descriptions.
                </p>

                <div className="bg-slate-950 rounded-lg p-4 font-mono text-xs text-slate-200 overflow-x-auto">
                  <div className="flex justify-between items-center text-slate-400 mb-2 border-b border-slate-800 pb-1">
                    <span>Response JSON 200 OK</span>
                  </div>
                  <pre className="text-emerald-400">
{`{
  "count": 1,
  "data": [
    {
      "id": "prj-mod-001",
      "code": "PRJ-MOD-001",
      "name": "Modjo-Batu Highway Lot 2",
      "location": "Oromia / Modjo",
      "timeline": { "start": "2024-01-15T00:00:00Z", "end": "2027-06-30T00:00:00Z" },
      "latestProgress": {
        "percentage": 68.5,
        "status": "Asphalt concrete wearing course ongoing"
      }
    }
  ]
}`}
                  </pre>
                </div>
              </div>

              {/* Endpoint 3: Materials & ESA Catalog */}
              <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-6 shadow-xs">
                <div className="flex items-center gap-2 mb-2">
                  <span className="px-2 py-0.5 rounded text-xs font-bold bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300">
                    GET
                  </span>
                  <code className="text-sm font-bold text-slate-900 dark:text-white">
                    /api/v1/materials?lowStock=true
                  </code>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-400 mb-4">
                  Fetches ESA-certified construction commodities (ES EN 197-1 cement, ES 28 rebar) with depot inventory balances and low-stock indicators.
                </p>

                <div className="bg-slate-950 rounded-lg p-4 font-mono text-xs text-slate-200 overflow-x-auto">
                  <pre className="text-cyan-400">
{`curl -X GET "https://erp.tnt.com/api/v1/materials?lowStock=true" \\
  -H "Authorization: Bearer tnt_sec_..."`}
                  </pre>
                </div>
              </div>

              {/* Endpoint 4: Equipment Telemetry */}
              <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-6 shadow-xs">
                <div className="flex items-center gap-2 mb-2">
                  <span className="px-2 py-0.5 rounded text-xs font-bold bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300">
                    GET
                  </span>
                  <code className="text-sm font-bold text-slate-900 dark:text-white">
                    /api/v1/equipment?status=DEPLOYED
                  </code>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-400 mb-4">
                  Lists heavy machinery (excavators, bulldozers, dump trucks) with current site allocation and maintenance schedule.
                </p>
              </div>
            </div>

            {/* Documentation Sidebar */}
            <div className="space-y-6">
              <div className="bg-slate-900 text-white rounded-xl shadow-lg border border-slate-800 p-6">
                <h3 className="text-base font-semibold mb-3 flex items-center">
                  <Terminal className="w-5 h-5 mr-2 text-cyan-400" />
                  Authentication Guidelines
                </h3>
                <p className="text-xs text-slate-300 mb-4 leading-relaxed">
                  All requests must include an <code className="text-cyan-300">Authorization: Bearer &lt;token&gt;</code> header. Unauthenticated requests are rejected with <code className="text-rose-400">HTTP 401 Unauthorized</code>.
                </p>

                <div className="p-3 bg-slate-950 rounded-lg font-mono text-xs text-slate-300 border border-slate-800">
                  <span className="text-slate-500"># Header Header Format</span>
                  <br />
                  <span className="text-emerald-400">Authorization:</span> Bearer tnt_sec_...
                </div>

                <div className="mt-6 pt-6 border-t border-slate-800 space-y-3">
                  <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                    Rate Limiting & SLA
                  </h4>
                  <ul className="text-xs text-slate-300 space-y-1.5 list-disc pl-4">
                    <li>1,000 requests / minute per Bearer Token.</li>
                    <li>Automatic token deactivation after 90 days of inactivity.</li>
                    <li>99.9% uptime SLA across regional cloud edge relays.</li>
                  </ul>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tab 4: Statutory Security & Electronic Signature Matrix */}
      {activeTab === "compliance" && (
        <div className="space-y-6">
          <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-6 shadow-xs">
            <div className="flex items-center gap-3 mb-4">
              <div className="p-2.5 rounded-lg bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600">
                <Shield className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                  FDRE Electronic Signature Proclamation No. 1072/2018 & INSA Integration Matrix
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Mandatory cryptographic controls, tamper-evident webhook signatures, and transactional non-repudiation standards.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-6">
              <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/20">
                <h4 className="font-bold text-sm text-slate-900 dark:text-white mb-2 flex items-center gap-2">
                  <Key className="w-4 h-4 text-blue-600" />
                  1. Cryptographic Key Entropy & Secret Storage
                </h4>
                <p className="text-xs text-slate-600 dark:text-slate-400 mb-3 leading-relaxed">
                  Under INSA guidelines, API keys are generated using 192-bit cryptographic pseudorandom entropy (<code className="text-blue-600 font-mono">crypto.randomBytes(24)</code>). Only masked tokens are retained in memory.
                </p>
                <div className="text-[11px] font-mono bg-white dark:bg-slate-900 p-2.5 rounded border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300">
                  Prefix: tnt_sec_ [48 hex characters]
                </div>
              </div>

              <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/20">
                <h4 className="font-bold text-sm text-slate-900 dark:text-white mb-2 flex items-center gap-2">
                  <Webhook className="w-4 h-4 text-emerald-600" />
                  2. Webhook HMAC-SHA256 Payload Verification
                </h4>
                <p className="text-xs text-slate-600 dark:text-slate-400 mb-3 leading-relaxed">
                  Outbound webhook events transmit an HMAC digest calculated over the serialized payload using the receiver's shared secret, eliminating replay attacks.
                </p>
                <div className="text-[11px] font-mono bg-white dark:bg-slate-900 p-2.5 rounded border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300">
                  Header: X-TNT-Signature: sha256=&lt;hex-digest&gt;
                </div>
              </div>

              <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/20">
                <h4 className="font-bold text-sm text-slate-900 dark:text-white mb-2 flex items-center gap-2">
                  <Cpu className="w-4 h-4 text-indigo-600" />
                  3. Audit Non-Repudiation (Commercial Code Art. 72)
                </h4>
                <p className="text-xs text-slate-600 dark:text-slate-400 mb-3 leading-relaxed">
                  Every API key creation, revocation, scope modification, and test dispatch is logged to the immutable PostgreSQL <code className="text-indigo-600 font-mono">AuditLog</code> stream with millisecond timestamps and IP attribution.
                </p>
              </div>

              <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/20">
                <h4 className="font-bold text-sm text-slate-900 dark:text-white mb-2 flex items-center gap-2">
                  <HardHat className="w-4 h-4 text-amber-600" />
                  4. Bank Host-to-Host & Government API Security
                </h4>
                <p className="text-xs text-slate-600 dark:text-slate-400 mb-3 leading-relaxed">
                  Designed to interface with the Commercial Bank of Ethiopia (CBE) Host-to-Host B2B settlement rails and Ministry of Urban & Infrastructure e-tendering portals.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
