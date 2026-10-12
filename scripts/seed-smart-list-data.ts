import { prisma } from "../src/lib/prisma";

export async function seedSmartListData() {
  console.log("🚀 Starting Axolon ERP Smart List Data Seed...");

  const abebe = await prisma.user.findFirst({ where: { username: "abebe" } });
  const tariku = await prisma.user.findFirst({ where: { username: "tariku" } });
  const ermias = await prisma.user.findFirst({ where: { username: "ermias" } });
  const defaultManagerId = abebe?.id || tariku?.id || ermias?.id;

  // 24 Canonical Axolon Smart List Projects (Page 1 = 1 to 10 from user screenshot)
  const smartListProjects = [
    {
      code: "PRJ-AXL-001",
      name: "Head Office Building",
      category: "Commercial Building",
      client: "ABC Construction",
      location: "Addis Ababa",
      startDate: new Date("2025-03-01"),
      endDate: new Date("2026-12-31"),
      progress: 82,
      statusBadge: "On Track",
      budget: 250000000,
      actualCost: 198450000,
      managerId: abebe?.id || defaultManagerId,
    },
    {
      code: "PRJ-AXL-002",
      name: "Residential Complex",
      category: "Residential Building",
      client: "Sunrise PLC",
      location: "Bole, Addis Ababa",
      startDate: new Date("2025-06-15"),
      endDate: new Date("2027-03-30"),
      progress: 64,
      statusBadge: "At Risk",
      budget: 180000000,
      actualCost: 129430000,
      managerId: tariku?.id || defaultManagerId,
    },
    {
      code: "PRJ-AXL-003",
      name: "Road Infrastructure",
      category: "Road Construction",
      client: "City Roads Authority",
      location: "Debre Zeit",
      startDate: new Date("2025-01-10"),
      endDate: new Date("2026-08-15"),
      progress: 47,
      statusBadge: "Delayed",
      budget: 320000000,
      actualCost: 215670000,
      managerId: ermias?.id || defaultManagerId,
    },
    {
      code: "PRJ-AXL-004",
      name: "Commercial Center",
      category: "Commercial Building",
      client: "Galaxy Real Estate",
      location: "Mekelle",
      startDate: new Date("2025-04-05"),
      endDate: new Date("2026-10-20"),
      progress: 71,
      statusBadge: "On Track",
      budget: 210000000,
      actualCost: 148920000,
      managerId: abebe?.id || defaultManagerId,
    },
    {
      code: "PRJ-AXL-005",
      name: "Warehouse Facility",
      category: "Industrial Building",
      client: "Tigist Trading",
      location: "Hawassa",
      startDate: new Date("2025-07-12"),
      endDate: new Date("2026-11-30"),
      progress: 39,
      statusBadge: "At Risk",
      budget: 150000000,
      actualCost: 92450000,
      managerId: tariku?.id || defaultManagerId,
    },
    {
      code: "PRJ-AXL-006",
      name: "School Construction",
      category: "Educational Building",
      client: "Federal Ministry of Education",
      location: "Adama",
      startDate: new Date("2025-02-20"),
      endDate: new Date("2026-09-25"),
      progress: 76,
      statusBadge: "On Track",
      budget: 120000000,
      actualCost: 87230000,
      managerId: abebe?.id || defaultManagerId,
    },
    {
      code: "PRJ-AXL-007",
      name: "Hospital Building",
      category: "Healthcare Facility",
      client: "Ministry of Health",
      location: "Dire Dawa",
      startDate: new Date("2025-05-18"),
      endDate: new Date("2027-02-10"),
      progress: 58,
      statusBadge: "On Track",
      budget: 280000000,
      actualCost: 162800000,
      managerId: tariku?.id || defaultManagerId,
    },
    {
      code: "PRJ-AXL-008",
      name: "Bridge Construction",
      category: "Infrastructure",
      client: "Transport Authority",
      location: "Jimma",
      startDate: new Date("2025-03-22"),
      endDate: new Date("2026-12-05"),
      progress: 33,
      statusBadge: "Delayed",
      budget: 190000000,
      actualCost: 98760000,
      managerId: ermias?.id || defaultManagerId,
    },
    {
      code: "PRJ-AXL-009",
      name: "Office Complex",
      category: "Commercial Building",
      client: "Abay Bank",
      location: "Bahir Dar",
      startDate: new Date("2025-06-01"),
      endDate: new Date("2027-01-15"),
      progress: 49,
      statusBadge: "At Risk",
      budget: 240000000,
      actualCost: 142630000,
      managerId: abebe?.id || defaultManagerId,
    },
    {
      code: "PRJ-AXL-010",
      name: "Water Treatment Plant",
      category: "Utility Infrastructure",
      client: "Water & Sewerage",
      location: "Kombolcha",
      startDate: new Date("2025-04-18"),
      endDate: new Date("2026-11-30"),
      progress: 62,
      statusBadge: "On Track",
      budget: 175000000,
      actualCost: 114220000,
      managerId: tariku?.id || defaultManagerId,
    },
    // Page 2 & 3: Additional 14 Projects to reach 24 Total Projects
    {
      code: "PRJ-AXL-011",
      name: "Corridor Transit Hub",
      category: "Civil Transit",
      client: "City Roads Authority (AACRA)",
      location: "Megenagna, Addis Ababa",
      startDate: new Date("2025-01-15"),
      endDate: new Date("2026-07-20"),
      progress: 88,
      statusBadge: "On Track",
      budget: 215000000,
      actualCost: 185000000,
      managerId: abebe?.id || defaultManagerId,
    },
    {
      code: "PRJ-AXL-012",
      name: "Industrial Park Logistics Sheds",
      category: "Steel Structure",
      client: "Ethiopian Investment Commission",
      location: "Kilinto, Addis Ababa",
      startDate: new Date("2025-02-01"),
      endDate: new Date("2026-09-30"),
      progress: 91,
      statusBadge: "On Track",
      budget: 310000000,
      actualCost: 280000000,
      managerId: tariku?.id || defaultManagerId,
    },
    {
      code: "PRJ-AXL-013",
      name: "Airport Terminal Annex",
      category: "Aviation Facility",
      client: "Ethiopian Airlines Group",
      location: "Bole International Airport",
      startDate: new Date("2025-03-10"),
      endDate: new Date("2027-01-20"),
      progress: 85,
      statusBadge: "On Track",
      budget: 450000000,
      actualCost: 385000000,
      managerId: ermias?.id || defaultManagerId,
    },
    {
      code: "PRJ-AXL-014",
      name: "University Dormitory Block",
      category: "Institutional",
      client: "Ministry of Education",
      location: "Debre Birhan",
      startDate: new Date("2025-04-12"),
      endDate: new Date("2026-10-15"),
      progress: 72,
      statusBadge: "On Track",
      budget: 165000000,
      actualCost: 120000000,
      managerId: abebe?.id || defaultManagerId,
    },
    {
      code: "PRJ-AXL-015",
      name: "High-Voltage Substation Civil Works",
      category: "Power Utility",
      client: "Ethiopian Electric Utility",
      location: "Sebeta",
      startDate: new Date("2025-05-05"),
      endDate: new Date("2026-08-30"),
      progress: 81,
      statusBadge: "On Track",
      budget: 140000000,
      actualCost: 115000000,
      managerId: tariku?.id || defaultManagerId,
    },
    {
      code: "PRJ-AXL-016",
      name: "Dry Port Logistics Container Yard",
      category: "Heavy Freight",
      client: "ESLSE Shipping & Logistics",
      location: "Modjo",
      startDate: new Date("2025-02-18"),
      endDate: new Date("2026-11-15"),
      progress: 88,
      statusBadge: "On Track",
      budget: 290000000,
      actualCost: 255000000,
      managerId: ermias?.id || defaultManagerId,
    },
    {
      code: "PRJ-AXL-017",
      name: "Regional Stadium Grandstand Expansion",
      category: "Sports Civil Works",
      client: "Ministry of Culture & Sport",
      location: "Hawassa",
      startDate: new Date("2025-06-01"),
      endDate: new Date("2026-12-20"),
      progress: 74,
      statusBadge: "On Track",
      budget: 175000000,
      actualCost: 130000000,
      managerId: abebe?.id || defaultManagerId,
    },
    {
      code: "PRJ-AXL-018",
      name: "Pharmaceutical Formulation Plant",
      category: "Industrial Cleanrooms",
      client: "Cadila Pharmaceuticals JV",
      location: "Sandafa",
      startDate: new Date("2025-03-15"),
      endDate: new Date("2026-10-31"),
      progress: 80,
      statusBadge: "On Track",
      budget: 260000000,
      actualCost: 210000000,
      managerId: tariku?.id || defaultManagerId,
    },
    {
      code: "PRJ-AXL-019",
      name: "Expressway Toll Plaza Canopies",
      category: "Highways & Tollways",
      client: "Ethiopian Roads Administration",
      location: "Adama-Awash Expressway",
      startDate: new Date("2025-04-01"),
      endDate: new Date("2026-09-15"),
      progress: 77,
      statusBadge: "On Track",
      budget: 195000000,
      actualCost: 150000000,
      managerId: ermias?.id || defaultManagerId,
    },
    {
      code: "PRJ-AXL-020",
      name: "Agro-Processing Grain Silos Center",
      category: "Agricultural Storage",
      client: "Ministry of Agriculture",
      location: "Bure",
      startDate: new Date("2025-05-20"),
      endDate: new Date("2026-12-10"),
      progress: 75,
      statusBadge: "On Track",
      budget: 155000000,
      actualCost: 118000000,
      managerId: abebe?.id || defaultManagerId,
    },
    {
      code: "PRJ-AXL-021",
      name: "Hydropower Tailrace Tunnel Lining",
      category: "Energy & Tunnels",
      client: "Ethiopian Electric Power",
      location: "Gibe River Basin",
      startDate: new Date("2025-01-25"),
      endDate: new Date("2027-04-15"),
      progress: 55,
      statusBadge: "At Risk",
      budget: 380000000,
      actualCost: 290000000,
      managerId: tariku?.id || defaultManagerId,
    },
    {
      code: "PRJ-AXL-022",
      name: "Railway Marshalling Freight Yard",
      category: "Rail Transport",
      client: "Ethiopian Railway Corporation",
      location: "Indode",
      startDate: new Date("2025-03-05"),
      endDate: new Date("2026-11-25"),
      progress: 52,
      statusBadge: "At Risk",
      budget: 225000000,
      actualCost: 160000000,
      managerId: ermias?.id || defaultManagerId,
    },
    {
      code: "PRJ-AXL-023",
      name: "Cement Plant Clinker Silos",
      category: "Heavy Industrial",
      client: "Derba Cement JV",
      location: "Mugher",
      startDate: new Date("2025-02-15"),
      endDate: new Date("2026-10-10"),
      progress: 41,
      statusBadge: "Delayed",
      budget: 340000000,
      actualCost: 240000000,
      managerId: abebe?.id || defaultManagerId,
    },
    {
      code: "PRJ-AXL-024",
      name: "River Flood Defense Embankment",
      category: "Hydraulic Engineering",
      client: "Addis Ababa Water Basin Authority",
      location: "Akaki River",
      startDate: new Date("2025-04-10"),
      endDate: new Date("2026-08-20"),
      progress: 38,
      statusBadge: "Delayed",
      budget: 130000000,
      actualCost: 95000000,
      managerId: tariku?.id || defaultManagerId,
    },
  ];

  for (const item of smartListProjects) {
    // Upsert project
    const project = await prisma.project.upsert({
      where: { code: item.code },
      update: {
        name: item.name,
        description: item.category,
        location: item.location,
        status: "ACTIVE",
        startDate: item.startDate,
        endDate: item.endDate,
        budget: item.budget,
        managerId: item.managerId,
      },
      create: {
        code: item.code,
        name: item.name,
        description: item.category,
        location: item.location,
        status: "ACTIVE",
        startDate: item.startDate,
        endDate: item.endDate,
        budget: item.budget,
        managerId: item.managerId,
      },
    });

    // Upsert prime contract
    const contractNo = `CON-${item.code.replace("PRJ-", "")}-01`;
    await prisma.contract.upsert({
      where: { contractNo },
      update: {
        title: `${item.name} Construction Agreement`,
        clientName: item.client,
        contractValue: item.budget,
        signingDate: item.startDate,
        startDate: item.startDate,
        completionDate: item.endDate,
        status: "ACTIVE",
        projectId: project.id,
      },
      create: {
        contractNo,
        title: `${item.name} Construction Agreement`,
        clientName: item.client,
        contractType: "PRIME_CONTRACT",
        contractValue: item.budget,
        signingDate: item.startDate,
        startDate: item.startDate,
        completionDate: item.endDate,
        status: "ACTIVE",
        projectId: project.id,
      },
    });

    // Upsert progress report
    const existingProgress = await prisma.progressReport.findFirst({
      where: { projectId: project.id },
    });
    if (!existingProgress) {
      await prisma.progressReport.create({
        data: {
          projectId: project.id,
          reportType: "MONTHLY",
          reportDate: new Date(),
          completionLevel: item.progress,
          activitiesDone: `Physical execution certified at ${item.progress}% under FIDIC milestone assessment. Status: ${item.statusBadge}`,
        },
      });
    } else {
      await prisma.progressReport.update({
        where: { id: existingProgress.id },
        data: {
          completionLevel: item.progress,
          activitiesDone: `Physical execution certified at ${item.progress}% under FIDIC milestone assessment. Status: ${item.statusBadge}`,
        },
      });
    }

    // Upsert budget record
    const existingBudget = await prisma.budget.findFirst({
      where: { projectId: project.id },
    });
    if (!existingBudget) {
      await prisma.budget.create({
        data: {
          budgetCode: `BDG-${item.code.replace("PRJ-", "")}`,
          projectId: project.id,
          totalAmount: item.budget,
          allocatedAmount: item.budget,
          utilizedAmount: item.actualCost,
          fiscalYear: "2025/2026",
          status: "APPROVED",
        },
      });
    } else {
      await prisma.budget.update({
        where: { id: existingBudget.id },
        data: {
          totalAmount: item.budget,
          allocatedAmount: item.budget,
          utilizedAmount: item.actualCost,
        },
      });
    }

    // Ensure sample WBS phases and tasks for drilldown
    const existingPhases = await prisma.projectPhase.findMany({
      where: { projectId: project.id },
    });
    if (existingPhases.length === 0) {
      const p1 = await prisma.projectPhase.create({
        data: {
          projectId: project.id,
          name: "Substructure & Excavation",
          wbsCode: "WBS-01",
          weightage: 25,
          allocatedBudget: item.budget * 0.25,
          status: item.progress > 25 ? "COMPLETED" : "IN_PROGRESS",
          startDate: item.startDate,
          endDate: new Date(item.startDate.getTime() + 90 * 24 * 3600 * 1000),
        },
      });
      await prisma.task.create({
        data: {
          phaseId: p1.id,
          name: "Bulk Earthworks & Foundation Raft",
          priority: "CRITICAL",
          progress: item.progress > 25 ? 100 : item.progress * 4,
          status: item.progress > 25 ? "DONE" : "IN_PROGRESS",
          assignedTo: "Civil Earthworks Team",
        },
      });

      const p2 = await prisma.projectPhase.create({
        data: {
          projectId: project.id,
          name: "Superstructure & Reinforced Concrete",
          wbsCode: "WBS-02",
          weightage: 40,
          allocatedBudget: item.budget * 0.4,
          status: item.progress > 65 ? "COMPLETED" : item.progress > 25 ? "IN_PROGRESS" : "PENDING",
          startDate: new Date(item.startDate.getTime() + 90 * 24 * 3600 * 1000),
          endDate: new Date(item.startDate.getTime() + 240 * 24 * 3600 * 1000),
        },
      });
      await prisma.task.create({
        data: {
          phaseId: p2.id,
          name: "Cast-in-Place Columns & Suspended Slabs",
          priority: "CRITICAL",
          progress: item.progress > 65 ? 100 : Math.max(0, (item.progress - 25) * 2.5),
          status: item.progress > 65 ? "DONE" : "IN_PROGRESS",
          assignedTo: "Structural Engineering Team",
        },
      });

      const p3 = await prisma.projectPhase.create({
        data: {
          projectId: project.id,
          name: "Architectural Finishes & MEP Services",
          wbsCode: "WBS-03",
          weightage: 35,
          allocatedBudget: item.budget * 0.35,
          status: item.progress > 95 ? "COMPLETED" : item.progress > 65 ? "IN_PROGRESS" : "PENDING",
          startDate: new Date(item.startDate.getTime() + 240 * 24 * 3600 * 1000),
          endDate: item.endDate,
        },
      });
      await prisma.task.create({
        data: {
          phaseId: p3.id,
          name: "HVAC, Electrical Reticulation & Plumbing",
          priority: "MEDIUM",
          progress: item.progress > 95 ? 100 : Math.max(0, (item.progress - 65) * 3),
          status: item.progress > 95 ? "DONE" : "PENDING",
          assignedTo: "MEP Contractor Team",
        },
      });
    }
  }

  console.log(`✅ Successfully seeded/updated 24 Axolon Smart List projects!`);
}

// Execute directly if run via CLI
if (require.main === module) {
  seedSmartListData()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error(err);
      process.exit(1);
    });
}
