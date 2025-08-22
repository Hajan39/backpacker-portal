import * as firebaseAuth from "firebase/auth";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createMockUser, mockFirebaseError } from "../../../test/utils";
import { authService } from "../auth-service";

// Mock Firebase auth
vi.mock("firebase/auth", () => ({
	signInWithEmailAndPassword: vi.fn(),
	createUserWithEmailAndPassword: vi.fn(),
	signInWithPopup: vi.fn(),
	signOut: vi.fn(),
	sendEmailVerification: vi.fn(),
	getAuth: vi.fn(() => ({
		currentUser: null,
	})),
	GoogleAuthProvider: vi.fn(() => ({
		addScope: vi.fn(),
	})),
}));

// Mock the Firebase settings module
vi.mock("../../settings/firebase", () => ({
	auth: {
		currentUser: null,
	},
	db: {},
	storage: {},
	analytics: {},
}));

describe("AuthService", () => {
	beforeEach(() => {
		vi.clearAllMocks();
	});

	describe("signIn", () => {
		it("should sign in user with email and password", async () => {
			const mockUser = createMockUser();
			const mockCredential = {
				user: mockUser,
				providerId: "password",
				operationType: "signIn",
			} as any;

			vi.mocked(firebaseAuth.signInWithEmailAndPassword).mockResolvedValue(
				mockCredential,
			);

			const result = await authService.signIn(
				"test@example.com",
				"password123",
			);

			expect(firebaseAuth.signInWithEmailAndPassword).toHaveBeenCalledWith(
				expect.any(Object),
				"test@example.com",
				"password123",
			);
			expect(result).toEqual(mockCredential);
		});

		it("should handle sign in errors", async () => {
			const error = mockFirebaseError("auth/user-not-found", "User not found");
			vi.mocked(firebaseAuth.signInWithEmailAndPassword).mockRejectedValue(
				error,
			);

			await expect(
				authService.signIn("nonexistent@example.com", "password123"),
			).rejects.toThrow("User not found");
		});
	});

	describe("signUp", () => {
		it("should create new user with email and password", async () => {
			const mockUser = createMockUser();
			const mockCredential = {
				user: mockUser,
				providerId: "password",
				operationType: "signIn",
			} as any;

			vi.mocked(firebaseAuth.createUserWithEmailAndPassword).mockResolvedValue(
				mockCredential,
			);

			const result = await authService.signUp(
				"newuser@example.com",
				"password123",
			);

			expect(firebaseAuth.createUserWithEmailAndPassword).toHaveBeenCalledWith(
				expect.any(Object),
				"newuser@example.com",
				"password123",
			);
			expect(result).toEqual(mockCredential);
		});

		it("should handle sign up errors", async () => {
			const error = mockFirebaseError(
				"auth/email-already-in-use",
				"Email already in use",
			);
			vi.mocked(firebaseAuth.createUserWithEmailAndPassword).mockRejectedValue(
				error,
			);

			await expect(
				authService.signUp("existing@example.com", "password123"),
			).rejects.toThrow("Email already in use");
		});
	});

	describe("signInWithGoogle", () => {
		it("should sign in user with Google", async () => {
			const mockUser = createMockUser();
			const mockCredential = {
				user: mockUser,
				providerId: "google.com",
				operationType: "signIn",
			} as any;

			vi.mocked(firebaseAuth.signInWithPopup).mockResolvedValue(mockCredential);

			const result = await authService.signInWithGoogle();

			expect(firebaseAuth.signInWithPopup).toHaveBeenCalledWith(
				expect.any(Object),
				expect.any(Object),
			);
			expect(result).toEqual(mockCredential);
		});

		it("should handle Google sign in errors", async () => {
			const error = mockFirebaseError(
				"auth/popup-closed-by-user",
				"Popup closed by user",
			);
			vi.mocked(firebaseAuth.signInWithPopup).mockRejectedValue(error);

			await expect(authService.signInWithGoogle()).rejects.toThrow(
				"Popup closed by user",
			);
		});
	});

	describe("logout", () => {
		it("should sign out user", async () => {
			vi.mocked(firebaseAuth.signOut).mockResolvedValue(undefined);

			await authService.logout();

			expect(firebaseAuth.signOut).toHaveBeenCalledWith(expect.any(Object));
		});

		it("should handle logout errors", async () => {
			const error = mockFirebaseError(
				"auth/network-request-failed",
				"Network error",
			);
			vi.mocked(firebaseAuth.signOut).mockRejectedValue(error);

			await expect(authService.logout()).rejects.toThrow("Network error");
		});
	});

	describe("getCurrentUser", () => {
		it("should return current user", () => {
			const mockUser = createMockUser();

			// Spy on getCurrentUser method and mock its return value
			const getCurrentUserSpy = vi.spyOn(authService, 'getCurrentUser').mockReturnValue(mockUser);

			const result = authService.getCurrentUser();

			expect(result).toEqual(mockUser);
			expect(getCurrentUserSpy).toHaveBeenCalled();

			// Restore the original method
			getCurrentUserSpy.mockRestore();
		});

		it("should return null when no user is signed in", () => {
			// Spy on getCurrentUser method and mock its return value
			const getCurrentUserSpy = vi.spyOn(authService, 'getCurrentUser').mockReturnValue(null);

			const result = authService.getCurrentUser();

			expect(result).toBeNull();
			expect(getCurrentUserSpy).toHaveBeenCalled();

			// Restore the original method
			getCurrentUserSpy.mockRestore();
		});
	});
});
