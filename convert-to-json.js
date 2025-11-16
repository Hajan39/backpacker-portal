import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Convert countries.ts to countries.json
console.log("Converting countries.ts to countries.json...");
const countriesPath = path.join(__dirname, "src/assets/countries.ts");
const countriesContent = fs.readFileSync(countriesPath, "utf-8");

// Extract the countries object - match the type annotation pattern
const countriesMatch = countriesContent.match(
  /export const countries\s*:\s*Record<string,\s*Country>\s*=\s*(\{[\s\S]*\});?/
);
if (!countriesMatch) {
  // Try without type annotation
  const altMatch = countriesContent.match(
    /export const countries\s*=\s*(\{[\s\S]*\});?/
  );
  if (!altMatch) {
    console.error("Could not find countries object");
    process.exit(1);
  }
  const countries = eval(`(${altMatch[1]})`);
  const countriesJsonPath = path.join(__dirname, "src/assets/countries.json");
  fs.writeFileSync(
    countriesJsonPath,
    JSON.stringify(countries, null, 2),
    "utf-8"
  );
  console.log(`✓ Converted ${Object.keys(countries).length} countries to JSON`);
  process.exit(0);
}

// Evaluate to get the object (safe in this context as it's our own file)
const countries = eval(`(${countriesMatch[1]})`);

// Write JSON
const countriesJsonPath = path.join(__dirname, "src/assets/countries.json");
fs.writeFileSync(
  countriesJsonPath,
  JSON.stringify(countries, null, 2),
  "utf-8"
);
console.log(`✓ Converted ${Object.keys(countries).length} countries to JSON`);

// Convert cities.ts to cities.json
console.log("Converting cities.ts to cities.json...");
const citiesPath = path.join(__dirname, "src/assets/cities.ts");
const citiesContent = fs.readFileSync(citiesPath, "utf-8");

// Extract the cities object - match the type annotation pattern
const citiesMatch = citiesContent.match(
  /export const cities\s*:\s*Record<string,\s*City\[\]>\s*=\s*(\{[\s\S]*\});?/
);
if (!citiesMatch) {
  // Try without type annotation
  const altMatch = citiesContent.match(
    /export const cities\s*=\s*(\{[\s\S]*\});?/
  );
  if (!altMatch) {
    console.error("Could not find cities object");
    process.exit(1);
  }
  // Use altMatch instead
  const cities = eval(`(${altMatch[1]})`);
  const citiesJsonPath = path.join(__dirname, "src/assets/cities.json");
  console.log("Writing cities.json (this may take a moment)...");
  fs.writeFileSync(citiesJsonPath, JSON.stringify(cities, null, 2), "utf-8");
  const cityCount = Object.values(cities).reduce(
    (sum, arr) => sum + arr.length,
    0
  );
  console.log(
    `✓ Converted ${cityCount} cities in ${Object.keys(cities).length} countries to JSON`
  );

  const citiesTsSize = fs.statSync(citiesPath).size / 1024 / 1024;
  const citiesJsonSize = fs.statSync(citiesJsonPath).size / 1024 / 1024;
  console.log("\nFile size comparison:");
  console.log(`  cities.ts: ${citiesTsSize.toFixed(2)} MB`);
  console.log(`  cities.json: ${citiesJsonSize.toFixed(2)} MB`);
  console.log(
    `  Reduction: ${(((citiesTsSize - citiesJsonSize) / citiesTsSize) * 100).toFixed(1)}%`
  );
  process.exit(0);
}

// For very large objects, we need to parse more carefully
// Use a safer approach with JSON.parse after stringifying
try {
  // This is a workaround - we'll write the object directly
  const cities = eval(`(${citiesMatch[1]})`);

  // Write JSON (this might take a while for large files)
  const citiesJsonPath = path.join(__dirname, "src/assets/cities.json");
  console.log("Writing cities.json (this may take a moment)...");
  fs.writeFileSync(citiesJsonPath, JSON.stringify(cities, null, 2), "utf-8");

  const cityCount = Object.values(cities).reduce(
    (sum, arr) => sum + arr.length,
    0
  );
  console.log(
    `✓ Converted ${cityCount} cities in ${Object.keys(cities).length} countries to JSON`
  );

  // Check file sizes
  const citiesTsSize = fs.statSync(citiesPath).size / 1024 / 1024;
  const citiesJsonSize = fs.statSync(citiesJsonPath).size / 1024 / 1024;
  console.log("\nFile size comparison:");
  console.log(`  cities.ts: ${citiesTsSize.toFixed(2)} MB`);
  console.log(`  cities.json: ${citiesJsonSize.toFixed(2)} MB`);
  console.log(
    `  Reduction: ${(((citiesTsSize - citiesJsonSize) / citiesTsSize) * 100).toFixed(1)}%`
  );
} catch (error) {
  console.error("Error converting cities:", error.message);
  process.exit(1);
}

console.log("\n✓ Conversion complete!");
