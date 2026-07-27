# Smart Parking Dashboard

This workspace now contains:

- A Next.js 16 frontend dashboard for parking operations
- A Java HTTP backend with REST endpoints for entry, exit, search, and fee calculation
- A production-style architecture that can be expanded with a real database later

## Run the backend

From the project root:

```bash
cd java
javac -d out $(find src/main/java -name "*.java" | sort)
java -cp out com.parking.ParkingHttpServer
```

The server will run on http://localhost:8080.

## Run the frontend

In a separate terminal:

```bash
npm install
npm run dev
```

Then open http://localhost:3000.

## API endpoints

- GET /health
- POST /api/parking/entry
- POST /api/parking/exit
- GET /api/parking/search?plate=MH12DK4291
- GET /api/parking/active
