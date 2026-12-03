# review-project-list-grouped-reads-dec03c 実行Summary

- Task: review-project-list-grouped-reads-dec03c
- Worker: slot-3
- Attempt: 7a4d933f-28b2-4fc1-80a2-2723687b6b99
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-02T17:14:31.195Z

## 実行結果

固定版の原典と既存実測を照合した。通常のProject一覧、ロール別のDashboard・タスク詳細、Task Group表示の既存条件は実測で確認できる。一方、ロール別の件数表示、無効な行の一部、同時刻の並び順は追加の比較入力が必要で、公開応答の差とはまだ断定できない。

## 変更Path

- なし

## 検証

- git show 26d9455 / 81a55d6 の指定原典と、parity資料のローカル読取り: 実施。テスト環境の新設、テスト実行、ネットワーク接続、ファイル変更は行っていない。81a55d6には指定された browser_dashboard_task.rs が存在せず、そのファイルは比較できなかった。

## Findings

- 報告（未検証）: 【既存実測】docs/migrations/rust/2026-11-30-parity/project-read-access.md と project-interop-reads.tsv に、旧・Rustそれぞれで作成したProjectの一覧が両版200・本文一致と記録されている。project-read-access.tsv:51 以降および :163 以降では、Dashboardとタスク詳細について、管理者・2種類のメンバー・閲覧者は200、退会・解除・未参加は404で、本文とキャッシュ指定も一致した。これらは記録されたデータと利用者についての結果である。
- 報告（未検証）: 【既存実測】docs/migrations/rust/2026-11-30-parity/task-group-display-reads.tsv の39条件は、Dashboard、対象タスク、存在しないタスク、別タスクを比較している。古い表示名バインディングは対象タスクだけでなく別タスク詳細も両版503、存在しないタスクは両版404だった。正常・欠落・版不一致・時刻不一致の範囲では追加再現は不要。
- 報告（未検証）: 【今回の原典確認】26d9455:src/control-server/persistence/project-list-read-model.ts は有効Sessionと現行Restore Generationを再確認し、ACTIVEかつleftAt=nullの所属をprojectId昇順で読み、重複Project IDを除く。81a55d6:crates/awop-control-plane/src/browser.rs:448 は同じ所属条件とSession条件を結合SQLで適用し、project_id順に返す。旧の内部read modelには任意projectIdフィルタがあるが、提示された公開一覧のRust handlerにはその引数がないため、内部APIの差だけで公開APIの差とは判断できない。
- 報告（未検証）: 【今回の原典確認】旧 src/control-server/persistence/project-context.ts は発行済みの不透明なProjectContextを要求し、project-dashboard-read-model-reader.ts:562 以降はそのprojectIdで全Taskを読み、指定Taskの存在を確認する。Rust browser_dashboard.rs:291 以降はProjectView認可後のprojectを各読取りに渡し、詳細でも全Taskを読む一方、一部の関連読取りにrequestedを渡す。旧テスト tests/unit/awop-09-03-c0-i1-project-dashboard-read.test.ts:308 と :709 は共有スコープおよび不整合な認可結果を模擬検証するが、実測結果とは区別する必要がある。
- 報告（未検証）: 【再現候補】旧Project一覧の行検証はnameが空文字でないことを要求し、Rust browser.rs:475 以降は空白だけのnameも拒否する。公開応答の直列化を含めた差は未確認。保存可能な空白のみのProject名を使い、両版のGET /api/projectsのHTTPと本文を比較する。重複所属は旧が重複除去、Rustはそのまま出力する形だが、DB制約下で成立するか未確認。
- 報告（未検証）: 【再現候補】旧 project-dashboard-read-model-reader.ts:822 以降は同一更新時刻のTask IDをJavaScript localeCompareで並べ直し、Rust browser_dashboard.rs:482 はSQLのC collationで並べる。大文字・小文字や非ASCIIを含む有効なIDを同一更新時刻に置き、Dashboardのtasks順と同一Runnerに複数Taskが紐づく場合のtaskIdを比較する。現時点ではコード上の比較方式の差であり、実際の応答差は未確認。
- 報告（未検証）: 【未確認】今回読んだDashboard応答の構築部はtasks・runners・humanGates配列を返すが、ロール別の専用件数フィールドは確認できなかった。既存のロール別HTTP本文一致は記録されたデータに限られ、件数表示の網羅性を示さない。管理者・メンバー・閲覧者と、担当者が本人／他人／退会者の複数Gate、無効・古い行を組み合わせ、配列の件数と各タスク詳細を比較する必要がある。

## Follow-up

- 許可された既存実測の追加資料があれば、ロール別件数、空白名、同時刻ID順の該当ケースを提示する。再現を行う場合は、既存の専用試験環境とデータ制約を確認したうえで上記入力を比較する。
