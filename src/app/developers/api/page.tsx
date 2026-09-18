import { prisma } from "@/lib/prisma";
import { createToken } from "./actions";
import { RevokeButton } from "./RevokeButton";
import { Code2, Key, Shield, Terminal } from "lucide-react";

export default async function DeveloperApiPage() {
  const tokens = await prisma.apiToken.findMany({
    orderBy: { createdAt: "desc" }
  });

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Developer API & Webhooks</h1>
        <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">Manage API keys and integrate external systems via REST.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Token Management */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white dark:bg-slate-900 rounded-lg shadow border border-gray-200 dark:border-slate-800 p-6">
            <h2 className="text-lg font-medium text-gray-900 dark:text-white mb-4 flex items-center">
              <Key className="w-5 h-5 mr-2 text-blue-600" /> Active API Keys
            </h2>
            
            <div className="overflow-x-auto">
              <table className="min-w-full text-sm text-left">
                <thead className="text-gray-500 dark:text-gray-400 border-b pb-2">
                  <tr>
                    <th className="pb-2 font-medium">Application Name</th>
                    <th className="pb-2 font-medium">Token</th>
                    <th className="pb-2 font-medium">Status</th>
                    <th className="pb-2 font-medium">Last Used</th>
                    <th className="pb-2 font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {tokens.length === 0 && (
                    <tr>
                      <td colSpan={5} className="py-4 text-center text-gray-500 dark:text-gray-400">No API keys generated yet.</td>
                    </tr>
                  )}
                  {tokens.map(token => (
                    <tr key={token.id}>
                      <td className="py-3 font-medium text-gray-900 dark:text-white">{token.name}</td>
                      <td className="py-3 font-mono text-xs text-gray-600 bg-gray-50 dark:bg-slate-950 px-2 rounded">
                        {token.isActive ? `${token.token.substring(0, 10)}...${token.token.substring(token.token.length - 4)}` : "••••••••••••"}
                      </td>
                      <td className="py-3">
                        <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${token.isActive ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                          {token.isActive ? 'Active' : 'Revoked'}
                        </span>
                      </td>
                      <td className="py-3 text-gray-500 dark:text-gray-400">
                        {token.lastUsedAt ? token.lastUsedAt.toLocaleDateString() : 'Never'}
                      </td>
                      <td className="py-3">
                        {token.isActive && <RevokeButton id={token.id} />}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <form action={createToken} className="mt-6 flex gap-4">
              <input 
                type="text" 
                name="name" 
                required 
                placeholder="e.g. Biometric Scanner App" 
                className="flex-1 rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm px-4 py-2 border"
              />
              <button type="submit" className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 font-medium text-sm shadow-sm transition-colors">
                Generate New Key
              </button>
            </form>
          </div>
        </div>

        {/* Documentation Sidebar */}
        <div className="space-y-6">
          <div className="bg-slate-900 text-white rounded-lg shadow border border-slate-800 p-6">
            <h2 className="text-lg font-medium mb-4 flex items-center">
              <Terminal className="w-5 h-5 mr-2 text-cyan-400" /> API Endpoints
            </h2>
            <div className="space-y-4 text-sm">
              <div>
                <p className="text-gray-400 font-mono text-xs mb-1">GET /api/v1/hr/employees</p>
                <p className="text-gray-300">Returns a list of all ACTIVE employees.</p>
              </div>
              <div>
                <p className="text-gray-400 font-mono text-xs mb-1">GET /api/v1/projects</p>
                <p className="text-gray-300">Returns all ACTIVE projects and their latest progress metrics.</p>
              </div>
            </div>

            <div className="mt-6 pt-6 border-t border-slate-700">
              <h3 className="font-medium text-sm mb-2 flex items-center">
                <Shield className="w-4 h-4 mr-2 text-cyan-400" /> Authentication
              </h3>
              <p className="text-gray-400 text-xs mb-2">Pass your API key in the Authorization header as a Bearer token.</p>
              <div className="bg-slate-950 p-3 rounded font-mono text-xs text-gray-300 overflow-x-auto">
                curl -H "Authorization: Bearer tnt_abc123" \<br/>
                https://erp.tnt.com/api/v1/projects
              </div>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
