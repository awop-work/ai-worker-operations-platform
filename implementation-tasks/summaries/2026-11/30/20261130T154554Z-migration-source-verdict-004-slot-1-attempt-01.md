# migration-source-verdict-004 実行Summary

- Task: migration-source-verdict-004
- Worker: slot-1
- Attempt: a835933f-98c8-41b0-b994-e5064e5e7d57
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-11-30T15:45:54.647Z

## 実行結果

固定コミット runner 84ab9b8 と f25d5bc をソース比較した。5ファイルすべてについて確認済みの責務を記載したが、全分岐と呼出元の照合は完了していないため、未確認部分は保留とした。配布 Rust のセッション管理は通常起動に接続されている。

## 変更Path

- なし

## 検証

- git show / git grep / git ls-tree at 84ab9b8 and f25d5bc: 固定版のソースを読み取り専用で比較。テストや製品コードは実行していない。

## Findings

- 報告（未検証）: 1 | 対応確認 | 旧:src/transport/transport-session-contract.ts:76 | 配布:crates/awop-runner/src/transport/session.rs:10 | runnerId・sessionId・restoreGeneration を含むセッションと同一性判定に対応する。Rust の is_current は同3要素を比較し、runtime.rs:848,1296 から通常起動の接続処理に使われる。
- 報告（未検証）: 1 | 一部欠落 | 旧:src/transport/transport-session-contract.ts:11 | 配布:crates/awop-runner/src/runtime.rs:848 | 旧契約は HTTPS と WSS を列挙するが、確認した配布通常起動の SessionManager は HTTPS 固定で構築される。WSS が別の配布起動経路に接続されているかは未確認。
- 報告（未検証）: 1 | 保留 | 旧:src/transport/transport-session-contract.ts:16 | 配布:crates/awop-runner/src/transport と runtime の各送受信経路 | command、result、event、artifact、git-operation-report、heartbeat、CLI availability の各契約とエラー分類をすべて対応付けるには、種類別の実際の送受信呼出元と失敗結果の比較が必要。
- 報告（未検証）: 2 | 対応確認 | 旧:src/transport/transport-session-guards.ts:108 | 配布:crates/awop-runner/src/transport/session.rs:206 | 接続応答、channel、principal、schema を検査し、不正な候補 channel を閉じる。旧版の closeCandidateChannel と配布側の失敗時 close は接続処理から呼ばれる。
- 報告（未検証）: 2 | 対応確認 | 旧:src/transport/transport-session-guards.ts:129 | 配布:crates/awop-runner/src/transport/session.rs:139 | Credential の AVAILABLE、runnerId、一部再認証状態を接続前に検査する。検査失敗時は旧 src/transport/transport-session.ts:470 と配布 session.rs:142,153 の双方で既存セッションを無効化する。
- 報告（未検証）: 2 | 保留 | 旧:src/transport/transport-session-guards.ts:147 | 配布:crates/awop-runner/src/identity/credential_rotation.rs と runtime の再認証経路 | 再認証結果の厳密な形、automaticResume と automaticRunnerMigration が false であること、および Project Scope 判定の全フィールドを旧ガードと比較する必要がある。
- 報告（未検証）: 3 | 対応確認 | 旧:src/transport/transport-session-protocol.ts:223 | 配布:crates/awop-runner/src/transport/message.rs:1053 | command の envelope、session、runner、generation、schema、operation identity を検査し、credential と project scope を認可した後に受理する。配布では runtime/commands.rs:633 が呼び出す。
- 報告（未検証）: 3 | 対応確認 | 旧:src/transport/transport-session-protocol.ts:272 | 配布:crates/awop-runner/src/transport/message.rs:1091 | heartbeat と task-scoped lease の payload、識別子、digest を作り、lease は LEASE scope を認可する。runtime.rs:490 が送信する。
- 報告（未検証）: 3 | 保留 | 旧:src/transport/transport-session-protocol.ts:231 | 配布:crates/awop-runner/src/transport/message.rs および種類別 transport | result・event・artifact の必須 ID、CLI availability の scope 禁止、providerPermissionEnvelope の抽出について、種類別 parser と実運用の呼出元の照合が必要。
- 報告（未検証）: 4 | 一部欠落 | 旧:src/transport/transport-session-rotation-store.ts:18 | 配布:crates/awop-runner/src/transport/production.rs:581 | 旧記録は rotation handle、phase、status と操作別 request ID を保持し、旧 authority は同じ操作の再試行に保存済み ID を使う（src/transport/transport-session-authority.ts:791）。配布 authority_request は呼出しごとに request_id を取得する。Rust の pending 状態による復旧は identity/credential_rotation.rs:302 にあるが、旧の操作別 ID 再利用は確認した経路にない。
- 報告（未検証）: 4 | 旧試験・ライブラリ限定 | 旧:src/transport/transport-session-rotation-store.ts:46 | 配布:crates/awop-runner/src/identity/credential_rotation.rs:339 | 旧 Map 実装は同一 Runner の ACTIVE handle 競合を拒否するプロセス内 store。旧 authority の未指定時デフォルトとしても使われる（src/transport/transport-session-authority.ts:873）。配布側は別の pending 状態と authority inspection によって復旧するため、Map 自体の同形移植は確認していない。
- 報告（未検証）: 5 | 対応確認 | 旧:src/transport/transport-session.ts:468 | 配布:crates/awop-runner/src/transport/session.rs:126 | 接続時の credential 検査、未使用 session ID、旧 session ID の引継ぎ、schema 検査、成功後の旧 channel close と listener 通知に対応する。接続失敗時の候補 channel close も確認した。
- 報告（未検証）: 5 | 対応確認 | 旧:src/transport/transport-session.ts:655 | 配布:crates/awop-runner/src/transport/message.rs:1091 | heartbeat と lease の送信、credential 検査、lease scope 認可に対応する。配布 runtime.rs:490 の呼出しを確認した。
- 報告（未検証）: 5 | 保留 | 旧:src/transport/transport-session.ts:227 | 配布:crates/awop-runner/src/transport/message.rs:1091 と種類別送信経路 | 旧 send の例外時 session 無効化、delivery unknown の扱い、artifact secret scan と digest 固定、再認証前の session 無効化について、配布側の各失敗分岐と呼出元を通して確認する必要がある。

## Follow-up

- 未照合のメッセージ種類、再認証、artifact、送信失敗時の副作用について、固定版の種類別 Rust 実装と通常起動からの呼出元を追跡する。
- rotation の操作別 request ID 再利用が別レイヤーに存在するか、また旧データの読込み経路があるかを確認する。
