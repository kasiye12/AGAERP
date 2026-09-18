import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { submitRequest } from "../actions";

export default async function NewMaterialRequestPage() {
  const projects = await prisma.project.findMany({
    where: { status: 'ACTIVE' },
    orderBy: { name: 'asc' }
  });

  const materials = await prisma.materialItem.findMany({
    orderBy: { name: 'asc' }
  });

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">New Material Request</h1>
      </div>

      <div className="bg-white dark:bg-slate-900 shadow rounded-lg p-6 max-w-3xl">
        {/* We use a simple client-side JS snippet to inject the JSON array into a hidden field before submit */}
        <form action={submitRequest} className="space-y-6" id="requestForm">
          
          <div>
            <label htmlFor="projectId" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Project</label>
            <div className="mt-1">
              <select id="projectId" name="projectId" required
                className="shadow-sm focus:ring-blue-500 focus:border-blue-500 block w-full sm:text-sm border-gray-300 rounded-md px-3 py-2 border">
                <option value="">-- Select Project --</option>
                {projects.map(p => (
                  <option key={p.id} value={p.id}>{p.name} ({p.code})</option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Requested Items</label>
            
            {/* Extremely simple MVP fallback: Just requesting one item for now, robust multi-item needs a client component */}
            <div className="flex gap-4 items-center mb-4">
              <div className="flex-1">
                <select id="materialId" name="materialId" className="shadow-sm focus:ring-blue-500 focus:border-blue-500 block w-full sm:text-sm border-gray-300 rounded-md px-3 py-2 border">
                  {materials.map(m => (
                    <option key={m.id} value={m.id}>{m.name} ({m.uom})</option>
                  ))}
                </select>
              </div>
              <div className="w-32">
                <input type="number" id="quantity" name="quantity" defaultValue={1} min={1} step="0.01" className="shadow-sm focus:ring-blue-500 focus:border-blue-500 block w-full sm:text-sm border-gray-300 rounded-md px-3 py-2 border" placeholder="Qty" />
              </div>
            </div>
          </div>

          <div className="flex justify-end space-x-3">
            <Link href="/materials/requests" className="bg-white dark:bg-slate-900 py-2 px-4 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:bg-slate-950">
              Cancel
            </Link>
            <button type="submit" className="bg-blue-600 border border-transparent rounded-md shadow-sm py-2 px-4 inline-flex justify-center text-sm font-medium text-white hover:bg-blue-700">
              Submit Request
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
