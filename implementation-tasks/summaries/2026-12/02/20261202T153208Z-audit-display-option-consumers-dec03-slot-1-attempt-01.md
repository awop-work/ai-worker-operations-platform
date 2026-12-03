# audit-display-option-consumers-dec03 実行Summary

- Task: audit-display-option-consumers-dec03
- Worker: slot-1
- Attempt: 5b6ac591-ed1e-4bf9-84a1-c47a3641800d
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-02T15:32:08.096Z

## 実行結果

旧シリアライザの不正値の伝播、作成者の例外、Map・Artifact・Evidence の通常マッパーと Rust GET の経路を一部確認した。全呼出元について取得元と実測資料を対応付ける調査は完了していない。

## 変更Path

- なし

## 検証

- 旧シリアライザの静的照合: src/app/api/projects/dashboard-read/route-serialization-primitives.ts:28-38 では、null・未指定以外の入力が null に変換された場合を不正とする。invalidCreator は入力がレコードの場合、不正な表示名でも拒否しない。別名付き invalidOptionalField は正規キーと別名の両方が非 null・指定済みの場合に限り不正と判定する。
- 旧タスク・Map の伝播経路の静的照合: src/app/api/projects/dashboard-read/route-serialization.ts:84-96,129-150,214-280,283-314,360-378 では、queue、waiting、表示可能 Artifact、Evidence などの不正な子をタスクの null に伝播する。非表示 Artifact は除外する例外がある。同ファイル:449-476 ではダッシュボード内のタスクも変換する。route-serialization-task-details.ts:19-44,95-115 では Map Version や Initial Analysis の不正が Map の null に伝播し、route-serialization.ts:389-390,474-476 で親に伝播する。
- Map の正規キーと表示名取得元の静的照合: route-serialization-task-details.ts:21-32,62-65 は repository、branch、commitSha、runner、createdByDisplayName などの別名を受け付ける。一方、src/control-server/persistence/project-dashboard-read-model-map-mapping.ts:218-242,246-272,561-576 の通常出力は repositoryName、baseBranch、baseCommitSha、runnerDisplayName、createdBy を使う。baseline の作成者は Runner の表示名、draft は User の表示名または GitHub 名から取得する。別名が fixture に限られることは全利用元を調べていないため未確定。
- Artifact・Evidence の通常マッパーと Rust GET の静的照合: src/control-server/persistence/project-dashboard-read-model-integration-mapping.ts:37-39,83-98,125-157,200-203 は DB の creator と Evidence の evidenceKind・safeSummary から、シリアライザ向け createdBy・kind・summary を生成する。Rust は crates/awop-control-plane/src/browser_dashboard.rs:35-41,77-96,330-365 から両 GET を同じ読取処理へ接続し、browser_dashboard_details.rs:135,281-296,312-346 で Artifact・Evidence の DB 値を表示用 JSON にする。
- Rust Map と Task の DB 読取経路の静的照合: crates/awop-control-plane/src/browser_dashboard_maps.rs:13-30,69-100,104-113,146-151 は Repository、Runner、Map Version、Draft、User などの DB 値から Map を構築する。browser_dashboard.rs:143-160,291-296,334-336,466-484 は Task 行を読み、overview を検査する。Failure::Unavailable は同ファイル:58-66 で HTTP 503 になる。
- 既存実測資料の確認: spec の docs/migrations/rust/2026-11-30-parity/dashboard-validation-dates.tsv:7-20 は保存済み検証結果の日付について、両方 503 のケースと旧 200・Rust 503 のケースを記録する。user-display-results.tsv:3-14 は User 表示名・アカウント名の一部で HTTP と応答が一致した結果を記録する。dashboard-integration-display.tsv:15-25 は統合確認の任意欄について両者の表示結果を記録する。dashboard-primitive-inputs.tsv:10-18 は日付や表示文字列の変換単体の差を記録する。これらを今回の全呼出元に対応付けたわけではない。

## Findings

- なし

## Follow-up

- route-serialization-integration.ts を含む残りの invalidOptionalField・invalidOptionalProjection の各呼出元について、DB 値から通常マッパー、親への伝播、対応する実測資料まで個別に照合する。
- 別名ごとに旧 fixture と通常マッパーの全利用元を確認し、fixture に限られると断定できる範囲を確定する。
- 既存資料に実測がない項目を明示し、仕様・正式 Ticket と照合したうえで、新たに根拠が確定した不具合だけを判定する。
