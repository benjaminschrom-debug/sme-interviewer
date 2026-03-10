/**
 * Standalone PDF text extraction script.
 * Run with: node lib/pdf-extract.cjs <filepath>
 * Outputs extracted text to stdout.
 *
 * This runs outside of Next.js/Turbopack bundling to avoid
 * pdf-parse's web-worker resolution issues.
 */
const fs = require('fs');
const { PDFParse } = require('pdf-parse');

const filePath = process.argv[2];
if (!filePath) {
  process.stderr.write('Usage: node lib/pdf-extract.cjs <filepath>\n');
  process.exit(1);
}

const buffer = fs.readFileSync(filePath);
const parser = new PDFParse(new Uint8Array(buffer));
parser.getText().then(result => {
  process.stdout.write(result.text);
}).catch(err => {
  process.stderr.write(err.message + '\n');
  process.exit(1);
});
