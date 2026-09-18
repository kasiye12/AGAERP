import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { notFound } from "next/navigation";
import { UserCircle, ShieldAlert, GraduationCap, ArrowRightLeft, CreditCard } from "lucide-react";

export default async function EmployeeFilePage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = await params;
  
  const emp = await prisma.employee.findUnique({
    where: { id: resolvedParams.id },
    include: {
      leaveRequests: true,
      trainingSessions: true,
      performanceReviews: true,
      medicalClaims: true
    }
  });

  if (!emp) notFound();

  return (
    <div>
      <div className="mb-6">
        <Link href={`/hr/directory`} className="text-blue-600 hover:underline text-sm mb-4 inline-block">
          &larr; Back to Directory
        </Link>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Employee Master File</h1>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Profile Summary */}
        <div className="xl:col-span-1 bg-white dark:bg-slate-900 shadow rounded-lg p-6">
          <div className="flex flex-col items-center border-b pb-6 mb-6">
            <UserCircle className="w-24 h-24 text-gray-300 mb-4" />
            <h2 className="text-xl font-bold text-gray-900 dark:text-white">{emp.firstName} {emp.lastName}</h2>
            <p className="text-blue-600 font-medium text-sm">{emp.position}</p>
            <p className="text-gray-500 dark:text-gray-400 text-xs mt-1">{emp.employeeCode} | {emp.department}</p>
            <span className="mt-3 px-3 py-1 bg-green-100 text-green-800 rounded-full text-xs font-bold uppercase tracking-wider">
              {emp.status}
            </span>
          </div>
          
          <h3 className="text-sm font-bold text-gray-900 dark:text-white uppercase tracking-wider mb-4 border-l-4 border-blue-500 pl-2">Personal Data</h3>
          <dl className="space-y-3 text-sm text-gray-600">
            <div className="flex justify-between"><dt className="font-medium text-gray-500 dark:text-gray-400">Gender:</dt><dd>{emp.gender || 'N/A'}</dd></div>
            <div className="flex justify-between"><dt className="font-medium text-gray-500 dark:text-gray-400">Date of Birth:</dt><dd>{emp.dateOfBirth?.toLocaleDateString() || 'N/A'}</dd></div>
            <div className="flex justify-between"><dt className="font-medium text-gray-500 dark:text-gray-400">Marital Status:</dt><dd>{emp.maritalStatus || 'N/A'}</dd></div>
            <div className="flex flex-col mt-2">
              <dt className="font-medium text-gray-500 dark:text-gray-400 mb-1">Emergency Contact:</dt>
              <dd className="bg-red-50 text-red-700 p-2 rounded text-xs">{emp.emergencyContact || 'Not Provided'}</dd>
            </div>
          </dl>
        </div>

        {/* Detailed Records */}
        <div className="xl:col-span-2 space-y-6">
          
          {/* Employment & Payroll */}
          <div className="bg-white dark:bg-slate-900 shadow rounded-lg p-6">
            <h3 className="text-lg font-bold text-gray-900 dark:text-white flex items-center border-b pb-3 mb-4">
              <CreditCard className="w-5 h-5 mr-2 text-blue-500" /> Employment & Payroll
            </h3>
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div><span className="text-gray-500 dark:text-gray-400 block text-xs">Hire Date</span><span className="font-medium">{emp.hireDate.toLocaleDateString()}</span></div>
              <div><span className="text-gray-500 dark:text-gray-400 block text-xs">Employment Type</span><span className="font-medium">{emp.employmentType}</span></div>
              <div><span className="text-gray-500 dark:text-gray-400 block text-xs">Basic Salary</span><span className="font-medium">{Number(emp.basicSalary).toLocaleString()} ETB</span></div>
              <div><span className="text-gray-500 dark:text-gray-400 block text-xs">Grade / Scale</span><span className="font-medium">{emp.grade || '-'} / {emp.scale || '-'}</span></div>
              <div><span className="text-gray-500 dark:text-gray-400 block text-xs">TIN Number</span><span className="font-medium">{emp.tinNumber || '-'}</span></div>
              <div><span className="text-gray-500 dark:text-gray-400 block text-xs">Pension ID</span><span className="font-medium">{emp.pensionId || '-'}</span></div>
              <div className="col-span-2"><span className="text-gray-500 dark:text-gray-400 block text-xs">Bank Account</span><span className="font-medium bg-gray-100 px-2 py-1 rounded inline-block mt-1">{emp.bankAccount || 'No account registered'}</span></div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Education & Qualifications */}
            <div className="bg-white dark:bg-slate-900 shadow rounded-lg p-6">
              <h3 className="text-lg font-bold text-gray-900 dark:text-white flex items-center border-b pb-3 mb-4">
                <GraduationCap className="w-5 h-5 mr-2 text-blue-500" /> Qualifications
              </h3>
              <div className="space-y-3">
                <div>
                  <span className="text-gray-500 dark:text-gray-400 block text-xs">Highest Education</span>
                  <span className="font-medium text-sm text-gray-900 dark:text-white">{emp.educationLevel || 'Not Recorded'}</span>
                </div>
                <div>
                  <span className="text-gray-500 dark:text-gray-400 block text-xs">Field of Study</span>
                  <span className="font-medium text-sm text-gray-900 dark:text-white">{emp.fieldOfStudy || 'Not Recorded'}</span>
                </div>
              </div>
            </div>

            {/* Disciplinary & Transfer History */}
            <div className="bg-white dark:bg-slate-900 shadow rounded-lg p-6">
              <h3 className="text-lg font-bold text-gray-900 dark:text-white flex items-center border-b pb-3 mb-4">
                <ShieldAlert className="w-5 h-5 mr-2 text-red-500" /> HR History
              </h3>
              <ul className="space-y-3 text-sm">
                <li className="flex justify-between items-center p-2 bg-gray-50 dark:bg-slate-950 rounded border border-gray-100">
                  <span className="flex items-center text-gray-700 dark:text-gray-300"><ArrowRightLeft className="w-4 h-4 mr-2" /> Internal Transfers</span>
                  <span className="font-bold bg-blue-100 text-blue-800 px-2 rounded-full">{emp.transferCount}</span>
                </li>
                <li className="flex justify-between items-center p-2 bg-gray-50 dark:bg-slate-950 rounded border border-gray-100">
                  <span className="flex items-center text-gray-700 dark:text-gray-300"><ShieldAlert className="w-4 h-4 mr-2 text-red-500" /> Disciplinary Actions</span>
                  <span className={`font-bold px-2 rounded-full ${emp.disciplinaryCount > 0 ? 'bg-red-100 text-red-800' : 'bg-green-100 text-green-800'}`}>
                    {emp.disciplinaryCount}
                  </span>
                </li>
              </ul>
            </div>
          </div>

        </div>
      </div>
      
      {/* Additional Phase 14 Deep Dive Information */}
      <div className="mt-8 grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white dark:bg-slate-900 shadow rounded-lg p-6">
          <h3 className="text-lg font-bold text-gray-900 dark:text-white border-b pb-3 mb-4">Leave History</h3>
          {emp.leaveRequests.length === 0 ? (
            <p className="text-sm text-gray-500 dark:text-gray-400 italic">No leave requests found.</p>
          ) : (
            <ul className="space-y-3">
              {emp.leaveRequests.map(lr => (
                <li key={lr.id} className="flex justify-between items-center text-sm p-3 bg-gray-50 dark:bg-slate-950 rounded border border-gray-100">
                  <div>
                    <div className="font-bold text-gray-900 dark:text-white">{lr.leaveType}</div>
                    <div className="text-xs text-gray-500 dark:text-gray-400">{lr.startDate.toLocaleDateString()} to {lr.endDate.toLocaleDateString()}</div>
                  </div>
                  <span className={`text-[10px] px-2 py-1 rounded font-bold uppercase ${lr.status === 'APPROVED' ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'}`}>{lr.status}</span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="bg-white dark:bg-slate-900 shadow rounded-lg p-6">
          <h3 className="text-lg font-bold text-gray-900 dark:text-white border-b pb-3 mb-4">Performance Reviews</h3>
          {emp.performanceReviews.length === 0 ? (
            <p className="text-sm text-gray-500 dark:text-gray-400 italic">No performance reviews found.</p>
          ) : (
            <ul className="space-y-3">
              {emp.performanceReviews.map(pr => (
                <li key={pr.id} className="flex flex-col text-sm p-3 bg-gray-50 dark:bg-slate-950 rounded border border-gray-100">
                  <div className="flex justify-between items-center mb-1">
                    <div className="font-bold text-gray-900 dark:text-white">{pr.reviewPeriod}</div>
                    <span className="text-xs bg-indigo-100 text-indigo-800 px-2 py-0.5 rounded font-bold">Score: {Number(pr.score)} / 5</span>
                  </div>
                  <div className="text-xs text-gray-600">{pr.feedback}</div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
