# review-r1-existing-git-observation-port 実行Summary

- Task: review-r1-existing-git-observation-port
- Worker: slot-1
- Attempt: 47f43ebd-aaa9-4516-8406-7be02f7c0c50
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-12-05T10:27:57.835Z

## 実行結果

既存のFinalizer観測インターフェースと実行時の接続先は特定できた。復旧経路からの接続と、旧COMMITの親コミット証拠を含む実装の詳細は、指定された閲覧範囲だけでは確認できない。

## 変更Path

- なし

## 検証

- 指定されたローカルソースの読み取りと呼び出し元の照合: 実施。テスト、Git操作、外部接続、Runner状態へのアクセスは行っていない。

## Findings

- 報告（未検証）: 観測済み: 再利用候補は `crates/awop-runner/src/finalizer/ports.rs:115` の `Effects` にある `snapshot`、`locate_commit`、`remote`、`pull_requests`。通常のclaim経路は `crates/awop-runner/src/runtime/installed_finalizer/claimed.rs:337` で所有Worktreeから `LocalGit` を生成し、`GitEffects` として `operations::finalize` に渡す。実装モジュールは同ファイルの `repository::system_worktree::finalizer::{LocalGit, remote::GitEffects}` importで特定できるが、そのソースは閲覧範囲外のため各メソッドの具体的な判定は未確認。
- 報告（未検証）: 観測済み: 旧COMMITは `src/finalizer/git-finalizer.ts:781` で、対象branch、content digest、task IDとoperation IDから作るcommit messageに一致するHEADを探索する。実行直後の照合では実行前HEADも親として渡すが、再起動後の非変更照合では親を `undefined` とする。探索の実体は `src/finalizer/process-ports.ts:728` で、HEADのbranch、SHA、message、指定時の親、commit内容のdigestを確認する。Rust側に対応する候補は `Effects::locate_commit` だが、その実装と旧判定との同等性は未確認。
- 報告（未検証）: 観測済み: 旧PUSHは `src/finalizer/git-finalizer.ts:883` で同じsnapshotに対する成功済みCOMMIT、cleanな対象branch、ローカルHEADと対象SHAの一致を要求し、remote branchがそのSHAを指す場合に成功とする。`src/finalizer/process-ports.ts:772` の `readRemoteBranch` は `git ls-remote --heads` の正確なrefとSHAを照合する。Rustの `Effects::remote` と `claimed.rs:240` の限定された `ls-remote` 呼び出しが対応候補だが、remote観測はネットワーク操作であり、ローカルGitだけの証明ではない。
- 報告（未検証）: 観測済み: 旧DRAFT_PRは `src/finalizer/git-finalizer.ts:963` で成功済みPUSH、cleanなHEAD、remote branchの対象SHAを要求し、head・base・SHAが一致するPRが一件だけ存在し、openかつdraftで安全なURLを持つことを確認する。Rustの `crates/awop-runner/src/finalizer/reconcile.rs:25` に対応するPR判定があり、`Effects::pull_requests` を使う。PR観測は外部サービスの情報を要し、ローカルGitだけでは確定できない。
- 報告（未検証）: 観測済み: 旧Finalizerのjournal writer `src/finalizer/git-finalizer.ts:1176` は、operation ID、payload digest、task・execution・session・restore generation、`GIT_EXTERNAL`、完全なcommand、result IDとpreStateを副作用前に記録する。preStateには操作種別、project・repository・task・snapshot、content digest、targetがある（同ファイル489行）。旧COMMITで実際に観測した実行前HEADは、このpreState writerには保存されていない。したがってjournalだけからは旧COMMITの正確な親SHAを復元できず、その証拠を保存する責任は実行前HEADを取得するCOMMIT実行側とjournal writerにある。別の永続証拠の有無は範囲外のため断定できない。
- 報告（未検証）: 観測済み: `crates/awop-runner/src/recovery/local.rs:200` の `Recovery::observe_git` は既存のローカル観測入口だが、同ファイル226行以降でcheckpointに保存されたbase commit、branch、status、content digestとの一致を検証するもので、特定Finalizer操作の結果を証明するAPIではない。同ファイル328行は未確認外部操作を `ExternalUnconfirmed` で止め、`recovery/reconnect.rs:292` もjournal一致と外部操作確認をresume前に要求する。
- 報告（未検証）: 観測済み: `installed_finalizer.rs:83` は保存済みcommand、digest、task、旧session、generation、result ID等を照合するが、UNKNOWNを再送候補から明示的に除外する。過去sessionの確定済み結果については、同ファイル154行の現在のclaimと期限を根拠に元の結果を送信し、同221行で受付または重複応答と保存内容の再確認後に通知済みとする。`operations.rs:12` にUNKNOWNの新しい観測結果を同一操作へ送る経路はあるが、現行contextの厳密な一致を要求する。`installed_finalizer.rs:309` はrecovery中のclaimを止めるため、これらをそのまま旧sessionのUNKNOWN復旧経路として扱うことはできない。
- 報告（未検証）: 観測済み: `src/recovery/reconnect-reconcile.ts:560` は旧execution・session・generationに一致するSTARTED、UNKNOWN、未通知の `GIT_EXTERNAL` recordを一般再実行候補から分離し、同652行で操作単位のreconcile portに渡す。対象Ticket `implementation-tasks/09-interface-and-artifacts/tickets/AWOP-09-02-C2-git-notification-reconcile.md` は実状態一致後に元operation ID等を維持して通知し、失敗時には未通知を保持することを要求する。
- 報告（未検証）: 提案: 旧journalの完全なcommandと元のidentityを検証し、所有Worktreeに束縛された `Effects` の非変更観測を候補として接続する。観測だけでは記録・送信の権限は生じないため、現在のsession、対象execution、generation、claim期限と保存recordの一致を別途確認する。証拠不足、不一致、観測失敗、認可不成立ではUNKNOWNを維持し、Git操作を再実行しない。COMMITの親SHAを必須にするか、旧来の親なし照合で十分かは、範囲外の実装と要件を確認するまで未決。

## Follow-up

- Rustの `repository::system_worktree::finalizer`、`transport::finalizer`、`state::journal` の実装と呼び出し元を閲覧範囲に追加し、各観測判定、永続化フィールド、旧sessionの記録・通知条件を確認する。
- 旧COMMITの実行前HEADが別のdurable記録に存在するか、存在しない場合に親SHAなしの照合を許容する根拠があるかを確認する。
