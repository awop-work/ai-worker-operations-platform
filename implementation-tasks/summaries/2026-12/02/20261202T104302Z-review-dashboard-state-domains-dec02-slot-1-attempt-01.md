# review-dashboard-state-domains-dec02 実行Summary

- Task: review-dashboard-state-domains-dec02
- Worker: slot-1
- Attempt: dc55e4b8-9db5-4e10-8bea-46a051e6bf66
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-02T10:43:02.431Z

## 実行結果

固定コミットのソースと既存比較を読み、ダッシュボードの状態・文字数上限の主な対応先を特定した。状態一覧の指定元が明示されていないため、旧dashboard selects内の7一覧と表示用Runner状態を8対象と解釈した。各条件の公開GETによる実測と、対象の同定は未完了。

## 変更Path

- なし

## 検証

- git cat-file -t 26d9455; git cat-file -t 81a55d6: 両コミットがローカルに存在することを確認。対象パスの内容はそれぞれ固定コミットから読み取った。
- 既存比較 docs/migrations/rust/2026-11-30-parity/map-domain-comparisons.md の読取: Map承認表示の22条件と証跡件数境界の既存結果を確認。新たな実行、環境作成、外部接続は行っていない。

## Findings

- 報告（未検証）: 【対象の前提】旧版 src/control-server/persistence/project-dashboard-read-model-selects.ts:12-55 に文字数上限2件と状態一覧7件がある。8件目は同じ表示マッピングで使う RUNNER_STATUSES と仮定した。BASELINE_DRAFT_STATUSES は草案表示用一覧の元となる3状態であり、別の第8対象を意味する可能性が残る。
- 報告（未検証）: 【タスク表示状態】旧 selects.ts:14-22 の READY、IN_PROGRESS、WAITING、REVIEW、CANCELING、DONE、CANCELED は mapping.ts:336 で検査される。Rust crates/awop-control-plane/src/browser_dashboard.rs:143-157 も同じ7値を検査し、同:216-229 でタスクと依存タスクに表示する。値集合の一致はソース上確認済み。各状態のGET出力全体の一致は未実測。
- 報告（未検証）: 【Human Gate状態】旧 selects.ts:23-29 の OPEN、APPROVED、REJECTED、CANCELED、EXPIRED は mapping.ts:603-604 で検査される。Rust browser_dashboard_details.rs:225-268 も同じ5値を検査し、選択したゲートのstatusを表示する。既存比較では終了済み4状態などでMap承認欄が一致した一方、承認者役割等の条件で表示差がある。全Gate表示の等価性を意味しない。
- 報告（未検証）: 【Artifact本文状態】旧 selects.ts:30-35 の NOT_STORED、ATTACHED、PENDING_DELETION、DELETE_FAILED は project-dashboard-read-model-integration-mapping.ts:82-83 の表示検査に使われる。Rust browser_dashboard_details.rs:101-108,133-135 は同じ4値をSQLで選択しbodyStateに出す。集合は一致するが、選択前後の異常行の扱いや公開GET全体は未実測。
- 報告（未検証）: 【Map版状態】旧 selects.ts:36-39 の CURRENT、SUPERSEDED は project-dashboard-read-model-map-mapping.ts:99-100 で検査される。Rust browser_dashboard_maps.rs:46-50,93-100 のbaseline表示は CURRENT を選択・表示する一方、map_read.rs:118 はより広い版状態を受け付ける。検査集合全体が同じとは言えず、通常表示でのSUPERSEDED行の影響は未実測。
- 報告（未検証）: 【初回解析Binding】旧 selects.ts:40-45 の ACTIVE、CLAIMED、EXPIRED、REVOKED は project-dashboard-read-model-map-mapping.ts:123-124 で検査される。Rust map_repository_view.rs:153-155 も同じ4値を候補にするが追加条件があり、同:97-105,164-195 で状態・期限・草案から表示を導く。候補値の一致は確認できるが各組合せの表示一致は未実測。
- 報告（未検証）: 【表示対象の草案】旧 selects.ts:46-48 は baseline-draft-repository-contract.ts:4-8 の DRAFT、SUBMITTED、CONFIRMED から CONFIRMED を除外し、map-mapping.ts:154-155 で検査する。Rust map_repository_view.rs:164-171 は CLAIMED bindingに関連する DRAFT、SUBMITTED を選び、browser_dashboard_maps.rs:104-113 で表示する。表示候補の2値は一致するが、関連付けや複数候補を含む出力は未実測。
- 報告（未検証）: 【現在のExecution】旧 selects.ts:49-55 の STARTING、RUNNING、WAITING は mapping.ts:543-545 で検査される。Rust browser_dashboard_execution.rs:50-57 は STARTING、RUNNING と、タスクがWAITINGの場合のWAITINGを選択する。値名は対応するが、WAITINGの条件や複数行における公開表示の等価性は未実測。
- 報告（未検証）: 【Runner状態】旧 repository-runner-binding.ts:34-40 の一覧は mapping.ts:502-527 で検査され、REVOKEDは非表示となる。Rust browser_dashboard_execution.rs:73-94 は REVOKEDを非表示とし、AVAILABLE、BUSY、PAUSED、OFFLINEを検査して表示する。表示対象の状態名は対応するが、Bindingやセッション条件を含む全体の一致は未実測。
- 報告（未検証）: 【512上限】旧 selects.ts:12 と mapping.ts:88-95 は識別子を512以下とし、区切り文字も拒否する。Rust request_contract.rs:75-83 はUTF-16単位512以下、空白・制御文字・区切り文字の検査を行い、browser_dashboard.rs:150,167,179 などで利用する。数値上限とUTF-16単位は対応するが、各識別子の入口・異常値の全挙動は未実測。
- 報告（未検証）: 【8192上限】旧 selects.ts:13 と mapping.ts:98-107 は表示文字列をUTF-16単位8192以下とし制御文字を拒否する。Rust browser_dashboard.rs:99-115 もUTF-16単位8192以下と制御文字を検査するが、さらにローカルパス形式を拒否する。関数の条件には差があるものの、旧版の他の表示経路にも検査がある可能性があり、この情報だけで公開GETの差とは断定できない。
- 報告（未検証）: 【既存実測】指定比較文書の「タスク詳細に表示されるMap変更承認」では、同じDB行による22条件のうち承認欄以外の全項目が一致し、承認欄について過去版証跡、変更セット状態、承認役割に差が報告されている。257証跡では旧GETが503、Rust GETが200で承認欄を省略した。これは今回の全状態や文字数境界を網羅する比較ではない。

## Follow-up

- 8種類の対象一覧の指定元を確認する。特にRunner状態と、草案一覧の元となるBASELINE_DRAFT_STATUSESのどちらを独立対象とするかを確定する。
- 実行可能な別作業で、既存のMap承認22条件と証跡境界を再実行せず、未測定の通常GETに絞って観測する。優先候補はMapのSUPERSEDED、Bindingの期限・状態と草案の組合せ、Execution WAITINGとタスク状態の組合せ、512/513および8192/8193 UTF-16単位の境界、ローカルパス形式の表示文字列。HTTP状態と対象フィールドを比較し、DB制約や通常書込み経路で作れない条件は区別する。
