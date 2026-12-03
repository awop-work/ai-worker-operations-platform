# review-repository-ownership-contract-dec02 実行Summary

- Task: review-repository-ownership-contract-dec02
- Worker: slot-1
- Attempt: 8b1e0b0e-518c-419b-8b23-0a362d57b3db
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-02T12:54:39.852Z

## 実行結果

固定版 26d9455 と 81a55d6 の登録・解除経路を静的に照合した。公開定数、6種類の保護条件、10エラーの主な対応を確認したが、認可失効・restore generation の全到達経路と監査結果は確定できていない。既存のHTTP比較を再使用し、実行やファイル変更はしていない。

## 変更Path

- なし

## 検証

- git show 26d9455 / 81a55d6 の対象ソース、および docs/migrations/rust/2026-11-30-parity/repository-registration.md の読み取り: 静的照合。既存比較は通常登録、重複、同時登録、解除再送、再登録、登録監査失敗を両版で比較済み。今回テストは実行していない。

## Findings

- 報告（未検証）: 正常系: 旧 repository-ownership-contract.ts:9-34 の ACTIVE／DISABLED、REPOSITORY、REGISTER／REREGISTER／UNREGISTER／REJECT と4イベントは、旧 repository-ownership-repository.ts:921-959,963-1021、Rust browser_repository_register.rs:156-180,198-206 と browser_repository_disable.rs:104-150,160-175 に対応する。Rustも有効行の重複を拒否し、解除で version を増やして履歴を残し、同一プロジェクトの履歴があれば新規行を REREGISTER とする。
- 報告（未検証）: 保護理由: 旧 contract.ts:41-48 の RUNNING_TASK、ACTIVE_CLAIM、HELD_LEASE、UNCONFIRMED_EXTERNAL_GIT_OPERATION、HELD_CHANGE_RESERVATION、ACTIVE_RUNNER_BINDING は、旧 repository-ownership-repository.ts:767-860 と Rust browser_repository_disable.rs:21-36 の順に task/execution、claim、lease、command_outbox、change_reservations、repository_runner_bindings の条件に対応する。旧も最終的に理由の配列を公開せず SAFETY_REJECTED として扱う（同:870-879）；RustもORの真偽値から409と監査理由 SAFETY_REJECTED を返す（同:119-130,160-167）。
- 報告（未検証）: INPUT_INVALID: 旧 contract.ts:52-53、旧 settings/route-implementation.ts:335-342,361-362,470-475,493 は不正入力を400へ変換。Rust browser_repository_register.rs:61-67、browser_repository_disable.rs:74-82、browser_runner_settings.rs:49 は SETTINGS_REQUEST_INVALID の400。旧内部APIの任意フィールド検査とHTTP入力の到達範囲は同一ではない。
- 報告（未検証）: AUTHORIZATION_REQUIRED: 旧 contract.ts:54-55、repository-ownership-repository.ts:570-583,888-892 は内部認可失敗を拒否監査対象とし、settings/route-implementation.ts:363-364,492 は403へ変換する。Rust register.rs:109-120,143-148、disable.rs:59-72 は403 SETTINGS_ACCESS_DENIED。HTTP入口で拒否される場合と旧単独API内の拒否監査は区別が必要で、失効競合時の監査同等性は未確定。
- 報告（未検証）: CONFLICT: 旧 contract.ts:56-57、repository-ownership-repository.ts:559-565,975-982,937,1140-1152 は競合と拒否監査を扱う。旧HTTP登録は409 REPOSITORY_ALREADY_REGISTERED、解除は409 REPOSITORY_OWNERSHIP_CONFLICT（settings/route-implementation.ts:345-360,495）。Rust登録は register.rs:164-180,198-203,90-102、解除は disable.rs:38-43,87-94,132-143。Rustの解除トランザクション競合は直接409へ変換されるため、更新件数ゼロ時の監査と同一視できない。
- 報告（未検証）: SAFETY_REJECTED と NOT_FOUND: 旧 contract.ts:58-61、repository-ownership-repository.ts:902-919,570-589、settings/route-implementation.ts:494-495 はそれぞれ409／404で拒否監査を試みる。Rust disable.rs:104-130 は同じHTTPコードと SAFETY_REJECTED／OWNERSHIP_NOT_FOUND の拒否監査を実装する。
- 報告（未検証）: DIRECT_REASSIGNMENT_NOT_ALLOWED: 旧 contract.ts:62-63 と repository-ownership-repository.ts:1183-1190 の move／reassign 単独APIが常に返す。登録・解除HTTPからこのメソッドには到達せず、Rustの登録・解除に対応するエラー応答はない。これは単独APIの差として扱う。
- 報告（未検証）: GENERATION_REJECTED: 旧 contract.ts:64-65、repository-ownership-repository.ts:559-562,570-591,888-892,968-972,1025-1048 は generation fence 失敗を別トランザクションで GENERATION_REJECTED と監査し、HTTPでは未個別指定のため503となる（settings/route-implementation.ts:365-366,496）。Rustは actor.restore_generation を監査に保存するが、認証・認可側の失効処理全体を今回確定できていないため、同じ拒否監査があるとは断定できない。
- 報告（未検証）: AUDIT_FAILED: 旧 contract.ts:66-67、repository-ownership-repository.ts:634-665,1025-1048 は監査保存失敗を専用内部エラーとし、HTTPでは503。Rust register.rs:179-180,97-99 と disable.rs:145,86-95 はSQL失敗を伝播し、browser_runner_settings.rs:51 の503に至る。既存 repository-registration.md は登録監査失敗時に両版で登録行・監査ともロールバックし、再試行201となることを実測している。拒否監査失敗全般は今回未検証。
- 報告（未検証）: INVARIANT_VIOLATION と UNAVAILABLE: 旧 contract.ts:68-71、repository-ownership-repository.ts:506-507,559-567,918-919 は不正な保存状態・注入されたsafety portの不正結果、その他の永続化失敗を区別するが、HTTPはどちらも503（settings/route-implementation.ts:365-366,496）。Rust disable.rs:116-117 と register.rs:97-102 は不正な読出値やDB失敗を unavailable に集約する。旧の注入可能portや発行済みエラーを WeakSet で識別する単独API（contract.ts:154-170）に、Rust HTTP経路上の直接対応は確認していない。
- 報告（未検証）: 既存比較 repository-registration.md は、連続する2個のピリオドを含む名前の登録結果と、provider JSONのBOM／1 MiB超の扱いに差を記録している。これらは登録入力・provider照会の既知差として再使用し、ownershipエラーの別件として重複計上しない。

## Follow-up

- 旧とRustの認証・認可・restore generation の該当経路を固定版で追い、失効時のHTTP応答と拒否監査を確定する。
- 解除時のトランザクション競合および拒否監査保存失敗について、既存の比較証拠を確認するか、専用テストDBで個別に照合する。
