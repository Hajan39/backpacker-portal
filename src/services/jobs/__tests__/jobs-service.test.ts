import * as firebaseFirestore from "firebase/firestore";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
	createMockJob,
	createMockUser,
	createMockUserProfile,
	mockFirebaseError,
} from "../../../test/utils";
import { JobsService } from "../jobs-service";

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

// Mock auth utils
vi.mock("../../../utils/auth-utils", () => ({
	hasRole: vi.fn(),
	requireRole: vi.fn(),
	requireAuthentication: vi.fn(),
}));

describe("JobsService", () => {
	beforeEach(() => {
		vi.clearAllMocks();
	});

	describe("createJob", () => {
		it("should create job successfully", async () => {
			const mockUser = createMockUser();
			const mockUserProfile = createMockUserProfile({
				role: "JOB_POSTER",
			}) as any;
			const jobData = {
				title: "Test Job",
				description: "Test job description",
				location: "Test Location",
				category: "test-category",
				salary: "1000-2000",
				company: "Test Company",
				duration: "3 months",
				accommodation: true,
				tags: ["test", "job"],
			} as any;

			const mockJobDoc = { id: "new-job-id" };
			const mockCreatedDoc = {
				exists: () => true,
				data: () => ({
					...jobData,
					authorId: mockUser.uid,
					createdAt: new Date(),
					updatedAt: new Date(),
				}),
			};

			// Mock collection to return a proper collection reference
			const mockCollectionRef = { id: "jobs" };
			vi.mocked(firebaseFirestore.collection).mockReturnValue(
				mockCollectionRef as any,
			);
			vi.mocked(firebaseFirestore.addDoc).mockResolvedValue(mockJobDoc as any);
			vi.mocked(firebaseFirestore.getDoc).mockResolvedValue(
				mockCreatedDoc as any,
			);

			const result = await JobsService.createJob(
				jobData,
				mockUser as any,
				mockUserProfile,
			);

			expect(firebaseFirestore.addDoc).toHaveBeenCalledWith(
				mockCollectionRef,
				expect.objectContaining({
					...jobData,
					authorId: mockUser.uid,
					createdAt: expect.any(Date),
					updatedAt: expect.any(Date),
				}),
			);
			expect(result).toBeDefined();
		});

		it("should handle job creation errors", async () => {
			const mockUser = createMockUser();
			const mockUserProfile = createMockUserProfile({
				role: "JOB_POSTER",
			}) as any;
			const jobData = { title: "Test Job" } as any;

			const error = mockFirebaseError("permission-denied", "Permission denied");
			vi.mocked(firebaseFirestore.addDoc).mockRejectedValue(error);

			await expect(
				JobsService.createJob(jobData, mockUser as any, mockUserProfile),
			).rejects.toThrow("Permission denied");
		});
	});

	describe("getJobById", () => {
		it("should return job when it exists", async () => {
			const jobId = "test-job-id";
			const mockJob = createMockJob({ id: jobId });
			const mockDocRef = { id: jobId };
			const mockDocSnap = {
				exists: () => true,
				data: () => mockJob,
			};

			vi.mocked(firebaseFirestore.doc).mockReturnValue(mockDocRef as any);
			vi.mocked(firebaseFirestore.getDoc).mockResolvedValue(mockDocSnap as any);

			const result = await JobsService.getJobById(jobId);

			expect(firebaseFirestore.doc).toHaveBeenCalledWith(
				expect.any(Object),
				"jobs",
				jobId,
			);
			expect(firebaseFirestore.getDoc).toHaveBeenCalledWith(mockDocRef);
			expect(result).toEqual(mockJob);
		});

		it("should return null when job does not exist", async () => {
			const jobId = "nonexistent-job-id";
			const mockDocRef = { id: jobId };
			const mockDocSnap = {
				exists: () => false,
				data: () => null,
			};

			vi.mocked(firebaseFirestore.doc).mockReturnValue(mockDocRef as any);
			vi.mocked(firebaseFirestore.getDoc).mockResolvedValue(mockDocSnap as any);

			const result = await JobsService.getJobById(jobId);

			expect(result).toBeNull();
		});

		it("should handle get job errors", async () => {
			const jobId = "test-job-id";
			const mockDocRef = { id: jobId };

			vi.mocked(firebaseFirestore.doc).mockReturnValue(mockDocRef as any);
			const error = mockFirebaseError("unavailable", "Service unavailable");
			vi.mocked(firebaseFirestore.getDoc).mockRejectedValue(error);

			await expect(JobsService.getJobById(jobId)).rejects.toThrow(
				"Service unavailable",
			);
		});
	});

	describe("getAllJobs", () => {
		it("should return list of jobs with filters", async () => {
			const mockJobs = [
				createMockJob({ id: "job1", title: "Job 1" }),
				createMockJob({ id: "job2", title: "Job 2" }),
			];

			const mockQueryRef = { id: "query-ref" };
			const mockQuerySnap = {
				docs: mockJobs.map((job) => ({
					id: job.id,
					data: () => job,
				})),
				empty: false,
				size: mockJobs.length,
			};

			vi.mocked(firebaseFirestore.collection).mockReturnValue({
				id: "collection-ref",
			} as any);
			vi.mocked(firebaseFirestore.query).mockReturnValue(mockQueryRef as any);
			vi.mocked(firebaseFirestore.orderBy).mockReturnValue(mockQueryRef as any);
			vi.mocked(firebaseFirestore.getDocs).mockResolvedValue(
				mockQuerySnap as any,
			);

			const result = await JobsService.getAllJobs();

			expect(firebaseFirestore.collection).toHaveBeenCalledWith(
				expect.any(Object),
				"jobs",
			);
			expect(firebaseFirestore.orderBy).toHaveBeenCalledWith(
				"createdAt",
				"desc",
			);
			expect(result).toHaveLength(2);
			expect(result[0].title).toBe("Job 1");
			expect(result[1].title).toBe("Job 2");
		});

		it("should apply category filter", async () => {
			const mockJobs = [
				createMockJob({ id: "job1", category: "test-category" }),
			];
			const mockQueryRef = { id: "query-ref" };
			const mockQuerySnap = {
				docs: mockJobs.map((job) => ({
					id: job.id,
					data: () => job,
				})),
				empty: false,
				size: mockJobs.length,
			};

			vi.mocked(firebaseFirestore.collection).mockReturnValue({
				id: "collection-ref",
			} as any);
			vi.mocked(firebaseFirestore.query).mockReturnValue(mockQueryRef as any);
			vi.mocked(firebaseFirestore.orderBy).mockReturnValue(mockQueryRef as any);
			vi.mocked(firebaseFirestore.where).mockReturnValue(mockQueryRef as any);
			vi.mocked(firebaseFirestore.getDocs).mockResolvedValue(
				mockQuerySnap as any,
			);

			const result = await JobsService.getAllJobs({
				category: "test-category",
			});

			expect(firebaseFirestore.where).toHaveBeenCalledWith(
				"category",
				"==",
				"test-category",
			);
			expect(result).toHaveLength(1);
			expect(result[0].category).toBe("test-category");
		});

		it("should return empty array when no jobs exist", async () => {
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
			vi.mocked(firebaseFirestore.orderBy).mockReturnValue(mockQueryRef as any);
			vi.mocked(firebaseFirestore.getDocs).mockResolvedValue(
				mockQuerySnap as any,
			);

			const result = await JobsService.getAllJobs();

			expect(result).toHaveLength(0);
		});

		it("should handle get all jobs errors", async () => {
			const mockQueryRef = { id: "query-ref" };

			vi.mocked(firebaseFirestore.collection).mockReturnValue({
				id: "collection-ref",
			} as any);
			vi.mocked(firebaseFirestore.query).mockReturnValue(mockQueryRef as any);
			vi.mocked(firebaseFirestore.orderBy).mockReturnValue(mockQueryRef as any);

			const error = mockFirebaseError("permission-denied", "Permission denied");
			vi.mocked(firebaseFirestore.getDocs).mockRejectedValue(error);

			await expect(JobsService.getAllJobs()).rejects.toThrow(
				"Permission denied",
			);
		});
	});

	describe("getMyJobs", () => {
		it("should return jobs for current user", async () => {
			const mockUser = createMockUser();
			const mockJobs = [
				createMockJob({
					id: "job1",
					authorId: mockUser.uid,
					title: "My Job 1",
				}),
				createMockJob({
					id: "job2",
					authorId: mockUser.uid,
					title: "My Job 2",
				}),
			];

			const mockQueryRef = { id: "query-ref" };
			const mockQuerySnap = {
				docs: mockJobs.map((job) => ({
					id: job.id,
					data: () => job,
				})),
				empty: false,
				size: mockJobs.length,
			};

			vi.mocked(firebaseFirestore.collection).mockReturnValue({
				id: "collection-ref",
			} as any);
			vi.mocked(firebaseFirestore.query).mockReturnValue(mockQueryRef as any);
			vi.mocked(firebaseFirestore.where).mockReturnValue(mockQueryRef as any);
			vi.mocked(firebaseFirestore.getDocs).mockResolvedValue(
				mockQuerySnap as any,
			);

			const result = await JobsService.getMyJobs(mockUser as any);

			expect(firebaseFirestore.collection).toHaveBeenCalledWith(
				expect.any(Object),
				"jobs",
			);
			expect(firebaseFirestore.where).toHaveBeenCalledWith(
				"authorId",
				"==",
				mockUser.uid,
			);
			expect(result).toHaveLength(2);
			expect(result[0].authorId).toBe(mockUser.uid);
			expect(result[1].authorId).toBe(mockUser.uid);
		});
	});

	describe("searchJobs", () => {
		it("should search jobs with query string", async () => {
			const mockJobs = [
				createMockJob({
					id: "job1",
					title: "Searchable Job",
					company: "Test Company",
				}),
			];

			const mockQueryRef = { id: "query-ref" };
			const mockQuerySnap = {
				docs: mockJobs.map((job) => ({
					id: job.id,
					data: () => job,
				})),
				empty: false,
				size: mockJobs.length,
			};

			vi.mocked(firebaseFirestore.collection).mockReturnValue({
				id: "collection-ref",
			} as any);
			vi.mocked(firebaseFirestore.query).mockReturnValue(mockQueryRef as any);
			vi.mocked(firebaseFirestore.orderBy).mockReturnValue(mockQueryRef as any);
			vi.mocked(firebaseFirestore.getDocs).mockResolvedValue(
				mockQuerySnap as any,
			);

			const result = await JobsService.searchJobs("Searchable");

			expect(result).toHaveLength(1);
			expect(result[0].title).toBe("Searchable Job");
		});
	});
});
