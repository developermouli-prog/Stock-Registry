"""StockWise local server: SQLite database + automatic Excel workbook backup.

Run: python3 server.py
Then open: http://localhost:8000
"""
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from pathlib import Path
import json
import sqlite3
import struct
import time
import zipfile
from xml.sax.saxutils import escape

ROOT = Path(__file__).resolve().parent
DATA_DIR = ROOT / "data"
DB_PATH = DATA_DIR / "stock_registry.db"
XLSX_PATH = ROOT / "stock_registry.xlsx"


def connection():
    DATA_DIR.mkdir(exist_ok=True)
    db = sqlite3.connect(DB_PATH)
    db.execute("PRAGMA journal_mode=WAL")
    db.execute("CREATE TABLE IF NOT EXISTS stocks (id TEXT PRIMARY KEY, payload TEXT NOT NULL, updated_at TEXT NOT NULL)")
    db.execute("CREATE TABLE IF NOT EXISTS sales (id TEXT PRIMARY KEY, payload TEXT NOT NULL, updated_at TEXT NOT NULL)")
    return db


def records():
    with connection() as db:
        return [json.loads(row[0]) for row in db.execute("SELECT payload FROM stocks ORDER BY updated_at DESC")]


def sale_records():
    with connection() as db:
        return [json.loads(row[0]) for row in db.execute("SELECT payload FROM sales ORDER BY updated_at DESC")]


def excel_cell(value):
    return f'<c t="inlineStr"><is><t>{escape(str(value if value is not None else ""))}</t></is></c>'


def write_excel(rows):
    headers = ["Item name", "SKU", "Category", "Supplier", "Stock received", "Sold quantity", "Remaining stock", "Unit price", "Stock value", "Date added", "Notes"]
    sheet_rows = [headers]
    for stock in rows:
        received = int(stock.get("quantity", 0))
        sold = int(stock.get("sold", 0))
        price = float(stock.get("price", 0))
        sheet_rows.append([stock.get("name"), stock.get("sku"), stock.get("category"), stock.get("supplier"), received, sold, max(0, received - sold), price, max(0, received - sold) * price, stock.get("date"), stock.get("notes")])
    sheet_rows.append([])
    sheet_rows.append(["Sales log", "Customer name", "Phone number", "Item", "SKU", "Quantity sold", "Unit price", "Bill total", "Sale date"])
    for sale in sale_records():
        sheet_rows.append([sale.get("id"), sale.get("customerName"), sale.get("customerPhone"), sale.get("stockName"), sale.get("sku"), sale.get("quantity"), sale.get("price"), sale.get("total"), sale.get("date")])
    rows_xml = "".join(f'<row r="{i}">' + "".join(excel_cell(value) for value in row) + "</row>" for i, row in enumerate(sheet_rows, 1))
    sheet = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>' + rows_xml + "</sheetData></worksheet>"
    with zipfile.ZipFile(XLSX_PATH, "w", zipfile.ZIP_DEFLATED) as book:
        book.writestr("[Content_Types].xml", '<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>')
        book.writestr("_rels/.rels", '<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>')
        book.writestr("xl/workbook.xml", '<?xml version="1.0" encoding="UTF-8"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="Stock Registry" sheetId="1" r:id="rId1"/></sheets></workbook>')
        book.writestr("xl/_rels/workbook.xml.rels", '<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/></Relationships>')
        book.writestr("xl/worksheets/sheet1.xml", sheet)


class AppHandler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)

    def send_json(self, data, status=200):
        raw = json.dumps(data).encode()
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", len(raw))
        self.end_headers()
        self.wfile.write(raw)

    def do_GET(self):
        if self.path == "/api/stocks":
            return self.send_json(records())
        if self.path == "/api/sales":
            return self.send_json(sale_records())
        return super().do_GET()

    def do_PUT(self):
        if self.path not in ("/api/stocks", "/api/sales"):
            return self.send_error(404)
        try:
            length = int(self.headers.get("Content-Length", 0))
            items = json.loads(self.rfile.read(length))
            if not isinstance(items, list):
                raise ValueError("Expected a list")
            now = str(time.time())
            table = "stocks" if self.path == "/api/stocks" else "sales"
            with connection() as db:
                db.execute(f"DELETE FROM {table}")
                db.executemany(f"INSERT INTO {table}(id, payload, updated_at) VALUES (?, ?, ?)", [(str(item["id"]), json.dumps(item), now) for item in items])
            write_excel(records())
            self.send_json({"ok": True, "excel": XLSX_PATH.name})
        except (ValueError, KeyError, json.JSONDecodeError) as error:
            self.send_json({"error": str(error)}, 400)


if __name__ == "__main__":
    DATA_DIR.mkdir(exist_ok=True)
    write_excel(records())
    print("StockWise is running at http://localhost:8000")
    ThreadingHTTPServer(("127.0.0.1", 8000), AppHandler).serve_forever()
