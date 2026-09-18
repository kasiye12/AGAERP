import { Code2, Server, Database, Key } from "lucide-react";

export default function ApiDocsPage() {
  const endpoints = [
    { method: 'GET', path: '/api/v1/projects', desc: 'Retrieve all active projects and budgets.' },
    { method: 'POST', path: '/api/v1/materials/request', desc: 'Create a new material purchase request.' },
    { method: 'GET', path: '/api/v1/hr/employees', desc: 'Sync employee directory with third-party HRIS.' },
    { method: 'POST', path: '/api/v1/finance/journal', desc: 'Post a double-entry journal line.' }
  ];

  return (
    <div>
      <div className="mb-6 border-b border-gray-200 pb-5 flex justify-between items-end">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 mb-2 flex items-center">
            <Code2 className="w-8 h-8 mr-3 text-indigo-600" /> API Developer Portal
          </h1>
          <p className="text-gray-500">Industry-standard REST APIs to facilitate data exchange (GR-GR-002).</p>
        </div>
        <button className="flex items-center justify-center px-4 py-2 bg-indigo-600 text-white rounded shadow-sm hover:bg-indigo-700 font-medium text-sm">
          Generate API Key
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
        <div className="bg-white p-5 rounded-lg shadow border border-gray-100 flex items-start">
          <Server className="w-5 h-5 text-gray-400 mt-0.5 mr-3" />
          <div>
            <h4 className="font-bold text-gray-900 text-sm">Base URL</h4>
            <code className="text-xs text-indigo-600 bg-indigo-50 px-1 py-0.5 rounded mt-1 block">https://erp.tnt.com/api/v1</code>
          </div>
        </div>
        <div className="bg-white p-5 rounded-lg shadow border border-gray-100 flex items-start">
          <Key className="w-5 h-5 text-gray-400 mt-0.5 mr-3" />
          <div>
            <h4 className="font-bold text-gray-900 text-sm">Authentication</h4>
            <p className="text-xs text-gray-500 mt-1">Bearer Token (OAuth 2.0 / AD Integration)</p>
          </div>
        </div>
        <div className="bg-white p-5 rounded-lg shadow border border-gray-100 flex items-start">
          <Database className="w-5 h-5 text-gray-400 mt-0.5 mr-3" />
          <div>
            <h4 className="font-bold text-gray-900 text-sm">Rate Limits</h4>
            <p className="text-xs text-gray-500 mt-1">1000 requests per minute per tenant</p>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-lg shadow border border-gray-200 overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-200 bg-gray-50">
          <h3 className="text-lg font-bold text-gray-900">Available Endpoints</h3>
        </div>
        <ul className="divide-y divide-gray-100">
          {endpoints.map((ep, i) => (
            <li key={i} className="p-6 hover:bg-gray-50">
              <div className="flex items-center mb-2">
                <span className={`px-2 py-1 rounded text-xs font-bold mr-3 ${
                  ep.method === 'GET' ? 'bg-blue-100 text-blue-700' :
                  ep.method === 'POST' ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-700'
                }`}>
                  {ep.method}
                </span>
                <code className="text-sm font-mono text-gray-900">{ep.path}</code>
              </div>
              <p className="text-sm text-gray-600 ml-14">{ep.desc}</p>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
