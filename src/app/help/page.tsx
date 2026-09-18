import { BookOpen, Search, Info, HelpCircle, FileText, ChevronRight } from "lucide-react";
import Link from "next/link";

export default function HelpCenterPage() {
  const topics = [
    { title: "Getting Started", desc: "Learn the basics of navigating the TNT ERP.", icon: Info },
    { title: "Project Administration", desc: "How to manage subcontracts and payment certificates.", icon: FileText },
    { title: "Supply Chain", desc: "Requesting and dispatching materials/equipment.", icon: BookOpen },
    { title: "General Service (Health)", desc: "Filing workplace accident claims.", icon: HelpCircle },
  ];

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">Help Center & Documentation</h1>
        <p className="text-gray-500 dark:text-gray-400">Search for standard operating procedures (SOPs) and context-sensitive help (GR-GR-011).</p>
      </div>

      <div className="relative mb-8">
        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
          <Search className="h-5 w-5 text-gray-400" />
        </div>
        <input
          type="text"
          className="block w-full pl-10 pr-3 py-4 border border-gray-300 rounded-lg shadow-sm placeholder-gray-400 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
          placeholder="Search for 'How to approve a Purchase Order'..."
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {topics.map((topic, idx) => (
          <div key={idx} className="bg-white dark:bg-slate-900 rounded-lg shadow border border-gray-200 dark:border-slate-800 p-6 hover:shadow-md transition-shadow cursor-pointer">
            <div className="flex items-start">
              <div className="flex-shrink-0">
                <div className="p-3 bg-blue-50 rounded-lg">
                  <topic.icon className="w-6 h-6 text-blue-600" />
                </div>
              </div>
              <div className="ml-4 flex-1">
                <h3 className="text-lg font-bold text-gray-900 dark:text-white">{topic.title}</h3>
                <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">{topic.desc}</p>
                <div className="mt-4 flex items-center text-sm font-medium text-blue-600">
                  Read Articles <ChevronRight className="w-4 h-4 ml-1" />
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="mt-8 bg-indigo-50 border border-indigo-100 rounded-lg p-6 flex items-start">
        <HelpCircle className="w-6 h-6 text-indigo-600 mr-4 flex-shrink-0" />
        <div>
          <h4 className="text-md font-bold text-gray-900 dark:text-white">Need Administrator Support?</h4>
          <p className="text-sm text-gray-600 mt-1">If you are encountering system errors or need password resets, please contact the IT Helpdesk via your enterprise Active Directory credentials.</p>
        </div>
      </div>
    </div>
  );
}
