# WAITING・取消単体テストの現行入力確認

- Worker: coordinator
- Outcome: current unit validation passed; formal acceptance pending
- Execution Repository: control-plane、protocol
- Updated At: 2026-11-17T07:24:47Z

## 検証結果

- 以前のWAITING／R4単体テストと現在の入力を比較したところ、直近に整理したBaseline入力2ファイルがR4テストのTypeScript依存関係に間接的に含まれていた。そのため、過去の成功を現在の全入力の成功とみなさず、現在の入力でWAITING・R4・取消C0／C2の既存単体テスト4ファイルをまとめて再実行した。
- Node.js 24.22.1で44件が成功し、fail、skip、cancel、todoは0。共通TAPガードも成功した。テスト実行には分離したソースコピーと必要最小限の環境変数を使用し、DBや外部サービスへ接続していない。
- 実行前後に現行と隔離コピーのControl Plane入力を照合し、src、prisma、tests、scripts、.githubの結合SHA-256 `1a4445035f767db19b0a831f81900516ff687d39a78a495ffa8fb1c2781375e2` が一致した。Protocolのcommon、browser-api、runner-apiも `7a5c4015e383fd0f8a7314b696945045c755499c1c05d3add04746330c2d58ce` で一致した。
- 検証補助のTypeScriptは型検査に成功した。今回の単体テスト結果は、既に実施した実DBテストとは別の結果である。
