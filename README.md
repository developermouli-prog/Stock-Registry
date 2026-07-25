# StockWise — Stock Registry

A self-contained stock registry admin panel. It includes:

- Dashboard metrics, date-range filter, stock movement chart, categories, and recent entries
- Stock listing with search, category/date filters, add, edit, and delete flows
- Reports with item/category/date filters and CSV export
- Local browser persistence, so it works without setting up a server during the web prototype stage

## Run it

Run `python3 server.py`, then open `http://localhost:8000`. Your data is stored in SQLite and an updated `stock_registry.xlsx` workbook is generated in this folder after every change.

## Database recommendation

The app uses **SQLite**, which is free, offline-first, has no usage or storage quota, and stores all data in a recoverable local database file. It is ideal for packaging later with Electron or Tauri.

There is no trustworthy cloud database with unlimited free storage. This local SQLite setup has no provider quota, but it is stored on the computer running the app. Keep copies of the `data` folder and `stock_registry.xlsx` in another drive/cloud service for protection against disk failure.
