import AppKit
import CoreGraphics
import Foundation
import ImageIO
import UniformTypeIdentifiers

// Original vector artwork. The SVG and all PNG sizes use these same paths.
let whale = "M246 463 C194 490 174 537 180 589 C190 680 278 727 407 727 C560 727 666 658 714 573 C734 541 750 520 782 514 C798 532 816 541 842 541 C829 510 818 493 800 480 C824 454 838 423 834 393 C789 395 757 416 744 452 C738 423 715 399 676 390 C661 427 680 471 715 490 C699 529 649 553 598 567 C548 481 472 442 350 442 C302 442 266 448 246 463 Z"
let belly = "M185 594 C280 649 459 677 600 570 C557 669 474 708 389 708 C280 708 209 666 185 594 Z"
let fin = "M430 588 C464 577 497 590 519 619 C515 655 495 677 473 678 C445 656 432 625 430 588 Z"
let mouth = "M185 590 C207 607 229 613 252 613"
let spout = "M328 376 C328 338 307 317 278 313 M328 376 C328 338 349 317 378 313"
let spray = "M328 306 L328 277"
let waveOne = "M260 796 C330 771 396 821 466 796 C536 771 602 821 672 796"
let waveTwo = "M368 836 C420 820 464 850 516 836"

func path(_ text: String) -> CGPath {
    let regex = try! NSRegularExpression(pattern: "[MLCZ]|-?[0-9]+(?:\\.[0-9]+)?")
    let range = NSRange(text.startIndex..., in: text)
    let tokens = regex.matches(in: text, range: range).map { String(text[Range($0.range, in: text)!]) }
    let result = CGMutablePath()
    var index = 0
    func number() -> CGFloat { defer { index += 1 }; return CGFloat(Double(tokens[index])!) }
    while index < tokens.count {
        let command = tokens[index]; index += 1
        switch command {
        case "M": result.move(to: CGPoint(x: number(), y: number()))
        case "L": result.addLine(to: CGPoint(x: number(), y: number()))
        case "C":
            let one = CGPoint(x: number(), y: number())
            let two = CGPoint(x: number(), y: number())
            let end = CGPoint(x: number(), y: number())
            result.addCurve(to: end, control1: one, control2: two)
        case "Z": result.closeSubpath()
        default: fatalError("Unsupported original artwork command")
        }
    }
    return result
}

func color(_ hex: UInt32, alpha: CGFloat = 1) -> CGColor {
    CGColor(srgbRed: CGFloat((hex >> 16) & 255) / 255,
            green: CGFloat((hex >> 8) & 255) / 255,
            blue: CGFloat(hex & 255) / 255, alpha: alpha)
}

func render(size: Int, to url: URL) throws {
    let context = CGContext(data: nil, width: size, height: size, bitsPerComponent: 8,
                            bytesPerRow: 0, space: CGColorSpace(name: CGColorSpace.sRGB)!,
                            bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue)!
    context.translateBy(x: 0, y: CGFloat(size))
    context.scaleBy(x: CGFloat(size) / 1024, y: -CGFloat(size) / 1024)
    context.setAllowsAntialiasing(true)
    let tile = CGPath(roundedRect: CGRect(x: 88, y: 88, width: 848, height: 848),
                      cornerWidth: 188, cornerHeight: 188, transform: nil)
    context.saveGState()
    context.setShadow(offset: CGSize(width: 0, height: 10), blur: 18, color: color(0x123E51, alpha: 0.20))
    context.addPath(tile); context.setFillColor(color(0x176D78)); context.fillPath()
    context.restoreGState()
    context.saveGState()
    context.addPath(tile); context.clip()
    let gradient = CGGradient(colorsSpace: CGColorSpace(name: CGColorSpace.sRGB),
                              colors: [color(0x298F98), color(0x104F62)] as CFArray,
                              locations: [0, 1])!
    context.drawLinearGradient(gradient, start: CGPoint(x: 170, y: 88), end: CGPoint(x: 820, y: 936), options: [])
    context.restoreGState()
    func fill(_ d: String, _ fill: UInt32) { context.addPath(path(d)); context.setFillColor(color(fill)); context.fillPath() }
    func stroke(_ d: String, _ hex: UInt32, width: CGFloat, alpha: CGFloat = 1) {
        context.addPath(path(d)); context.setStrokeColor(color(hex, alpha: alpha))
        context.setLineWidth(width); context.setLineCap(.round); context.setLineJoin(.round); context.strokePath()
    }
    context.saveGState()
    context.setShadow(offset: CGSize(width: 0, height: 9), blur: 10, color: color(0x072F40, alpha: 0.16))
    fill(whale, 0xFFF8E5)
    context.restoreGState()
    fill(belly, 0xCBE8DD)
    fill(fin, 0xE6EEDC)
    stroke(mouth, 0x69958D, width: 9)
    context.setFillColor(color(0x174E5D))
    context.fillEllipse(in: CGRect(x: 263, y: 527, width: 21, height: 21))
    context.setFillColor(color(0xFFFFFF))
    context.fillEllipse(in: CGRect(x: 268, y: 529, width: 6, height: 6))
    stroke(spout, 0xDBF1E9, width: 22)
    stroke(spray, 0xDBF1E9, width: 17)
    stroke(waveOne, 0xBFDFD7, width: 12, alpha: 0.65)
    stroke(waveTwo, 0xBFDFD7, width: 9, alpha: 0.35)
    let image = context.makeImage()!
    let output = CGImageDestinationCreateWithURL(url as CFURL, UTType.png.identifier as CFString, 1, nil)!
    CGImageDestinationAddImage(output, image, nil)
    guard CGImageDestinationFinalize(output) else { throw NSError(domain: "WhaleIcon", code: 1) }
}

