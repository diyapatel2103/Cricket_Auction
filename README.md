# CricHeroes - Real-Time Cricket Auction Application

A full-stack real-time cricket auction web application inspired by IPL auctions, featuring simultaneous multi-team bidding, real-time synchronization, and strict budget enforcement.

## Technology Stack

### Frontend
- **Next.js 16.1.1** - React framework for production
- **React 19.2.3** - UI library
- **Socket.IO Client** - Real-time communication
- **TailwindCSS** - Styling framework
- **TypeScript** - Type safety

### Backend
- **Node.js** - Runtime environment
- **Express.js 5.2.1** - Web framework
- **Socket.IO 4.8.3** - Real-time bidirectional communication
- **MySQL2** - Database driver
- **MySQL** - Relational database

## Prerequisites

Before running the project, ensure you have the following installed:

1. **Node.js** (v18 or higher) - [Download here](https://nodejs.org/)
2. **MySQL** (v8 or higher) - [Download here](https://dev.mysql.com/downloads/mysql/)
3. **npm** or **yarn** - Comes with Node.js

## Database Setup

1. **Start MySQL Server**
   - Make sure your MySQL server is running on your machine

2. **Create Database**
   ```sql
   CREATE DATABASE cric_auction;
   ```

3. **Configure Database Connection**
   - The backend uses the following configuration (from `.env` file):
     - Host: `localhost`
     - User: `root`
     - Password: `` (empty)
     - Database: `cric_auction`

4. **Database Schema**
   - The application will automatically create the required tables when you run the backend
   - Tables include: Teams, Players, Auctions, Bids, etc.

## Installation & Setup

### 1. Clone/Navigate to Project Directory
```bash
cd "c:\Users\Diya\OneDrive\Desktop\MCA Project\CricHeroes"
```

### 2. Backend Setup

```bash
# Navigate to backend directory
cd backend

# Install dependencies
npm install

# The .env file should already be configured with:
# PORT=3001
# DB_HOST=localhost
# DB_USER=root
# DB_PASSWORD=
# DB_NAME=cric_auction

# Run database seed (if needed to populate initial data)
node seed.js

# Start the backend server
npm start
```

**Alternative:** For development with auto-reload:
```bash
npm run dev
```

The backend server will start on **http://localhost:3001**

### 3. Frontend Setup

Open a **new terminal window** and run:

```bash
# Navigate to frontend directory
cd "c:\Users\Diya\OneDrive\Desktop\MCA Project\CricHeroes\frontend"

# Install dependencies
npm install

# Start the development server
npm run dev
```

The frontend will start on **http://localhost:3000**

## Running the Application

### Quick Start (Both Servers)

**Terminal 1 - Backend:**
```bash
cd "c:\Users\Diya\OneDrive\Desktop\MCA Project\CricHeroes\backend"
npm start
```

**Terminal 2 - Frontend:**
```bash
cd "c:\Users\Diya\OneDrive\Desktop\MCA Project\CricHeroes\frontend"
npm run dev
```

### Accessing the Application

1. **Frontend (User Interface):** http://localhost:3000
2. **Backend API:** http://localhost:3001
3. **Auction Page:** http://localhost:3000/auction

## Project Structure

```
CricHeroes/
├── backend/
│   ├── models/          # Database models (Player, Team, etc.)
│   ├── index.js         # Main server file
│   ├── seed.js          # Database seeding script
│   ├── .env             # Environment variables
│   └── package.json     # Backend dependencies
│
└── frontend/
    ├── app/
    │   ├── auction/     # Auction page
    │   └── layout.tsx   # Root layout
    ├── package.json     # Frontend dependencies
    └── ...
```

## Features

- ✅ Real-time bidding with WebSocket (Socket.IO)
- ✅ Multi-team simultaneous bidding
- ✅ Budget enforcement (₹80 Crore per team)
- ✅ Player management (25 players with base price ₹1 Crore)
- ✅ Team dashboards
- ✅ Admin controls for auction management
- ✅ Live auction updates
- ✅ MySQL database for persistent storage

## Available Scripts

### Backend
- `npm start` - Start the production server
- `npm run dev` - Start development server with nodemon (auto-reload)
- `node seed.js` - Seed the database with initial data

### Frontend
- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm start` - Start production server
- `npm run lint` - Run ESLint

## Troubleshooting

### Backend won't start
- Ensure MySQL server is running
- Check if port 3001 is available
- Verify database credentials in `.env` file
- Make sure the `cric_auction` database exists

### Frontend won't start
- Ensure port 3000 is available
- Check if all dependencies are installed (`npm install`)
- Verify Node.js version (should be v18+)

### Real-time updates not working
- Ensure both backend and frontend are running
- Check browser console for WebSocket connection errors
- Verify backend is accessible at http://localhost:3001

### Database connection errors
- Verify MySQL is running
- Check credentials in `.env` file
- Ensure `cric_auction` database exists
- Check MySQL user permissions

## Development Notes

- The backend uses **CommonJS** module system (`require`/`module.exports`)
- The frontend uses **TypeScript** and **Next.js App Router**
- Real-time communication is handled via **Socket.IO**
- Database operations use **mysql2** with promise-based API

## Support

For issues or questions, please check:
1. Ensure all prerequisites are installed
2. Verify database is set up correctly
3. Check that both servers are running
4. Review browser console and terminal logs for errors

---

**Happy Auctioning! 🏏**
