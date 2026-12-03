# manual-integration-runner-r4-v8 実行Summary

- Task: manual-integration-runner-r4-v8
- Worker: slot-2
- Attempt: 3c2b0822-960b-4555-b463-374c9124adec
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-12-02T06:05:57.438Z

## 実行結果

84ab9b8の手動統合検証は、f25d5bcにTypeScript原典が残る一方、調査したRust製品ソースには同等のGit・PR検証器とその通常起動への接続を確認できなかった。Rustには内容ダイジェストの一部、予約コマンドの構文検査、結果送信の枠組みがある。通常起動での全分岐と既存比較の全対象ケースは未調査のため、判定は部分照合とする。

## 変更Path

- なし

## 検証

- git show / git grep / git diff --stat、既存parity資料の読取: 指定コミットを静的に照合。対象TypeScriptファイルは両コミット間で差分なし。新規テストやGit操作の実行はしていない。

## Findings

- 報告（未検証）: 【旧公開操作】src/repository/manual-integration-verification.tsの公開関数は5つ。computeManualIntegrationContentDigest（84ab9b8:187）はパス順に整列したファイル情報のJSONをSHA-256化し、src/finalizer/process-ports.ts:536とsrc/runtime/task-workflow-host.ts:256が使用する。createManualIntegrationGitPort（同:450）はgit実行、git cat-file blob、gh pr viewを提供し、同じ2呼出元がblob読取にも使う。createManualIntegrationWaitingResult（同:849）は理由コードから安全なWAITINGを構築する。parseManualIntegrationVerificationResult（同:1001）は結果と証拠を検証し、不正ならundefinedを返す；呼出元はsrc/execution/runner-task-ingress.ts:859、runner-task-ingress-durable.ts:321、src/transport/task-transport-http.ts:715。verifyManualIntegration（同:1090）はsrc/runtime/main.ts:428から呼ばれる。コード定数と型exportは操作ではない。
- 報告（未検証）: 【旧検証とGit呼出】verifyManualIntegrationは入力・リポジトリ・base branchを検証し、PRの場合はgh pr viewで番号、base、MERGED状態等を照合する（manual-integration-verification.ts:486, 1067, 1109）。remote get-urlの正規化一致後、fetch --no-tags、rev-parse FETCH_HEAD、cat-file -eを使い、baseの祖先関係をmerge-base --is-ancestorで検査する（同:723, 1130）。fetchはリモート参照とオブジェクトを取得するため、実装上ローカルGit状態への書込みを伴う。
- 報告（未検証）: 【旧判定】git diff --name-statusとls-tree、cat-file blobから対象変更のmanifestを作り（同:604, 639, 658）、git logでrevertを検出する（同:737）。対象・remote・snapshotのdigestが一致し、revertがなければ、祖先関係とrev-list／logによってMERGE、CHERRY_PICK、またはSQUASHに分類する（同:779, 1164）。成功はCONFIRMED／REVIEW／RECHECK_DONE_CONDITIONSと証拠を返す（同:1221）。失敗は入力不正、リポジトリ不一致、base到達不能、未統合、内容不一致、revert、remote状態不明の理由付きWAITING／RECONFIRM_INTEGRATIONとなる（同:15, 832, 1090）。
- 報告（未検証）: 【旧呼出条件】src/execution/runner-task-ingress-parsing.ts:334, 694はREPOSITORY_COMMANDのINTEGRATION_CONFIRMATIONにschemaVersion 1とtargetを含むJSON引数1個を要求し、workflowとの併用を拒否する。runner-task-ingress.ts:704, 812では検証portとrepository binding producerがある場合に実行し、結果のidentityと現行session／generationを確認してCOMPLETED・started falseで返す（同:859）。src/runtime/main.ts:400のportはhostのsnapshot・binding contextを解決して検証器を呼ぶ。ただし通常hostにportが自動設定されることは確認できず、remote-cancel-production-host.ts:1292は指定されたportを転送する条件付き接続である。
- 報告（未検証）: 【Rust側】crates/awop-runner/src/finalizer/content.rs:105, 123には旧JSON形式のmanifest digestとworkflow treeの測定があり、同:188以降に旧TypeScript由来の固定値との比較テストがある。ただしこれは手動統合先のremote検証そのものではない。Rust側の同測定は通常ファイルと実行可能ファイルに限定し、サイズ上限も課す（同:131, 141, 154）。
- 報告（未検証）: 【Rust受付と利用者影響】crates/awop-runner/src/execution/ingress.rs:265, 273は予約コマンドのJSON構文を受理するが、同:379では一般のEXECUTE intentを作る。transport/task_result.rs:201, 303は別のauthorityが提供したintegration_confirmationを送信できるが、調査したRust製品ソースにこの値を生成する実装は見つからなかった。明示的なinstalled-service VM fixture hostではruntime/installed_vm_task.rs:178, 301が固定fixture command以外のscopeを拒否するため、この予約コマンドはそこで検証に到達しない。main.rs:397はservice・startをNodeへの一般fallback対象から除外する。したがって確認できたRust経路だけでは利用者は旧来のCONFIRMED証拠または理由付きWAITINGを得られない。
- 報告（未検証）: 【既存資料】docs/migrations/rust/2026-11-30-parity/source-behavior-index.tsv:737はこのファイルを「配布側の参照先あり・挙動は部分照合」とし、旧の項目名・状態値等66種類中59種類の同一値をRust製品ソースに確認したと記載する。これは値の存在比較であり、手動統合検証全体の実行一致を意味しない。source-branch-observations.tsv:103も参照位置の確認にとどめている。test-files.tsv:576は旧C7 integration testが7ケースあると索引化しているが、本調査では実行していない。

## Follow-up

- 通常service起動の全TaskHost選択・拒否経路と、既存parity資料の個別ケース比較をさらに追跡し、各条件での実際の返却結果を確定する。
- Rustで手動統合検証を提供する必要性と受入条件を、対象の正式要件・Ticketと照合する。
