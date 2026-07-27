package com.parking;

import java.sql.SQLException;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.Optional;

public class ParkingServiceTest {

    private static int totalTests = 0;
    private static int passedTests = 0;

    public static void main(String[] args) {
        System.out.println("==================================================");
        System.out.println("Running Java Backend Unit Tests...");
        System.out.println("==================================================");

        runTest("VehicleType Enum Verification", ParkingServiceTest::testVehicleType);
        runTest("AuthRequest Record Verification", ParkingServiceTest::testAuthRequest);
        runTest("ParkingTicket Object Construction", ParkingServiceTest::testParkingTicket);
        runTest("Database User Registration & Authentication", ParkingServiceTest::testDatabaseUserAuth);
        runTest("Database Ticket Entry & Active Search", ParkingServiceTest::testDatabaseTicketEntry);
        runTest("Database Ticket Checkout & Fees", ParkingServiceTest::testDatabaseTicketCheckout);
        runTest("Database Dashboard Summary Calculation", ParkingServiceTest::testDashboardSummary);

        System.out.println("==================================================");
        System.out.println("Test execution completed: " + passedTests + " / " + totalTests + " tests passed.");
        System.out.println("==================================================");

        if (passedTests < totalTests) {
            System.exit(1);
        } else {
            System.exit(0);
        }
    }

    private static void runTest(String name, TestRunnable test) {
        totalTests++;
        try {
            test.run();
            System.out.println("[PASS] " + name);
            passedTests++;
        } catch (Throwable t) {
            System.err.println("[FAIL] " + name);
            t.printStackTrace();
        }
    }

    interface TestRunnable {
        void run() throws Exception;
    }

    private static void assertEquals(Object expected, Object actual, String msg) {
        if (expected == null && actual == null) return;
        if (expected != null && expected.equals(actual)) return;
        throw new AssertionError(msg + " - Expected: [" + expected + "], Actual: [" + actual + "]");
    }

    private static void assertTrue(boolean condition, String msg) {
        if (!condition) {
            throw new AssertionError(msg);
        }
    }

    // --- Unit Test Implementations ---

    private static void testVehicleType() {
        assertEquals("CAR", VehicleType.CAR.name(), "Enum name matches");
        assertEquals("SUV", VehicleType.SUV.name(), "Enum name matches");
        assertEquals("BIKE", VehicleType.BIKE.name(), "Enum name matches");
        assertEquals("TRUCK", VehicleType.TRUCK.name(), "Enum name matches");
        assertEquals(4, VehicleType.values().length, "Four types defined");
    }

    private static void testAuthRequest() {
        AuthRequest req = new AuthRequest("testuser", "pass123");
        assertEquals("testuser", req.username(), "Username matches");
        assertEquals("pass123", req.password(), "Password matches");
    }

    private static void testParkingTicket() {
        ParkingTicket ticket1 = new ParkingTicket("MH12DK4291", VehicleType.CAR, "A-01");
        assertEquals("MH12DK4291", ticket1.getPlate(), "Plate is capitalized");
        assertEquals("A-01", ticket1.getSlot(), "Slot is saved");
        assertEquals(40.0, ticket1.getHourlyRate(), "CAR hourly rate is 40.0");
        assertTrue(ticket1.getId().startsWith("PK-"), "Ticket ID starts with PK-");

        ParkingTicket ticket2 = new ParkingTicket("MH12DK4292", VehicleType.SUV, "B-03");
        assertEquals(60.0, ticket2.getHourlyRate(), "SUV hourly rate is 60.0");

        ParkingTicket ticket3 = new ParkingTicket("MH12DK4293", VehicleType.BIKE, "C-05");
        assertEquals(20.0, ticket3.getHourlyRate(), "BIKE hourly rate is 20.0");

        ParkingTicket ticket4 = new ParkingTicket("MH12DK4294", VehicleType.TRUCK, "D-02");
        assertEquals(120.0, ticket4.getHourlyRate(), "TRUCK hourly rate is 120.0");
    }

    private static void testDatabaseUserAuth() throws SQLException {
        try (DatabaseStore store = new DatabaseStore()) {
            // Clean/ensure admin works
            Optional<Map<String, Object>> authAdmin = store.authenticate("admin", "admin123");
            assertTrue(authAdmin.isPresent(), "Default admin authentication succeeds");
            assertEquals("Administrator", authAdmin.get().get("fullName"), "Admin full name is correct");

            // Test registration
            String user = "testuser_" + System.currentTimeMillis();
            Optional<Map<String, Object>> registered = store.registerUser(user, "mypas", "Test User");
            assertTrue(registered.isPresent(), "Registration returns user map");
            assertEquals(user, registered.get().get("username"), "Username is saved");

            // Test authentication of newly registered user
            Optional<Map<String, Object>> authNew = store.authenticate(user, "mypas");
            assertTrue(authNew.isPresent(), "New user authentication succeeds");
            assertEquals("Test User", authNew.get().get("fullName"), "New user full name is correct");
        }
    }

    private static void testDatabaseTicketEntry() throws SQLException {
        try (DatabaseStore store = new DatabaseStore()) {
            String plate = "TEST-" + System.currentTimeMillis();
            ParkingTicket ticket = new ParkingTicket(plate, VehicleType.CAR, "A-15");
            store.insertTicket(ticket);

            Optional<ParkingTicket> found = store.findActiveByPlate(plate);
            assertTrue(found.isPresent(), "Active ticket found by plate");
            assertEquals(ticket.getId(), found.get().getId(), "Found ticket ID matches");
            assertEquals("A-15", found.get().getSlot(), "Found ticket slot matches");

            Optional<ParkingTicket> foundById = store.findActiveById(ticket.getId());
            assertTrue(foundById.isPresent(), "Active ticket found by ID");
            assertEquals(plate, foundById.get().getPlate(), "Found ticket plate matches");
        }
    }

    private static void testDatabaseTicketCheckout() throws SQLException {
        // Use ParkingService to test billing calculations too
        ParkingService service = new ParkingService();
        String plate = "CHKT-" + System.currentTimeMillis();
        ParkingTicket ticket = service.issueTicket(plate, VehicleType.CAR, "A-20");

        // Force check in database
        Optional<ParkingTicket> active = service.findActiveByPlate(plate);
        assertTrue(active.isPresent(), "Ticket is active before checkout");

        // Checkout the ticket
        ParkingService.TicketReceipt receipt = service.checkout(ticket.getId());
        assertEquals(ticket.getId(), receipt.ticket().getId(), "Receipt ticket ID matches");
        assertEquals(40.0, receipt.fee(), "Under 1 hour stay billed for exactly 1 hour");

        // Verify inactive in database
        Optional<ParkingTicket> activeAfter = service.findActiveByPlate(plate);
        assertTrue(activeAfter.isEmpty(), "Ticket is no longer active after checkout");
    }

    private static void testDashboardSummary() throws SQLException {
        ParkingService service = new ParkingService();
        Map<String, Object> summaryBefore = service.getDashboardSummary(240);
        int occupiedBefore = ((Number) summaryBefore.get("occupied")).intValue();

        // Issue new ticket
        String plate = "SUMM-" + System.currentTimeMillis();
        service.issueTicket(plate, VehicleType.SUV, "B-10");

        Map<String, Object> summaryAfter = service.getDashboardSummary(240);
        int occupiedAfter = ((Number) summaryAfter.get("occupied")).intValue();
        assertEquals(occupiedBefore + 1, occupiedAfter, "Occupied count incremented by 1");
    }
}
