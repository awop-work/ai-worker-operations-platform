# review-membership-active-work-side-effects-dec03f 実行Summary

- Task: review-membership-active-work-side-effects-dec03f
- Worker: slot-2
- Attempt: 3f39ddca-4bdc-4ada-9b39-a4d7bff8dab0
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-12-02T17:45:07.952Z

## 実行結果

固定版の経路と既存比較を精査し、実行中タスク、Browser認可、Runner Bindingの保存単位と未照合条件を特定した。これはレビュー報告の完了であり、製品動作の同等性判定ではない。

## 変更Path

- なし

## 検証

- 固定コミット 26d9455 と 81a55d6 の指定スコープを git show / git grep で読取り: 完了。DBや環境の作成、試験実行、外部接続は行っていない。
- requirements/02-project-access.md と 2026-11-30-parity/project-read-access.md の該当箇所を読取り: 要件と既存比較の対象・除外条件を確認した。

## Findings

- 報告（未検証）: 【要件】requirements/02-project-access.md:119-121 は、Projectから外したユーザーのBrowser・Runner権限失効、実行中Taskの安全停止とWAITING、別Projectの権限・Binding維持を定める。同:133 は管理者による参加者削除にこれを適用し、本人の脱退をその追加範囲から除く。
- 報告（未検証）: 【旧版の通常退会・基本ロール変更】26d9455 の src/control-server/persistence/membership-repository.ts:746-817、:829-962 は所属更新、Project Access callback、監査を同一transactionで行う。project-access/project-access-mutation.ts:322-373 は退会対象の実行中Taskに待機イベントを発行後、対象ProjectのRunner Binding失効とBrowserアクセス確認、監査を行う。同:378-433 は新ロールに必要操作がないTaskを対象にする。ただし通常経路の prismaProjectTaskWaitingEventPort は project-access/project-access-mutation-adapters.ts:368-382 で必ず失敗するため、対象Taskがあれば変更全体をロールバックする。権限マトリクス編集の旧形式APIは tests/integration/awop-02-08-project-access-production.test.ts:765-780 で400拒否されるため、現行公開操作として権限編集の成功を前提にしない。
- 報告（未検証）: 【旧版の管理者による所属解除】26d9455 の project-access/project-member-removal.ts:320-336 は専用の待機portを所属repositoryに接続する。同 adapters.ts:399-482 は対象TaskをWAITINGにし、STARTINGまたはRUNNINGのExecutionを選び、Task状態遷移を同じtransactionに結び付ける。Browserアクセスportは同:495-544 でLEFT/REVOKEDの所属を確認するもので、別のBrowser権限行を更新する処理ではない。所属、Task・Execution・履歴、Binding失効、監査が一体で成功またはロールバックする。
- 報告（未検証）: 【Rust固定版】81a55d6 の crates/awop-control-plane/src/browser_role_mutations.rs:120-164 は通常退会・基本ロール変更をserializable transactionで実行する。browser_member_removal.rs:404-426 は実行権限を失う変更または退会でIN_PROGRESS TaskがあるとUnavailableを返し、更新前に失敗する。同:191-255、:268-341 の管理者解除は所属をLEFTにし、Task・Execution・履歴、対象ユーザー所有Runnerの2種のBinding、監査を同一transactionで更新する。同:100-150 はTaskをWAITINGにし、選択したExecutionをWAITINGにする。Browser認可は browser_roles.rs:106-107 の現在の所属・権限への結合に依存する。これらはソース上の対応であり、DBを使った両版照合結果ではない。
- 報告（未検証）: 【既存比較の限界】spec の docs/migrations/rust/2026-11-30-parity/project-read-access.md:33-42 は323組で応答と所属・追加ロール・監査の限定項目を比較した一方、アクティブTaskやRunnerがある離脱後の処理と監査日時・メタデータを明示的に除外する。同:44-54 の追加比較は作成者以外の退会を含むが、Task・Binding状態の照合を示していない。したがって既存の一致件数から解除時の副作用の一致を結論できない。
- 報告（未検証）: 【再利用できる固定版fixture】26d9455 の tests/integration/awop-02-08-project-access-production.test.ts:262-320、:325-410、:812-945、:981-1024 は2 Projectに同一所有RunnerのBindingとIN_PROGRESS Taskを置き、通常のロール変更・退会の失敗時rollbackと、Taskなし退会時の2種のBinding失効・別Project維持・認可を確認する。tests/integration/awop-09-23-member-removal/member-removal.test.ts:134-145、:214-301、:538-750 は製品用解除route、2 ProjectのRunner／Repository Binding、TaskとExecutionを組み立て、履歴衝突によるrollback後の正常解除を検査する。比較用の将来のDB試験では各fixtureの初期状態と公開route入力を両版に同等に用意し、各実行直後に状態を読み取って比較できる。今回fixtureは実行していない。
- 報告（未検証）: 【追加照合を要する最小状態】対象と別Projectそれぞれのmembership status・leftAt・role・version、同一Browser sessionによる対象／別Projectの認可結果、対象・非対象TaskのdisplayState・internalStage・version・waitingInfo・assignee、関連Executionのstatus・version、Task状態履歴の遷移・version・sequence、Runner BindingとRepository Runner Bindingのstatus・version、監査の件数・順序・種別・結果・安全なメタデータ。成功と失敗の両方で一括保存またはrollbackを比較する。
- 報告（未検証）: 【未照合条件】実行中Taskありの本人退会、実行権限を失う基本ロール変更と権限を維持する変更、管理者による実行中Taskありの所属解除、対象Projectと別Projectを共有するRunnerの2種のBinding、Executionあり／なし、状態履歴衝突等によるrollback、解除後の同じBrowser sessionの再認可。複数Taskや複数Execution、競合時の保存結果も既存比較では確認できない。

## Follow-up

- なし
