# R2-W10-destination-diff-review 実行Summary

- Task: R2-W10-destination-diff-review
- Worker: slot-2
- Attempt: bf1a89d8-2f7f-43cd-a944-8ac3e6493361
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-12-21T02:48:02.980Z

## 実行結果

fd225ecd560eからの追跡差分12ファイルと新規1ファイルを静的にレビューしました。提出先の再選択、複数リポジトリの通常受領、旧受領の照合、非公開リポジトリの認証、競合判定に修正が必要です。比較結果の保存と同一内容の再送、競合が記録された場合のFinalizer拒否は確認しました。

## 変更Path

- なし

## 検証

- git branch --show-current: phase-2/r2-w10 を確認。
- git diff --no-ext-diff --no-textconv fd225ecd560e -- <許可されたRunner対象パス>: 追跡差分12ファイルを確認。Cargo.lock、Runner依存、配布検証のProtocol固定版は一致。
- git ls-files --others --exclude-standard -- crates/awop-runner/src: 新規のrepository/system_worktree/finalizer/submission_diff.rsを確認し、全文をレビュー。
- 指定された要件、C26・C28・C29、Protocol契約、Runnerの呼び出し元と試験コードの静的照合: 通常受領から実行許可、Git比較、Journal保存、再送、Finalizer判定まで確認。契約に従い実装・試験の実行、外部接続、実認証情報の参照は行っていません。

## Findings

