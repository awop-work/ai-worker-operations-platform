# CASE-CP-ROUTES 実行Summary

- Task: CASE-CP-ROUTES
- Worker: slot-1
- Attempt: a85ef487-fee5-46da-abd5-d50cfe074f93
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-21T01:09:59.201Z

## 実行結果

条件付き22件を現行の代替観測と照合して統合した。差分と対象lintは通過したが、クリーンコンパイルと5ファイルすべてのNodeテストは完了していない。

## 変更Path

- tests/unit/awop-05-10-r72-question-read.test.ts
- tests/unit/awop-09-19-c33-d0-repository-runner-binding-route.test.ts
- tests/unit/awop-09-19-c34-human-gate-unassigned-projection.test.ts
- tests/unit/awop-09-21-c16-plan-route.test.ts
- tests/unit/awop-09-21-c2-request-plan-control.test.ts

## 検証

- git diff --check: 成功。
- ./node_modules/.bin/eslint tests/unit/awop-05-10-r72-question-read.test.ts tests/unit/awop-09-19-c33-d0-repository-runner-binding-route.test.ts tests/unit/awop-09-19-c34-human-gate-unassigned-projection.test.ts tests/unit/awop-09-21-c16-plan-route.test.ts tests/unit/awop-09-21-c2-request-plan-control.test.ts: 成功。
- ./node_modules/.bin/tsc -p [local path omitted] 5対象ファイルを含む一時設定と新規出力先で実行したが、長時間完了せず中断。クリーンコンパイルは未確認。
- JITI_TSCONFIG_PATHS=true node --import ./node_modules/jiti/lib/jiti-register.mjs --test tests/unit/awop-05-10-r72-question-read.test.ts tests/unit/awop-09-19-c33-d0-repository-runner-binding-route.test.ts tests/unit/awop-09-19-c34-human-gate-unassigned-projection.test.ts tests/unit/awop-09-21-c16-plan-route.test.ts tests/unit/awop-09-21-c2-request-plan-control.test.ts: 最初の4ファイルは通過。request-plan-controlが約192秒で完了せず中断され、49件成功、0件失敗、1ファイル中断。コンパイル済みテストは未実行。

## Findings

- 報告（未検証）: g068: 旧135#3 restore、#5 projectをmembershipの同一DENIED stubに統合。sessionとownerは別経路として残し、404、質問read 0、非露出を維持。純減2件。
- 報告（未検証）: g207: 旧182#13〜15、#17〜22のREVOKE入力を同じparserを通るAUTHORIZEの11ケースに統合。REVOKEのown undefined、negative、missing version、両action成功、400と認証・read/write前拒否を維持。純減9件。
- 報告（未検証）: g209: 旧48#1のundefined、bad-id、history own undefinedは同じserializerを使う旧54・79で観測し、旧37のexplicit null受理も維持。純減1件。
- 報告（未検証）: g219: 旧474#4 allowedを旧262#1のPlan DTOとcanReviewPlan trueに統合し、送信なしの確認を追加。wrong user、project、operation、例外の公開結果と送信なしを維持し、g218の内部プロパティread順への依存を除去。純減1件。
- 報告（未検証）: g001: 旧1456#12〜13、#15〜21のrevision fault 9件を、共通の認可判定を通るreview側の11ケースに統合。revisionのDENIED／ALLOWED、認可引数、禁止副作用とdisplayの別matrixを維持。g002の内部read順への依存を除去し、getter未実行を明示。純減9件。
- 報告（未検証）: 合計純減22件。対象5ファイル以外の変更およびコミットは行っていない。

## Follow-up

- クリーンな対象コンパイルを完了し、その出力で対象5ファイルのNodeテストを再実行する。
- 通常CI全体は指定どおりPRで実行する。
