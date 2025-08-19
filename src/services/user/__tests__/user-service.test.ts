import * as firebaseFirestore from "firebase/firestore";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
	createMockUser,
	createMockUserProfile,
	mockFirebaseError,
} from "../../../test/utils";
import { UserService } from "../user-service";

// Mock the entire firebase/firestore module
vi.mock("firebase/firestore", () => ({
	doc: vi.fn(),
	getDoc: vi.fn(),
	setDoc: vi.fn(),
	updateDoc: vi.fn(),
	deleteDoc: vi.fn(),
	collection: vi.fn(),
	query: vi.fn(),
	where: vi.fn(),
	orderBy: vi.fn(),
	limit: vi.fn(),
	getDocs: vi.fn(),
	addDoc: vi.fn(),
	getFirestore: vi.fn(),
	serverTimestamp: vi.fn(() => new Date()),
}));

// Mock the Firebase settings module
vi.mock("../../settings/firebase", () => ({
	db: {},
	auth: {},
	storage: {},
	analytics: {},
}));

describe("UserService", () => {
	beforeEach(() => {
		vi.clearAllMocks();
	});

	describe("createProfile", () => {
		it("should create user profile successfully", async () => {
			const mockUser = createMockUser();
			const profileData = {
				displayName: "Test User",
				firstName: "Test",
				lastName: "User",
				bio: "Test bio",
				location: "Test Location",
				nationality: "Test Nationality",
				dateOfBirth: "1990-01-01",
				profilePicture: "https://example.com/photo.jpg",
				languages: ["English", "Czech"],
				interests: ["Travel", "Adventure"],
				travelExperience: "beginner",
				isPublic: true,
				role: "USER",
				lastLogin: new Date(),
			} as any;

			// Mock the document reference
			const mockDocRef = { id: mockUser.uid };
			const mockCreatedDoc = {
				exists: () => true,
				data: () => ({
					...profileData,
					userId: mockUser.uid,
					email: mockUser.email,
					createdAt: new Date(),
					updatedAt: new Date(),
				}),
			};

			vi.mocked(firebaseFirestore.doc).mockReturnValue(mockDocRef as any);
			vi.mocked(firebaseFirestore.setDoc).mockResolvedValue(undefined);
			vi.mocked(firebaseFirestore.getDoc).mockResolvedValue(
				mockCreatedDoc as any,
			);

			await UserService.createProfile(mockUser as any, profileData);

			expect(firebaseFirestore.setDoc).toHaveBeenCalledWith(
				mockDocRef,
				expect.objectContaining({
					...profileData,
					userId: mockUser.uid,
					email: mockUser.email,
					createdAt: expect.any(Date),
					updatedAt: expect.any(Date),
				}),
			);
		});

		it("should handle profile creation errors", async () => {
			const mockUser = createMockUser();
			const profileData = { displayName: "Test User" } as any;

			const error = mockFirebaseError("permission-denied", "Permission denied");
			vi.mocked(firebaseFirestore.setDoc).mockRejectedValue(error);

			await expect(
				UserService.createProfile(mockUser as any, profileData),
			).rejects.toThrow("Failed to create user profile");
		});
	});

	describe("getProfile", () => {
		it("should return user profile when it exists", async () => {
			const userId = "test-user-id";
			const mockProfile = createMockUserProfile({ id: userId });
			const mockDocRef = { id: userId };
			const mockDocSnap = {
				exists: () => true,
				data: () => mockProfile,
			};

			vi.mocked(firebaseFirestore.doc).mockReturnValue(mockDocRef as any);
			vi.mocked(firebaseFirestore.getDoc).mockResolvedValue(mockDocSnap as any);

			const result = await UserService.getProfile(userId);

			expect(firebaseFirestore.doc).toHaveBeenCalledWith(
				expect.any(Object),
				"users",
				userId,
			);
			expect(firebaseFirestore.getDoc).toHaveBeenCalledWith(mockDocRef);
			expect(result).toEqual(mockProfile);
		});

		it("should return null when profile does not exist", async () => {
			const userId = "nonexistent-user-id";
			const mockDocRef = { id: userId };
			const mockDocSnap = {
				exists: () => false,
				data: () => null,
			};

			vi.mocked(firebaseFirestore.doc).mockReturnValue(mockDocRef as any);
			vi.mocked(firebaseFirestore.getDoc).mockResolvedValue(mockDocSnap as any);

			const result = await UserService.getProfile(userId);

			expect(result).toBeNull();
		});

		it("should handle get profile errors", async () => {
			const userId = "test-user-id";
			const mockDocRef = { id: userId };

			vi.mocked(firebaseFirestore.doc).mockReturnValue(mockDocRef as any);
			const error = mockFirebaseError("unavailable", "Service unavailable");
			vi.mocked(firebaseFirestore.getDoc).mockRejectedValue(error);

			await expect(UserService.getProfile(userId)).rejects.toThrow(
				"Failed to fetch user profile",
			);
		});
	});

	describe("updateProfile", () => {
		it("should update user profile successfully", async () => {
			const userId = "test-user-id";
			const updateData = {
				displayName: "Updated Name",
				bio: "Updated bio",
			};

			vi.mocked(firebaseFirestore.updateDoc).mockResolvedValue(undefined);

			await UserService.updateProfile(userId, updateData);

			expect(firebaseFirestore.updateDoc).toHaveBeenCalledWith(
				expect.any(Object),
				expect.objectContaining({
					...updateData,
					updatedAt: expect.any(Date),
				}),
			);
		});

		it("should handle profile update errors", async () => {
			const userId = "test-user-id";
			const updateData = { displayName: "Updated Name" };

			const error = mockFirebaseError("not-found", "Profile not found");
			vi.mocked(firebaseFirestore.updateDoc).mockRejectedValue(error);

			await expect(
				UserService.updateProfile(userId, updateData),
			).rejects.toThrow("Failed to update user profile");
		});
	});

	describe("getPublicProfiles", () => {
		it("should return list of public profiles", async () => {
			const mockProfiles = [
				createMockUserProfile({ id: "user1", displayName: "User 1" }),
				createMockUserProfile({ id: "user2", displayName: "User 2" }),
			];

			const mockQueryRef = { id: "query-ref" };
			const mockQuerySnap = {
				docs: mockProfiles.map((profile) => ({
					id: profile.id,
					data: () => profile,
				})),
				empty: false,
				size: mockProfiles.length,
			};

			vi.mocked(firebaseFirestore.collection).mockReturnValue({
				id: "collection-ref",
			} as any);
			vi.mocked(firebaseFirestore.query).mockReturnValue(mockQueryRef as any);
			vi.mocked(firebaseFirestore.where).mockReturnValue(mockQueryRef as any);
			vi.mocked(firebaseFirestore.orderBy).mockReturnValue(mockQueryRef as any);
			vi.mocked(firebaseFirestore.limit).mockReturnValue(mockQueryRef as any);
			vi.mocked(firebaseFirestore.getDocs).mockResolvedValue(
				mockQuerySnap as any,
			);

			const result = await UserService.getPublicProfiles(10);

			expect(firebaseFirestore.collection).toHaveBeenCalledWith(
				expect.any(Object),
				"users",
			);
			expect(firebaseFirestore.where).toHaveBeenCalledWith(
				"isPublic",
				"==",
				true,
			);
			expect(firebaseFirestore.orderBy).toHaveBeenCalledWith(
				"lastLogin",
				"desc",
			);
			expect(firebaseFirestore.limit).toHaveBeenCalledWith(10);
			expect(result).toHaveLength(2);
			expect(result[0].displayName).toBe("User 1");
			expect(result[1].displayName).toBe("User 2");
		});

		it("should return empty array when no public profiles exist", async () => {
			const mockQueryRef = { id: "query-ref" };
			const mockQuerySnap = {
				docs: [],
				empty: true,
				size: 0,
			};

			vi.mocked(firebaseFirestore.collection).mockReturnValue({
				id: "collection-ref",
			} as any);
			vi.mocked(firebaseFirestore.query).mockReturnValue(mockQueryRef as any);
			vi.mocked(firebaseFirestore.where).mockReturnValue(mockQueryRef as any);
			vi.mocked(firebaseFirestore.orderBy).mockReturnValue(mockQueryRef as any);
			vi.mocked(firebaseFirestore.limit).mockReturnValue(mockQueryRef as any);
			vi.mocked(firebaseFirestore.getDocs).mockResolvedValue(
				mockQuerySnap as any,
			);

			const result = await UserService.getPublicProfiles(10);

			expect(result).toHaveLength(0);
		});

		it("should handle get public profiles errors", async () => {
			const mockQueryRef = { id: "query-ref" };

			vi.mocked(firebaseFirestore.collection).mockReturnValue({
				id: "collection-ref",
			} as any);
			vi.mocked(firebaseFirestore.query).mockReturnValue(mockQueryRef as any);
			vi.mocked(firebaseFirestore.where).mockReturnValue(mockQueryRef as any);
			vi.mocked(firebaseFirestore.orderBy).mockReturnValue(mockQueryRef as any);
			vi.mocked(firebaseFirestore.limit).mockReturnValue(mockQueryRef as any);

			const error = mockFirebaseError("permission-denied", "Permission denied");
			vi.mocked(firebaseFirestore.getDocs).mockRejectedValue(error);

			await expect(UserService.getPublicProfiles(10)).rejects.toThrow(
				"Failed to fetch public profiles",
			);
		});
	});
});
