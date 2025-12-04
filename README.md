# Trip Planner App

A simple web application that helps users plan trips with friends by calculating an optimal meeting point based on everyone's location.

## Features

- User authentication (signup/login with secure password hashing)
- Friend management (add/remove friends by username)
- Location tracking (automatic via browser API or manual entry)
- Trip planning with geographic midpoint calculation
- Distance calculation for all participants from the meeting point

## Tech Stack

### Frontend
- HTML
- CSS (vanilla, no frameworks)
- Vanilla JavaScript (no frameworks)

### Backend
- Node.js
- Express.js
- express-session for authentication

### Database
- MongoDB with Mongoose

## Installation

1. Clone or download this project

2. Install dependencies:
```bash
npm install
```

3. Create a `.env` file from `.env.example`:
```bash
cp .env.example .env
```

4. Update the `.env` file with your MongoDB connection string:
```
MONGODB_URI=mongodb://localhost:27017/trip-planner
SESSION_SECRET=your-secret-key-here
PORT=3000
```

5. Make sure MongoDB is running on your system

6. Start the server:
```bash
npm start
```

7. Visit `http://localhost:3000` in your browser

## Usage

### Getting Started

1. **Sign Up**: Create a new account with a username and password (minimum 6 characters)

2. **Login**: Use your credentials to log in

3. **Set Location**: On the home page, allow the browser to access your location or enter coordinates manually

### Managing Friends

1. Navigate to "Manage Friends" from the home page

2. Add friends by entering their username

3. View your friends list with their locations

4. Remove friends as needed

### Planning a Trip

1. Go to "Plan a Trip" from the home page

2. Select friends to include in the trip (you are automatically included)

3. Click "Plan Trip" to calculate the meeting point

4. View the meeting point coordinates and each participant's distance from it

## How It Works

### Location Calculation

- The app uses the **Haversine formula** to calculate distances between coordinates
- The meeting point is calculated as a simple **geographic midpoint** (average of all latitudes and longitudes)
- All calculations are done server-side with no external APIs

### Security

- Passwords are hashed using bcrypt before storage
- Sessions are managed with express-session
- Protected routes require authentication

## Project Structure

```
trip-planner-app/
├── server.js                 # Main Express application
├── package.json              # Dependencies and scripts
├── .env.example              # Environment variables template
├── README.md                 # This file
├── config/
│   └── db.js                 # MongoDB connection
├── models/
│   └── User.js               # User model
├── middleware/
│   └── authMiddleware.js     # Authentication middleware
├── routes/
│   ├── authRoutes.js         # Authentication routes
│   └── apiRoutes.js          # API routes (friends, users, trip)
└── public/
    ├── index.html            # Login/signup page
    ├── home.html             # Landing page
    ├── friends.html          # Manage friends page
    ├── trip.html             # Plan trip page
    ├── css/
    │   └── styles.css        # All styles
    └── js/
        └── main.js           # All frontend JavaScript
```

## API Endpoints

### Authentication
- `POST /api/auth/register` - Register a new user
- `POST /api/auth/login` - Login
- `POST /api/auth/logout` - Logout

### User
- `GET /api/users/me` - Get current user info
- `PUT /api/users/location` - Update user location

### Friends
- `GET /api/friends` - Get user's friends
- `POST /api/friends` - Add a friend
- `DELETE /api/friends/:username` - Remove a friend

### Trip
- `POST /api/trip/plan` - Calculate meeting point and distances

## Notes

- The app uses in-memory session storage (sessions will be lost on server restart)
- No external mapping APIs are used
- Geolocation requires HTTPS in production (or localhost for development)
- All users must have their location set before planning a trip together
