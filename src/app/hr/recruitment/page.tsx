import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { Briefcase, Users, MapPin, Clock } from "lucide-react";

export default async function RecruitmentPage() {
  const postings = await prisma.jobPosting.findMany({
    include: { applicants: true },
    orderBy: { postedDate: 'desc' }
  });

  return (
    <div>
      <div className="mb-6 flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Recruitment & Hiring</h1>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">Manage job postings and track applicants.</p>
        </div>
        <button className="flex items-center justify-center p-3 bg-blue-600 text-white rounded-lg shadow-sm hover:bg-blue-700 font-medium text-sm">
          + New Job Posting
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {postings.length === 0 ? (
          <div className="col-span-full p-8 text-center text-gray-500 dark:text-gray-400 bg-white dark:bg-slate-900 rounded-lg shadow border border-gray-200 dark:border-slate-800">No job postings found.</div>
        ) : postings.map(job => (
          <div key={job.id} className="bg-white dark:bg-slate-900 rounded-lg shadow border border-gray-200 dark:border-slate-800 p-6 flex flex-col">
            <div className="flex justify-between items-start mb-4">
              <div>
                <h3 className="text-lg font-bold text-gray-900 dark:text-white">{job.title}</h3>
                <div className="flex items-center text-xs text-gray-500 dark:text-gray-400 mt-1 space-x-3">
                  <span className="flex items-center"><Briefcase className="w-3 h-3 mr-1" /> {job.department}</span>
                  <span className="flex items-center"><MapPin className="w-3 h-3 mr-1" /> {job.location}</span>
                </div>
              </div>
              <span className={`px-2 py-1 rounded text-[10px] font-bold uppercase tracking-wider ${
                job.status === 'OPEN' ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-700 dark:text-gray-300'
              }`}>
                {job.status}
              </span>
            </div>
            
            <p className="text-sm text-gray-600 line-clamp-2 mb-4">{job.description}</p>
            
            <div className="mt-auto border-t border-gray-100 pt-4 flex justify-between items-center">
              <div className="flex items-center text-sm font-medium text-indigo-600">
                <Users className="w-4 h-4 mr-1.5" /> {job.applicants.length} Applicants
              </div>
              <div className="text-xs text-gray-400 flex items-center">
                <Clock className="w-3 h-3 mr-1" /> Posted {job.postedDate.toLocaleDateString()}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
