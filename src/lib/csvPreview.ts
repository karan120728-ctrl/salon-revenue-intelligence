export type DateOrder = 'DMY' | 'MDY';

const STORAGE_KEY = 'salon_browser_csv_v1';

export interface BrowserPreviewResult {
  sourceSystem: string;
  sourceDisplayName: string;
  dateOrder: DateOrder;
  dryRun: boolean;
  rowsParsed: number;
  staffCount: number;
  servicesCount: number;
  customersCount: number;
  appointmentsCount: number;
  paymentsCount: number;
  bookedValue: number;
  verifiedRevenue: number;
  dateRangeStart: string | null;
  dateRangeEnd: string | null;
  warnings: string[];
}

export interface BrowserCsvSandboxData {
  preview: BrowserPreviewResult;
  overview: {
    revenue: number;
    noShowRate: number;
    utilisationRate: number;
    revenueDeltaPct: number | null;
    appointments: { total: number; completed: number; noShows: number; cancelled: number };
    anchorDate: string;
  };
  monthly: {
    bookingsThisMonth: number;
    noShowRate: number;
    noShowRateDelta: number;
    newCustomers: number;
    newCustomersDelta: number | null;
    retailSales: null;
    monthlyRevenueChart: { labels: string[]; values: number[] };
    customerGrowthChart?: { labels: string[]; values: number[] };
    weeklyRetentionChart?: { labels: string[]; values: number[] };
    categoryRevenueChart?: { labels: string[]; values: number[] };
    anchorDate: string;
  };
  noshowPrediction: {
    appointments: Array<{
      id: string;
      status: string;
      date: string;
      risk: number;
      riskReason: string;
      customer: { name: string };
      staff: { name: string };
      services: Array<{ priceAtBooking: number }>;
      serviceRevenue: number;
    }>;
    highRiskCount: number;
    avgRisk: number;
    revenueAtRisk: number;
    anchorDate: string;
  };
  churn: Array<{
    name: string;
    lastVisit: string;
    expectedVisit: string;
    risk: number;
    ltv: number;
    daysOverdue: number;
  }>;
  staff: Array<{
    name: string;
    role: string;
    generatedRevenue: number;
    rebookRate: number;
    rating: number;
  }>;
  leak: {
    totalLostWeekly: number;
    totalLostMonthly: number;
    largestCausePercent: number;
    largestCauseLabel: string;
    recoverableMonthly: number;
    breakdown: Array<{ label: string; value: number; amt: number; color: string }>;
    recommendations: Array<{ t: string; d: string; tag: string }>;
  };
  briefing: {
    greeting: string;
    recommendations: string[];
  };
  aiContext: Record<string, unknown>;
}

function sanitizeCellText(raw: string, maxLen = 80): string {
  if (!raw) return '';
  return raw.trim().replace(/^[=+\-@\t\r]+/, '').trim().slice(0, maxLen);
}

function parseCSV(content: string): { headers: string[]; rows: Record<string, string>[] } {
  if (content.includes('\0')) {
    throw new Error('Invalid file: binary content detected. Please upload a plain UTF-8 .csv file.');
  }
  const lines = content.split(/\r?\n/).filter(l => l.trim() !== '');
  if (lines.length < 2) {
    throw new Error('CSV must have a header row and at least one data row.');
  }
  const parseLine = (line: string): string[] => {
    const result: string[] = [];
    let inQuote = false;
    let field = '';
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') {
        if (inQuote && line[i + 1] === '"') {
          field += '"';
          i += 1;
        } else {
          inQuote = !inQuote;
        }
      } else if (ch === ',' && !inQuote) {
        result.push(field);
        field = '';
      } else {
        field += ch;
      }
    }
    result.push(field);
    return result;
  };

  const headers = parseLine(lines[0]).map(h => h.trim().replace(/^\uFEFF/, ''));
  const rows: Record<string, string>[] = [];
  for (let i = 1; i < lines.length; i++) {
    const vals = parseLine(lines[i]);
    const row: Record<string, string> = {};
    headers.forEach((h, idx) => {
      row[h] = vals[idx]?.trim() ?? '';
    });
    rows.push(row);
  }
  return { headers, rows };
}

