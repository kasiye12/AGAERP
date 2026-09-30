import { PrismaClient } from "@prisma/client";
import {
  calculateStatutoryIncidentCompensation,
  generateIncidentNumber,
} from "../src/lib/statutorySafety";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding canonical Model SAF-01 OSH Safety Incident records...");

  const employees = await prisma.employee.findMany();
  const projects = await prisma.project.findMany();

  if (employees.length === 0) {
    console.log("No employees found. Skipping safety incidents seeding.");
    return;
  }

  const emp1 = employees.find((e) => e.employeeCode === "EMP-003") || employees[0];
  const emp2 = employees.find((e) => e.employeeCode === "EMP-001") || employees[1] || employees[0];
  const emp3 = employees.find((e) => e.employeeCode === "EMP-002") || employees[2] || employees[0];

  const projAwash = projects.find((p) => p.name.includes("Awash")) || projects[0];
  const projBole = projects.find((p) => p.name.includes("Bole")) || projects[1] || projects[0];

  // Case 1: Scaffolding Fall with Permanent Partial Incapacity (Art. 100(2), 102 & 109(2))
  const comp1 = calculateStatutoryIncidentCompensation(
    Number(emp1.basicSalary),
    "PERMANENT_DISABILITY",
    15,
    45
  );

  const inc1 = await prisma.safetyIncident.upsert({
    where: { incidentNo: "SAF-2024-0001" },
    update: {},
    create: {
      incidentNo: "SAF-2024-0001",
      employeeId: emp1.id,
      projectId: projAwash?.id || null,
      incidentDate: new Date("2024-08-12T10:45:00Z"),
      incidentDateEth: "06/12/2016 ዓ.ም",
      timeOfDay: "10:45 AM",
      exactLocation: "Awash River Bridge Pier 3 Scaffolding Elevation +14.5m",
      shiftType: "DAY",
      severity: "PERMANENT_DISABILITY",
      injuryNature: "FRACTURE",
      bodyPartAffected: "LEG_FOOT",
      incidentDescription:
        "While positioning concrete formwork on Pier 3, worker slipped on an unsecured scaffold plank and fell 3.8 meters onto the lower catch platform. Full body harness deployed but lanyard dynamic deceleration resulted in impact with steel cross-brace.",
      immediateCauses: "UNSAFE_CONDITION",
      rootCauses: "SUPERVISORY_LAPSE",
      correctiveActions:
        "All work on Pier 3 suspended immediately. Full scaffolding inspection conducted with green-tag certification re-issued. Installed continuous horizontal lifeline and secondary inertia reel fall arresters.",
      preventativeMeasures:
        "Mandatory 100% tie-off policy enforced with daily morning tool-box inspections; replaced all worn scaffold timber planks with non-skid perforated steel decking.",
      treatingHospital: "St. Paul's Hospital Millennium Medical College, Trauma Center",
      attendingPhysician: "Dr. Henok Assefa (Orthopedic Trauma Surgeon)",
      medicalCertificateNo: "MC-SPH-2024-9128",
      disabilityPercentage: 15.0,
      lostWorkDays: 45,
      estimatedCompensation: comp1.totalEstimatedLiability,
      molsaNotified: true,
      molsaNoticeDate: new Date("2024-08-25T00:00:00Z"),
      molsaReferenceNo: "MOLS/OSH/2016/00481",
      safetyOfficerName: "Inspector Dawit Alemayehu",
      residentEngineerName: "Eng. Michael Tadesse",
      status: "CLOSED_CERTIFIED",
    },
  });

  // Case 2: Deep Rebar Palmar Laceration with Lost Time Injury (Art. 100(1) & 107)
  const comp2 = calculateStatutoryIncidentCompensation(
    Number(emp2.basicSalary),
    "LOST_TIME_INJURY",
    0,
    12
  );

  const inc2 = await prisma.safetyIncident.upsert({
    where: { incidentNo: "SAF-2024-0002" },
    update: {},
    create: {
      incidentNo: "SAF-2024-0002",
      employeeId: emp2.id,
      projectId: projBole?.id || null,
      incidentDate: new Date("2024-09-04T14:15:00Z"),
      incidentDateEth: "29/12/2016 ዓ.ም",
      timeOfDay: "02:15 PM",
      exactLocation: "Bole Road Section Ch 04+200 Drainage Culvert Box Slab",
      shiftType: "DAY",
      severity: "LOST_TIME_INJURY",
      injuryNature: "LACERATION",
      bodyPartAffected: "HAND_FINGER",
      incidentDescription:
        "Worker was tying heavy diameter Ø24mm deformed high-tensile reinforcement bars. Binding wire snagged and recoiled, while sudden bundle slip caused rebar shearing edge to slash through leather work glove.",
      immediateCauses: "PPE_NON_COMPLIANCE",
      rootCauses: "TRAINING_DEFICIENCY",
      correctiveActions:
        "Immediate on-site wound compression applied by site nurse; transferred by project ambulance to Yekatit 12 Hospital. Wound debrided and closed with 12 deep sutures under local anesthesia.",
      preventativeMeasures:
        "Issued cut-resistant Level 5 Kevlar reinforced safety gloves to all bar benders; mandatory mechanical rebar bending station jigs introduced.",
      treatingHospital: "Yekatit 12 Hospital Medical College",
      attendingPhysician: "Dr. Selamawit Taye",
      medicalCertificateNo: "MC-YK-2024-4190",
      disabilityPercentage: 0,
      lostWorkDays: 12,
      estimatedCompensation: comp2.totalEstimatedLiability,
      molsaNotified: true,
      molsaNoticeDate: new Date("2024-09-18T00:00:00Z"),
      molsaReferenceNo: "MOLS/OSH/2016/00512",
      safetyOfficerName: "Inspector Dawit Alemayehu",
      residentEngineerName: "Eng. Samuel Girma",
      status: "CORRECTIVE_ACTIONS_ENFORCED",
    },
  });

  // Case 3: Hot Bitumen Splatter Medical Treatment Case (Art. 97 & 105)
  const comp3 = calculateStatutoryIncidentCompensation(
    Number(emp3.basicSalary),
    "MEDICAL_TREATMENT",
    0,
    2
  );

  const inc3 = await prisma.safetyIncident.upsert({
    where: { incidentNo: "SAF-2024-0003" },
    update: {},
    create: {
      incidentNo: "SAF-2024-0003",
      employeeId: emp3.id,
      projectId: projAwash?.id || null,
      incidentDate: new Date("2024-09-18T16:00:00Z"),
      incidentDateEth: "08/01/2017 ዓ.ም",
      timeOfDay: "04:00 PM",
      exactLocation: "Asphalt Batching Plant Hot Mix Bitumen Distributor Nozzle",
      shiftType: "DAY",
      severity: "MEDICAL_TREATMENT",
      injuryNature: "BURN",
      bodyPartAffected: "HAND_FINGER",
      incidentDescription:
        "Bitumen spray hose pressure valve burped during pre-paving line purging, resulting in hot emulsion splatter (+140°C) reaching worker's forearm above gauntlet line.",
      immediateCauses: "EQUIPMENT_MALFUNCTION",
      rootCauses: "SUPERVISORY_LAPSE",
      correctiveActions:
        "Cold water continuous immersion initiated at site safety emergency eye/body wash station. Applied sterile hydrogel burn dressing and sent to specialized clinic.",
      preventativeMeasures:
        "Installed safety pressure relief cowl over bitumen distributor coupling; upgraded to full-arm aluminized heat-resistant gauntlets.",
      treatingHospital: "Korean Hospital (MCM General Hospital), Addis Ababa",
      attendingPhysician: "Dr. Betelhem Kassa",
      medicalCertificateNo: "MC-MCM-2024-3011",
      disabilityPercentage: 0,
      lostWorkDays: 2,
      estimatedCompensation: comp3.totalEstimatedLiability,
      molsaNotified: false,
      molsaNoticeDate: null,
      molsaReferenceNo: null,
      safetyOfficerName: "Inspector Dawit Alemayehu",
      residentEngineerName: "Eng. Michael Tadesse",
      status: "UNDER_INVESTIGATION",
    },
  });

  // Case 4: Deep Trench Shoring Wall Collapse Near Miss (Art. 92(1))
  const comp4 = calculateStatutoryIncidentCompensation(
    Number(emp1.basicSalary),
    "NEAR_MISS",
    0,
    0
  );

  const inc4 = await prisma.safetyIncident.upsert({
    where: { incidentNo: "SAF-2024-0004" },
    update: {},
    create: {
      incidentNo: "SAF-2024-0004",
      employeeId: emp1.id,
      projectId: projBole?.id || null,
      incidentDate: new Date("2024-09-24T09:10:00Z"),
      incidentDateEth: "14/01/2017 ዓ.ም",
      timeOfDay: "09:10 AM",
      exactLocation: "Stormwater Drainage Line 2 Deep Trench (Depth 3.4m, Station 1+100)",
      shiftType: "DAY",
      severity: "NEAR_MISS",
      injuryNature: "NONE_NEAR_MISS",
      bodyPartAffected: "NONE",
      incidentDescription:
        "Excavation wall fissured and a 3-cubic-meter earth boulder slid into the trench bottom immediately following vibration from an adjacent passing vibratory roller. Worker evacuated trench 5 seconds prior to bank failure upon hearing safety whistle warning from top watchman.",
      immediateCauses: "UNSAFE_CONDITION",
      rootCauses: "INADEQUATE_GUARDING",
      correctiveActions:
        "Excavator and roller operations halted within 10 meters of all unsupported trench edges. Mobilized modular hydraulic aluminum trench shield boxes before any worker permitted to re-enter.",
      preventativeMeasures:
        "Instituted mandatory soil cohesion classification testing (Type C soil protocols) and daily geotechnical trench pre-entry permit system under ERA Standard Specifications.",
      treatingHospital: null,
      attendingPhysician: null,
      medicalCertificateNo: null,
      disabilityPercentage: 0,
      lostWorkDays: 0,
      estimatedCompensation: comp4.totalEstimatedLiability,
      molsaNotified: false,
      molsaNoticeDate: null,
      molsaReferenceNo: null,
      safetyOfficerName: "Inspector Dawit Alemayehu",
      residentEngineerName: "Eng. Samuel Girma",
      status: "REPORTED",
    },
  });

  console.log(`Seeded 4 canonical Model SAF-01 incidents:`, [
    inc1.incidentNo,
    inc2.incidentNo,
    inc3.incidentNo,
    inc4.incidentNo,
  ]);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