- 報告（未検証）: 【高・再選択後の再検証が成立しない】crates/awop-runner/src/runtime/stage_execution.rs:541-565 は選択版2以降を受け付けますが、通常経路では runtime/repair_handoff.rs:581-615,851-863 が検証済み・評価済みの履歴から再度VALIDATIONへ進む遷移を認めません。さらに workflow/stages.rs:51-65、runtime/execution.rs:684-727、runtime/installed_finalizer/ownership.rs:274-275 は同じ実装結果から検証命令IDを一意に導出します。新しいIDは拒否され、元のIDでは execution/ingress.rs:465-489 が保存結果を再利用し、runtime/result.rs:377-385 が変更版を拒否します。要件04:139,147、AC-14、C29に従い、同じ実装結果に対する認可済みの再検証を新しい命令として識別し、履歴とFinalizerの双方で照合する必要があります。追加試験は ownership.rs:1032-1045,1081-1093 で比較関数の直接呼び出しと旧命令の拒否を確認するだけです。
- 報告（未検証）: 【高・複数リポジトリの正常経路が停止する】crates/awop-runner/src/runtime/commands.rs:825-837 から呼ぶ runtime/repair_handoff.rs:190-242 は同一Task・Projectの別リポジトリの通常履歴も取り込みます。runtime/lease_checkpoint.rs:52-64 のrepositoryId照合で不一致になり、History全体が取得不能になります。先に対象Aの実装記録があると対象Bの通常処理が比較まで到達しません。既存の履歴処理に残るC29の接続上の問題です。対象別に履歴を分離し、同じTaskの二つの実在する合成Worktreeを通常受領から順に処理する試験が必要です。ownership.rs:788-819,921-928 の別ID拒否だけでは確認できません。
- 報告（未検証）: 【高・旧受領で基準以外の初回提出先を認める】crates/awop-runner/src/runtime/stage_execution.rs:533-565 は受信した選択を期待値の初期値とし、submissionReceiptがなければ版1のtargetBranchを独立に照合しません。runtime/installed_finalizer/ownership.rs:330-340 も同条件で照合を省略します。実際に同ファイル:2318-2319,2455-2462,2532-2535 の試験は基準mainで受領記録からsubmissionReceiptを除去し、版1のdevelopを承認しています。要件04:149、Protocol spec/rules/runner-finalizer.md:261-282 では旧受領の確認先は当時の基準です。旧受領の初回確認と認可済みの再選択を区別し、記録欠落だけで任意の初回提出先を許容しない照合と試験が必要です。サーバー側の発行制約は今回の確認範囲外です。
- 報告（未検証）: 【高・非公開リポジトリの既存認証を利用できない】crates/awop-runner/src/repository/system_worktree/finalizer/submission_diff.rs:10-26,47-71 はHTTPSだけを許可し、repository/system_worktree.rs:70-99 の環境消去、グローバル・システム設定無効化、対話禁止を適用します。本人のGit認証を取得処理へ渡す経路がありません。既存のfinalizer/remote.rs:139-148,201-205 はSSH形式も許可し、runtime/installed_finalizer/claimed.rs:413-485,567-578 には隔離したネットワーク処理があります。要件09:175に沿って、顧客Repositoryの設定やフックを実行させず、本人の許可済み認証を使える取得経路に接続してください。新規コード:51-55 の試験用file remoteでは本番の認証とSSH互換性を検証できません。
- 報告（未検証）: 【高・ローカル専用属性が競合を隠し得る】crates/awop-runner/src/repository/system_worktree.rs:239-255 は顧客Cloneのinfo/attributesを一時Repositoryへコピーします。新規のfinalizer/submission_diff.rs:125-151 はそのRepositoryでmerge-treeを実行し、競合一覧を採用します。ローカル専用のmerge=union属性が対象ファイルに設定されていれば、同じ行への双方の変更が自動的に結合され、提出先で競合する変更を競合なしと判定し得ます。runtime/installed_finalizer/ownership.rs:205-209 は空の競合一覧を受け付けます。C29の競合不明時の拒否を満たすため、競合判定からローカル専用属性の影響を除くか、判定の一致を保証できない属性を検出して拒否してください。これは静的に確認した失敗条件で、実Gitでの再現は未実施です。
- 報告（未検証）: 【確認済み】crates/awop-runner/src/transport/task_claim.rs:95-115,263-296 は認証済み応答と命令、本人、セッション、復元世代を照合します。runtime/stage_execution.rs:554-594,1069-1089 は対象Worktreeと検証内容を確認します。新規のfinalizer/submission_diff.rs:43-100,137-151 は取得先を一時Repositoryに限定し、取得失敗、内容不一致、曖昧な比較元、解析不整合を拒否します。取得処理に顧客のフックや任意のシェルコマンドを直接実行する追加経路は確認できませんでした。
- 報告（未検証）: 【確認済み】crates/awop-runner/src/runtime/result.rs:325-405,453-486,518-529 と transport/task_result.rs:399-427 は比較を含む本文全体のダイジェストを計算し、保存済み命令・選択と再構築本文の一致を送信前に確認します。runtime/installed_finalizer/ownership.rs:186-210 は比較欠落、記録された競合、検証結果との不一致を拒否します。Protocol spec/rules/runner-finalizer.md:362-386 は競合の報告自体を認めています。
- 報告（未検証）: 【確認限界】crates/awop-runner/src/runtime/installed_finalizer/ownership.rs:866-872,944-1013 の合成試験はdeliveryを無効にし、検証成功結果を組み立てて比較処理を直接呼びます。通常のSessionLaneによる履歴の受入判定、実際の検証実行、Leaseの再確認、修正報告を含む送信を一貫して通していません。版2以降の選択についてはruntime/stage_execution.rs:533-565 が認証済み応答を信頼するため、サーバーが現在の選択と発行済み命令を固定していることもRunner差分だけでは確認できません。

## Follow-up

- 通常のSessionLaneを通す隔離試験で、同一実装の提出先変更と元の提出先への再変更、複数対象の順次処理、旧受領の基準不一致、応答消失後の再送を確認してください。
- 認証境界を模擬してHTTPS・SSHの非公開リポジトリ、本人の認証不足、顧客設定・フックの不実行、ローカル専用属性による競合判定への影響を確認してください。
- Control Planeとの結合検証で、発行時の選択と現在の選択の一致、旧版の失効、比較欠落・競合時の審査停止を確認してください。
