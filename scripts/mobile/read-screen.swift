// Prints the texts of a picture with their distance from the top in per cent, so
// that a run without a person can tell what an iPhone shows.
//
//   swift read-screen.swift picture.png
import AppKit
import Vision

guard let image = NSImage(contentsOfFile: CommandLine.arguments[1])?
  .cgImage(forProposedRect: nil, context: nil, hints: nil)
else { fatalError("No picture") }

let request = VNRecognizeTextRequest()
request.recognitionLevel = .accurate
try VNImageRequestHandler(cgImage: image).perform([request])
for found in request.results ?? [] {
  let top = Int((1 - found.boundingBox.maxY) * 100)
  print("\(top)% \(found.topCandidates(1).first?.string ?? "")")
}
