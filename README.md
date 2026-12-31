# SmartPark – Smart Parking Management System

SmartPark is a full-stack web application connecting drivers looking for safe, affordable parking with everyday individual property owners (home driveways, garages, shop fronts, apartment bays, empty plots) and commercial parking operators (malls, hospitals, offices, parking lots).

## Tech Stack
- **Frontend:** React.js (Vite), Tailwind CSS, React Router, Lucide Icons, Leaflet / OpenStreetMap, QRCode
- **Backend:** Node.js, Express.js, JWT Auth, Multer, Nodemailer (optional), Razorpay (test mode / clearly labelled Demo Payment Mode)
- **Database:** MongoDB via Mongoose (uses `MONGODB_URI` if set, or automatically boots a persistent embedded MongoDB in `server/.mongodb-data` when no local `mongod` is running)

## Quick Start
```bash
# 1. Install dependencies (root, server, client)
npm install
npm install --prefix server
npm install --prefix client

# 2. Run both backend (port 5000) and frontend (port 5173)
npm run dev
```

## Seeded Demo Accounts
- **Customer:** `customer@smartpark.in` / `Customer@123`
- **Individual Owner:** `rajesh.owner@smartpark.in` / `Owner@123`
- **Commercial Operator:** `metro.mall@smartpark.in` / `Business@123`
- **Admin:** `admin@smartpark.in` / `Admin@123`
