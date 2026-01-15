import type {
  Currency,
  TransactionType,
  WiseTransaction,
  WiseTransactionType,
  WiseDetailsType,
  WiseParseResult,
  WiseParsedTransaction,
  WiseConversion,
} from "../types";

export interface ParsedTransaction {
  date: string;
  description: string;
  amount: number;
  currency: Currency;
  type: TransactionType;
  originalRow: Record<string, string>;
}

export interface ParseResult {
  transactions: ParsedTransaction[];
  format: "wise" | "mashreq" | "unknown";
  errors: string[];
}

// Supported currencies mapping
const CURRENCY_MAP: Record<string, Currency> = {
  USD: "USD",
  AED: "AED",
  BRL: "BRL",
  THB: "THB",
};

// Parse a single CSV line handling quoted values with commas inside
function parseCSVLine(line: string): string[] {
  const result: string[] = [];
  let current = "";
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const char = line[i];

    if (char === '"') {
      if (inQuotes && line[i + 1] === '"') {
        // Escaped quote
        current += '"';
        i++;
      } else {
        // Toggle quote state
        inQuotes = !inQuotes;
      }
    } else if (char === "," && !inQuotes) {
      result.push(current.trim());
      current = "";
    } else {
      current += char;
    }
  }
  // Don't forget the last field
  result.push(current.trim());

  return result;
}

// Parse CSV string into array of objects
function parseCSVToRows(csvContent: string): Record<string, string>[] {
  const lines = csvContent.trim().split("\n");
  if (lines.length < 2) return [];

  // Parse header row
  const headers = parseCSVLine(lines[0]);

  // Parse data rows
  const rows: Record<string, string>[] = [];
  for (let i = 1; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;

    const values = parseCSVLine(line);

    // Create row object - map by header index
    const row: Record<string, string> = {};
    headers.forEach((header, index) => {
      row[header] = values[index] || "";
    });
    rows.push(row);
  }

  return rows;
}

// Helper to get value from row with case-insensitive key lookup
function getRowValue(row: Record<string, string>, ...keys: string[]): string {
  for (const key of keys) {
    // Try exact match first
    if (row[key] !== undefined) return row[key];

    // Try case-insensitive match
    const lowerKey = key.toLowerCase();
    for (const rowKey of Object.keys(row)) {
      if (rowKey.toLowerCase() === lowerKey) {
        return row[rowKey];
      }
    }
  }
  return "";
}

// Detect CSV format based on headers
function detectFormat(headers: string[]): "wise" | "mashreq" | "unknown" {
  const headerSet = new Set(headers.map((h) => h.toLowerCase().trim()));

  // Wise format has specific columns
  if (
    headerSet.has("transferwise id") ||
    (headerSet.has("currency") &&
      headerSet.has("amount") &&
      headerSet.has("merchant"))
  ) {
    return "wise";
  }

  // Mashreq format typically has Description and Amount columns but no Currency
  if (
    headerSet.has("description") &&
    headerSet.has("amount") &&
    !headerSet.has("currency")
  ) {
    return "mashreq";
  }

  return "unknown";
}

// Parse date from DD-MM-YYYY format (Wise)
function parseWiseDate(dateStr: string): string {
  const parts = dateStr.split("-");
  if (parts.length === 3) {
    const [day, month, year] = parts;
    return `${year}-${month.padStart(2, "0")}-${day.padStart(2, "0")}`;
  }
  return dateStr;
}

// Parse date from YYYY-MM-DD format (Mashreq)
function parseMashreqDate(dateStr: string): string {
  // Already in ISO format
  return dateStr;
}

// Parse Wise CSV format
function parseWiseFormat(rows: Record<string, string>[]): ParsedTransaction[] {
  const transactions: ParsedTransaction[] = [];

  for (const row of rows) {
    const amountStr = getRowValue(row, "Amount", "amount") || "0";
    const amount = parseFloat(amountStr.replace(/,/g, ""));

    // Skip zero or invalid amounts
    if (isNaN(amount) || amount === 0) continue;

    const currencyStr = (
      getRowValue(row, "Currency", "currency") || "USD"
    ).toUpperCase();
    const currency = CURRENCY_MAP[currencyStr] || "USD";

    const dateStr = getRowValue(row, "Date", "date");
    const date = parseWiseDate(dateStr);

    // Get description from Merchant or Description field
    const description =
      getRowValue(row, "Merchant", "merchant") ||
      getRowValue(row, "Description", "description") ||
      "Unknown";

    transactions.push({
      date,
      description,
      amount: Math.abs(amount),
      currency,
      type: amount < 0 ? "expense" : "income",
      originalRow: row,
    });
  }

  return transactions;
}

