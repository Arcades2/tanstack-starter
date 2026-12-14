import { setupServer } from "msw/node";
import { afterAll, afterEach, beforeAll } from "vitest";

// The integration tests' MSW server, a setup file of that Vitest project. It
// ignores src/mocks/: a test mocks the API it needs with mockServer.use(...),
// reset after each test. A request no handler answers fails the test.
export const mockServer = setupServer();

beforeAll(() => {
  mockServer.listen({ onUnhandledFrame: "error" });
});

afterEach(() => {
  mockServer.resetHandlers();
});

afterAll(() => {
  mockServer.close();
});
