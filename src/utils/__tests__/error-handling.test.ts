import { describe, expect, it, vi } from "vitest";
import {
  createErrorResponse,
  createSuccessResponse,
  createValidationErrorResponse,
  getErrorMessage,
  handleAsyncOperation,
  isApiErrorResponse,
  isValidationErrorResponse,
} from "../error-handling";

vi.mock("../error-logger", () => ({
  logError: vi.fn(),
}));

describe("getErrorMessage", () => {
  it("extracts message from Error instance", () => {
    expect(getErrorMessage(new Error("Something failed"))).toBe(
      "Something failed"
    );
  });

  it("returns string error directly", () => {
    expect(getErrorMessage("Direct error message")).toBe(
      "Direct error message"
    );
  });

  it("extracts message from object with message property", () => {
    expect(getErrorMessage({ message: "Object error" })).toBe("Object error");
  });

  it("returns fallback for unknown error types", () => {
    expect(getErrorMessage(42)).toBe("An unexpected error occurred");
    expect(getErrorMessage(null)).toBe("An unexpected error occurred");
    expect(getErrorMessage(undefined)).toBe("An unexpected error occurred");
  });

  it("uses custom fallback message", () => {
    expect(getErrorMessage(null, "Custom fallback")).toBe("Custom fallback");
  });
});

describe("handleAsyncOperation", () => {
  it("returns result on success", async () => {
    const result = await handleAsyncOperation(() =>
      Promise.resolve("data")
    );
    expect(result).toBe("data");
  });

  it("calls onSuccess callback", async () => {
    const onSuccess = vi.fn();
    await handleAsyncOperation(() => Promise.resolve("data"), { onSuccess });
    expect(onSuccess).toHaveBeenCalledWith("data");
  });

  it("returns null on failure", async () => {
    const result = await handleAsyncOperation(() =>
      Promise.reject(new Error("fail"))
    );
    expect(result).toBeNull();
  });

  it("calls onError callback with error details", async () => {
    const onError = vi.fn();
    await handleAsyncOperation(() => Promise.reject(new Error("fail")), {
      onError,
    });
    expect(onError).toHaveBeenCalledWith(expect.any(Error), "fail");
  });

  it("uses fallback message for non-Error rejection", async () => {
    const onError = vi.fn();
    await handleAsyncOperation(() => Promise.reject("string error"), {
      onError,
      fallbackMessage: "Something went wrong",
    });
    expect(onError).toHaveBeenCalledWith(
      expect.any(Error),
      "string error"
    );
  });
});

describe("createErrorResponse", () => {
  it("creates error response with defaults", () => {
    const response = createErrorResponse(new Error("Test error"));
    expect(response).toEqual({
      success: false,
      error: "Test error",
      title: "Error",
      originalError: expect.any(Error),
    });
  });

  it("uses custom title and fallback", () => {
    const response = createErrorResponse(null, {
      title: "Load Failed",
      fallbackMessage: "Could not load data",
    });
    expect(response.title).toBe("Load Failed");
    expect(response.error).toBe("Could not load data");
    expect(response.originalError).toBeUndefined();
  });
});

describe("createSuccessResponse", () => {
  it("creates success response with data", () => {
    const response = createSuccessResponse({ id: "123" });
    expect(response).toEqual({
      success: true,
      data: { id: "123" },
      message: undefined,
    });
  });

  it("includes optional message", () => {
    const response = createSuccessResponse("ok", { message: "Done!" });
    expect(response.message).toBe("Done!");
  });
});

describe("createValidationErrorResponse", () => {
  it("creates validation error response", () => {
    const errors = [
      { field: "name", message: "Required" },
      { field: "email", message: "Invalid" },
    ];
    const response = createValidationErrorResponse(errors);
    expect(response).toEqual({
      success: false,
      errors,
      isValidationError: true,
    });
  });
});

describe("isValidationErrorResponse", () => {
  it("returns true for validation error responses", () => {
    const response = {
      success: false,
      errors: [{ field: "name", message: "Required" }],
      isValidationError: true,
    };
    expect(isValidationErrorResponse(response)).toBe(true);
  });

  it("returns false for non-validation responses", () => {
    expect(isValidationErrorResponse({ success: true })).toBeFalsy();
    expect(isValidationErrorResponse({ success: false, error: "msg" })).toBeFalsy();
    expect(isValidationErrorResponse(null)).toBeFalsy();
    expect(isValidationErrorResponse(undefined)).toBeFalsy();
  });
});

describe("isApiErrorResponse", () => {
  it("returns true for API error responses", () => {
    expect(
      isApiErrorResponse({ success: false, error: "Not found" })
    ).toBe(true);
  });

  it("returns false for non-API-error responses", () => {
    expect(isApiErrorResponse({ success: true })).toBeFalsy();
    expect(isApiErrorResponse({ success: false, error: 42 })).toBeFalsy();
    expect(isApiErrorResponse(null)).toBeFalsy();
  });
});