// Parse Mashreq CSV format
function parseMashreqFormat(
  rows: Record<string, string>[],
): ParsedTransaction[] {
  const transactions: ParsedTransaction[] = [];

  for (const row of rows) {
    const amountStr = getRowValue(row, "Amount", "amount") || "0";
    const amount = parseFloat(amountStr.replace(/,/g, ""));

    // Skip zero or invalid amounts
    if (isNaN(amount) || amount === 0) continue;

    // Mashreq is always AED
    const currency: Currency = "AED";

    const dateStr = getRowValue(row, "Date", "date");
    const date = parseMashreqDate(dateStr);

    const description =
      getRowValue(row, "Description", "description") || "Unknown";

    transactions.push({
      date,
      description,
      amount: Math.abs(amount),
      currency,
      type: amount < 0 ? "expense" : "income",
      originalRow: row,
    });
  }

  return transactions;
}

// Main function to parse bank statement CSV
export function parseBankStatementCSV(csvContent: string): ParseResult {
  const errors: string[] = [];

  try {
    const rows = parseCSVToRows(csvContent);

    if (rows.length === 0) {
      return {
        transactions: [],
        format: "unknown",
        errors: ["No data rows found in CSV"],
      };
    }

    // Get headers from first row keys
    const headers = Object.keys(rows[0]);
    const format = detectFormat(headers);

    let transactions: ParsedTransaction[] = [];

    switch (format) {
      case "wise":
        transactions = parseWiseFormat(rows);
        break;
      case "mashreq":
        transactions = parseMashreqFormat(rows);
        break;
      default:
        errors.push("Unknown CSV format. Supported formats: Wise, Mashreq");
    }

    // Sort by date descending
    transactions.sort(
      (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime(),
    );

    return {
      transactions,
      format,
      errors,
    };
  } catch (error) {
    return {
      transactions: [],
      format: "unknown",
      errors: [
        `Failed to parse CSV: ${error instanceof Error ? error.message : "Unknown error"}`,
      ],
    };
  }
}

// Helper to categorize transactions based on description
export function categorizeTransaction(description: string): string {
  const desc = description.toLowerCase();

  // Food & Dining
  if (
    desc.includes("restaurant") ||
    desc.includes("cafe") ||
    desc.includes("food") ||
    desc.includes("uber eats") ||
    desc.includes("deliveroo") ||
    desc.includes("talabat") ||
    desc.includes("zomato") ||
    desc.includes("grab")
  ) {
    return "Food & Dining";
  }

  // Transportation
  if (
    desc.includes("uber") ||
    desc.includes("careem") ||
    desc.includes("taxi") ||
    desc.includes("petrol") ||
    desc.includes("gas station") ||
    desc.includes("parking")
  ) {
    return "Transportation";
  }

  // Shopping
  if (
    desc.includes("amazon") ||
    desc.includes("noon") ||
    desc.includes("mall") ||
    desc.includes("store") ||
    desc.includes("shop") ||
    desc.includes("tops") ||
    desc.includes("central")
  ) {
    return "Shopping";
  }

  // Utilities
  if (
    desc.includes("dewa") ||
    desc.includes("electric") ||
    desc.includes("water") ||
    desc.includes("internet") ||
    desc.includes("du ") ||
    desc.includes("etisalat")
  ) {
    return "Utilities";
  }

  // Entertainment
  if (
    desc.includes("netflix") ||
    desc.includes("spotify") ||
    desc.includes("cinema") ||
    desc.includes("game") ||
    desc.includes("openai") ||
    desc.includes("chatgpt")
  ) {
    return "Entertainment";
  }

  // Transfer
  if (
    desc.includes("transfer") ||
    desc.includes("sent") ||
    desc.includes("received")
  ) {
    return "Transfer";
  }

  // Salary
  if (desc.includes("salary") || desc.includes("payroll")) {
    return "Salary";
  }

  return "Other";
}

// ============================================
// ADVANCED WISE CSV PARSER
// ============================================

// Parse Wise details type from string
function parseWiseDetailsType(typeStr: string): WiseDetailsType {
  const upper = typeStr.toUpperCase().trim();
  switch (upper) {
    case "CARD":
      return "CARD";
    case "TRANSFER":
      return "TRANSFER";
    case "DEPOSIT":
      return "DEPOSIT";
    case "CONVERSION":
      return "CONVERSION";
    default:
      return "UNKNOWN";
  }
}

// Parse Wise transaction type from string
function parseWiseTransactionType(typeStr: string): WiseTransactionType {
  return typeStr.toUpperCase().trim() === "CREDIT" ? "CREDIT" : "DEBIT";
}

// Extract original merchant amount from description
// e.g., "Card transaction of 21.40 USD issued by Claude.ai" -> { amount: 21.40, currency: "USD" }
function extractMerchantAmount(
  description: string,
): { amount: number; currency: Currency } | null {
  // Pattern: "Card transaction of X.XX CUR issued by..."
  const match = description.match(
    /Card transaction of ([\d,]+\.?\d*)\s+(\w+)\s+issued by/i,
  );
  if (match) {
    const amount = parseFloat(match[1].replace(/,/g, ""));
    const currencyStr = match[2].toUpperCase();
    const currency = CURRENCY_MAP[currencyStr];
    if (!isNaN(amount) && currency) {
      return { amount, currency };
    }
  }
  return null;
}

// Parse a single Wise CSV row into WiseTransaction
function parseWiseRow(row: Record<string, string>): WiseTransaction | null {
  const id = getRowValue(row, "TransferWise ID");
  if (!id) return null;

  const amountStr = getRowValue(row, "Amount", "amount") || "0";
  const amount = parseFloat(amountStr.replace(/,/g, ""));

  const currencyStr = (
    getRowValue(row, "Currency", "currency") || "USD"
  ).toUpperCase();
  const currency = CURRENCY_MAP[currencyStr] || "USD";

  const dateStr = getRowValue(row, "Date", "date");
  const date = parseWiseDate(dateStr);
  const dateTime = getRowValue(row, "Date Time");

  const description = getRowValue(row, "Description", "description") || "";
  const merchant = getRowValue(row, "Merchant", "merchant") || "";

  const transactionType = parseWiseTransactionType(
    getRowValue(row, "Transaction Type"),
  );
  const detailsType = parseWiseDetailsType(
    getRowValue(row, "Transaction Details Type"),
  );

  const feesStr = getRowValue(row, "Total fees") || "0";
  const fees = parseFloat(feesStr.replace(/,/g, "")) || 0;

  const exchangeFromStr = getRowValue(row, "Exchange From").toUpperCase();
  const exchangeToStr = getRowValue(row, "Exchange To").toUpperCase();
  const exchangeRateStr = getRowValue(row, "Exchange Rate");
  const exchangeToAmountStr = getRowValue(row, "Exchange To Amount");

  const exchangeFrom = CURRENCY_MAP[exchangeFromStr] || null;
  const exchangeTo = CURRENCY_MAP[exchangeToStr] || null;
  const exchangeRate = exchangeRateStr
    ? parseFloat(exchangeRateStr.replace(/,/g, ""))
    : null;
  const exchangeToAmount = exchangeToAmountStr
    ? parseFloat(exchangeToAmountStr.replace(/,/g, ""))
    : null;

  return {
    id,
    date,
    dateTime,
    amount,
    currency,
    description,
    merchant,
    transactionType,
    detailsType,
    fees,
    exchangeFrom,
    exchangeTo,
    exchangeRate,
    exchangeToAmount,
    originalRow: row,
  };
}

// Parse multiple Wise CSV files and merge them
export function parseWiseCSVAdvanced(csvContents: string[]): WiseParseResult {
  const allRawTransactions: WiseTransaction[] = [];
  const errors: string[] = [];

  // Parse all files
  for (const csvContent of csvContents) {
    try {
      const rows = parseCSVToRows(csvContent);
      for (const row of rows) {
        const tx = parseWiseRow(row);
        if (tx) {
          allRawTransactions.push(tx);
        }
      }
    } catch (error) {
      errors.push(
        `Failed to parse CSV: ${error instanceof Error ? error.message : "Unknown error"}`,
      );
    }
  }

  // Group transactions by TransferWise ID
  const groupedById = new Map<string, WiseTransaction[]>();
  for (const tx of allRawTransactions) {
    const existing = groupedById.get(tx.id) || [];
    existing.push(tx);
    groupedById.set(tx.id, existing);
  }

  const finalTransactions: WiseParsedTransaction[] = [];
  const conversions: WiseConversion[] = [];
  const fees: WiseParsedTransaction[] = [];
  const processedIds = new Set<string>();
  let duplicatesRemoved = 0;

  // Process each group
  for (const [id, txGroup] of groupedById) {
    if (processedIds.has(id)) continue;
    processedIds.add(id);

    // Check if this is a conversion (CONVERSION type)
    const conversionTx = txGroup.find((tx) => tx.detailsType === "CONVERSION");
    if (conversionTx) {
      // Find both legs of the conversion
      const debitLeg = txGroup.find((tx) => tx.transactionType === "DEBIT");
      const creditLeg = txGroup.find((tx) => tx.transactionType === "CREDIT");

      if (debitLeg && creditLeg) {
        // This is a currency conversion - skip it but record for display
        conversions.push({
          id,
          date: debitLeg.date,
          fromAmount: Math.abs(debitLeg.amount),
          fromCurrency: debitLeg.currency,
          toAmount: Math.abs(creditLeg.amount),
          toCurrency: creditLeg.currency,
          exchangeRate: debitLeg.exchangeRate || creditLeg.exchangeRate || 0,
          fees: debitLeg.fees + creditLeg.fees,
        });

        // Extract fees from conversion if any
        const totalFees = debitLeg.fees + creditLeg.fees;
        if (totalFees > 0) {
          fees.push({
            date: debitLeg.date,
            description: `Wise conversion fee (${debitLeg.currency} → ${creditLeg.currency})`,
            amount: totalFees,
            currency: debitLeg.currency, // Fee is in source currency
            type: "expense",
            originalRow: debitLeg.originalRow,
            wiseId: id,
          });
        }

        duplicatesRemoved += txGroup.length;
        continue;
      } else if (txGroup.length === 1 && conversionTx) {
        // Single-leg conversion (internal move like "Moved to Basics")
        // Skip it
        duplicatesRemoved += 1;
        continue;
      }
    }

    // Handle cross-currency card transactions
    // If multiple transactions with same ID and different currencies, pick the merchant currency
    if (txGroup.length > 1) {
      const cardTxs = txGroup.filter((tx) => tx.detailsType === "CARD");
      if (cardTxs.length > 1) {
        // Find the one with exchange info - that's the source balance
        // We want to import the TARGET currency (merchant's currency)
        const sourceBalanceTx = cardTxs.find(
          (tx) => tx.exchangeFrom && tx.exchangeTo,
        );
        if (sourceBalanceTx) {
          // Extract merchant amount from description
          const merchantAmount = extractMerchantAmount(
            sourceBalanceTx.description,
          );
          if (merchantAmount) {
            // Extract fee if any
            if (sourceBalanceTx.fees > 0) {
              fees.push({
                date: sourceBalanceTx.date,
                description: `Wise fee: ${sourceBalanceTx.merchant || "Card transaction"}`,
                amount: sourceBalanceTx.fees,
                currency: sourceBalanceTx.currency,
                type: "expense",
                originalRow: sourceBalanceTx.originalRow,
                wiseId: id,
              });
            }

            // Import using merchant's original currency and amount
            finalTransactions.push({
              date: sourceBalanceTx.date,
              description:
                sourceBalanceTx.merchant ||
                sourceBalanceTx.description ||
                "Card transaction",
              amount: merchantAmount.amount,
              currency: merchantAmount.currency,
              type:
                sourceBalanceTx.transactionType === "DEBIT"
                  ? "expense"
                  : "income",
              originalRow: sourceBalanceTx.originalRow,
              wiseId: id,
            });

            duplicatesRemoved += txGroup.length - 1;
            continue;
          }
        }
      }
    }

    // Process regular transactions (single transaction per ID or no special handling needed)
    for (const tx of txGroup) {
      // Skip if already handled
      if (tx.detailsType === "CONVERSION") continue;

      // Extract fees
      if (tx.fees > 0) {
        fees.push({
          date: tx.date,
          description: `Wise fee: ${tx.merchant || tx.description || "Transaction"}`,
          amount: tx.fees,
          currency: tx.currency,
          type: "expense",
          originalRow: tx.originalRow,
          wiseId: tx.id,
        });
      }

      // Handle cross-currency card transaction (single file case)
      if (tx.detailsType === "CARD" && tx.exchangeFrom && tx.exchangeTo) {
        const merchantAmount = extractMerchantAmount(tx.description);
        if (merchantAmount) {
          finalTransactions.push({
            date: tx.date,
            description: tx.merchant || tx.description || "Card transaction",
            amount: merchantAmount.amount,
            currency: merchantAmount.currency,
            type: tx.transactionType === "DEBIT" ? "expense" : "income",
            originalRow: tx.originalRow,
            wiseId: tx.id,
          });
          continue;
        }
      }

      // Regular transaction
      // Skip zero amounts
      if (tx.amount === 0) continue;

      finalTransactions.push({
        date: tx.date,
        description: tx.merchant || tx.description || "Transaction",
        amount: Math.abs(tx.amount),
        currency: tx.currency,
        type: tx.transactionType === "DEBIT" ? "expense" : "income",
        originalRow: tx.originalRow,
        wiseId: tx.id,
      });
    }
  }

  // Sort transactions by date descending
  finalTransactions.sort(
    (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime(),
  );
  fees.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  conversions.sort(
    (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime(),
  );

  return {
    transactions: finalTransactions,
    conversions,
    fees,
    duplicatesRemoved,
    rawTransactions: allRawTransactions,
    fileCount: csvContents.length,
  };
}

// Convert WiseParsedTransaction to regular ParsedTransaction for import
export function wiseToStandardTransaction(
  wiseTx: WiseParsedTransaction,
): ParsedTransaction {
  return {
    date: wiseTx.date,
    description: wiseTx.description,
    amount: wiseTx.amount,
    currency: wiseTx.currency,
    type: wiseTx.type,
    originalRow: wiseTx.originalRow,
  };
}
