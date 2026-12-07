import AppKit
import Foundation
import ImageIO
import UniformTypeIdentifiers

let args = CommandLine.arguments
if args.count == 4 && args[1] == "--apply-folder" {
    guard let icon = NSImage(contentsOfFile: args[2]),
          NSWorkspace.shared.setIcon(icon, forFile: args[3], options: []) else {
        fatalError("Folder icon could not be applied")
    }
    print("Project folder icon updated")
    exit(0)
}
guard args.count == 4 else { fatalError("Usage: prepare-app-icon <source.png> <assets-directory> <iconset-directory>") }
let sourceURL = URL(fileURLWithPath: args[1])
let output = URL(fileURLWithPath: args[2], isDirectory: true)
let iconset = URL(fileURLWithPath: args[3], isDirectory: true)
let attributes = try FileManager.default.attributesOfItem(atPath: sourceURL.path)
guard let byteCount = attributes[.size] as? NSNumber, byteCount.intValue > 0, byteCount.intValue <= 16_000_000 else { fatalError("Icon file size exceeds the limit") }
let sourceData = try Data(contentsOf: sourceURL, options: .mappedIfSafe)
guard sourceData.count <= 16_000_000,
      let source = CGImageSourceCreateWithData(sourceData as CFData, nil),
      CGImageSourceGetType(source) as String? == UTType.png.identifier,
      CGImageSourceGetCount(source) == 1,
      let properties = CGImageSourceCopyPropertiesAtIndex(source, 0, nil) as? [String: Any],
      let width = properties[kCGImagePropertyPixelWidth as String] as? Int,
      let height = properties[kCGImagePropertyPixelHeight as String] as? Int,
      width > 0, height > 0, width <= 4096, height <= 4096, width == height,
      let image = CGImageSourceCreateImageAtIndex(source, 0, nil) else { fatalError("Expected one bounded square PNG") }
try FileManager.default.createDirectory(at: output, withIntermediateDirectories: true)
try FileManager.default.createDirectory(at: iconset, withIntermediateDirectories: true)
func render(_ size: Int, to url: URL) throws {
    guard let context = CGContext(data: nil, width: size, height: size, bitsPerComponent: 8,
        bytesPerRow: 0, space: CGColorSpace(name: CGColorSpace.sRGB)!,
        bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue) else { fatalError("Bitmap allocation failed") }
    context.interpolationQuality = .high
    context.clear(CGRect(x: 0, y: 0, width: size, height: size))
    context.draw(image, in: CGRect(x: 0, y: 0, width: size, height: size))
    guard let scaled = context.makeImage(),
          let destination = CGImageDestinationCreateWithURL(url as CFURL, UTType.png.identifier as CFString, 1, nil) else { fatalError("PNG output failed") }
    CGImageDestinationAddImage(destination, scaled, nil)
    guard CGImageDestinationFinalize(destination) else { fatalError("PNG write failed") }
}
try render(512, to: output.appendingPathComponent("fishing.png"))
try render(64, to: output.appendingPathComponent("fishing-favicon.png"))
try render(180, to: output.appendingPathComponent("fishing-touch.png"))
for size in [16, 32, 128, 256, 512] {
    try render(size, to: iconset.appendingPathComponent("icon_\(size)x\(size).png"))
    try render(size * 2, to: iconset.appendingPathComponent("icon_\(size)x\(size)@2x.png"))
}
let process = Process()
process.executableURL = URL(fileURLWithPath: "/usr/bin/iconutil")
process.arguments = ["-c", "icns", iconset.path, "-o", output.appendingPathComponent("Fishing.icns").path]
try process.run(); process.waitUntilExit()
guard process.terminationStatus == 0 else { fatalError("iconutil failed") }
print("Provided image converted to PNG sizes / Fishing.icns; content and alpha retained")