function pick(row: Record<string, string>, ...candidates: string[]): string {
  for (const c of candidates) {
    const target = c.toLowerCase().replace(/[_\-\s]/g, '');
    const key = Object.keys(row).find(k => k.toLowerCase().trim().replace(/[_\-\s]/g, '') === target);
    if (key !== undefined) return row[key]?.trim() ?? '';
  }
  return '';
}

function detectSource(headers: string[]): { id: string; displayName: string } {
  const lc = headers.map(h => h.toLowerCase().trim().replace(/[_\-\s]/g, ''));
  if (lc.some(h => h.includes('treatwell') || h === 'orderref')) return { id: 'treatwell', displayName: 'Treatwell' };
  if (lc.some(h => h === 'appointmentreference' || h === 'teammember') && lc.some(h => h.includes('client') || h.includes('customer'))) {
    return { id: 'fresha', displayName: 'Fresha' };
  }
  if (lc.some(h => h === 'serviceprovider' || h.includes('vagaro'))) return { id: 'vagaro', displayName: 'Vagaro' };
  if (lc.some(h => h.includes('square') || h === 'staffmember' || h === 'bookingstatus') && lc.some(h => h === 'startdate' || h.includes('date'))) {
    return { id: 'square', displayName: 'Square Appointments' };
  }
  if (lc.some(h => h === 'bookingid' || h === 'starttime') && lc.some(h => h === 'staff' || h === 'employee')) {
    return { id: 'timely', displayName: 'Timely' };
  }
  return { id: 'generic', displayName: 'Generic / Custom CSV' };
}

function detectDateOrder(dateValues: string[], explicit?: DateOrder): DateOrder {
  if (explicit) return explicit;
  let hasDmyOnly = false;
  let hasMdyOnly = false;
  const ambiguous: string[] = [];

  for (const raw of dateValues) {
    const m = raw.trim().match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{2,4})/);
    if (!m) continue;
    const a = parseInt(m[1], 10);
    const b = parseInt(m[2], 10);
    if (a > 12 && b <= 12) hasDmyOnly = true;
    else if (b > 12 && a <= 12) hasMdyOnly = true;
    else if (a <= 12 && b <= 12 && a !== b && ambiguous.length < 5) ambiguous.push(raw.trim());
  }

  if (hasDmyOnly && !hasMdyOnly) return 'DMY';
  if (hasMdyOnly && !hasDmyOnly) return 'MDY';
  if (!hasDmyOnly && !hasMdyOnly && ambiguous.length > 0) {
    throw new Error('Ambiguous dates found (both day and month <= 12). Please select DD/MM/YYYY or MM/DD/YYYY.');
  }
  return 'DMY';
}

function parseDate(raw: string, order: DateOrder, timeRaw?: string): Date | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  const applyTime = (d: Date): Date => {
    if (!timeRaw) return d;
    const tm = timeRaw.trim().match(/^(\d{1,2}):(\d{2})(?:\s*(AM|PM))?/i);
    if (!tm) return d;
    let hh = parseInt(tm[1], 10);
    const mm = parseInt(tm[2], 10);
    const mod = tm[3]?.toUpperCase();
    if (mod === 'PM' && hh < 12) hh += 12;
    if (mod === 'AM' && hh === 12) hh = 0;
    const copy = new Date(d.getTime());
    copy.setUTCHours(hh, mm, 0, 0);
    return copy;
  };

  const iso = trimmed.match(/^(\d{4})-(\d{1,2})-(\d{1,2})(?:[T\s](\d{1,2}):(\d{2}))?/);
  if (iso) {
    const d = new Date(Date.UTC(+iso[1], +iso[2] - 1, +iso[3], iso[4] ? +iso[4] : 9, iso[5] ? +iso[5] : 0, 0));
    return applyTime(d);
  }
  const slash = trimmed.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{2,4})(?:\s+(\d{1,2}):(\d{2}))?/);
  if (slash) {
    const p1 = +slash[1];
    const p2 = +slash[2];
    let yr = +slash[3];
    if (yr < 100) yr += 2000;
    const day = order === 'DMY' ? p1 : p2;
    const month = (order === 'DMY' ? p2 : p1) - 1;
    const d = new Date(Date.UTC(yr, month, day, slash[4] ? +slash[4] : 9, slash[5] ? +slash[5] : 0, 0));
    if (Number.isNaN(d.getTime()) || d.getUTCMonth() !== month) return null;
    return applyTime(d);
  }
  const fb = new Date(trimmed);
  return Number.isNaN(fb.getTime()) ? null : applyTime(fb);
}

