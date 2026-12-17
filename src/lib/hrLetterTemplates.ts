import { calculateUnifiedEthiopianPayroll } from "@/lib/ethiopianPayrollTax";
import { amountToBirrWords } from "@/lib/numberToWords";
import { formatEthiopianDate } from "@/lib/ethiopianCalendar";

export interface LetterEmployeeContext {
  id: string;
  employeeCode: string;
  firstName: string;
  lastName: string;
  nameAmharic?: string | null;
  department: string;
  departmentAmharic?: string | null;
  position: string;
  positionAmharic?: string | null;
  basicSalary: number;
  hireDate: string;
  status: string;
  projectName?: string | null;
  location?: string | null;
  employmentType?: string | null;
  isPensionExempt?: boolean;
  pensionExemptReason?: string | null;
  hasOtherCompanyPension?: boolean;
  dateOfBirth?: string | null;
  previousExitDate?: string | null;
  previousExitDateEth?: string | null;
  previousPosition?: string | null;
  previousServiceYears?: number | null;
}

export interface LetterTemplateOptions {
  dateEt?: string;
  transportAllowance?: number;
  perDiemDays?: number;
  perDiemDailyRate?: number;
  incrementAmount?: number;
  unusedLeaveDays?: number;
  costSharingTotal?: number;
  projectName?: string;
  departmentName?: string;
  previousPosition?: string;
  previousTerminationDateEt?: string;
  delegateTargetProject?: string;
  actingRole?: string;
  probationDays?: number;
  isVoluntaryResignation?: boolean;
}

export interface LetterTemplate {
  id: string;
  category: "EMPLOYMENT" | "MOBILITY" | "COMPENSATION" | "DISCIPLINE" | "CERTIFICATES";
  nameAm: string;
  nameEn: string;
  subject: string;
  generateBody: (emp: LetterEmployeeContext, opts?: string | LetterTemplateOptions) => string;
  defaultCcs: string[];
}

function normalizeOpts(opts?: string | LetterTemplateOptions): LetterTemplateOptions {
  if (!opts) return {};
  if (typeof opts === "string") return { dateEt: opts };
  return opts;
}

