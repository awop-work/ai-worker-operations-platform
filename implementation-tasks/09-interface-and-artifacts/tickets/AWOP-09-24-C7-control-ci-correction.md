# AWOP-09-24-C7: awop-control-plane PRのCI失敗を修正する

- 状態：DONE
- 優先度：P0
- 見積もり：1人日
- 親：AWOP-09-24
- 所有Repository：awop-control-plane
- 依存：AWOP-09-24-C4（受入済み）

## 目的

利用者指摘のCI失敗を既存PRへ修正し、最終Headの成功確認へつなぐ。製品要件は追加しない。

## Write Scope

- `scripts/quality/rewrite-import-aliases.ts`
- `src/control-server/persistence/map-constraints/`（コンパイル済みImport解決だけ）
- `tests/unit/rewrite-import-aliases.test.ts`（Import変換の回帰のみ）
- `tests/integration/awop-11-02-c1/`（同じDemo入口の必要な回帰のみ）

## 受け入れ条件

- [x] 指定されたPR Head BranchとWorktreeだけを変更し、通常Runtimeと他者差分を保持する
- [x] 実CI失敗と同じ入口を再現して原因を修正し、必要な回帰と型検査・diff checkを成功させる
- [x] 対象修正だけをCommitし、秘密値・ローカル絶対Path・生成物を含めない
- [x] 最終HeadのCI結果はCoordinatorが別途確認し、未実行を成功と言わない

## Coordinator Handoff

対象はPR #121、引渡しWorktree Coordinator指定のローカル引渡し先、元Head Branch delivery/awop-09-24-control-20261001。Host標準Worktreeは読取のみ。ここで修正・検証・Commitし、WorkerはPush・コメント・Mergeを行わない。新Branch・Worktree・stashや他Group差分の整理を行わない。

CI run 36759135584のCritical database gatesがcompiled Demo起動時のERR_MODULE_NOT_FOUNDで失敗。dist/repository-remaining内map-constraints/version.jsが./contractsを拡張子なしでimportしnativeNodeが解決できない。既存rewrite-import-aliasesとcompile順・相対Import処理を調べ、同じDemo graphを一括で修正する。生成JSを手編集せずTypeScript source/Toolingを直す。CIの実compiled Demo起動とCritical database gatesを同じ方式で確認し、Jiti/Source直接実行だけの成功で返さない。

Node24・既存依存を使用する。外部接続や製品要件を広げない。Git metadata・listener・専用DB接続がsandbox拒否なら既存の同範囲escalationを利用して同attempt内で進め、通常実行エラーを外部Blockerにしない。DBはloopback awop_test固有Fixtureだけ。dev DB resetは禁止。Credential・Raw LogをCommit/Reportしない。Coordinatorが取得したCIログはローカル参照だけ、返却は有限原因と検証結果だけとする。

## 完了記録の復元（2026-10-03）

仕様Commit `8bdf7b1ebf35e899513c553c1d7913aa5955b206`（`delivery/awop-09-24-spec-20261001`）の最終受入記録を復元した。attempt03 completed Reportと実PR Head `b908d2c8b72c1af5b0bda0a8ac451637ae1d2946`の限定差分を照合。採用対象は公開Protocol固定とmap-constraintsの4 Source・8箇所の`.js` Import修正だけであり、別Snapshot `61cdb12`の追加Toolingは採用していない。型検査・diff check・Coordinator Hostのcompiled Demo専用DB回帰1/1成功（fail／skip 0）と、CI run `36768493069`の通常check・Critical database gatesのSUCCESSを既存記録で確認した。定期Database matrixはPRの実行対象外でSKIPPED。

統合Commit `f923d52644e8edfe4cc494144b69a9b4bef76ead`に同じ4 Source・8箇所の修正を確認した。今回は過去の受入記録の復元であり、新しい製品修正・外部CI照会・再検証・完了済みattemptの再割当は行っていない。
