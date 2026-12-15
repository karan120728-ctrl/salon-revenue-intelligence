export type DateOrder = 'DMY' | 'MDY';

export interface BrowserPreviewResult {
  sourceSystem: string;
  sourceDisplayName: string;
  dateOrder: DateOrder;
  dryRun: true;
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

function parseCSV(content: string): { headers: string[]; rows: Record<string, string>[] } {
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

function parseCurrency(raw: string): number {
  if (!raw) return 0;
  const cleaned = raw.replace(/[^\d.-]/g, '');
  const num = parseFloat(cleaned);
  return Number.isFinite(num) ? num : 0;
}

export function previewCsvInBrowser(csvText: string, explicitLocale?: DateOrder): BrowserPreviewResult {
  const { headers, rows } = parseCSV(csvText);
  if (rows.length === 0) throw new Error('CSV contains no data rows.');

  const source = detectSource(headers);
  const rawDates = rows
    .map(r => pick(r, 'date', 'appointment_date', 'appointment date', 'booking_date', 'order_date', 'start_date'))
    .filter(Boolean);
  const dateOrder = detectDateOrder(rawDates, explicitLocale);

  const staff = new Set<string>();
  const services = new Set<string>();
  const customers = new Set<string>();
  const appts = new Set<string>();
  let bookedValue = 0;
  let verifiedRevenue = 0;
  let paymentsCount = 0;

  rows.forEach((row, idx) => {
    const apptId = pick(row, 'appointment_reference', 'appointment reference', 'booking_reference', 'appointment_id', 'booking_id', 'order_ref', 'id', 'reference', 'ref') || `row-${idx + 1}`;
    const customerIdCol = pick(row, 'client_id', 'client id', 'customer_id', 'customer id', 'client_ref', 'customer_ref');
    const customerName = pick(row, 'customer_name', 'customer name', 'client_full_name', 'client_name', 'customer', 'client', 'name') || customerIdCol;
    const customerEmail = pick(row, 'customer_email', 'client_email_address', 'client_email', 'email');
    const customerPhone = pick(row, 'customer_phone', 'mobile_number', 'mobile', 'phone', 'client_phone');

    const customerExtId = (customerEmail ? customerEmail.toLowerCase() : '') || customerIdCol || customerPhone || customerName;
    if (customerExtId) customers.add(customerExtId);

    const staffName = pick(row, 'staff_name', 'staff name', 'team_member', 'service_provider', 'staff_member', 'team', 'staff', 'stylist', 'therapist', 'employee');
    if (staffName) staff.add(staffName);

    const serviceName = pick(row, 'service_name', 'service name', 'treatment_description', 'treatment', 'service', 'item') || 'Salon Service';
    services.add(serviceName);

    const price = parseCurrency(pick(row, 'price', 'appointment_price_gbp', 'price_gbp', 'service_price', 'amount', 'cost', 'total'));
    const statusRaw = pick(row, 'status', 'booking_state', 'booking_status', 'appointment_status', 'state').toLowerCase();
    const isCancelledOrNoShow = statusRaw.includes('cancel') || statusRaw.includes('no_show') || statusRaw.includes('no show') || statusRaw.includes('noshow');

    if (!appts.has(apptId)) {
      appts.add(apptId);
      if (!isCancelledOrNoShow) bookedValue += price;
    }

    const payAmt = parseCurrency(pick(row, 'payment_amount', 'amount_paid_gbp', 'amount_paid', 'paid_amount'));
    const finalPay = payAmt > 0 ? payAmt : statusRaw.includes('complete') || statusRaw.includes('paid') ? price : 0;
    if (finalPay > 0) {
      paymentsCount += 1;
      verifiedRevenue += finalPay;
    }
  });

  return {
    sourceSystem: source.id,
    sourceDisplayName: source.displayName,
    dateOrder,
    dryRun: true,
    rowsParsed: rows.length,
    staffCount: staff.size,
    servicesCount: services.size,
    customersCount: customers.size,
    appointmentsCount: appts.size,
    paymentsCount,
    bookedValue: Math.round(bookedValue),
    verifiedRevenue: Math.round(verifiedRevenue),
    dateRangeStart: null,
    dateRangeEnd: null,
    warnings: ['Browser preview parsed your actual file. Sign in with a real salon account to save it to the database.'],
  };
}
