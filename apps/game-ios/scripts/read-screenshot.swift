// What a screenshot of the app says, as text: every line of words Vision finds in it, top to bottom, with where it
// sits in points, and the colour at a few places. The iOS workflow prints this into its log, because a cloud session
// can read a job's log and cannot download its artifact, and "the app launched" is not "the app drew its page".
//
//   swift apps/game-ios/scripts/read-screenshot.swift simulator-start.png 3
//
// The second argument is the screen's scale (pixels to the point), so the numbers read as the page's own.

import AppKit
import Foundation
import Vision

let arguments = CommandLine.arguments
guard arguments.count >= 2, let image = NSImage(contentsOfFile: arguments[1]),
      let picture = image.cgImage(forProposedRect: nil, context: nil, hints: nil) else {
  print("cannot read the screenshot")
  exit(1)
}
let scale = arguments.count >= 3 ? (Double(arguments[2]) ?? 1) : 1
let width = Double(picture.width), height = Double(picture.height)
print("\(picture.width) x \(picture.height) pixels, \(Int(width / scale)) x \(Int(height / scale)) points")

// The ground under the status bar, in the middle and over the home indicator: the site's is 10, 10, 10.
let pixels = NSBitmapImageRep(cgImage: picture)
for (name, x, y) in [("top", 0.5, 0.01), ("middle", 0.5, 0.5), ("bottom", 0.5, 0.99)] {
  if let colour = pixels.colorAt(x: Int(width * x), y: Int(height * y))?.usingColorSpace(.sRGB) {
    print("\(name): rgb \(Int(colour.redComponent * 255)) \(Int(colour.greenComponent * 255)) \(Int(colour.blueComponent * 255))")
  }
}

let request = VNRecognizeTextRequest()
request.recognitionLevel = .accurate
request.usesLanguageCorrection = false
do {
  try VNImageRequestHandler(cgImage: picture).perform([request])
} catch {
  print("could not read the words: \(error)")
  exit(1)
}
// Vision's boxes are fractions of the picture from its bottom left.
var lines: [(y: Double, x: Double, words: String)] = []
for found in request.results ?? [] {
  guard let best = found.topCandidates(1).first else { continue }
  lines.append((y: (1 - found.boundingBox.maxY) * height / scale, x: found.boundingBox.minX * width / scale, words: best.string))
}
lines.sort { $0.y < $1.y }
print("\(lines.count) lines of words, top to bottom (y and x in points):")
for line in lines { print("  y \(Int(line.y))  x \(Int(line.x))  \(line.words)") }
