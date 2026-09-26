import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding Fleet Dispatch records...");

  // Fetch projects
  const awashProject = await prisma.project.findFirst({ where: { code: "PRJ-AWASH-01" } });
  const boleProject = await prisma.project.findFirst({ where: { code: "PRJ-ADDIS-15" } });
  const corridorProject = await prisma.project.findFirst({ where: { code: "PRJ-CORRIDOR-09" } });

  // Fetch or ensure vehicles
  const vehicles = await prisma.vehicle.findMany();
  const vehicleMap = new Map(vehicles.map((v) => [v.plateNumber, v]));

  // Ensure key vehicles exist
  const requiredVehicles = [
    { plateNumber: "ET-3-84920", make: "Sinotruk", model: "Howo 371 Tipper Dump Truck", year: 2022, status: "AVAILABLE" },
    { plateNumber: "3-91823-AA", make: "Sinotruk", model: "Howo 371 Tipper", year: 2021, status: "AVAILABLE" },
    { plateNumber: "ET-3-71829", make: "Isuzu", model: "FSR 33 Flatbed Cargo Truck", year: 2020, status: "AVAILABLE" },
    { plateNumber: "AA-65432", make: "Toyota", model: "Hilux D/C 4x4", year: 2022, status: "AVAILABLE" },
    { plateNumber: "3-77142-AA", make: "Toyota", model: "Land Cruiser HZJ79", year: 2021, status: "AVAILABLE" },
    { plateNumber: "ET-3-12948", make: "Toyota", model: "Land Cruiser Prado TX-L", year: 2023, status: "AVAILABLE" },
    { plateNumber: "ET-3-99124", make: "Sinotruk", model: "Howo 8x4 Concrete Mixer (10m³)", year: 2022, status: "MAINTENANCE" },
  ];

  for (const rv of requiredVehicles) {
    if (!vehicleMap.has(rv.plateNumber)) {
      const created = await prisma.vehicle.create({ data: rv });
      vehicleMap.set(rv.plateNumber, created);
    }
  }

  // Fetch or ensure drivers
  const drivers = await prisma.driver.findMany();
  const driverMap = new Map(drivers.map((d) => [d.licenseNumber, d]));

  const requiredDrivers = [
    { firstName: "Abebe", lastName: "Worku", licenseNumber: "DL-ETH-88214", status: "ACTIVE" },
    { firstName: "Solomon", lastName: "Desta", licenseNumber: "DL-ETH-77419", status: "ACTIVE" },
    { firstName: "Dawit", lastName: "Kebede", licenseNumber: "DL-ETH-55104", status: "ACTIVE" },
    { firstName: "Kaleb", lastName: "Tadesse", licenseNumber: "DL-987654", status: "ACTIVE" },
    { firstName: "Henok", lastName: "Girma", licenseNumber: "DL-ETH-99382", status: "ACTIVE" },
  ];

  for (const rd of requiredDrivers) {
    if (!driverMap.has(rd.licenseNumber)) {
      const created = await prisma.driver.create({ data: rd });
      driverMap.set(rd.licenseNumber, created);
    }
  }

  // Refresh lists
  const allVehicles = await prisma.vehicle.findMany();
  const vMap = new Map(allVehicles.map((v) => [v.plateNumber, v]));
  const allDrivers = await prisma.driver.findMany();
  const dMap = new Map(allDrivers.map((d) => [d.licenseNumber, d]));

  // Clear existing dummy test trips that have missing mileage and arrival
  await prisma.tripLog.deleteMany({});
  console.log("Cleared old trip logs.");

  const now = new Date();
  const hoursAgo = (h: number) => new Date(now.getTime() - h * 60 * 60 * 1000);
  const daysAgo = (d: number, h: number = 0) => new Date(now.getTime() - (d * 24 + h) * 60 * 60 * 1000);

  // Completed Historical Trips
  const historicalTrips = [
    {
      vehicleId: vMap.get("ET-3-84920")!.id,
      driverId: dMap.get("DL-ETH-88214")!.id,
      projectId: boleProject?.id || null,
      destination: "Bole Road Expansion – Chainage 0+800 to 2+400",
      purpose: "Haulage of 24m³ crushed sub-base stone aggregate from Kality Crushing Yard",
      departureTime: daysAgo(5, 7),
      arrivalTime: daysAgo(5, 3),
      mileage: 52,
      fuelConsumed: 20.8, // 2.5 KM/L
    },
    {
      vehicleId: vMap.get("3-91823-AA")!.id,
      driverId: dMap.get("DL-ETH-77419")!.id,
      projectId: awashProject?.id || null,
      destination: "Awash Bridge Construction – Abutment A-1 Pier",
      purpose: "Haulage of selected river gravel and natural sand from Wonji extraction site",
      departureTime: daysAgo(4, 9),
      arrivalTime: daysAgo(4, 2),
      mileage: 218,
      fuelConsumed: 83.8, // 2.6 KM/L
    },
    {
      vehicleId: vMap.get("ET-3-71829")!.id,
      driverId: dMap.get("DL-ETH-55104")!.id,
      projectId: corridorProject?.id || null,
      destination: "Addis Ababa Corridor – Megenagna Bus Terminal Yard",
      purpose: "Delivery of 850 pcs precast interlocking paving blocks and steel mesh reinforcements",
      departureTime: daysAgo(3, 8),
      arrivalTime: daysAgo(3, 4),
      mileage: 44,
      fuelConsumed: 8.8, // 5.0 KM/L
    },
    {
      vehicleId: vMap.get("AA-65432")!.id,
      driverId: dMap.get("DL-987654")!.id,
      projectId: awashProject?.id || null,
      destination: "Awash Bridge Site & ERA Materials Testing Lab (Kality)",
      purpose: "Transport QA/QC concrete test cylinders and resident engineers for 28-day break tests",
      departureTime: daysAgo(3, 10),
      arrivalTime: daysAgo(3, 1),
      mileage: 235,
      fuelConsumed: 22.4, // 10.5 KM/L
    },
    {
      vehicleId: vMap.get("3-77142-AA")!.id,
      driverId: dMap.get("DL-ETH-99382")!.id,
      projectId: boleProject?.id || null,
      destination: "Bole Road Expansion – Drainage Outfall & Medians",
      purpose: "Site survey crew deployment: total station cross-section elevation verification",
      departureTime: daysAgo(2, 8),
      arrivalTime: daysAgo(2, 4),
      mileage: 38,
      fuelConsumed: 3.8, // 10.0 KM/L
    },
    {
      vehicleId: vMap.get("ET-3-12948")!.id,
      driverId: dMap.get("DL-987654")!.id,
      projectId: corridorProject?.id || null,
      destination: "Addis Ababa Corridor Development – Megenagna Corridor",
      purpose: "Executive Joint Site Inspection with City Administration Infrastructure Bureau",
      departureTime: daysAgo(2, 6),
      arrivalTime: daysAgo(2, 2),
      mileage: 32,
      fuelConsumed: 3.3, // 9.7 KM/L
    },
    {
      vehicleId: vMap.get("ET-3-84920")!.id,
      driverId: dMap.get("DL-ETH-88214")!.id,
      projectId: boleProject?.id || null,
      destination: "Bole Road to Sendafa Designated Spoil Disposal Site",
      purpose: "Disposal of 18m³ excavated asphalt cold-millings and unclassified surplus earthwork",
      departureTime: daysAgo(1, 8),
      arrivalTime: daysAgo(1, 3),
      mileage: 84,
      fuelConsumed: 33.6, // 2.5 KM/L
    },
    {
      vehicleId: vMap.get("ET-3-71829")!.id,
      driverId: dMap.get("DL-ETH-55104")!.id,
      projectId: awashProject?.id || null,
      destination: "Awash Bridge Construction – South Pier Embankment",
      purpose: "Emergency dispatch of high-tensile prestressing post-tensioning anchors and hydraulic jacks",
      departureTime: daysAgo(1, 10),
      arrivalTime: daysAgo(1, 2),
      mileage: 226,
      fuelConsumed: 43.5, // 5.2 KM/L
    },
    {
      vehicleId: vMap.get("AA-65432")!.id,
      driverId: dMap.get("DL-ETH-99382")!.id,
      projectId: corridorProject?.id || null,
      destination: "Megenagna Terminal Site Office & Central Procurement Store",
      purpose: "Delivery of approved shop drawings, safety barrier tapes, and emergency PPE gear",
      departureTime: hoursAgo(18),
      arrivalTime: hoursAgo(13),
      mileage: 26,
      fuelConsumed: 2.6, // 10.0 KM/L
    },
    {
      vehicleId: vMap.get("3-91823-AA")!.id,
      driverId: dMap.get("DL-ETH-77419")!.id,
      projectId: boleProject?.id || null,
      destination: "Bole Road Expansion – Package 2 Pavement Section",
      purpose: "Haulage of 22m³ base coarse aggregate (G-30 grade) from Kality Quarry",
      departureTime: hoursAgo(14),
      arrivalTime: hoursAgo(9),
      mileage: 46,
      fuelConsumed: 19.2, // 2.4 KM/L
    },
  ];

  for (const t of historicalTrips) {
    await prisma.tripLog.create({
      data: {
        vehicleId: t.vehicleId,
        driverId: t.driverId,
        projectId: t.projectId,
        destination: t.destination,
        purpose: t.purpose,
        departureTime: t.departureTime,
        arrivalTime: t.arrivalTime,
        mileage: t.mileage,
        fuelConsumed: t.fuelConsumed,
      },
    });
  }

  // Active En Route Trips (ON_TRIP)
  const activeTrips = [
    {
      plateNumber: "ET-3-84920",
      driverLicense: "DL-ETH-88214",
      projectId: boleProject?.id || null,
      destination: "Bole Road Expansion – Chainage 1+200 Station",
      purpose: "Hot mix asphalt wearing course delivery (160°C insulated tipper bed) for paving train",
      departureTime: hoursAgo(2),
    },
    {
      plateNumber: "3-77142-AA",
      driverLicense: "DL-ETH-77419",
      projectId: awashProject?.id || null,
      destination: "Awash Bridge Construction – Abutment Pier 2",
      purpose: "Emergency transfer of geotechnical foundation crew and core extraction equipment",
      departureTime: hoursAgo(4),
    },
    {
      plateNumber: "ET-3-71829",
      driverLicense: "DL-ETH-55104",
      projectId: corridorProject?.id || null,
      destination: "Addis Ababa Corridor – Megenagna Bus Terminal",
      purpose: "Delivery of electrical conduit pipes, distribution panels, and LED luminaire poles",
      departureTime: hoursAgo(1),
    },
  ];

  for (const at of activeTrips) {
    const v = vMap.get(at.plateNumber)!;
    const d = dMap.get(at.driverLicense)!;

    await prisma.tripLog.create({
      data: {
        vehicleId: v.id,
        driverId: d.id,
        projectId: at.projectId,
        destination: at.destination,
        purpose: at.purpose,
        departureTime: at.departureTime,
        arrivalTime: null,
        mileage: null,
        fuelConsumed: null,
      },
    });

    // Update vehicle status to ON_TRIP
    await prisma.vehicle.update({
      where: { id: v.id },
      data: { status: "ON_TRIP" },
    });
  }

  // Ensure remaining vehicles have correct status
  await prisma.vehicle.update({
    where: { plateNumber: "AA-65432" },
    data: { status: "AVAILABLE" },
  });
  await prisma.vehicle.update({
    where: { plateNumber: "3-91823-AA" },
    data: { status: "AVAILABLE" },
  });
  await prisma.vehicle.update({
    where: { plateNumber: "ET-3-12948" },
    data: { status: "AVAILABLE" },
  });
  await prisma.vehicle.update({
    where: { plateNumber: "ET-3-99124" },
    data: { status: "MAINTENANCE" },
  });

  // Record audit log entry
  await prisma.auditLog.create({
    data: {
      action: "SEED_FLEET_DISPATCH",
      entity: "TripLog",
      entityId: "system-fleet-seed",
      changes: {
        totalHistoricalTrips: historicalTrips.length,
        totalActiveTrips: activeTrips.length,
        seededAt: new Date().toISOString(),
      },
    },
  });

  console.log("Fleet Dispatch seeding completed successfully!");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
