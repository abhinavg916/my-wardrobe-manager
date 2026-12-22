// Renders a PDF's pages to JPEGs with macOS's own PDFKit, so reading a bill needs no PDF library
// in node_modules. server/bills/pages.ts compiles this once with swiftc (a few seconds) and
// reuses the binary.
//
// Usage: render-pdf <file.pdf> <out-dir> <first-page-number> <max-pages> <max-side-px>
// Writes page-<n>.jpg from <first-page-number> on and prints how many pages it wrote. Exits 2
// when the file isn't a readable PDF (a password-protected one included).
import AppKit
import PDFKit

let args = CommandLine.arguments
guard args.count == 6, let first = Int(args[3]), let limit = Int(args[4]),
  let maxSide = Double(args[5])
else {
  FileHandle.standardError.write("usage: render-pdf <pdf> <out-dir> <first> <max-pages> <max-side>\n".data(using: .utf8)!)
  exit(1)
}
guard let document = PDFDocument(url: URL(fileURLWithPath: args[1])), !document.isLocked else {
  FileHandle.standardError.write("not a readable PDF\n".data(using: .utf8)!)
  exit(2)
}

var written = 0
for index in 0..<min(document.pageCount, limit) {
  guard let page = document.page(at: index) else { continue }
  let bounds = page.bounds(for: .mediaBox)
  let scale = CGFloat(maxSide) / max(bounds.width, bounds.height, 1)
  let size = NSSize(width: bounds.width * scale, height: bounds.height * scale)
  let image = page.thumbnail(of: size, for: .mediaBox)
  guard let tiff = image.tiffRepresentation, let bitmap = NSBitmapImageRep(data: tiff),
    let jpeg = bitmap.representation(using: .jpeg, properties: [.compressionFactor: 0.82])
  else { continue }
  let out = URL(fileURLWithPath: args[2]).appendingPathComponent("page-\(first + written).jpg")
  try jpeg.write(to: out)
  written += 1
}
print(written)
