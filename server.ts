import express, { Request, Response } from 'express';
import { createServer as createViteServer } from 'vite';
import path from 'path';
import { fileURLToPath } from 'url';
import multer from 'multer';
import * as XLSX from 'xlsx';
import { GoogleGenAI, Type, Schema } from '@google/genai';
import dotenv from 'dotenv';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT ? parseInt(process.env.PORT, 10) : 3000;

app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 50 * 1024 * 1024 }, // 50MB limit
});

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || '' });

// Transaction and Audit response schema for Gemini
const statementResponseSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    bankName: { type: Type.STRING, description: "Detected Nigerian or commercial bank name (e.g., GTBank, Access Bank, Zenith, Opay, Moniepoint, etc.)" },
    accountHolder: { type: Type.STRING, description: "Account holder name if found" },
    accountNumber: { type: Type.STRING, description: "Account number (masked or full if found)" },
    currency: { type: Type.STRING, description: "Currency code: NGN, USD, GBP, or EUR" },
    openingBalance: { type: Type.NUMBER, description: "Statement opening balance" },
    closingBalance: { type: Type.NUMBER, description: "Statement closing balance" },
    statementPeriod: { type: Type.STRING, description: "Statement start and end dates period" },
    transactions: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          date: { type: Type.STRING, description: "Transaction date (YYYY-MM-DD format)" },
          time: { type: Type.STRING, description: "Transaction time if available (HH:MM)" },
          narration: { type: Type.STRING, description: "Exact original bank narration text" },
          description: { type: Type.STRING, description: "Cleaned merchant/purpose description" },
          reference: { type: Type.STRING, description: "Transaction reference or ID if present" },
          senderOrRecipient: { type: Type.STRING, description: "Sender or beneficiary name if present" },
          credit: { type: Type.NUMBER, description: "Credit amount if money received (0 if none)" },
          debit: { type: Type.NUMBER, description: "Debit amount if money sent/deducted (0 if none)" },
          status: { type: Type.STRING, description: "Successful, Failed, Reversed, Refunded, or Pending" },
          runningBalance: { type: Type.NUMBER, description: "Running balance after transaction if available, else 0" },
          channel: { type: Type.STRING, description: "POS, Transfer, ATM, USSD, Web, Mobile, or Bank Charge" },
          bankCharges: { type: Type.NUMBER, description: "Bank charge amount included in this transaction if any" },
          category: { type: Type.STRING, description: "Category based on actual description (e.g. Salary, Business Sales, Transfers Sent, POS Transactions, Food and Groceries, Fuel and Transportation, Electricity and Utilities, Airtime and Data, NIP Transfer Fees, VAT on Bank Charges, EMTL / Stamp Duty, SMS Charges, Failed Transactions, Reversed Transactions)" },
          confidence: { type: Type.STRING, description: "High, Medium, Low, or Manual Review Required" }
        },
        required: ["date", "narration", "credit", "debit", "status", "category"]
      }
    }
  },
  required: ["bankName", "openingBalance", "closingBalance", "transactions"]
};

// Safe JSON parser handling potential truncation in large statements
function parseJSONSafely(text: string) {
  try {
    return JSON.parse(text);
  } catch (e) {
    let cleaned = text.trim();
    const lastBrace = cleaned.lastIndexOf('}');
    if (lastBrace > 0 && !cleaned.endsWith('}')) {
      cleaned = cleaned.substring(0, lastBrace + 1);
    }
    let openBraces = (cleaned.match(/{/g) || []).length;
    let closeBraces = (cleaned.match(/}/g) || []).length;
    let openBrackets = (cleaned.match(/\[/g) || []).length;
    let closeBrackets = (cleaned.match(/\]/g) || []).length;

    for (let i = 0; i < openBrackets - closeBrackets; i++) cleaned += ']';
    for (let i = 0; i < openBraces - closeBraces; i++) cleaned += '}';
    return JSON.parse(cleaned);
  }
}

