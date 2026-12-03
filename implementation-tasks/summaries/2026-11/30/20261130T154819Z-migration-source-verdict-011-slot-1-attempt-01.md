# migration-source-verdict-011 実行Summary

- Task: migration-source-verdict-011
- Worker: slot-1
- Attempt: 42b7931e-a2cd-4dc6-ab48-96b864dd8011
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-11-30T15:48:19.121Z

## 実行結果

固定版 84ab9b8 と f25d5bc のソースを比較した。Rust 側に Artifact の検査・送信部品はあるが、通常起動からの呼出元は確認できなかった。全分岐の同等性と構造化ログの利用経路には未確認事項が残る。

## 変更Path

- なし

## 検証

- git show / git grep at 84ab9b8 and f25d5bc: 指定された固定版のソースを読み取り専用で比較した。テストや製品コードは実行していない。

## Findings

- 報告（未検証）: 1 | 一部欠落 | 旧:src/artifacts/artifact-preview-share.ts:913 | 配布:crates/awop-runner/src/artifacts/preview.rs:272,332 | 選択内容を保持し、明示確認後に本文とメタデータをスキャンして送る境界は Rust にある。失敗時や送信結果不明時の状態管理もあるが、Previews の呼出元はテスト以外に確認できず、通常起動への接続は確認できない。
- 報告（未検証）: 2 | 一部欠落 | 旧:src/artifacts/artifact-secret-composition.ts:290,324、src/runtime/remote-cancel-production-host.ts:818 | 配布:crates/awop-runner/src/runtime/installed_artifact.rs:151,286 | 旧版はプレビューの本文・メタデータと送信可能なスキャン結果を結び、retry に委譲する。Rust は current authorization、スキャン、隔離、送信を合成するが、InstalledArtifact の外部呼出元はテスト以外に確認できず、通常起動に未接続。プレビューを接続する旧経路も確認できない。
- 報告（未検証）: 3 | 一部欠落 | 旧:src/artifacts/artifact-secret-redaction.ts:612,663 | 配布:crates/awop-runner/src/artifacts/redact.rs:60,100 | 検出済み隔離データからマスク候補を作り、編集後は未スキャンの別候補にする処理はある。旧版の候補再スキャンと送信可能証明への接続は Rust の Redaction にはなく、呼出元もテスト内のみ確認できた。
- 報告（未検証）: 4 | 一部欠落 | 旧:src/artifacts/artifact-secret-scanner.ts:549,1047 | 配布:crates/awop-runner/src/artifacts/detect.rs:5,73、crates/awop-runner/src/artifacts/scan.rs:63,122 | 14種類の分類と本文・メタデータの検出、認可付きキュー、検出またはキュー失敗時の隔離、発行元と scope に結び付けた成功証明がある。Rust の呼出経路は InstalledArtifact とプレビュー部品内にあるが、通常起動からは確認できない。旧版の隔離ストア失敗時に QUARANTINE_FAILED を返す分岐に相当する失敗可能な隔離ストアは、確認した Rust のメモリ内 Quarantine にはない。
- 報告（未検証）: 5 | 一部欠落 | 旧:src/artifacts/artifact-secret-send-retry-support.ts:22,230,564 | 配布:crates/awop-runner/src/artifacts/send.rs:8,29,170 | 旧版の試行回数の検証、成功・遮断結果、候補とスキャン結果の検証を支える処理に対し、Rust は固定3回の送信上限、identity・digest・proof 検証と Sent／NotSent／Unknown を持つ。旧版の設定可能なスキャン試行回数と候補再スキャン用結果はこの経路にない。呼出元は InstalledArtifact に限られ、通常起動への接続は確認できない。
- 報告（未検証）: 6 | 一部欠落 | 旧:src/artifacts/artifact-secret-send-retry.ts:399,680 | 配布:crates/awop-runner/src/artifacts/send.rs:170,209、crates/awop-runner/src/runtime/installed_artifact.rs:308 | Rust は認可を再確認し、確実な未送信だけ再試行し、不明な結果は観測してから扱う。一方、旧版のスキャン失敗時の再試行と編集候補の再スキャン送信は確認した Rust 経路にない。Rust の ReceiptHistory はメモリ内で、InstalledArtifact 自体も通常起動からの呼出元を確認できない。
- 報告（未検証）: 7 | 保留 | 旧:src/runtime/conversation-failure-diagnostics.ts:34,79、src/runtime/cli-adapters/local-cli-adapter.ts:667 | 配布:crates/awop-runner/src/diagnostics.rs:181,216,229、crates/awop-runner/src/runtime/installed_conversation.rs:101,506 | opt-in、匿名化した operation alias、限定された行、最大64行・7日間の保持、所有者と権限の確認、失敗時の無言破棄は対応する。Rust は会話起動時に sink を接続し、conversation/host.rs:220 で候補フラグも設定する。ただし旧 CLI adapter の入力・出力・プロセス各失敗分岐すべてが同じフラグと stage を記録するかは未照合で、各分岐と呼出経路の比較が必要。
- 報告（未検証）: 8 | 保留 | 旧:src/security/log-redaction.ts:12,70,131、src/execution/runner-task-ingress.ts:387、src/credentials/credential-contract.ts:386 | 配布:crates/awop-runner/src/security、identity、execution および runtime の構造化ログ関連検索 | 旧版は秘密を示すキーやローカルパスをマスクし、予約済み本文フィールド、不正値、過剰な属性を拒否する。ingress は失敗時に tracking projection を破棄する。Rust 側で同等の汎用関数は検索範囲に見つからなかったが、旧 tracking projection と credential log の各出力経路が Rust で廃止されたか、別の固定フィールド境界に置き換わったかの証拠が不足する。
- 報告（未検証）: 9 | 一部欠落 | 旧:src/transport/transport-session-artifact.ts:18,90,135,163,237、src/transport/transport-session.ts:739 | 配布:crates/awop-runner/src/transport/artifact.rs:65,105,120,155、crates/awop-runner/src/artifacts/send.rs:181 | 旧版は artifact payload と scope を複製し digest を検証し、スキャン・送信完了結果を確認する。Rust は所有する snapshot、digest と proof の照合、現在 session／credential の再確認、204 応答の確認を持つ。ただし配布 transport は自動共有用の特定 JSON 形式に限定され、旧版が受け付けた文字列・バイト列など一般の payload 経路を確認できない。Sender の呼出は InstalledArtifact 内で、通常起動からの接続も確認できない。

## Follow-up

- 7 の各失敗分岐と 8 の出力経路を固定版同士で追加照合し、保留を解消する。
- Artifact 部品について通常起動からの接続、および旧版の残る失敗・入力分岐を追加照合する。
