import { describe, expect, it } from "vitest";
import type { TFunction } from "i18next";
import { IMAGE_UPLOAD_CONFIG } from "../../types/file-upload";
import {
	formatFileSize,
	generateFileHash,
	getFileCategory,
	isDocumentFile,
	isImageFile,
	validateFile,
	validateFiles,
} from "../file-validation";

// Mock file
const createMockFile = (name: string, size: number, type: string): File => {
	const file = new File(["test content"], name, { type });
	Object.defineProperty(file, "size", { value: size });
	
	// Mock arrayBuffer method for generateFileHash tests
	// Use name hash to generate different arrayBuffer for different files
	const nameHash = name.split('').reduce((hash, char) => char.charCodeAt(0) + hash, 0);
	Object.defineProperty(file, "arrayBuffer", {
		value: async () => {
			const buffer = new ArrayBuffer(8);
			const view = new Uint8Array(buffer);
			view[0] = nameHash % 256;
			view[1] = (nameHash >> 8) % 256;
			return buffer;
		},
		writable: true,
	});
	
	return file;
};

describe("File Validation Utils", () => {
	// Mock translation function that matches the expected signature
	const t = ((key: string, _options?: any) => key) as unknown as TFunction<string, string>;

	describe("validateFile", () => {
		it("validates file successfully with valid input", async () => {
			const validFile = createMockFile("test.jpg", 1024, "image/jpeg");
			const result = await validateFile(validFile, IMAGE_UPLOAD_CONFIG, t);

			expect(result.isValid).toBe(true);
			expect(result.errors).toHaveLength(0);
			expect(result.warnings).toHaveLength(0);
		});

		it("rejects file that exceeds size limit", async () => {
			const oversizedFile = createMockFile(
				"large.jpg",
				10 * 1024 * 1024,
				"image/jpeg",
			);
			const result = await validateFile(oversizedFile, IMAGE_UPLOAD_CONFIG, t);

			expect(result.isValid).toBe(false);
			expect(result.errors).toHaveLength(1);
			expect(result.errors[0].code).toBe("FILE_TOO_LARGE");
		});

		it("rejects file with invalid type", async () => {
			const invalidFile = createMockFile("test.txt", 1024, "text/plain");
			const result = await validateFile(invalidFile, IMAGE_UPLOAD_CONFIG, t);

			expect(result.isValid).toBe(false);
			expect(result.errors).toHaveLength(2); // Both type and extension validation fail
			expect(result.errors.some(e => e.code === "INVALID_FILE_TYPE")).toBe(true);
			expect(result.errors.some(e => e.code === "INVALID_FILE_EXTENSION")).toBe(true);
		});

		it("rejects file with invalid extension", async () => {
			const invalidFile = createMockFile(
				"test.exe",
				1024,
				"application/x-executable",
			);
			const result = await validateFile(invalidFile, IMAGE_UPLOAD_CONFIG, t);

			expect(result.isValid).toBe(false);
			expect(result.errors).toHaveLength(2); // Both type and extension validation fail
			expect(result.errors.some(e => e.code === "INVALID_FILE_TYPE")).toBe(true);
			expect(result.errors.some(e => e.code === "INVALID_FILE_EXTENSION")).toBe(true);
		});
	});

	describe("validateFiles", () => {
		it("validates multiple files successfully", async () => {
			const files = [
				createMockFile("test1.jpg", 1024, "image/jpeg"),
				createMockFile("test2.png", 2048, "image/png"),
			];

			const results = await validateFiles(files, IMAGE_UPLOAD_CONFIG, t);

			expect(results).toHaveLength(2);
			expect(results.every((r) => r.isValid)).toBe(true);
		});

		it("rejects when too many files", async () => {
			const files = Array.from({ length: 11 }, (_, i) =>
				createMockFile(`test${i}.jpg`, 1024, "image/jpeg"),
			);

			const results = await validateFiles(files, IMAGE_UPLOAD_CONFIG, t);

			// When too many files, validateFiles returns only one error result
			expect(results.length).toBe(1);
			expect(results[0].isValid).toBe(false);
			expect(results[0].errors[0].code).toBe("TOO_MANY_FILES");
		});
	});

	describe("utility functions", () => {
		it("formats file size correctly", () => {
			expect(formatFileSize(1024)).toBe("1.0 KB");
			expect(formatFileSize(1024 * 1024)).toBe("1.0 MB");
			expect(formatFileSize(1024 * 1024 * 1024)).toBe("1.0 GB");
		});

		it("checks if file is image", () => {
			const imageFile = createMockFile("test.jpg", 1024, "image/jpeg");
			const textFile = createMockFile("test.txt", 1024, "text/plain");

			expect(isImageFile(imageFile)).toBe(true);
			expect(isImageFile(textFile)).toBe(false);
		});

		it("checks if file is document", () => {
			const pdfFile = createMockFile("test.pdf", 1024, "application/pdf");
			const imageFile = createMockFile("test.jpg", 1024, "image/jpeg");

			expect(isDocumentFile(pdfFile)).toBe(true);
			expect(isImageFile(imageFile)).toBe(true);
		});

		it("determines file category correctly", () => {
			const imageFile = createMockFile("test.jpg", 1024, "image/jpeg");
			const pdfFile = createMockFile("test.pdf", 1024, "application/pdf");
			const unknownFile = createMockFile(
				"test.xyz",
				1024,
				"application/unknown",
			);

			expect(getFileCategory(imageFile.type)).toBe("IMAGES");
			expect(getFileCategory(pdfFile.type)).toBe("DOCUMENTS");
			expect(getFileCategory(unknownFile.type)).toBe(null); // Unknown types return null
		});
	});

	describe("generateFileHash", () => {
		it("generates consistent hash for same file", async () => {
			const file1 = createMockFile("test.jpg", 1024, "image/jpeg");
			const file2 = createMockFile("test.jpg", 1024, "image/jpeg");

			const hash1 = await generateFileHash(file1);
			const hash2 = await generateFileHash(file2);

			expect(hash1).toBe(hash2);
		});

		it("generates different hashes for different files", async () => {
			const file1 = createMockFile("test1.jpg", 1024, "image/jpeg");
			const file2 = createMockFile("test2.jpg", 2048, "image/jpeg");

			const hash1 = await generateFileHash(file1);
			const hash2 = await generateFileHash(file2);

			expect(hash1).not.toBe(hash2);
		});
	});

	// TODO: Add compressImage tests
	// TODO: Add createImageThumbnail tests
});