// API endpoint to parse bank statement files
app.post('/api/audit/parse', upload.single('file'), async (req: Request, res: Response) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }

    const file = req.file;
    const mimeType = file.mimetype;
    const originalName = file.originalname.toLowerCase();
    const manualBank = req.body.bankName || '';
    const manualCurrency = req.body.currency || 'NGN';

    let extractedText = '';
    let isSpreadsheet = false;
    let spreadsheetData: any[] = [];

    // Process based on file type
    if (originalName.endsWith('.xlsx') || originalName.endsWith('.xls') || mimeType.includes('spreadsheet') || mimeType.includes('excel')) {
      isSpreadsheet = true;
      const workbook = XLSX.read(file.buffer, { type: 'buffer' });
      const sheetName = workbook.SheetNames[0];
      const sheet = workbook.Sheets[sheetName];
      spreadsheetData = XLSX.utils.sheet_to_json(sheet, { header: 1 });
      extractedText = spreadsheetData.slice(0, 300).map(row => (row as any[]).join(' | ')).join('\n');
    } else if (originalName.endsWith('.csv') || mimeType.includes('csv')) {
      isSpreadsheet = true;
      const csvStr = file.buffer.toString('utf8');
      const workbook = XLSX.read(csvStr, { type: 'string' });
      const sheetName = workbook.SheetNames[0];
      const sheet = workbook.Sheets[sheetName];
      spreadsheetData = XLSX.utils.sheet_to_json(sheet, { header: 1 });
      extractedText = spreadsheetData.slice(0, 300).map(row => (row as any[]).join(' | ')).join('\n');
    } else if (mimeType.includes('pdf') || mimeType.includes('image') || originalName.endsWith('.pdf') || originalName.endsWith('.jpg') || originalName.endsWith('.jpeg') || originalName.endsWith('.png') || originalName.endsWith('.webp')) {
      // PDF or Image -> Use Gemini Multimodal Vision / Document processing
      const base64Data = file.buffer.toString('base64');
      
      const prompt = `You are PRINCE STATEMENT OF ACCOUNT AUDITOR. Analyze this bank statement document (${originalName}).
Extract all transactions, opening balance, closing balance, statement period, account details, and bank name.
Ensure accurate classification of credits, debits, failed transactions, reversals, refunds, VAT, EMTL/Stamp duty, NIP transfer fees, SMS charges, and bank charges.
For each transaction, assign the correct category based on the actual narration description.
Return structured JSON matching the requested schema.`;

      const model = ai.models.generateContent({
        model: 'gemini-3.5-flash-lite',
        contents: [
          {
            role: 'user',
            parts: [
              { text: prompt },
              {
                inlineData: {
                  mimeType: mimeType || 'application/pdf',
                  data: base64Data
                }
              }
            ]
          }
        ],
        config: {
          responseMimeType: 'application/json',
          responseSchema: statementResponseSchema,
          temperature: 0.1,
          maxOutputTokens: 65536,
        }
      });

      const response = await model;
      const resultText = response.text;
      if (!resultText) {
        throw new Error('Failed to extract statement data from AI model.');
      }

      const parsedData = parseJSONSafely(resultText);
      if (manualBank && (!parsedData.bankName || parsedData.bankName === 'Unknown')) {
        parsedData.bankName = manualBank;
      }
      if (manualCurrency) {
        parsedData.currency = manualCurrency;
      }

      return res.json({ success: true, data: parsedData });
    } else {
      // Fallback for text or other formats
      extractedText = file.buffer.toString('utf8').substring(0, 50000);
    }

    // If it's a spreadsheet or text, process with Gemini text model
    const prompt = `You are PRINCE STATEMENT OF ACCOUNT AUDITOR. Analyze this extracted bank statement data/text:
${extractedText}

Extract all transactions, opening balance, closing balance, statement period, account details, and bank name.
Ensure accurate classification of credits, debits, failed transactions, reversals, refunds, VAT, EMTL/Stamp duty, NIP fees, and charges.
Assign accurate categories based on narration descriptions.
Return structured JSON matching the requested schema.`;

    const model = ai.models.generateContent({
      model: 'gemini-3.5-flash-lite',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        responseSchema: statementResponseSchema,
        temperature: 0.1,
        maxOutputTokens: 65536,
      }
    });

    const response = await model;
    const resultText = response.text;
    if (!resultText) {
      throw new Error('Failed to process spreadsheet/text data with AI model.');
    }

    const parsedData = parseJSONSafely(resultText);
    if (manualBank) parsedData.bankName = manualBank;
    if (manualCurrency) parsedData.currency = manualCurrency;

    return res.json({ success: true, data: parsedData });

  } catch (error: any) {
    console.error('Error parsing bank statement:', error);
    return res.status(500).json({ error: error.message || 'Failed to parse bank statement' });
  }
});

// Endpoint to recategorize or apply custom rules
app.post('/api/audit/categorize', async (req: Request, res: Response) => {
  try {
    const { transactions, rules } = req.body;
    // Apply rules or AI assistance if requested
    return res.json({ success: true, transactions });
  } catch (error: any) {
    return res.status(500).json({ error: error.message });
  }
});

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const viteServer = await createViteServer({
      server: { middlewareMode: true, hmr: false },
      appType: 'spa',
    });
    app.use(viteServer.middlewares);
  } else {
    app.use(express.static(path.resolve(__dirname, 'dist')));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(__dirname, 'dist', 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`PRINCE STATEMENT OF ACCOUNT AUDITOR running on http://localhost:${PORT}`);
  });
}

startServer();
