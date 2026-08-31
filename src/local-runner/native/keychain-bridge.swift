import Darwin
import Foundation
import Security

private let expectedService = "awop.runner.device-credential.v1"

private enum Operation: String {
    case save
    case get
    case update
    case delete
}

private enum BridgeStatus: String {
    case ok
    case notFound = "not-found"
    case accessDenied = "access-denied"
    case unavailable
}

private struct Request {
    let operation: Operation
    let service: String
    let account: String
    let keychainPath: String
    let credential: String?
}

private func writeResponse(_ status: BridgeStatus, value: String? = nil) {
    var response: [String: Any] = ["status": status.rawValue]
    if let value {
        response["value"] = value
    }

    guard let data = try? JSONSerialization.data(withJSONObject: response) else {
        return
    }
    FileHandle.standardOutput.write(data)
}

private func isSafeString(_ value: String, maxBytes: Int = 4096) -> Bool {
    guard !value.isEmpty && value.utf8.count <= maxBytes else {
        return false
    }
    return value.unicodeScalars.allSatisfy { scalar in
        scalar.value >= 0x20 && scalar.value != 0x7f
    }
}

private func isLoginKeychainPath(_ value: String) -> Bool {
    guard isSafeString(value, maxBytes: 4096), value.hasPrefix("/") else {
        return false
    }

    let components = value.split(separator: "/")
    guard components.count >= 4,
          components[components.count - 3] == "Library",
          components[components.count - 2] == "Keychains" else {
        return false
    }

    let fileName = components[components.count - 1]
    return fileName == "login.keychain-db" || fileName == "login.keychain"
}

private func isCredential(_ value: String) -> Bool {
    let bytes = Array(value.utf8)
    guard bytes.count == 43 else {
        return false
    }

    return bytes.allSatisfy { byte in
        (byte >= 0x41 && byte <= 0x5a) ||
            (byte >= 0x61 && byte <= 0x7a) ||
            (byte >= 0x30 && byte <= 0x39) ||
            byte == 0x2d ||
            byte == 0x5f
    }
}

private func parseRequest(_ value: Any) -> Request? {
    guard let object = value as? [String: Any],
          let operationValue = object["operation"] as? String,
          let operation = Operation(rawValue: operationValue),
          let service = object["service"] as? String,
          let account = object["account"] as? String,
          let keychainPath = object["keychainPath"] as? String,
          service == expectedService,
          isSafeString(account),
          account.hasPrefix("runner:"),
          account.contains(":origin:"),
          isLoginKeychainPath(keychainPath) else {
        return nil
    }

    let hasCredential = object["credential"] != nil
    let expectedKeyCount = operation == .save || operation == .update ? 5 : 4
    guard object.count == expectedKeyCount else {
        return nil
    }

    if operation == .save || operation == .update {
        guard let credential = object["credential"] as? String,
              isCredential(credential) else {
            return nil
        }
        return Request(
            operation: operation,
            service: service,
            account: account,
            keychainPath: keychainPath,
            credential: credential
        )
    }

    guard !hasCredential else {
        return nil
    }
    return Request(
        operation: operation,
        service: service,
        account: account,
        keychainPath: keychainPath,
        credential: nil
    )
}

private func status(for status: OSStatus) -> BridgeStatus {
    switch status {
    case errSecSuccess:
        return .ok
    case errSecItemNotFound:
        return .notFound
    case errSecAuthFailed, errSecInteractionNotAllowed, errSecUserCanceled:
        return .accessDenied
    default:
        return .unavailable
    }
}

private func openLoginKeychain(_ path: String) -> SecKeychain? {
    var keychain: SecKeychain?
    let openStatus = path.withCString { pathPointer in
        SecKeychainOpen(pathPointer, &keychain)
    }
    return openStatus == errSecSuccess ? keychain : nil
}

private func query(
    service: String,
    account: String,
    keychain: SecKeychain
) -> [String: Any] {
    [
        kSecClass as String: kSecClassGenericPassword as String,
        kSecAttrService as String: service,
        kSecAttrAccount as String: account,
        kSecUseKeychain as String: keychain,
    ]
}

private func perform(_ request: Request, keychain: SecKeychain) {
    let itemQuery = query(
        service: request.service,
        account: request.account,
        keychain: keychain
    )

    switch request.operation {
    case .save:
        guard let credential = request.credential else {
            writeResponse(.unavailable)
            return
        }
        var addQuery = itemQuery
        addQuery[kSecValueData as String] = Data(credential.utf8)
        let operationStatus = SecItemAdd(addQuery as CFDictionary, nil)
        writeResponse(status(for: operationStatus))

    case .get:
        var getQuery = itemQuery
        getQuery[kSecReturnData as String] = true
        getQuery[kSecMatchLimit as String] = kSecMatchLimitOne
        var result: CFTypeRef?
        let operationStatus = SecItemCopyMatching(
            getQuery as CFDictionary,
            &result
        )
        guard operationStatus == errSecSuccess,
              let data = result as? Data,
              let credential = String(data: data, encoding: .utf8),
              isCredential(credential) else {
            writeResponse(status(for: operationStatus))
            return
        }
        writeResponse(.ok, value: credential)

    case .update:
        guard let credential = request.credential else {
            writeResponse(.unavailable)
            return
        }
        let attributesToUpdate: [String: Any] = [
            kSecValueData as String: Data(credential.utf8),
        ]
        let operationStatus = SecItemUpdate(
            itemQuery as CFDictionary,
            attributesToUpdate as CFDictionary
        )
        writeResponse(status(for: operationStatus))

    case .delete:
        let operationStatus = SecItemDelete(itemQuery as CFDictionary)
        writeResponse(status(for: operationStatus))
    }
}

private func processRequest() {
    let input = FileHandle.standardInput.readDataToEndOfFile()
    guard let json = try? JSONSerialization.jsonObject(
        with: input,
        options: [.fragmentsAllowed]
    ),
    let request = parseRequest(json),
    let keychain = openLoginKeychain(request.keychainPath) else {
        writeResponse(.unavailable)
        return
    }

    perform(request, keychain: keychain)
}

processRequest()
