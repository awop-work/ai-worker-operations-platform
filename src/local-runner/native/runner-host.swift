import Darwin
import Foundation

private func fail(_ message: String) -> Never {
    FileHandle.standardError.write(Data("\(message)\n".utf8))
    exit(78)
}

let executableURL = URL(fileURLWithPath: CommandLine.arguments[0])
    .resolvingSymlinksInPath()
    .standardizedFileURL
let contentsURL = executableURL
    .deletingLastPathComponent()
    .deletingLastPathComponent()
let nodeURL = contentsURL
    .appendingPathComponent("Resources", isDirectory: true)
    .appendingPathComponent("node", isDirectory: true)
    .appendingPathComponent("bin", isDirectory: true)
    .appendingPathComponent("node", isDirectory: false)
let mainURL = contentsURL
    .appendingPathComponent("Resources", isDirectory: true)
    .appendingPathComponent("app", isDirectory: true)
    .appendingPathComponent("dist", isDirectory: true)
    .appendingPathComponent("main.js", isDirectory: false)

let fileManager = FileManager.default
guard fileManager.isExecutableFile(atPath: nodeURL.path) else {
    fail("AWOP Runner runtime is unavailable.")
}
guard fileManager.fileExists(atPath: mainURL.path) else {
    fail("AWOP Runner application is unavailable.")
}

let arguments = [nodeURL.path, mainURL.path] + Array(CommandLine.arguments.dropFirst())
var cArguments = arguments.map { strdup($0) }
cArguments.append(nil)
defer {
    for argument in cArguments {
        if let argument {
            free(argument)
        }
    }
}

let result = nodeURL.path.withCString { executable in
    cArguments.withUnsafeMutableBufferPointer { arguments in
        execv(executable, arguments.baseAddress!)
    }
}
if result == -1 {
    fail("AWOP Runner failed to start.")
}
fail("AWOP Runner failed to start.")
