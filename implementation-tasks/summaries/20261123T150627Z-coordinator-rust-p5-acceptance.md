# P5 契約パッケージの受入

- Worker: Coordinator
- Attempt: P5 受入
- Outcome: completed
- Execution Repository: protocol
- Updated At: 2026-11-23T15:06:27Z

## 実行結果

P2〜P4のSchemaをRustとTypeScriptの共有パッケージへ接続した。Rustでは共通、Runner、Browserの入力検証とメッセージ相関を実装した。TypeScriptの既存公開入口を保ち、生成済みの型と構造検証を追加した。

## 変更Path

- `crates/awop-protocol/`、`bindings/typescript/`
- `conformance/v1/`、`tools/contracts/`、`xtask/`

## 検証

- `contracts verify --scope all` 成功。Rust 37ファイル、TypeScript 4ファイルが再現し、カタログの438参照を解決した。
- 旧比較器は Protocol `11c5bc6ea5aac5b6b335536417daa01259e966be`。共通35件、Runner／Browser 41件、構造25件を比較し、今回の代表入力は一致した。削除リクエストのJSONは両言語で読み書きでき、バイト列も一致した。
- Runnerの既存観測は会話310件、Request Intake 89件、配送236件、Task Transport 48件、CLI Task 65件、Finalizer／Cancel 92件。Pairing 56件、Session／CredentialのURL 37件、Runnerの登録・再認証テスト2件を別途照合した。
- 既存Protocol npmテスト256件、型検査、`git diff --check` が成功した。

## Findings

- Pairingで旧Nodeが受け付けるASCIIの `xn--` ホスト名に差があり、固定版と再照合して修正した。Rust側の値型で表現できるJSON入力を比較した。JavaScript固有のProxyや一時的な組み込み関数の差し替えは旧TypeScriptテストで確認する。
- 環境の `stable` に入っていたRustとCargoの両方は1.99.1だった。各実行層固有の6件はfixture台帳に担当を記録した。

## Follow-up

- P6で同一のProtocol SHAをRustとWebで確認し、利用側に引き渡す。