let arguments = CommandLine.arguments
guard arguments.count >= 3 else { fatalError("Usage: create-icon <asset-directory> <iconset-directory> [--apply-folder <folder>]") }
let output = URL(fileURLWithPath: arguments[1], isDirectory: true)
let iconset = URL(fileURLWithPath: arguments[2], isDirectory: true)
try FileManager.default.createDirectory(at: output, withIntermediateDirectories: true)
try FileManager.default.createDirectory(at: iconset, withIntermediateDirectories: true)
let svg = """
<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024" role="img" aria-label="海の色を背景に潮を吹く白いクジラ">
<defs><linearGradient id="sea" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#298f98"/><stop offset="1" stop-color="#104f62"/></linearGradient><filter id="shadow" x="-20%" y="-20%" width="140%" height="150%"><feDropShadow dx="0" dy="10" stdDeviation="9" flood-color="#123e51" flood-opacity=".20"/></filter></defs>
<rect x="88" y="88" width="848" height="848" rx="188" fill="url(#sea)" filter="url(#shadow)"/>
<path d="\(whale)" fill="#fff8e5"/><path d="\(belly)" fill="#cbe8dd"/><path d="\(fin)" fill="#e6eedc"/>
<path d="\(mouth)" fill="none" stroke="#69958d" stroke-width="9" stroke-linecap="round"/>
<circle cx="273.5" cy="537.5" r="10.5" fill="#174e5d"/><circle cx="271" cy="532" r="3" fill="#fff"/>
<g fill="none" stroke="#dbf1e9" stroke-linecap="round"><path d="\(spout)" stroke-width="22"/><path d="\(spray)" stroke-width="17"/></g>
<g fill="none" stroke="#bfdfd7" stroke-linecap="round"><path d="\(waveOne)" stroke-width="12" opacity=".65"/><path d="\(waveTwo)" stroke-width="9" opacity=".35"/></g>
</svg>
"""
try svg.write(to: output.appendingPathComponent("whale.svg"), atomically: true, encoding: .utf8)
try render(size: 1024, to: output.appendingPathComponent("whale.png"))
for size in [16, 32, 128, 256, 512] {
    try render(size: size, to: iconset.appendingPathComponent("icon_\(size)x\(size).png"))
    try render(size: size * 2, to: iconset.appendingPathComponent("icon_\(size)x\(size)@2x.png"))
}
let process = Process()
process.executableURL = URL(fileURLWithPath: "/usr/bin/iconutil")
process.arguments = ["-c", "icns", iconset.path, "-o", output.appendingPathComponent("Whale.icns").path]
try process.run(); process.waitUntilExit()
guard process.terminationStatus == 0 else { fatalError("iconutil failed") }
if let flag = arguments.firstIndex(of: "--apply-folder"), flag + 1 < arguments.count {
    let image = NSImage(contentsOf: output.appendingPathComponent("Whale.icns"))!
    guard NSWorkspace.shared.setIcon(image, forFile: arguments[flag + 1], options: []) else { fatalError("Folder icon could not be applied") }
    print("Folder icon applied")
}
print("Whale.svg / whale.png / Whale.icns generated from original vector artwork")
