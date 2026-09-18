import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

async function main() {
  console.log('Starting seed...')
  
  // 1. ROLES
  const adminRole = await prisma.role.upsert({
    where: { name: 'Admin' },
    update: {},
    create: { name: 'Admin', description: 'System Administrator' },
  })

  const pmRole = await prisma.role.upsert({
    where: { name: 'ProjectManager' },
    update: {},
    create: { name: 'ProjectManager', description: 'Project Manager' },
  })
  
  const financeRole = await prisma.role.upsert({
    where: { name: 'Finance' },
    update: {},
    create: { name: 'Finance', description: 'Finance Officer' },
  })

  // 2. USERS
  const adminPassword = await bcrypt.hash('admin123', 10)
  const adminUser = await prisma.user.upsert({
    where: { username: 'admin' },
    update: {},
    create: {
      username: 'admin',
      email: 'admin@tnterp.local',
      firstName: 'System',
      lastName: 'Admin',
      passwordHash: adminPassword,
      roleId: adminRole.id,
    },
  })
  
  const pmUser = await prisma.user.upsert({
    where: { username: 'abebe' },
    update: {},
    create: {
      username: 'abebe',
      firstName: 'Abebe',
      lastName: 'Kebede',
      passwordHash: adminPassword,
      roleId: pmRole.id,
    },
  })

  // 3. EMPLOYEES (HR)
  await prisma.employee.createMany({
    skipDuplicates: true,
    data: [
      { employeeCode: 'EMP-001', firstName: 'Abebe', lastName: 'Kebede', department: 'Engineering', position: 'Project Manager', hireDate: new Date('2020-01-15'), basicSalary: 45000 },
      { employeeCode: 'EMP-002', firstName: 'Sara', lastName: 'Tadesse', department: 'Finance', position: 'Senior Accountant', hireDate: new Date('2021-03-10'), basicSalary: 35000 },
      { employeeCode: 'EMP-003', firstName: 'Dawit', lastName: 'Alemu', department: 'Logistics', position: 'Fleet Manager', hireDate: new Date('2019-07-22'), basicSalary: 28000 },
    ]
  })

  // 4. CHART OF ACCOUNTS (Finance)
  await prisma.account.createMany({
    skipDuplicates: true,
    data: [
      { accountCode: '1000', accountName: 'Cash at Bank (CBE)', type: 'ASSET', balance: 5000000.00 },
      { accountCode: '1001', accountName: 'Cash at Bank (Awash)', type: 'ASSET', balance: 3500000.00 },
      { accountCode: '1200', accountName: 'Accounts Receivable', type: 'ASSET', balance: 1250000.00 },
      { accountCode: '2000', accountName: 'Accounts Payable', type: 'LIABILITY', balance: 850000.00 },
      { accountCode: '3000', accountName: 'Retained Earnings', type: 'EQUITY', balance: 8900000.00 },
      { accountCode: '4000', accountName: 'Construction Revenue', type: 'REVENUE', balance: 0.00 },
      { accountCode: '5000', accountName: 'Material Expenses', type: 'EXPENSE', balance: 0.00 },
      { accountCode: '5001', payrollExpenses: 'Payroll Expenses', type: 'EXPENSE', balance: 0.00 }, // Wait, payrollExpenses is invalid field! I will fix this in a second.
    ].map(a => ({ accountCode: a.accountCode, accountName: a.accountName || a.payrollExpenses as string, type: a.type, balance: a.balance }))
  })

  // 5. PROJECTS
  const project1 = await prisma.project.upsert({
    where: { code: 'PRJ-AWASH-01' },
    update: {},
    create: {
      code: 'PRJ-AWASH-01',
      name: 'Awash Bridge Construction',
      location: 'Awash, Afar Region',
      status: 'ACTIVE',
      budget: 150000000.00,
      managerId: pmUser.id,
      startDate: new Date('2023-01-01'),
      endDate: new Date('2025-12-31')
    }
  })

  const project2 = await prisma.project.upsert({
    where: { code: 'PRJ-ADDIS-15' },
    update: {},
    create: {
      code: 'PRJ-ADDIS-15',
      name: 'Bole Road Expansion',
      location: 'Addis Ababa',
      status: 'PLANNING',
      budget: 250000000.00,
      managerId: pmUser.id,
    }
  })

  // 6. CONTRACTS
  await prisma.contract.upsert({
    where: { contractNo: 'CON-2023-001' },
    update: {},
    create: {
      contractNo: 'CON-2023-001',
      title: 'Awash Bridge Main Contract',
      clientName: 'Ethiopian Roads Authority (ERA)',
      contractValue: 150000000.00,
      projectId: (await prisma.project.findFirst())!.id,
      signingDate: new Date('2022-11-15')
    }
  })

  // 7. EQUIPMENT
  await prisma.equipment.upsert({
    where: { equipmentCode: 'EQ-EXC-001' },
    update: {},
    create: {
      equipmentCode: 'EQ-EXC-001',
      name: 'Caterpillar 320 Excavator',
      category: 'Heavy',
      plateNumber: 'AA-01234',
      status: 'DEPLOYED'
    }
  })

  await prisma.equipment.upsert({
    where: { equipmentCode: 'EQ-DMP-015' },
    update: {},
    create: {
      equipmentCode: 'EQ-DMP-015',
      name: 'SinoTruk Dump Truck',
      category: 'Heavy',
      plateNumber: 'AA-56789',
      status: 'AVAILABLE'
    }
  })

  // 8. MATERIALS
  await prisma.materialItem.upsert({
    where: { code: 'MAT-CEM-01' },
    update: {},
    create: {
      code: 'MAT-CEM-01',
      name: 'Dangote Portland Cement',
      category: 'Construction',
      uom: 'Quintal'
    }
  })
  
  await prisma.materialItem.upsert({
    where: { code: 'MAT-REB-12' },
    update: {},
    create: {
      code: 'MAT-REB-12',
      name: '12mm Ribbed Rebar',
      category: 'Construction',
      uom: 'Piece'
    }
  })

  // =====================================
  // PHASE 3 SEED DATA
  // =====================================

  // Vehicles
  const vehicle = await prisma.vehicle.upsert({
    where: { plateNumber: 'AA-65432' },
    update: {},
    create: {
      plateNumber: 'AA-65432',
      make: 'Toyota',
      model: 'Hilux',
      year: 2019,
      status: 'AVAILABLE'
    }
  })

  // Drivers
  const driver = await prisma.driver.upsert({
    where: { licenseNumber: 'DL-987654' },
    update: {},
    create: {
      licenseNumber: 'DL-987654',
      firstName: 'Kaleb',
      lastName: 'Tadesse'
    }
  })

  // Trip Log
  await prisma.tripLog.create({
    data: {
      destination: 'Awash Bridge Site',
      purpose: 'Site Inspection',
      fuelConsumed: 45.5,
      vehicleId: vehicle.id,
      driverId: driver.id,
      projectId: project1.id
    }
  })

  // Letter of Credit
  const lc = await prisma.letterOfCredit.upsert({
    where: { lcNumber: 'LC-CBE-2023-001' },
    update: {},
    create: {
      lcNumber: 'LC-CBE-2023-001',
      bankName: 'Commercial Bank of Ethiopia',
      amount: 250000.00,
      currency: 'USD',
      issueDate: new Date('2023-09-01'),
      expiryDate: new Date('2024-03-01'),
      status: 'OPEN'
    }
  })

  // Shipment
  await prisma.shipment.upsert({
    where: { trackingNumber: 'AWB-888-12345' },
    update: {},
    create: {
      trackingNumber: 'AWB-888-12345',
      origin: 'Shanghai, China',
      destination: 'Modjo Dry Port, Ethiopia',
      eta: new Date('2023-11-15'),
      status: 'IN_TRANSIT',
      lcId: lc.id
    }
  })

  // Documents
  await prisma.document.create({
    data: {
      title: 'Awash Bridge Main Blueprint',
      documentType: 'BLUEPRINT',
      fileUrl: '/storage/blueprints/awash-main-v1.pdf',
      uploaderId: adminUser.id,
      projectId: project1.id
    }
  })

  // Phase 4
  await prisma.facilityRequest.create({
    data: {
      title: 'Fix AC in Head Office Meeting Room',
      description: 'The AC unit is leaking water and not cooling.',
      category: 'OFFICE_MAINTENANCE',
      status: 'OPEN',
      requestorId: pmUser.id
    }
  })

  await prisma.utilityBill.create({
    data: {
      utilityType: 'ELECTRICITY',
      billingPeriod: 'August 2023',
      amount: 4500.50,
      dueDate: new Date('2023-09-15'),
      isPaid: true
    }
  })

  await prisma.utilityBill.create({
    data: {
      utilityType: 'WATER',
      billingPeriod: 'September 2023',
      amount: 1200.00,

      dueDate: new Date('2023-10-15'),
      isPaid: false
    }
  })

  // =====================================
  // PHASE 5 SEED DATA (Project Admin Deep Dive)
  // =====================================

  // Sub-Contractor
  const sub = await prisma.subContractor.create({
    data: {
      name: 'Addis Earthworks PLC',
      trade: 'Earthworks & Excavation',
      agreementDate: new Date('2023-01-15'),
      status: 'ACTIVE',
      projectId: project1.id,
      performanceRating: 4,
      adequateManpower: true
    }
  })

  // Payment Certificate
  await prisma.paymentCertificate.create({
    data: {
      certificateNo: 'PAY-AW-001',
      description: 'Excavation of bridge foundation',
      unit: 'm3',
      rate: 150.00,
      previousQty: 0,
      currentQty: 500,
      amount: 75000.00,
      status: 'PENDING',
      subContractorId: sub.id
    }
  })

  // Progress Report
  await prisma.progressReport.create({
    data: {
      reportType: 'WEEKLY',
      reportDate: new Date(),
      activitiesDone: 'Completed reinforcement bars for pier 1. Started formwork.',
      completionLevel: 15.5,
      projectId: project1.id
    }
  })

  // Quality Inspection

  // =====================================
  // PHASE 6 SEED DATA (Supply Chain)
  // =====================================

  await prisma.inventoryTransaction.deleteMany({}); const cementMat = await prisma.materialItem.findUnique({ where: { code: 'MAT-CEM-01' } })
  const exc = await prisma.equipment.findFirst()

  if (cementMat) {
    // Inventory Transaction (SIV)
    await prisma.inventoryTransaction.create({
      data: {
        voucherType: 'SIV',
        voucherNo: 'SIV-2023-001',
        date: new Date(),
        quantity: 50,
        remarks: 'Issued cement for foundation work',
        status: 'APPROVED',
        materialId: cementMat.id,
        projectId: project1.id,
        issuedById: adminUser.id
      }
    })

    // Inventory Transaction (SRV)
    await prisma.inventoryTransaction.create({
      data: {
        voucherType: 'SRV',
        voucherNo: 'SRV-2023-005',
        date: new Date(),
        quantity: 5,
        remarks: 'Returned excess cement',
        status: 'APPROVED',
        materialId: cementMat.id,
        projectId: project1.id,
        issuedById: pmUser.id
      }
    })

    // Adjust Physical Inventory
    await prisma.inventory.updateMany({
      where: { materialId: cementMat.id },
      data: { quantityOnHand: 155 } // Originally 200, minus 50 + 5
    })
  }

  if (exc) {
    // Equipment Rental/Transfer
    await prisma.equipmentDeployment.create({
      data: {
        deployDate: new Date('2023-09-01'),
        status: 'TRANSFERRED',
        transferDate: new Date(),
        rentalRate: 1200.00,
        meterReading: 450.5,
        equipmentId: exc.id,
        projectId: project1.id
      }
    })
  }


  // =====================================
  // PHASE 7 SEED DATA (HR & Contracts)
  // =====================================

  // Update HR Employee
  await prisma.employee.update({
    where: { employeeCode: 'EMP-001' },
    data: {
      grade: 'G-7',
      scale: 'S-4',
      tinNumber: 'TIN-00998877',
      pensionId: 'PEN-4455',
      employmentType: 'PERMANENT',
      maritalStatus: 'Married',
      emergencyContact: 'Aster Bekele (0911-223344)',
      educationLevel: 'BSc Civil Engineering',
      fieldOfStudy: 'Structural Engineering',
      disciplinaryCount: 0,
      transferCount: 2,
      bankAccount: 'CBE-10002345678'
    }
  })

  // Bid Proposal
  await prisma.bidProposal.deleteMany({}); await prisma.bidProposal.create({
    data: {
      bidCode: 'BID-2023-014',
      clientName: 'Ethiopian Roads Authority',
      projectName: 'Jimma Road Asphalt Upgrade',
      submissionDate: new Date('2023-10-30'),
      status: 'SUBMITTED',
      boqAmount: 15500000.00,
      bankGuarantee: true,
      technicalPass: true,
      siteVisitDone: true
    }
  })


  // =====================================
  // PHASE 8 SEED DATA (Finance & Fleet)
  // =====================================

  // Finance: Clear and Create Chart of Accounts
  await prisma.transaction.deleteMany({});
  await prisma.account.deleteMany({});
  const accCash = await prisma.account.create({
    data: { accountCode: '1000', accountName: 'Cash in Bank', type: 'ASSET', balance: 14250000.00 }
  })
  const accAR = await prisma.account.create({
    data: { accountCode: '1200', accountName: 'Accounts Receivable', type: 'ASSET', balance: 5000000.00 }
  })
  const accRev = await prisma.account.create({
    data: { accountCode: '4000', accountName: 'Project Revenue', type: 'REVENUE', balance: 0.00 }
  })
  const accExp = await prisma.account.create({
    data: { accountCode: '5000', accountName: 'Construction Expenses', type: 'EXPENSE', balance: 0.00 }
  })

  // Finance: Journal Entry (Transaction)
  await prisma.transaction.create({
    data: {
      description: 'Initial Capital Injection',
      amount: 14250000.00,
      type: 'DEBIT',
      accountId: accCash.id
    }
  })

  // Finance: Budget
  await prisma.budget.deleteMany({});
  await prisma.budget.create({
    data: {
      budgetCode: 'BDG-2023-001',
      fiscalYear: '2023/24',
      projectId: project1.id,
      totalAmount: 25000000.00,
      allocatedAmount: 25000000.00,
      utilizedAmount: 18500000.00, // 74% utilized
      status: 'APPROVED'
    }
  })
  
  await prisma.budget.create({
    data: {
      budgetCode: 'BDG-2023-002',
      fiscalYear: '2023/24',
      department: 'HR & Admin',
      totalAmount: 5000000.00,
      allocatedAmount: 5000000.00,
      utilizedAmount: 4600000.00, // 92% utilized
      status: 'APPROVED'
    }
  })


  // =====================================
  // PHASE 9 SEED DATA (Procurement & Maintenance)
  // =====================================

  // Procurement: Supplier & PO
  
  const supplier1 = await prisma.supplier.upsert({
    where: { supplierCode: 'SUP-001' },
    update: {},
    create: {
      supplierCode: 'SUP-001',
      name: 'National Cement Factory',
      contactPerson: 'Abebe Kebede',
      phone: '+251911234567',
      email: 'sales@nationalcement.com',
      tinNumber: '0012345678',
    }
  });

  await prisma.purchaseOrderLine.deleteMany({});
  await prisma.purchaseOrder.deleteMany({});
  
  const po1 = await prisma.purchaseOrder.create({
    data: {
      poNumber: 'PO-2023-001',
      supplierId: supplier1.id,
      projectId: project1.id,
      status: 'APPROVED',
      totalAmount: 450000.00,
      lines: {
        create: [
          {
            materialId: (await prisma.materialItem.findFirst())!.id, // Cement
            quantity: 1000,
            unitPrice: 450.00,
            totalPrice: 450000.00
          }
        ]
      }
    }
  });

  // Maintenance: Job Card & Service Input
  await prisma.serviceInput.deleteMany({});
  await prisma.jobCard.deleteMany({});
  
  // Ensure we have an equipment to assign
  const equip1 = await prisma.equipment.findFirst();
  if (equip1) {
    await prisma.serviceInput.deleteMany({});
    await prisma.jobCard.deleteMany({});
    const job1 = await prisma.jobCard.create({
      data: {
        jobNumber: 'JC-2023-001',
        equipmentId: equip1.id,
        complaint: 'Hydraulic leak in the main arm cylinder.',
        serviceType: 'BREAKDOWN',
        mechanicName: 'Dawit Tadesse',
        status: 'IN_PROGRESS',
        serviceInputs: {
          create: [
            {
              description: 'Hydraulic Fluid (Liters)',
              quantityUsed: 25.00
            }
          ]
        }
      }
    });
  }


  // =====================================
  // PHASE 10 SEED DATA (Documents & Import/Export)
  // =====================================

  // Documents
  await prisma.documentRecord.deleteMany({});
  await prisma.documentRecord.create({
    data: {
      documentType: 'CONTRACT',
      classId: 'ADM-01',
      subClassId: 'LEGAL',
      referenceNumber: 'DOC-2023-010',
      issueDate: new Date('2023-01-15'),
      title: 'Master Service Agreement - Subcontractor',
      department: 'Legal & Contract Admin',
      tags: 'MSA, subcontractor, terms',
      status: 'ACTIVE'
    }
  });

  await prisma.documentRecord.create({
    data: {
      documentType: 'DRAWING',
      classId: 'ENG-02',
      referenceNumber: 'DWG-2023-045',
      issueDate: new Date('2023-03-10'),
      title: 'Structural Blueprint - Block A',
      department: 'Engineering',
      tags: 'blueprint, structural, block a',
      status: 'ACTIVE'
    }
  });

  // Import / Export
  await prisma.shipment.deleteMany({});
  await prisma.letterOfCredit.deleteMany({});

  const lc1 = await prisma.letterOfCredit.create({
    data: {
      lcNumber: 'LC-CBE-2023-991',
      bankName: 'Commercial Bank of Ethiopia', // using bankName instead of supplier for legacy schema
      issueDate: new Date('2023-05-01'),
      expiryDate: new Date('2023-11-01'),
      currency: 'USD',
      amount: 1250000.00,
      status: 'OPEN',
      shipments: {
        create: [
          {
            trackingNumber: 'SHP-2023-881',
            origin: 'Shanghai, China',
            destination: 'Djibouti Port',
            eta: new Date('2023-07-20'),
            status: 'CUSTOMS'
          }
        ]
      }
    }
  });


  // =====================================
  // PHASE 11 SEED DATA (Audit & Fixed Assets)
  // =====================================

  // Fixed Assets
  await prisma.fixedAsset.deleteMany({});
  await prisma.fixedAsset.create({
    data: {
      assetCode: 'TNT-HQ-001',
      name: 'TNT Main Headquarters Building',
      category: 'IMMOVABLE',
      subCategory: 'BUILDING',
      purchaseValue: 25000000.00,
      salvageValue: 5000000.00,
      usefulLifeYears: 40,
      purchaseDate: new Date('2010-01-01'),
      serviceStart: new Date('2011-06-01'),
      depreciationRate: 2.5,
      location: 'Addis Ababa, Bole',
      custodian: 'Administration Dept',
      ownershipType: 'TNT',
      status: 'ACTIVE'
    }
  });

  await prisma.fixedAsset.create({
    data: {
      assetCode: 'TNT-VEH-002',
      name: 'Toyota Hilux Double Cab',
      category: 'MOVABLE',
      subCategory: 'VEHICLE',
      purchaseValue: 3500000.00,
      salvageValue: 500000.00,
      usefulLifeYears: 10,
      purchaseDate: new Date('2020-03-15'),
      serviceStart: new Date('2020-04-01'),
      depreciationRate: 10.0,
      location: 'Project Site B',
      custodian: 'Fleet Manager',
      ownershipType: 'LEASED',
      status: 'ACTIVE'
    }
  });

  // Audit
  await prisma.auditFinding.deleteMany({});
  await prisma.auditPlan.deleteMany({});

  const auditPlan1 = await prisma.auditPlan.create({
    data: {
      title: 'Q2 Subcontract Payment Audit',
      purpose: 'Verify compliance and accuracy of advance payments and IPCs.',
      scope: 'All active civil subcontracts from Jan to Jun 2023.',
      targetDepartment: 'Contract Admin & Finance',
      startDate: new Date('2023-07-01'),
      endDate: new Date('2023-07-15'),
      status: 'IN_PROGRESS',
      findings: {
        create: [
          {
            findingCode: 'AUD-2023-001',
            description: 'Advance payment guarantee expired before 2nd installment.',
            severity: 'CRITICAL',
            correctiveAction: 'Request renewed bank guarantee from subcontractor.',
            isResolved: false
          },
          {
            findingCode: 'AUD-2023-002',
            description: 'Retention money calculation off by 0.5% in IPC 3.',
            severity: 'HIGH',
            correctiveAction: 'Finance to reverse transaction and recalculate IPC.',
            isResolved: true
          }
        ]
      }
    }
  });


  // =====================================
  // PHASE 12 SEED DATA (BI & Health)
  // =====================================

  // BI Alerts
  await prisma.systemAlert.deleteMany({});
  await prisma.systemAlert.create({
    data: {
      title: 'Cost Overrun Warning: Awash Bridge',
      description: 'Material expenditure has exceeded 85% of allocated Q3 budget for structural steel.',
      severity: 'CRITICAL',
      category: 'COST_OVERRUN',
      projectId: (await prisma.project.findFirst())?.id
    }
  });

  await prisma.systemAlert.create({
    data: {
      title: 'Schedule Delay Risk',
      description: 'Subcontractor ABC is 2 weeks behind schedule on foundation pouring.',
      severity: 'WARNING',
      category: 'SCHEDULE_DELAY',
      projectId: (await prisma.project.findFirst())?.id
    }
  });

  // Health Facility & Claims
  await prisma.medicalClaim.deleteMany({});
  await prisma.healthFacility.deleteMany({});

  const hosp1 = await prisma.healthFacility.create({
    data: {
      facilityCode: 'HOSP-001',
      name: 'Black Lion Specialized Hospital',
      type: 'HOSPITAL',
      location: 'Addis Ababa, Ethiopia',
      contactNumber: '+251 11 551 1211'
    }
  });

  const emp1 = await prisma.employee.findFirst();

  if (emp1) {
    await prisma.medicalClaim.create({
      data: {
        claimNumber: 'CLM-2023-112',
        employeeId: emp1.id,
        facilityId: hosp1.id,
        claimType: 'WORKPLACE_ACCIDENT',
        description: 'Minor fracture at site B, treated in ER.',
        amountClaimed: 4500.00,
        amountApproved: 4500.00,
        incidentDate: new Date('2023-08-10'),
        status: 'APPROVED'
      }
    });
  }


  // =====================================
  // PHASE 13 SEED DATA (Audit Logs)
  // =====================================

  await prisma.auditLog.deleteMany({});
  
  if (emp1 && emp1.userId) {
    await prisma.auditLog.create({
      data: {
        action: 'LOGIN',
        entity: 'UserSession',
        userId: emp1.userId,
        changes: { ip: '192.168.1.45', client: 'Chrome 114' },
        timestamp: new Date()
      }
    });

    await prisma.auditLog.create({
      data: {
        action: 'CREATE',
        entity: 'MedicalClaim',
        entityId: 'CLM-2023-112',
        userId: emp1.userId,
        changes: { amountClaimed: 4500, facility: 'HOSP-001' },
        timestamp: new Date()
      }
    });
  }


  // =====================================
  // PHASE 14 SEED DATA (HR Deep Dive)
  // =====================================

  await prisma.applicant.deleteMany({});
  await prisma.jobPosting.deleteMany({});
  await prisma.performanceReview.deleteMany({});
  await prisma.leaveRequest.deleteMany({});
  await prisma.trainingSession.deleteMany({});
  
  if (emp1) {
    await prisma.leaveRequest.create({
      data: {
        employeeId: emp1.id,
        leaveType: 'ANNUAL',
        startDate: new Date('2023-12-20'),
        endDate: new Date('2024-01-05'),
        reason: 'End of year vacation',
        status: 'APPROVED'
      }
    });

    await prisma.performanceReview.create({
      data: {
        employeeId: emp1.id,
        reviewPeriod: 'Annual 2023',
        score: 4.5,
        feedback: 'Excellent leadership on the Bridge project. Exceeded safety KPIs.',
        reviewerId: 'admin-user-id'
      }
    });
  }

  const job = await prisma.jobPosting.create({
    data: {
      title: 'Senior Civil Engineer',
      department: 'Engineering',
      location: 'Addis Ababa HQ',
      description: 'We are looking for an experienced Civil Engineer to lead large scale structural projects.',
      requirements: 'BSc in Civil Engineering, 10+ years experience, Professional License.',
      status: 'OPEN'
    }
  });

  await prisma.applicant.create({
    data: {
      jobPostingId: job.id,
      firstName: 'Abebe',
      lastName: 'Kebede',
      email: 'abebe.k@email.com',
      phone: '+251 911 234 567',
      status: 'INTERVIEWING'
    }
  });


  // =====================================
  // PHASE 15 SEED DATA (GS: Facilities, Utilities, Security)
  // =====================================

  await prisma.shiftAssignment.deleteMany({});
  await prisma.serviceStaff.deleteMany({});
  await prisma.utilityBill.deleteMany({});
  await prisma.facilityRequest.deleteMany({});
  
  const guard = await prisma.serviceStaff.create({
    data: {
      staffCode: 'SEC-001',
      firstName: 'Dereje',
      lastName: 'Mamo',
      role: 'SECURITY_GUARD',
      employmentType: 'IN_HOUSE',
      status: 'ACTIVE'
    }
  });

  const cleaner = await prisma.serviceStaff.create({
    data: {
      staffCode: 'CLN-001',
      firstName: 'Tsehay',
      lastName: 'Bekele',
      role: 'CLEANER',
      employmentType: 'OUTSOURCED',
      agencyName: 'Addis Cleaning Plc',
      status: 'ACTIVE'
    }
  });

  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);

  await prisma.shiftAssignment.create({
    data: {
      staffId: guard.id,
      location: 'HQ Gate 1',
      shiftType: 'NIGHT',
      startTime: tomorrow,
      endTime: tomorrow,
      status: 'SCHEDULED'
    }
  });

  await prisma.shiftAssignment.create({
    data: {
      staffId: cleaner.id,
      location: 'HQ Floor 2',
      shiftType: 'DAY',
      startTime: new Date(),
      endTime: new Date(),
      status: 'COMPLETED'
    }
  });

  await prisma.utilityBill.create({
    data: {
      utilityType: 'ELECTRICITY',
      billingPeriod: 'August 2026',
      amount: 15400.50,
      dueDate: tomorrow,
      isPaid: false
    }
  });

  await prisma.utilityBill.create({
    data: {
      utilityType: 'INTERNET',
      billingPeriod: 'July 2026',
      amount: 5000.00,
      dueDate: new Date(),
      isPaid: true
    }
  });

  await prisma.facilityRequest.create({
    data: {
      title: 'Broken AC in Meeting Room A',
      description: 'The air conditioner is leaking water and not cooling.',
      category: 'OFFICE_MAINTENANCE',
      status: 'OPEN',
      requestorId: adminUser.id
    }
  });


  // =====================================
  // PHASE 16 SEED DATA (RBAC Permissions)
  // =====================================

  
  // Clean existing permissions to avoid duplicates
  await prisma.permission.deleteMany({});

  const permsToCreate = [
    { name: 'CREATE_PROJECT', description: 'Create and modify project charters' },
    { name: 'APPROVE_BUDGET', description: 'Approve financial budgets and general ledger entries' },
    { name: 'DISPATCH_VEHICLE', description: 'Assign drivers and dispatch fleet vehicles' },
    { name: 'MANAGE_EMPLOYEES', description: 'Add, update, and terminate HR records' },
    { name: 'APPROVE_LEAVE', description: 'Approve or reject employee leave requests' },
    { name: 'ISSUE_MATERIALS', description: 'Issue materials from inventory to job sites' },
    { name: 'MAINTENANCE_LOG', description: 'Log equipment maintenance and deduct spare parts' },
    { name: 'CREATE_PO', description: 'Create Purchase Orders for external vendors' },
    { name: 'SYSTEM_SETTINGS', description: 'Access global system settings and audit logs' },
  ];

  const createdPerms = [];
  for (const p of permsToCreate) {
    createdPerms.push(await prisma.permission.create({ data: p }));
  }

  // Update existing Roles (Admin, ProjectManager, etc. created in Phase 1)
  const existingAdmin = await prisma.role.findFirst({ where: { name: 'Admin' } });
  if (existingAdmin) {
    await prisma.role.update({
      where: { id: existingAdmin.id },
      data: { permissions: { connect: createdPerms.map(p => ({ id: p.id })) } }
    });
  }

  const existingPM = await prisma.role.findFirst({ where: { name: 'ProjectManager' } });
  if (existingPM) {
    await prisma.role.update({
      where: { id: existingPM.id },
      data: { 
        permissions: { 
          connect: createdPerms
            .filter(p => ['CREATE_PROJECT', 'ISSUE_MATERIALS'].includes(p.name))
            .map(p => ({ id: p.id }))
        } 
      }
    });
  }

  console.log('Seed completed successfully.')










}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
