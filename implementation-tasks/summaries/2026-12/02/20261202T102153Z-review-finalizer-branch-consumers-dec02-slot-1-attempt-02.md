# review-finalizer-branch-consumers-dec02 実行Summary

- Task: review-finalizer-branch-consumers-dec02
- Worker: slot-1
- Attempt: 059b7603-2a74-4d3d-a54b-1220085a74d0
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-12-02T10:21:53.429Z

## 実行結果

旧26d9455の共通ブランチ判定を使う5経路を、配布81a55d6とProtocol 529b060に対応づけた。main、feature/login、release/2026のような通常名は、旧共通判定と確認したProtocolの該当スキーマを通ることを静的に確認できる。ただし、5経路を同じ入力で通した既存の一致測定は確認できず、製品全体の受理・永続化の一致は確定していない。変更や再実測は行っていない。

## 変更Path

- なし

## 検証

- 指定された固定コミットのgit show・git grep、および指定資料の読み取り: 旧26d9455、配布81a55d6、Protocol 529b060を確認。finalizer-handover.mdはFinalizer claim条件の比較、cancel-revert-http.tsvはHTTP応答とDB状態の比較であり、通常ブランチ名の同一入力比較は示していない。テスト環境は操作していない。

## Findings

- なし

## Follow-up

- 観測した共通条件: 旧 src/control-server/workflow/finalizer/remote-branch-syntax.ts:1 は英数字で始まる最大512文字の英数字・ドット・下線・スラッシュ・ハイフンを許し、連続ドット、連続スラッシュ、末尾ドット、末尾.lockを除外する。5経路のうち一部は末尾スラッシュも個別に除外する。Protocol 529b060の schemas/runner/cancel.schema.json:122,263,627 と finalizer.schema.json:97,258、rules/runner/cancel.rs:16、finalizer.rs:27 のスキーマ・補足検証では、main、feature/login、release/2026はこれらの文字列条件を満たす。これは周辺の必須フィールドや認可まで通るという意味ではない。
- 1. Target binding: 旧 remote-cancel-target-binding-support.ts:145 と remote-cancel-target-binding-resolution.ts:135,190 はbaseBranchとremoteBranchNameを検査し、後者をbindingへ渡す。旧 persistence/remote-cancel-target-binding-repository-storage.ts:396 はbindingを挿入する。Rust側で確認できる到達先は runner_remote_cancel_claim.rs:112,148 の既存binding読み取りで、remote_branch_nameをcloseのheadBranchまたはdeleteのbranchへ、base_branchをcloseのbaseBranchへ渡す。81a55d6の crates/awop-control-plane/src で同bindingへのINSERTは見つからず、旧と同じ入力からRustでbindingが生成されるかは確認できない。既存bindingにrelease/2026がある場合のclaim側の文字列条件は静的に通るが、行・認可・他フィールドが必要。
- 2. Close-before-delete: 旧 remote-cancel-close-delete-support.ts:80,194,207,216 はbindingのbaseBranchとremoteBranchNameを検査し、PRのheadBranchまたは削除対象名へ渡す。Rust runner_remote_cancel_claim.rs:148-161,203-213 は既存handoffとbindingから同じ文字列をclose/delete commandに構成し、Protocolのclaim response検証を経て返す。APIはPOST /api/runner/v1/remote-cancel/claim。feature/loginやrelease/2026の文字列条件は両方で通るが、旧内部refとRust wire commandは形が異なり、同一の完全な入力・状態での実測一致は未確認。Rustでは対象行、先行closeの条件、Runner認可などが必要。
- 3. Remote cancel result reconciliation: 旧 remote-cancel-result-reconcile.ts:277-335,350 はcommandのbaseBranchとbranch名またはheadBranchを検査し、同一refとbase/headの相違を確認する。RustのPOST /api/runner/v1/remote-cancel/resultsは runner_remote_cancel_result.rs:145-175,374 でProtocolのresultを検査し、binding・handoffのID、payloadDigest、割当と期限を照合する。Rustの結果には旧remoteRefと同形のブランチ値が必ずしも渡らず、claim時のrelease/2026はcommand側で検証される。したがって同じbranch入力をresult処理が直接受けるとは結論できない。両版の状態遷移の一致も未測定。
- 4. Cancel revert evidence: 旧 cancel-revert-evidence-input.ts:220,599,760,844,949 は証拠やintegration targetのbaseBranchを検査し、対応値の一致を要求する。Rust runner_remote_cancel_result.rs:195以降は結果observationから証拠を作り、runner_remote_cancel_revert.rs:22-44 は結果のsafe_summary.baseBranchをbinding.base_branchとSQLで一致させる。POST /api/runner/v1/remote-cancel/resultsのREVERT_INTEGRATED observationのbaseBranchとしてrelease/2026はProtocol文字列条件を通るが、既存binding、証拠、識別子、状態などの一致が必要。cancel-revert-http.tsvにはブランチ名が示されず、同一名での経路比較は確認できない。
- 5. Revert request terminal: 旧 revert-request-terminal.ts:392,646,696,877 はintegration targetと証拠のbaseBranchを検査・照合する。Rust runner_remote_cancel_revert.rs:22-44,60-80 はbindingのbase_branchと結果証拠のbaseBranchを一致させてrevert記録へ引き継ぎ、runner_remote_cancel_result.rs:352以降からterminal処理を呼ぶ。後続のPOST /api/runner/v1/remote-cancel/post-revert-confirmationsは runner_remote_cancel_post_revert.rs:118,185,208,263 で関連branchを照合・保存する。release/2026は該当wireの文字列条件を通り、SQL上は文字列として照合されるが、旧terminalと同じ入力を直接受けるわけではなく、証拠・binding・snapshotなどが揃った全経路の一致は未確認。