function parseCurrency(raw: string): number {
  if (!raw) return 0;
  const cleaned = raw.replace(/[^\d.-]/g, '');
  const num = parseFloat(cleaned);
  return Number.isFinite(num) ? num : 0;
}

export function buildBrowserCsvSandbox(
  csvText: string,
  explicitLocale?: DateOrder,
  dryRun = true
): BrowserCsvSandboxData {
  const { headers, rows } = parseCSV(csvText);
  if (rows.length === 0) throw new Error('CSV contains no data rows.');
  if (rows.length > 10_000) throw new Error('Browser sandbox supports up to 10,000 rows per file.');

  const source = detectSource(headers);
  const rawDates = rows
    .map(r => pick(r, 'date', 'appointment_date', 'appointment date', 'booking_date', 'order_date', 'start_date'))
    .filter(Boolean);
  const dateOrder = detectDateOrder(rawDates, explicitLocale);

  interface ParsedAppt {
    id: string;
    date: Date;
    status: 'COMPLETED' | 'NO_SHOW' | 'CANCELLED' | 'SCHEDULED';
    customerId: string;
    customerName: string;
    staffName: string;
    serviceName: string;
    price: number;
    paid: number;
  }

  const parsedAppts: ParsedAppt[] = [];
  const seenAppts = new Set<string>();
  const services = new Set<string>();
  const warnings: string[] = [];

  rows.forEach((row, idx) => {
    const apptId =
      sanitizeCellText(pick(row, 'appointment_reference', 'appointment reference', 'booking_reference', 'appointment_id', 'booking_id', 'order_ref', 'id', 'reference', 'ref'), 60) ||
      `row-${idx + 1}`;
    const dateRaw = pick(row, 'date', 'appointment_date', 'appointment date', 'booking_date', 'order_date', 'start_date');
    const timeRaw = pick(row, 'time', 'start_time', 'start time', 'appointment_time');
    const date = parseDate(dateRaw, dateOrder, timeRaw);
    if (!date || date.getUTCFullYear() < 2000 || date.getUTCFullYear() > 2100) {
      if (warnings.length < 10) warnings.push(`Row ${idx + 2}: skipped invalid date "${dateRaw}"`);
      return;
    }

    const customerIdCol = sanitizeCellText(pick(row, 'client_id', 'client id', 'customer_id', 'customer id', 'client_ref', 'customer_ref'), 60);
    const customerName =
      sanitizeCellText(pick(row, 'customer_name', 'customer name', 'client_full_name', 'client_name', 'customer', 'client', 'name'), 80) ||
      customerIdCol;
    const customerEmail = sanitizeCellText(pick(row, 'customer_email', 'client_email_address', 'client_email', 'email'), 100);
    const customerPhone = sanitizeCellText(pick(row, 'customer_phone', 'mobile_number', 'mobile', 'phone', 'client_phone'), 40);

    const customerId = (customerEmail ? customerEmail.toLowerCase() : '') || customerIdCol || customerPhone || customerName;
    if (!customerId) return;

    const staffName =
      sanitizeCellText(pick(row, 'staff_name', 'staff name', 'team_member', 'service_provider', 'staff_member', 'team', 'staff', 'stylist', 'therapist', 'employee'), 80) ||
      'Team Stylist';
    const serviceName =
      sanitizeCellText(pick(row, 'service_name', 'service name', 'treatment_description', 'treatment', 'service', 'item'), 80) ||
      'Salon Service';
    services.add(serviceName);

    const price = parseCurrency(pick(row, 'price', 'appointment_price_gbp', 'price_gbp', 'service_price', 'amount', 'cost', 'total'));
    const statusRaw = pick(row, 'status', 'booking_state', 'booking_status', 'appointment_status', 'state').toLowerCase();
    const status: ParsedAppt['status'] =
      statusRaw.includes('no_show') || statusRaw.includes('no show') || statusRaw.includes('noshow') || statusRaw.includes('dna')
        ? 'NO_SHOW'
        : statusRaw.includes('cancel')
        ? 'CANCELLED'
        : statusRaw.includes('complete') || statusRaw.includes('paid') || statusRaw.includes('checked out')
        ? 'COMPLETED'
        : 'SCHEDULED';

    const payAmt = parseCurrency(pick(row, 'payment_amount', 'amount_paid_gbp', 'amount_paid', 'paid_amount'));
    const paid = payAmt > 0 ? payAmt : status === 'COMPLETED' ? price : 0;

    if (!seenAppts.has(apptId)) {
      seenAppts.add(apptId);
      parsedAppts.push({
        id: apptId,
        date,
        status,
        customerId,
        customerName: customerName || customerId,
        staffName,
        serviceName,
        price,
        paid,
      });
    }
  });

  const maxTime = parsedAppts.length ? Math.max(...parsedAppts.map(a => a.date.getTime())) : Date.now();
  const minTime = parsedAppts.length ? Math.min(...parsedAppts.map(a => a.date.getTime())) : Date.now();
  const anchor = new Date(maxTime);

  const monthStart = new Date(Date.UTC(anchor.getUTCFullYear(), anchor.getUTCMonth(), 1));
  const monthEnd = new Date(Date.UTC(anchor.getUTCFullYear(), anchor.getUTCMonth() + 1, 0, 23, 59, 59, 999));
  const prevStart = new Date(Date.UTC(anchor.getUTCFullYear(), anchor.getUTCMonth() - 1, 1));
  const prevEnd = new Date(Date.UTC(anchor.getUTCFullYear(), anchor.getUTCMonth(), 0, 23, 59, 59, 999));

  const thisMonthAppts = parsedAppts.filter(a => a.date >= monthStart && a.date <= monthEnd);
  const prevMonthAppts = parsedAppts.filter(a => a.date >= prevStart && a.date <= prevEnd);

  const thisRev = Math.round(thisMonthAppts.reduce((s, a) => s + a.paid, 0));
  const prevRev = Math.round(prevMonthAppts.reduce((s, a) => s + a.paid, 0));
  const revenueDeltaPct = prevRev > 0 ? Math.round(((thisRev - prevRev) / prevRev) * 100) : null;

  const completedCount = thisMonthAppts.filter(a => a.status === 'COMPLETED').length;
  const noShowCount = thisMonthAppts.filter(a => a.status === 'NO_SHOW').length;
  const cancelledCount = thisMonthAppts.filter(a => a.status === 'CANCELLED').length;
  const resolvedCount = completedCount + noShowCount + cancelledCount;
  const noShowRate = thisMonthAppts.length > 0 ? parseFloat(((noShowCount / thisMonthAppts.length) * 100).toFixed(1)) : 0;
  const prevNoShowRate = prevMonthAppts.length > 0
    ? parseFloat(((prevMonthAppts.filter(a => a.status === 'NO_SHOW').length / prevMonthAppts.length) * 100).toFixed(1))
    : 0;
  const utilisationRate = resolvedCount > 0 ? Math.round((completedCount / resolvedCount) * 100) : 0;

  // 6-month revenue & active-customer growth charts
  const monthLabels: string[] = [];
  const monthValues: number[] = [];
  const customerGrowthValues: number[] = [];
  for (let i = 5; i >= 0; i--) {
    const mStart = new Date(Date.UTC(anchor.getUTCFullYear(), anchor.getUTCMonth() - i, 1));
    const mEnd = new Date(Date.UTC(anchor.getUTCFullYear(), anchor.getUTCMonth() - i + 1, 0, 23, 59, 59, 999));
    monthLabels.push(mStart.toLocaleString('en-GB', { month: 'short', year: '2-digit', timeZone: 'UTC' }));
    const inMonth = parsedAppts.filter(a => a.date >= mStart && a.date <= mEnd);
    const rev = inMonth.reduce((s, a) => s + a.paid, 0);
    monthValues.push(Math.round(rev));
    customerGrowthValues.push(new Set(inMonth.map(a => a.customerId)).size);
  }

  // Group by customer for Churn & No-Show scoring
  const custMap = new Map<string, { name: string; appts: ParsedAppt[]; ltv: number; lastDate: Date; firstDate: Date }>();
  for (const a of parsedAppts) {
    const cur = custMap.get(a.customerId);
    if (!cur) {
      custMap.set(a.customerId, { name: a.customerName, appts: [a], ltv: a.paid, lastDate: a.date, firstDate: a.date });
    } else {
      cur.appts.push(a);
      cur.ltv += a.paid;
      if (a.date > cur.lastDate) cur.lastDate = a.date;
      if (a.date < cur.firstDate) cur.firstDate = a.date;
    }
  }

  let newCustomers = 0;
  for (const c of custMap.values()) {
    if (c.firstDate >= monthStart && c.firstDate <= monthEnd) newCustomers += 1;
  }

  const churn = Array.from(custMap.entries())
    .map(([id, c]) => {
      const daysSince = Math.max(0, Math.round((anchor.getTime() - c.lastDate.getTime()) / 86400000));
      const daysOverdue = Math.max(0, daysSince - 42);
      const risk = Math.min(98, Math.max(15, Math.round((daysOverdue / 70) * 100)));
      const expectedDate = new Date(c.lastDate.getTime() + 42 * 86400000);
      return {
        name: c.name === id ? id : `${c.name} (${id})`,
        lastVisit: c.lastDate.toISOString(),
        expectedVisit: expectedDate.toISOString(),
        risk,
        ltv: Math.round(c.ltv),
        daysOverdue,
      };
    })
    .filter(c => c.daysOverdue > 0)
    .sort((a, b) => b.risk - a.risk)
    .slice(0, 25);

  // Recent 30-day window no-show scoring
  const winStart = new Date(anchor.getTime() - 30 * 86400000);
  const recentAppts = parsedAppts.filter(a => a.date >= winStart).slice(-40);
  const scoredNoshow = recentAppts.map(a => {
    const c = custMap.get(a.customerId)!;
    const totalV = c.appts.length;
    const nsCount = c.appts.filter(x => x.status === 'NO_SHOW').length;
    const ratio = totalV > 0 ? nsCount / totalV : 0;
    let risk = Math.round(ratio * 70) + (totalV <= 1 ? 20 : 0) + (nsCount >= 2 ? 10 : 0);
    risk = Math.min(99, risk);
    const reason =
      nsCount >= 2
        ? `${nsCount} previous no-shows (${Math.round(ratio * 100)}% rate)`
        : totalV <= 1
        ? 'New client — single visit in file'
        : `${Math.round(ratio * 100)}% historical no-show rate`;
    return {
      id: a.id,
      status: a.status,
      date: a.date.toISOString(),
      risk,
      riskReason: reason,
      customer: { name: a.customerName },
      staff: { name: a.staffName },
      services: [{ priceAtBooking: a.price }],
      serviceRevenue: a.price,
    };
  });
  const highRiskNs = scoredNoshow.filter(a => a.risk >= 70);

  // Staff stats
  const staffMap = new Map<string, { revenue: number; custs: Map<string, number> }>();
  for (const a of parsedAppts) {
    const s = staffMap.get(a.staffName) ?? { revenue: 0, custs: new Map() };
    s.revenue += a.paid;
    s.custs.set(a.customerId, (s.custs.get(a.customerId) ?? 0) + 1);
    staffMap.set(a.staffName, s);
  }
  const staff = Array.from(staffMap.entries())
    .map(([name, s]) => {
      const totalC = s.custs.size;
      const rebooked = Array.from(s.custs.values()).filter(cnt => cnt >= 2).length;
      const rebookRate = totalC > 0 ? Math.round((rebooked / totalC) * 100) : 0;
      return {
        name,
        role: 'Stylist',
        generatedRevenue: Math.round(s.revenue),
        rebookRate,
        rating: 4.8,
      };
    })
    .sort((a, b) => b.generatedRevenue - a.generatedRevenue);

  // Revenue leak from no-shows & cancellations
  const weeksSpan = Math.max(1, Math.round((maxTime - minTime) / (7 * 86400000)));
  const lostNoShow = parsedAppts.filter(a => a.status === 'NO_SHOW').reduce((s, a) => s + a.price, 0);
  const lostCancel = parsedAppts.filter(a => a.status === 'CANCELLED').reduce((s, a) => s + a.price, 0);
  const weeklyNs = Math.round(lostNoShow / weeksSpan);
  const weeklyCancel = Math.round(lostCancel / weeksSpan);
  const totalLostWeekly = Math.max(1, weeklyNs + weeklyCancel);
  const totalLostMonthly = Math.round(totalLostWeekly * 4.33);
  const nsPct = Math.round((weeklyNs / totalLostWeekly) * 100);
  const cancelPct = 100 - nsPct;

  const totalBooked = Math.round(parsedAppts.filter(a => a.status !== 'CANCELLED' && a.status !== 'NO_SHOW').reduce((s, a) => s + a.price, 0));
  const totalVerified = Math.round(parsedAppts.reduce((s, a) => s + a.paid, 0));

  const preview: BrowserPreviewResult = {
    sourceSystem: source.id,
    sourceDisplayName: source.displayName,
    dateOrder,
    dryRun,
    rowsParsed: rows.length,
    staffCount: staff.length,
    servicesCount: services.size,
    customersCount: custMap.size,
    appointmentsCount: parsedAppts.length,
    paymentsCount: parsedAppts.filter(a => a.paid > 0).length,
    bookedValue: totalBooked,
    verifiedRevenue: totalVerified,
    dateRangeStart: new Date(minTime).toISOString(),
    dateRangeEnd: new Date(maxTime).toISOString(),
    warnings: [
      ...warnings,
      dryRun
        ? 'Browser sandbox preview — file never left your device.'
        : 'Loaded into Browser Sandbox — all dashboard pages now show your CSV (zero server storage).',
    ],
  };

  // Real visit-cycle retention breakdown from customer repeat gaps
  const cycleBuckets = [0, 0, 0, 0]; // 0-4w, 4-6w, 6-8w, 8+w
  for (const c of custMap.values()) {
    if (c.appts.length < 2) continue;
    const sorted = [...c.appts].sort((a, b) => a.date.getTime() - b.date.getTime());
    for (let i = 1; i < sorted.length; i++) {
      const weeks = (sorted[i].date.getTime() - sorted[i - 1].date.getTime()) / (7 * 86400000);
      if (weeks <= 4) cycleBuckets[0] += 1;
      else if (weeks <= 6) cycleBuckets[1] += 1;
      else if (weeks <= 8) cycleBuckets[2] += 1;
      else cycleBuckets[3] += 1;
    }
  }
  const totalCycles = cycleBuckets.reduce((s, n) => s + n, 0);
  const weeklyRetentionValues = totalCycles > 0
    ? cycleBuckets.map(n => Math.round((n / totalCycles) * 100))
    : [0, 0, 0, 0];

  // Real service revenue breakdown (top 4 services by actual paid revenue)
  const serviceRevMap = new Map<string, number>();
  for (const a of parsedAppts) {
    serviceRevMap.set(a.serviceName, (serviceRevMap.get(a.serviceName) ?? 0) + a.paid);
  }
  const topServices = Array.from(serviceRevMap.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 4);

  return {
    preview,
    overview: {
      revenue: thisRev,
      noShowRate,
      utilisationRate,
      revenueDeltaPct,
      appointments: { total: thisMonthAppts.length, completed: completedCount, noShows: noShowCount, cancelled: cancelledCount },
      anchorDate: anchor.toISOString(),
    },
    monthly: {
      bookingsThisMonth: thisMonthAppts.length,
      noShowRate,
      noShowRateDelta: parseFloat((noShowRate - prevNoShowRate).toFixed(1)),
      newCustomers,
      newCustomersDelta: null,
      retailSales: null,
      monthlyRevenueChart: { labels: monthLabels, values: monthValues },
      customerGrowthChart: {
        labels: monthLabels,
        values: customerGrowthValues,
      },
      weeklyRetentionChart: {
        labels: ['0-4 wks', '4-6 wks', '6-8 wks', '8+ wks'],
        values: weeklyRetentionValues,
      },
      categoryRevenueChart: {
        labels: topServices.length > 0 ? topServices.map(([name]) => name) : ['No service data'],
        values: topServices.length > 0 ? topServices.map(([, amt]) => Math.round(amt)) : [0],
      },
      anchorDate: anchor.toISOString(),
    },
    noshowPrediction: {
      appointments: scoredNoshow,
      highRiskCount: highRiskNs.length,
      avgRisk: scoredNoshow.length ? Math.round(scoredNoshow.reduce((s, a) => s + a.risk, 0) / scoredNoshow.length) : 0,
      revenueAtRisk: Math.round(highRiskNs.reduce((s, a) => s + a.serviceRevenue, 0)),
      anchorDate: anchor.toISOString(),
    },
    churn,
    staff,
    leak: {
      totalLostWeekly,
      totalLostMonthly,
      largestCausePercent: nsPct >= cancelPct ? nsPct : cancelPct,
      largestCauseLabel: nsPct >= cancelPct ? 'No-shows' : 'Cancellations',
      recoverableMonthly: Math.round(totalLostMonthly * 0.6),
      breakdown: [
        { label: 'No-shows', value: nsPct, amt: weeklyNs, color: '#C4485A' },
        { label: 'Cancellations', value: cancelPct, amt: weeklyCancel, color: '#D98094' },
      ],
      recommendations: [
        { t: 'Require upfront deposit on high-risk bookings', d: `No-shows cost ~£${weeklyNs}/wk across your imported data.`, tag: 'No-shows' },
        { t: 'Follow up overdue regulars', d: `${churn.length} clients are overdue past a 6-week cadence.`, tag: 'Retention' },
      ],
    },
    briefing: {
      greeting: `Loaded ${source.displayName} CSV (${parsedAppts.length} bookings).`,
      recommendations: [
        churn[0] ? `Follow up ${churn[0].name} (£${churn[0].ltv} LTV, ${churn[0].daysOverdue} days overdue).` : 'Check Customer Retention for overdue regulars.',
        highRiskNs.length > 0 ? `Review ${highRiskNs.length} high-risk bookings on the No-Show tab.` : 'No-show risk is currently low across recent visits.',
        staff[0] ? `Top stylist: ${staff[0].name} (£${staff[0].generatedRevenue}, ${staff[0].rebookRate}% rebook rate).` : 'Review Staff Performance benchmarks.',
      ],
    },
    aiContext: {
      source: `${source.displayName} (Browser CSV Sandbox)`,
      financials: {
        activeMonthRevenue: `£${thisRev}`,
        totalCsvRevenue: `£${totalVerified}`,
        noShowRate: `${noShowRate}%`,
        appointmentsThisMonth: thisMonthAppts.length,
      },
      atRiskCustomers: churn.slice(0, 7).map(c => ({
        name: c.name,
        lifetimeValue: `£${c.ltv}`,
        daysOverdue: c.daysOverdue,
        riskScore: `${c.risk}%`,
      })),
      staffPerformance: staff.slice(0, 8).map(s => ({
        name: s.name,
        role: s.role,
        rebookRate: `${s.rebookRate}%`,
        generatedRevenue: `£${s.generatedRevenue}`,
      })),
      highRiskAppointments: highRiskNs.slice(0, 5).map(a => ({
        customer: a.customer.name,
        risk: a.risk,
        reason: a.riskReason,
      })),
    },
  };
}

export function saveBrowserCsvData(data: BrowserCsvSandboxData) {
  if (typeof window !== 'undefined') {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  }
}

export function getBrowserCsvData(): BrowserCsvSandboxData | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as BrowserCsvSandboxData) : null;
  } catch {
    return null;
  }
}

export function clearBrowserCsvData() {
  if (typeof window !== 'undefined') {
    sessionStorage.removeItem(STORAGE_KEY);
  }
}