function formatMoney(n: number): string {
  return n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export function computeAmharicSalaryBreakdownText(params: {
  basicSalary: number;
  transportAllowance?: number;
  perDiemDays?: number;
  perDiemDailyRate?: number;
  isPensionExempt?: boolean;
  pensionExemptReason?: string | null;
  hasOtherCompanyPension?: boolean;
}) {
  const basic = Math.max(0, Number(params.basicSalary) || 0);
  const transport = Math.max(0, Number(params.transportAllowance) || 0);
  const pdDays = Math.max(0, Number(params.perDiemDays) || 0);
  const pdRate = Math.max(0, Number(params.perDiemDailyRate) || 0);
  const totalPerDiem = Math.round(pdDays * pdRate * 100) / 100;

  const calc = calculateUnifiedEthiopianPayroll({
    basicSalary: basic,
    allowances: transport,
    perDiemAllowance: totalPerDiem,
    perDiemDays: pdDays || 1,
    perDiemControlMode: "ETHIOPIAN_FULL_EXEMPT",
    isPensionExempt: params.isPensionExempt,
    pensionExemptReason: params.pensionExemptReason,
    hasOtherCompanyPension: params.hasOtherCompanyPension,
  });

  const lines: string[] = [
    `ያልተጣራ ደመወዝ ........................... ${formatMoney(calc.basicSalary)}`,
  ];
  if (calc.allowances > 0) {
    lines.push(`የትራንስፖርት አበል .......................... ${formatMoney(calc.allowances)}`);
  }
  if (totalPerDiem > 0) {
    lines.push(
      `የቀን አበል (${pdDays} × ${formatMoney(pdRate)}) ................ ${formatMoney(totalPerDiem)}`
    );
  }
  lines.push(`ድምር ..................................... ${formatMoney(calc.grossEarnings)}`);
  lines.push(`የሥራ ግብር ................................. ${formatMoney(calc.incomeTax)}`);
  lines.push(`7% የጡረታ መዋጮ ............................ ${formatMoney(calc.employeePension7)}`);
  lines.push(`የተጣራ ደመወዝ ............................. ብር ${formatMoney(calc.netPay)}`);

  return {
    text: lines.join("\n"),
    calc,
  };
}

export function getDefaultEthiopianDate(): string {
  try {
    return formatEthiopianDate(new Date());
  } catch {
    return "ነሐሴ 1 ቀን 2018 ዓ.ም";
  }
}

export const TNT_LETTER_TEMPLATES: LetterTemplate[] = [
  {
    id: "REHIRE",
    category: "EMPLOYMENT",
    nameAm: "በድጋሜ የሥራ ቅጥር ደብዳቤ (Re-hiring)",
    nameEn: "Official Re-hiring & Reactivation Letter",
    subject: "ጉዳዩ፡- በድጋሜ የሥራ ቅጥርን ይመለከታል፡፡",
    generateBody: (emp, rawOpts) => {
      const opts = normalizeOpts(rawOpts);
      const dateEt = opts.dateEt || getDefaultEthiopianDate();
      const newPosition = emp.positionAmharic || emp.position;
      const prevPosition = opts.previousPosition || emp.previousPosition || newPosition;
      const dept = opts.departmentName || emp.departmentAmharic || emp.department;
      const project = opts.projectName || emp.projectName || emp.location || "ዋናው መ/ቤት / ፕሮጀክት";
      const prevTermEt = opts.previousTerminationDateEt || emp.previousExitDateEth || "ቀደም ሲል";
      const salary = emp.basicSalary || 0;
      const transport = opts.transportAllowance ?? 1376;
      const { text: breakdownText, calc } = computeAmharicSalaryBreakdownText({
        basicSalary: salary,
        transportAllowance: transport,
        perDiemDays: opts.perDiemDays,
        perDiemDailyRate: opts.perDiemDailyRate,
        isPensionExempt: emp.isPensionExempt,
        pensionExemptReason: emp.pensionExemptReason,
        hasOtherCompanyPension: emp.hasOtherCompanyPension,
      });

      return `እርስዎ በድርጅታችን ውስጥ በ${prevPosition} የስራ መደብ ሲሰሩ ቆይተው ${prevTermEt} ጀምሮ የስራ ውልዎ የተቋረጠ መሆኑ ይታወቃል፡፡

ነገር ግን ባለው ክፍት የስራ መደብ ተመልሰው እንዲሰሩ ስለተወሰነ ከ${dateEt} ጀምሮ በ${dept} ስር በ${project} ውስጥ በ${newPosition} የስራ መደብ ላይ በድጋሚ የተቀጠሩ መሆኑን እየገለጽን፤ የክፍያውም ሁኔታ እንደሚከተለው ይሆናል፡፡

${breakdownText}

በዚህ መሰረት የሚያገኙት ወርሃዊ የተጣራ ደመወዝ ብር ${formatMoney(calc.netPay)} ሆኖ፤ ከዚሁ የቅጥር ደብዳቤ ጋር ተያይዞ በተሰጠዎት የሥራ መዘርዝር (Job Description) መሰረት የሚጠበቅብዎትን የስራ ድርሻ በብቃት፣ በትጋትና በታማኝነት እንዲያከናውኑ ከአደራ ጭምር እያሳሰብን፣ የፋይናንስ መምሪያ ከላይ የተጠቀሰውን ክፍያ እንዲከፍልዎ የዚሁ ደብዳቤ ኮፒ ግልባጭ እንዲደርሳቸው የተደረገለት መሆኑን እንገልጻለን፡፡`;
    },
    defaultCcs: ["ለዋናው ሥራ አስኪያጅ", "ለፋይናንስ መምሪያ", "ለግል ማህደራቸው", "ቲኤንቲ"],
  },
  {
    id: "PROBATION_EMPLOYMENT",
    category: "EMPLOYMENT",
    nameAm: "የሙከራ ጊዜ የሥራ ቅጥር ደብዳቤ (Probation)",
    nameEn: "Probation Period Employment Letter (Art. 11)",
    subject: "ጉዳዩ፡- የሙከራ ጊዜ የሥራ ቅጥርን ይመለከታል፡፡",
    generateBody: (emp, rawOpts) => {
      const opts = normalizeOpts(rawOpts);
      const dateEt = opts.dateEt || getDefaultEthiopianDate();
      const position = emp.positionAmharic || emp.position;
      const project = opts.projectName || emp.projectName || emp.location || "ዋናው መ/ቤት";
      const probDays = opts.probationDays ?? 60;
      const salary = emp.basicSalary || 0;
      const transport = opts.transportAllowance ?? 1000;
      const { text: breakdownText, calc } = computeAmharicSalaryBreakdownText({
        basicSalary: salary,
        transportAllowance: transport,
        perDiemDays: opts.perDiemDays,
        perDiemDailyRate: opts.perDiemDailyRate,
        isPensionExempt: emp.isPensionExempt,
        pensionExemptReason: emp.pensionExemptReason,
        hasOtherCompanyPension: emp.hasOtherCompanyPension,
      });

      return `እርስዎ በድርጅታችን ባለው ክፍት የስራ መደብ ላይ ለመስራት ባስገቡት ማመልከቻ መሰረት ከ${dateEt} ጀምሮ በ${project} ውስጥ በ${position} የስራ መደብ ላይ የተቀጠሩ መሆኑን እየገለጽን የክፍያውም ሁኔታ እንደሚከተለው ይሆናል፡፡

${breakdownText}

በዚህ መሰረት የሚያገኙት ወርሃዊ የተጣራ ደመወዝ ብር ${formatMoney(calc.netPay)} ሆኖ በአሠሪና ሠራተኛ አዋጅ ቁጥር 1156/2011 አንቀጽ 11 መሠረት ለ${probDays} የስራ ቀናት የሙከራ ጊዜ የተቀጠሩ ሲሆን፣ በሙከራ ጊዜዎ ውስጥ የሥራ አፈፃፀምዎ አጥጋቢ ካልሆነ የሥራ ውልዎ የሚቋረጥ ወይም አጥጋቢ ከሆነ በ${probDays + 1}ኛው ቀን የቋሚነት ቅጥርዎ የሚረጋገጥ መሆኑን እያስታወቅን፤ ከዚሁ የቅጥር ደብዳቤ ጋር ተያይዞ በተሰጠዎት የሥራ መዘርዝር (Job Description) መሰረት የሚጠበቅብዎትን የስራ ድርሻ በብቃት፣ በትጋትና በታማኝነት እንዲያከናውኑ እናሳስባለን፡፡`;
    },
    defaultCcs: ["ለዋናው ሥራ አስኪያጅ", "ለፋይናንስ መምሪያ", "ለሰው ኃይል አስተዳደር", "ለግል ማህደራቸው"],
  },
  {
    id: "SALARY_ADJUSTMENT",
    category: "COMPENSATION",
    nameAm: "የደመወዝ እና የቀን አበል ማስተካከያ (Salary Adjustment)",
    nameEn: "Salary & Per-Diem Adjustment Letter",
    subject: "ጉዳዩ፣ የደመወዝ ማስተካከያ ይመለከታል፡፡",
    generateBody: (emp, rawOpts) => {
      const opts = normalizeOpts(rawOpts);
      const dateEt = opts.dateEt || getDefaultEthiopianDate();
      const position = emp.positionAmharic || emp.position;
      const project = opts.projectName || emp.projectName || emp.location || "ዋናው መ/ቤት";
      const inc = opts.incrementAmount ?? 3500;
      const salary = emp.basicSalary || 0;
      const transport = opts.transportAllowance ?? 1617;
      const { text: breakdownText, calc } = computeAmharicSalaryBreakdownText({
        basicSalary: salary,
        transportAllowance: transport,
        perDiemDays: opts.perDiemDays,
        perDiemDailyRate: opts.perDiemDailyRate,
        isPensionExempt: emp.isPensionExempt,
        pensionExemptReason: emp.pensionExemptReason,
        hasOtherCompanyPension: emp.hasOtherCompanyPension,
      });

      return `ቲ ኤን ቲ ኮንስትራክሽንና ንግድ ስራዎች በአሁኑ ወቅት ምርታማነቱን ከፍ ለማድረግ ዘርፈ ብዙ እንቅስቃሴዎችን በማከናወን ላይ እንደሚገኝ ይታወቃል፡፡ በመሆኑም በአሁኑ ወቅት እርስዎ በሚሰሩበት በ${project} ውስጥ በ${position} የስራ መደብ ላይ ያለዎት የስራ አፈፃፀም ውጤት አጥጋቢ ሆኖ በመገኘቱ አሁን እየተከፈለዎት ባለው ወርሃዊ ደመወዝ ላይ ብር ${formatMoney(inc)} ከ${dateEt} ጀምሮ እንዲጨመርልዎት በማኔጅመንት ተወስኗል፤ የክፍያውም ሁኔታ እንደሚከተለው ይሆናል፡፡

${breakdownText}

በዚህ መሰረት ከ${dateEt} ጀምሮ የሚያገኙት ወርሃዊ የተጣራ ደመወዝ ብር ${formatMoney(calc.netPay)} መሆኑን በደስታ እያሳወቅን፤ ያካበቱትን ከፍተኛ ልምድና እውቀት ተጠቅመው የተሰጠዎትን የስራ ድርሻና ኃላፊነት በበለጠ ትጋትና ታማኝነት እንደሚወጡ ያለኝን እምነት እገልፃለሁ፡፡`;
    },
    defaultCcs: ["ለዋናው ሥራ አስኪያጅ", "ለፋይናንስ መምሪያ", "ለሚመለከተው መምሪያ", "ለግል ማህደራቸው", "ቲኤንቲ"],
  },
  {
    id: "CONTRACT_EXTENSION",
    category: "EMPLOYMENT",
    nameAm: "የኮንትራት የስራ ቅጥር ማራዘሚያ",
    nameEn: "Contract Employment Extension",
    subject: "ጉዳዩ: የኮንትራት የስራ ቅጥር ማራዘምን ይመለከታል ::",
    generateBody: (emp, rawOpts) => {
      const opts = normalizeOpts(rawOpts);
      const dateEt = opts.dateEt || getDefaultEthiopianDate();
      const position = emp.positionAmharic || emp.position;
      const dept = emp.departmentAmharic || emp.department;
      return `እርስዎ በድርጅታችን ውስጥ ${dept} ስር በ${position} የስራ መደብ ለ1 (አንድ) ዓመት የኮንትራት ቅጥር በዋናው መ/ቤት / ፕሮጀክት ተቀጥረው ሲያገለግሉ መቆየትዎ ይታወቃል : :

በዚህ መሰረት የስራ ውልዎ ለተጨማሪ 1 (አንድ) ዓመት እንዲራዘም የተወሰነ ስለሆነ ከ${dateEt} ጀምሮ ለአንድ ዓመት የተራዘመ መሆኑን እየገለጽን የሥራ ኃላፊነትዎን በትጋትና በታማኝነት እንዲወጡ አሳስባለሁ : :`;
    },
    defaultCcs: ["ለዋናው ሥራ አስኪያጅ", "ለፋይናንስ መምሪያ", "ለግል ማህደራቸው", "ቲኤንቲ"],
  },
  {
    id: "TRANSFER",
    category: "MOBILITY",
    nameAm: "የዝውውር እና የቀን አበል ማስተካከያ ደብዳቤ",
    nameEn: "Project Transfer & Per-Diem Adjustment Letter",
    subject: "ጉዳዩ፣ የቀን አበል ማስተካከያ እና ዝውውርን ይመለከታል፡፡",
    generateBody: (emp, rawOpts) => {
      const opts = normalizeOpts(rawOpts);
      const dateEt = opts.dateEt || getDefaultEthiopianDate();
      const position = emp.positionAmharic || emp.position;
      const project = opts.projectName || emp.projectName || "አዲስ ፕሮጀክት";
      const { text: breakdownText, calc } = computeAmharicSalaryBreakdownText({
        basicSalary: emp.basicSalary || 0,
        transportAllowance: opts.transportAllowance ?? 1500,
        perDiemDays: opts.perDiemDays ?? 30,
        perDiemDailyRate: opts.perDiemDailyRate ?? 200,
        isPensionExempt: emp.isPensionExempt,
        pensionExemptReason: emp.pensionExemptReason,
        hasOtherCompanyPension: emp.hasOtherCompanyPension,
      });

      return `እርስዎ በድርጅታችን ውስጥ በ${position} የሥራ መደብ ተመድበው በማገልገል ላይ እንዳሉ ይታወቃል፡፡

ሆኖም ከ${dateEt} ጀምሮ ወደ ${project} እንዲዛወሩ የተወሰነ ሲሆን የክፍያውም ሁኔታ እንደሚከተለው ይሆናል፡፡

${breakdownText}

በዚሁ መሠረት ከ${dateEt} ጀምሮ የሚያገኙት ወርሃዊ የተጣራ ክፍያ ብር ${formatMoney(calc.netPay)} መሆኑን እየገለፅን፤ ከላይ ከተገለፀው ቀን አንስቶ ወደ ፕሮጀክቱ የተዘዋወሩ መሆኑን አውቀው ከዚህ ቀደም ሲሰሩ ከነበሩበት የስራ ክፍል ለስራ የተረከቧቸውን ማንኛውም ንብረትና በእንጥልጥል ላይ ያሉ ስራዎች ለሚመለከተው ክፍል ኃላፊ በንብረት መረካከቢያ ቅፅ በደንቡ መሰረት እንዲያስረክቡ እንገልፃለን፡፡`;
    },
    defaultCcs: ["ለዋናው ሥራ አስኪያጅ", "ለፋይናንስ መምሪያ", "ለምህንድስና መምሪያ", "ለግል ማህደራቸው", "ቲኤንቲ"],
  },
  {
    id: "DELEGATION",
    category: "MOBILITY",
    nameAm: "ጊዜያዊ የሥራ ውክልና መስጠት / ማንሳት",
    nameEn: "Acting / Temporary Delegation Letter",
    subject: "ጉዳዩ፡- ጊዜያዊ የሥራ ውክልና መስጠትን ይመለከታል፡፡",
    generateBody: (emp, rawOpts) => {
      const opts = normalizeOpts(rawOpts);
      const dateEt = opts.dateEt || getDefaultEthiopianDate();
      const position = emp.positionAmharic || emp.position;
      const project = opts.projectName || emp.projectName || emp.location || "ዋናው መ/ቤት";
      const actingRole = opts.actingRole || "የፕሮጀክት አስተዳደር / ምህንድስና ኃላፊ";

      return `እርስዎ በድርጅታችን ${project} ውስጥ በ${position} የስራ መደብ ተመድበው በመስራት ላይ መሆንዎ ይታወቃል፡፡

በዚህም መሠረት ከ${dateEt} ጀምሮ የ${actingRole} ሥራ በጊዜያዊነት ደርበው እንዲሰሩና እንዲሁም አስተዳደራዊ እና ቴክኒካዊ ጉዳዮችን የሚመለከቱ ሰነዶች ላይ እንዲፈርሙ የተወከሉ መሆኑን እያሳወቅሁ፤ የተጣለብዎትን ኃላፊነት በቅንነትና በታማኝነት እንዲወጡ ከአደራ ጭምር አሳስባለሁ፡፡

እንዲሁም የዚህ ደብዳቤ ግልባጭ የተደረገላችሁ የመምሪያ ስራ አስኪያጆች እና በየደረጃው የምትገኙ የስራ ኃላፊዎች በሙሉ አስፈላጊውን ድጋፍና ትብብር እንድታደርጉላቸው በዚሁ ደብዳቤ ግልባጭ እናሳስባለን፡፡`;
    },
    defaultCcs: ["ለዋናው ስራ አስኪያጅ", "ለሁሉም መምሪያዎች", "ለፋይናንስ መምሪያ", "ለግል ማህደራቸው"],
  },
  {
    id: "TO_WHOM_ENGLISH",
    category: "CERTIFICATES",
    nameAm: "To Whom It May Concern (English TNT Format)",
    nameEn: "English Multi-Project Experience & Salary Certificate",
    subject: "To Whom It May Concern",
    generateBody: (emp, rawOpts) => {
      const opts = normalizeOpts(rawOpts);
      const prefix = "Ato / W/rt";
      const fullName = `${emp.firstName} ${emp.lastName}`;
      const hireGreg = emp.hireDate ? emp.hireDate.split("T")[0] : "Jan 01, 2022 G.C";
      const hireEt = opts.dateEt || getDefaultEthiopianDate();
      const salary = emp.basicSalary || 0;
      const salaryWords = amountToBirrWords(salary);
      const project = opts.projectName || emp.projectName || emp.location || "Different Projects of TNT Construction & Trading (Grade I-GC)";
      const perDiemRate = opts.perDiemDailyRate ?? 0;
      const closingLine = opts.isVoluntaryResignation
        ? `${prefix} ${fullName} resigned from the company by ${emp.firstName}'s own interest. We wish ${emp.firstName} every success in future endeavors.`
        : `Please be informed that this letter can't be considered as a release letter.`;

      const projectRow = `Project Responsibility Matrix:\nDuration: ${hireEt} (${hireGreg}) to Date\nPosition: ${emp.position}\nWork Place / Department: ${emp.department}\nProject Name: ${project}\nProject Cost: Per Contract Ledger | Client: Public / Institutional Employer`;

      const perDiemClause =
        perDiemRate > 0
          ? ` and daily project per diem allowance of Birr ${formatMoney(perDiemRate)} (${amountToBirrWords(perDiemRate)})`
          : "";

      return `This is to certify that ${prefix} ${fullName} (${emp.employeeCode}) has been working in our company, TNT Construction & Trading (Grade I-GC), from ${hireEt} (${hireGreg}) ${opts.isVoluntaryResignation ? "up to separation date" : "to date"} in the position of ${emp.position} at ${project}.

${projectRow}

${prefix} ${fullName} ${opts.isVoluntaryResignation ? "was earning" : "is currently earning"} a monthly basic salary of Birr ${formatMoney(salary)} (${salaryWords})${perDiemClause}.

All relevant income taxes and pension contributions (7% employee & 11% employer) have been deducted and remitted to the concerned Government body.

${closingLine}`;
    },
    defaultCcs: ["Personal File", "TNT Construction & Trading Archive"],
  },
  {
    id: "EXPERIENCE",
    category: "CERTIFICATES",
    nameAm: "የስራ ልምድ ማስረጃ ደብዳቤ (አማርኛ)",
    nameEn: "Amharic Work Experience & Service Certificate",
    subject: "ጉዳዩ: የስራ ልምድ ማስረጃ መስጠትን ይመለከታል ::",
    generateBody: (emp, rawOpts) => {
      const opts = normalizeOpts(rawOpts);
      const name = emp.nameAmharic || `${emp.firstName} ${emp.lastName}`;
      const position = emp.positionAmharic || emp.position;
      const dept = emp.departmentAmharic || emp.department;
      const salary = emp.basicSalary ? formatMoney(emp.basicSalary) : "በውል መሰረት";
      const dateEt = opts.dateEt || getDefaultEthiopianDate();
      return `ለማንኛውም የሚመለከተው ሁሉ፡

${name} በድርጅታችን በቲኤንቲ ኮንስትራክሽንና ንግድ ሥራዎች ውስጥ በ${dept} ስር በ${position} የስራ መደብ ላይ በወር መደበኛ ደመወዝ ብር ${salary} (${amountToBirrWords(emp.basicSalary || 0)}) እየተከፈላቸው እስከ ${dateEt} ድረስ በታማኝነትና በትጋት ሲያገለግሉ የቆዩ መሆናቸውን እየገለጽን፤ የሚፈለግባቸውን ማንኛውንም የመንግስት የሥራ ግብርና የጡረታ መዋጮ ሙሉ በሙሉ የተቆረጠላቸውና ለሚመለከተው የመንግስት አካል ገቢ የተደረገ መሆኑን እናረጋግጣለን : :

ይህ የስራ ልምድ ማስረጃ የተሰጠው በራሳቸው ጠያቂነት ለመልካም አገልግሎት እንዲውል ነው : :`;
    },
    defaultCcs: ["ለግል ማህደራቸው", "ቲኤንቲ ኮንስትራክሽን"],
  },
  {
    id: "EMPLOYMENT_CONFIRMATION",
    category: "CERTIFICATES",
    nameAm: "የስራ ቅጥርና የደመወዝ ማረጋገጫ",
    nameEn: "Employment Confirmation & Bank/Credit Certificate",
    subject: "ጉዳዩ: የስራ ቅጥርና የደመወዝ ማረጋገጫ መስጠትን ይመለከታል ::",
    generateBody: (emp) => {
      const name = emp.nameAmharic || `${emp.firstName} ${emp.lastName}`;
      const position = emp.positionAmharic || emp.position;
      const dept = emp.departmentAmharic || emp.department;
      const salary = emp.basicSalary ? formatMoney(emp.basicSalary) : "በውል መሰረት";
      return `የሚመለከተው የብድርና ቁጠባ / የባንክ ተቋም፡

${name} (${emp.employeeCode}) በድርጅታችን ውስጥ በ${dept} ስር በ${position} የስራ መደብ በቋሚነት ተቀጥረው በማገልገል ላይ የሚገኙ ሠራተኛችን መሆናቸውንና የወር መደበኛ ደመወዛቸው ብር ${salary} (${amountToBirrWords(emp.basicSalary || 0)}) መሆኑን እናረጋግጣለን : :`;
    },
    defaultCcs: ["ለፋይናንስ መምሪያ", "ለግል ማህደራቸው"],
  },
  {
    id: "OFFER_LETTER",
    category: "EMPLOYMENT",
    nameAm: "የስራ ቅጥር የቅበላ ደብዳቤ (Offer Letter)",
    nameEn: "Official Employment Offer Letter",
    subject: "ጉዳዩ: የስራ ቅጥር አቅርቦት ማሳወቅን ይመለከታል ::",
    generateBody: (emp, rawOpts) => {
      const opts = normalizeOpts(rawOpts);
      const dateEt = opts.dateEt || getDefaultEthiopianDate();
      const name = emp.nameAmharic || `${emp.firstName} ${emp.lastName}`;
      const position = emp.positionAmharic || emp.position;
      const dept = emp.departmentAmharic || emp.department;
      const salary = emp.basicSalary ? formatMoney(emp.basicSalary) : "ስምምነት የተደረገበት";
      return `ለ${name}፡
አዲስ አበባ

በድርጅታችን በቲኤንቲ ኮንስትራክሽንና ንግድ ሥራዎች ውስጥ በ${dept} ስር በ${position} የስራ መደብ ላይ የወር መደበኛ ደመወዝ ብር ${salary} (የኢትዮጵያ ብር) እየተከፈለዎት ለመቅጠር ዝግጁ መሆናችንን በደስታ እንገልጻለን : :

ይህንን የቅጥር አቅርቦት ተቀብለው ከ${dateEt} ጀምሮ በዋናው መስሪያ ቤት የሰው ኃይል አስተዳደር በመቅረብ ሪፖርት እንዲያደርጉና አስፈላጊውን የቅጥር ፎርማሊቲ እንዲያጠናቅቁ በአክብሮት እናሳስባለን : :`;
    },
    defaultCcs: ["ለዋናው ሥራ አስኪያጅ", "ለሰው ኃይል መምሪያ", "ለፋይናንስ መምሪያ", "ለግል ማህደራቸው"],
  },
  {
    id: "PROMOTION",
    category: "COMPENSATION",
    nameAm: "የደረጃ እድገትና የኃላፊነት አበል ደብዳቤ",
    nameEn: "Promotion & Grade Elevation Letter",
    subject: "ጉዳዩ: የስራ መደብ እድገትና ደመወዝ ማሻሻያን ይመለከታል ::",
    generateBody: (emp, rawOpts) => {
      const opts = normalizeOpts(rawOpts);
      const dateEt = opts.dateEt || getDefaultEthiopianDate();
      const position = emp.positionAmharic || emp.position;
      const dept = emp.departmentAmharic || emp.department;
      const { text: breakdownText, calc } = computeAmharicSalaryBreakdownText({
        basicSalary: emp.basicSalary || 0,
        transportAllowance: opts.transportAllowance ?? 1500,
        perDiemDays: opts.perDiemDays,
        perDiemDailyRate: opts.perDiemDailyRate,
        isPensionExempt: emp.isPensionExempt,
        pensionExemptReason: emp.pensionExemptReason,
        hasOtherCompanyPension: emp.hasOtherCompanyPension,
      });

      return `እርስዎ በድርጅታችን ላሳዩት ከፍተኛ የስራ ትጋትና የላቀ ውጤት እውቅና በመስጠት ከ${dateEt} ጀምሮ በ${dept} ስር ወደ ${position} የስራ መደብ እድገት የተሰጠዎት መሆኑን በደስታ እንገልጻለን : :

${breakdownText}

አዲሱን ኃላፊነትዎን (ወርሃዊ የተጣራ ብር ${formatMoney(calc.netPay)}) በታማኝነትና በቅንነት እንዲወጡ እያሳሰብን መልካም የስራ ዘመን እንመኝልዎታለን : :`;
    },
    defaultCcs: ["ለዋናው ሥራ አስኪያጅ", "ለፋይናንስ መምሪያ", "ለግል ማህደራቸው"],
  },
  {
    id: "WARNING",
    category: "DISCIPLINE",
    nameAm: "የፅሁፍ ማስጠንቀቂያና የገንዘብ ቅጣት (Art. 27 / Proc. 1156)",
    nameEn: "Disciplinary Warning & Statutory Fine Letter",
    subject: "ጉዳዩ፡- የፅሁፍ ማስጠንቀቂያና የገንዘብ ቅጣትን ይመለከታል፤",
    generateBody: (emp, rawOpts) => {
      const opts = normalizeOpts(rawOpts);
      const position = emp.positionAmharic || emp.position;
      const dept = emp.departmentAmharic || emp.department;
      const dateEt = opts.dateEt || getDefaultEthiopianDate();
      return `እርስዎ በድርጅታችን በ${dept} ስር በ${position} የስራ መደብ ላይ ተመድበው በመስራት ላይ መሆንዎ ይታወቃል፡፡

ይሁን እንጂ በአሰሪና ሰራተኛ አዋጅ ቁጥር 1156/2011 እና በድርጅቱ የውስጥ የስራ ደንብ መሰረት የተሰጠዎትን የስራ መመሪያና ኃላፊነት ባለማክበርዎ ምክንያት ከ${dateEt} ጀምሮ ይህ የጽሁፍ ማስጠንቀቂያ የተሰጠዎት መሆኑን እንገልጻለን : :

ወደፊት መሰል የስራ ግድፈቶች እንዳይደገሙ በጥብቅ እያሳሰብን ድርጊቱ የሚደገም ከሆነ በአዋጁ አንቀጽ 27 መሠረት የሥራ ውል እስከማቋረጥ የሚደርስ ህጋዊ እርምጃ የሚወሰድ መሆኑን እናሳስባለን : :`;
    },
    defaultCcs: ["ለሰው ኃይል አስተዳደር", "ለፋይናንስ መምሪያ", "ለግል ማህደራቸው"],
  },
  {
    id: "SUSPENSION",
    category: "DISCIPLINE",
    nameAm: "ከስራ እና ከደመወዝ ማገድ (Art. 27.4 Suspension)",
    nameEn: "Disciplinary Suspension Notice (Proc. 1156/11 Art. 27.4)",
    subject: "ጉዳዩ፡- ከስራ እና ከደመወዝ ማገድን ይመለከታል፡፡",
    generateBody: (emp, rawOpts) => {
      const opts = normalizeOpts(rawOpts);
      const dateEt = opts.dateEt || getDefaultEthiopianDate();
      const position = emp.positionAmharic || emp.position;
      const project = opts.projectName || emp.projectName || emp.location || "ዋናው መ/ቤት / ፕሮጀክት";
      return `እርስዎ በድርጅታችን ስር በሚገኘው ${project} ውስጥ በ${position} የስራ መደብ ላይ ተመድበው በመስራት ላይ መሆንዎ ይታወቃል፡፡

ይሁን እንጂ ከድርጅቱ የተሠጠዎትን ሥራና ኃላፊነት በአግባቡ መወጣት ሲገባዎ በተፈጠረ ከባድ የዲሲፕሊን ግድፈት ምክንያት ጉዳዩ ተጣርቶ የመጨረሻ ውሳኔ እስኪሠጥዎ ድረስ በአሠሪና ሠራተኛ አዋጅ ቁጥር 1156/2011 አንቀጽ 27.4 መሠረት ከ${dateEt} ጀምሮ ከሥራና ከደመወዝ የታገዱ መሆኑን እንገልፃለን፡፡`;
    },
    defaultCcs: ["ለሰው ኃ/ል/አስ/መምሪያ", "ለፋይናንስ መምሪያ", "ለህግ መምሪያ", "ለግል ማህደራቸው", "ቲኤንቲ"],
  },
  {
    id: "REINSTATEMENT",
    category: "DISCIPLINE",
    nameAm: "ወደ ስራ መመለስ / ማስጠንቀቂያ ማንሳት (Reinstatement)",
    nameEn: "Return to Duty / Warning Withdrawal Notice",
    subject: "ጉዳዩ፡- ወደ ስራ መመለስን ይመለከታል፤",
    generateBody: (emp, rawOpts) => {
      const opts = normalizeOpts(rawOpts);
      const dateEt = opts.dateEt || getDefaultEthiopianDate();
      const position = emp.positionAmharic || emp.position;
      const project = opts.projectName || emp.projectName || emp.location || "ዋናው መ/ቤት / ፕሮጀክት";
      return `እርስዎ በ${project} ውስጥ በ${position} የስራ መደብ ላይ ተመድበው በመስራት ላይ እንደነበሩ ይታወቃል፡፡

የቀረበውን ማብራሪያና የስራ ክፍሉን ሪፖርት ግንዛቤ ውስጥ በማስገባት ቀደም ሲል የተጣለብዎት የእግድ / የፅሑፍ ማስጠንቀቂያ እርምጃ ከ${dateEt} ጀምሮ የተሻረ መሆኑን እያሳወቅን ወደ መደበኛ ስራ ገበታዎ እንዲመለሱና የተሰጠዎትን ኃላፊነት በአግባቡ እንዲወጡ በጥብቅ እናሳስባለን፡፡`;
    },
    defaultCcs: ["ለፋይናንስ መምሪያ", "ለሚመለከተው መምሪያ", "ለግል ማህደራቸው", "ቲኤንቲ"],
  },
  {
    id: "TERMINATION",
    category: "DISCIPLINE",
    nameAm: "የሥራ ውል ማቋረጥ እና የመጨረሻ ክፍያ (Termination)",
    nameEn: "Contract Termination & Final Settlement Breakdown",
    subject: "ጉዳዩ፡- የሥራ ውል ማቋረጥን እና የመጨረሻ ክፍያን ይመለከታል፡፡",
    generateBody: (emp, rawOpts) => {
      const opts = normalizeOpts(rawOpts);
      const dateEt = opts.dateEt || getDefaultEthiopianDate();
      const position = emp.positionAmharic || emp.position;
      const project = opts.projectName || emp.projectName || emp.location || "ፕሮጀክት / ዋናው መ/ቤት";
      const leaveDays = opts.unusedLeaveDays ?? 0;
      const dailyWage = (emp.basicSalary || 0) / 30;
      const leaveEncashment = Math.round(leaveDays * dailyWage * 100) / 100;
      const { text: breakdownText, calc } = computeAmharicSalaryBreakdownText({
        basicSalary: (emp.basicSalary || 0) + leaveEncashment,
        transportAllowance: opts.transportAllowance ?? 0,
        perDiemDays: opts.perDiemDays,
        perDiemDailyRate: opts.perDiemDailyRate,
        isPensionExempt: emp.isPensionExempt,
        pensionExemptReason: emp.pensionExemptReason,
        hasOtherCompanyPension: emp.hasOtherCompanyPension,
      });

      const leaveNote =
        leaveDays > 0
          ? ` (ያልተወሰደ የዓመት ፈቃድ ${leaveDays} ቀናት = ብር ${formatMoney(leaveEncashment)} ጨምሮ)`
          : "";

      return `እርስዎ በድርጅታችን ውስጥ በ${project} በ${position} የሥራ መደብ ተመድበው ሲያገለግሉ መቆየትዎ ይታወቃል፡፡

በአሠሪና ሠራተኛ አዋጅ ቁጥር 1156/2011 መሠረት ከ${dateEt} ጀምሮ ከድርጅቱ ጋር የነበረዎ የስራ ውል የተቋረጠ መሆኑን እየገለፅን፤ ለሥራ የተረከቧቸውን ማንኛውም የድርጅቱ ንብረቶች እና በእንጥልጥል ያሉ ሥራዎችን አስረክበው ከዕዳ ነፃ መሆንዎን (Clearance) ካቀረቡ በኋላ የመጨረሻ ሂሳብዎ${leaveNote} እንደሚከተለው ተሰልቶ እንዲከፈል ተወስኗል፡፡

${breakdownText}

የተጣራ ተከፋይ ብር ${formatMoney(calc.netPay)} (${amountToBirrWords(calc.netPay)}) መሆኑን እየገለጽን የፋይናንስ መምሪያ ከዕዳ ነፃ ማረጋገጫ ሲቀርብ ክፍያውን እንዲፈጽም በግልባጭ ተገልጿል፡፡`;
    },
    defaultCcs: ["ለፋይናንስ መምሪያ", "ለንብረት ክፍል", "ለግል ማህደር", "ቲኤንቲ"],
  },
  {
    id: "COST_SHARING",
    category: "CERTIFICATES",
    nameAm: "የወጪ መጋራት ክፍያ ማረጋገጫ (10% Cost-Sharing)",
    nameEn: "Cost-Sharing 10% Deduction Certificate (Proc. 91/1995)",
    subject: "ጉዳዩ፣ የወጪ መጋራት ክፍያን ይመለከታል፡፡",
    generateBody: (emp, rawOpts) => {
      const opts = normalizeOpts(rawOpts);
      const name = emp.nameAmharic || `${emp.firstName} ${emp.lastName}`;
      const dateEt = opts.dateEt || getDefaultEthiopianDate();
      const totalCs = opts.costSharingTotal ?? Math.round((emp.basicSalary || 0) * 0.1 * 12);

      return `ለሚመለከተው ሁሉ

የድርጅታችን ሠራተኛ የነበሩት / የሆኑት ${name} (${emp.employeeCode}) በከፍተኛ ትምህርት ወጪ መጋራት አዋጅ መሠረት ከደመወዛቸው 10% የወጪ መጋራት ክፍያ እየተቆረጠባቸው መሆኑን የሚገልፅ መረጃ እንዲሰጣቸው ጠይቀዋል፡፡

በዚህም መሰረት ሠራተኛው በድርጅታችን ውስጥ በቆዩባቸው ጊዜያት እስከ ${dateEt} ድረስ በድምሩ የወጪ መጋራት ክፍያ መጠን ብር ${formatMoney(totalCs)} (${amountToBirrWords(totalCs)}) ከደመወዛቸው እየተቆረጠ ለሚመለከተው የመንግስት የገቢዎች አካል ገቢ የተደረገ መሆኑን እናረጋግጣለን፡፡`;
    },
    defaultCcs: ["ለፋይናንስ መምሪያ", "ለግል ማህደራቸው", "ቲኤንቲ"],
  },
  {
    id: "LEAVE_APPROVAL",
    category: "MOBILITY",
    nameAm: "የዓመት ፈቃድ ማረጋገጫ ደብዳቤ",
    nameEn: "Annual Leave Approval Letter",
    subject: "ጉዳዩ: የዓመት እረፍት ፈቃድ መፈቀዱን ይመለከታል ::",
    generateBody: (emp, rawOpts) => {
      const opts = normalizeOpts(rawOpts);
      const dateEt = opts.dateEt || getDefaultEthiopianDate();
      const name = emp.nameAmharic || `${emp.firstName} ${emp.lastName}`;
      return `ለ${name} ያመለከቱት የዓመት እረፍት ፈቃድ ጥያቄ የተፈቀደ ስለሆነ ከ${dateEt} ጀምሮ ፈቃድዎን ተጠቅመው በተገቢው ቀን ወደ ስራ ገበታዎ እንዲመለሱ እናሳስባለን : :`;
    },
    defaultCcs: ["ለቅርብ ኃላፊ", "ለግል ማህደራቸው"],
  },
  {
    id: "CLEARANCE",
    category: "CERTIFICATES",
    nameAm: "የስራ መልቀቂያና ንብረት ማስረከቢያ (Clearance)",
    nameEn: "Staff Clearance & Handover Certificate",
    subject: "ጉዳዩ: የስራ መልቀቂያና ንብረት ማስረከብ ማረጋገጫን ይመለከታል ::",
    generateBody: (emp) => {
      const name = emp.nameAmharic || `${emp.firstName} ${emp.lastName}`;
      const position = emp.positionAmharic || emp.position;
      const dept = emp.departmentAmharic || emp.department;
      return `ለማንኛውም የሚመለከተው አካል፡

${name} (${emp.employeeCode}) በድርጅታችን በቲኤንቲ ኮንስትራክሽንና ንግድ ሥራዎች ውስጥ በ${dept} ስር በ${position} የስራ መደብ ሲያገለግሉ ቆይተው የስራ ውላቸውን ያቋረጡ መሆኑን እንገልጻለን : :

በዚህ መሰረት በእጃቸው የነበረውን ማንኛውንም የድርጅቱን ንብረት፣ የፋይናንስ ሂሳብና የስራ ኃላፊነት ሙሉ በሙሉ አስረክበው የክሊራንስ (Clearance) ሂደታቸውን ያጠናቀቁ መሆናቸውን እናረጋግጣለን : :`;
    },
    defaultCcs: ["ለሰው ኃይል መምሪያ", "ለፋይናንስ መምሪያ", "ለንብረት ክፍል", "ለግል ማህደራቸው"],
  },
];
